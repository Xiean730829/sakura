# 01 — 系统架构：先看一帧画面是如何产生的

## 运行时关系

\`\`\`mermaid
flowchart TD
  A[index.html] --> B[src/main.ts]
  B --> C[SakuraExperience]
  C --> D[SakuraEnvironment]
  C --> E[ProceduralTree]
  C --> F[PetalField]
  D --> G[Sky / Moon / Mountains / Pond / Lanterns]
  E --> H[Tapered Branch Geometry]
  E --> I[Instanced Flower Mesh]
  F --> J[Instanced Petal Mesh]
  C --> K[OrbitControls + Raycaster]
  C --> L[EffectComposer]
  L --> M[RenderPass]
  M --> N[UnrealBloomPass]
  N --> O[OutputPass]
  O --> P[Canvas / WebGL]
\`\`\`

## 为什么拆成四个模块

### SakuraExperience：导演与场务

它不负责具体“长出一根树枝”或“画一朵花”，只负责：
- 创建 WebGLRenderer、PerspectiveCamera 和 OrbitControls。
- 将环境、树和花瓣系统加入同一个 Scene。
- 处理 UI、点击检测、窗口尺寸和动画循环。
- 将场景交给 EffectComposer 完成后期处理。

这让主入口保持可读，避免一个类同时承担建模、粒子、材质、UI 和渲染。

### SakuraEnvironment：舞台

负责天空、星星、月亮、远山、地面、水池、石径、灯笼和环境灯光。环境模块提供 \`update(time)\` 与 \`setDayMode(isDay)\`，主场景不需要知道水面 Shader 内部如何变化。

### ProceduralTree：主体资产

负责树干、根系、递归枝条、树皮纹理、花朵网格和实例化花簇。树枝合并为一份 BufferGeometry，花朵共享同一份 Geometry 与 Material。

### PetalField：动态前景

负责花瓣的初始分布、速度、旋转、风偏移、点击爆散和重置。花瓣不是几百个独立 Mesh，而是一个 InstancedMesh。

## 一帧的执行顺序

1. requestAnimationFrame 请求下一帧。
2. Clock 计算 delta time，限制过大的帧间隔。
3. Environment 更新水面与天空 Uniform。
4. Tree 更新风动 Shader Uniform。
5. PetalField 更新每片花瓣的位置与旋转矩阵。
6. OrbitControls 更新相机。
7. EffectComposer 执行 Render → Bloom → Output。
8. 浏览器显示最终帧。

## 资源生命周期

创建 GPU 资源后，必须在场景销毁时释放：
- BufferGeometry：\`geometry.dispose()\`
- Material：\`material.dispose()\`
- Texture：\`texture.dispose()\`
- Controls：\`controls.dispose()\`
- Renderer：\`renderer.dispose()\`

WebGL 资源不会因为 JavaScript 对象离开作用域就立即释放。长时间运行或热重载时，显式 dispose 可以避免 GPU 内存持续增长。
