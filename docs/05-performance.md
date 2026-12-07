# 05 — 性能、验证与排查

## 三档画质

| 档位 | 像素比上限 | Bloom | 景深 | 适用情况 |
|---|---:|---:|---|---|
| Cinematic | 1.65 | 0.72 | 开启 | 独立显卡 / 展示 |
| Balanced | 1.25 | 0.52 | 关闭 | 普通笔记本 |
| Performance | 0.90 | 0.34 | 关闭 | 集显 / 发热或掉帧时 |

像素比影响渲染像素数量。像素比从 1 提高到 2，像素总量约变成 4 倍，因此它是最直接的性能开关之一。

## 已使用的优化

- 树枝合并为一个 BufferGeometry。
- 数千朵花复用 InstancedMesh。
- 飘落花瓣复用 InstancedMesh。
- 草叶、石头也使用实例化绘制。
- 画布像素比设置上限。
- 帧间隔做上限裁剪，避免标签页恢复时出现巨大时间步长。
- 页面不可见时暂停场景更新与渲染。
- 低画质关闭景深并降低 Bloom 与像素比。

## 建议的性能检查顺序

1. 打开浏览器 DevTools 的 Performance，确认瓶颈在 CPU 还是 GPU。
2. 降低 Render Quality，观察帧率变化。
3. 若 Performance 档仍掉帧，先关闭阴影，再降低花瓣数量。
4. 若只有移动端掉帧，优先检查像素比、Bloom、景深与阴影贴图。
5. 用 Chrome 的 WebGL Inspector / Spector.js 检查 Draw Call 和渲染状态。

## 构建验证

\`\`\`bash
npm install
npm run typecheck
npm run build
\`\`\`

构建成功只代表 TypeScript 与 Vite 生产构建通过，不代表所有显卡都已经完成视觉验收。最终还应在 Chrome、Edge、Firefox 和至少一台移动设备上检查：

- WebGL 初始化；
- 页面缩放与控制面板布局；
- 拖拽与缩放；
- 点击花簇；
- 昼夜切换；
- 低画质模式；
- 长时间运行后的 GPU 内存与帧率。

## 已知限制

- 当前树形和环境主要由程序生成，尚未引入摄影测量或高模扫描资产。
- 水面反射是 Shader 近似，不是实时镜面反射或路径追踪。
- 风动是顶点位移，不是完整的枝条骨骼系统或流体模拟。
- 浏览器字体通过 Google Fonts 加载；离线时使用系统字体回退。
- GitHub Pages 首次发布需要在仓库设置中允许 GitHub Actions 部署。
