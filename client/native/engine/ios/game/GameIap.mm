// 充值：苹果内购（StoreKit 的付款队列）。商品都是消耗型，编号是 economy.json 的 iap.products 里的 id。
// 一笔钱的走法：付完款 → game.iapgot 交给脚本发货、存档 → 脚本回 game.iapdone → finishTransaction。
// 没走完的（付完款闪退、断网、待家长同意后来到账）下次启动系统再交一次，脚本按 token 认得出是不是发过了。
#import "GameIap.h"

#import <StoreKit/StoreKit.h>

@interface GameIap () <SKPaymentTransactionObserver, SKProductsRequestDelegate>
@end

@implementation GameIap {
    NSMutableDictionary<NSString *, SKProduct *> *_products;
    NSMutableDictionary<NSString *, SKPaymentTransaction *> *_open;
    SKProductsRequest *_request;
    NSString *_buying;
    BOOL _started;
    /** 脚本起来以前到的先攒着 */
    BOOL _ready;
}

+ (instancetype)shared {
    static GameIap *one;
    static dispatch_once_t once;
    dispatch_once(&once, ^{
        one = [GameIap new];
    });
    return one;
}

- (instancetype)init {
    if (self = [super init]) {
        _products = [NSMutableDictionary new];
        _open = [NSMutableDictionary new];
    }
    return self;
}

- (void)start {
    if (_started) return;
    _started = YES;
    [[SKPaymentQueue defaultQueue] addTransactionObserver:self];
}

- (void)load:(NSArray<NSString *> *)ids {
    _ready = YES;
    for (SKPaymentTransaction *t in _open.allValues) [self deliver:t];
    if (![SKPaymentQueue canMakePayments] || ids.count == 0) return;
    _request = [[SKProductsRequest alloc] initWithProductIdentifiers:[NSSet setWithArray:ids]];
    _request.delegate = self;
    [_request start];
}

- (void)productsRequest:(SKProductsRequest *)request didReceiveResponse:(SKProductsResponse *)response {
    dispatch_async(dispatch_get_main_queue(), ^{
        // 这次查成了：以它为准。上次查到、这次没有的商品（下架、换了地区）不能还留着卖
        [self->_products removeAllObjects];
        NSMutableDictionary *prices = [NSMutableDictionary new];
        for (SKProduct *p in response.products) {
            self->_products[p.productIdentifier] = p;
            NSNumberFormatter *f = [NSNumberFormatter new];
            f.numberStyle = NSNumberFormatterCurrencyStyle;
            f.locale = p.priceLocale;
            NSString *s = [f stringFromNumber:p.price];
            if (s) prices[p.productIdentifier] = s;
        }
        // 查成了、一件没有也要发（脚本把价钱清掉）；查失败（request:didFailWithError:）不发，原来的留着
        if (self.send) self.send(@"game.iap", @{@"prices" : prices});
    });
}

- (void)request:(SKRequest *)request didFailWithError:(NSError *)error {
    NSLog(@"[iap] 查不到商品 %@", error.localizedDescription);
}

- (void)buy:(NSString *)productId {
    SKProduct *p = _products[productId];
    if (!p || ![SKPaymentQueue canMakePayments]) {
        if (self.send) self.send(@"game.buy", @{@"result" : @"fail"});
        return;
    }
    _buying = productId;
    [[SKPaymentQueue defaultQueue] addPayment:[SKPayment paymentWithProduct:p]];
}

- (void)paymentQueue:(SKPaymentQueue *)queue updatedTransactions:(NSArray<SKPaymentTransaction *> *)transactions {
    dispatch_async(dispatch_get_main_queue(), ^{
        for (SKPaymentTransaction *t in transactions) [self handle:t];
    });
}

- (void)handle:(SKPaymentTransaction *)t {
    switch (t.transactionState) {
        case SKPaymentTransactionStatePurchased:
            if (t.transactionIdentifier) self->_open[t.transactionIdentifier] = t;
            [self deliver:t];
            [self result:@"ok" of:t];
            break;
        case SKPaymentTransactionStateFailed:
            [self result:t.error.code == SKErrorPaymentCancelled ? @"cancel" : @"fail" of:t];
            [[SKPaymentQueue defaultQueue] finishTransaction:t];
            break;
        case SKPaymentTransactionStateDeferred:
            [self result:@"pending" of:t];
            break;
        case SKPaymentTransactionStateRestored:
            [[SKPaymentQueue defaultQueue] finishTransaction:t];
            break;
        default:
            break;
    }
}

- (void)deliver:(SKPaymentTransaction *)t {
    if (!_ready || !self.send || !t.transactionIdentifier) return;
    self.send(@"game.iapgot", @{@"id" : t.payment.productIdentifier, @"token" : t.transactionIdentifier});
}

- (void)result:(NSString *)what of:(SKPaymentTransaction *)t {
    if (![t.payment.productIdentifier isEqualToString:_buying ?: @""]) return;
    _buying = nil;
    // 带上单号：脚本要对上这一笔写进本机了才说「到账」
    if (self.send) self.send(@"game.buy", @{@"result" : what, @"token" : t.transactionIdentifier ?: @""});
}

- (void)done:(NSString *)token {
    SKPaymentTransaction *t = _open[token];
    if (!t) return;
    [_open removeObjectForKey:token];
    [[SKPaymentQueue defaultQueue] finishTransaction:t];
}

@end
