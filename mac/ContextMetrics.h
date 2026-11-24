#import <Foundation/Foundation.h>

NSNumber *PixelwarteTokenCount(id value);
NSString *PixelwarteCodexHome(void);

@interface ContextMetrics : NSObject
- (NSDictionary *)claude:(NSString *)path session:(NSString *)session environment:(NSDictionary *)environment;
- (NSDictionary *)codex:(NSString *)path fallbackModel:(NSString *)fallbackModel;
@end
