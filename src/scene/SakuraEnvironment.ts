import * as THREE from "three";

export class SakuraEnvironment {
  public readonly group = new THREE.Group();

  private readonly skyMaterial: THREE.ShaderMaterial;
  private readonly waterMaterial: THREE.ShaderMaterial;
  private readonly moon: THREE.Group;
  private readonly stars: THREE.Points;
  private readonly keyLight: THREE.DirectionalLight;
  private readonly hemisphere: THREE.HemisphereLight;
  private readonly lanternLights: THREE.PointLight[] = [];
  private readonly disposableMaterials: THREE.Material[] = [];
  private readonly disposableTextures: THREE.Texture[] = [];

  constructor() {
    this.skyMaterial = this.createSkyMaterial();
    this.waterMaterial = this.createWaterMaterial();
    this.moon = this.createMoon();
    this.stars = this.createStars();

    this.hemisphere = new THREE.HemisphereLight("#c9d5ff", "#4b3c49", 1.15);
    this.group.add(this.hemisphere);

    this.keyLight = new THREE.DirectionalLight("#c5d6ff", 2.6);
    this.keyLight.position.set(-8, 13, 7);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.camera.left = -13;
    this.keyLight.shadow.camera.right = 13;
    this.keyLight.shadow.camera.top = 15;
    this.keyLight.shadow.camera.bottom = -9;
    this.keyLight.shadow.bias = -0.00018;
    this.keyLight.shadow.normalBias = 0.035;
    this.group.add(this.keyLight);
    this.group.add(this.keyLight.target);

    this.group.add(this.createSkyDome());
    this.group.add(this.moon);
    this.group.add(this.stars);
    this.createLandscape();
    this.createPond();
    this.createLanterns();
    this.createTorii();
    this.createIslandDetails();
    this.setDayMode(false);
  }

  public update(time: number): void {
    this.waterMaterial.uniforms.uTime.value = time;
    this.skyMaterial.uniforms.uTime.value = time;
    this.moon.rotation.y = Math.sin(time * 0.05) * 0.025;
    this.stars.rotation.y = time * 0.002;
  }

  public setDayMode(isDay: boolean): void {
    const day = isDay ? 1 : 0;
    this.skyMaterial.uniforms.uDay.value = day;
    this.waterMaterial.uniforms.uDay.value = day;
    this.moon.visible = !isDay;
    this.stars.visible = !isDay;
    this.hemisphere.intensity = isDay ? 2.15 : 1.15;
    this.hemisphere.color.set(isDay ? "#ffe3cf" : "#c9d5ff");
    this.keyLight.color.set(isDay ? "#ffe0c0" : "#c5d6ff");
    this.keyLight.intensity = isDay ? 3.2 : 2.6;
    this.lanternLights.forEach((light) => {
      light.intensity = isDay ? 3.5 : 24;
    });
  }

  public dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
      }
    });
    this.disposableMaterials.forEach((material) => material.dispose());
    this.disposableTextures.forEach((texture) => texture.dispose());
  }

  private createSkyDome(): THREE.Mesh {
    const geometry = new THREE.SphereGeometry(90, 40, 28);
    const sky = new THREE.Mesh(geometry, this.skyMaterial);
    sky.material.side = THREE.BackSide;
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    return sky;
  }

  private createSkyMaterial(): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDay: { value: 0 }
      },
      vertexShader: [
        "varying vec3 vSkyDirection;",
        "void main() {",
        "  vSkyDirection = normalize(position);",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uDay;",
        "varying vec3 vSkyDirection;",
        "void main() {",
        "  float h = clamp(vSkyDirection.y * 0.5 + 0.5, 0.0, 1.0);",
        "  vec3 nightZenith = vec3(0.025, 0.035, 0.085);",
        "  vec3 nightHorizon = vec3(0.30, 0.19, 0.29);",
        "  vec3 dayZenith = vec3(0.22, 0.35, 0.52);",
        "  vec3 dayHorizon = vec3(0.93, 0.62, 0.57);",
        "  vec3 nightSky = mix(nightHorizon, nightZenith, smoothstep(0.18, 0.92, h));",
        "  vec3 daySky = mix(dayHorizon, dayZenith, smoothstep(0.08, 0.92, h));",
        "  float horizonGlow = exp(-pow((h - 0.43) * 7.0, 2.0));",
        "  nightSky += vec3(0.17, 0.07, 0.13) * horizonGlow;",
        "  daySky += vec3(0.12, 0.07, 0.045) * horizonGlow;",
        "  gl_FragColor = vec4(mix(nightSky, daySky, uDay), 1.0);",
        "}"
      ].join("\n"),
      depthWrite: false,
      side: THREE.BackSide
    });
    this.disposableMaterials.push(material);
    return material;
  }

  private createStars(): THREE.Points {
    const positions: number[] = [];
    let state = 1701;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let index = 0; index < 900; index += 1) {
      const theta = random() * Math.PI * 2;
      const phi = Math.acos(2 * random() - 1);
      const radius = 74;
      positions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        Math.abs(radius * Math.cos(phi)) + 1,
        radius * Math.sin(phi) * Math.sin(theta)
      );
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: "#e8e6ff",
      size: 0.095,
      transparent: true,
      opacity: 0.76,
      sizeAttenuation: true,
      depthWrite: false
    });
    this.disposableMaterials.push(material);
    const points = new THREE.Points(geometry, material);
    points.frustumCulled = false;
    return points;
  }

  private createMoon(): THREE.Group {
    const group = new THREE.Group();
    group.position.set(-15, 14, -30);

    const moonMaterial = new THREE.MeshBasicMaterial({ color: "#fff0d9" });
    this.disposableMaterials.push(moonMaterial);
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.35, 32, 24), moonMaterial);
    group.add(moon);

    const glowCanvas = document.createElement("canvas");
    glowCanvas.width = 256;
    glowCanvas.height = 256;
    const context = glowCanvas.getContext("2d");
    if (context) {
      const gradient = context.createRadialGradient(128, 128, 8, 128, 128, 126);
      gradient.addColorStop(0, "rgba(255, 226, 190, 0.72)");
      gradient.addColorStop(0.24, "rgba(255, 205, 174, 0.24)");
      gradient.addColorStop(1, "rgba(255, 190, 170, 0)");
      context.fillStyle = gradient;
      context.fillRect(0, 0, 256, 256);
    }
    const glowTexture = new THREE.CanvasTexture(glowCanvas);
    this.disposableTextures.push(glowTexture);
    const glowMaterial = new THREE.SpriteMaterial({
      map: glowTexture,
      color: "#ffc8ad",
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    this.disposableMaterials.push(glowMaterial);
    const glow = new THREE.Sprite(glowMaterial);
    glow.scale.set(11, 11, 1);
    group.add(glow);
    return group;
  }

  private createLandscape(): void {
    const groundMaterial = new THREE.MeshStandardMaterial({
      color: "#202a2a",
      roughness: 0.98,
      metalness: 0
    });
    this.disposableMaterials.push(groundMaterial);
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(220, 220), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.34;
    ground.receiveShadow = true;
    this.group.add(ground);

    const ridgeColors = ["#29273b", "#22283a", "#1b2935"];
    ridgeColors.forEach((color, layer) => {
      const shape = new THREE.Shape();
      const width = 100;
      const baseY = -1.2 - layer * 0.25;
      shape.moveTo(-width / 2, baseY);
      shape.lineTo(-width / 2, 2 + layer * 0.7);
      for (let point = 0; point <= 18; point += 1) {
        const x = -width / 2 + (point / 18) * width;
        const wave = Math.sin(point * 1.73 + layer * 1.4) * 1.7 +
          Math.cos(point * 0.63 + layer) * 1.1;
        const height = 3.4 + wave + layer * 1.1;
        shape.lineTo(x, height);
      }
      shape.lineTo(width / 2, baseY);
      shape.closePath();
      const geometry = new THREE.ShapeGeometry(shape, 1);
      const material = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide });
      this.disposableMaterials.push(material);
      const ridge = new THREE.Mesh(geometry, material);
      ridge.position.set(0, 0, -32 - layer * 5);
      ridge.renderOrder = -5 + layer;
      this.group.add(ridge);
    });
  }

  private createPond(): void {
    const waterGeometry = new THREE.CircleGeometry(8.45, 128);
    const water = new THREE.Mesh(waterGeometry, this.waterMaterial);
    water.rotation.x = -Math.PI / 2;
    water.position.y = 0.045;
    water.renderOrder = 1;
    this.group.add(water);

    const islandMaterial = new THREE.MeshStandardMaterial({
      color: "#3b3936",
      roughness: 0.94,
      metalness: 0.02
    });
    this.disposableMaterials.push(islandMaterial);
    const island = new THREE.Mesh(
      new THREE.CylinderGeometry(2.45, 2.62, 0.48, 72, 1),
      islandMaterial
    );
    island.position.y = 0.08;
    island.castShadow = true;
    island.receiveShadow = true;
    this.group.add(island);

    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: "#817a76",
      roughness: 0.88,
      metalness: 0.04
    });
    this.disposableMaterials.push(stoneMaterial);
    const stoneGeometry = new THREE.DodecahedronGeometry(0.55, 0);
    const stones = new THREE.InstancedMesh(stoneGeometry, stoneMaterial, 13);
    const dummy = new THREE.Object3D();
    for (let index = 0; index < 13; index += 1) {
      const t = index / 12;
      dummy.position.set(
        Math.sin(t * Math.PI * 1.35) * 0.38,
        0.18 + Math.sin(index * 1.7) * 0.025,
        8.7 - t * 6.2
      );
      dummy.rotation.set(0.05 * index, index * 0.47, 0.08 * index);
      dummy.scale.set(0.82 + (index % 3) * 0.1, 0.22, 0.65 + (index % 2) * 0.14);
      dummy.updateMatrix();
      stones.setMatrixAt(index, dummy.matrix);
    }
    stones.instanceMatrix.needsUpdate = true;
    stones.castShadow = true;
    stones.receiveShadow = true;
    this.group.add(stones);
  }

  private createWaterMaterial(): THREE.ShaderMaterial {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uDay: { value: 0 }
      },
      vertexShader: [
        "uniform float uTime;",
        "varying vec2 vUv;",
        "void main() {",
        "  vUv = uv;",
        "  vec3 p = position;",
        "  p.z += sin(position.x * 2.2 + uTime) * 0.008;",
        "  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);",
        "}"
      ].join("\n"),
      fragmentShader: [
        "uniform float uTime;",
        "uniform float uDay;",
        "varying vec2 vUv;",
        "void main() {",
        "  vec2 p = vUv - 0.5;",
        "  float waveA = sin((p.x * 31.0 + p.y * 12.0) + uTime * 1.35);",
        "  float waveB = cos((p.y * 38.0 - p.x * 8.0) - uTime * 0.92);",
        "  float ripple = waveA * waveB;",
        "  float shimmer = smoothstep(0.72, 0.98, ripple);",
        "  float reflection = exp(-abs(p.x + 0.04) * 15.0) * exp(-abs(p.y + 0.08) * 3.5);",
        "  vec3 nightWater = vec3(0.045, 0.075, 0.12);",
        "  vec3 dayWater = vec3(0.20, 0.30, 0.34);",
        "  vec3 base = mix(nightWater, dayWater, uDay);",
        "  vec3 pinkReflection = mix(vec3(0.24, 0.10, 0.19), vec3(0.64, 0.34, 0.34), uDay);",
        "  vec3 color = base + pinkReflection * reflection * (0.16 + shimmer * 0.22);",
        "  color += vec3(0.28, 0.19, 0.23) * shimmer * 0.14;",
        "  gl_FragColor = vec4(color, 0.96);",
        "}"
      ].join("\n"),
      transparent: true,
      depthWrite: true,
      side: THREE.DoubleSide
    });
    this.disposableMaterials.push(material);
    return material;
  }

  private createLanterns(): void {
    const woodMaterial = new THREE.MeshStandardMaterial({ color: "#3b2928", roughness: 0.82 });
    const frameMaterial = new THREE.MeshStandardMaterial({ color: "#211c25", roughness: 0.72 });
    const paperMaterial = new THREE.MeshStandardMaterial({
      color: "#ffd6a8",
      emissive: "#ff8a50",
      emissiveIntensity: 1.8,
      roughness: 0.72
    });
    this.disposableMaterials.push(woodMaterial, frameMaterial, paperMaterial);

    for (const side of [-1, 1]) {
      const lantern = new THREE.Group();
      lantern.position.set(side * 6.25, 0.02, 3.15 + side * 0.45);

      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.11, 1.42, 8), woodMaterial);
      post.position.y = 0.68;
      post.castShadow = true;
      lantern.add(post);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.72, 0.64), paperMaterial);
      body.position.y = 1.72;
      lantern.add(body);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.82, 0.72), frameMaterial);
      frame.position.y = 1.72;
      frame.material.transparent = true;
      frame.material.opacity = 0.82;
      lantern.add(frame);

      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.28, 4), woodMaterial);
      roof.position.y = 2.22;
      roof.rotation.y = Math.PI / 4;
      lantern.add(roof);

      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.28, 8), woodMaterial);
      cap.position.y = 2.48;
      lantern.add(cap);

      const light = new THREE.PointLight("#ffad79", 24, 9, 2);
      light.position.y = 1.75;
      lantern.add(light);
      this.lanternLights.push(light);
      this.group.add(lantern);
    }
  }

  private createTorii(): void {
    const material = new THREE.MeshStandardMaterial({
      color: "#813d4c",
      roughness: 0.72,
      metalness: 0.02
    });
    const plaqueMaterial = new THREE.MeshStandardMaterial({ color: "#2d2631", roughness: 0.82 });
    this.disposableMaterials.push(material, plaqueMaterial);
    const gate = new THREE.Group();
    gate.position.set(-8.5, 0.02, -13.5);
    gate.scale.setScalar(0.82);

    const postGeometry = new THREE.CylinderGeometry(0.14, 0.19, 4.3, 10);
    for (const x of [-1.75, 1.75]) {
      const post = new THREE.Mesh(postGeometry, material);
      post.position.set(x, 2.1, 0);
      post.castShadow = true;
      gate.add(post);
    }

    const beam = new THREE.Mesh(new THREE.BoxGeometry(4.9, 0.28, 0.46), material);
    beam.position.y = 4.05;
    gate.add(beam);

    const upperBeam = new THREE.Mesh(new THREE.BoxGeometry(5.45, 0.34, 0.62), material);
    upperBeam.position.y = 4.43;
    upperBeam.rotation.z = -0.025;
    gate.add(upperBeam);

    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.58, 0.12), plaqueMaterial);
    plaque.position.set(0, 3.82, 0.3);
    gate.add(plaque);
    this.group.add(gate);
  }

  private createIslandDetails(): void {
    const grassMaterial = new THREE.MeshStandardMaterial({
      color: "#34483e",
      roughness: 0.94,
      side: THREE.DoubleSide
    });
    const rockMaterial = new THREE.MeshStandardMaterial({ color: "#65605b", roughness: 0.98 });
    this.disposableMaterials.push(grassMaterial, rockMaterial);

    const grassGeometry = new THREE.ConeGeometry(0.035, 0.42, 4);
    const grass = new THREE.InstancedMesh(grassGeometry, grassMaterial, 420);
    const dummy = new THREE.Object3D();
    let state = 9301;
    const random = (): number => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
    for (let index = 0; index < 420; index += 1) {
      const angle = random() * Math.PI * 2;
      const radius = 1.55 + random() * 0.85;
      dummy.position.set(Math.cos(angle) * radius, 0.38, Math.sin(angle) * radius);
      dummy.rotation.set((random() - 0.5) * 0.3, random() * Math.PI, (random() - 0.5) * 0.4);
      dummy.scale.set(0.65 + random() * 0.7, 0.55 + random() * 0.9, 0.65 + random() * 0.7);
      dummy.updateMatrix();
      grass.setMatrixAt(index, dummy.matrix);
    }
    grass.instanceMatrix.needsUpdate = true;
    this.group.add(grass);

    const rocks = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.34, 1), rockMaterial, 18);
    for (let index = 0; index < 18; index += 1) {
      const angle = (index / 18) * Math.PI * 2;
      const radius = 1.85 + random() * 0.45;
      dummy.position.set(Math.cos(angle) * radius, 0.31, Math.sin(angle) * radius);
      dummy.rotation.set(random() * 0.7, random() * Math.PI, random() * 0.7);
      const scale = 0.45 + random() * 0.9;
      dummy.scale.set(scale, scale * 0.7, scale * 0.8);
      dummy.updateMatrix();
      rocks.setMatrixAt(index, dummy.matrix);
    }
    rocks.instanceMatrix.needsUpdate = true;
    rocks.castShadow = true;
    this.group.add(rocks);
  }
}