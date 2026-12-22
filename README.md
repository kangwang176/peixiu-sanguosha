# 裴秀行记 · 双限定内测版

**[进入 1v1 内测对局](https://raw.githack.com/kangwang176/peixiu-sanguosha/beta/dual-limited/peixiu-dingchuan-beta.html)**　·　[下载内测单文件](https://raw.githubusercontent.com/kangwang176/peixiu-sanguosha/refs/heads/beta/dual-limited/peixiu-dingchuan-beta.html)　·　[构建与验收](README-beta.md)

本分支 `beta/dual-limited` 包含原皮《地载十六州》、传说《行舆开秘》和两款限定《一笔定川》《笔引苍龙》。在首页点击「雅阁」即可换装和鉴赏登场、待机、普攻、技能四式。

在线试玩由第三方 RawGitHack 提供预览。首次访问如遇外部内容提示，请核对项目地址后点击 **Open the page**。更新后可能短暂显示缓存版本。在线与本地存档各自独立。离线游玩时，请将下载页另存为 `peixiu-dingchuan-beta.html`，再用浏览器打开。续玩请保持浏览器和文件路径不变。

[单独欣赏传说皮肤《行舆开秘》](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-xingyu-wide-live.html)

---

## 核心特性

### 1. 传说动态皮肤《行舆开秘 * 裴秀》
- **10 层零断层高清骨骼**：油纸伞、背舆、发丝、紫绫、飘带、挂铃与原图直抠红穗独立联动，支持「动态 / 静态」一键切换、骨骼透视、0.4× 慢放与原声台词鉴赏。
- **西晋地理真实排布的十二州天际舆图**：按西晋真实地理方位排布并州、冀州、幽州、兗州、青州、豫州、徐州、揚州、涼州、司隸、益州、荊州；采用扁方汉隶古印、亚字委角碑框、镂空重檐柱廊城楼与柔润曲水干支水系（黄河 / 渭洛 / 淮泗 / 漳滹 / 长江多级平滑 Y 形汇流支流），并配合多半径暖琥珀光学辉光融入峡谷天际。

![传说皮肤 行舆开秘](docs/images/legendary-xingyu-v7.png)

### 2. 《三国杀 OL》主视角士兵 UI & 完整 1v1 军争走图
- **1:1 复刻主视角其他角色 UI**：古铜四边雕纹外框、「群」竖旗与动态手牌/手牌上限斜切角标（`4` / `4/4`）、右上青玉宣纸「敌方」玉佩、右下深墨圆顶勾玉槽、贴底叠放的白金装备条（含攻击距离汉字如 `四 方天画戟 Q♦`）、外侧发光圆形判定徽章（乐 / 兵 / 电 / 连）、翠绿行动回合光环、集火目标双剑菱徽、黑底金字思考进度条与古典座次号「二」，桌面与手机横竖屏自适应。
- **完整军争走图与 80 项官方地图技能时机**：160 张军争牌与两件山河图宝物、十六州走图与路线推演、自定义士兵体力（1～99）、存档续玩、手牌拖拽排序与自定义卡面导入导出；全部 80 项州/城技能严格按《三国杀 OL》官方时机细分（15 项获技即时 / 37 项回合末选发 / 1 项每回合主动「祁县」/ 27 项持续触发），并配备「琅琊」顶五牌观星自由排布面板、「祁县」自选装备重铸并任选【杀】/【过河拆桥】、回合结束选中「绵竹」后立即观顶三牌、按类别取牌以及全套选牌、选目标、选场上牌交互。

![士兵 OL 主视角 UI](docs/images/soldier-ol-ui.png)

![地图技能交互面板](docs/images/skills-interactive.png)

---

## 十六州舆图

开始页右上角和新对局设置可打开「舆图」选州。局内点「十六州」查看所在州、城市、州技及路线，保留原有步数表。地图支持放大和列表切换，底图随单文件内嵌。详见[使用说明](peixiu/使用说明.md)。

![舆图和已绘城市](docs/images/zhou-map.png)

## 目录结构

```text
.
├── peixiu-dingchuan-beta.html                     # 双限定内测游戏入口
├── README-beta.md                                 # 内测构建和验收方法
├── index.html                                     # 正式版门户
├── peixiu/
│   ├── peixiu-offline.html                        # 正式版游戏（与内测版分开）
│   ├── peixiu-xingyu-wide-live.html               # 传说动态皮肤《行舆开秘》宽屏赏析页（支持动/静切换）
│   ├── peixiu-xingyu-wide-legendary-backup.html   # 传说动态皮肤独立备份版
│   ├── Junzheng-160.csv                           # 160 张军争牌表
│   ├── 使用说明.md                                # 规则、操作与教学说明
│   ├── build.ps1                                  # Windows PowerShell 单文件离线构建脚本
│   └── src/                                       # 前端源码、测试脚本、皮肤图层（wide-rig）与卡面图集
├── data/                                          # 十六州地图与基础牌表数据
├── docs/images/                                   # 展示截图
├── run-tests.cjs                                  # Node.js 自动化测试入口
└── verify.cjs                                     # 基础校验脚本
```

## 本地构建与测试

本地打开 [双限定内测游戏](peixiu-dingchuan-beta.html)。如需重新打包，请在仓库根目录使用 Node.js 22 或更高版本运行以下命令。

```sh
node peixiu/src/build.cjs
```

构建将生成游戏和双限定独立鉴赏页 `peixiu-realtime.html`。参阅[验收方法](tests/README.md)及[规则与操作说明](peixiu/使用说明.md)。
