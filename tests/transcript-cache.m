#import "ContextMetrics.h"

static void Require(BOOL success, NSString *label) {
    if (success) return;
    fprintf(stderr, "%s\n", label.UTF8String);
    exit(1);
}

static void Write(NSString *path, NSString *text) {
    Require([text writeToFile:path atomically:YES encoding:NSUTF8StringEncoding error:NULL], @"Writing fixture failed");
}

static void Append(NSString *path, NSString *text) {
    NSFileHandle *file = [NSFileHandle fileHandleForWritingAtPath:path];
    Require(file != nil, @"Opening fixture failed");
    [file seekToEndOfFile];
    [file writeData:[text dataUsingEncoding:NSUTF8StringEncoding]];
    [file closeFile];
}

static NSDictionary *Claude(NSString *path, NSString *session) {
    return [[ContextMetrics new] claude:path session:session environment:@{}];
}

static NSDictionary *Codex(NSString *path) {
    return [[ContextMetrics new] codex:path fallbackModel:@"fixture"];
}

int main(int argc, const char *argv[]) {
    @autoreleasepool {
        Require(argc == 2, @"Pass an empty temporary directory");
        NSString *directory = @(argv[1]);
        setenv("CLAUDE_CONFIG_DIR", directory.fileSystemRepresentation, 1);
        setenv("CODEX_HOME", directory.fileSystemRepresentation, 1);

        NSString *claude = [directory stringByAppendingPathComponent:@"claude.jsonl"];
        NSString *title = @"{\"type\":\"custom-title\",\"sessionId\":\"one\",\"customTitle\":\"Älterer Titel\"}\n";
        NSString *usage = @"{\"type\":\"assistant\",\"sessionId\":\"one\",\"message\":{\"model\":\"claude-sonnet-4\",\"usage\":{\"input_tokens\":42}}}\n";
        Write(claude, [title stringByAppendingString:usage]);
        NSDictionary *initial = @{@"title": @"Älterer Titel", @"contextTokens": @42,
                                  @"contextLimit": @200000, @"contextLimitEstimated": @YES};
        Require([Claude(claude, @"one") isEqual:initial] && [Claude(claude, @"one") isEqual:initial], @"Claude cache hit");
        Require([Claude(claude, @"two") count] == 0, @"Claude sessions must not share results");
        Append(claude, [usage stringByReplacingOccurrencesOfString:@"42" withString:@"73"]);
        Require([Claude(claude, @"one")[@"contextTokens"] isEqual:@73] &&
                [Claude(claude, @"one")[@"title"] isEqual:initial[@"title"]], @"Appending Claude usage must retain the earlier title");
        NSDictionary *adjusted = [[ContextMetrics new] claude:claude session:@"one" environment:@{@"DISABLE_COMPACT": @YES}];
        Require([adjusted[@"contextCompactionDisabled"] isEqual:@YES] && !adjusted[@"contextLimit"], @"Cached usage must respect fresh settings");
        Append(claude, @"{\"type\":\"system\",\"subtype\":\"compact_boundary\",\"sessionId\":\"one\"}\n");
        Require([Claude(claude, @"one") count] == 0, @"Claude compaction must invalidate prior fields");
        Append(claude, [usage substringToIndex:usage.length - 4]);
        Require([Claude(claude, @"one") count] == 0, @"Claude incomplete entry must be ignored");
        Append(claude, [usage substringFromIndex:usage.length - 4]);
        Require([Claude(claude, @"one")[@"contextTokens"] isEqual:@42], @"Claude completed entry must be re-read");
        Write(claude, title);
        Require([Claude(claude, @"one") isEqual:@{@"title": @"Älterer Titel"}], @"Replacing Claude transcript must discard previous metrics");

        NSString *codex = [directory stringByAppendingPathComponent:@"codex.jsonl"];
        NSString *model = @"{\"type\":\"turn_context\",\"payload\":{\"model\":\"fixture\"}}\n";
        NSString *tokens = @"{\"type\":\"event_msg\",\"payload\":{\"type\":\"token_count\",\"info\":{\"last_token_usage\":{\"total_tokens\":77},\"model_context_window\":50000}}}\n";
        Write([directory stringByAppendingPathComponent:@"models_cache.json"],
              @"{\"models\":[{\"slug\":\"fixture\",\"context_window\":100000}]}");
        Write(codex, model);
        Require([Codex(codex)[@"contextLimit"] isEqual:@90000], @"Reading Codex model");
        Append(codex, tokens);
        Require([Codex(codex)[@"contextTokens"] isEqual:@77] && [Codex(codex)[@"contextLimit"] isEqual:@50000], @"Appending Codex token count");

        NSFileHandle *file = [NSFileHandle fileHandleForWritingAtPath:codex];
        NSData *oldContent = [[model stringByAppendingString:tokens] dataUsingEncoding:NSUTF8StringEncoding];
        NSRange replaced = [oldContent rangeOfData:[@"77" dataUsingEncoding:NSUTF8StringEncoding]
                                         options:0 range:NSMakeRange(0, oldContent.length)];
        Require(file != nil && replaced.location != NSNotFound, @"Finding Codex token count in fixture");
        [file seekToFileOffset:replaced.location];
        [file writeData:[@"88" dataUsingEncoding:NSUTF8StringEncoding]];
        [file closeFile];
        Require([Codex(codex)[@"contextTokens"] isEqual:@88], @"Same-size rewrite must invalidate Codex cache");

        Append(codex, @"{\"type\":\"compacted\"}\n");
        Require(Codex(codex)[@"contextTokens"] == NSNull.null, @"Codex compaction resets token count");
        Append(codex, tokens);
        Require([Codex(codex)[@"contextTokens"] isEqual:@77], @"Codex recovers after compaction");
        file = [NSFileHandle fileHandleForWritingAtPath:codex];
        [file truncateFileAtOffset:0];
        [file writeData:[model dataUsingEncoding:NSUTF8StringEncoding]];
        [file closeFile];
        Require(!Codex(codex)[@"contextTokens"], @"Truncating Codex transcript must discard previous metrics");

        Write(claude, [title stringByAppendingString:usage]);
        Require([Claude(claude, @"one") isEqual:initial], @"Restoring Claude fixture");
        NSString *largeLine = [@"x" stringByPaddingToLength:1024 * 1024 withString:@"x" startingAtIndex:0];
        Append(claude, [largeLine stringByAppendingString:@"\n"]);
        Require([Claude(claude, @"one") isEqual:initial], @"Recent values must survive growth within the window");
        Append(claude, [largeLine stringByAppendingString:@"\n"]);
        Require([Claude(claude, @"one") count] == 0, @"Cached records must expire outside the search window");
        Append(claude, usage);
        Require([Claude(claude, @"one")[@"contextTokens"] isEqual:@42], @"New entries after window advances");
        puts("Transcript cache scenarios passed");
    }
}
