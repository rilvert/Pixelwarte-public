#import "CodexQuestions.h"
#import <fcntl.h>
#import <sys/stat.h>
#import <unistd.h>

static NSString *Text(id value) { return [value isKindOfClass:NSString.class] ? value : @""; }
static NSDictionary *Object(id value) { return [value isKindOfClass:NSDictionary.class] ? value : @{}; }
static NSDictionary *JSON(NSString *text) {
    return Object([NSJSONSerialization JSONObjectWithData:[text dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL]);
}
static void UserReply(NSString *text, NSMutableDictionary *pending) {
    NSString *start=@"<send_user_message_question_reply>", *end=@"</send_user_message_question_reply>";
    NSRange begin=[text rangeOfString:start], finish=[text rangeOfString:end];
    if (begin.location==NSNotFound || finish.location==NSNotFound || finish.location<NSMaxRange(begin)) {
        [pending removeAllObjects]; return;
    }
    NSString *body=[text substringWithRange:NSMakeRange(NSMaxRange(begin),finish.location-NSMaxRange(begin))];
    id answers=[NSJSONSerialization JSONObjectWithData:[body dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
    if (![answers isKindOfClass:NSArray.class]) return;
    for (id answer in answers) {
        NSString *key=Text(Object(answer)[@"questionItemId"]);
        id parts=[NSJSONSerialization JSONObjectWithData:[key dataUsingEncoding:NSUTF8StringEncoding] options:0 error:NULL];
        if (![parts isKindOfClass:NSArray.class] || [parts count]<3) continue;
        NSMutableDictionary *question=pending[Text(parts[1])];
        NSMutableSet *answered=question[@"answered"];
        if (![parts[2] isKindOfClass:NSNumber.class]) continue;
        [answered addObject:parts[2]];
        if (question && answered.count >= [question[@"count"] unsignedIntegerValue]) [pending removeObjectForKey:parts[1]];
    }
}

NSDictionary *PixelwarteCodexQuestion(NSString *path, NSString *root) {
    // Read only the known local transcript. Never execute contents or keep chat text.
    NSString *safeRoot=[root.stringByResolvingSymlinksInPath stringByAppendingString:@"/"];
    if (![path.stringByResolvingSymlinksInPath hasPrefix:safeRoot] || ![path.pathExtension isEqual:@"jsonl"]) return nil;
    int fd=open(path.fileSystemRepresentation,O_RDONLY|O_NOFOLLOW|O_NONBLOCK);
    struct stat info;
    if(fd<0)return nil;
    if(fstat(fd,&info)!=0 || !S_ISREG(info.st_mode)){close(fd);return nil;}
    static NSMutableDictionary *cache;
    if (!cache) cache=[NSMutableDictionary dictionary];
    NSMutableDictionary *entry=cache[path];
    unsigned long long offset=[entry[@"offset"] unsignedLongLongValue];
    if (!entry || [entry[@"inode"] unsignedLongLongValue]!=info.st_ino || offset>(unsigned long long)info.st_size) {
        entry=[@{@"inode":@(info.st_ino),@"pending":[NSMutableDictionary dictionary],@"observed":@NO} mutableCopy];
        offset=0;
    }
    const NSUInteger limit=4*1024*1024;
    BOOL truncated=info.st_size-offset>limit;
    if(truncated)offset=info.st_size-limit;
    lseek(fd,offset,SEEK_SET);
    NSMutableData *data=[NSMutableData dataWithLength:MIN(limit,info.st_size-offset)];
    ssize_t length=read(fd,data.mutableBytes,data.length);close(fd);
    if(length<0)return nil;
    data.length=length;
    const char *bytes=data.bytes;
    NSUInteger first=0,last=0;
    if(truncated) { while(first<data.length && bytes[first]!='\n')first++; if(first<data.length)first++; }
    for(NSUInteger i=first;i<data.length;i++)if(bytes[i]=='\n')last=i+1;
    if(last>first) {
        NSString *text=[[NSString alloc]initWithBytes:bytes+first length:last-first encoding:NSUTF8StringEncoding];
        NSMutableDictionary *pending=entry[@"pending"];
        NSISO8601DateFormatter *date=[NSISO8601DateFormatter new];
        date.formatOptions=NSISO8601DateFormatWithInternetDateTime|NSISO8601DateFormatWithFractionalSeconds;
        for(NSString *line in [text componentsSeparatedByString:@"\n"]) {
            NSDictionary *row=JSON(line), *payload=Object(row[@"payload"]);
            NSString *kind=Text(payload[@"type"]), *type=Text(row[@"type"]), *call=Text(payload[@"call_id"]);
            if([type isEqual:@"response_item"]) {
                if([kind isEqual:@"function_call"] && call.length) {
                    NSString *tool=[[Text(payload[@"name"]) componentsSeparatedByString:@"."] lastObject];
                    tool=[[tool componentsSeparatedByString:@"__"] lastObject];
                    if([@[@"request_user_input",@"request_user_input_async"] containsObject:tool]) {
                        NSDictionary *args=JSON(Text(payload[@"arguments"]));
                        id questions=args[@"questions"];
                        if(![questions isKindOfClass:NSArray.class] || ![questions count])continue;
                        BOOL valid=NO;
                        for(id q in questions)if(Text(Object(q)[@"question"]).length||Text(Object(q)[@"title"]).length)valid=YES;
                        NSDate *time=[date dateFromString:Text(row[@"timestamp"])];
                        if(!valid || !time)continue;
                        pending[call]=[@{@"since":@(time.timeIntervalSince1970),@"async":@([tool hasSuffix:@"_async"]),
                            @"count":@([questions count]),@"answered":[NSMutableSet set]} mutableCopy];
                        entry[@"observed"]=@YES;
                    }
                } else if([@[@"function_call_output",@"custom_tool_call_output"] containsObject:kind] && call.length) {
                    NSDictionary *question=pending[call];
                    if(question && (![question[@"async"] boolValue] || ![JSON(Text(payload[@"output"]))[@"accepted"] isEqual:@YES]))
                        [pending removeObjectForKey:call];
                } else if([kind isEqual:@"message"] && [payload[@"role"] isEqual:@"user"]) {
                    id contents=payload[@"content"];
                    if([contents isKindOfClass:NSArray.class])for(id part in contents) {
                        NSString *body=Text(Object(part)[@"text"]);
                        if(body.length)UserReply(body,pending);
                    }
                } else if([kind isEqual:@"message"] && [payload[@"phase"] isEqual:@"final_answer"]) {
                    for(NSString *key in pending.allKeys)if(![pending[key][@"async"] boolValue])[pending removeObjectForKey:key];
                }
            } else if ([type isEqual:@"event_msg"]) {
                BOOL aborted = [@[@"turn_aborted", @"shutdown_complete"] containsObject:kind];
                if (aborted) [pending removeAllObjects];
                if (aborted || [@[@"task_complete", @"turn_complete"] containsObject:kind]) {
                    NSString *turn = Text(payload[@"turn_id"]);
                    if (turn.length) entry[@"finishedTurn"] = turn;
                    entry[@"turnAborted"] = @(aborted);
                } else if ([@[@"task_started", @"turn_started"] containsObject:kind]) {
                    [entry removeObjectsForKeys:@[@"finishedTurn", @"turnAborted"]];
                }
            }
        }
    }
    entry[@"offset"]=@(offset+last);
    if(cache.count>128)[cache removeAllObjects];
    cache[path]=entry;
    NSDictionary *oldest=nil;
    for(NSDictionary *question in [entry[@"pending"] allValues])
        if(!oldest || [question[@"since"] doubleValue]<[oldest[@"since"] doubleValue])oldest=question;
    return @{@"observed":entry[@"observed"],@"pending":@(oldest!=nil),@"since":oldest[@"since"] ?: @0,
             @"async":oldest[@"async"] ?: @NO, @"finishedTurn":entry[@"finishedTurn"] ?: @"",
             @"turnAborted":entry[@"turnAborted"] ?: @NO};
}
