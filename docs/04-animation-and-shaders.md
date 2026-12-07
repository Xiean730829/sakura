# 04 — 动画与 Shader：让静态模型活起来

## 动画的基本单位是时间

动画更新使用 delta time，而不是简单地“每帧移动 0.1”。否则 144 FPS 的设备会比 30 FPS 的设备快很多。

\`\`\`ts
position.x += velocity.x * deltaTime;
position.y += velocity.y * deltaTime;
\`\`\`

## 风动 Shader

树枝和花簇的材质通过 onBeforeCompile 注入少量 GLSL：
- uTime：运行时间。
- uWind：用户设置的风力强度。
- smoothstep：让树冠高处比树干底部有更明显的摆动。
- sin / cos：产生连续的周期运动。

这是一个轻量的视觉风场近似，不是完整的流体模拟或刚体物理。

## 花瓣粒子

每片花瓣都有：
- position：当前坐标；
- velocity：速度；
- rotation：旋转；
- phase：相位；
- scale：尺寸；
- burstLife：点击爆散后的剩余生命周期。

普通飘落会受到重力与风偏移影响。点击花朵后，Raycaster 将屏幕坐标转换成射线，与实例化花朵网格求交；命中的世界坐标用于初始化一组爆散花瓣。

## Shader 的职责边界

- 天空 Shader：根据高度混合天顶色与地平线色，并支持昼夜切换。
- 水面 Shader：叠加两组波形，生成细微动态纹理和粉色反射近似。
- 树枝 Shader：轻微顶点位移。
- 花簇 Shader：按实例所在高度增加风动。

这些 Shader 是实时视觉近似。真实水体折射、全局光照、体积散射和物理风场需要更高成本的技术。
