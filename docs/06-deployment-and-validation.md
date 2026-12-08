# 06 — 部署与最终验收

## A. 本地运行

~~~bash
npm install
npm run dev
~~~

先在桌面 Chrome / Edge 打开 Vite 地址，确认 WebGL 场景出现后再开始交互验收。

## B. 首次启用 GitHub Pages（只需一次）

GitHub Actions 的默认 GITHUB_TOKEN 可以发布已经启用的 Pages 站点，但当前权限不能替仓库创建 Pages 站点。未启用时，部署工作流会正常执行生产构建、给出提示并跳过部署，不会把构建检查标记为失败。第一次真正发布前，需要仓库所有者手动完成：

1. 打开 GitHub 仓库 `Xiean730829/sakura`。
2. 进入 **Settings → Pages**。
3. 在 **Build and deployment → Source** 中选择 **GitHub Actions**。
4. 保存设置。
5. 回到 **Actions → Deploy to GitHub Pages**，对最新的 main 分支运行点击 **Run workflow**；之后每次推送到 main 都会自动部署。

如果仓库设置页没有 Pages 选项，先确认仓库仍为 Public，且当前账号拥有 Admin 权限。

## C. 在线地址

Pages 部署成功后：

https://xiean730829.github.io/sakura/

不要仅凭地址格式判断已经上线。以 Actions 中 `Deploy to GitHub Pages` 的最新运行结果和部署环境 URL 为准。

## D. 功能验收清单

### 桌面端
- [ ] 首屏加载结束后出现完整庭院和樱花树
- [ ] 鼠标拖拽环绕，滚轮缩放
- [ ] 点击花簇时触发花瓣爆散
- [ ] 自动环绕可以暂停、恢复和重置
- [ ] 花瓣开关、昼夜切换和风力滑块有效
- [ ] 三档画质均能切换，Cinematic 景深有效
- [ ] Cinematic View 隐藏界面，退出后恢复

### 移动端
- [ ] 竖屏与横屏布局不遮挡主要画面
- [ ] 单指拖动可环绕，双指缩放可用
- [ ] 控制面板按钮可点击，滑块可操作
- [ ] Performance 档可流畅运行且设备不过热

### 稳定性
- [ ] 页面切到后台再返回，动画时间连续
- [ ] 连续运行 10 分钟没有明显内存增长或掉帧
- [ ] 刷新、改变窗口尺寸和重新进入场景没有异常
- [ ] 浏览器控制台没有持续报错

## E. 自动化检查能证明什么

CI 目前执行：
- `python3 -m py_compile blender/generate_sakura_tree.py`：只检查 Blender Python 脚本语法，不会启动 Blender，也不证明 .blend / .glb 能成功生成。
- `npm run build`：包含 TypeScript 类型检查和 Vite 生产构建，不会模拟真实 GPU。
- GitHub Pages 部署：证明站点构建产物上传并部署成功，不等于已在所有浏览器和显卡上完成视觉验收。

因此最终验收仍需要真实浏览器和至少一台移动设备。不要把 CI 绿灯写成“电影级视觉已经通过测试”。

## F. 当前已知限制

- 网页树木、花朵、天空和水面主要为程序化模型与实时 Shader。
- 水面为波纹与颜色混合近似，不是路径追踪或真实折射。
- 树枝风动是顶点位移，不是完整骨骼动画或流体模拟。
- Blender 生成器需要 Blender 4.2+ 环境；CI 语法检查不等于 Blender 运行测试。
- 当前仓库未声明开源许可证，公开分发前应补充 License。
