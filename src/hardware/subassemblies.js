import * as THREE from 'three';
import { mesh } from '../three/HardwareModel.js';
import { box, cylinder, nutGeometry, springGeometry, coilGeometry } from '../three/geometries.js';
import { matBrushedSteel, matChrome, matSilverContact, matCopperWire, matDarkSteel, matBrass, matBakelite, matIvory } from '../three/materials.js';

export function screwTerminal(parent, options = {}) {
  const { width = 0.55, height = 0.62, depth = 0.78, position = [0, 0, 0], rotation = [0, 0, 0] } = options;
  const group = new THREE.Group();
  group.position.set(...position);
  group.rotation.set(...rotation);
  parent.add(group);

  mesh(box(width, height, depth, 0.05), matIvory(), { parent: group, name: 'block' });
  mesh(cylinder(0.15, 0.15, 0.14, 18), matBrushedSteel(), {
    parent: group,
    name: 'screw',
    position: [0, height / 2 + 0.055, 0]
  });
  mesh(box(0.24, 0.035, 0.07, 0), matDarkSteel(), {
    parent: group,
    name: 'slot',
    position: [0, height / 2 + 0.125, 0]
  });
  mesh(cylinder(0.115, 0.115, 0.3, 14), matChrome(), {
    parent: group,
    name: 'barrel',
    position: [0, 0.02, depth / 2 - 0.02],
    rotation: [Math.PI / 2, 0, 0]
  });
  mesh(box(width * 0.72, 0.07, depth * 0.36, 0), matDarkSteel(), {
    parent: group,
    name: 'cage',
    position: [0, -height / 2 + 0.09, -depth / 2 + 0.16]
  });
  return group;
}

export function hexNut(parent, options = {}) {
  const { acrossFlat = 1.05, height = 0.34, position = [0, 0, 0], material = null } = options;
  const node = mesh(nutGeometry(acrossFlat, height), material || matChrome(), { parent, position });
  node.name = 'nut';
  return node;
}

export function washerDisc(parent, options = {}) {
  const { radius = 0.68, thickness = 0.1, position = [0, 0, 0], rotation = [0, 0, 0], material = null } = options;
  const node = mesh(cylinder(radius, radius, thickness, 28), material || matBrushedSteel(), { parent, position, rotation });
  node.name = 'washer';
  return node;
}

export function coilWinding(parent, options = {}) {
  const { radius = 1.05, height = 1.5, turns = 26, wire = 0.085, position = [0, 0, 0] } = options;
  const material = matCopperWire();
  material.userData.glow = true;
  material.emissive = new THREE.Color('#d97706');
  material.emissiveIntensity = 0;
  const node = mesh(coilGeometry({ radius, height, turns, wire }), material, { parent, position });
  node.name = 'coil';
  return node;
}

export function compressionSpring(parent, options = {}) {
  const { radius = 0.34, height = 1, turns = 8, wire = 0.075, position = [0, 0, 0] } = options;
  const group = new THREE.Group();
  group.position.set(...position);
  parent.add(group);
  const node = mesh(springGeometry({ radius, height, turns, wire }), matChrome(), { parent: group });
  node.name = 'spring';
  return { group, node, height };
}

export function tensionSpring(parent, options = {}) {
  return compressionSpring(parent, options);
}

export function contactPad(parent, options = {}) {
  const { width = 0.42, depth = 0.42, thickness = 0.13, position = [0, 0, 0], material = null } = options;
  const node = mesh(box(width, thickness, depth, 0.02), material || matSilverContact(), { parent, position });
  node.name = 'contact';
  return node;
}

export function bakeliteBlock(parent, options = {}) {
  const { width = 2.6, height = 1.6, depth = 1.5, position = [0, 0, 0], radius = 0.14 } = options;
  const node = mesh(box(width, height, depth, radius), matBakelite(), { parent, position });
  node.name = 'body';
  return node;
}

export function dinRail(parent, options = {}) {
  const { length = 4.2, position = [0, 0, 0] } = options;
  const group = new THREE.Group();
  group.position.set(...position);
  parent.add(group);
  mesh(box(length, 0.16, 0.9, 0.02), matBrushedSteel(), { parent: group });
  mesh(box(length, 0.42, 0.14, 0.02), matBrushedSteel(), { parent: group, position: [0, 0.2, -0.38] });
  mesh(box(length, 0.42, 0.14, 0.02), matBrushedSteel(), { parent: group, position: [0, -0.2, -0.38] });
  return group;
}

export function shaftRod(parent, options = {}) {
  const { radius = 0.17, length = 1.6, position = [0, 0, 0], rotation = [0, 0, 0] } = options;
  const node = mesh(cylinder(radius, radius, length, 18), matBrushedSteel(), { parent, position, rotation });
  node.name = 'shaft';
  return node;
}

export function lampCap(parent, options = {}) {
  const { radius = 0.62, height = 0.44, position = [0, 0, 0], material } = options;
  const node = mesh(cylinder(radius, radius * 0.92, height, 32), material, { parent, position });
  node.name = 'cap';
  return node;
}

export function indicatorLamp(parent, options = {}) {
  const { radius = 0.3, position = [0, 0, 0], color = '#16a34a' } = options;
  const material = new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e9f3ee'),
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.04,
    roughness: 0.24,
    metalness: 0.05,
    transparent: true,
    opacity: 0.94
  });
  material.userData.glow = true;
  const node = mesh(new THREE.SphereGeometry(radius, 20, 16), material, { parent, position });
  node.name = 'lamp';
  return { node, material, color };
}

export function busBar(parent, options = {}) {
  const { width = 0.3, thickness = 0.12, length = 1.6, position = [0, 0, 0], rotation = [0, 0, 0], copper = true } = options;
  const material = copper ? matCopperWire() : matBrushedSteel();
  const node = mesh(box(width, thickness, length, 0.01), material, { parent, position, rotation });
  node.name = 'bus';
  return { node, material };
}

export function terminalTagAnchor(parent, options = {}) {
  const anchor = new THREE.Object3D();
  anchor.position.set(...(options.position || [0, 0, 0]));
  parent.add(anchor);
  return anchor;
}
