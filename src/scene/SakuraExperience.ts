import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { PetalField } from "./PetalField";

export class SakuraExperience {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly clock = new THREE.Clock();
  private readonly petals = new PetalField(320);
  private readonly tree = new THREE.Group();
  private readonly branches: THREE.Mesh[] = [];
  private readonly disposables: THREE.Material[] = [];
  private animationId = 0;
  private wind = 1;
  private petalsEnabled = true;
  private dayMode = false;
  private orbitEnabled = true;

  constructor(private readonly root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.8));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setClearColor("#111321");
    this.renderer.domElement.setAttribute("aria-label", "Interactive 3D cherry blossom tree. Drag to orbit and scroll to zoom.");
    root.querySelector("#scene")?.appendChild(this.renderer.domElement);

    this.camera.position.set(10, 7, 17);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(0, 4.2, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.045;
    this.controls.minDistance = 7;
    this.controls.maxDistance = 28;
    this.controls.maxPolarAngle = Math.PI * 0.49;

    this.scene.fog = new THREE.FogExp2("#252438", 0.025);
    this.buildEnvironment();
    this.buildTree();
    this.scene.add(this.petals.mesh);
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.composer.addPass(new UnrealBloomPass(new THREE.Vector2(1, 1), 0.62, 0.65, 0.78));
    this.bindControls();
    window.addEventListener("resize", this.onResize);
    this.onResize();
    this.animate();
  }

  private buildEnvironment(): void {
    const hemisphere = new THREE.HemisphereLight("#d9d7ff", "#493d4a", 1.8);
    this.scene.add(hemisphere);
    const moon = new THREE.DirectionalLight("#c8d8ff", 3.2);
    moon.position.set(-7, 12, 8);
    moon.castShadow = true;
    moon.shadow.mapSize.set(2048, 2048);
    moon.shadow.camera.left = -12;
    moon.shadow.camera.right = 12;
    moon.shadow.camera.top = 16;
    moon.shadow.camera.bottom = -8;
    this.scene.add(moon);

    const warm = new THREE.PointLight("#ff9ebd", 42, 24, 2);
    warm.position.set(5, 3, 4);
    this.scene.add(warm);
    const rim = new THREE.PointLight("#aabaff", 28, 30, 2);
    rim.position.set(-7, 7, -5);
    this.scene.add(rim);

    const groundMaterial = new THREE.MeshStandardMaterial({ color: "#242333", roughness: 0.92, metalness: 0.04 });
    this.disposables.push(groundMaterial);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(24, 96), groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.12;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const horizon = new THREE.Mesh(
      new THREE.SphereGeometry(60, 32, 20),
      new THREE.MeshBasicMaterial({ color: "#191b30", side: THREE.BackSide })
    );
    this.scene.add(horizon);

    const starGeometry = new THREE.BufferGeometry();
    const starPositions: number[] = [];
    for (let i = 0; i < 420; i += 1) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const radius = 45 + Math.random() * 8;
      starPositions.push(
        radius * Math.sin(phi) * Math.cos(theta),
        Math.abs(radius * Math.cos(phi)) + 3,
        radius * Math.sin(phi) * Math.sin(theta)
      );
    }
    starGeometry.setAttribute("position", new THREE.Float32BufferAttribute(starPositions, 3));
    const stars = new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: "#d9d8ff", size: 0.075, transparent: true, opacity: 0.68 }));
    this.scene.add(stars);
  }

  private buildTree(): void {
    const bark = new THREE.MeshStandardMaterial({ color: "#4d3030", roughness: 0.94, bumpScale: 0.12 });
    const branchBark = new THREE.MeshStandardMaterial({ color: "#624044", roughness: 0.9 });
    const blossomMaterials = ["#f3a6c4", "#f7c2d7", "#dc83a9", "#ffe0e9"].map((color) => {
      const material = new THREE.MeshStandardMaterial({ color, roughness: 0.78, side: THREE.DoubleSide, emissive: color, emissiveIntensity: 0.055 });
      this.disposables.push(material);
      return material;
    });
    this.disposables.push(bark, branchBark);

    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.72, 6.2, 12, 8), bark);
    trunk.position.set(0, 3.05, 0);
    trunk.rotation.z = -0.08;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    this.tree.add(trunk);

    const rootGeometry = new THREE.CylinderGeometry(0.16, 0.48, 2.3, 9);
    for (let i = 0; i < 5; i += 1) {
      const root = new THREE.Mesh(rootGeometry, bark);
      const angle = (i / 5) * Math.PI * 2;
      root.position.set(Math.cos(angle) * 0.56, 0.48, Math.sin(angle) * 0.56);
      root.rotation.z = Math.cos(angle) * 0.48;
      root.rotation.x = Math.sin(angle) * 0.48;
      root.scale.set(0.72, 1, 0.72);
      root.castShadow = true;
      this.tree.add(root);
    }

    const branchSpecs = [
      [-1.0, 4.0, -0.6, -0.8, 2.2, -0.4],
      [0.8, 4.3, 0.4, 1.4, 2.1, 0.7],
      [-0.3, 5.1, -0.2, -1.6, 1.7, -0.9],
      [0.5, 5.6, -0.4, 1.8, 1.5, -0.8],
      [-0.1, 6.0, 0.2, -0.9, 1.3, 1.1],
      [0.2, 6.3, 0.1, 1.0, 1.2, 1.2],
      [-0.2, 6.7, 0, -1.2, 1.0, 0.1],
      [0.1, 6.9, 0.1, 1.3, 0.8, 0.2],
      [-0.8, 4.8, 0.2, -2.0, 1.1, 0.7],
      [0.8, 5.0, 0.2, 2.1, 1.1, 0.6]
    ];

    for (const spec of branchSpecs) {
      const start = new THREE.Vector3(spec[0], spec[1], spec[2]);
      const end = new THREE.Vector3(spec[0] + spec[3], spec[1] + spec[4], spec[2] + spec[5]);
      this.addBranch(start, end, branchBark, 0.17 - Math.max(0, spec[1] - 4) * 0.018);
      this.addTwigs(end, branchBark);
      this.addBlossomCluster(end, blossomMaterials, 1.1 + Math.random() * 0.45);
      const mid = start.clone().lerp(end, 0.62);
      this.addBlossomCluster(mid, blossomMaterials, 0.8 + Math.random() * 0.35);
    }
    this.scene.add(this.tree);
  }

  private addBranch(start: THREE.Vector3, end: THREE.Vector3, material: THREE.Material, radius: number): void {
    const direction = end.clone().sub(start);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.18, radius, direction.length(), 7), material);
    mesh.position.copy(start).add(end).multiplyScalar(0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction.normalize());
    mesh.castShadow = true;
    this.tree.add(mesh);
    this.branches.push(mesh);
  }

  private addTwigs(anchor: THREE.Vector3, material: THREE.Material): void {
    for (let i = 0; i < 4; i += 1) {
      const angle = (i / 4) * Math.PI * 2 + Math.random() * 0.4;
      const end = anchor.clone().add(new THREE.Vector3(Math.cos(angle) * 0.85, 0.45 + Math.random() * 0.5, Math.sin(angle) * 0.72));
      this.addBranch(anchor, end, material, 0.055);
    }
  }

  private addBlossomCluster(center: THREE.Vector3, materials: THREE.Material[], radius: number): void {
    const geometry = new THREE.SphereGeometry(1, 9, 7);
    const count = 26;
    const mesh = new THREE.InstancedMesh(geometry, materials[0], count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i += 1) {
      const direction = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.15, Math.random() - 0.5).normalize();
      const distance = Math.pow(Math.random(), 0.65) * radius;
      dummy.position.copy(center).addScaledVector(direction, distance);
      dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
      const size = 0.13 + Math.random() * 0.16;
      dummy.scale.set(size * 1.15, size * 0.85, size);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(["#f3a6c4", "#f7c2d7", "#dc83a9", "#ffe0e9"][Math.floor(Math.random() * 4)]));
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.castShadow = true;
    this.tree.add(mesh);
  }

  private bindControls(): void {
    this.root.querySelector<HTMLButtonElement>("#toggle-orbit")?.addEventListener("click", (event) => {
      this.orbitEnabled = !this.orbitEnabled;
      (event.currentTarget as HTMLButtonElement).textContent = this.orbitEnabled ? "PAUSE CAMERA" : "RESUME CAMERA";
    });
    this.root.querySelector<HTMLButtonElement>("#reset-camera")?.addEventListener("click", () => {
      this.camera.position.set(10, 7, 17);
      this.controls.target.set(0, 4.2, 0);
      this.controls.update();
    });
    this.root.querySelector<HTMLButtonElement>("#toggle-petals")?.addEventListener("click", () => {
      this.petalsEnabled = !this.petalsEnabled;
      this.petals.mesh.visible = this.petalsEnabled;
      this.setText("#petal-state", this.petalsEnabled ? "ON" : "OFF");
    });
    this.root.querySelector<HTMLButtonElement>("#toggle-light")?.addEventListener("click", () => {
      this.dayMode = !this.dayMode;
      this.renderer.setClearColor(this.dayMode ? "#c5a9aa" : "#111321");
      this.scene.fog = new THREE.FogExp2(this.dayMode ? "#bda3a8" : "#252438", this.dayMode ? 0.018 : 0.025);
      this.setText("#light-state", this.dayMode ? "DAY" : "NIGHT");
    });
    this.root.querySelector<HTMLInputElement>("#wind-range")?.addEventListener("input", (event) => {
      this.wind = Number((event.currentTarget as HTMLInputElement).value);
      this.setText("#wind-value", this.wind.toFixed(1) + "×");
    });
  }

  private setText(selector: string, value: string): void {
    const element = this.root.querySelector<HTMLElement>(selector);
    if (element) element.textContent = value;
  }

  private onResize = (): void => {
    const width = this.root.clientWidth || window.innerWidth;
    const height = this.root.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  };

  private animate = (): void => {
    this.animationId = window.requestAnimationFrame(this.animate);
    const delta = Math.min(this.clock.getDelta(), 0.04);
    const elapsed = this.clock.elapsedTime;
    this.tree.rotation.y = Math.sin(elapsed * 0.12) * 0.025;
    this.tree.rotation.z = Math.sin(elapsed * 0.24) * 0.008;
    if (this.petalsEnabled) this.petals.update(delta, this.wind);
    if (this.orbitEnabled) this.camera.position.x += Math.sin(elapsed * 0.08) * delta * 0.06;
    this.controls.update();
    this.composer.render();
  };

  public dispose(): void {
    window.cancelAnimationFrame(this.animationId);
    window.removeEventListener("resize", this.onResize);
    this.controls.dispose();
    this.petals.dispose();
    this.scene.traverse((object) => {
      if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
        object.geometry.dispose();
        if (Array.isArray(object.material)) object.material.forEach((material) => material.dispose());
        else if (object.material && !this.disposables.includes(object.material)) object.material.dispose();
      }
    });
    this.disposables.forEach((material) => material.dispose());
    this.composer.dispose();
    this.renderer.dispose();
  }
}