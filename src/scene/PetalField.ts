import * as THREE from "three";

export class PetalField {
  public readonly mesh: THREE.InstancedMesh;
  private readonly positions: THREE.Vector3[] = [];
  private readonly rotations: THREE.Vector3[] = [];
  private readonly speeds: THREE.Vector3[] = [];
  private readonly phases: number[] = [];
  private readonly scales: number[] = [];
  private readonly random: () => number;
  private elapsed = 0;

  constructor(count = 240) {
    this.random = this.createRandom(7319);

    const geometry = new THREE.SphereGeometry(1, 8, 5);
    const material = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.68,
      metalness: 0,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0x35101f),
      emissiveIntensity: 0.22
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const palette = [
      new THREE.Color("#f7b6ce"),
      new THREE.Color("#ffdce8"),
      new THREE.Color("#e991b6"),
      new THREE.Color("#f6c5d6")
    ];

    const dummy = new THREE.Object3D();

    for (let index = 0; index < count; index += 1) {
      this.positions.push(
        new THREE.Vector3(
          (this.random() - 0.5) * 17,
          this.random() * 12 - 0.5,
          (this.random() - 0.5) * 10
        )
      );
      this.rotations.push(
        new THREE.Vector3(
          this.random() * Math.PI,
          this.random() * Math.PI * 2,
          this.random() * Math.PI
        )
      );
      this.speeds.push(
        new THREE.Vector3(
          (this.random() - 0.5) * 0.24,
          0.45 + this.random() * 0.5,
          (this.random() - 0.5) * 0.18
        )
      );
      this.phases.push(this.random() * Math.PI * 2);

      const scale = 0.045 + this.random() * 0.055;
      this.scales.push(scale);

      dummy.position.copy(this.positions[index]);
      dummy.rotation.set(
        this.rotations[index].x,
        this.rotations[index].y,
        this.rotations[index].z
      );
      dummy.scale.set(scale, scale * 0.22, scale * 1.7);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(index, dummy.matrix);
      this.mesh.setColorAt(index, palette[Math.floor(this.random() * palette.length)]);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public update(delta: number, windStrength: number): void {
    this.elapsed += delta;
    const dummy = new THREE.Object3D();

    for (let index = 0; index < this.positions.length; index += 1) {
      const position = this.positions[index];
      const rotation = this.rotations[index];
      const speed = this.speeds[index];
      const phase = this.phases[index];
      const scale = this.scales[index];

      position.y -= speed.y * delta;
      position.x += (
        Math.sin(this.elapsed * 0.9 + phase) * 0.28 +
        windStrength * 0.34 +
        speed.x
      ) * delta;
      position.z += (
        Math.cos(this.elapsed * 0.7 + phase) * 0.12 +
        speed.z
      ) * delta;

      rotation.x += delta * (0.65 + speed.z * 2);
      rotation.y += delta * (0.8 + windStrength * 0.3);
      rotation.z += delta * (0.4 + speed.x);

      if (position.y < -0.5) {
        position.set(
          (this.random() - 0.5) * 17,
          9 + this.random() * 4,
          (this.random() - 0.5) * 10
        );
      }

      dummy.position.copy(position);
      dummy.rotation.set(rotation.x, rotation.y, rotation.z);
      dummy.scale.set(scale, scale * 0.22, scale * 1.7);
      dummy.updateMatrix();
      this.mesh.setMatrixAt(index, dummy.matrix);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public dispose(): void {
    this.mesh.geometry.dispose();
    const material = this.mesh.material;
    if (Array.isArray(material)) {
      material.forEach((item) => item.dispose());
    } else {
      material.dispose();
    }
  }

  private createRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
}