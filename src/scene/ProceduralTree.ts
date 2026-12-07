import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type UniformValue = { value: number };

export class ProceduralTree {
  public readonly group = new THREE.Group();
  public readonly blossoms: THREE.InstancedMesh;

  private readonly barkMaterial: THREE.MeshStandardMaterial;
  private readonly flowerMaterial: THREE.MeshStandardMaterial;
  private readonly barkUniforms: { uTime: UniformValue; uWind: UniformValue } = {
    uTime: { value: 0 },
    uWind: { value: 1 }
  };
  private readonly flowerUniforms: { uTime: UniformValue; uWind: UniformValue } = {
    uTime: { value: 0 },
    uWind: { value: 1 }
  };
  private readonly textureResources: THREE.Texture[] = [];
  private readonly materialResources: THREE.Material[] = [];
  private readonly random = this.createRandom(20261207);

  constructor() {
    const barkMap = this.createBarkTexture();
    const barkBump = barkMap.clone();
    barkBump.colorSpace = THREE.NoColorSpace;
    barkBump.needsUpdate = true;
    this.textureResources.push(barkMap, barkBump);

    this.barkMaterial = new THREE.MeshStandardMaterial({
      color: "#b18a76",
      map: barkMap,
      bumpMap: barkBump,
      bumpScale: 0.075,
      roughness: 0.94,
      metalness: 0
    });
    this.barkMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.barkUniforms);
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uWind;"
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        [
          "#include <begin_vertex>",
          "float barkWindWeight = smoothstep(2.0, 8.0, position.y);",
          "transformed.x += sin(uTime * 1.1 + position.y * 0.72 + position.z) * uWind * 0.035 * barkWindWeight;",
          "transformed.z += cos(uTime * 0.82 + position.y * 0.58 + position.x) * uWind * 0.022 * barkWindWeight;"
        ].join("\n")
      );
    };
    this.barkMaterial.customProgramCacheKey = () => "sakura-bark-wind-v1";

    this.flowerMaterial = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.64,
      metalness: 0,
      emissive: "#401426",
      emissiveIntensity: 0.09
    });
    this.flowerMaterial.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, this.flowerUniforms);
      shader.vertexShader = shader.vertexShader.replace(
        "#include <common>",
        "#include <common>\nuniform float uTime;\nuniform float uWind;"
      );
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        [
          "#include <begin_vertex>",
          "#ifdef USE_INSTANCING",
          "vec3 sakuraOrigin = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;",
          "float sakuraWindWeight = smoothstep(2.0, 8.0, sakuraOrigin.y);",
          "float sakuraSway = sin(uTime * 1.25 + sakuraOrigin.x * 0.72 + sakuraOrigin.z * 0.48);",
          "transformed.x += sakuraSway * uWind * 0.045 * sakuraWindWeight;",
          "transformed.z += cos(uTime * 0.92 + sakuraOrigin.z) * uWind * 0.032 * sakuraWindWeight;",
          "#endif"
        ].join("\n")
      );
    };
    this.flowerMaterial.customProgramCacheKey = () => "sakura-flower-wind-v1";

    this.materialResources.push(this.barkMaterial, this.flowerMaterial);

    const branchGeometries: THREE.BufferGeometry[] = [];
    const blossomAnchors: THREE.Vector3[] = [];
    this.buildTrunk(branchGeometries, blossomAnchors);
    this.buildRoots(branchGeometries);
    this.buildCrown(branchGeometries, blossomAnchors);

    const mergedBranches = mergeGeometries(branchGeometries, false);
    branchGeometries.forEach((geometry) => geometry.dispose());

    if (!mergedBranches) {
      throw new Error("Unable to merge procedural branch geometry.");
    }

    mergedBranches.computeBoundingSphere();
    const branchMesh = new THREE.Mesh(mergedBranches, this.barkMaterial);
    branchMesh.castShadow = true;
    branchMesh.receiveShadow = true;
    this.group.add(branchMesh);

    const flowerGeometry = this.createFlowerGeometry();
    const flowerCount = Math.min(4200, Math.max(2200, blossomAnchors.length * 38));
    this.blossoms = new THREE.InstancedMesh(flowerGeometry, this.flowerMaterial, flowerCount);
    this.blossoms.instanceMatrix.setUsage(THREE.StaticDrawUsage);
    this.blossoms.frustumCulled = false;
    this.populateBlossoms(blossomAnchors, flowerCount);
    this.group.add(this.blossoms);

    this.group.name = "Procedural Sakura Tree";
  }

  public update(time: number, windStrength: number): void {
    this.barkUniforms.uTime.value = time;
    this.barkUniforms.uWind.value = windStrength;
    this.flowerUniforms.uTime.value = time;
    this.flowerUniforms.uWind.value = windStrength;
  }

  public dispose(): void {
    this.group.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose();
      }
    });
    this.materialResources.forEach((material) => material.dispose());
    this.textureResources.forEach((texture) => texture.dispose());
  }

  private buildTrunk(geometries: THREE.BufferGeometry[], anchors: THREE.Vector3[]): void {
    const trunkPoints = [
      new THREE.Vector3(0, 0.08, 0),
      new THREE.Vector3(0.18, 1.55, -0.05),
      new THREE.Vector3(-0.12, 3.25, 0.1),
      new THREE.Vector3(0.22, 4.85, 0.04),
      new THREE.Vector3(0.08, 6.45, 0.18),
      new THREE.Vector3(-0.08, 7.8, 0.2)
    ];
    const trunkCurve = new THREE.CatmullRomCurve3(trunkPoints);
    geometries.push(this.createTaperedTube(trunkCurve, 0.64, 10, 34));
    anchors.push(trunkPoints[trunkPoints.length - 1].clone());
  }

  private buildRoots(geometries: THREE.BufferGeometry[]): void {
    for (let index = 0; index < 7; index += 1) {
      const angle = (index / 7) * Math.PI * 2;
      const start = new THREE.Vector3(0, 0.38, 0);
      const end = new THREE.Vector3(
        Math.cos(angle) * (1.1 + this.random() * 0.35),
        0.06,
        Math.sin(angle) * (1.1 + this.random() * 0.35)
      );
      const control = start.clone().lerp(end, 0.52);
      control.y += 0.16;
      geometries.push(this.createTaperedTube(new THREE.QuadraticBezierCurve3(start, control, end), 0.28, 7, 12));
    }
  }

  private buildCrown(geometries: THREE.BufferGeometry[], anchors: THREE.Vector3[]): void {
    const branchLevels = [2.55, 3.15, 3.8, 4.45, 5.1, 5.72, 6.28, 6.72];
    for (let index = 0; index < branchLevels.length; index += 1) {
      const angle = (index / branchLevels.length) * Math.PI * 2 + this.random() * 0.18;
      const y = branchLevels[index];
      const direction = new THREE.Vector3(
        Math.cos(angle) * (0.82 + this.random() * 0.16),
        0.22 + this.random() * 0.25,
        Math.sin(angle) * (0.82 + this.random() * 0.16)
      ).normalize();
      const start = new THREE.Vector3(0.08 + (y - 4) * 0.035, y, 0.08);
      const length = 3.55 - (y - 2.55) * 0.3;
      this.growBranch(start, direction, length, 0.235 - (y - 2.55) * 0.014, 3, geometries, anchors);
    }
  }

  private growBranch(
    start: THREE.Vector3,
    direction: THREE.Vector3,
    length: number,
    radius: number,
    depth: number,
    geometries: THREE.BufferGeometry[],
    anchors: THREE.Vector3[]
  ): void {
    const dir = direction.clone().normalize();
    const end = start.clone().addScaledVector(dir, length);
    const bend = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(length * (0.1 + this.random() * 0.08));
    bend.y += length * (0.045 + this.random() * 0.035);
    const control = start.clone().lerp(end, 0.52).add(bend);
    const curve = new THREE.QuadraticBezierCurve3(start, control, end);
    geometries.push(this.createTaperedTube(curve, radius, 6, 9));

    if (depth === 0) {
      anchors.push(end.clone());
      return;
    }

    const childCount = depth === 3 && this.random() > 0.58 ? 3 : 2;
    for (let child = 0; child < childCount; child += 1) {
      const centered = child - (childCount - 1) / 2;
      const spread = centered * (0.68 + this.random() * 0.2) + (this.random() - 0.5) * 0.28;
      const childDirection = dir.clone().applyAxisAngle(new THREE.Vector3(0, 1, 0), spread);
      childDirection.y += 0.17 + this.random() * 0.24;
      childDirection.x += (this.random() - 0.5) * 0.16;
      childDirection.z += (this.random() - 0.5) * 0.16;
      childDirection.normalize();

      this.growBranch(
        end,
        childDirection,
        length * (0.65 + this.random() * 0.11),
        radius * (0.62 + this.random() * 0.08),
        depth - 1,
        geometries,
        anchors
      );
    }
  }

  private createTaperedTube(
    curve: THREE.Curve<THREE.Vector3>,
    baseRadius: number,
    radialSegments: number,
    tubularSegments: number
  ): THREE.BufferGeometry {
    const frames = curve.computeFrenetFrames(tubularSegments, false);
    const positions: number[] = [];
    const uvs: number[] = [];
    const indices: number[] = [];

    for (let row = 0; row <= tubularSegments; row += 1) {
      const t = row / tubularSegments;
      const point = curve.getPointAt(t);
      const radius = baseRadius * (0.12 + 0.88 * Math.pow(1 - t, 0.82));
      for (let column = 0; column <= radialSegments; column += 1) {
        const v = (column / radialSegments) * Math.PI * 2;
        const normal = frames.normals[row].clone().multiplyScalar(Math.cos(v))
          .addScaledVector(frames.binormals[row], Math.sin(v));
        const vertex = point.clone().addScaledVector(normal, radius);
        positions.push(vertex.x, vertex.y, vertex.z);
        uvs.push(column / radialSegments, t * 2.8);
      }
    }

    for (let row = 0; row < tubularSegments; row += 1) {
      for (let column = 0; column < radialSegments; column += 1) {
        const a = row * (radialSegments + 1) + column;
        const b = a + radialSegments + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  private createFlowerGeometry(): THREE.BufferGeometry {
    const positions: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];
    const baseColor = new THREE.Color("#d8759f");
    const tipColor = new THREE.Color("#fff0f4");
    const petalCount = 5;
    const rows = 9;
    const columns = 6;
    const petalLength = 0.42;
    const petalWidth = 0.145;

    for (let petal = 0; petal < petalCount; petal += 1) {
      const angle = (petal / petalCount) * Math.PI * 2;
      const start = positions.length / 3;
      for (let row = 0; row <= rows; row += 1) {
        const t = row / rows;
        for (let column = 0; column <= columns; column += 1) {
          const side = (column / columns) * 2 - 1;
          const width = Math.sin(Math.PI * t) * petalWidth * (0.35 + 0.65 * t);
          const radial = 0.035 + t * petalLength;
          const localX = radial;
          const localSide = side * width;
          const x = Math.cos(angle) * localX - Math.sin(angle) * localSide;
          const y = Math.sin(angle) * localX + Math.cos(angle) * localSide;
          const z = 0.045 * Math.sin(Math.PI * t) + 0.028 * (1 - side * side);
          positions.push(x, y, z);
          const color = baseColor.clone().lerp(tipColor, Math.pow(t, 0.85));
          colors.push(color.r, color.g, color.b);
        }
      }

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const a = start + row * (columns + 1) + column;
          const b = a + columns + 1;
          indices.push(a, b, a + 1, b, b + 1, a + 1);
        }
      }
    }

    const centerStart = positions.length / 3;
    const center = new THREE.SphereGeometry(0.062, 8, 6);
    const centerPosition = center.getAttribute("position");
    const centerColor = new THREE.Color("#f6c77d");
    for (let index = 0; index < centerPosition.count; index += 1) {
      positions.push(
        centerPosition.getX(index),
        centerPosition.getY(index),
        centerPosition.getZ(index) + 0.065
      );
      colors.push(centerColor.r, centerColor.g, centerColor.b);
    }
    const centerIndex = center.getIndex();
    if (centerIndex) {
      for (let index = 0; index < centerIndex.count; index += 1) {
        indices.push(centerStart + centerIndex.getX(index));
      }
    }
    center.dispose();

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  private populateBlossoms(anchors: THREE.Vector3[], count: number): void {
    const dummy = new THREE.Object3D();
    const palette = [
      new THREE.Color("#fff0f5"),
      new THREE.Color("#f7c4d7"),
      new THREE.Color("#f1a9c6"),
      new THREE.Color("#e98db4"),
      new THREE.Color("#ffe0e8")
    ];

    for (let index = 0; index < count; index += 1) {
      const anchor = anchors[Math.floor(this.random() * anchors.length)];
      const offset = new THREE.Vector3(
        (this.random() - 0.5) * 1.05,
        (this.random() - 0.5) * 0.78,
        (this.random() - 0.5) * 1.05
      );
      dummy.position.copy(anchor).add(offset);
      dummy.rotation.set(
        (this.random() - 0.5) * 1.35,
        this.random() * Math.PI * 2,
        (this.random() - 0.5) * 1.1
      );
      const scale = 0.62 + this.random() * 0.62;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.blossoms.setMatrixAt(index, dummy.matrix);
      this.blossoms.setColorAt(index, palette[Math.floor(this.random() * palette.length)]);
    }

    this.blossoms.instanceMatrix.needsUpdate = true;
    if (this.blossoms.instanceColor) {
      this.blossoms.instanceColor.needsUpdate = true;
    }
  }

  private createBarkTexture(): THREE.CanvasTexture {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 512;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D is unavailable; bark texture cannot be generated.");
    }

    context.fillStyle = "#594039";
    context.fillRect(0, 0, canvas.width, canvas.height);

    for (let index = 0; index < 1250; index += 1) {
      const x = this.random() * canvas.width;
      const width = 1 + this.random() * 5;
      const alpha = 0.025 + this.random() * 0.13;
      context.fillStyle = this.random() > 0.5
        ? "rgba(20, 12, 13, " + alpha.toFixed(3) + ")"
        : "rgba(224, 171, 137, " + (alpha * 0.55).toFixed(3) + ")";
      context.fillRect(x, 0, width, canvas.height);
    }

    for (let index = 0; index < 260; index += 1) {
      const x = this.random() * canvas.width;
      const y = this.random() * canvas.height;
      context.strokeStyle = "rgba(17, 10, 12, " + (0.08 + this.random() * 0.18).toFixed(3) + ")";
      context.lineWidth = 1 + this.random() * 2;
      context.beginPath();
      context.moveTo(x, y);
      context.bezierCurveTo(
        x + (this.random() - 0.5) * 12,
        y + 18,
        x + (this.random() - 0.5) * 10,
        y + 42,
        x + (this.random() - 0.5) * 8,
        y + 72
      );
      context.stroke();
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2.2, 3.4);
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    return texture;
  }

  private createRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
}