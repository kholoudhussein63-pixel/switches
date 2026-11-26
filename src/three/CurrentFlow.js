import * as THREE from 'three';

export class CurrentFlow {
  constructor({ curve, color = '#fbbf24', dots = 12, speed = 0.26, radius = 0.052, tube = true, scene, opacity = 0.35 }) {
    this.curve = curve;
    this.speed = speed;
    this.phase = 0;
    this.enabled = false;
    this.group = new THREE.Group();

    if (tube) {
      this.conductor = new THREE.Mesh(
        new THREE.TubeGeometry(curve, Math.max(40, Math.round(curve.getLength() * 40)), radius * 0.62, 8, false),
        new THREE.MeshStandardMaterial({
          color: new THREE.Color('#7c8898'),
          emissive: new THREE.Color(color),
          emissiveIntensity: 0,
          metalness: 0.85,
          roughness: 0.45,
          transparent: true,
          opacity
        })
      );
      this.group.add(this.conductor);
    }

    const geometry = new THREE.SphereGeometry(radius, 10, 8);
    const material = new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.95 });
    this.instanced = new THREE.InstancedMesh(geometry, material, dots);
    this.instanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.instanced.frustumCulled = false;
    this.count = dots;
    this.dummy = new THREE.Object3D();
    this.group.add(this.instanced);
    this.group.visible = false;
    if (scene) scene.add(this.group);
  }

  setEnabled(on, intensity = 1) {
    this.enabled = Boolean(on);
    this.group.visible = this.enabled;
    if (this.conductor) {
      this.conductor.material.emissiveIntensity = this.enabled ? 0.85 * intensity : 0;
      this.conductor.material.opacity = this.enabled ? 0.62 : 0.24;
    }
    if (this.instanced.material) this.instanced.material.opacity = this.enabled ? 0.95 : 0;
    return this;
  }

  setSpeed(speed) {
    this.speed = speed;
  }

  update(dt) {
    if (!this.enabled) return;
    this.phase = (this.phase + dt * this.speed) % 1;
    for (let i = 0; i < this.count; i += 1) {
      const t = (this.phase + i / this.count) % 1;
      const point = this.curve.getPointAt(t);
      this.dummy.position.copy(point);
      const wave = 0.75 + 0.35 * Math.sin((t + this.phase) * Math.PI * 4);
      this.dummy.scale.setScalar(wave);
      this.dummy.updateMatrix();
      this.instanced.setMatrixAt(i, this.dummy.matrix);
    }
    this.instanced.instanceMatrix.needsUpdate = true;
  }

  dispose(scene) {
    if (scene) scene.remove(this.group);
    this.instanced.geometry.dispose();
    this.instanced.material.dispose();
    if (this.conductor) {
      this.conductor.geometry.dispose();
      this.conductor.material.dispose();
    }
  }
}

export class ArcFlash {
  constructor({ scene, position, color = '#93c5fd' }) {
    this.group = new THREE.Group();
    this.group.position.copy(position);
    this.core = new THREE.Mesh(
      new THREE.SphereGeometry(0.1, 14, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0 })
    );
    this.halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.24, 16, 12),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffffff'), transparent: true, opacity: 0 })
    );
    this.light = new THREE.PointLight(new THREE.Color(color), 0, 4, 2);
    this.group.add(this.core, this.halo, this.light);
    scene.add(this.group);
    this.life = 0;
  }

  fire(strength = 1) {
    this.life = 0.26;
    this.strength = strength;
  }

  update(dt) {
    if (this.life <= 0) {
      this.core.material.opacity = 0;
      this.halo.material.opacity = 0;
      this.light.intensity = 0;
      return;
    }
    this.life = Math.max(0, this.life - dt);
    const k = this.life / 0.26;
    this.core.material.opacity = 0.9 * k;
    this.halo.material.opacity = 0.42 * k;
    this.halo.scale.setScalar(1 + (1 - k) * 1.6);
    this.light.intensity = 14 * k * (this.strength || 1);
  }

  dispose(scene) {
    scene.remove(this.group);
    this.core.geometry.dispose();
    this.core.material.dispose();
    this.halo.geometry.dispose();
    this.halo.material.dispose();
  }
}
