# SAKURA — Where Silence Becomes Spring

A cinematic, interactive 3D cherry blossom scene built with **Three.js + TypeScript + Vite**. This is both a visual experiment and a hands-on learning project for real-time 3D graphics.

## Run locally

Requirements: Node.js 20+ and npm.

\`\`\`bash
npm install
npm run dev
\`\`\`

Open the local URL printed by Vite. To create a production build:

\`\`\`bash
npm run build
npm run preview
\`\`\`

## Current features

- Procedural trunk, roots, primary branches and blossom clusters.
- Instanced blossom geometry and a deterministic, animated instanced petal field.
- Orbit camera with damping, zoom and reset controls.
- ACES filmic tone mapping, soft shadows, atmospheric fog, point lights and bloom.
- Responsive editorial interface with live scene controls for petals, lighting mood and wind.

## Learn the scene, one system at a time

| Module | What to study | Try changing |
| --- | --- | --- |
| \`src/scene/SakuraExperience.ts\` | Scene graph, camera, lights, geometry, materials, shadows, post-processing, render loop | Camera FOV, light intensity, fog density, bloom strength |
| \`buildTree()\` | Procedural modeling and hierarchical transforms | Branch endpoints, radii, blossom cluster count |
| \`addBlossomCluster()\` | \`InstancedMesh\`, transforms, per-instance color | Petal/flower scale and distribution |
| \`src/scene/PetalField.ts\` | Particle simulation, deterministic randomness, per-frame matrix updates | Count, gravity, wind drift and spin |
| \`src/style.css\` | Composition, typography, responsive interface | Overlay strength and panel placement |

## Graphics concepts in this project

1. **Scene graph:** every mesh is a node with a local transform. The tree group makes the whole tree move as one object.
2. **Procedural geometry:** branches are generated from start/end vectors. A cylinder is aligned to the branch direction using a quaternion.
3. **Instancing:** repeated blossoms and petals share geometry/material resources, reducing draw calls compared with one mesh per object.
4. **Lighting and materials:** standard materials respond to scene lights; roughness controls the broad appearance of reflections.
5. **Post-processing:** the render passes are composed and a bloom pass adds a restrained glow to bright regions.
6. **Animation:** the render loop uses delta time so motion remains approximately frame-rate independent.

## Planned learning milestones

- [ ] Replace spherical blossom placeholders with a modeled five-petal flower.
- [ ] Create a Blender bark asset and learn UVs, normal maps and PBR texture authoring.
- [ ] Add vertex-shader wind animation for branches and blossoms.
- [ ] Improve petal orientation, flutter and collision/ground accumulation.
- [ ] Add depth of field, contact shadows and more advanced atmospheric lighting.
- [ ] Add guided camera shots and a cinematic opening sequence.

## Performance notes

The scene caps device pixel ratio at 1.8 and uses instancing for repeated objects. Bloom and shadow quality are the first settings to reduce on lower-end GPUs. This project currently uses procedural placeholder geometry rather than scanned or photogrammetry assets; its goal is to provide an understandable foundation for progressively higher-fidelity art direction.

## Asset and attribution policy

The initial scene is generated from code and does not bundle third-party model or texture files. External fonts are loaded from Google Fonts when network access is available; system fallbacks are provided.
