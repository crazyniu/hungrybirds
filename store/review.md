# App Store 提审资料

提审前要在 App Store Connect 里填的东西。文案在 `store/listing.md`，内购在 `store/iap.md`，上架前核对在 `docs/06` 第 4 节。游戏里的入口、广告时机、分级相关的功能改了，这里一起改。

## 审核备注（App Review Information → Notes，照抄英文）

```
No account or sign-in is needed. The game is playable from level 1, also offline (ads and the store need a connection).

In-app purchases (6 consumables: coins and boosters)
- Open the store with the gold "Store" button on the right of the home screen.
- Coins buy boosters, skins and treasure chests.

Treasure chests (randomized items)
- "Treasure" on the home screen, unlocked at level 13.
- A chest opens with a free daily try, a rewarded ad, or coins.
- The "Odds" button on that page lists the probability of every single item (each coin amount, each booster, each skin) and the guarantee rule, before anything is spent. A screenshot of it is attached.

Advertising (Google AdMob)
- Rewarded ads play only when the player taps a button marked with a video icon (revive, double reward, extra booster, extra life, free coins, extra chest, double daily sign-in reward, daily challenge retry, 2x speed).
- Interstitials appear between levels from level 10, at most one every 90 seconds and every 2 levels.
- Banners appear only on the result and pause screens from level 6.

Privacy
- On first launch, players in regions that require it see Google's consent form, then the App Tracking Transparency prompt. The game works the same if tracking is denied.
- Settings > Privacy Policy opens the policy. Settings > Privacy Options (shown where required) changes the consent.

Saved games are kept on the device and synced with iCloud.
```

附件：抽奖页「概率」弹窗的截图。联系人、电话在后台填，不写进仓库。

## App 信息

| 项 | 填什么 |
|---|---|
| 类别 | 游戏 → 益智（次要类别：休闲） |
| 价格 | 免费 |
| 上架区域 | 全部，**不含中国大陆**（比利时要不要含由主人定，`docs/06` 第 3 节） |
| 设备 | 只做 iPhone，不交 iPad 截图 |
| 支持网址 | https://littlejoy.dev/en/support/ |
| 营销网址（开发者网站） | https://littlejoy.dev （根目录有 `app-ads.txt`） |
| 隐私政策网址 | https://littlejoy.dev/en/privacy/ |
| 出口合规 | 没用非豁免的加密（`Info.plist` 的 `ITSAppUsesNonExemptEncryption` 是 false） |
| 截图 | `store/images/app_store_6.9/<语言>/`、`app_store_6.5/<语言>/`，每种 6 张；上传顺序 1、6、2、3、4、5（6 是局内画面，`docs/10` 第 6 节） |

## 年龄分级问卷

照实勾，分级由苹果算（`docs/06` 第 3 节）：

- 广告：**有**。
- 基于概率的活动里的开箱（Loot Boxes）：**有**。
- App 内购买：有（后台自己带出来）。
- 其余都没有：赌博、模拟赌博、比赛、用户生成内容、聊天、不受限的网页访问、暴力、性、粗口、药物、恐怖、医疗。

## App 隐私

下表照 2026-12-02 那个归档里各 SDK 隐私清单声明的填（汇总在 `client/build/ios/release/privacy.txt`，打 IPA 时生成；升了 SDK 重新对一遍）。游戏自己没有账号。

| 数据类型 | 关联到用户 | 用于跟踪 | 用途 | 谁收 |
|---|---|---|---|---|
| 标识符：设备 ID | 是 | 是 | 第三方广告、开发者的广告、分析 | AdMob |
| 位置：大致位置 | 是 | 否 | 第三方广告、开发者的广告、分析、App 功能 | AdMob、UMP |
| 使用数据：广告数据 | 是 | 否 | 第三方广告、开发者的广告、分析 | AdMob |
| 使用数据：产品交互 | 是 | 否 | 分析、第三方广告、开发者的广告、App 功能 | AdMob、UMP、游戏的统计 |
| 购买项目：购买历史 | 否 | 否 | 分析 | 游戏的统计（Firebase） |
| 诊断：崩溃数据 | 否 | 否 | 分析、App 功能 | Crashlytics、AdMob |
| 诊断：性能数据 | 否 | 否 | 分析、第三方广告、开发者的广告、App 功能 | AdMob、UMP |
| 诊断：其他诊断数据 | 否 | 否 | 分析、App 功能、第三方广告、开发者的广告 | Firebase、AdMob |

iCloud 里的存档开发者拿不到，不用填。

## 内购

6 件消耗型，编号、价钱、各语言名称说明在 `store/iap.md`。每件要一张审核截图（充值页）。首次提交内购要和新版本一起送审：在版本页的「App 内购买项目」里选上这 6 件。

## 点「提交审核」之前

- 构建：`./package.sh` → 2 → 4 打 IPA（归档自检要过），再 → 6 上传；版本页选这个构建号。
- 协议、税务、银行信息（付费 App 协议要生效，内购才能卖）和欧盟交易者身份：账号主人在后台填。
- 用同一个构建经 TestFlight 在真 iPhone 上过一遍：首装（含印尼语系统的跟踪弹窗同意、拒绝两条路）、断网打第 1 关、拒绝跟踪后照常玩、广告不填充时不卡住、沙盒付款（含杀进程、家长批准、重复回调只发一次）、隐私选项改过以后广告照常、横幅不盖按钮、插屏能关、三种广告的 AdChoices、卸载重装拿回 iCloud 进度、进度低的设备刚买一笔就收到高进度云档时金币到账且不翻倍（`docs/06` 第 4 节）。
