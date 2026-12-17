# 裴秀行记 · FreeKill 牌包来源

本项目从 [Qsgs-Fans/FreeKill v0.5.25](https://github.com/Qsgs-Fans/FreeKill/releases/tag/v0.5.25) 的卡牌扩展开发单文件练习器。构建脚本读取上游 Lua 声明。浏览器使用本项目的 JavaScript 规则、存档和界面，无需安装 Qt、Lua、客户端或服务器。

## 随附源码

| 本地路径 | 出处和用途 |
| --- | --- |
| [FreeKill/packages/standard_cards/pkg/init.lua](FreeKill/packages/standard_cards/pkg/init.lua) | [主仓库 671b0ad](https://github.com/Qsgs-Fans/FreeKill/blob/671b0ad698c36b703808d8b29f3483ce54b36631/packages/standard_cards/pkg/init.lua) 的 32 种牌定义与 108 张实体 |
| [FreeKill/packages/maneuvering/pkg/init.lua](FreeKill/packages/maneuvering/pkg/init.lua) | [同一版本的军争篇](https://github.com/Qsgs-Fans/FreeKill/blob/671b0ad698c36b703808d8b29f3483ce54b36631/packages/maneuvering/pkg/init.lua)，增加 11 种牌定义，注册 52 张实体 |
| [FreeKill/packages/standard_cards/pkg/skills/spear.lua](FreeKill/packages/standard_cards/pkg/skills/spear.lua) | [主仓库丈八蛇矛技能](https://github.com/Qsgs-Fans/FreeKill/blob/671b0ad698c36b703808d8b29f3483ce54b36631/packages/standard_cards/pkg/skills/spear.lua)，指定装备、转化牌和两张子牌 |
| [freekill-core/](freekill-core/) | 交接数据对应的 [核心仓库 c194416](https://github.com/Qsgs-Fans/freekill-core/tree/c19441690711b73ffb427b3e7974ec7e92e33bea)，同路径三份源码用于第二次解析核对。上游对两个仓库的关系有[说明](https://github.com/Qsgs-Fans/freekill-core#readme) |

以上 Lua 文件按原文保留，版权归 Qsgs-Fans/FreeKill 和 freekill-core 各贡献者。随附 [FreeKill 许可](FreeKill/LICENSE) 和 [freekill-core 许可](freekill-core/LICENSE)。两个上游牌包文件的 SPDX 标记为 GPL-3.0-or-later。这里仅收录实际使用的源码子集。没有随包分发官方游戏的客户端、美术、语音、字体或研究目录的截图。

## 适配方法

1. [compile-pack.cjs](../compile-pack.cjs) 分别解析两个版本里的 `fk.CreateCard`、`extension:addCardSpec` 和 `spear_skill&`，比较定义及注册顺序。构建器只读固定格式的声明，不执行外部脚本。升级版本后若上游改用动态注册，须重新核对解析规则。
2. 用原始 `freekill-160.json` 校验每一行的英文键、包、花色、点数，按该表作中文映射。按 OL 分包校验，单列 EX 4 张。原始 CSV 确定稳定实体顺序，同牌面逐张匹配。原始数据只读，构建后会生成单独的游戏 CSV。
3. [pack-runtime.js](../pack-runtime.js) 与编译结果生成 [junzheng.js](../junzheng.js)。真实对局从这些实体发牌，使用上游牌型、武器范围、响应限定、杀的共用牌名和伤害属性。丈八以 `subcards` 保存两张子牌的 ID。两张同色保留颜色，混色无色，均无花色和点数。实体仍通过处理区结算。
4. 本地规则层把用牌、响应、反制、受伤、救援和后续目标保存为可序列化的阶段。流程设计可对照上游的[牌对象](https://github.com/Qsgs-Fans/freekill-core/blob/c19441690711b73ffb427b3e7974ec7e92e33bea/ltk/core/card.lua)和[用牌事件](https://github.com/Qsgs-Fans/freekill-core/blob/c19441690711b73ffb427b3e7974ec7e92e33bea/ltk/server/events/usecard.lua)。本项目只实现双人练习所需流程，没有通用扩展加载器。

更新时请同时保留两份上游版本号及许可。仅修改 `junzheng.js` 会在下次构建时被覆盖。
