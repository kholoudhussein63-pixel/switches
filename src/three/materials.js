import * as THREE from 'three';

export const PALETTE = {
  steel: '#8d99ab',
  steelDark: '#5b6672',
  brushed: '#64748b',
  chrome: '#d7dee6',
  copper: '#c2701a',
  copperBright: '#e08b26',
  brass: '#c9a227',
  silver: '#e6ecf3',
  bakelite: '#232a33',
  plasticDark: '#333f4d',
  housingGrey: '#b7c3d0',
  ivory: '#eef2f6',
  red: '#dc2626',
  green: '#16a34a',
  blue: '#0284c7',
  amber: '#d97706',
  yellow: '#eab308',
  iron: '#7b8794',
  ironDark: '#4b5563',
  wire: '#1e293b',
  label: '#f8fafc'
};

function std(color, params = {}) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    metalness: params.metalness ?? 0.2,
    roughness: params.roughness ?? 0.6,
    envMapIntensity: params.envMapIntensity ?? 0.85,
    transparent: params.transparent ?? false,
    opacity: params.opacity ?? 1,
    side: params.side ?? THREE.FrontSide,
    ...params.extra
  });
}

export function matBrushedSteel() {
  return std(PALETTE.steel, { metalness: 0.92, roughness: 0.34, envMapIntensity: 1.05 });
}

export function matDarkSteel() {
  return std(PALETTE.steelDark, { metalness: 0.85, roughness: 0.45 });
}

export function matChrome() {
  return std(PALETTE.chrome, { metalness: 1, roughness: 0.14, envMapIntensity: 1.3 });
}

export function matSilverContact() {
  return std(PALETTE.silver, { metalness: 1, roughness: 0.2, envMapIntensity: 1.2 });
}

export function matCopper() {
  return std(PALETTE.copper, { metalness: 1, roughness: 0.3, envMapIntensity: 1.1 });
}

export function matCopperWire() {
  return std(PALETTE.copperBright, { metalness: 0.95, roughness: 0.38 });
}

export function matBrass() {
  return std(PALETTE.brass, { metalness: 0.95, roughness: 0.28 });
}

export function matBakelite() {
  return std(PALETTE.bakelite, { metalness: 0.05, roughness: 0.55 });
}

export function matHousing() {
  return std(PALETTE.housingGrey, { metalness: 0.1, roughness: 0.62 });
}

export function matIvory() {
  return std(PALETTE.ivory, { metalness: 0.05, roughness: 0.68 });
}

export function matIronCore() {
  const material = std(PALETTE.iron, { metalness: 0.78, roughness: 0.52 });
  return material;
}

export function matIronLaminate() {
  return std(PALETTE.ironDark, { metalness: 0.82, roughness: 0.44 });
}

export function matColor(name) {
  const map = {
    red: PALETTE.red,
    green: PALETTE.green,
    blue: PALETTE.blue,
    amber: PALETTE.amber,
    yellow: PALETTE.yellow,
    slate: PALETTE.brushed,
    ink: PALETTE.wire
  };
  return std(map[name] || name, { metalness: 0.12, roughness: 0.48 });
}

export function matGloss(name) {
  const material = matColor(name);
  material.metalness = 0.25;
  material.roughness = 0.22;
  material.envMapIntensity = 1.2;
  return material;
}

export function matGlass(tint = '#cfe8ff', opacity = 0.24) {
  return new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(tint),
    metalness: 0,
    roughness: 0.08,
    transmission: 0.72,
    thickness: 0.6,
    transparent: true,
    opacity,
    envMapIntensity: 1.4,
    side: THREE.DoubleSide
  });
}

export function matGlow(color, intensity = 1.6) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color(color),
    emissive: new THREE.Color(color),
    emissiveIntensity: intensity,
    metalness: 0.1,
    roughness: 0.5
  });
}

export function matLamp(color = PALETTE.green) {
  return new THREE.MeshStandardMaterial({
    color: new THREE.Color('#e8f3ea'),
    emissive: new THREE.Color(color),
    emissiveIntensity: 0.05,
    metalness: 0.1,
    roughness: 0.25,
    transparent: true,
    opacity: 0.92
  });
}

export function cloneWith(mat) {
  return mat.clone();
}
