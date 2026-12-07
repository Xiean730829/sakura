# Blender 资产生成器

这个目录提供一个可编辑的樱花树生成脚本，作为网页端程序化模型之外的 DCC 学习入口。

## 环境

- Blender 4.2 或更新版本
- 内置 Python，无需额外 pip 依赖

## 生成模型

在仓库根目录执行：

\`\`\`bash
blender -b --python blender/generate_sakura_tree.py
\`\`\`

脚本会在 \`blender/exports/\` 中生成：

- \`sakura-tree.blend\`：可编辑的 Blender 工程
- \`sakura-tree.glb\`：可导入 Three.js、Blender 或其他 glTF 工具的模型

也可以在 Blender 图形界面中打开脚本并点击 Run Script。

## 在 Blender 中继续学习

1. 选中 Sakura_Branches，进入 Edit Mode 检查曲线控制点和半径。
2. 选中 Sakura_Blossoms，查看实例化花朵的分布与旋转。
3. 在 Shader Editor 中查看树皮材质的 Noise → ColorRamp → Bump 链路。
4. 修改脚本中的分枝深度、花朵数量、树冠宽度和花瓣尺寸。
5. 导出 GLB 后，可将模型放入网页项目的 \`public/models/\`，再通过 GLTFLoader 加载。

网页端当前仍使用 Three.js 程序化树，以便直接学习 BufferGeometry 和 InstancedMesh。Blender 导出模型是可选资产工作流，不会覆盖网页端模型。
