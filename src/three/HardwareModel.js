import * as THREE from 'three';
import { clamp, damp } from '../core/dom.js';

export function mesh(geometry, material, options = {}) {
  const node = new THREE.Mesh(geometry, material);
  node.castShadow = options.cast !== false;
  node.receiveShadow = options.receive !== false;
  if (options.name) node.name = options.name;
  if (options.position) node.position.set(...options.position);
  if (options.rotation) node.rotation.set(...options.rotation);
  if (options.scale) node.scale.set(...options.scale);
  if (options.parent) options.parent.add(node);
  return node;
}

export function group(options = {}, parent) {
  const node = new THREE.Group();
  if (options.position) node.position.set(...options.position);
  if (options.rotation) node.rotation.set(...options.rotation);
  if (options.name) node.name = options.name;
  if (parent) parent.add(node);
  return node;
}

export class HardwareModel {
  constructor(stage, options = {}) {
    this.stage = stage;
    this.options = options;
    this.root = new THREE.Group();
    this.parts = [];
    this.partMap = new Map();
    this.explode = 0;
    this.explodeTarget = 0;
    this.ghost = 0;
    this.ghostTarget = 0;
    this.isolate = false;
    this.selected = null;
    this.onSelect = null;
    this.flows = [];
    this.flashes = [];
    stage.world.add(this.root);
    stage.model = this;
    stage.explodeProvider = () => this.explode;
  }

  addPart(spec) {
    const node = spec.group || new THREE.Group();
    if (spec.position) node.position.set(...spec.position);
    if (spec.rotation) node.rotation.set(...spec.rotation);
    node.name = spec.id;
    const parent = node.parent;
    if (parent && parent !== this.root) {
      this.root.updateWorldMatrix(true, true);
      const parentOffset = new THREE.Vector3();
      const rootOffset = new THREE.Vector3();
      parent.getWorldPosition(parentOffset);
      this.root.getWorldPosition(rootOffset);
      node.position.add(parentOffset.sub(rootOffset));
    }
    this.root.add(node);

    const materials = [];
    node.traverse((child) => {
      if (!child.isMesh) return;
      child.userData.partId = spec.id;
      for (const material of [].concat(child.material)) {
        if (material && !materials.includes(material)) materials.push(material);
      }
    });
    for (const material of materials) {
      if (material.userData.baseOpacity === undefined) material.userData.baseOpacity = material.opacity ?? 1;
      if (material.userData.baseTransparent === undefined) material.userData.baseTransparent = Boolean(material.transparent);
    }

    const part = {
      id: spec.id,
      group: node,
      en: spec.en || spec.id,
      ar: spec.ar || '',
      desc: spec.desc || '',
      role: spec.role || '',
      data: spec.data || [],
      tags: spec.tags || [],
      accent: spec.accent || '#d97706',
      ghostable: Boolean(spec.ghostable),
      base: node.position.clone(),
      explodeDir: spec.explode ? new THREE.Vector3(...spec.explode.dir).normalize() : new THREE.Vector3(),
      explodeDist: spec.explode ? spec.explode.dist : 0,
      stagger: spec.explode ? clamp(spec.explode.stagger ?? 0, 0, 0.85) : 0,
      pick: spec.pick !== false,
      materials
    };
    this.parts.push(part);
    this.partMap.set(part.id, part);
    this.stage.registerPart(part);
    return part;
  }

  part(id) {
    return this.partMap.get(id);
  }

  tagObject(name) {
    const found = this.root.getObjectByName(name);
    if (found) return found;
    const anchor = new THREE.Object3D();
    anchor.name = `${name}:anchor`;
    this.root.add(anchor);
    return anchor;
  }

  setExplode(value) {
    this.explodeTarget = clamp(value, 0, 1);
  }

  toggleExplode() {
    this.setExplode(this.explodeTarget > 0.5 ? 0 : 1);
  }

  setGhost(value) {
    this.ghostTarget = clamp(value, 0, 1);
  }

  setIsolate(on) {
    this.isolate = Boolean(on);
    this.applyMaterials();
  }

  select(id) {
    const part = id ? this.partMap.get(id) : null;
    if (!id || part) this.selected = part;
    this.stage.setSelected(part || null);
    this.applyMaterials();
    if (this.onSelect) this.onSelect(part);
    return this.selected;
  }

  describePart(part) {
    return part ? part.data : [];
  }

  applyMaterials() {
    const ghostFactor = this.ghost;
    for (const part of this.parts) {
      const isSelected = Boolean(this.selected === part);
      const faded = Boolean(this.isolate && this.selected && !isSelected);
      const ghostFade = part.ghostable ? ghostFactor : 0;
      const dim = faded ? 0.12 : 1 - ghostFade * 0.88;
      for (const material of part.materials) {
        const base = material.userData.baseOpacity ?? 1;
        const isGlass = (material.transmission ?? 0) > 0;
        const opacity = base * dim;
        const transparent = isGlass || Boolean(material.userData.baseTransparent) || opacity < 0.995;
        if (material.transparent !== transparent) {
          material.transparent = transparent;
          material.needsUpdate = true;
        }
        material.opacity = opacity;
        material.depthWrite = transparent ? opacity > 0.55 : true;
        const glow = isSelected ? 0.38 : 0;
        if (material.emissive) {
          if (isSelected) {
            material.emissive.set(part.accent);
            material.emissiveIntensity = glow;
          } else if (material.userData.glow !== true) {
            material.emissive.set('#000000');
            material.emissiveIntensity = 0;
          }
        }
      }
    }
  }

  updateExplode(dt) {
    const previous = this.explode;
    this.explode = damp(this.explode, this.explodeTarget, 6.5, dt);
    if (Math.abs(this.explode - this.explodeTarget) < 0.0015) this.explode = this.explodeTarget;
    const ghostPrevious = this.ghost;
    this.ghost = damp(this.ghost, this.ghostTarget, 8, dt);
    if (Math.abs(this.ghost - this.ghostTarget) < 0.002) this.ghost = this.ghostTarget;
    if (previous === this.explode && ghostPrevious === this.ghost) return;
    for (const part of this.parts) {
      if (!part.explodeDist) continue;
      const span = 1 - part.stagger;
      const local = span > 0 ? clamp((this.explode - part.stagger) / span, 0, 1) : clamp(this.explode, 0, 1);
      const eased = local * local * (3 - 2 * local);
      part.group.position.copy(part.base).addScaledVector(part.explodeDir, part.explodeDist * eased);
    }
    this.applyMaterials();
  }

  update(dt, elapsed) {
    this.updateExplode(dt);
    this.animate(dt, elapsed);
  }

  animate() {}

  status() {
    return { text: 'IDLE', tone: 'open' };
  }

  readouts() {
    return [];
  }

  states() {
    return [];
  }

  controls() {
    return [];
  }

  labelSpecs() {
    return [];
  }

  dispose() {
    this.stage.world.remove(this.root);
    this.root.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      for (const material of [].concat(node.material || [])) {
        if (material) material.dispose();
      }
    });
  }
}
