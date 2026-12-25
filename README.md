# 裴秀行记 · 十六州军争对局

## [▶ 直接进入正式版](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-offline.html?v=buzhang-1)

在浏览器中直接游玩，或从[豫州演练 · 无懈连锁与杀闪](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-offline.html?v=buzhang-1#map=4&demo=0&seed=1351&layout=reference&hp=4)开始。确认新局会替换当前进度，想保留旧局可在隐私窗口里演练。

[下载正式版单文件](https://github.com/kangwang176/peixiu-sanguosha/raw/main/peixiu/peixiu-offline.html?v=buzhang-1&download=1)　·　[操作说明](peixiu/使用说明.md)　·　[游戏主页](https://kangwang176.github.io/peixiu-sanguosha/)　·　[独立内测版](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html?v=buzhang-1)　·　[构建与验收](README-beta.md)

正式版下载取自 `main`。在线入口随 GitHub Pages 部署更新。若要在发布前体验本分支，请在本地打开 [peixiu-offline.html](peixiu/peixiu-offline.html)。

《裴秀行记》是一款可离线游玩的 1v1 走图练习器。你扮演裴秀，与电脑士兵对局。用牌时可以按花色决定行进方向，沿途解锁城池，在回合结束时用「茂著」选取技能。

## 一次出牌，看到底

- **临时结算区**　电脑端在士兵左侧按顺序展示本次出牌和响应，右侧展示最近四张弃牌。手机竖屏共用士兵右侧的空位，横屏优先利用地图两侧留白。空间不足时显示紧凑牌名。选牌时整组牌移到选牌框上方。
- **退场时机**　等待你响应、选择目标或回答尽览时，牌序会一直保留。常规速度下，已经看过的牌在回答后约 0.4 秒收起。新打出的牌会等最后一张落定再短暂停留。收起地图、旋转屏幕不会重新计时。
- **断点续局**　选牌、反制、救援和询问走图中途刷新，点「继续游戏」可恢复本版保存的牌序。旧存档未记下的历史响应无法追补。牌序只是展示记录，不会把牌复制回牌堆。
- **出牌节奏**　士兵自动行动，常规间隔 1.8 秒，疾速 1.05 秒。左上角可以调速。士兵行动时，武将框只显示「正在思考」和回合高亮。等待响应、打开战报或切到后台时会暂停。士兵回合内可按提示响应或查阅信息，撤回、整理手牌和策略切换暂时锁定。旧版手动速度存档自动恢复为常规速度。
- **判定**　判定牌与出牌、弃牌共用牌高。先翻牌，再公布结果，支持暂停查看。判定展示期间已保存结算结果，刷新不会重复扣血或摸牌。
- **弃牌区**　同次弃置的牌一起入堆。判定后，实际弃掉的判定牌带金色「判定」标记。转移的闪电、鄄城收入手牌的黑牌不会列为弃牌。可在战报中查看完整弃牌堆。
- **月卡与经典**　默认采用浅色云纹牌面和朱红渐金的「裴秀」牌背。在「卡面」中切换样式，已导入的图片会保留。导出单文件会带上当前样式。
- **装备栏**　士兵的武器、防具、防御马、进攻马自上而下固定位置，空位留白。宝物与进攻马并排。极窄屏优先显示名称，点立绘可看详情。双方的【青龙偃月刀】和【雌雄双股剑】在栏内简称【青龙刀】和【雌雄剑】。

![士兵左侧展示杀和闪，右侧保留上一轮弃牌](docs/images/dual-limited/settlement.png)

[八卦阵判定](docs/images/dual-limited/judge.png)　·　[判定后进入弃牌区](docs/images/dual-limited/discard.png)　·　[月卡正反面](docs/images/dual-limited/monthly.png)　·　[无懈连锁](docs/images/dual-limited/cycle-counter.png)　·　[士兵自动出牌](docs/images/dual-limited/soldier-turn.png)

[横屏杀闪与地图奖励](docs/images/dual-limited/cycle-landscape.png)　·　[竖屏杀闪](docs/images/dual-limited/cycle-portrait.png)　·　[三张连锁与选牌](docs/images/dual-limited/cycle-target.png)　·　[竖屏七张连锁](docs/images/dual-limited/cycle-phone.png)

### 连续试两组出牌

1. 打开[豫州演练](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-offline.html?v=buzhang-1#map=4&demo=0&seed=1351&layout=reference&hp=4)，点「开始游戏」，保留豫州、种子 1351、士兵 4 点体力，开始对局。
2. 打出【♠4 顺手牵羊】，等士兵出【无懈可击】，点「无懈·不走」。你会获得【♣2 仁王盾】。结算区按出牌顺序保留三张牌，直到你回答「尽览」。选「不移动」。
3. 打出【♠10 杀】，士兵用【♥2 闪】响应。此时结算区只显示这两张牌。再选「不移动」，牌框会在原位收起。

## 限定皮肤与实机演示

新增魏势力限定皮肤《步丈山河》。在开始页点标题上方的皮肤名，进入「鉴赏阁」后选最后一款，即可预览裴秀行舟、飞鸟掠江的场景。局内点武将旁的衣服按钮也能换装，武将框上会显示蓝色「魏」字。

| 一笔定川 · 普攻唤龙 | 笔引苍龙 · 普攻龙吼 |
| :---: | :---: |
| ![一笔定川，裴秀挥笔，青龙腾起](docs/images/dual-limited/dingchuan-attack.webp) | ![笔引苍龙，水龙随裴秀出杀向前扑出](docs/images/dual-limited/canglong-attack.webp) |

上图展示《一笔定川》和《笔引苍龙》的横屏普攻。三款限定皮肤均可在鉴赏阁按「登场」「待机」「普攻」「技能」分别预览。

| 实战操作 | 一笔定川 | 笔引苍龙 | 步丈山河 |
| --- | --- | --- | --- |
| 使用【杀】 | 唤龙 | 龙吼 | 起卷，金光涌出 |
| 确认并结算【采风】 | 挥笔 | 水滴 | 展卷引水，山河成图 |

**只有【采风】结算才播放限定皮技能动画。** 取消采风、尽览走图、茂著选技和绵竹取牌均不触发。普攻和技能演出会延伸至武将框外，收招后恢复待机。

《笔引苍龙》8.2 保留了 8.1 的头身比例，补回了水龙下颚和獠牙，修复了登场时的龙首重影。举笔时水弧从笔后穿过，普攻时龙首从发丝和持卷手前掠过。手机横竖屏上，魏、晋两字按原比例显示，短屏上的手牌数也为「士兵」留出了位置。

### 实战截图

![桌面端实战，裴秀使用黑桃九杀，士兵以红桃 K 闪响应，右下角笔引苍龙发动普攻](docs/images/dual-limited/desktop-canglong-attack.jpg)

[查看模拟手机横屏下的采风换牌](docs/images/dual-limited/landscape-skill.jpg)　·　[查看模拟手机竖屏下的并州走图](docs/images/dual-limited/portrait-canglong-table.jpg)

### 试一局绵竹

**回合结束时通过「茂著」选中「绵竹」，立即观看牌堆顶三张牌。** 基本牌、锦囊牌、装备牌各可取一张，余牌按原顺序放回牌堆顶。确认取牌或全部放回后，轮到士兵行动。

![绵竹选牌窗口，牌堆顶是仁王盾、闪电和酒，三种类别各一张](docs/images/dual-limited/mianzhu.jpg)

1. 打开[梁州教学局](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-offline.html?v=buzhang-1#map=%E6%A2%81%E5%B7%9E&seed=2524&demo=1&layout=reference)，点「开始游戏」，保留预设并点「开始对局」。确认新局会替换当前进度。
2. 使用红桃【无中生有】，确认「尽览」向西走一步，抵达绵竹。
3. 点「结束」，完成弃牌后选择「绵竹」。在选牌窗口刷新，返回开始页点「继续游戏」，可以接着选牌。

### 验收范围

自动化测试覆盖三种地图布局，共 15,000 局模拟对战和 3,000 次存档恢复。结算区测试组合了 16 州、17 种视窗与方向、5 种牌数及路线提示开关，共 2,720 种布局。断网 Edge 回归覆盖连续无懈、判定、出牌节奏、装备栏和旧版存档升级。手机横竖屏使用浏览器模拟视窗，尚未在实体手机上验收。

[构建说明](README-beta.md)　·　[验收方法与测试范围](tests/README.md)

## 开始游玩

- **在线游玩**　[进入正式版](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-offline.html?v=buzhang-1)。点「开始游戏」设置新对局，有未完成的存档时可点「继续游戏」。
- **内测续局**　此前在内测版开始的对局，请回到[独立内测版](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html?v=buzhang-1)继续。正式版与内测版各自保存进度、外观设置和导入素材。
- **离线游玩**　[下载正式版单文件](https://github.com/kangwang176/peixiu-sanguosha/raw/main/peixiu/peixiu-offline.html?v=buzhang-1&download=1)，保存为 `peixiu-offline.html` 后用浏览器打开。在线版和本地文件的存档相互独立。续局时请沿用原浏览器、用户配置和文件路径。复制 HTML 不会复制存档。
- **旧版备份**　`peixiu-lite.html` 保留更新前的双皮肤版本，供回退和升级测试使用。在同一网站打开时，旧版与正式版共用存档。试用旧版请另开浏览器配置，以免改写进度。
- **手机全屏**　开始页和牌桌均可切换横屏与竖屏。

## 项目特色

### 十六州走图与军争对局

160 张军争牌、两件山河图宝物、16 州和 80 项州城技能。方块向北，红桃向西，梅花向南，黑桃向东。开始页点「舆图」可选起始州，局内点「十六州」可查城池奖励、州技与路线。

士兵初始体力可设为 1～99，起手牌数随之调整。手牌支持拖动排序、按类型或花色整理及自定义卡面导入导出。详见[规则与操作说明](peixiu/使用说明.md)。

<details>
<summary>查看舆图、士兵界面与地图技能</summary>

![十六州舆图与已绘城市](docs/images/zhou-map.png)

士兵框显示势力、手牌、装备、判定和体力。体力上限超过 6 时，改用单颗勾玉和「× 当前体力 / 上限」显示。

![士兵武将框与装备栏](docs/images/soldier-ol-ui.png)

80 项技能中，15 项获技即时发动，37 项在回合末选择发动，27 项持续触发。「祁县」可在出牌阶段主动使用。「琅琊」支持自由排布牌堆顶和底的牌。

</details>

### 五款皮肤

原皮《地载十六州》、传说《行舆开秘》、限定《一笔定川》《笔引苍龙》《步丈山河》均可在游戏内切换。正式版默认穿戴《地载十六州》，内测版默认穿戴《一笔定川》。已有选择会继续沿用。

[单独欣赏传说皮肤《行舆开秘》](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-xingyu-wide-live.html)　·　[查看传说皮肤截图](docs/images/legendary-xingyu-v7.png)

## 本地构建

在仓库根目录使用 Node.js 22 或更高版本执行以下命令。

```sh
node peixiu/src/build.cjs
```

| 文件或目录 | 用途 |
| --- | --- |
| [peixiu/peixiu-offline.html](peixiu/peixiu-offline.html) | 正式版单文件，沿用原有进度 |
| [peixiu/peixiu-dingchuan-beta.html](peixiu/peixiu-dingchuan-beta.html) | 内测版单文件，存档与正式版分开 |
| `peixiu/peixiu-lite.html` | 旧版快照，仅供回退和升级测试，不随构建更新 |
| `peixiu-realtime.html` | 构建时生成的三款限定皮肤鉴赏页，支持慢放、暂停和逐帧查看 |
| [peixiu/src](peixiu/src/) | 对局逻辑、画面渲染、卡面及皮肤资源 |
| [data](data/) · [军争牌表](peixiu/Junzheng-160.csv) | 地图、技能和牌堆数据 |
| [tests](tests/) · [verify.cjs](verify.cjs) | 浏览器验收和数据核验 |

[构建产物与渲染说明](README-beta.md)　·　[验收方法](tests/README.md)
