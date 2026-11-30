# Hungry Birds

竖屏休闲手游。场地中间是一个彩色方块拼成的 3D 模型，手指一划就能转；下面几列蘑菇屋在排队，每个有自己的颜色和数字。点队首的让它上工作位，里面的瓢虫会自己出发：飞到模型上、沿着表面爬过去，把最外层的同色方块一块一块搬起来，带着飞进顶上的大家。外层搬走，里层才露出来；工作位只有 5 个，先放哪一个要想清楚。方块全部搬完过关，工作位占满、又没有哪一个搬得动就卡关。

一个仓库、一个主干出三端：**Google Play** 和 **iOS**（只上海外，第一版只上这两个）、**微信小游戏**（中国大陆，以后再说）。引擎 Cocos Creator 3.8.8 + TypeScript。

由竖屏休闲手游开发底座 [game-scaffold](https://github.com/crazyniu/game-scaffold) 开出来：界面、外围系统、平台层、打包都沿用底座，只换玩法、美术、数值和文案。

## 现在到哪一步

需求文档已合并，开始开发。第一步做主页和第 1 关，主人确认后再往后做。

## 需求在哪

| 想看什么 | 文档 |
|---|---|
| 怎么玩、第一版做什么、20 关怎么排 | [`docs/01-玩法与外围系统.md`](docs/01-玩法与外围系统.md) 第 1–3 节 |
| 金币、生命、每日挑战、商店这些局外内容 | 同上第 4–8 节 |
| 第 1 关到第 140 关什么时候出什么、分几个版本做 | 同上第 9、10 节 |
| 哪些是我们自己定的、已经确定了什么 | 同上第 11–13 节 |
| 每个机关的完整规则 | [`docs/12-机关规则.md`](docs/12-机关规则.md) |
| 关卡数据、模型怎么做、怎么保证有解、怎么量难度 | [`docs/02-玩法接入与关卡.md`](docs/02-玩法接入与关卡.md) 第 7 节 |
| 3D 怎么画、每关多少块、性能预算 | [`docs/04-技术架构.md`](docs/04-技术架构.md) 第 10 节 |
| 界面长什么样（概念图、每个界面的规格、新文案） | [`docs/ux/`](docs/ux/README.md) |

AI 的工作规则在 [`CLAUDE.md`](CLAUDE.md)（Codex 等读 [`AGENTS.md`](AGENTS.md)）。

## 快速开始

```bash
cd client && npm ci && cd ..
./run.sh check            # Linux / Mac：类型检查 + 测试 + 资源检查
./run.sh                  # Mac（装了 Cocos Creator 3.8.8）：构建网页版并在浏览器里试玩
./run.sh lan              # 同上，服务开在内网，手机扫地址就能玩
./package.sh              # Mac：打包微信 / iOS / Android / 网页版
```

界面层的类型检查需要 Cocos 的类型声明（不进仓库）：从 Mac 的 Cocos 3.8.8 或 npm 的 `@cocos/creator-types@3.8.8` 取 `cc.d.ts` 放到 `client/.cc-types/`，`cc.env.d.ts` 声明 `cc/env` 的 `DEBUG` 等常量，`cc.custom-macro.d.ts` 写 `export {}`。没有时 `./run.sh check` 跳过这一项。

## 目录

```
CLAUDE.md  AGENTS.md  PROMPT.md     # AI 规则；PROMPT.md 是底座带来的「开新游戏」提示词
game.json                           # 游戏身份（名字、包名、广告位、appid、语言）
run.sh  package.sh                  # 一键运行 / 打包
docs/                               # 00 开工清单 … 11 关卡量产手法、12 机关规则
i18n/strings.csv                    # 文案（每种语言一列）
client/                             # Cocos 工程（scripts：core / services / platform / ui / game / pages / devtools）
tools/                              # .meta、原生工程改写、图标、微信资源上云、上架图
store/                              # 上架文案和上架图需求（模板）
art/                                # 出图需求、风格样张、应用图标源图
```

## 还是占位的

卡面、背景、logo、应用图标都是底座程序生成的占位图，`game.json` 里的广告位是 Google 官方测试 ID，微信 appid 和云开发环境还空着。美术在 `docs/00` 第 5 步换，上架前在第 8 步填真实的 ID。

## 许可

字体：荆南麦圆体（SIL OFL，`client/licenses/`）；韩文字体：资源圆体（OFL）。音效：自合成、FluidR3_GM（MIT）、Kenney（CC0）；背景音乐：Children's March Theme（Cleyton Kauffman，CC0），许可在 `client/tools/audio/`。
