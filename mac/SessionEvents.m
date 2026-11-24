#import "SessionEvents.h"
#import "ContextMetrics.h"
#import "CodexQuestions.h"
#import <CommonCrypto/CommonDigest.h>
#import <errno.h>
#import <fcntl.h>
#import <math.h>
#import <sys/file.h>
#import <sys/stat.h>
#import <unistd.h>

static const NSUInteger EventInputLimit = 16 * 1024 * 1024;
static const NSTimeInterval StaleInterval = 2 * 60 * 60;
static const NSTimeInterval RetentionInterval = 24 * 60 * 60;
// Sitzungsdateien bleiben bis zur längsten wählbaren Listendauer (14 Tage) liegen; angezeigt wird nach Einstellung.
static const NSTimeInterval MaxRetentionInterval = 14 * 24 * 60 * 60;
static const NSTimeInterval QuestionGrace = 6;

static NSString *String(id value) {
    return [value isKindOfClass:NSString.class] ? value : @"";
}

static NSDictionary *Dictionary(id value) {
    return [value isKindOfClass:NSDictionary.class] ? value : @{};
}

static NSDictionary *ReadObject(NSString *path, NSUInteger limit) {
    int fd = open(path.fileSystemRepresentation, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) return nil;
    struct stat info;
    if (fstat(fd, &info) != 0 || !S_ISREG(info.st_mode) || info.st_size > limit) {
        close(fd);
        return nil;
    }
    NSFileHandle *file = [[NSFileHandle alloc] initWithFileDescriptor:fd closeOnDealloc:YES];
    NSData *data = [file readDataUpToLength:limit + 1 error:NULL];
    [file closeFile];
    if (data.length > limit || !data.length) return nil;
    id object = [NSJSONSerialization JSONObjectWithData:data options:0 error:NULL];
    return [object isKindOfClass:NSDictionary.class] ? object : nil;
}

static BOOL WriteObject(NSDictionary *value, NSString *path) {
    NSData *data = [NSJSONSerialization dataWithJSONObject:value options:NSJSONWritingPrettyPrinted error:NULL];
    return data && [data writeToFile:path options:NSDataWritingAtomic error:NULL];
}

static void EndSession(NSString *path, NSDictionary *record) {
    if ([record[@"status"] isEqual:@"rest"] && record[@"completedAt"]) {
        NSMutableDictionary *finished = [record mutableCopy];
        finished[@"ended"] = @YES;
        WriteObject(finished, path);
    } else {
        [NSFileManager.defaultManager removeItemAtPath:path error:NULL];
    }
}

static NSString *Hash(NSString *key) {
    NSData *data = [key dataUsingEncoding:NSUTF8StringEncoding];
    unsigned char digest[CC_SHA256_DIGEST_LENGTH];
    CC_SHA256(data.bytes, (CC_LONG)data.length, digest);
    NSMutableString *hex = [NSMutableString string];
    for (int i = 0; i < 12; i++) [hex appendFormat:@"%02x", digest[i]];
    return hex;
}

NSString *PixelwarteEventDirectory(void) {
    return [NSHomeDirectory() stringByAppendingPathComponent:@"Library/Application Support/Pixelwarte/Sessions"];
}

static BOOL PrivateDirectory(NSString *path) {
    NSFileManager *files = NSFileManager.defaultManager;
    if (![files createDirectoryAtPath:path withIntermediateDirectories:YES
                            attributes:@{NSFilePosixPermissions:@0700} error:NULL]) return NO;
    struct stat info;
    return lstat(path.fileSystemRepresentation, &info) == 0 && S_ISDIR(info.st_mode) &&
           info.st_uid == getuid() && !(info.st_mode & 0077);
}

static BOOL ValidSource(NSString *source) {
    return [@[@"codex", @"claude"] containsObject:source];
}

static NSString *SourceSettingsPath(NSString *directory) {
    return [directory.stringByDeletingLastPathComponent stringByAppendingPathComponent:@"Sources.json"];
}

BOOL PixelwarteSetEventSources(NSArray *enabled, NSString *directory) {
    NSString *path = SourceSettingsPath(directory);
    NSDictionary *previous = ReadObject(path, 4096) ?: @{};
    NSMutableDictionary *next = [previous mutableCopy];
    for (NSString *source in @[@"codex", @"claude"]) {
        NSDictionary *old = Dictionary(previous[source]);
        BOOL wasEnabled = ![old[@"enabled"] isEqual:@NO];
        BOOL active = [enabled containsObject:source];
        if (wasEnabled == active) continue;
        next[source] = @{@"enabled":@(active), @"cutoff":@(NSDate.date.timeIntervalSince1970)};
    }
    if ([next isEqual:previous]) return YES;
    if (!PrivateDirectory(directory.stringByDeletingLastPathComponent)) return NO;
    return WriteObject(next, path);
}

static BOOL SessionFile(NSString *file) {
    return [file.pathExtension isEqual:@"json"] && file.stringByDeletingPathExtension.length == 24 &&
        [file.stringByDeletingPathExtension rangeOfCharacterFromSet:
         [[NSCharacterSet characterSetWithCharactersInString:@"0123456789abcdef"] invertedSet]].location == NSNotFound;
}

static NSDictionary *CodexTitles(void) {
    NSString *path = [PixelwarteCodexHome() stringByAppendingPathComponent:@"session_index.jsonl"];
    int fd = open(path.fileSystemRepresentation, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) return @{};
    struct stat info;
    if (fstat(fd, &info) != 0 || !S_ISREG(info.st_mode) || info.st_size <= 0) {
        close(fd);
        return @{};
    }
    off_t start = MAX((off_t)0, info.st_size - 256 * 1024);
    NSMutableData *tail = [NSMutableData dataWithLength:(NSUInteger)(info.st_size - start)];
    ssize_t bytes = pread(fd, tail.mutableBytes, tail.length, start);
    close(fd);
    if (bytes <= 0) return @{};
    const char *text = tail.bytes;
    if (start > 0) {
        const char *newline = memchr(text, '\n', (NSUInteger)bytes);
        if (!newline) return @{};
        bytes -= newline + 1 - text;
        text = newline + 1;
    }
    NSString *contents = [[NSString alloc] initWithBytes:text length:(NSUInteger)bytes encoding:NSUTF8StringEncoding];
    NSMutableDictionary *titles = [NSMutableDictionary dictionary];
    for (NSString *line in [contents componentsSeparatedByString:@"\n"]) {
        if (![line hasPrefix:@"{"]) continue;
        NSDictionary *row = Dictionary([NSJSONSerialization JSONObjectWithData:[line dataUsingEncoding:NSUTF8StringEncoding]
                                                                        options:0 error:NULL]);
        NSString *identity = String(row[@"id"]);
        NSString *title = String(row[@"thread_name"]);
        if (!identity.length || !title.length) continue;
        NSString *key = Hash([NSString stringWithFormat:@"codex/%@/", identity]);
        titles[key] = [title substringToIndex:MIN(title.length, 120)];
    }
    return titles;
}

// Sitzungs-UUID zum Öffnen in Claude bzw. Codex: aus dem Transkriptnamen (Claude: <uuid>.jsonl,
// Codex: rollout-…-<uuid>.jsonl), sonst aus der gemeldeten Sitzungs-ID.
static NSString *OpenIdentifier(NSString *transcript, NSString *session) {
    NSString *name = transcript.lastPathComponent.stringByDeletingPathExtension;
    NSMutableArray *candidates = [NSMutableArray array];
    if (name.length >= 36) [candidates addObject:[name substringFromIndex:name.length - 36]];
    if (session.length == 36) [candidates addObject:session];
    for (NSString *candidate in candidates) {
        if ([[NSUUID alloc] initWithUUIDString:candidate]) return candidate.lowercaseString;
    }
    return @"";
}

// Records from Pixelwarte 1.1 only have the hashed identifier, not the rollout path.
static NSDictionary *RecentCodexRollouts(NSDate *now) {
    NSString *root = [PixelwarteCodexHome() stringByAppendingPathComponent:@"sessions"];
    NSDateFormatter *formatter = [NSDateFormatter new];
    formatter.locale = [NSLocale localeWithLocaleIdentifier:@"en_US_POSIX"];
    formatter.dateFormat = @"yyyy/MM/dd";
    NSMutableDictionary *rollouts = [NSMutableDictionary dictionary];
    for (NSInteger offset = 0; offset < 3; offset++) {
        NSDate *date = [NSCalendar.currentCalendar dateByAddingUnit:NSCalendarUnitDay value:-offset toDate:now options:0];
        NSString *folder = [root stringByAppendingPathComponent:[formatter stringFromDate:date]];
        NSArray *files = [NSFileManager.defaultManager contentsOfDirectoryAtPath:folder error:NULL];
        for (NSString *file in files) {
            NSString *stem = file.stringByDeletingPathExtension;
            if (![file.pathExtension isEqual:@"jsonl"] || ![stem hasPrefix:@"rollout-"] || stem.length < 44) continue;
            NSString *identity = [stem substringFromIndex:stem.length - 36];
            if (![[NSUUID alloc] initWithUUIDString:identity]) continue;
            NSString *key = Hash([NSString stringWithFormat:@"codex/%@/", identity]);
            rollouts[key] = [folder stringByAppendingPathComponent:file];
        }
    }
    return rollouts;
}

static NSString *ToolName(NSString *name) {
    NSString *last = [name.lowercaseString componentsSeparatedByString:@"."].lastObject;
    return [last componentsSeparatedByString:@"__"].lastObject ?: @"";
}

static BOOL SameTool(NSString *a, NSString *b) {
    a = ToolName(a); b = ToolName(b);
    if ([a isEqual:b]) return YES;
    NSSet *shell = [NSSet setWithArray:@[@"bash", @"exec_command", @"shell_command"]];
    NSSet *edit = [NSSet setWithArray:@[@"apply_patch", @"write", @"edit"]];
    return ([shell containsObject:a] && [shell containsObject:b]) ||
           ([edit containsObject:a] && [edit containsObject:b]);
}

static NSData *ReadHookInput(void) {
    NSFileHandle *input = NSFileHandle.fileHandleWithStandardInput;
    NSMutableData *data = [NSMutableData data];
    while (data.length <= EventInputLimit) {
        NSUInteger length = MIN(65536, EventInputLimit + 1 - data.length);
        NSData *chunk = [input readDataUpToLength:length error:NULL];
        if (!chunk) return nil;
        if (!chunk.length) return data;
        [data appendData:chunk];
    }
    return nil;
}

static NSString *InputEvidence(NSString *source, NSString *event, NSDictionary *item) {
    if ([source isEqual:@"claude"] && [event isEqual:@"Notification"]) {
        NSString *type = String(item[@"notification_type"]);
        if ([@[@"permission_prompt", @"elicitation_dialog", @"elicitation_url_dialog"] containsObject:type]) {
            return @"claude-notification";
        }
    }
    NSString *tool = ToolName(String(item[@"tool_name"]));
    if ([event isEqual:@"PermissionRequest"]) return @"permission-request";
    if ([event isEqual:@"PreToolUse"]) {
        if ([@[@"request_permissions", @"exitplanmode"] containsObject:tool]) return @"permission-request";
        BOOL async = [tool isEqual:@"request_user_input_async"];
        if ([@[@"request_user_input", @"request_user_input_async", @"askuserquestion"] containsObject:tool]) {
            id questions = Dictionary(item[@"tool_input"])[@"questions"];
            if ([questions isKindOfClass:NSArray.class]) for (id row in questions) {
                NSDictionary *question = Dictionary(row);
                if (String(question[@"question"]).length || String(question[@"title"]).length)
                    return async ? @"async-question" : @"tool-question";
            }
        }
    }
    return nil;
}

static NSString *EventStatus(NSString *event, NSDictionary *item, NSString *evidence) {
    if ([event isEqual:@"SessionEnd"]) return @"ended";
    if ([@[@"Stop", @"SubagentStop", @"Interrupt", @"StopFailure"] containsObject:event]) {
        return [item[@"stop_hook_active"] isEqual:@YES] ? nil : @"rest";
    }
    if (evidence) return @"input";
    if ([@[@"UserPromptSubmit", @"SubagentStart", @"PreModelRequest", @"PostModelRequest",
           @"PostToolUse", @"PostToolUseFailure", @"PermissionDenied"] containsObject:event]) return @"work";
    if ([event isEqualToString:@"SessionStart"]) {
        return [String(item[@"source"]) isEqualToString:@"compact"] ? nil : @"open";
    }
    if ([event isEqualToString:@"Notification"]) {
        NSString *type = String(item[@"notification_type"]);
        if ([@[@"elicitation_complete", @"elicitation_response"] containsObject:type]) return @"work";
    }
    return nil;
}

void PixelwarteReceiveEvent(NSString *source, NSString *directory) {
    if (!ValidSource(source)) return;
    NSDictionary *settings = ReadObject(SourceSettingsPath(directory), 4096);
    if ([Dictionary(settings[source])[@"enabled"] isEqual:@NO] || !PrivateDirectory(directory)) return;
    NSData *data = ReadHookInput();
    if (!data.length) return;
    NSDictionary *item = Dictionary([NSJSONSerialization JSONObjectWithData:data options:0 error:NULL]);
    NSString *session = String(item[@"session_id"]);
    NSString *agent = String(item[@"agent_id"]);
    NSString *event = String(item[@"hook_event_name"]);
    NSString *evidence = InputEvidence(source, event, item);
    NSString *status = EventStatus(event, item, evidence);
    BOOL compacted = [event isEqualToString:@"PostCompact"];
    BOOL pendingPermission = [source isEqual:@"claude"] && [event isEqual:@"PermissionRequest"];
    if (!session.length || session.length > 160 || agent.length > 160 ||
        (!status && !compacted && !pendingPermission)) return;

    NSString *idKey = Hash([NSString stringWithFormat:@"%@/%@/%@", source, session, agent]);
    NSString *parentKey = agent.length ? Hash([NSString stringWithFormat:@"%@/%@/", source, session]) : idKey;
    NSString *path = [directory stringByAppendingPathComponent:[idKey stringByAppendingPathExtension:@"json"]];
    NSString *lockPath = [directory stringByAppendingPathComponent:@".lock"];
    int lock = open(lockPath.fileSystemRepresentation, O_WRONLY | O_CREAT | O_NOFOLLOW | O_NONBLOCK, 0600);
    if (lock < 0) return;
    if (flock(lock, LOCK_EX) != 0) {
        close(lock);
        return;
    }
    @try {
        NSDictionary *previous = ReadObject(path, 8192) ?: @{};
        if ([status isEqual:@"ended"]) {
            EndSession(path, previous);
            if ([event isEqual:@"SessionEnd"] && !agent.length) {
                NSArray *entries = [NSFileManager.defaultManager contentsOfDirectoryAtPath:directory error:NULL];
                for (NSString *file in entries) {
                    if (!SessionFile(file)) continue;
                    NSString *childPath = [directory stringByAppendingPathComponent:file];
                    NSDictionary *child = ReadObject(childPath, 8192);
                    if ([child[@"parent"] isEqual:parentKey]) EndSession(childPath, child);
                }
            }
            return;
        }
        if ([event isEqual:@"UserPromptSubmit"]) {
            NSTimeInterval cutoff = NSDate.date.timeIntervalSince1970 - MaxRetentionInterval;
            NSArray *entries = [NSFileManager.defaultManager contentsOfDirectoryAtPath:directory error:NULL];
            for (NSString *file in entries) {
                if (!SessionFile(file)) continue;
                NSString *oldPath = [directory stringByAppendingPathComponent:file];
                struct stat info;
                if (lstat(oldPath.fileSystemRepresentation, &info) == 0 && S_ISREG(info.st_mode) &&
                    info.st_mtime < cutoff) [NSFileManager.defaultManager removeItemAtPath:oldPath error:NULL];
            }
        }
        if ([status isEqual:@"open"] && [previous[@"status"] isEqual:@"work"]) return;
        NSString *turn = String(item[@"turn_id"]);
        NSString *previousTurn = String(previous[@"turn"]);
        BOOL newTurn = [event isEqualToString:@"UserPromptSubmit"];
        if (!newTurn && turn.length && previousTurn.length && ![turn isEqual:previousTurn] &&
            ![@[@"PreModelRequest", @"SubagentStart"] containsObject:event]) return;
        NSMutableDictionary *next = [previous mutableCopy];
        NSString *tool = ToolName(String(item[@"tool_name"]));
        NSString *pendingTool = String(previous[@"pendingTool"]);
        BOOL toolFinished = [event hasPrefix:@"PostToolUse"] || [event isEqual:@"PermissionDenied"];
        BOOL hadInput = [previous[@"status"] isEqual:@"input"];
        BOOL asyncInput = [previous[@"inputEvidence"] isEqual:@"async-question"];
        NSString *call = String(item[@"tool_use_id"]);
        if (!call.length) call = String(item[@"call_id"]);
        NSString *pendingCall = String(previous[@"pendingCall"]);
        BOOL sameCall = (!pendingCall.length || !call.length || [pendingCall isEqual:call]);
        BOOL matchingTool = pendingTool.length && tool.length && SameTool(pendingTool, tool) && sameCall;
        BOOL failed = [event isEqual:@"PostToolUseFailure"] || [event isEqual:@"PermissionDenied"] ||
            [Dictionary(item[@"tool_response"])[@"isError"] isEqual:@YES];
        BOOL resolved = [event isEqual:@"UserPromptSubmit"] || [event isEqual:@"Interrupt"] ||
            [event isEqual:@"StopFailure"] || (toolFinished && matchingTool && (!asyncInput || failed)) ||
            ([event isEqual:@"Notification"] && [@[@"elicitation_complete", @"elicitation_response"] containsObject:String(item[@"notification_type"])]);
        // Model activity and unrelated tools do not answer an outstanding question.
        // Async question tools return immediately; their successful return is not a user's answer.
        if (hadInput && !evidence && !resolved) {
            BOOL resumedPermission = [previous[@"inputEvidence"] isEqual:@"permission-request"] &&
                [event isEqual:@"PreModelRequest"];
            BOOL finished = !asyncInput && [@[@"Stop", @"SubagentStop"] containsObject:event];
            if (!resumedPermission && !finished) status = nil;
        } else if (toolFinished && pendingTool.length && !matchingTool) status = nil;
        NSNumber *now = @(NSDate.date.timeIntervalSince1970);
        if ([status isEqual:@"rest"] && [@[@"Stop", @"SubagentStop"] containsObject:event] &&
            (![previous[@"status"] isEqual:@"rest"] || !previous[@"completedAt"])) {
            next[@"completedAt"] = now;
        }
        if ([event isEqual:@"SubagentStop"] && [status isEqual:@"rest"]) next[@"ended"] = @YES;
        else if (status && ![status isEqual:@"rest"]) [next removeObjectForKey:@"ended"];
        if ([status isEqual:@"input"]) {
            if (tool.length) next[@"pendingTool"] = tool;
            next[@"inputEvidence"] = evidence;
            next[@"inputSince"] = hadInput && SameTool(pendingTool, tool) && sameCall ? (previous[@"inputSince"] ?: now) : now;
            if (call.length) next[@"pendingCall"] = call;
            else [next removeObjectForKey:@"pendingCall"];
        } else if (pendingPermission && tool.length && ![previous[@"status"] isEqual:@"input"]) {
            next[@"pendingTool"] = tool;
            status = @"work";
        } else if (status) {
            [next removeObjectsForKeys:@[@"pendingTool", @"pendingCall", @"inputEvidence", @"inputSince"]];
        }
        next[@"source"] = source;
        next[@"session"] = session;
        next[@"status"] = status ?: previous[@"status"] ?: @"open";
        next[@"turn"] = turn.length ? turn : previousTurn;
        next[@"child"] = @(agent.length > 0);
        next[@"parent"] = parentKey;
        next[@"updated"] = now;
        NSString *name = String(item[@"session_title"]);
        if (name.length && !agent.length) next[@"name"] = [name substringToIndex:MIN(name.length, 120)];
        if (compacted) {
            [next removeObjectForKey:@"tokens"];
        } else if ([source isEqual:@"codex"] && [event isEqual:@"PostModelRequest"]) {
            NSDictionary *usage = Dictionary(item[@"token_usage"]);
            NSNumber *tokens = PixelwarteTokenCount(usage[@"input_tokens"]);
            if (tokens) next[@"tokens"] = @(tokens.longLongValue + PixelwarteTokenCount(usage[@"output_tokens"]).longLongValue);
        }
        NSString *model = String(item[@"model"]);
        if (model.length && model.length < 160) next[@"model"] = model;
        NSString *transcript = String(item[@"transcript_path"]);
        if (transcript.length && transcript.length < 2048) next[@"transcript"] = transcript;
        if ([source isEqual:@"claude"] && !agent.length) {
            next[@"session"] = session;
            NSMutableDictionary *limits = [NSMutableDictionary dictionary];
            NSDictionary *env = NSProcessInfo.processInfo.environment;
            for (NSString *key in @[@"CLAUDE_CODE_AUTO_COMPACT_WINDOW", @"CLAUDE_AUTOCOMPACT_PCT_OVERRIDE",
                                      @"CLAUDE_CODE_DISABLE_1M_CONTEXT", @"DISABLE_COMPACT", @"DISABLE_AUTO_COMPACT"]) {
                NSString *value = env[key];
                if (value.length && value.length <= 24) limits[key] = value;
            }
            next[@"contextEnvironment"] = limits;
        }
        WriteObject(next, path);
    } @finally {
        close(lock);
    }
}

NSDictionary *PixelwarteSessions(NSArray *enabled, NSString *directory) {
    return PixelwarteSessionsRetaining(enabled, directory, RetentionInterval);
}

NSDictionary *PixelwarteSessionsRetaining(NSArray *enabled, NSString *directory, NSTimeInterval retention) {
    if (!(retention > 0) || retention > MaxRetentionInterval) retention = RetentionInterval;
    NSArray *entries = [NSFileManager.defaultManager contentsOfDirectoryAtPath:directory error:NULL] ?: @[];
    NSMutableArray *agents = [NSMutableArray array];
    NSMutableDictionary *counts = [NSMutableDictionary dictionary];
    NSDictionary *codexTitles = nil;
    NSDate *now = NSDate.date;
    NSDictionary *sourceSettings = ReadObject(SourceSettingsPath(directory), 4096);
    NSISO8601DateFormatter *formatter = [NSISO8601DateFormatter new];
    for (NSString *file in entries) {
        if (!SessionFile(file)) continue;
        NSString *path = [directory stringByAppendingPathComponent:file];
        NSDictionary *record = ReadObject(path, 8192);
        NSString *source = String(record[@"source"]);
        if (!ValidSource(source) || ![enabled containsObject:source]) continue;
        NSDictionary *selection = Dictionary(sourceSettings[source]);
        if ([selection[@"enabled"] isEqual:@NO]) continue;
        NSString *provider = [source isEqual:@"codex"] ? @"gpt" : @"claude";
        NSString *status = String(record[@"status"]);
        if (![@[@"work", @"rest", @"input", @"open"] containsObject:status]) continue;
        BOOL child = [record[@"child"] isEqual:@YES];
        BOOL ended = [record[@"ended"] isEqual:@YES];
        if (child && (ended || [status isEqual:@"rest"])) continue;
        NSString *evidence = String(record[@"inputEvidence"]);
        // A tool permission hook from a subagent can be internal to its execution.
        // Only explicit requests and separately confirmed dialogs should appear as input.
        if (child && [status isEqual:@"input"] && [evidence isEqual:@"permission-request"] &&
            ![@[@"request_permissions", @"exitplanmode"] containsObject:record[@"pendingTool"] ?: @""]) {
            status = @"work";
        }
        if (![record[@"updated"] isKindOfClass:NSNumber.class]) continue;
        NSTimeInterval timestamp = [record[@"updated"] doubleValue];
        id cutoff = selection[@"cutoff"];
        if ([cutoff isKindOfClass:NSNumber.class] && timestamp <= [cutoff doubleValue]) continue;
        NSTimeInterval elapsed = now.timeIntervalSince1970 - timestamp;
        if (elapsed >= ([status isEqual:@"input"] ? MaxRetentionInterval : retention) || timestamp <= 0 || !isfinite(timestamp)) continue;
        BOOL stale = elapsed > StaleInterval && [status isEqual:@"work"];
        if (stale) status = @"open";
        BOOL uncertainInput = NO;
        if ([status isEqual:@"input"]) {
            NSNumber *since = record[@"inputSince"];
            NSTimeInterval age = [since isKindOfClass:NSNumber.class] ? now.timeIntervalSince1970 - since.doubleValue : -1;
            BOOL claudeNotice = [source isEqual:@"claude"] && [evidence isEqual:@"claude-notification"];
            BOOL codexQuestion = [source isEqual:@"codex"] && [evidence isEqual:@"codex-question"];
            BOOL toolQuestion = [@[@"tool-question", @"async-question", @"permission-request"] containsObject:evidence];
            if (age < 0 || !isfinite(age) || (!claudeNotice && !codexQuestion && !toolQuestion)) {
                status = @"open";
                uncertainInput = YES;
            }
            else if ((codexQuestion || toolQuestion) && age < QuestionGrace) status = @"work";
        }
        NSString *hash = file.stringByDeletingPathExtension;
        NSString *fallback = [source isEqual:@"codex"] ? @"Codex" : @"Claude Code";
        // Unteragenten verweisen auf die Sitzungsdatei ihres Hauptagenten (gleicher Hash wie dessen id).
        NSString *parent = String(record[@"parent"]);
        NSString *parentId = child && parent.length && ![parent isEqual:hash] ? [@"session-" stringByAppendingString:parent] : @"";
        NSString *name = String(record[@"name"]);
        if (!child && [source isEqual:@"codex"]) {
            if (!codexTitles) codexTitles = CodexTitles();
            name = codexTitles[hash] ?: name;
        }
        BOOL hasTitle = name.length > 0;
        if (!name.length) name = [NSString stringWithFormat:@"%@ · %@", child ? @"Unteragent" : fallback,
                                  [[hash substringToIndex:4] uppercaseString]];
        NSString *openTask = @"Sitzung gestartet. Wartet auf die erste Statusmeldung.";
        if (stale) openTask = @"Zuletzt gemeldeter Status ist älter als zwei Stunden.";
        else if (uncertainInput) openTask = @"Der letzte Rückfragestatus ist nicht mehr bestätigt.";
        NSDictionary *tasks = @{
            @"work": @"Bearbeitet eine Anfrage.",
            @"rest": @"Bereit für die nächste Anfrage.",
            @"input": @"Wartet in der ursprünglichen Sitzung auf eine Eingabe oder Freigabe.",
            @"open": openTask
        };
        [agents addObject:@{@"id":[@"session-" stringByAppendingString:hash],
                            @"index":@([hash characterAtIndex:0] % 10),
                            @"name":name, @"provider":provider, @"status":status,
                            @"inputConfirmed":@([status isEqual:@"input"]),
                            @"inputKind":evidence, @"inputSince":record[@"inputSince"] ?: @0,
                            @"completionTracked":@YES, @"completedAt":record[@"completedAt"] ?: @0, @"ended":@(ended),
                            @"sourceKey":[source isEqual:@"codex"] ? @"codexEvents" : @"claudeEvents",
                            @"source":source, @"hasTitle":@(hasTitle), @"parentId":parentId,
                            @"role":child ? [fallback stringByAppendingString:@" · Unteragent"] : [fallback stringByAppendingString:@" · Sitzung"],
                            @"task":tasks[status],
                            @"updatedAt":[formatter stringFromDate:[NSDate dateWithTimeIntervalSince1970:timestamp]],
                            @"timestamp":@(timestamp),
                            @"turn":String(record[@"turn"]),
                            @"transcript":String(record[@"transcript"]), @"session":String(record[@"session"]),
                            @"model":String(record[@"model"]), @"contextEnvironment":Dictionary(record[@"contextEnvironment"]),
                            @"contextTokens":PixelwarteTokenCount(record[@"tokens"]) ?: NSNull.null}];
        // Unteragenten sind Teil ihrer Hauptsitzung und zählen nicht als eigene Sitzung.
        if (!ended && !child) counts[source] = @([counts[source] integerValue] + 1);
    }
    NSDictionary *rank = @{@"input":@0, @"work":@1, @"rest":@2, @"open":@3};
    [agents sortUsingComparator:^NSComparisonResult(NSDictionary *a, NSDictionary *b) {
        if ([a[@"ended"] boolValue] != [b[@"ended"] boolValue]) {
            return [a[@"ended"] boolValue] ? NSOrderedDescending : NSOrderedAscending;
        }
        NSComparisonResult order = [rank[a[@"status"]] compare:rank[b[@"status"]]];
        return order == NSOrderedSame ? [b[@"timestamp"] compare:a[@"timestamp"]] : order;
    }];
    NSMutableArray *visible = [NSMutableArray array];
    ContextMetrics *context = [ContextMetrics new];
    NSDictionary *rollouts = nil;
    NSString *codexSessionRoot = [PixelwarteCodexHome() stringByAppendingPathComponent:@"sessions"];
    for (NSDictionary *agent in agents) {
        if (visible.count >= 64) break;
        NSMutableDictionary *safe = [agent mutableCopy];
        NSDictionary *metrics;
        if ([agent[@"source"] isEqual:@"claude"]) {
            metrics = [context claude:agent[@"transcript"] session:agent[@"session"] environment:agent[@"contextEnvironment"]];
            safe[@"openId"] = OpenIdentifier(agent[@"transcript"], agent[@"session"]);
        } else {
            NSString *path = agent[@"transcript"];
            BOOL child = String(agent[@"parentId"]).length > 0;
            if (!path.length) {
                if (!rollouts) rollouts = RecentCodexRollouts(now);
                path = rollouts[[agent[@"id"] substringFromIndex:8]] ?: @"";
            }
            if (child && [agent[@"transcript"] length] && [agent[@"turn"] length]) {
                NSDictionary *transcript = PixelwarteCodexQuestion(path, codexSessionRoot);
                BOOL pendingAsync = [agent[@"inputKind"] isEqual:@"async-question"] &&
                    (![transcript[@"observed"] boolValue] ||
                     ([transcript[@"pending"] boolValue] && [transcript[@"async"] boolValue]));
                if ([agent[@"turn"] isEqual:transcript[@"finishedTurn"]] &&
                    ([transcript[@"turnAborted"] boolValue] || !pendingAsync)) continue;
            }
            metrics = [context codex:path fallbackModel:agent[@"model"]];
            safe[@"openId"] = OpenIdentifier(path, agent[@"session"]);
            if (!child) {
                NSDictionary *question = PixelwarteCodexQuestion(path, codexSessionRoot);
                NSTimeInterval since = [question[@"since"] doubleValue];
                if ([question[@"pending"] boolValue] && now.timeIntervalSince1970-since >= QuestionGrace) {
                    safe[@"status"] = @"input"; safe[@"inputConfirmed"] = @YES; safe[@"ended"] = @NO;
                    safe[@"inputSince"] = @(since);
                    safe[@"inputKind"] = [question[@"async"] boolValue] ? @"async-question" : @"tool-question";
                    safe[@"task"] = @"Wartet auf deine Antwort in Codex.";
                } else if ([question[@"observed"] boolValue] && ![question[@"pending"] boolValue] &&
                           [@[@"async-question",@"tool-question",@"codex-question"] containsObject:safe[@"inputKind"]]) {
                    safe[@"status"] = @"work"; safe[@"inputConfirmed"] = @NO;
                    safe[@"inputKind"] = @""; safe[@"inputSince"] = @0;
                    safe[@"task"] = @"Rückfrage beantwortet. Bearbeitet die Anfrage.";
                }
            }
        }
        [safe addEntriesFromDictionary:metrics];
        if ([metrics[@"title"] length]) {
            safe[@"name"] = metrics[@"title"];
            safe[@"hasTitle"] = @YES;
        }
        [safe removeObjectsForKeys:@[@"turn", @"transcript", @"session", @"model", @"contextEnvironment", @"title"]];
        [visible addObject:safe];
    }
    return @{@"agents":visible, @"counts":counts};
}

static NSString *ShellQuote(NSString *value) {
    return [NSString stringWithFormat:@"'%@'", [value stringByReplacingOccurrencesOfString:@"'" withString:@"'\\''"]];
}

static NSString *HookPath(NSString *source, NSString *home) {
    BOOL codex = [source isEqual:@"codex"];
    NSString *override = NSProcessInfo.processInfo.environment[codex ? @"CODEX_HOME" : @"CLAUDE_CONFIG_DIR"];
    NSString *root = override.length ? override.stringByExpandingTildeInPath :
        [home stringByAppendingPathComponent:codex ? @".codex" : @".claude"];
    return [root stringByAppendingPathComponent:codex ? @"hooks.json" : @"settings.json"];
}

static BOOL OurHook(NSDictionary *group, NSString *source, NSString *receiver) {
    NSArray *handlers = group[@"hooks"];
    if (![handlers isKindOfClass:NSArray.class] || handlers.count != 1) return NO;
    NSString *prefix = [NSString stringWithFormat:@"%@ --session-event %@ ", ShellQuote(receiver), source];
    return [String(Dictionary(handlers.firstObject)[@"command"]) hasPrefix:prefix];
}

BOOL PixelwarteHooksConfigured(NSString *source, NSString *home) {
    NSDictionary *settings = ReadObject(HookPath(source, home), 2 * 1024 * 1024);
    id groups = Dictionary(settings[@"hooks"])[@"UserPromptSubmit"];
    if (![groups isKindOfClass:NSArray.class]) return NO;
    NSString *receiver = [PixelwarteEventDirectory().stringByDeletingLastPathComponent stringByAppendingPathComponent:@"pixelwarte-event"];
    for (id group in groups) if (OurHook(Dictionary(group), source, receiver)) return YES;
    return NO;
}

static NSDictionary *InstallForSource(NSString *source, BOOL install, NSString *home,
                                      NSString *receiver, NSString *directory) {
    BOOL codex = [source isEqual:@"codex"];
    NSString *path = HookPath(source, home);
    NSString *root = path.stringByDeletingLastPathComponent;
    NSString *command = [NSString stringWithFormat:@"%@ --session-event %@ %@", ShellQuote(receiver), source, ShellQuote(directory)];
    NSDictionary *handler = @{@"type":@"command", @"command":command, @"timeout":@5};
    NSFileManager *files = NSFileManager.defaultManager;
    struct stat info;
    BOOL exists = lstat(path.fileSystemRepresentation, &info) == 0;
    if (exists && !S_ISREG(info.st_mode)) {
        return @{@"ok":@NO, @"message":[NSString stringWithFormat:@"Konfiguration ist keine reguläre Datei: %@", path]};
    }
    if (!install && !exists) return @{@"ok":@YES, @"message":@"Ereignisanbindung entfernt."};
    NSDictionary *previous = exists ? ReadObject(path, 2 * 1024 * 1024) : @{};
    if (!previous || (previous[@"hooks"] && ![previous[@"hooks"] isKindOfClass:NSDictionary.class])) {
        return @{@"ok":@NO, @"message":[NSString stringWithFormat:@"Konfiguration nicht lesbar: %@", path]};
    }
    NSMutableDictionary *settings = [previous mutableCopy];
    NSMutableDictionary *hooks = [Dictionary(previous[@"hooks"]) mutableCopy];
    NSArray *lifecycle = codex ?
        @[@"SessionStart",@"SessionEnd",@"UserPromptSubmit",@"Stop",@"Interrupt",
          @"SubagentStart",@"SubagentStop",@"PreModelRequest",@"PostModelRequest",@"PostCompact",@"PermissionRequest"] :
        @[@"SessionStart",@"SessionEnd",@"UserPromptSubmit",@"Stop",@"StopFailure",
          @"SubagentStart",@"SubagentStop",@"PostCompact",@"PermissionRequest",@"PermissionDenied",@"Notification"];
    for (NSString *event in [NSSet setWithArray:[hooks.allKeys arrayByAddingObjectsFromArray:
                                                [lifecycle arrayByAddingObjectsFromArray:@[@"PreToolUse",@"PostToolUse",@"PostToolUseFailure"]]]]) {
        id oldGroups = hooks[event];
        if (oldGroups && ![oldGroups isKindOfClass:NSArray.class]) {
            if (install && [lifecycle containsObject:event]) {
                return @{@"ok":@NO, @"message":[NSString stringWithFormat:@"Ungültige Hook-Liste: %@", event]};
            }
            continue;
        }
        NSMutableArray *groups = [NSMutableArray array];
        for (id group in oldGroups) {
            NSDictionary *item = Dictionary(group);
            if (OurHook(item, source, receiver)) continue;
            [groups addObject:group];
        }
        if (install) {
            if ([lifecycle containsObject:event]) [groups addObject:@{@"hooks":@[handler]}];
            if ([event isEqual:@"PreToolUse"] || (![lifecycle containsObject:event] &&
                [@[@"PostToolUse", @"PostToolUseFailure"] containsObject:event] &&
                (![event isEqual:@"PostToolUseFailure"] || !codex))) {
                NSString *matcher = codex
                    ? ([event isEqual:@"PreToolUse"] ? @"(^|[.]|__)(request_user_input(_async)?|request_permissions)$" : @".*")
                    : ([event isEqual:@"PreToolUse"] ? @"^(AskUserQuestion|ExitPlanMode)$" : @".*");
                [groups addObject:@{@"matcher":matcher, @"hooks":@[handler]}];
            }
        }
        if (groups.count) hooks[event] = groups;
        else [hooks removeObjectForKey:event];
    }
    if (hooks.count) settings[@"hooks"] = hooks;
    else [settings removeObjectForKey:@"hooks"];
    if (![settings isEqual:previous]) {
        NSDictionary *current = exists ? ReadObject(path, 2 * 1024 * 1024) : nil;
        if ((exists && ![current isEqual:previous]) || (!exists && [files fileExistsAtPath:path])) {
            return @{@"ok":@NO, @"message":@"Konfiguration wurde gleichzeitig geändert. Bitte erneut einrichten."};
        }
        if (![files createDirectoryAtPath:root withIntermediateDirectories:YES attributes:nil error:NULL] ||
            !WriteObject(settings, path)) {
            return @{@"ok":@NO, @"message":[NSString stringWithFormat:@"Konfiguration konnte nicht gespeichert werden: %@", path]};
        }
    }
    return @{@"ok":@YES, @"message":install ?
        (codex ? @"In ChatGPT oder Codex unter Einstellungen → Hooks prüfen und erlauben."
               : @"Eine neue lokale Sitzung im Code-Tab öffnen.") : @"Ereignisanbindung entfernt."};
}

NSDictionary *PixelwarteConfigureHooks(NSArray *enabled, BOOL install, NSString *home,
                                      NSString *receiver, NSString *directory) {
    NSMutableDictionary *results = [NSMutableDictionary dictionary];
    for (NSString *source in @[@"codex", @"claude"]) {
        if ([enabled containsObject:source]) results[source] = InstallForSource(source, install, home, receiver, directory);
    }
    return results;
}
