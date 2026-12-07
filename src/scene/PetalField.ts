import * as THREE from "three";

export class PetalField {
  public readonly mesh: THREE.InstancedMesh;

  private readonly count: number;
  private readonly positions: THREE.Vector3[] = [];
  private readonly rotations: THREE.Vector3[] = [];
  private readonly velocities: THREE.Vector3[] = [];
  private readonly phases: number[] = [];
  private readonly scales: number[] = [];
  private readonly burstLife: number[] = [];
  private readonly random: () => number;
  private readonly dummy = new THREE.Object3D();
  private elapsed = 0;
  private burstCursor = 0;

  constructor(count = 320) {
    this.count = count;
    this.random = this.createRandom(7319);

    const geometry = this.createPetalGeometry();
    const material = new THREE.MeshStandardMaterial({
      color: "#fff0f5",
      roughness: 0.72,
      metalness: 0,
      side: THREE.DoubleSide,
      emissive: "#3c1427",
      emissiveIntensity: 0.12
    });

    this.mesh = new THREE.InstancedMesh(geometry, material, count);
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.frustumCulled = false;

    const palette = [
      new THREE.Color("#f7b6ce"),
      new THREE.Color("#ffdce8"),
      new THREE.Color("#e991b6"),
      new THREE.Color("#f6c5d6"),
      new THREE.Color("#fff0f4")
    ];

    for (let index = 0; index < count; index += 1) {
      const position = new THREE.Vector3(
        (this.random() - 0.5) * 19,
        this.random() * 12 - 0.4,
        (this.random() - 0.5) * 14
      );
      const rotation = new THREE.Vector3(
        this.random() * Math.PI,
        this.random() * Math.PI * 2,
        this.random() * Math.PI
      );
      const velocity = new THREE.Vector3(
        (this.random() - 0.5) * 0.18,
        0,
        (this.random() - 0.5) * 0.12
      );
      const scale = 0.45 + this.random() * 0.75;

      this.positions.push(position);
      this.rotations.push(rotation);
      this.velocities.push(velocity);
      this.phases.push(this.random() * Math.PI * 2);
      this.scales.push(scale);
      this.burstLife.push(0);

      this.writeInstance(index);
      this.mesh.setColorAt(index, palette[Math.floor(this.random() * palette.length)]);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) {
      this.mesh.instanceColor.needsUpdate = true;
    }
    this.mesh.name = "Falling Sakura Petals";
    this.mesh.renderOrder = 2;
  }

  public update(delta: number, windStrength: number): void {
    this.elapsed += delta;

    for (let index = 0; index < this.count; index += 1) {
      const position = this.positions[index];
      const rotation = this.rotations[index];
      const velocity = this.velocities[index];
      const phase = this.phases[index];

      if (this.burstLife[index] > 0) {
        this.burstLife[index] -= delta;
        velocity.y -= 0.72 * delta;
        velocity.x += Math.sin(this.elapsed * 2.1 + phase) * 0.12 * delta;
        position.addScaledVector(velocity, delta);
        position.x += windStrength * 0.2 * delta;
        if (this.burstLife[index] <= 0 || position.y < -0.25) {
          this.resetParticle(index);
        }
      } else {
        position.y -= (0.42 + (index % 9) * 0.055) * delta;
        position.x += (
          Math.sin(this.elapsed * 0.82 + phase) * 0.26 +
          windStrength * 0.32 +
          velocity.x
        ) * delta;
        position.z += (
          Math.cos(this.elapsed * 0.7 + phase) * 0.11 +
          velocity.z
        ) * delta;
      }

      rotation.x += delta * (0.55 + velocity.z * 2);
      rotation.y += delta * (0.72 + windStrength * 0.38);
      rotation.z += delta * (0.42 + velocity.x);

      if (position.y < -0.5) {
        this.resetParticle(index);
      }
      this.writeInstance(index);
    }

    this.mesh.instanceMatrix.needsUpdate = true;
  }

  public burst(origin: THREE.Vector3, amount = 36): void {
    for (let index = 0; index < amount; index += 1) {
      const particleIndex = this.burstCursor % this.count;
      this.burstCursor += 1;

      this.positions[particleIndex].copy(origin).add(new THREE.Vector3(
        (this.random() - 0.5) * 0.55,
        (this.random() - 0.5) * 0.4,
        (this.random() - 0.5) * 0.55
      ));
      this.velocities[particleIndex].set(
        (this.random() - 0.5) * 2.1,
        0.7 + this.random() * 1.65,
        (this.random() - 0.5) * 2.1
      );
      this.burstLife[particleIndex] = 1.6 + this.random() * 1.15;
      this.rotations[particleIndex].set(
        this.random() * Math.PI,
        this.random() * Math.PI * 2,
        this.random() * Math.PI
      );
      this.writeInstance(particleIndex);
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

  private writeInstance(index: number): void {
    const position = this.positions[index];
    const rotation = this.rotations[index];
    const scale = this.scales[index];
    this.dummy.position.copy(position);
    this.dummy.rotation.set(rotation.x, rotation.y, rotation.z);
    this.dummy.scale.set(scale * 0.76, scale * 1.18, scale * 0.2);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(index, this.dummy.matrix);
  }

  private resetParticle(index: number): void {
    this.positions[index].set(
      (this.random() - 0.5) * 19,
      8.5 + this.random() * 5,
      (this.random() - 0.5) * 14
    );
    this.velocities[index].set(
      (this.random() - 0.5) * 0.18,
      0,
      (this.random() - 0.5) * 0.12
    );
    this.burstLife[index] = 0;
  }

  private createPetalGeometry(): THREE.BufferGeometry {
    const positions: number[] = [];
    const indices: number[] = [];
    const rows = 10;
    const columns = 5;
    for (let row = 0; row <= rows; row += 1) {
      const t = row / rows;
      for (let column = 0; column <= columns; column += 1) {
        const side = (column / columns) * 2 - 1;
        const width = Math.sin(Math.PI * t) * 0.12;
        positions.push(
          side * width,
          t * 0.42,
          0.035 * Math.sin(Math.PI * t) + 0.018 * (1 - side * side)
        );
      }
    }
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const a = row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
    return geometry;
  }

  private createRandom(seed: number): () => number {
    let state = seed >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }
}