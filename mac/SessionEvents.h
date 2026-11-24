#import <Foundation/Foundation.h>

void PixelwarteReceiveEvent(NSString *source, NSString *directory);
NSDictionary *PixelwarteSessions(NSArray *enabled, NSString *directory);
NSDictionary *PixelwarteSessionsRetaining(NSArray *enabled, NSString *directory, NSTimeInterval retention);
NSDictionary *PixelwarteConfigureHooks(NSArray *enabled, BOOL install, NSString *home,
                                      NSString *receiver, NSString *directory);
NSString *PixelwarteEventDirectory(void);
BOOL PixelwarteHooksConfigured(NSString *source, NSString *home);
BOOL PixelwarteSetEventSources(NSArray *enabled, NSString *directory);
