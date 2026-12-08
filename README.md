# SAKURA — The Quiet Between Petals

> 一个可以走近、环绕、仰望的实时 3D 樱花庭院。  
> Built with Three.js, TypeScript, procedural geometry and custom GLSL shaders.

<p align="center">
  <img src="https://img.shields.io/badge/Three.js-r172-111827?style=flat-square&logo=threedotjs" alt="Three.js" />
  <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Vite-6-646CFF?style=flat-square&logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/Graphics-WebGL-8A5CF6?style=flat-square" alt="WebGL" />
</p>

## 先看最终作品，再反推它是怎么做出来的

这个仓库采用**结果反推学习**的方式组织：

1. 先运行完整场景，观察树、花、光、水面、雾和镜头如何共同构成画面。
2. 从最终画面反推渲染管线：相机 → 光照 → 材质 → 后期。
3. 再拆开樱花树：树干与枝条 → 花簇 → 单朵五瓣花 → 实例化。
4. 最后研究动态系统：风场 → 顶点着色器 → 飘落花瓣 → 交互。
5. 根据文档回到源代码，逐个修改参数并观察结果。

你不需要先学完 Three.js 才能看懂这个项目。先运行、观察、提出问题，再按文档找到对应代码。

## 作品体验

- 鼠标拖拽 / 触控拖动：环绕观察樱花树
- 滚轮 / 双指缩放：靠近树冠或观察整个庭院
- 点击花簇：触发一阵花瓣散落
- Falling petals：开启或关闭飘落花瓣
- Lighting mood：月光与金色时刻切换
- Wind intensity：实时调整树冠摆动和花瓣漂移
- Render quality：Cinematic / Balanced / Performance 三档
- Cinematic view：隐藏界面，专注观察场景
- Camera controls：暂停自动环绕或恢复初始镜头

## 本地运行

### 环境要求

- Node.js 20 或更新版本
- npm 10 或更新版本
- 支持 WebGL 2 的现代浏览器
- 建议使用独立显卡或开启浏览器硬件加速

### 启动

\`\`\`bash
git clone https://github.com/Xiean730829/sakura.git
cd sakura
npm install
npm run dev
\`\`\`

打开 Vite 输出的本地地址即可。

### 生产构建

\`\`\`bash
npm run typecheck
npm run build
npm run preview
\`\`\`

GitHub Pages 部署使用项目路径 \`/sakura/\`。本地开发则使用根路径，不需要手动修改资源地址。

## 项目结构

\`\`\`text
sakura/
├── .github/
│   └── workflows/
│       ├── ci.yml                  # Pull Request / push 自动构建检查
│       └── deploy.yml              # 合并到 main 后部署 GitHub Pages
├── blender/
│   ├── generate_sakura_tree.py     # Blender 可编辑模型生成脚本
│   └── README.md                   # Blender 模型导出流程
├── docs/
│   ├── 01-architecture.md          # 系统架构与运行时结构
│   ├── 02-rendering-pipeline.md    # 相机、光照、材质、后期
│   ├── 03-procedural-modeling.md  # 程序化树木与五瓣花建模
│   ├── 04-animation-and-shaders.md # 风场、粒子、GLSL
│   └── 05-performance.md          # 性能预算、排查和优化
├── public/
│   └── favicon.svg
├── src/
│   ├── main.ts                     # 应用入口
│   ├── style.css                   # 电影感 UI 与响应式布局
│   └── scene/
│       ├── SakuraExperience.ts     # 场景编排、相机、交互、渲染循环
│       ├── SakuraEnvironment.ts    # 天空、山峦、水面、灯笼、庭院
│       ├── ProceduralTree.ts       # 树干、枝条、花朵、风动 Shader
│       └── PetalField.ts           # 飘落花瓣与点击爆散
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
\`\`\`

## 反向学习路线

| 顺序 | 先观察什么 | 再读哪个文件 | 要理解的技术 |
|---|---|---|---|
| 01 | 为什么画面有电影感 | \`docs/02-rendering-pipeline.md\` | 相机、曝光、色调映射、景深、Bloom、雾 |
| 02 | 场景由哪些部分组成 | \`docs/01-architecture.md\` | Scene Graph、模块边界、生命周期 |
| 03 | 树为什么不是一根圆柱 | \`src/scene/ProceduralTree.ts\` | 曲线、截面、Frenet Frame、递归分枝 |
| 04 | 花簇为什么有层次 | \`createFlowerGeometry()\` | BufferGeometry、顶点、索引、法线 |
| 05 | 为什么几千朵花还能实时渲染 | \`populateBlossoms()\` | InstancedMesh、Draw Call、实例矩阵 |
| 06 | 树冠为什么会随风动 | \`ProceduralTree.update()\` | GLSL、顶点变形、Uniform |
| 07 | 花瓣为什么不是匀速直线落下 | \`src/scene/PetalField.ts\` | 粒子模拟、速度、重力、风场 |
| 08 | 点击花朵如何触发效果 | \`SakuraExperience.onPointerUp()\` | Raycaster、屏幕坐标、世界坐标 |
| 09 | 环境为什么有纵深 | \`src/scene/SakuraEnvironment.ts\` | 天空 Shader、雾、分层景观、水面 |
| 10 | 如何让画面在不同设备运行 | \`docs/05-performance.md\` | DPR、实例化、阴影、质量档位 |

建议每次只改一个变量：例如只改 Bloom 强度、只改枝条递归层数，或只改花瓣数量。保存后观察画面差异，再解释原因。

## 技术栈与选择理由

- **Three.js**：直接接触 WebGL 实时渲染的场景图、几何体、材质、相机和渲染管线。
- **TypeScript**：让场景模块、参数和数据结构更清晰。
- **Vite**：快速开发服务器与生产构建。
- **GLSL**：天空、水面、树枝和花簇的顶点效果。
- **Blender**：附带独立的可编辑模型生成脚本，作为从程序化模型走向 DCC 建模的桥梁。

选择 Three.js 是因为最终作品需要在浏览器中交互和展示。Blender 用于理解建模、材质与资产制作；网页端则负责实时渲染和交互。

## 当前实现

- 程序化生成树干、根系与递归分枝，并合并树枝几何体。
- 使用 BufferGeometry 构建带弧度与顶点渐变的五瓣花。
- 数千朵花、草叶、石头与飘落花瓣使用 InstancedMesh。
- Canvas 程序生成树皮纹理与 bump 细节。
- GLSL 风动、天空渐变、水面波纹与昼夜光照切换。
- 月亮、星星、远山、庭院岛屿、石径和灯笼环境。
- OrbitControls、Raycaster 花朵交互、自动环绕与镜头重置。
- ACES 色调映射、Bokeh 景深、Unreal Bloom、阴影与 Fog。
- Cinematic / Balanced / Performance 三档画质。

## 质量与边界

当前版本是**程序化电影感实时场景**，不是离线渲染的电影资产，也不声称达到照片级真实。它使用自生成的几何体、材质和着色器构建完整场景，重点是让每项技术都能在代码中追溯和学习。

要继续逼近电影级画面，下一轮应优先做：
1. Blender 高模树皮与分叉节点，烘焙 Normal / AO / Roughness。
2. 更精细的花瓣轮廓、花蕊与花萼模型。
3. HDR 环境光、接触阴影与更精细的景深。
4. 具有惯性与空间扰动的风场，而不只是正弦位移。
5. 花瓣与水面 / 地面的碰撞、堆积和生命周期。
6. 通过真实设备 profiling 调整阴影、Bloom 和像素比。

## 自动检查与在线部署

每次 Pull Request 和推送到 main 都会运行 TypeScript 检查、Blender Python 脚本语法检查与生产构建。合并到 main 后，GitHub Actions 会构建并尝试部署站点。

**首次部署需要仓库所有者手动启用一次 Pages：** 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions** 并保存。当前仓库的 Actions GITHUB_TOKEN 没有创建 Pages 站点所需的管理权限，因此工作流不会尝试自动创建站点；未启用时会正常构建并跳过部署，同时给出提示。完成这一步后，后续推送到 main 会自动部署。详细步骤见 [部署与验收指南](docs/06-deployment-and-validation.md)。

部署成功后访问：

https://xiean730829.github.io/sakura/

## 文档索引

- [01 — 系统架构](docs/01-architecture.md)
- [02 — 渲染管线](docs/02-rendering-pipeline.md)
- [03 — 程序化建模](docs/03-procedural-modeling.md)
- [04 — 动画与 Shader](docs/04-animation-and-shaders.md)
- [05 — 性能与验证](docs/05-performance.md)
- [06 — 部署与验收](docs/06-deployment-and-validation.md)
- [Blender 模型生成](blender/README.md)

## License

当前仓库未声明开源许可证。若要公开复用或分发，请先由仓库所有者补充合适的 License。
