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

附件：抽奖页「概率」弹窗的截图（只给审核员看，用网页版实机截的）。联系人、电话在后台填，不写进仓库。

## App 信息

| 项 | 填什么 |
|---|---|
| 类别 | 游戏 → 益智（次要类别：休闲） |
| 价格 | 免费 |
| 上架区域 | 全部，**不含中国大陆和比利时**（比利时把付费开箱按赌博管，2026-12-02 定先不上，`docs/06` 第 3 节） |
| 设备 | 只做 iPhone，不交 iPad 截图 |
| 支持网址 | https://littlejoy.dev/en/support/ |
| 营销网址（开发者网站） | https://littlejoy.dev （根目录有 `app-ads.txt`） |
| 隐私政策网址 | https://littlejoy.dev/en/privacy/ |
| 出口合规 | 没用非豁免的加密（`Info.plist` 的 `ITSAppUsesNonExemptEncryption` 是 false） |
| 截图 | `store/images/app_store_6.9/<语言>/` 的 `1–5.jpg`（AI 画的宣传图）。局内画面 `6.jpg` 先不传，苹果以「截图看不出应用怎么用」拒了再加，插在第 2 张（`docs/10` 第 6 节） |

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

6 件消耗型，编号、价钱、各语言名称说明在 `store/iap.md`。每件要一张审核截图（充值页，只给审核员看）。首次提交内购要和新版本一起送审：版本和 6 件内购放进同一个送审草稿（版本页、内购页的「Add for Review」），再一起提交。

## 后台现在到哪了（2026-12-04）

- 版本 1.0.2：构建 3（提交 3ff6449，含 1000 张收藏卡）12-03 夜已上传。**12-04 早主人说已提交审核**；后台还没核对过（当时登录失效）。过审前核对版本页：构建号、描述里是 1000 张卡、14 种语言的更新说明、孟加拉语商店页、第 5 张上架图（「集齐 1000 张卡片」）。
- **1.0.3 要带上的商店页改动**（2026-12-04 整理 App Store 搜索，`store/listing.md` 开头「App Store 搜索」）：原有 14 种语言换副标题和关键词；新加 23 种语言（英文英国、澳大利亚、加拿大，西语墨西哥，法语加拿大，葡语葡萄牙，越南、泰、马来、阿拉伯、印地、波兰、荷兰、瑞典、丹麦、挪威、芬兰、捷克、匈牙利、罗马尼亚、希腊、乌克兰、希伯来），每种填名称、副标题、关键词、宣传文字、描述和此版本的新内容；先核对现有西语是 Spanish (Spain)。1.0.2 在审核中改不了，宣传文字不用等版本。
- 工作室启动画面（#58）在构建 3 之后合入，构建号还是 3，**不在这个构建里**，下一个包要把构建号加 1。
- 版本 1.0.1（构建 2）和 6 件内购**已过审**，12-03 晚已点发布（Release This Version），上架 173 个国家和地区，不含中国大陆和比利时；版本状态 Ready for Distribution，6 件内购都是 Approved。
- 已发布版本的截图、描述、关键词、副标题都改不了，**留到 1.0.2 一起改**：加孟加拉语（Bangla）的商店文案（`store/listing.md` 里有），截图要换也在那时换。
- 商店页顶部大图、搜索结果大图（创意素材，`docs/10` 第 6 节）12-03 传进 Asset Library（`hungrybirds_header.png`、`hungrybirds_search.png`），12-03 已单独提交审核（Waiting for Review，最多 48 小时）。过审以后到版本页 Product Page Information → Header and Search Results → Browse Assets 选上，点 Publish 就上线，不用发新版。
- 没填、先不填的：App Accessibility（游戏不支持里面列的辅助功能，填了只会显示「都不支持」）、Game Center（游戏没接排行榜）、In-App Events。App Compliance 里中国大陆那两项不用管（不在中国上架）；欧盟 DSA 后台登记的是「非交易者」；越南游戏许可没办（可选）。公司主体还有 2 项待办（银行账户、税务），要主人给资料，付费 App 协议生效以后内购才能收款。

## 点「提交审核」之前

- 构建：`./package.sh` → 2 → 4 打 IPA（归档自检要过），再 → 6 上传；版本页选这个构建号。
- 协议、税务、银行信息（付费 App 协议要生效，内购才能卖）和欧盟交易者身份：按主人给的资料在后台填。
- 用同一个构建经 TestFlight 在真 iPhone 上过一遍：首装（含印尼语系统的跟踪弹窗同意、拒绝两条路）、断网打第 1 关、拒绝跟踪后照常玩、广告不填充时不卡住、沙盒付款（含杀进程、家长批准、重复回调只发一次）、隐私选项改过以后广告照常、横幅不盖按钮、插屏能关、三种广告的 AdChoices、卸载重装拿回 iCloud 进度、进度低的设备刚买一笔就收到高进度云档时金币到账且不翻倍（`docs/06` 第 4 节）。
