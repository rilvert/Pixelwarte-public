#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>
#import <ApplicationServices/ApplicationServices.h>
#import <CommonCrypto/CommonDigest.h>
#import <sys/stat.h>
#import <unistd.h>
#import <math.h>
#import "SessionEvents.h"
#import "ContextMetrics.h"

static id attr(AXUIElementRef e, CFStringRef key) {
    CFTypeRef v = NULL;
    if (AXUIElementCopyAttributeValue(e, key, &v) != kAXErrorSuccess) return nil;
    return CFBridgingRelease(v);
}
static NSString *stringValue(id value) { return [value isKindOfClass:NSString.class] ? value : @""; }
static NSString *fingerprint(NSString *s) {
    NSData *d = [s dataUsingEncoding:NSUTF8StringEncoding]; unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(d.bytes,(CC_LONG)d.length,digest);
    NSMutableString *r=[NSMutableString string];for(int i=0;i<12;i++)[r appendFormat:@"%02x",digest[i]];return r;
}
static BOOL containsAny(NSString *s, NSArray *keys) {
    for(NSString *key in keys) if([s containsString:key])return YES;
    return NO;
}
static NSString *controlState(NSString *s) {
    if(containsAny(s,@[@"stop generating",@"stop generation",@"stop streaming",@"stop response",@"stop responding",@"stop claude",@"claude stoppen",@"antwort stoppen",@"antwort unterbrechen",@"generierung stoppen",@"stop turn",@"turn unterbrechen",@"stop execution",@"stop-generation",@"stop-button",@"composer-stop"]))return @"work";
    if(containsAny(s,@[@"send message",@"nachricht senden",@"send prompt",@"composer-submit",@"send-button",@"send button"]))return @"rest";
    return @"open";
}
static BOOL windowPoint(AXUIElementRef element, CGPoint *point) {
    id value = attr(element, kAXPositionAttribute);
    if (!value || CFGetTypeID((__bridge CFTypeRef)value) != AXValueGetTypeID()) return NO;
    return AXValueGetValue((__bridge AXValueRef)value, kAXValueCGPointType, point);
}

static BOOL windowSize(AXUIElementRef element, CGSize *size) {
    id value = attr(element, kAXSizeAttribute);
    if (!value || CFGetTypeID((__bridge CFTypeRef)value) != AXValueGetTypeID()) return NO;
    return AXValueGetValue((__bridge AXValueRef)value, kAXValueCGSizeType, size);
}

typedef struct {
    BOOL working, ready, completed, approvalStatus, deny, allow, conversationAllow, claudeChoice;
} WindowSignals;

static BOOL namedControl(NSString *label, NSArray<NSString *> *names) {
    for (NSString *name in names) {
        if ([label isEqual:name]) return YES;
        if ([label hasPrefix:name] && [label length] > name.length &&
            [@" (·⌘↩↵⏎" rangeOfString:[label substringWithRange:NSMakeRange(name.length, 1)]].location != NSNotFound) {
            NSString *hint = [label substringFromIndex:name.length];
            if (containsAny(hint, @[@"⌘", @"↩", @"↵", @"⏎", @"return", @"enter", @"esc"])) return YES;
        }
    }
    return NO;
}

static void observeWindowLabel(WindowSignals *signals, NSString *value, BOOL button, BOOL claude) {
    NSString *label = [value.lowercaseString stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    if (!label.length || label.length > 150) return;
    if (button) {
        NSString *state = controlState(label);
        signals->working |= [state isEqual:@"work"];
        signals->ready |= [state isEqual:@"rest"];
        if (!claude) {
            signals->deny |= namedControl(label, @[@"deny", @"decline", @"reject", @"ablehnen", @"verweigern"]);
            signals->allow |= namedControl(label, @[@"allow", @"allow once", @"approve", @"approve once",
                                                  @"zulassen", @"einmal zulassen", @"genehmigen"]);
            signals->conversationAllow |= namedControl(label, @[@"allow this conversation", @"allow for this conversation",
                @"allow this chat", @"allow for this chat", @"dieses gespräch zulassen", @"für dieses gespräch zulassen",
                @"in diesem gespräch zulassen"]);
        }
    } else if (claude) {
        signals->working |= [@[@"claude is responding", @"claude antwortet", @"claude antwortet gerade"] containsObject:label];
        signals->completed |= [@[@"claude hat die antwort abgeschlossen", @"claude has finished responding",
                                 @"claude finished responding", @"claude has completed the response"] containsObject:label];
    } else {
        signals->approvalStatus |= [@[@"genehmigung ausstehend", @"genehmigung erforderlich",
                                      @"wartet auf genehmigung", @"approval pending", @"approval required",
                                      @"waiting for approval"] containsObject:label];
    }
}

static BOOL windowNeedsInput(WindowSignals signals, BOOL claude) {
    return claude ? signals.claudeChoice : signals.deny &&
        (signals.conversationAllow || (signals.approvalStatus && signals.allow));
}

static NSArray<NSString *> *elementLabels(AXUIElementRef el, BOOL includeValue) {
    NSArray *keys = includeValue
        ? @[(id)kAXDescriptionAttribute, (id)kAXTitleAttribute, (id)kAXValueAttribute]
        : @[(id)kAXDescriptionAttribute, (id)kAXTitleAttribute, (id)kAXIdentifierAttribute];
    CFArrayRef raw = NULL;
    if (AXUIElementCopyMultipleAttributeValues(el, (__bridge CFArrayRef)keys, 0, &raw) != kAXErrorSuccess) {
        return @[stringValue(attr(el, kAXDescriptionAttribute)), stringValue(attr(el, kAXTitleAttribute)),
                 stringValue(attr(el, includeValue ? kAXValueAttribute : kAXIdentifierAttribute))];
    }
    NSArray *values = CFBridgingRelease(raw);
    NSMutableArray *labels = [NSMutableArray arrayWithCapacity:keys.count];
    for (id value in values) [labels addObject:stringValue(value)];
    return labels;
}

static BOOL isChoiceGroup(NSString *value) {
    NSString *label = [value.lowercaseString stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet];
    return [@[@"vorgeschlagene nächste schritte", @"suggested next steps"] containsObject:label];
}

static BOOL isEnabled(AXUIElementRef element) {
    id enabled = attr(element, kAXEnabledAttribute);
    return ![enabled isKindOfClass:NSNumber.class] || [enabled boolValue];
}

static BOOL hasChoiceButtons(AXUIElementRef group, NSTimeInterval until) {
    NSMutableArray *queue = [NSMutableArray arrayWithObject:(__bridge id)group];
    NSUInteger buttons = 0;
    for (NSUInteger i = 0; i < queue.count && i < 32 && NSProcessInfo.processInfo.systemUptime < until; i++) {
        AXUIElementRef el = (__bridge AXUIElementRef)queue[i];
        NSString *role = stringValue(attr(el, kAXRoleAttribute));
        if ([role isEqual:@"AXButton"]) {
            if (isEnabled(el) && ++buttons == 2) return YES;
            continue;
        }
        if (![role isEqual:@"AXGroup"] && i != 0) continue;
        id children = attr(el, kAXChildrenAttribute);
        if ([children isKindOfClass:NSArray.class]) {
            NSUInteger count = MIN([children count], (NSUInteger)32 - queue.count);
            [queue addObjectsFromArray:[children subarrayWithRange:NSMakeRange(0, count)]];
        }
    }
    return NO;
}

static NSDictionary *windowState(AXUIElementRef window, NSString *source, NSTimeInterval until) {
    NSMutableArray *queue = [NSMutableArray arrayWithObject:(__bridge id)window];
    WindowSignals signals = {0};
    BOOL claude = [source isEqual:@"claudeApp"];
    NSString *title = @"", *sessionId = @"";
    CGPoint origin = CGPointZero;
    CGSize size = CGSizeZero;
    BOOL windowBounds = windowPoint(window, &origin) && windowSize(window, &size);
    for(NSUInteger i=0;i<queue.count && i<1500 && NSProcessInfo.processInfo.systemUptime<until;i++){
        if (windowNeedsInput(signals, claude)) break;
        AXUIElementRef el=(__bridge AXUIElementRef)queue[i];
        NSString *role=stringValue(attr(el,kAXRoleAttribute));
        if (claude && [role isEqual:@"AXWebArea"]) {
            NSString *candidate = stringValue(attr(el, kAXTitleAttribute));
            for (NSString *suffix in @[@" - Claude Code", @" – Claude Code"]) {
                if ([candidate hasSuffix:suffix] && candidate.length > suffix.length) {
                    title = [candidate substringToIndex:candidate.length - suffix.length];
                    break;
                }
            }
            id url = attr(el, kAXURLAttribute);
            if ([url isKindOfClass:NSString.class]) url = [NSURL URLWithString:url];
            if ([url isKindOfClass:NSURL.class] && [[url host] isEqual:@"claude.ai"]) {
                NSString *identifier = [url lastPathComponent];
                if ([identifier hasPrefix:@"local_"] && [[NSUUID alloc] initWithUUIDString:[identifier substringFromIndex:6]]) {
                    sessionId = [@"session-" stringByAppendingString:fingerprint([NSString stringWithFormat:@"claude/%@/", identifier])];
                }
            }
        }
        if (claude && [role isEqual:@"AXGroup"] && !signals.claudeChoice) {
            for (NSString *label in elementLabels(el, NO)) {
                if (isChoiceGroup(label) && hasChoiceButtons(el, until)) {
                    signals.claudeChoice = YES;
                    break;
                }
            }
        }
        if ([role isEqual:@"AXStaticText"]) {
            for (NSString *label in elementLabels(el, YES)) observeWindowLabel(&signals, label, NO, claude);
            continue;
        }
        if([@[@"AXTextArea",@"AXTextField",@"AXImage",@"AXLink",@"AXMenuBar"] containsObject:role])continue;
        if([role isEqual:@"AXButton"]||[role isEqual:@"AXMenuButton"]){
            NSArray<NSString *> *labels = elementLabels(el, NO);
            BOOL enabled = isEnabled(el);
            for (NSString *label in labels) {
                if (enabled || [controlState(label.lowercaseString) isEqual:@"rest"]) {
                    observeWindowLabel(&signals, label, YES, claude);
                }
            }
            NSString *name = ([labels[0] length] ? labels[0] : labels[1]).lowercaseString;
            BOOL stop = [@[@"stop", @"stopp", @"stoppen"] containsObject:name];
            BOOL send = [@[@"send", @"senden"] containsObject:name];
            CGPoint position;
            if (windowBounds && ((stop && enabled) || send) && windowPoint(el, &position) &&
                position.y >= origin.y + size.height * 0.65 && position.x >= origin.x + size.width * 0.4) {
                signals.working |= stop;
                signals.ready |= send;
            }
            continue;
        }
        id kids=attr(el,kAXChildrenAttribute);
        if([kids isKindOfClass:NSArray.class]){
            NSUInteger n=MIN([kids count],(NSUInteger)1750-queue.count);
            if(n)[queue addObjectsFromArray:[kids subarrayWithRange:NSMakeRange(0,n)]];
        }
    }
    NSString *status = windowNeedsInput(signals, claude) ? @"input" : signals.working ? @"work" :
        (signals.completed || signals.ready) ? @"rest" : @"open";
    return @{@"status":status, @"title":title, @"sessionId":sessionId};
}
static NSDictionary *desktopSnapshot(NSArray *enabled) {
    NSArray *sources=@[
        @[@"chatgpt",@"ChatGPT",@"gpt",@[@"com.openai.chat",@"com.openai.chatgpt"]],
        @[@"codex",@"Codex",@"gpt",@[@"com.openai.codex"]],
        @[@"claudeApp",@"Claude",@"claude",@[@"com.anthropic.claudefordesktop"]]];
    NSMutableArray *agents=[NSMutableArray array];NSMutableDictionary *diagnostics=[NSMutableDictionary dictionary];
    BOOL trusted=AXIsProcessTrusted();
    NSArray *apps=NSWorkspace.sharedWorkspace.runningApplications;
    for(NSArray *source in sources){
        NSString *key=source[0],*label=source[1],*provider=source[2];if(![enabled containsObject:key])continue;
        NSMutableArray *matches=[NSMutableArray array];
        for(NSRunningApplication *app in apps)if([source[3] containsObject:app.bundleIdentifier.lowercaseString])[matches addObject:app];
        NSUInteger start=agents.count;BOOL readOK=NO;
        for(NSRunningApplication *app in matches){
            if(!trusted)break;
            AXUIElementRef root=AXUIElementCreateApplication(app.processIdentifier);
            AXUIElementSetMessagingTimeout(root,.18);
            AXUIElementSetAttributeValue(root,CFSTR("AXManualAccessibility"),kCFBooleanTrue);
            id wins=attr(root,kAXWindowsAttribute);CFRelease(root);
            if(![wins isKindOfClass:NSArray.class])continue;
            readOK=YES;
            NSMutableDictionary *occurrences=[NSMutableDictionary dictionary];
            NSTimeInterval budget=NSProcessInfo.processInfo.systemUptime+2.5;
            for(id obj in wins){
                if(agents.count-start>=20)break;
                AXUIElementRef win=(__bridge AXUIElementRef)obj;
                NSString *sub=stringValue(attr(win,kAXSubroleAttribute));
                if(sub.length && ![sub isEqual:@"AXStandardWindow"])continue;
                NSString *title=stringValue(attr(win,kAXTitleAttribute));
                if([@[@"Settings",@"Einstellungen",@"Preferences"] containsObject:title])continue;
                NSDictionary *inspection = windowState(win,key,MIN(budget,NSProcessInfo.processInfo.systemUptime+1.8));
                if ([inspection[@"title"] length]) title = inspection[@"title"];
                NSString *doc=stringValue(attr(win,kAXDocumentAttribute));
                if ([inspection[@"sessionId"] length]) doc = inspection[@"sessionId"];
                NSString *base=doc.length?doc:(title.length?title:label);
                NSUInteger duplicate=[occurrences[base] unsignedIntegerValue];occurrences[base]=@(duplicate+1);
                NSString *hash=fingerprint([NSString stringWithFormat:@"%@/%@/%lu",key,base,(unsigned long)duplicate]);
                NSString *state=inspection[@"status"];
                NSDictionary *tasks=@{@"work":@"Die App verarbeitet eine Anfrage.",@"rest":@"Der Nachrichteneditor ist bereit.",
                    @"input": [key isEqual:@"claudeApp"] ? @"Claude zeigt eine Auswahlfrage." : @"Die Sitzung wartet auf deine Genehmigung.",
                    @"open":@"Das Fenster ist offen. Die App meldet keinen eindeutigen Arbeitsstatus."};
                [agents addObject:@{@"id":[@"app-" stringByAppendingString:hash],@"index":@([hash characterAtIndex:0]%10),
                    @"name":title.length?title:label,@"role":[label stringByAppendingString:@" · Fenster"],@"source":key,
                    @"sourceKey":key,@"provider":provider,@"status":state,@"task":tasks[state],@"estimated":@YES,
                    @"inputConfirmed":@([state isEqual:@"input"]), @"sessionId":inspection[@"sessionId"]}];
            }
        }
        NSInteger n=agents.count-start;
        NSString *msg=!matches.count?@"App ist geschlossen":!trusted?@"Bedienungshilfen freigeben":!readOK?@"Fenster aktuell nicht lesbar":n?[NSString stringWithFormat:@"%ld Fenster verbunden",(long)n]:@"Verbunden · kein offenes Fenster";
        diagnostics[key]=@{@"available":@(readOK),@"message":msg,@"count":@(n),@"provider":provider};
    }
    return @{@"agents":agents,@"sources":diagnostics,@"trusted":@(trusted)};
}

static NSString *receiverPath(void) {
    return [PixelwarteEventDirectory().stringByDeletingLastPathComponent stringByAppendingPathComponent:@"pixelwarte-event"];
}

static NSString *installReceiver(NSString *receiver) {
    NSFileManager *files = NSFileManager.defaultManager;
    NSString *support = receiver.stringByDeletingLastPathComponent;
    NSString *binary = NSBundle.mainBundle.executablePath;
    NSDictionary *attributes = @{NSFilePosixPermissions:@0700};
    if (![files createDirectoryAtPath:support withIntermediateDirectories:YES attributes:attributes error:NULL]) {
        return @"Der lokale Ordner für Pixelwarte konnte nicht angelegt werden.";
    }
    struct stat info;
    if (lstat(support.fileSystemRepresentation, &info) != 0 || !S_ISDIR(info.st_mode) ||
        info.st_uid != getuid() || (info.st_mode & 0022)) return @"Der Ordner für Pixelwarte ist nicht sicher beschreibbar.";
    if (lstat(receiver.fileSystemRepresentation, &info) == 0) {
        if (!S_ISREG(info.st_mode) || info.st_uid != getuid()) return @"Der Ereignisempfänger ist keine eigene reguläre Datei.";
        if ([files contentsEqualAtPath:binary andPath:receiver]) return nil;
    }
    NSString *staging = [support stringByAppendingPathComponent:NSUUID.UUID.UUIDString];
    if (![files copyItemAtPath:binary toPath:staging error:NULL]) return @"Der Ereignisempfänger konnte nicht kopiert werden.";
    if (rename(staging.fileSystemRepresentation, receiver.fileSystemRepresentation) != 0) {
        [files removeItemAtPath:staging error:NULL];
        return @"Der Ereignisempfänger konnte nicht eingerichtet werden.";
    }
    return nil;
}

static NSDictionary *configureLocalHooks(NSArray *sources, BOOL install) {
    NSString *directory = PixelwarteEventDirectory();
    NSString *receiver = receiverPath();
    NSString *error = install ? installReceiver(receiver) : nil;
    if (error) return @{@"error":error};
    return PixelwarteConfigureHooks(sources, install, NSHomeDirectory(), receiver, directory);
}

static BOOL codexRuntimeAvailable(void) {
    NSString *path = [PixelwarteCodexHome() stringByAppendingPathComponent:@"app-server-control/app-server-control.sock"];
    struct stat info;
    return lstat(path.fileSystemRepresentation, &info) == 0 && S_ISSOCK(info.st_mode) && info.st_uid == getuid();
}

static NSString *eventReport(NSString *source, NSInteger count, BOOL configured) {
    if (count == 1) return @"1 Sitzung · Statusmeldungen empfangen";
    if (count > 1) return [NSString stringWithFormat:@"%ld Sitzungen · Statusmeldungen empfangen", (long)count];
    if (!configured) return @"Ereignisanbindung noch nicht eingerichtet";
    if ([source isEqual:@"codex"]) return @"Wartet auf lokale Sitzung · Hooks in Codex prüfen";
    return @"Wartet auf lokale Sitzung im Code-Tab";
}

static NSString *sourceTitle(NSString *source, NSString *title) {
    return [NSString stringWithFormat:@"%@/%@", source, title];
}

static void appendDistinctWindows(NSMutableArray *agents, NSArray *windows) {
    NSCountedSet *titles = [NSCountedSet set];
    for (NSDictionary *agent in agents) {
        if ([agent[@"hasTitle"] boolValue] && ![agent[@"ended"] boolValue]) [titles addObject:sourceTitle(agent[@"source"], agent[@"name"])];
    }
    NSCountedSet *windowTitles = [NSCountedSet set];
    for (NSDictionary *window in windows) {
        NSString *source = [window[@"source"] isEqual:@"claudeApp"] ? @"claude" : window[@"source"];
        [windowTitles addObject:sourceTitle(source, window[@"name"])];
    }
    for (NSDictionary *window in windows) {
        NSString *source = [window[@"source"] isEqual:@"claudeApp"] ? @"claude" : window[@"source"];
        NSString *key = sourceTitle(source, window[@"name"]);
        BOOL uniqueTitle = [titles countForObject:key] == 1 && [windowTitles countForObject:key] == 1;
        NSString *sessionId = window[@"sessionId"];
        NSUInteger index = [agents indexOfObjectPassingTest:^BOOL(NSDictionary *candidate, NSUInteger idx, BOOL *stop) {
            if ([candidate[@"ended"] boolValue]) return NO;
            return (sessionId.length && [candidate[@"id"] isEqual:sessionId]) ||
                (uniqueTitle && [candidate[@"hasTitle"] boolValue] && [candidate[@"source"] isEqual:source] &&
                 [candidate[@"name"] isEqual:window[@"name"]]);
        }];
        if (index == NSNotFound) {
            [agents addObject:window];
        } else if ([window[@"inputConfirmed"] boolValue]) {
            NSMutableDictionary *matched = [agents[index] mutableCopy];
            matched[@"windowInput"] = @{@"sourceKey":window[@"sourceKey"], @"task":window[@"task"]};
            agents[index] = matched;
        }
    }
}

static NSData *statusToneWave(double pitch) {
    const uint32_t rate = 22050, count = 3308, bytes = count * 2;
    uint8_t header[44] = {
        'R','I','F','F',0,0,0,0,'W','A','V','E','f','m','t',' ',16,0,0,0,
        1,0,1,0,0,0,0,0,0,0,0,0,2,0,16,0,'d','a','t','a',0,0,0,0
    };
    const uint32_t fields[] = {
        CFSwapInt32HostToLittle(36 + bytes), CFSwapInt32HostToLittle(rate),
        CFSwapInt32HostToLittle(rate * 2), CFSwapInt32HostToLittle(bytes)
    };
    const size_t offsets[] = {4,24,28,40};
    for (size_t i = 0; i < 4; i++) memcpy(header + offsets[i], fields + i, sizeof(uint32_t));
    NSMutableData *wave = [NSMutableData dataWithBytes:header length:sizeof(header)];
    [wave increaseLengthBy:bytes];
    uint16_t *samples = (uint16_t *)((uint8_t *)wave.mutableBytes + sizeof(header));
    for (uint32_t i = 0; i < count; i++) {
        const double time = (double)i / rate;
        const double phase = 2 * M_PI * pitch * time;
        const double attack = MIN(1.0, time * 190.0);
        const double decay = 1.0 - (double)i / (count - 1);
        const double note = (sin(phase) * .86 + sin(phase * 2) * .14);
        const int16_t sample = (int16_t)(note * attack * decay * decay * 4800);
        samples[i] = CFSwapInt16HostToLittle((uint16_t)sample);
    }
    return wave;
}

// Claude Desktop führt Code-Sitzungen unter einer eigenen ID (local_…). Die Zuordnung zur
// CLI-Sitzungs-ID steht in claude-code-sessions/<konto>/<org>/local_*.json.
static NSString *claudeDesktopSession(NSString *cliId) {
    NSString *root=[NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/Claude/claude-code-sessions"];
    NSDirectoryEnumerator *walk=[NSFileManager.defaultManager enumeratorAtURL:[NSURL fileURLWithPath:root isDirectory:YES]
        includingPropertiesForKeys:@[NSURLContentModificationDateKey] options:NSDirectoryEnumerationSkipsHiddenFiles errorHandler:nil];
    NSCharacterSet *invalid=[[NSCharacterSet characterSetWithCharactersInString:@"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-_"] invertedSet];
    NSString *best=nil;NSDate *bestDate=NSDate.distantPast;
    for(NSURL *url in walk){
        if(walk.level>3){[walk skipDescendants];continue;}
        NSString *file=url.lastPathComponent;
        if(![file hasPrefix:@"local_"]||![file.pathExtension isEqual:@"json"])continue;
        NSNumber *size=nil;[url getResourceValue:&size forKey:NSURLFileSizeKey error:nil];
        if(size.unsignedLongLongValue>8*1024*1024)continue;
        NSData *data=[NSData dataWithContentsOfURL:url];
        id record=data?[NSJSONSerialization JSONObjectWithData:data options:0 error:nil]:nil;
        if(![record isKindOfClass:NSDictionary.class])continue;
        if(![record[@"cliSessionId"] isEqual:cliId]&&![record[@"lastAssistantCliSessionId"] isEqual:cliId])continue;
        NSString *sid=stringValue(record[@"sessionId"]);
        if(![sid hasPrefix:@"local_"]||sid.length>70||[sid rangeOfCharacterFromSet:invalid].location!=NSNotFound)continue;
        NSDate *modified=nil;[url getResourceValue:&modified forKey:NSURLContentModificationDateKey error:nil];
        if(!best||[modified compare:bestDate]==NSOrderedDescending){best=sid;bestDate=modified?:NSDate.distantPast;}
    }
    return best;
}

@interface Desktop : NSObject<NSApplicationDelegate,WKScriptMessageHandlerWithReply,WKNavigationDelegate>
@property(strong) NSWindow *window;
@property(strong) WKWebView *view;
@property(strong) dispatch_queue_t worker;
@property(strong) NSSound *statusSound;
@property(strong) NSPanel *attentionPanel;
@property(strong) NSTextField *attentionText;
@property(strong) NSButton *attentionOpen;
@property(strong) NSButton *attentionShow;
@property(strong) NSButton *attentionLater;
@property(strong) NSMutableSet<NSString *> *knownInputs;
@property(strong) NSArray *attentionAgents;
@property(strong) NSTimer *monitorTimer;
@property BOOL english;
@end
@implementation Desktop
- (NSString *)german:(NSString *)german english:(NSString *)english {
    return self.english ? english : german;
}
- (void)refreshMainMenu {
    NSMenu *bar = [NSMenu new];
    NSMenuItem *app = [NSMenuItem new];
    [bar addItem:app];
    app.submenu = [NSMenu new];
    [app.submenu addItemWithTitle:[self german:@"Pixelwarte beenden" english:@"Quit Pixelwarte"]
                          action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenuItem *edit = [NSMenuItem new];
    [bar addItem:edit];
    edit.submenu = [[NSMenu alloc] initWithTitle:[self german:@"Bearbeiten" english:@"Edit"]];
    for (NSArray *item in @[@[@"Ausschneiden",@"Cut",@"cut:",@"x"], @[@"Kopieren",@"Copy",@"copy:",@"c"],
                            @[@"Einsetzen",@"Paste",@"paste:",@"v"], @[@"Alles auswählen",@"Select All",@"selectAll:",@"a"]]) {
        [edit.submenu addItemWithTitle:[self german:item[0] english:item[1]]
                               action:NSSelectorFromString(item[2]) keyEquivalent:item[3]];
    }
    NSApp.mainMenu = bar;
}
- (void)applicationDidFinishLaunching:(NSNotification *)note {
    self.knownInputs = [NSMutableSet set];
    self.english = ![[NSUserDefaults.standardUserDefaults stringForKey:@"PixelwarteLanguage"] isEqualToString:@"de"];
    self.monitorTimer = [NSTimer scheduledTimerWithTimeInterval:3 repeats:YES block:^(NSTimer *timer) {
        // Native timer also runs when WebKit throttles a hidden/minimized window.
        [self.view evaluateJavaScript:@"if (typeof pollLive === 'function' && sourceSettings.live) void pollLive();" completionHandler:nil];
    }];
    self.worker=dispatch_queue_create("pixelwarte.monitor",DISPATCH_QUEUE_SERIAL);
    dispatch_async(self.worker, ^{
        NSString *receiver = receiverPath();
        if ([NSFileManager.defaultManager isExecutableFileAtPath:receiver] &&
            (PixelwarteHooksConfigured(@"codex", NSHomeDirectory()) || PixelwarteHooksConfigured(@"claude", NSHomeDirectory()))) {
            NSMutableArray *sources = [NSMutableArray array];
            for (NSString *source in @[@"codex", @"claude"])
                if (PixelwarteHooksConfigured(source, NSHomeDirectory())) [sources addObject:source];
            NSString *error = installReceiver(receiver);
            if (!error) PixelwarteConfigureHooks(sources, YES, NSHomeDirectory(), receiver, PixelwarteEventDirectory());
            if (error) NSLog(@"Pixelwarte: %@", error);
        }
    });
    [self refreshMainMenu];
    WKWebViewConfiguration *config=[WKWebViewConfiguration new];
    [config.userContentController addUserScript:[[WKUserScript alloc]
        initWithSource:self.english ? @"window.pixelwarteNativeLanguage = 'en'" : @"window.pixelwarteNativeLanguage = 'de'"
        injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
    [config.userContentController addScriptMessageHandlerWithReply:self contentWorld:WKContentWorld.pageWorld name:@"pixelwarte"];
    self.window=[[NSWindow alloc]initWithContentRect:NSMakeRect(0,0,1100,760) styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"Pixelwarte";self.window.minSize=NSMakeSize(650,480);[self.window center];[self.window setFrameAutosaveName:@"Pixelwarte"];
    self.view=[[WKWebView alloc]initWithFrame:self.window.contentView.bounds configuration:config];
    self.view.navigationDelegate=self;self.window.contentView=self.view;
    NSURL *index=[NSBundle.mainBundle URLForResource:@"index" withExtension:@"html"];
    [self.view loadFileURL:index allowingReadAccessToURL:index.URLByDeletingLastPathComponent];
    [self.window makeKeyAndOrderFront:nil];[NSApp activateIgnoringOtherApps:YES];
}
- (void)dismissAttention:(id)sender {
    [self.attentionPanel orderOut:nil];
}
- (void)showPixelwarte:(id)sender {
    [self.attentionPanel orderOut:nil];
    [self.window deminiaturize:nil];
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
}
- (void)openAttention:(id)sender {
    [self.attentionPanel orderOut:nil];
    [self.view evaluateJavaScript:@"window.pixelwarteOpenAttention()" completionHandler:nil];
}
- (void)syncAttention:(NSArray *)agents sound:(BOOL)sound {
    NSMutableSet *current = [NSMutableSet set];
    BOOL fresh = NO;
    for (NSDictionary *agent in agents) {
        if (![agent isKindOfClass:NSDictionary.class] || !stringValue(agent[@"id"]).length) continue;
        NSString *key = [NSString stringWithFormat:@"%@/%@", agent[@"id"], agent[@"since"] ?: @0];
        [current addObject:key];
        if (![self.knownInputs containsObject:key]) fresh = YES;
    }
    self.knownInputs = current;
    self.attentionAgents = agents;
    NSApp.dockTile.badgeLabel = current.count ? [NSString stringWithFormat:@"%lu", (unsigned long)current.count] : nil;
    if (!current.count) { [self.attentionPanel orderOut:nil]; return; }
    if (!self.attentionPanel) {
        self.attentionPanel = [[NSPanel alloc] initWithContentRect:NSMakeRect(0,0,420,185)
            styleMask:NSWindowStyleMaskTitled|NSWindowStyleMaskNonactivatingPanel backing:NSBackingStoreBuffered defer:NO];
        self.attentionPanel.level = NSFloatingWindowLevel;
        self.attentionPanel.hidesOnDeactivate = NO;
        self.attentionPanel.collectionBehavior = NSWindowCollectionBehaviorCanJoinAllSpaces|NSWindowCollectionBehaviorFullScreenAuxiliary;
        self.attentionText = [NSTextField wrappingLabelWithString:@""];
        self.attentionText.frame = NSMakeRect(20,65,380,100);
        self.attentionText.font = [NSFont systemFontOfSize:15 weight:NSFontWeightMedium];
        [self.attentionPanel.contentView addSubview:self.attentionText];
        self.attentionOpen = [NSButton buttonWithTitle:@"" target:self action:@selector(openAttention:)];
        self.attentionOpen.frame = NSMakeRect(256,16,148,34);
        [self.attentionPanel.contentView addSubview:self.attentionOpen];
        self.attentionShow = [NSButton buttonWithTitle:@"" target:self action:@selector(showPixelwarte:)];
        self.attentionShow.frame = NSMakeRect(106,16,140,34);
        [self.attentionPanel.contentView addSubview:self.attentionShow];
        self.attentionLater = [NSButton buttonWithTitle:@"" target:self action:@selector(dismissAttention:)];
        self.attentionLater.frame = NSMakeRect(16,16,80,34);
        [self.attentionPanel.contentView addSubview:self.attentionLater];
    }
    self.attentionPanel.title = [self german:@"Pixelwarte · Deine Eingabe wird benötigt" english:@"Pixelwarte · Your input is needed"];
    self.attentionOpen.title = [self german:@"Agent öffnen" english:@"Open Agent"];
    self.attentionShow.title = [self german:@"Zur Pixelwarte" english:@"Show Pixelwarte"];
    self.attentionLater.title = [self german:@"Später" english:@"Later"];
    NSMutableArray *names = [NSMutableArray array];
    for (NSDictionary *agent in agents) {
        NSString *name = stringValue(agent[@"name"]);
        if (name.length) [names addObject:[name substringToIndex:MIN(name.length,90)]];
        if (names.count == 3) break;
    }
    NSString *request = current.count == 1
        ? [self german:@"Wartet auf deine Antwort oder Freigabe." english:@"Waiting for your reply or approval."]
        : [self german:@"Mehrere Agenten brauchen deine Antwort oder Freigabe." english:@"Multiple agents need your reply or approval."];
    self.attentionText.stringValue = [NSString stringWithFormat:@"%@\n\n%@", [names componentsJoinedByString:@"\n"], request];
    if (fresh) {
        NSRect frame = (self.window.screen ?: NSScreen.mainScreen).visibleFrame;
        [self.attentionPanel setFrameTopLeftPoint:NSMakePoint(NSMaxX(frame)-440,NSMaxY(frame)-20)];
        [self.attentionPanel orderFrontRegardless];
        [NSApp requestUserAttention:NSInformationalRequest];
        if (sound) {
            [self.statusSound stop];
            self.statusSound = [[NSSound alloc] initWithData:statusToneWave(880)];
            [self.statusSound play];
        }
    }
}
- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action decisionHandler:(void(^)(WKNavigationActionPolicy))decision {
    NSURL *url=action.request.URL;
    NSURL *index=[NSBundle.mainBundle URLForResource:@"index" withExtension:@"html"];
    decision(url.isFileURL && [url.path isEqual:index.path]?WKNavigationActionPolicyAllow:WKNavigationActionPolicyCancel);
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender {return YES;}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message replyHandler:(void (^)(id, NSString *))reply {
    if(!message.frameInfo.isMainFrame || ![message.body isKindOfClass:NSDictionary.class]){
        reply(nil,[self german:@"Unbekannte Anfrage." english:@"Unknown request."]);return;
    }
    NSDictionary *body=message.body;NSString *op=body[@"op"];
    if ([op isEqual:@"language"]) {
        NSString *language = stringValue(body[@"language"]);
        if (![@[@"de", @"en"] containsObject:language]) { reply(@NO, nil); return; }
        BOOL english = [language isEqualToString:@"en"];
        if (self.english != english) {
            self.english = english;
            [NSUserDefaults.standardUserDefaults setObject:language forKey:@"PixelwarteLanguage"];
            [self refreshMainMenu];
            [self syncAttention:self.attentionAgents sound:NO];
        }
        reply(@YES, nil); return;
    }
    if ([op isEqual:@"input-alerts"] && [body[@"agents"] isKindOfClass:NSArray.class]) {
        [self syncAttention:body[@"agents"] sound:[body[@"sound"] boolValue]];
        reply(@YES, nil); return;
    }
    if ([op isEqual:@"show-inputs"]) {
        [self showPixelwarte:nil];
        reply(@YES, nil); return;
    }
    if ([op isEqual:@"status-tone-stop"]) {
        [self.statusSound stop];
        reply(@YES, nil);
        return;
    }
    if ([op isEqual:@"status-tone"]) {
        NSDictionary *pitches = @{@"work":@587, @"rest":@392, @"input":@880, @"open":@494, @"done":@740};
        NSNumber *pitch = pitches[stringValue(body[@"status"])];
        if (!pitch) { reply(@NO, nil); return; }
        [self.statusSound stop];
        self.statusSound = [[NSSound alloc] initWithData:statusToneWave(pitch.doubleValue)];
        reply(@([self.statusSound play]), nil);
        return;
    }
    if ([op isEqual:@"open-session"]) {
        // Öffnet die Sitzung in Claude bzw. Codex. Die URL baut Pixelwarte selbst, die Seite liefert nur Quelle + UUID.
        NSString *source=stringValue(body[@"source"]), *target=stringValue(body[@"target"]).lowercaseString;
        NSDictionary *bundles=@{@"claude":@"com.anthropic.claudefordesktop",@"claudeApp":@"com.anthropic.claudefordesktop",
                                @"codex":@"com.openai.codex",@"chatgpt":@"com.openai.chat"};
        NSString *bundle=bundles[source];
        if(!bundle){reply(@{@"ok":@NO},nil);return;}
        BOOL uuid=target.length==36&&[[NSUUID alloc] initWithUUIDString:target]!=nil;
        dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED,0), ^{
            NSURL *url=nil;
            if(uuid&&[source isEqual:@"claude"]){
                NSString *local=claudeDesktopSession(target);
                if(local)url=[NSURL URLWithString:[@"claude://code/continue?session=" stringByAppendingString:local]];
            } else if(uuid&&[source isEqual:@"codex"]){
                url=[NSURL URLWithString:[@"codex://threads/" stringByAppendingString:target]];
            }
            dispatch_async(dispatch_get_main_queue(), ^{
                NSWorkspace *ws=NSWorkspace.sharedWorkspace;
                BOOL ok=url&&[ws openURL:url];
                if(!ok){
                    NSURL *app=[ws URLForApplicationWithBundleIdentifier:bundle];
                    if(!app&&[source isEqual:@"chatgpt"])app=[ws URLForApplicationWithBundleIdentifier:@"com.openai.chatgpt"];
                    if(app){[ws openApplicationAtURL:app configuration:[NSWorkspaceOpenConfiguration configuration] completionHandler:nil];ok=YES;}
                }
                reply(@{@"ok":@(ok),@"exact":@(url!=nil)},nil);
            });
        });
        return;
    }
    if([op isEqual:@"permission"]){
        AXIsProcessTrustedWithOptions((__bridge CFDictionaryRef)@{(__bridge NSString *)kAXTrustedCheckOptionPrompt:@YES});
        [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:@"x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility"]];
        reply(@YES,nil);return;
    }
    if ([op isEqual:@"hooks"] && [body[@"sources"] isKindOfClass:NSArray.class]) {
        NSArray *sources = body[@"sources"];
        BOOL install = [body[@"install"] isEqual:@YES];
        dispatch_async(self.worker, ^{
            NSDictionary *result = configureLocalHooks(sources, install);
            dispatch_async(dispatch_get_main_queue(), ^{ reply(result, nil); });
        });
        return;
    }
    if ([op isEqual:@"event-sources"] && [body[@"sources"] isKindOfClass:NSArray.class]) {
        NSArray *sources = body[@"sources"];
        dispatch_async(self.worker, ^{
            BOOL ok = PixelwarteSetEventSources(sources, PixelwarteEventDirectory());
            dispatch_async(dispatch_get_main_queue(), ^{ reply(@(ok), nil); });
        });
        return;
    }
    if(![op isEqual:@"snapshot"]||![body[@"sources"] isKindOfClass:NSArray.class]){
        reply(nil,[self german:@"Unbekannte Quelle." english:@"Unknown source."]);return;
    }
    NSArray *enabled=body[@"sources"];
    // Wie viele Tage inaktive Sitzungen noch geliefert werden (Einstellung in der Sichtbarkeit, 1–14).
    NSTimeInterval retention=24*60*60;
    if([body[@"retentionDays"] isKindOfClass:NSNumber.class]){
        double days=[body[@"retentionDays"] doubleValue];
        if(isfinite(days)&&days>=1&&days<=14)retention=days*24*60*60;
    }
    dispatch_async(self.worker, ^{
        NSMutableArray *eventSources = [NSMutableArray array];
        NSMutableArray *windowSources = [NSMutableArray array];
        if ([enabled containsObject:@"codexEvents"]) [eventSources addObject:@"codex"];
        if ([enabled containsObject:@"claudeEvents"]) [eventSources addObject:@"claude"];
        for (NSString *key in @[@"chatgpt", @"codex", @"claudeApp"]) {
            if ([enabled containsObject:key]) [windowSources addObject:key];
        }
        NSString *directory = PixelwarteEventDirectory();
        NSMutableDictionary *configured = [NSMutableDictionary dictionary];
        NSMutableArray *connectedSources = [NSMutableArray array];
        for (NSString *eventSource in eventSources) {
            BOOL ready = PixelwarteHooksConfigured(eventSource, NSHomeDirectory());
            configured[eventSource] = @(ready);
            if (ready) [connectedSources addObject:eventSource];
        }
        NSDictionary *sessions = PixelwarteSessionsRetaining(connectedSources, directory, retention);
        NSDictionary *counts = sessions[@"counts"];
        NSDictionary *desktop=desktopSnapshot(windowSources);
        NSMutableDictionary *details=[desktop[@"sources"] mutableCopy];
        NSMutableArray *agents=[sessions[@"agents"] mutableCopy];
        for (NSString *eventSource in eventSources) {
            NSString *key = [eventSource isEqual:@"codex"] ? @"codexEvents" : @"claudeEvents";
            NSString *provider = [eventSource isEqual:@"codex"] ? @"gpt" : @"claude";
            NSInteger count = [counts[eventSource] integerValue];
            details[key] = @{@"available":@(count > 0), @"configured":configured[eventSource], @"count":@(count), @"provider":provider,
                             @"message":eventReport(eventSource, count, [configured[eventSource] boolValue])};
        }
        NSMutableArray *terminalSources = [NSMutableArray array];
        for (NSString *key in @[@"gpt", @"claude"]) if ([enabled containsObject:key]) [terminalSources addObject:key];
        NSMutableArray *snapshotSources = [terminalSources mutableCopy];
        if (![terminalSources containsObject:@"gpt"] && [counts[@"codex"] integerValue] > 0 && codexRuntimeAvailable()) {
            [snapshotSources addObject:@"codex-status"];
        }
        if(snapshotSources.count){
            NSString *err=@"Python 3 fehlt. Die App-Fenster können weiterhin verbunden werden.";
            NSMutableArray *paths=[@[@"/opt/homebrew/bin/python3",@"/usr/local/bin/python3"] mutableCopy];
            if([[NSFileManager defaultManager]fileExistsAtPath:@"/Library/Developer/CommandLineTools/usr/bin/python3"])[paths addObject:@"/usr/bin/python3"];
            for(NSString *path in paths){
                if(![NSFileManager.defaultManager isExecutableFileAtPath:path])continue;
                NSTask *task=[NSTask new];task.executableURL=[NSURL fileURLWithPath:path];
                task.arguments=[@[@"-I",@"-B",[NSBundle.mainBundle pathForResource:@"local_monitor" ofType:@"py"],@"--snapshot"] arrayByAddingObjectsFromArray:snapshotSources];
                NSMutableDictionary *env=[NSProcessInfo.processInfo.environment mutableCopy];env[@"PATH"]=[NSString stringWithFormat:@"%@/.local/bin:/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin",NSHomeDirectory()];task.environment=env;
                NSPipe *pipe=[NSPipe pipe];task.standardOutput=pipe;task.standardError=[NSFileHandle fileHandleWithNullDevice];
                NSError *error=nil;
                if(![task launchAndReturnError:&error])continue;
                NSData *d=[pipe.fileHandleForReading readDataToEndOfFile];[task waitUntilExit];
                NSDictionary *snapshot=[NSJSONSerialization JSONObjectWithData:d options:0 error:nil];
                if(![snapshot isKindOfClass:NSDictionary.class]||![snapshot[@"agents"] isKindOfClass:NSArray.class]){err=@"Terminal-Monitor konnte nicht starten.";continue;}
                NSMutableSet *seen = [NSMutableSet setWithArray:[agents valueForKey:@"id"]];
                ContextMetrics *context = [ContextMetrics new];
                for (NSDictionary *agent in snapshot[@"agents"]) {
                    NSString *identifier = agent[@"id"];
                    NSString *eventId = agent[@"eventId"];
                    if (eventId && [seen containsObject:eventId]) {
                        if ([agent[@"runtimeStatus"] isEqual:@YES]) {
                            NSUInteger index = [agents indexOfObjectPassingTest:^BOOL(NSDictionary *candidate, NSUInteger idx, BOOL *stop) {
                                return [candidate[@"id"] isEqual:eventId];
                            }];
                            if (index != NSNotFound) {
                                NSMutableDictionary *confirmed = [agents[index] mutableCopy];
                                if ([@[@"async-question",@"tool-question"] containsObject:confirmed[@"inputKind"]] && [confirmed[@"inputConfirmed"] boolValue]) continue;
                                confirmed[@"status"] = agent[@"status"];
                                confirmed[@"task"] = agent[@"task"];
                                confirmed[@"inputConfirmed"] = agent[@"inputConfirmed"] ?: @NO;
                                confirmed[@"question"] = agent[@"question"];
                                agents[index] = confirmed;
                            }
                        }
                        continue;
                    }
                    if (!identifier || [seen containsObject:identifier] || ![terminalSources containsObject:agent[@"sourceKey"]]) continue;
                    NSMutableDictionary *record = [agent mutableCopy];
                    NSString *path = stringValue(record[@"contextPath"]);
                    if (path.length) {
                        NSDictionary *metrics = [record[@"provider"] isEqual:@"claude"]
                            ? [context claude:path session:stringValue(record[@"contextSession"]) environment:@{}]
                            : [context codex:path fallbackModel:@""];
                        [record addEntriesFromDictionary:metrics];
                    }
                    [record removeObjectsForKeys:@[@"contextPath", @"contextSession", @"title"]];
                    [agents addObject:record];
                    [seen addObject:identifier];
                }
                for (NSString *key in terminalSources) if (snapshot[@"providers"][key]) details[key] = snapshot[@"providers"][key];
                err=nil;break;
            }
            if(err)for(NSString *k in terminalSources)details[k]=@{@"available":@NO,@"message":err,@"count":@0};
        }
        appendDistinctWindows(agents, desktop[@"agents"]);
        NSMutableDictionary *combined=[NSMutableDictionary dictionary];
        for(NSString *p in @[@"gpt",@"claude"]){
            BOOL ok=NO;NSMutableArray *lines=[NSMutableArray array];
            for(NSString *k in @[@"codexEvents", @"claudeEvents", @"gpt", @"claude", @"codex", @"chatgpt", @"claudeApp"]){
                if(details[k] && [(details[k][@"provider"]?:k) isEqual:p]){ok|=[details[k][@"available"]boolValue];[lines addObject:details[k][@"message"]];}
            }
            combined[p]=@{@"available":@(ok),@"messages":lines,
                          @"message":lines.count?[lines componentsJoinedByString:@" · "]:@"Quelle im Menü Verbindungen auswählen."};
        }
        NSDictionary *result=@{@"connected":@YES,@"agents":agents,@"providers":combined,@"sources":details,@"trusted":desktop[@"trusted"]};
        dispatch_async(dispatch_get_main_queue(),^{reply(result,nil);});
    });
}
@end
int main(int argc,const char *argv[]){
    @autoreleasepool{
        if (argc == 4 && strcmp(argv[1], "--session-event") == 0) {
            PixelwarteReceiveEvent(@(argv[2]), @(argv[3]));
            return 0;
        }
        if (argc == 3 && strcmp(argv[1], "--session-snapshot") == 0) {
            NSDictionary *snapshot = PixelwarteSessions(@[@"codex", @"claude"], @(argv[2]));
            NSData *json = [NSJSONSerialization dataWithJSONObject:snapshot options:0 error:NULL];
            fwrite(json.bytes, 1, json.length, stdout);
            fputc('\n', stdout);
            return 0;
        }
        if(argc==2 && strcmp(argv[1],"--diagnose")==0){
            NSDictionary *s=desktopSnapshot(@[@"chatgpt",@"codex",@"claudeApp"]);
            NSDictionary *summary=@{@"trusted":s[@"trusted"],@"sources":s[@"sources"]};
            puts([[[NSString alloc]initWithData:[NSJSONSerialization dataWithJSONObject:summary options:0 error:nil] encoding:NSUTF8StringEncoding] UTF8String]);return 0;
        }
        [NSApplication sharedApplication];[NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];Desktop *delegate=[Desktop new];NSApp.delegate=delegate;[NSApp run];
    }
    return 0;
}
