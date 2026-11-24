#import "ContextMetrics.h"
#import <errno.h>
#import <fcntl.h>
#import <math.h>
#import <string.h>
#import <sys/stat.h>
#import <unistd.h>

static NSString *StringValue(id value) {
    return [value isKindOfClass:NSString.class] ? value : @"";
}

static NSDictionary *ObjectValue(id value) {
    return [value isKindOfClass:NSDictionary.class] ? value : @{};
}

NSNumber *PixelwarteTokenCount(id value) {
    if (![value isKindOfClass:NSNumber.class] ||
        CFGetTypeID((__bridge CFTypeRef)value) == CFBooleanGetTypeID()) return nil;
    double n = [value doubleValue];
    return isfinite(n) && n >= 0 && n == floor(n) && n <= 1000000000 ? value : nil;
}

NSString *PixelwarteCodexHome(void) {
    NSString *path = NSProcessInfo.processInfo.environment[@"CODEX_HOME"];
    return path.length ? path.stringByExpandingTildeInPath : [NSHomeDirectory() stringByAppendingPathComponent:@".codex"];
}

static NSData *ReadRange(int fd, off_t offset, NSUInteger length) {
    NSMutableData *data = [NSMutableData dataWithLength:length];
    char *buffer = data.mutableBytes;
    NSUInteger received = 0;
    while (received < length) {
        ssize_t count = pread(fd, buffer + received, length - received, offset + (off_t)received);
        if (count < 0 && errno == EINTR) continue;
        if (count <= 0) return nil;
        received += (NSUInteger)count;
    }
    return data;
}

static NSData *ReadBytes(NSString *path, off_t limit) {
    if (!path.isAbsolutePath) return nil;
    int fd = open(path.fileSystemRepresentation, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) return nil;
    struct stat info;
    if (fstat(fd, &info) != 0 || !S_ISREG(info.st_mode) || info.st_size <= 0 ||
        info.st_size > limit) {
        close(fd);
        return nil;
    }
    NSData *data = ReadRange(fd, 0, (NSUInteger)info.st_size);
    close(fd);
    return data;
}

// Walk newest to oldest and decode only lines that might contain metrics.
static NSDictionary *PreviousRecord(NSData *data, NSUInteger *end, NSUInteger *position,
                                    const char *const *markers) {
    const char *bytes = data.bytes;
    while (*end > 0) {
        NSUInteger start = *end;
        while (start > 0 && bytes[start - 1] != '\n') start--;
        NSUInteger length = *end - start;
        *end = start > 0 ? start - 1 : 0;
        if (!length || bytes[start] != '{') continue;

        for (const char *const *marker = markers; *marker; marker++) {
            if (!memmem(bytes + start, length, *marker, strlen(*marker))) continue;
            NSData *line = [data subdataWithRange:NSMakeRange(start, length)];
            id row = [NSJSONSerialization JSONObjectWithData:line options:0 error:NULL];
            if ([row isKindOfClass:NSDictionary.class]) {
                *position = start;
                return row;
            }
            break;
        }
    }
    return nil;
}

@interface TranscriptMetrics : NSObject
@property(nonatomic) struct stat file;
@property(nonatomic, copy) NSData *suffix;
@property(nonatomic, copy) NSDictionary *values;
@property(nonatomic) off_t oldestRecord;
@property(nonatomic) BOOL stoppedAtCompaction;
@end

@implementation TranscriptMetrics
@end

static BOOL SameTime(struct timespec a, struct timespec b) {
    return a.tv_sec == b.tv_sec && a.tv_nsec == b.tv_nsec;
}

static BOOL SameFile(struct stat a, struct stat b) {
    return a.st_dev == b.st_dev && a.st_ino == b.st_ino && SameTime(a.st_birthtimespec, b.st_birthtimespec);
}

static BOOL SameRevision(struct stat a, struct stat b) {
    return SameFile(a, b) && a.st_size == b.st_size && SameTime(a.st_mtimespec, b.st_mtimespec) &&
           SameTime(a.st_ctimespec, b.st_ctimespec);
}

static NSDictionary *CachedTranscriptValues(NSString *path, NSArray *key,
                                             TranscriptMetrics *(^parse)(NSData *, off_t)) {
    if (!path.isAbsolutePath || ![path.pathExtension isEqual:@"jsonl"]) return @{};
    static NSCache<NSArray *, TranscriptMetrics *> *cache;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        cache = [NSCache new];
        cache.countLimit = 256;
    });

    struct stat info;
    if (lstat(path.fileSystemRepresentation, &info) != 0 || !S_ISREG(info.st_mode) || info.st_size <= 0) {
        [cache removeObjectForKey:key];
        return @{};
    }
    TranscriptMetrics *previous = [cache objectForKey:key];
    if (previous && SameRevision(info, previous.file)) return previous.values;

    int fd = open(path.fileSystemRepresentation, O_RDONLY | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) return @{};
    if (fstat(fd, &info) != 0 || !S_ISREG(info.st_mode) || info.st_size <= 0) {
        close(fd);
        return @{};
    }

    const off_t limit = 2 * 1024 * 1024;
    off_t cutoff = MAX((off_t)0, info.st_size - limit);
    off_t start = cutoff;
    NSData *data = nil;
    NSData *fileEnd = nil;
    BOOL appended = NO;
    if (previous && SameFile(info, previous.file) && info.st_size > previous.file.st_size &&
        previous.file.st_size > cutoff && (!cutoff || previous.oldestRecord < 0 || previous.oldestRecord > cutoff)) {
        NSData *suffix = previous.suffix;
        const char *bytes = suffix.bytes;
        if (suffix.length && bytes[suffix.length - 1] == '\n') {
            // Check the join before reusing the earlier results. A rewrite or partial line can change it.
            off_t join = previous.file.st_size - (off_t)suffix.length;
            NSData *tail = ReadRange(fd, join, (NSUInteger)(info.st_size - join));
            if (tail && memcmp(tail.bytes, bytes, suffix.length) == 0) {
                start = previous.file.st_size;
                data = [tail subdataWithRange:NSMakeRange(suffix.length, tail.length - suffix.length)];
                fileEnd = tail;
                appended = YES;
            }
        }
    }
    if (!appended) data = ReadRange(fd, start, (NSUInteger)(info.st_size - start));
    struct stat after;
    BOOL stable = fstat(fd, &after) == 0 && SameRevision(info, after);
    close(fd);
    if (!data) return @{};

    // Preserve the bounded search window and discard its potentially incomplete first line.
    NSData *records = data;
    if (!appended && cutoff) {
        const char *bytes = data.bytes;
        const char *newline = memchr(bytes, '\n', data.length);
        NSUInteger skip = newline ? (NSUInteger)(newline + 1 - bytes) : data.length;
        records = [data subdataWithRange:NSMakeRange(skip, data.length - skip)];
        start += (off_t)skip;
    }
    TranscriptMetrics *result = parse(records, start);
    if (appended && !result.stoppedAtCompaction) {
        NSMutableDictionary *values = [previous.values mutableCopy];
        [values addEntriesFromDictionary:result.values];
        result.values = values;
        if (previous.oldestRecord >= 0) result.oldestRecord = previous.oldestRecord;
    }
    if (stable) {
        result.file = info;
        fileEnd = fileEnd ?: data;
        NSUInteger length = MIN(fileEnd.length, 128);
        const char *bytes = fileEnd.bytes;
        result.suffix = [NSData dataWithBytes:bytes + fileEnd.length - length length:length];
        [cache setObject:result forKey:key];
    }
    return result.values;
}

static NSDictionary *JSONFile(NSString *path) {
    NSData *data = ReadBytes(path, 4 * 1024 * 1024);
    return data ? ObjectValue([NSJSONSerialization JSONObjectWithData:data options:0 error:NULL]) : @{};
}

static long long ParseSize(id value) {
    NSNumber *number = PixelwarteTokenCount(value);
    if (number) return number.longLongValue;
    NSString *text = [StringValue(value) stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceAndNewlineCharacterSet].lowercaseString;
    if (!text.length) return 0;
    NSUInteger factor = 1;
    if ([text hasSuffix:@"k"] || [text hasSuffix:@"m"]) {
        factor = [text hasSuffix:@"k"] ? 1000 : 1000000;
        text = [text substringToIndex:text.length - 1];
    }
    NSScanner *scanner = [NSScanner scannerWithString:text];
    double n = 0;
    if (![scanner scanDouble:&n] || !scanner.isAtEnd || !isfinite(n) || n <= 0 || n * factor > 1000000000) return 0;
    return (long long)(n * factor);
}

static BOOL Enabled(id value) {
    if ([value isKindOfClass:NSNumber.class]) return [value boolValue];
    return [@[@"1", @"true", @"yes", @"on"] containsObject:StringValue(value).lowercaseString];
}

static NSString *ClaudeModelID(NSString *name) {
    NSRange range = [name rangeOfString:@"^claude-(opus|sonnet|haiku|fable)-[0-9]+(-[0-9]{1,2})?"
                                options:NSRegularExpressionSearch | NSCaseInsensitiveSearch];
    return range.location == NSNotFound ? @"" : [name substringWithRange:range].lowercaseString;
}

static BOOL ClaudeUsesMillion(NSString *model, NSString *requestedModel) {
    if ([requestedModel.lowercaseString hasSuffix:@"[1m]"]) return YES;
    NSArray *parts = [model componentsSeparatedByString:@"-"];
    if (parts.count < 3) return NO;
    NSString *family = parts[1];
    NSInteger major = [parts[2] integerValue];
    NSInteger minor = parts.count > 3 ? [parts[3] integerValue] : 0;
    return ([family isEqual:@"opus"] && (major >= 5 || (major == 4 && minor >= 7))) ||
           ([family isEqual:@"sonnet"] && major >= 5) ||
           ([family isEqual:@"haiku"] && (major > 5 || (major == 5 && minor >= 5))) ||
           [family isEqual:@"fable"];
}

static long long ClaudeLimit(NSString *model, NSString *requested, NSDictionary *settings, NSDictionary *environment) {
    if (!model.length) return 0;
    BOOL million = ClaudeUsesMillion(model, requested) && !Enabled(environment[@"CLAUDE_CODE_DISABLE_1M_CONTEXT"]);
    long long window = million ? 1000000 : 200000;
    long long override = ParseSize(environment[@"CLAUDE_CODE_AUTO_COMPACT_WINDOW"]);
    if (override) override = MAX(100000, MIN(1000000, override));
    if (!override) {
        NSDictionary *perModel = ObjectValue(settings[@"modelSettings"]);
        override = ParseSize(ObjectValue(perModel[requested])[@"autoCompactWindow"]);
        if (!override) override = ParseSize(ObjectValue(perModel[model])[@"autoCompactWindow"]);
        if (!override) override = ParseSize(settings[@"autoCompactWindow"]);
        if (override < 100000 || override > 1000000) override = 0;
    }
    // The provider reserves about 33k tokens on the standard 1M window.
    long long limit = override ? MIN(override, window) : (million ? 967000 : window);
    double percent = [StringValue(environment[@"CLAUDE_AUTOCOMPACT_PCT_OVERRIDE"]) doubleValue];
    if (percent > 0 && percent <= 100) limit = MIN(limit, (long long)((override ?: window) * percent / 100));
    return limit;
}

static TranscriptMetrics *ClaudeTranscript(NSData *data, off_t start, NSString *session) {
    static const char *const markers[] = {"\"assistant\"", "\"compact_boundary\"", "\"custom-title\"", NULL};
    TranscriptMetrics *result = [TranscriptMetrics new];
    result.oldestRecord = -1;
    NSMutableDictionary *values = [NSMutableDictionary dictionary];
    NSUInteger end = data.length, position = 0;
    NSDictionary *row;
    while ((row = PreviousRecord(data, &end, &position, markers))) {
        if (![row[@"sessionId"] isEqual:session]) continue;
        if ([row[@"type"] isEqual:@"system"] && [row[@"subtype"] isEqual:@"compact_boundary"]) {
            result.stoppedAtCompaction = YES;
            result.oldestRecord = start + (off_t)position;
            break;
        }
        if ([row[@"type"] isEqual:@"custom-title"] && !values[@"title"]) {
            NSString *title = StringValue(row[@"customTitle"]);
            if (title.length) {
                values[@"title"] = [title substringToIndex:MIN(120, title.length)];
                result.oldestRecord = start + (off_t)position;
            }
        }
        if (!values[@"usage"] && [row[@"type"] isEqual:@"assistant"] && ![row[@"isSidechain"] isEqual:@YES]) {
            NSDictionary *message = ObjectValue(row[@"message"]);
            NSString *model = StringValue(message[@"model"]);
            NSDictionary *usage = ObjectValue(message[@"usage"]);
            NSNumber *input = PixelwarteTokenCount(usage[@"input_tokens"]);
            if (input && ![model isEqual:@"<synthetic>"]) {
                long long used = input.longLongValue + PixelwarteTokenCount(usage[@"cache_read_input_tokens"]).longLongValue +
                                 PixelwarteTokenCount(usage[@"cache_creation_input_tokens"]).longLongValue +
                                 PixelwarteTokenCount(usage[@"output_tokens"]).longLongValue;
                values[@"usage"] = @{@"tokens": @(used), @"model": model, @"requested": StringValue(row[@"requestedModel"])};
                result.oldestRecord = start + (off_t)position;
            }
        }
        if (values[@"usage"] && values[@"title"]) break;
    }
    result.values = values;
    return result;
}

static TranscriptMetrics *CodexTranscript(NSData *data, off_t start) {
    static const char *const markers[] = {"\"token_count\"", "\"turn_context\"", "\"compacted\"", "\"context_compacted\"", NULL};
    TranscriptMetrics *result = [TranscriptMetrics new];
    result.oldestRecord = -1;
    NSMutableDictionary *values = [NSMutableDictionary dictionary];
    NSUInteger end = data.length, position = 0;
    NSDictionary *row;
    while ((row = PreviousRecord(data, &end, &position, markers))) {
        NSDictionary *payload = ObjectValue(row[@"payload"]);
        if ([row[@"type"] isEqual:@"compacted"] || [payload[@"type"] isEqual:@"context_compacted"]) {
            if (!values[@"usage"]) values[@"usage"] = @{@"tokens": NSNull.null};
            result.stoppedAtCompaction = YES;
            result.oldestRecord = start + (off_t)position;
            break;
        }
        if (!values[@"model"] && [row[@"type"] isEqual:@"turn_context"]) {
            NSString *model = StringValue(payload[@"model"]);
            if (model.length) {
                values[@"model"] = model;
                result.oldestRecord = start + (off_t)position;
            }
        }
        if (!values[@"usage"] && [row[@"type"] isEqual:@"event_msg"] && [payload[@"type"] isEqual:@"token_count"]) {
            NSDictionary *info = ObjectValue(payload[@"info"]);
            NSNumber *tokens = PixelwarteTokenCount(ObjectValue(info[@"last_token_usage"])[@"total_tokens"]);
            if (tokens) {
                NSNumber *window = PixelwarteTokenCount(info[@"model_context_window"]);
                values[@"usage"] = window ? @{@"tokens": tokens, @"window": window} : @{@"tokens": tokens};
                result.oldestRecord = start + (off_t)position;
            }
        }
        if (values[@"model"] && values[@"usage"]) break;
    }
    result.values = values;
    return result;
}

@interface ContextMetrics ()
@property(nonatomic, copy) NSDictionary *claudeSettings;
@property(nonatomic, copy) NSDictionary *codexModels;
@property(nonatomic, copy) NSString *codexConfig;
@end

@implementation ContextMetrics

- (NSDictionary *)claude:(NSString *)path session:(NSString *)session environment:(NSDictionary *)environment {
    if (!session.length) return @{};
    if (!_claudeSettings) {
        NSString *dir = NSProcessInfo.processInfo.environment[@"CLAUDE_CONFIG_DIR"];
        if (!dir.length) dir = [NSHomeDirectory() stringByAppendingPathComponent:@".claude"];
        _claudeSettings = JSONFile([dir.stringByExpandingTildeInPath stringByAppendingPathComponent:@"settings.json"]);
    }
    NSMutableDictionary *env = [ObjectValue(self.claudeSettings[@"env"]) mutableCopy];
    [env addEntriesFromDictionary:environment ?: @{}];
    NSMutableDictionary *result = [NSMutableDictionary dictionary];
    if (Enabled(env[@"DISABLE_COMPACT"]) || Enabled(env[@"DISABLE_AUTO_COMPACT"])) {
        result[@"contextCompactionDisabled"] = @YES;
    }
    NSDictionary *values = CachedTranscriptValues(path, @[@"claude", path ?: @"", session], ^(NSData *data, off_t start) {
        return ClaudeTranscript(data, start, session);
    });
    if (values[@"title"]) result[@"title"] = values[@"title"];
    NSDictionary *usage = values[@"usage"];
    if (usage) result[@"contextTokens"] = usage[@"tokens"];
    if (usage && !result[@"contextCompactionDisabled"]) {
        long long limit = ClaudeLimit(ClaudeModelID(usage[@"model"]), usage[@"requested"], self.claudeSettings, env);
        if (limit > 0) {
            result[@"contextLimit"] = @(limit);
            result[@"contextLimitEstimated"] = @YES;
        }
    }
    return result;
}

- (NSDictionary *)codex:(NSString *)path fallbackModel:(NSString *)fallbackModel {
    NSMutableDictionary *result = [NSMutableDictionary dictionary];
    NSDictionary *values = CachedTranscriptValues(path, @[@"codex", path ?: @""], ^(NSData *data, off_t start) {
        return CodexTranscript(data, start);
    });
    NSString *model = values[@"model"] ?: fallbackModel;
    NSDictionary *usage = values[@"usage"];
    if (usage) result[@"contextTokens"] = usage[@"tokens"];
    NSNumber *window = usage[@"window"];
    if (_codexModels == nil) {
        NSDictionary *cache = JSONFile([PixelwarteCodexHome() stringByAppendingPathComponent:@"models_cache.json"]);
        NSMutableDictionary *models = [NSMutableDictionary dictionary];
        id items = cache[@"models"];
        if ([items isKindOfClass:NSArray.class]) {
            for (id item in items) {
                NSDictionary *entry = ObjectValue(item);
                NSString *slug = StringValue(entry[@"slug"]);
                if (slug.length) models[slug] = entry;
            }
        }
        _codexModels = models;
        NSData *data = ReadBytes([PixelwarteCodexHome() stringByAppendingPathComponent:@"config.toml"], 1024 * 1024);
        _codexConfig = data ? ([[NSString alloc] initWithData:data encoding:NSUTF8StringEncoding] ?: @"") : @"";
    }
    NSDictionary *info = model.length ? ObjectValue(self.codexModels[model]) : @{};
    long long usable = window.longLongValue;
    long long ratio = PixelwarteTokenCount(info[@"effective_context_window_percent"]).longLongValue;
    long long nominal = PixelwarteTokenCount(info[@"context_window"]).longLongValue;
    if (!nominal) nominal = PixelwarteTokenCount(info[@"max_context_window"]).longLongValue;
    if (usable && ratio > 0 && ratio <= 100) nominal = usable * 100 / ratio;
    if (!usable && ratio > 0 && ratio <= 100) usable = nominal * ratio / 100;
    long long limit = nominal * 90 / 100;
    long long custom = PixelwarteTokenCount(info[@"auto_compact_token_limit"]).longLongValue;
    for (NSString *line in [self.codexConfig componentsSeparatedByString:@"\n"]) {
        NSString *keyValue = [line stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if ([keyValue hasPrefix:@"["]) break;  // Only root settings apply to this estimate.
        NSArray *pair = [keyValue componentsSeparatedByString:@"="];
        if (pair.count != 2) continue;
        NSString *key = [pair[0] stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        NSString *value = [[pair[1] componentsSeparatedByString:@"#"].firstObject
            stringByTrimmingCharactersInSet:NSCharacterSet.whitespaceCharacterSet];
        if ([key isEqual:@"model_auto_compact_token_limit_scope"] && [value containsString:@"body_after_prefix"]) {
            return result; // This scope needs a separate measurement of the carried prefix.
        }
        if ([key isEqual:@"model_auto_compact_token_limit"]) {
            long long n = ParseSize([value stringByReplacingOccurrencesOfString:@"_" withString:@""]);
            if (n > 0) custom = n;
        }
    }
    if (custom) limit = limit ? MIN(limit, custom) : custom;
    if (limit && usable) limit = MIN(limit, usable);
    if (limit > 0) {
        result[@"contextLimit"] = @(limit);
        result[@"contextLimitEstimated"] = @YES;
    }
    return result;
}

@end
