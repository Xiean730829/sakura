import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { PetalField } from "./PetalField";
import { ProceduralTree } from "./ProceduralTree";
import { SakuraEnvironment } from "./SakuraEnvironment";

type Quality = "cinematic" | "balanced" | "performance";

export class SakuraExperience {
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(36, 1, 0.1, 180);
  private readonly renderer: THREE.WebGLRenderer;
  private readonly controls: OrbitControls;
  private readonly composer: EffectComposer;
  private readonly bokehPass: BokehPass;
  private readonly bloomPass: UnrealBloomPass;
  private readonly clock = new THREE.Clock();
  private readonly environment = new SakuraEnvironment();
  private readonly tree = new ProceduralTree();
  private readonly petals = new PetalField(360);
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointer = new THREE.Vector2();
  private animationId = 0;
  private wind = 0.9;
  private petalsEnabled = true;
  private dayMode = false;
  private cameraOrbitEnabled = true;
  private cinematicMode = false;
  private pointerDown: { x: number; y: number } | null = null;
  private firstFrame = true;

  constructor(private readonly root: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance"
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.65));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.setClearColor("#171725");
    this.renderer.domElement.setAttribute(
      "aria-label",
      "Interactive 3D sakura garden. Drag to orbit, scroll to zoom, and click blossoms to release petals."
    );
    const sceneMount = root.querySelector<HTMLElement>("#scene");
    if (!sceneMount) {
      throw new Error("The #scene canvas mount was not found.");
    }
    sceneMount.appendChild(this.renderer.domElement);

    this.camera.position.set(10.8, 7.4, 18.5);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(-1.15, 4.05, 0);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.045;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 34;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.autoRotate = true;
    this.controls.autoRotateSpeed = 0.18;

    this.scene.fog = new THREE.FogExp2("#242033", 0.0095);
    this.scene.add(this.environment.group);
    this.tree.group.position.y = 0.31;
    this.tree.group.scale.setScalar(1.04);
    this.scene.add(this.tree.group);
    this.scene.add(this.petals.mesh);

    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));
    this.bokehPass = new BokehPass(this.scene, this.camera, {
      focus: 20,
      aperture: 0.000035,
      maxblur: 0.006,
      width: 1,
      height: 1
    });
    this.composer.addPass(this.bokehPass);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(1, 1),
      0.72,
      0.58,
      0.82
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());

    this.bindControls();
    this.renderer.domElement.addEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.addEventListener("pointerup", this.onPointerUp);
    window.addEventListener("resize", this.onResize);
    document.addEventListener("visibilitychange", this.onVisibilityChange);

    this.onResize();
    this.animate();
  }

  public dispose(): void {
    window.cancelAnimationFrame(this.animationId);
    window.removeEventListener("resize", this.onResize);
    document.removeEventListener("visibilitychange", this.onVisibilityChange);
    this.renderer.domElement.removeEventListener("pointerdown", this.onPointerDown);
    this.renderer.domElement.removeEventListener("pointerup", this.onPointerUp);
    this.controls.dispose();
    this.environment.dispose();
    this.tree.dispose();
    this.petals.dispose();
    this.composer.dispose();
    this.renderer.dispose();
  }

  private bindControls(): void {
    this.root.querySelector<HTMLButtonElement>("#camera-toggle")?.addEventListener("click", (event) => {
      this.cameraOrbitEnabled = !this.cameraOrbitEnabled;
      this.controls.autoRotate = this.cameraOrbitEnabled;
      this.setText("#camera-toggle-label", this.cameraOrbitEnabled ? "PAUSE ORBIT" : "RESUME ORBIT");
      (event.currentTarget as HTMLButtonElement).setAttribute(
        "aria-pressed",
        String(this.cameraOrbitEnabled)
      );
    });

    this.root.querySelector<HTMLButtonElement>("#camera-reset")?.addEventListener("click", () => {
      this.camera.position.set(10.8, 7.4, 18.5);
      this.controls.target.set(-1.15, 4.05, 0);
      this.controls.update();
      this.controls.autoRotate = this.cameraOrbitEnabled;
    });

    this.root.querySelector<HTMLButtonElement>("#petals-toggle")?.addEventListener("click", (event) => {
      this.petalsEnabled = !this.petalsEnabled;
      this.petals.mesh.visible = this.petalsEnabled;
      this.setText("#petals-state", this.petalsEnabled ? "ON" : "OFF");
      (event.currentTarget as HTMLButtonElement).setAttribute("aria-pressed", String(this.petalsEnabled));
    });

    this.root.querySelector<HTMLButtonElement>("#day-toggle")?.addEventListener("click", (event) => {
      this.dayMode = !this.dayMode;
      this.environment.setDayMode(this.dayMode);
      this.setText("#day-state", this.dayMode ? "GOLDEN HOUR" : "MOONLIGHT");
      (event.currentTarget as HTMLButtonElement).setAttribute("aria-pressed", String(this.dayMode));
    });

    this.root.querySelector<HTMLInputElement>("#wind-range")?.addEventListener("input", (event) => {
      this.wind = Number((event.currentTarget as HTMLInputElement).value);
      this.setText("#wind-value", this.wind.toFixed(1) + "×");
    });

    this.root.querySelector<HTMLSelectElement>("#quality-select")?.addEventListener("change", (event) => {
      this.setQuality((event.currentTarget as HTMLSelectElement).value as Quality);
    });

    this.root.querySelector<HTMLButtonElement>("#cinema-toggle")?.addEventListener("click", (event) => {
      this.cinematicMode = !this.cinematicMode;
      this.root.classList.toggle("cinema-mode", this.cinematicMode);
      (event.currentTarget as HTMLButtonElement).textContent = this.cinematicMode ? "EXIT CINEMA" : "CINEMATIC VIEW";
      (event.currentTarget as HTMLButtonElement).setAttribute("aria-pressed", String(this.cinematicMode));
    });
  }

  private setQuality(quality: Quality): void {
    const pixelRatio = quality === "cinematic" ? 1.65 : quality === "balanced" ? 1.25 : 0.9;
    const bloomStrength = quality === "cinematic" ? 0.72 : quality === "balanced" ? 0.52 : 0.34;
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, pixelRatio));
    this.bokehPass.enabled = quality === "cinematic";
    this.bloomPass.strength = bloomStrength;
    this.bloomPass.radius = quality === "cinematic" ? 0.58 : 0.42;
    this.onResize();
    this.setText("#quality-value", quality.toUpperCase());
  }

  private onPointerDown = (event: PointerEvent): void => {
    this.pointerDown = { x: event.clientX, y: event.clientY };
  };

  private onPointerUp = (event: PointerEvent): void => {
    if (!this.pointerDown) return;
    const distance = Math.hypot(
      event.clientX - this.pointerDown.x,
      event.clientY - this.pointerDown.y
    );
    this.pointerDown = null;
    if (distance > 7) return;

    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointer.set(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1
    );
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hit = this.raycaster.intersectObject(this.tree.blossoms, false)[0];
    if (hit?.point) {
      this.petals.burst(hit.point, 44);
      this.showPetalHint();
    }
  };

  private showPetalHint(): void {
    const hint = this.root.querySelector<HTMLElement>("#interaction-hint");
    if (!hint) return;
    hint.classList.add("is-visible");
    window.setTimeout(() => hint.classList.remove("is-visible"), 1500);
  }

  private onResize = (): void => {
    const width = this.root.clientWidth || window.innerWidth;
    const height = this.root.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
  };

  private onVisibilityChange = (): void => {
    if (!document.hidden) {
      this.clock.getDelta();
    }
  };

  private animate = (): void => {
    this.animationId = window.requestAnimationFrame(this.animate);
    if (document.hidden) return;

    const delta = Math.min(this.clock.getDelta(), 0.045);
    const elapsed = this.clock.elapsedTime;

    this.environment.update(elapsed);
    this.tree.update(elapsed, this.wind);
    if (this.petalsEnabled) {
      this.petals.update(delta, this.wind);
    }
    this.controls.update(delta);
    this.composer.render();

    if (this.firstFrame) {
      this.firstFrame = false;
      this.root.querySelector<HTMLElement>("#loading-screen")?.classList.add("is-hidden");
    }
  };

  private setText(selector: string, value: string): void {
    const element = this.root.querySelector<HTMLElement>(selector);
    if (element) element.textContent = value;
  }
}