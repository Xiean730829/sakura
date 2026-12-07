# 02 — 渲染管线：电影感不是一个滤镜

## 从相机开始

场景使用 PerspectiveCamera。透视投影会让近处物体显得更大，远处物体显得更小。相机视角（FOV）控制画面的空间张力：

- FOV 较小：视野压缩，主体更突出，接近长焦镜头。
- FOV 较大：空间感更强，但边缘透视变形更明显。

当前相机使用 36° FOV，并通过 OrbitControls 支持环绕、缩放和阻尼。

## 光照结构

当前场景包含四种职责不同的光源：

| 光源 | 作用 |
|---|---|
| HemisphereLight | 提供天空与地面方向的基础环境照明 |
| DirectionalLight | 模拟月光 / 夕照，并负责主要投影 |
| PointLight | 灯笼的暖色局部光 |
| Emissive Material | 让灯笼纸面与花簇在暗处仍保留微弱亮度 |

注意：Emissive 不等于真实照亮周围物体。需要照亮周围环境时，仍然需要灯光。

## 材质与颜色

树皮使用 MeshStandardMaterial：
- Base Color：树皮底色。
- Map：Canvas 程序生成的条纹纹理。
- Bump Map：同一纹理以线性数据方式用于微表面起伏。
- Roughness：较高粗糙度，避免树皮像塑料。

花瓣使用顶点颜色。花瓣从花心附近的深粉色渐变到边缘的浅粉色，法线由几何体计算。

## 色调映射

WebGLRenderer 使用 ACESFilmicToneMapping。它将高动态范围的亮度压缩到显示器可显示范围，使灯笼、月亮和花瓣高光不至于简单地截断为纯白。

Exposure 决定整体曝光。不要把所有灯光都调亮来“追求电影感”；更好的方法是建立亮部、主体和背景之间的层级。

## 后期处理顺序

\`\`\`text
Scene
  ↓
RenderPass
  ↓
UnrealBloomPass
  ↓
OutputPass
  ↓
Screen
\`\`\`

- RenderPass：渲染场景本身。
- UnrealBloomPass：从高亮区域提取光并扩散，制造柔和辉光。
- OutputPass：处理最终输出阶段的色调映射与颜色空间转换。

Bloom 过强会让花朵失去边缘细节。调节时应先确定高亮阈值，再控制强度和扩散半径。

## 雾与景深

当前版本使用 FogExp2，让远处景物逐渐融入背景色，建立空间层次。雾不是景深：雾由物体到相机的距离决定，景深由镜头焦点和光圈模型决定。

后续若增加 Bokeh / Depth of Field，应将其作为独立后期 Pass，并为移动设备提供关闭选项。
