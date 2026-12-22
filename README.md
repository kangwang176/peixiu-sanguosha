# 裴秀行记 · 双限定内测版

**[直接进入双限定内测版](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html)**

[离线下载][download] · [梁州教学局][liang] · [构建与验收](README-beta.md)

《裴秀行记》是一款可离线游玩的 1v1 走图练习器。你扮演裴秀，与电脑士兵对局。用牌时可以按花色决定行进方向，沿途解锁城池，在回合结束时用「茂著」选取技能。

## 最新实机演示

**2026-12-22** · [`07d0962`][build] · 单文件 14.78 MiB

| 一笔定川 · 普攻唤龙 | 笔引苍龙 · 普攻龙吼 |
| :---: | :---: |
| ![一笔定川，裴秀挥笔，青龙腾起](docs/images/dual-limited/dingchuan-attack.webp) | ![笔引苍龙，水龙随裴秀出杀向前扑出](docs/images/dual-limited/canglong-attack.webp) |

两段动图展示两款限定皮的横屏演出。想看完整动作，点开始页标题上方的皮肤名进入「鉴赏阁」，选择登场、待机、普攻或技能。局内点武将旁的衣服按钮即可换装。

| 实战操作 | 一笔定川 | 笔引苍龙 |
| --- | --- | --- |
| 使用【杀】 | 唤龙 | 龙吼 |
| 确认并结算【采风】 | 挥笔 | 水滴 |

**只有【采风】结算才播放限定皮技能动画。** 取消采风、尽览走图、茂著选技和绵竹取牌均不触发。普攻和技能演出会延伸至武将框外，收招后恢复待机。

《笔引苍龙》8.2 保留了 8.1 的头身比例，补回了水龙下颚和獠牙，修复了登场时的龙首重影。举笔时水弧从笔后穿过，普攻时龙首从发丝和持卷手前掠过。手机横竖屏上，魏、晋两字按原比例显示，短屏上的手牌数也为「士兵」留出了位置。

### 实战截图

![桌面端实战，裴秀使用黑桃九杀，士兵以红桃 K 闪响应，右下角笔引苍龙发动普攻](docs/images/dual-limited/desktop-canglong-attack.jpg)

[查看模拟手机横屏下的采风换牌](docs/images/dual-limited/landscape-skill.jpg)　·　[查看模拟手机竖屏下的并州走图](docs/images/dual-limited/portrait-canglong-table.jpg)

### 试一局绵竹

**回合结束时通过「茂著」选中「绵竹」，立即观看牌堆顶三张牌。** 基本牌、锦囊牌、装备牌各可取一张，余牌按原顺序放回牌堆顶。确认取牌或全部放回后，轮到士兵行动。

![绵竹选牌窗口，牌堆顶是仁王盾、闪电和酒，三种类别各一张](docs/images/dual-limited/mianzhu.jpg)

1. 打开[梁州教学局][liang]，点「开始游戏」，保留预设并点「开始对局」。确认新局会替换当前进度。
2. 使用红桃【无中生有】，确认「尽览」向西走一步，抵达绵竹。
3. 点「结束」，完成弃牌后选择「绵竹」。在选牌窗口刷新，返回开始页点「继续游戏」，可以接着选牌。

### 本版验证结果

| 检查范围 | 结果 |
| --- | --- |
| 规则结算 | 37 组场景、416 次核验通过，覆盖绵竹取牌、放回顺序和到期不重复发动 |
| 存档与续局 | 1,000 局参考图模拟通过。Edge 断网实测通过梁州选牌刷新续局及旧存档恢复 |
| 双限定动效 | 两款皮肤在桌面、模拟手机横屏和竖屏共 6 组测试通过，另通过 18 项出框效果检查 |
| 肩袖衔接 | 在 719 个姿势中检查双臂连续性，逐帧检查 360 帧肩袖区域，未检出封闭透明缺口 |

[查看测试命令和覆盖范围](tests/README.md)　·　[查看本次代码改动][build]

## 开始游玩

- **在线试玩**　[打开内测版][play]，或收藏直达地址 <https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html>。
- **离线游玩**　将[游戏单文件][download]另存为 `peixiu-dingchuan-beta.html`，用浏览器打开。游戏已内嵌牌图、皮肤和音效，无需安装客户端。
- **继续游戏**　有未完对局时，开始页显示「继续游戏」。正式版与内测版分别存档。旧试玩站和本地文件中的进度不会自动迁移到 GitHub Pages。更新离线文件时保留原路径，使用同一浏览器及用户配置。
- **手机全屏**　开始页和牌桌均可切换横屏全屏与竖屏全屏。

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

### 四款皮肤

原皮《地载十六州》、传说《行舆开秘》、限定《一笔定川》和《笔引苍龙》均可在游戏内切换。首次进入默认穿戴《一笔定川》。

[单独欣赏传说皮肤《行舆开秘》](https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-xingyu-wide-live.html)　·　[查看传说皮肤截图](docs/images/legendary-xingyu-v7.png)

## 本地构建

切换到 `beta/dual-limited` 分支，在仓库根目录使用 Node.js 22 或更高版本执行以下命令。

```sh
node peixiu/src/build.cjs
```

| 文件或目录 | 用途 |
| --- | --- |
| `peixiu-dingchuan-beta.html` | 双限定内测游戏，直接打开即可游玩 |
| `peixiu-realtime.html` | 构建时生成的双限定独立鉴赏页，支持慢放、暂停和逐帧查看 |
| [peixiu/src](peixiu/src/) | 对局逻辑、画面渲染、卡面及皮肤资源 |
| [data](data/) · [军争牌表](peixiu/Junzheng-160.csv) | 地图、技能和牌堆数据 |
| [tests](tests/) · [verify.cjs](verify.cjs) | 浏览器验收和数据核验 |

[构建产物与渲染说明](README-beta.md)　·　[验收方法](tests/README.md)

[play]: https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html
[liang]: https://kangwang176.github.io/peixiu-sanguosha/peixiu/peixiu-dingchuan-beta.html#map=%E6%A2%81%E5%B7%9E&seed=2524&demo=1&layout=reference
[download]: https://raw.githubusercontent.com/kangwang176/peixiu-sanguosha/refs/heads/beta/dual-limited/peixiu-dingchuan-beta.html
[build]: https://github.com/kangwang176/peixiu-sanguosha/commit/07d09624c71adeb1634be629f2c1fda373c4fa04
