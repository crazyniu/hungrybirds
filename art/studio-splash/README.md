# 工作室启动画面（littlejoy games）

每次冷启动先出 1.75 秒工作室启动画面，再露出加载页或第一屏。三个游戏（小鱼排序、flowersort2、Hungry Birds）用同一个，**2026-12-03 主人定「方案 1」，不改设计**。

| 东西 | 在哪 |
|---|---|
| 画和动画 | `client/assets/scripts/studio/splash.ts`（`Boot.onLoad` 里 `StudioSplash.show`） |
| **全部素材和参数**：颜色、尺寸、间距、时长、笑脸两帧、字标字形 | `client/assets/scripts/studio/art.ts` |
| 定稿效果图（1080×1920）、渲染稿（360×640，尺寸以它为准） | 本目录 `splash-1.png`、`mockup.html` |
| 字体 Silkscreen Bold（OFL，官网 `public/fonts/silkscreen.woff2`）和许可 | 本目录 `silkscreen.woff2`、`Silkscreen-OFL.txt` |
| 从字体取字形的脚本 | 本目录 `glyphs.py` |
| 原生启动屏同色 #0b0817 | iOS `client/native/engine/ios/LaunchScreen*.png` + `Base.lproj/LaunchScreen.storyboard`（`./run.sh native-icons` 会照这个色重出）；Android `res/values/colors.xml`、`values*/styles.xml`（窗口底色，`values-v31` 是 Android 12 起的系统启动屏）；微信 `client/build-templates/wechatgame/first-screen.js` |

## 定稿

- 底色 #0b0817（官网深色），整页铺满（刘海、手势条后面也是）。
- 正中：官网页头的 11×10 像素笑脸（littlejoy `lib/sprites.js` 的 `logo`，和 `public/icon-512.png` 同一个），一格 9；下面空 22，一行字标「littlejoy games」：Silkscreen Bold 25、字距 −0.04em、`games` 前空 0.3em，littlejoy 白 #f6f1ff、games 黄 #ffd54b。整组比正中再往上 12。
- 上面的数都是稿子 360×640 里的 CSS 像素；游戏里整体乘 `min(屏宽/360, 屏高/640)`，竖屏各种比例都不变形、居中。
- 动画：笑脸和字标淡入 0.35 秒 → 停 1.0 秒（停到 0.45 秒时闭眼 0.24 秒，照官网的眨眼帧）→ 整页淡出 0.4 秒。和加载并行，不多等。
- 每次冷启动一次；从后台切回不出（`Boot.onLoad` 只跑一次）。

## 怎么做的

- 笑脸和字都用格子画（`Graphics` 矩形），不读图、不读字体文件：加载页出来前 resources 还没读，原生也不认 woff2；任何屏幕密度都是清楚的像素边，包体几乎不变。
- 字形是 Silkscreen Bold 自己的像素格（一格 125 单位，一个 em 8 格），`glyphs.py` 取出来贴进 `art.ts` 的 `GLYPHS`；要加字就重跑它。
- 自己一个 Canvas、一台相机（优先级 10，比界面相机的 2 高，图层 `1 << 2`）：下面加载页、主页、局内怎么换都盖不住它；放完连相机一起销毁。放着的时候挡住点按。
