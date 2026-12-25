# 裴秀行记 · 构建与回归测试

先在根目录运行 `node peixiu/src/build.cjs`。命令在独立浏览器配置中验收单文件，使用可用的 Playwright、sharp 和本机 Edge。Windows PowerShell 可以这样执行。

```powershell
$env:PEIXIU_BROWSER='msedge'
node run-tests.cjs
node run-tests.cjs --browser-only
node tests/accept.cjs --parallel
node tests/accept.cjs --release --parallel
node tests/export.cjs
node tests/breakout-test.cjs
node tests/breakout-test.cjs peixiu/peixiu-offline.html
node tests/factions.cjs
node tests/viewer.cjs
node tests/rig-cc/test-tracks.cjs
node tests/rig-cc/test-both-arms.cjs
node tests/rig-cc/test-lining.cjs
node tests/rig-water/test.cjs actor
node tests/rig-water/test-current.cjs
node tests/rig-water/test-crown.cjs
node tests/rig-water/test-depth.cjs
node peixiu/src/crest-test.cjs peixiu/peixiu-dingchuan-beta.html
node tests/rig-cc/test-browser.cjs
node peixiu/src/ui-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/art-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/face-test.cjs peixiu/peixiu-dingchuan-beta.html
node peixiu/src/session-test.cjs 1000 reference
node peixiu/src/recovery-test.cjs peixiu/peixiu-dingchuan-beta.html
```

## 性能回归

- `node tests/cloth-buffer.cjs` 对比三种尺寸下合成图的像素哈希，并检查衣料滤波分配的临时浮点数组。统计值是累计分配量，不代表浏览器占用。
- `node tests/preview-perf.cjs peixiu/peixiu-offline.html` 验证悬停、开启路线提示、选牌与取消选牌时保留手牌、地图、双方武将与战报面板的子节点。可在当前文件名前再传入旧版路径，交替运行并比较预览结果。
- 每版默认运行五次，原始数据在 `reports/preview-perf.json`。计时包含事件处理与同步布局，不包括屏幕合成。机器负载会影响计时，测试只要求预览一致、游戏状态不变和面板不被整体替换。

额外复核可以在仓库根目录运行以下命令。第二条需要另一份本地源码目录和 `@napi-rs/canvas`。将路径替换为优化前的内测版本。测试使用同一软件渲染器，逐帧对比《笔引苍龙》四段动作的人物层，画面尺寸为 1600 × 900。

~~~powershell
node tests/preview-matrix.cjs peixiu/peixiu-offline.html
node tests/cloth-frames.cjs ../beta-dual-limited
~~~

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
- `accept.cjs` 在桌面、模拟手机横屏和竖屏上分别测试三款限定皮肤，共九种组合。验证出杀触发普攻，仅确认采风触发技能动画，取消采风、尽览走图和桌面端回合末茂著选技均不触发。通过打开鉴赏阁、换装、刷新续局，验证画布内容持续更新，检查正式版存储隔离。
- `export.cjs` 逐一比较三款限定皮肤资源包在导出前后的 SHA-256，离线重开实际导出文件。验收导出不携带牌局进度。
- `breakout-test.cjs` 在三种屏幕上分别抽查三款限定皮肤的待机、普攻和技能，共 27 个画面，检查出框像素、手牌数遮挡、透明区域、指针穿透和清理。截图在 `tests/breakout`。
- `factions.cjs` 将武将框素材与正式版逐一比对。在三种屏幕上检查五款皮肤的势力标记、士兵群徽和高体力状态。《地载十六州》和《步丈山河》显示魏，其余三款显示晋。
- `viewer.cjs` 检查成品没有视频和远程依赖，验证独立鉴赏页中三款限定皮肤的十二段动作、单帧步进、进度条、倍速、快速换肤和四档尺寸。
- `rig-memory.cjs` 在 Windows 的独立 Edge 中执行，取 1440 × 900 下封面、两套牌局、技能、鉴赏与返回六个采样点。在垃圾回收后统计本次浏览器渲染进程的私有提交量、工作集及 JS 堆，不计 GPU 进程，也不代表整机峰值。通过 `--baseline` 测本地 `backup/pre-realtime/peixiu-dingchuan-beta.html`，旧版备份不随 Git 分发。
- `rig-cc/test-tracks.cjs` 检查 268 个原始姿态关键点，并核对新动作中笔尖运动的范围与连续性。若同级目录下有四皮合集原工程，还会核对原始笔尖位置。
- `rig-cc/test-both-arms.cjs` 和 `rig-cc/test-lining.cjs` 需要 `@napi-rs/canvas`。前者按半帧检查 719 个姿势的关节、手臂连续性和握笔位置。后者以四倍比例检查 360 帧肩袖区域的封闭透明缺口，排除发丝与领口间的自然留白。另在鉴赏阁慢放普攻，观察抬笔和落笔时肩甲与袖褶的遮挡关系。
- `rig-water/test.cjs actor` 需 @napi-rs/canvas，可检查全时间线覆盖、接缝、武将框缩图后的浪花完整性与绘制耗时。`rig-dc/render.cjs` 可选参数 full 或 software。对照原工程关节曲线的 `rig-dc/verify.cjs` 和重新导出贴图的脚本需要其各自的外部美术工程。

- `rig-water/test-current.cjs` 单独渲染水龙，检查待机 90 对相邻帧的笔尖水纹变化、下颚覆盖与循环接缝。这个测试只依赖仓库中的图集和 `@napi-rs/canvas`。
- `rig-water/test-depth.cjs` 在横版和武将框两种贴图尺寸下分别采样 451 个时间点，检查水龙拆层后的透明度、执笔手的前后关系和下颚越过持卷手的顺序。
- `crest-test.cjs` 检查原皮冠冕留白、手机魏字和群徽比例、士兵姓名与手牌数的位置，以及手牌点数。

常规测试输出写入 tests 下的 results、parallel、breakout 或各模型自己的目录。运行时无须这些文件。

仅重制水龙时，将环境变量 `DRAGON_SOURCE` 设为外部美术工程 `four-actions/dragon` 的绝对路径。安装 `sharp` 和 `@napi-rs/canvas` 后，运行 `node tests/rig-water/sheets.cjs` 可重新分离水纹、打包局部图集并更新渲染索引。静态背景和浪花素材由 `bake.cjs` 单独处理。常规构建和测试均不需要原片。
