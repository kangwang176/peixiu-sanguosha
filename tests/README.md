# 双限定内测版验收

先在根目录运行 `node peixiu/src/build.cjs`。命令在独立浏览器配置中验收单文件，使用可用的 Playwright、sharp 和本机 Edge。Windows PowerShell 可以这样执行。

```powershell
$env:PEIXIU_BROWSER='msedge'
node tests/accept.cjs --parallel
node tests/export.cjs
node tests/breakout-test.cjs
node tests/factions.cjs
node tests/viewer.cjs
node tests/rig-cc/test-tracks.cjs
node tests/rig-cc/test-both-arms.cjs
node tests/rig-cc/test-lining.cjs
node tests/rig-water/test.cjs actor
node tests/rig-water/test-current.cjs
node tests/rig-water/test-depth.cjs
node peixiu/src/crest-test.cjs peixiu-dingchuan-beta.html
node tests/rig-cc/test-browser.cjs
node peixiu/src/ui-test.cjs peixiu-dingchuan-beta.html
node peixiu/src/art-test.cjs peixiu-dingchuan-beta.html
node peixiu/src/face-test.cjs peixiu-dingchuan-beta.html
node peixiu/src/session-test.cjs 1000 reference
node peixiu/src/recovery-test.cjs peixiu-dingchuan-beta.html
```

- `accept.cjs` 覆盖两款限定和桌面、模拟手机横竖屏共六种组合。验证出杀触发普攻，仅确认采风触发技能动画，取消采风、尽览走图和桌面端回合末茂著选技均不触发。通过打开鉴赏阁、换装、刷新续局，验证画布内容持续更新，检查正式版存储隔离。
- `export.cjs` 比较两个内嵌资源包的 SHA-256，离线重开实际导出文件。验收导出不携带牌局进度。
- `breakout-test.cjs` 对两款限定的待机、普攻和技能抽取 18 个画面，检查出框像素、手牌数遮挡、透明区域、指针穿透和清理。截图在 `tests/breakout`。
- `factions.cjs` 将武将框素材与正式版逐一比对。四款皮肤、三种屏幕各自验证对应的魏或晋、士兵群徽及高体力状态。
- `viewer.cjs` 检查两份成品没有视频和远程依赖，验证独立鉴赏页的八段动作、单帧步进、进度条、倍速、快速换肤和四档尺寸。
- `rig-memory.cjs` 在 Windows 的独立 Edge 中执行，取 1440 × 900 下封面、两套牌局、技能、鉴赏与返回六个采样点。在垃圾回收后统计本次浏览器渲染进程的私有提交量、工作集及 JS 堆，不计 GPU 进程，也不代表整机峰值。通过 `--baseline` 测本地 `backup/pre-realtime/peixiu-dingchuan-beta.html`，旧版备份不随 Git 分发。
- `rig-cc/test-tracks.cjs` 检查 268 个原始姿态关键点，并核对新动作中笔尖运动的范围与连续性。若同级目录下有四皮合集原工程，还会核对原始笔尖位置。
- `rig-cc/test-both-arms.cjs` 和 `rig-cc/test-lining.cjs` 需要 `@napi-rs/canvas`。前者按半帧检查 719 个姿势的关节、手臂连续性和握笔位置。后者以四倍比例检查 360 帧肩袖区域的封闭透明缺口，排除发丝与领口间的自然留白。另在鉴赏阁慢放普攻，观察抬笔和落笔时肩甲与袖褶的遮挡关系。
- `rig-water/test.cjs actor` 需 @napi-rs/canvas，可检查全时间线覆盖、接缝、武将框缩图后的浪花完整性与绘制耗时。`rig-dc/render.cjs` 可选参数 full 或 software。对照原工程关节曲线的 `rig-dc/verify.cjs` 和重新导出贴图的脚本需要其各自的外部美术工程。

- `rig-water/test-current.cjs` 单独渲染水龙，检查待机 90 对相邻帧的笔尖水纹变化、下颚覆盖与循环接缝。这个测试只依赖仓库中的图集和 `@napi-rs/canvas`。
- `rig-water/test-depth.cjs` 在横版和武将框两种贴图尺寸下分别采样 451 个时间点，检查水龙拆层后的透明度、执笔手的前后关系和下颚越过持卷手的顺序。
- `crest-test.cjs` 检查原皮冠冕留白、手机魏字和群徽比例、士兵姓名与手牌数的位置，以及手牌点数。

常规测试输出写入 tests 下的 results、parallel、breakout 或各模型自己的目录。运行时无须这些文件。

仅重制水龙时，将环境变量 `DRAGON_SOURCE` 设为外部美术工程 `four-actions/dragon` 的绝对路径。安装 `sharp` 和 `@napi-rs/canvas` 后，运行 `node tests/rig-water/sheets.cjs` 可重新分离水纹、打包局部图集并更新渲染索引。静态背景和浪花素材由 `bake.cjs` 单独处理。常规构建和测试均不需要原片。
