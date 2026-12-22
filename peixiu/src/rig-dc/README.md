# 一笔定川 · 浏览器骨骼渲染

运行只需要 `rig.js` 和 `art/*.webp`。共 11 张静态贴图，合计 860,564 字节。全部以原始尺寸解码为 RGBA 时需要 16,207,008 字节，额外的显存、画布、运行时和打包体积另计。

## 接口

`DCModel(assets)` 以文件全名从 `assets` 读取已经解码的 ImageBitmap 或 Image。贴图使用归一化纹理坐标，允许宿主在低内存设备上缩小解码尺寸。ImageBitmap 请使用默认的预乘透明度。

- `paint(ctx, frame, pass, quality)` 在已有镜头变换的 2D 上下文绘制，基准画幅为 1600 × 900。frame 为每秒 30 帧的浮点时间。登场 [0,135)，待机 [135,255)，技能挥笔 [255,345)，普攻唤龙 [345,495)。
- 对局与鉴赏共用 `skin-catalog.js` 的映射。原始素材名保持不变，技能使用 `dc-attack.mp3`，普攻使用 `dc-skill.mp3`，出框镜头跟随各自的素材。
- `pass` 可选 `scene`、`back` 或 `front`。出框效果先在裁剪区域绘制 back，再单独绘制 front。全屏大气层仅在 scene 模式绘制。
- `quality` 使用 0 至 1 的像素密度。WebGL 2 根据密度动态调整网格和画布。无 WebGL 或上下文丢失时改用同一骨骼网格的软件光栅化，最高 880 × 495，细节边缘有一定锯齿。
- `pose(frame)` 返回世界坐标中的骨骼锚点。`backend` 标明当前渲染路径。切换皮肤时调用 `dispose()` 并释放外部缓存的 ImageBitmap。

## 制作与验证

重新制作需保留工作区同级项目 `PeiXiu-Jade/dingchuan-long-v41`，并在 Node 中提供 sharp、@napi-rs/canvas 和 playwright。打包已有 rig.js 与 WebP 无需重新制作。

1. 在此目录运行 `node atlas.cjs`，从原工程的静态绑定位姿导出裁边贴图。
2. 执行 `node port.cjs`，将原工程的骨骼曲线和矢量特效与本地 mesh、anatomy、staging 模块合成 rig.js。编辑这些源文件后需要重新执行本步骤。水纹改为实时矢量笔触，龙体沿 337 个连续骨节铺设鳞片。
3. 进入 `tests/rig-dc` 运行 `node verify.cjs`，以半帧间隔检查 15,840 组关节坐标，并核验全部贴图均为单帧。
4. 运行 `node render.cjs`、`node render.cjs full` 和 `node render.cjs software`。使用无窗口 Edge 离线验证前景透明度、背景覆盖率、四动作画面及脚本耗时。耗时仅统计 paint 调用，不包括异步 GPU 合成和宿主游戏。
