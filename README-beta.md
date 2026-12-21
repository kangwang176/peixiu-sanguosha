# 裴秀行记 · 双限定内测版

> **Git 分支说明**：本分支（`beta/dual-limited`）**仅跟踪内测源码与轻量静态图**；成品单文件 `peixiu-dingchuan-beta.html`（~92.7 MiB）以及 6 路视频素材（`dingchuan.mp4`、`dingchuan-portrait.webm`、`dingchuan-cover.mp4`、`canglong.mp4`、`canglong-portrait.webm`、`canglong-cover.mp4`，共 ~59.8 MiB）已通过 `.gitignore` 排除，不进入 Git 历史。本地打包前，请先将上述 6 路视频放到 `peixiu/src/` 目录，再在仓库根目录执行 `node peixiu/src/build.cjs`（或 `powershell -NoProfile -ExecutionPolicy Bypass -File .\peixiu\build.ps1`）。

构建完成后直接打开 `peixiu-dingchuan-beta.html`，无需联网或旁置文件。使用原路径刷新可保留内测存档。内测与正式版的进度、立绘、卡面及偏好分开保存。

雅阁、鉴赏阁和本地立绘都按原皮《地载十六州》、传说《行舆开秘》、限定《一笔定川》、限定《笔引苍龙》排列。有记录时沿用上次选择，新用户默认穿戴《一笔定川》。两款限定的动作触发方式相同。开新局登场，续局直接待机，使用杀触发普攻，茂著、尽览、采风触发技能。点击武将框的衣服按钮或在雅阁进入典藏鉴赏阁，可切换经典、传说、限定并逐段预览。动效开关关闭时局内显示静态图，鉴赏阁支持单独试看。封面与待机静音，出招音效随游戏音效开关。

## 这一版的武将框

保留正式版的六张边框与势力素材。《地载十六州》显示魏旗，其他三款显示晋旗，士兵显示群徽。每款限定都内置 1600×900 的横版 H.264 影片、1248×640 的武将框 VP8 合成素材和静音封面循环。浏览器无法解码 VP8 时，局内回退到横版取景，保留动作，关闭出框。

| 皮肤 | 登场 | 待机 | 普攻 | 技能 |
| --- | --- | --- | --- | --- |
| 一笔定川 | 0–134 | 135–254 | 255–344 | 345–494 |
| 笔引苍龙 | 0–89 | 90–179 | 180–251 | 252–359 |

每秒 30 帧，表中帧号从零开始，含首尾。《一笔定川》保留上一版近景和主页构图。《笔引苍龙》以修复笔尖水弧的影片为基础，待机改用全身取景，胸腹衣襟由腰带定位。水龙沿两个正向片段重叠衔接。竖屏封面同时露出笔锋与龙首。

普攻与技能让人物、笔势和龙越过边框。武将框中心画幅为 414×450，外围色彩图与半分辨率灰度遮罩存于同一视频帧，浏览器按帧合成外侧轮廓。回到待机或换肤时释放出框画布。

[待机](tests/breakout/desk-canglong-idle.png) · [技能出框](tests/breakout/desk-canglong-skill.png) · [定川出框](tests/breakout/desk-dingchuan-skill.png)

[笔引苍龙](tests/parallel/desktop-canglong-gallery.jpg) · [主页](tests/parallel/desktop-canglong-cover.jpg) · [四种皮肤和士兵](tests/results/all-factions.png) · [手机横屏](tests/results/landscape-factions.jpg) · [手机竖屏](tests/results/portrait-factions.jpg)

## 构建与核验

- 在本目录运行 `node peixiu/src/build.cjs` 生成根目录下的内测单文件。peixiu/peixiu-offline.html 是未改动的正式版对照副本。
- 若需重渲《一笔定川》武将框，原分层工程在相邻的 PeiXiu-Jade/dingchuan-long-v41。设置 FFMPEG，安装 sharp 和 @napi-rs/canvas 后用 `node tests/portrait-take.cjs all 4`，随后用 `node tests/edge-frames.cjs dingchuan build`。主页循环用 `node tests/cover-take.cjs --full`。只重新打包时无需此步骤。
- 若需更新《笔引苍龙》，先准备好相邻项目 PeiXiu-Jade/four-actions/dist/dragon.mp4。设置 FFMPEG 和 NODE_PATH，依次运行 `node tests/canglong-media.cjs`、`node tests/canglong-portrait.cjs`、`node tests/edge-frames.cjs canglong build`，再构建 HTML。
- 运行 `node tests/breakout-test.cjs` 验证出框遮罩、手牌数和收回。运行 `node tests/accept.cjs --parallel` 检查两款限定各自的三个离线窗口。运行 `node tests/factions.cjs` 核对六张素材及四套皮肤在三种尺寸下的实际显示。运行 `node tests/export.cjs` 验证导出的 HTML 和六路影片。相关依赖、测试上下文见 [测试说明](tests/README.md)。
- 最终验收见 [三窗口报告](tests/parallel/report.json)、[阵营报告](tests/results/factions.json) 和 [导出报告](tests/results/export-check.json)。仅模拟手机视口与触摸，未测试实体手机。
