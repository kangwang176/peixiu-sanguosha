# 裴秀行记 · 构建与回归测试

先在根目录运行 `node peixiu/src/build.cjs`。命令在独立浏览器配置中验收单文件，使用可用的 Playwright、sharp 和本机 Edge。Windows PowerShell 可以这样执行。

```powershell
$env:PEIXIU_BROWSER='msedge'
node run-tests.cjs
node run-tests.cjs --browser-only
node tests/accept.cjs --parallel
node tests/accept.cjs --release --parallel
node tests/export.cjs
node tests/export.cjs peixiu/peixiu-offline.html
node tests/breakout-test.cjs
node tests/breakout-test.cjs peixiu/peixiu-offline.html
node tests/factions.cjs
node tests/viewer.cjs
node peixiu/src/crest-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/ui-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/art-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/face-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/session-test.cjs 1000 reference
node peixiu/src/recovery-test.cjs peixiu/peixiu-dingchuan-beta.html
```

## 性能回归

- `node tests/preview-perf.cjs peixiu/peixiu-offline.html` 验证悬停、开启路线提示、选牌与取消选牌时保留手牌、地图、双方武将与战报面板的子节点。可在当前文件名前再传入旧版路径，交替运行并比较预览结果。
- 每版默认运行五次，原始数据在 `reports/preview-perf.json`。计时包含事件处理与同步布局，不包括屏幕合成。机器负载会影响计时，测试只要求预览一致、游戏状态不变和面板不被整体替换。

更多组合可用 `node tests/preview-matrix.cjs peixiu/peixiu-offline.html` 复核。

## 结算和存档

浏览器套件会用临时文件验收正式版。直接复测已打包的版本，可将以下命令中的文件名改成内测文件名。最后一条升级测试始终按列出的三个文件运行。

~~~powershell
node tests/cycle.cjs peixiu/peixiu-offline.html reports/cycle
node tests/tray-layout.cjs peixiu/peixiu-dingchuan-beta.html
node tests/cycle-seed.cjs index.html
node tests/judgment.cjs peixiu/peixiu-offline.html
node tests/pace.cjs peixiu/peixiu-offline.html
node peixiu/src/equipment-test.cjs peixiu/peixiu-offline.html
node tests/upgrade.cjs peixiu/peixiu-lite.html peixiu/peixiu-offline.html peixiu/peixiu-dingchuan-beta.html
~~~

- cycle.cjs 检查 3、5、7 张无懈连锁、杀闪、决斗四次响应、等待、弹窗选牌、续局和切换出牌周期。
- tray-layout.cjs 在 17 种视窗与方向下检查 16 州，切换路线提示并排列 1、2、3、5、7 张牌，检查地图可走格、操作区、士兵、牌堆与结算区是否重叠。cycle.cjs 另测折叠后重开和奖励提示，pace.cjs 用可控时钟检查已结算牌的停留时间。
- cycle-seed.cjs 从首页豫州演练入口开始，依次检查顺手、两次无懈、刷新续局、撤回重取仁王盾及下一组杀闪。也可以传入离线游戏 HTML 直接测试。
- judgment.cjs 检查判定次序、翻牌、暂停、无懈、跳过阶段和防止重复结算。pace.cjs 检查常规与疾速、旧版手动档迁移、后台暂停、士兵回合锁定和响应等待。
- discards.cjs 按实体编号核对弃牌区，覆盖双方批量弃牌、技能弃牌、连续判定、闪电转移、八卦阵、读档与洗牌。
- peixiu/src/monthly-test.cjs 检查月卡及经典样式、角标、明暗牌、导入图片、离线导出和刷新恢复。
- equipment-test.cjs 检查 12 种窗口的槽位、空格和缩写。upgrade.cjs 在同一网址更换两个版本，核对旧存档、备份、本地素材和正式与内测渠道隔离。
- `accept.cjs` 在桌面、模拟手机横屏和竖屏上分别检查三款皮肤的名称、顺序与穿戴，实测《步丈山河》的四段动作。验证出杀触发普攻，仅确认采风触发技能动画，取消采风、尽览走图和桌面端回合末茂著选技均不触发。通过打开鉴赏阁、换装、刷新续局，验证画布内容持续更新，检查正式版存储隔离。
- `export.cjs` 比较《步丈山河》资源包在导出前后的 SHA-256，离线重开实际导出文件。验收导出不携带牌局进度。
- `breakout-test.cjs` 在三种屏幕上抽查《步丈山河》的待机、普攻和技能，共 9 个画面，检查出框像素、手牌数遮挡、透明区域、指针穿透和清理。截图在 `tests/breakout`。
- `factions.cjs` 将武将框素材与正式版逐一比对。在三种屏幕上检查三款皮肤的势力标记、士兵群徽和高体力状态。《地载十六州》和《步丈山河》显示魏，《行舆开秘》显示晋。
- `viewer.cjs` 检查成品没有视频和远程依赖，验证独立鉴赏页中《步丈山河》的四段动作、单帧步进、进度条、倍速、快速切换动作和四档尺寸。
- `rig-memory.cjs` 在 Windows 的独立 Edge 中执行，取 1440 × 900 下封面、牌局、换回限定皮、技能、鉴赏与返回六个采样点。在垃圾回收后统计本次浏览器渲染进程的私有提交量、工作集及 JS 堆，不计 GPU 进程，也不代表整机峰值。通过 `--baseline` 测本地 `backup/pre-realtime/peixiu-dingchuan-beta.html`，旧版备份不随 Git 分发。
- `upgrade.cjs` 复核两个入口的旧限定皮穿戴记录、传说旧标识和现有皮肤偏好。打开新版后，逐项检查原有存储内容与续局状态。可把第一个参数换成[五皮肤历史开发版](https://github.com/kangwang176/peixiu-sanguosha/raw/0cedfba4a812c8341a8622d9b858e1f29bef799d/peixiu/peixiu-offline.html?download=1)的下载路径。
- `crest-test.cjs` 检查原皮冠冕留白、手机魏字和群徽比例、士兵姓名与手牌数的位置，以及手牌点数。

常规测试输出写入 tests 下的 results、parallel、breakout 等目录。运行时无须这些文件。

两款历史限定皮肤的专项测试见[五皮肤分支的验收说明](https://github.com/kangwang176/peixiu-sanguosha/blob/history/five-skins/tests/README.md)。
