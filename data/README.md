# 裴秀与军争牌表 · 采集数据目录

整理日期为 2026 年 12 月 13 日。下列路径相对于本文件。所有 JSON 使用 UTF-8，CSV 可用 Excel 打开。完整交接包解压后，在上一级运行 `node verify.cjs` 可离线复核。

## 数据文件

| 文件 | 内容 | 用法 |
| --- | --- | --- |
| [cards/ol-160.json](cards/ol-160.json) | OL BWIKI 两张牌表的 160 条标准化记录 | 主校验基准，保留 4 张 EX 的独立标识 |
| [cards/freekill-160.json](cards/freekill-160.json) | FreeKill 核心仓库两组注册记录，108 + 52 | 英文内部牌名和中文牌名对照，独立核验 |
| [cards/Junzheng-160.csv](cards/Junzheng-160.csv) | 逐牌序号、牌包、花色、点数、牌名、类型 | 当前工程可读导出，与两套资料核对 |
| [peixiu/裴秀资料.json](peixiu/裴秀资料.json) | 人物、三项技能、花色方位、攻略观察、版本和来源 | 先读人物与技能概括，再核对来源 |
| [peixiu/十六州路线.csv](peixiu/十六州路线.csv) | 16 条州路线，含方向、步数和补充方案 | 玩家体验资料，不能据此推定完整地图 |
| [peixiu/地图技能预览.csv](peixiu/地图技能预览.csv) | 80 条州与城市技能预览 | 早期资料，权重不是概率，需与正式规则分开 |
| [peixiu/图片来源.csv](peixiu/图片来源.csv) | 14 项资料图的原目录相对路径、页面、尺寸、来源和 SHA-256 | 索引指向原研究目录，图片没有嵌入游戏 |

## 牌表约定

两个 JSON 均为数组。每行对应一张实体，`row` 是各自的行号，不能跨表关联。以 `pack`、`suit`、`rank`、`name` 分组计数并比对。FreeKill 特有的 `key` 记录英文牌名。OL 的「标准」与「EX」合并后对应 `standard_cards`，「军争」对应 `maneuvering`。

- 点数 1、11、12、13 依次对应 A、J、Q、K。工程中方向 U、L、D、R 依次对应 ♦、♥、♣、♠。游戏实体编号从 0 开始，CSV 序号从 1 开始。
- 160 张实体共有 143 种不同的花色、点数与牌名组合。基本牌 85 张，普通锦囊 43 张，延时锦囊 7 张，装备 25 张。♠2、♣2、♥Q、♦Q 各 4 张，其余每组花色点数各 3 张。
- ♦5 只保留闪、贯石斧、火杀。排除木牛流马，亦未加入额外 SP 牌。原始顺序仅用于复核，开局重新洗牌。

## 数据来源与复查

1. [OL 标准包卡牌](https://wiki.biligame.com/sgsol/标准包卡牌) 和 [OL 军争篇卡牌](https://wiki.biligame.com/sgsol/军争篇卡牌) 按花色与点数提取。标准包前两列为基础 104 张，附加列给出 4 张 EX。军争每个花色 13 张。[木牛流马的单独条目](https://wiki.biligame.com/sgsol/木牛流马) 只供核查版本。
2. [FreeKill](https://github.com/Qsgs-Fans/FreeKill) 的脚本由 [freekill-core](https://github.com/Qsgs-Fans/freekill-core) 维护。从 [standard_cards/pkg/init.lua](https://github.com/Qsgs-Fans/freekill-core/blob/master/standard_cards/pkg/init.lua) 和 [maneuvering/pkg/init.lua](https://github.com/Qsgs-Fans/freekill-core/blob/master/maneuvering/pkg/init.lua) 的 addCardSpec 条目读取牌名、花色和点数，按中文名对照。核对时仓库主页显示的 master 提交为 [c194416](https://github.com/Qsgs-Fans/freekill-core/commit/c19441690711b73ffb427b3e7974ec7e92e33bea)。本目录仅保存结构化事实数据。
3. 人物资料参考[上线公告](https://www.sanguosha.com/news/20260707_6715_4813)、[裴秀条目](https://wiki.biligame.com/sgsol/裴秀)、[图鉴 606](https://wiki.xiaochao.org/generals/606/)。攻略和预览的来源链接随各条记录保留。

## 原研究资料在本机的位置

- 原目录为 `D:\Codex\2026-12-13\new-chat-8\work\reference`，双击其中的 `index.html` 浏览。图片来源表的相对路径基于这个目录。交接时已核验 14 个文件的 SHA-256。
- `武将图像` 有 4 项，`技能与对局` 有 5 项，`图标与附图` 有 5 项。交接 ZIP 附图源清单，未重复收录研究用的游戏图片。离线程序使用的原创图像均在 `../peixiu/src/`。
- 原项目为 `D:\Codex\2026-12-13\new-chat-8\peixiu`。交接包使用独立源码副本，移动到其他电脑时仍可复核牌表和重建游戏。

