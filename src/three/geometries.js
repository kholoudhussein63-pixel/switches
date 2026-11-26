import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function box(w, h, d, radius = 0) {
  if (radius > 0) return new RoundedBoxGeometry(w, h, d, 3, Math.min(radius, Math.min(w, h, d) / 2.02));
  return new THREE.BoxGeometry(w, h, d);
}

export function cylinder(rTop, rBottom, h, segments = 26) {
  return new THREE.CylinderGeometry(rTop, rBottom, h, segments);
}

export function hexRadius(acrossFlat) {
  return acrossFlat / Math.sqrt(3);
}

export function nutGeometry(acrossFlat, height) {
  return new THREE.CylinderGeometry(hexRadius(acrossFlat), hexRadius(acrossFlat), height, 6);
}

export function helixPoints({ radius, height, turns, samplesPerTurn = 24, phase = 0 }) {
  const total = Math.max(2, Math.round(turns * samplesPerTurn));
  const points = [];
  for (let i = 0; i <= total; i += 1) {
    const t = i / total;
    const angle = phase + t * turns * Math.PI * 2;
    points.push(new THREE.Vector3(Math.cos(angle) * radius, (t - 0.5) * height, Math.sin(angle) * radius));
  }
  return points;
}

export function helixCurve(options) {
  return new THREE.CatmullRomCurve3(helixPoints(options), false, 'catmullrom', 0.02);
}

export function springGeometry({ radius, height, turns, wire }) {
  return new THREE.TubeGeometry(helixCurve({ radius, height, turns, samplesPerTurn: 22 }), turns * 22, wire, 9, false);
}

export function coilGeometry({ radius, height, turns, wire }) {
  const curve = helixCurve({ radius, height, turns, samplesPerTurn: 30 });
  return new THREE.TubeGeometry(curve, Math.round(turns * 30), wire, 10, false);
}

export function terminalBlock({ width = 0.62, height = 0.5, depth = 0.72, screw = 0.19 }) {
  const group = new THREE.Group();
  const body = new THREE.Mesh(box(width, height, depth, 0.06), null);
  body.name = 'block';
  group.add(body);
  const screwHead = new THREE.Mesh(cylinder(screw, screw, 0.1, 20), null);
  screwHead.name = 'screw';
  screwHead.position.set(0, height / 2 + 0.04, 0);
  group.add(screwHead);
  const slot = new THREE.Mesh(box(screw * 1.5, 0.03, screw * 0.42, 0), null);
  slot.name = 'slot';
  slot.position.set(0, height / 2 + 0.095, 0);
  group.add(slot);
  return group;
}

export function plateStack({ width, height, depth, count, gap, material }) {
  const group = new THREE.Group();
  for (let i = 0; i < count; i += 1) {
    const plate = new THREE.Mesh(box(width, 0.055, depth, 0.01), material);
    plate.position.y = (i - (count - 1) / 2) * gap;
    plate.castShadow = true;
    group.add(plate);
  }
  return group;
}

export function eCoreGeometry({ width, height, depth, legRatio = 0.3 }) {
  const group = new THREE.Group();
  const yoke = new THREE.Mesh(box(width, height * legRatio, depth, 0.02));
  yoke.position.y = -height / 2 + (height * legRatio) / 2;
  group.add(yoke);
  const legCount = 3;
  for (let i = 0; i < legCount; i += 1) {
    const leg = new THREE.Mesh(box(width / legCount * 0.82, height * (1 - legRatio * 1.6), depth * 0.92, 0.015));
    leg.position.x = (i - 1) * (width / legCount);
    leg.position.y = -height / 2 + (height * legRatio) + (height * (1 - legRatio * 1.6)) / 2;
    group.add(leg);
  }
  return group;
}

export function curvePath(points) {
  return new THREE.CatmullRomCurve3(points.map(([x, y, z]) => new THREE.Vector3(x, y, z)), false, 'catmullrom', 0.35);
}

export function wireGeometry(curve, radius = 0.055) {
  return new THREE.TubeGeometry(curve, Math.max(24, Math.round(curve.getLength() * 34)), radius, 10, false);
}
