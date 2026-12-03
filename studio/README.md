# 工作室启动画面（Littlejoy Games）

三个游戏（小鱼排序 fishsort、Flower Sort flowersort2、Hungry Birds hungrybirds）冷启动时都先出同一个工作室画面：深色底，像素笑脸 + 字标「littlejoy games」淡入 → 停住（笑脸眨一次眼）→ 整页淡出，露出游戏的加载页。

分两段，看着是一段：**淡入是 Cocos 的引擎插屏**（项目设置 → 插屏设置，换掉了默认的 COCOS logo；引擎只会把 logo 淡入），**停住、眨眼、淡出是游戏代码**（`splash.ts`）接着画同一个画面，位置大小一模一样。微信小游戏 Cocos 不出插屏，代码自己淡入。**三个游戏要一模一样：这个目录和下面列的文件原样复制，不按游戏改。**

![定稿](approved.png)

## 定稿（主人 2026-12-03 选方案 1）

| 项 | 值 | 出处（官网仓库 littlejoy，https://littlejoy.dev） |
|---|---|---|
| 名称 | Littlejoy Games | `README.md`、`public/manifest.webmanifest`、页头 |
| 底色 | `#0b0817` | `app/site.css` 的 `--bg` |
| logo | 11×10 像素笑脸，两帧（平时、眨眼） | `lib/sprites.js` 的 `logo`（和 `public/icon-512.png` 同一个） |
| 字标 | `littlejoy` 白 `#f6f1ff` + `games` 黄 `#ffd54b`，Silkscreen，字距 −0.04em，两词间 0.3em | 页头 `.wordmark`（`app/SiteHeader.jsx`、`app/site.css`） |
| 字体 | Silkscreen（OFL，`silkscreen.woff2`、`Silkscreen-OFL.txt`） | `public/fonts/silkscreen.woff2` |
| 尺寸 | 在 360×640 的屏上：笑脸每格 9（99×90），下面空 22，字标字号 25，整组比正中高 12；再整体乘 0.85（引擎插屏按屏幕高度放 logo，长屏手机上不缩一点字标会顶到两边） | 定稿图 `approved.png`（1080×1920） |
| 动画 | 引擎插屏 1 秒（logo 淡入）→ 进游戏后停 0.6 秒（0.15 秒时闭眼 0.24 秒）→ 整页淡出 0.4 秒。微信：淡入 0.35 秒 → 停 1.0 秒（0.4 秒时闭眼）→ 淡出 0.4 秒 | 官网笑脸 4 秒一轮、闭眼 6% |

全部参数在 `studio.json`，是唯一来源。游戏里按可见区域的高度等比放大（和引擎插屏一样），整组居中、不变形；安全区不用管（东西都在正中）。

## 文件

| 文件 | 是什么 |
|---|---|
| `studio/studio.json` | 参数（颜色、笑脸两帧、版式、时长） |
| `studio/make.py` | 按 `studio.json` 生成下面标「生成」的文件（`./run.sh studio-splash`，要 Chrome 和 Pillow）。字标用 Chrome 照定稿写法渲染后拆成方块，游戏里和插屏图都按这套方块画 |
| `studio/silkscreen.woff2`、`Silkscreen-OFL.txt` | 字标的字体和许可（只在生成字标时用，不进包） |
| `studio/approved.png` | 定稿效果图，对照用 |
| `client/assets/scripts/studio/splash.ts` | 画面和动画（Cocos，只依赖 `cc`；全用 Graphics 画，不读图） |
| `client/assets/scripts/studio/spec.ts` | 生成：运行时参数（含字标的 50 个方块） |
| `client/settings/splash-logo.png` | 生成：引擎插屏的图（笑脸 + 字标，上面补一段透明让它和游戏里画的对齐，16 色调色板，约 3 KB） |
| `client/settings/v2/packages/builder.json` 的 `splash-setting` | 生成：引擎插屏的底色、图、显示比例、时长。别在编辑器里改，改了下次生成会盖掉 |
| `client/native/engine/ios/LaunchScreenBackground*.png`、`Base.lproj/LaunchScreen.storyboard` 的底色 | 生成：iOS 启动屏铺纯色 |
| `client/native/engine/android/res/values/studio_splash.xml` | 生成：颜色 `studio_splash_bg` |
| `client/build-templates/wechatgame/first-screen.js` 的 `BG` | 生成：微信首屏底色 |

## 怎么接（新游戏照做）

1. **Cocos 登记**：Cocos Creator 打开项目 → 项目设置 → 插屏设置 → 「启用自定义插屏」，填登记表（行业 游戏 / 品类 休闲消除 / 商业项目 / 公司 Littlejoy Games / 渠道 Google Play、App Store、微信小游戏）。登记按 Cocos 账号算（`client/settings/v2/packages/information.json` 里的 sid 三个游戏一样，2026-12-03 填过一次）：新游戏的 `information.json` 是同一个 sid 的，直接把 `customSplash.complete` 改成 true 就行。没登记的话构建时自定义插屏不生效，还是 COCOS logo。
2. 复制整个 `studio/` 目录和 `client/assets/scripts/studio/`（`splash.ts`；`spec.ts` 跑完第 3 步会重新生成）。
3. 仓库根目录跑 `python3 studio/make.py`（fishsort 系的仓库也可以 `./run.sh studio-splash`），生成的都提交。
4. 平台层加一个能力 `engine_splash`：原生、网页 true，微信小游戏 false（Cocos 在微信不出插屏）。
5. `Boot.ts` 的 `onLoad`：建好加载页之后加：
   ```ts
   import { showStudioSplash } from './studio/splash';
   loading.holdProgress(); // 盖着时加载页的进度条停在 0
   const reveal = (): void => loading.releaseProgress();
   void showStudioSplash(canvas, early.hasCapability('engine_splash'), reveal).then(reveal); // 盖在最上面，和加载并行；开始淡出时放开进度条
   ```
   它自己一直待在 canvas 的最上层（加载页收尾、第一屏、弹窗都压在下面），挡住点击，淡出后销毁。只在 `onLoad` 调，所以每次冷启动一次，从后台切回来不出。
   **加载页要配合**（`ui/loading.ts`，三个游戏的加载页是同一套）：加 `holdProgress()` / `releaseProgress()`——停住时 `step()` 直接返回（条不走、不收尾），放开后条按 `max(BAR_SPEED, 4 × 落后量)` 每秒追真实进度。不然启动画面一淡出，玩家看到的进度条已经是一半或满的，加载页一闪就没。
6. Android 主题（`res/values*/styles.xml`，游戏页面用的那个主题，本仓库叫 `FsGameTheme`）：
   - `values`、`values-v28`：加 `<item name="android:windowBackground">@color/studio_splash_bg</item>`
   - 新建 `values-v31/styles.xml`：同一个主题再加 `android:windowSplashScreenBackground` = `@color/studio_splash_bg`、`android:windowSplashScreenAnimatedIcon` = `@android:color/transparent`（Android 12 起系统启动屏只铺底色、不放图标）。v28 里有的其它条目（刘海 `shortEdges`）要抄进 v31，不然 12 以上就丢了。
7. iOS 的 storyboard 要有那个铺满的 `LaunchScreenBackground.png` 图（Cocos 模板自带）；`make.py` 只换图和底色。打包脚本构建时要保住这三张图（Cocos 会按模板覆盖，本仓库 `package.sh` 已处理）。
8. 换掉老的启动屏生成：如果 `tools/native/icons.py` 之类还在画 iOS 启动图，把那段删掉，不然一跑又盖回去。
9. 构建选项里「启用插屏」保持勾上（默认就是勾的）。

改设计只改 `studio.json`，跑 `make.py`，三个仓库各提交一次，保持一致。
