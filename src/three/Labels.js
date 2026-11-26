import * as THREE from 'three';
import { el } from '../core/dom.js';

const TONE_RANK = { power: 5, coil: 4, aux: 3, nc: 3 };
const ROW_GAP = 4;
const COL_GAP = 7;
const DY_STEPS = [0, -1, 1, -2, 2, -3, 3, -4, 4];
const DX_STEPS = [0, -1, 1, -2, 2, -3, 3];


function candidateSteps() {
  const list = [];
  for (const dy of DY_STEPS) {
    for (const dx of DX_STEPS) list.push({ dy, dx, cost: dy * dy * 2 + dx * dx });
  }
  return list.sort((a, b) => a.cost - b.cost);
}

const CANDIDATES = candidateSteps();
const SHIFT_STEPS = [0, -1, 1, -2, 2, -3, 3];

export class LabelLayer {
  constructor(host, camera) {
    this.host = host;
    this.camera = camera;
    this.layer = el('div', { class: 'label-layer', dir: 'ltr' });
    host.append(this.layer);
    this.items = [];
    this.vector = new THREE.Vector3();
  }

  add(config) {
    const node = el('div', { class: `tag3d${config.tone ? ` is-${config.tone}` : ''}`, text: config.text });
    if (config.title) node.title = config.title;
    this.layer.append(node);
    const item = { ...config, node, visible: true, opacity: 1 };
    this.items.push(item);
    return item;
  }

  addMany(configs) {
    return configs.map((config) => this.add(config));
  }

  rankOf(item) {
    return TONE_RANK[item.tone] || 2;
  }

  project(item) {
    const anchor = item.object || item.position;
    if (anchor.isObject3D) anchor.getWorldPosition(this.vector);
    else this.vector.copy(anchor);
    this.vector.project(this.camera);
    return this.vector;
  }

  hide(item) {
    item.node.style.opacity = '0';
    item.node.style.visibility = 'hidden';
  }

  freeSpot(spot, taken, height) {
    for (const step of SHIFT_STEPS) {
      const y = spot.y + step * (spot.h + ROW_GAP);
      if (y - spot.h / 2 < 1 || y + spot.h / 2 > height - 1) continue;
      const clash = taken.some((other) => (
        Math.abs(other.y - y) < (other.h + spot.h) / 2 && Math.abs(other.x - spot.x) < (other.w + spot.w) / 2
      ));
      if (!clash) return { y, moved: step !== 0 };
    }
    return null;
  }

  update() {
    const width = this.host.clientWidth;
    const height = this.host.clientHeight;
    const spots = [];
    for (let index = 0; index < this.items.length; index += 1) {
      const item = this.items[index];
      if (!item.visible) {
        this.hide(item);
        continue;
      }
      const vector = this.project(item);
      if (vector.z > 1) {
        this.hide(item);
        continue;
      }
      spots.push({
        item,
        index,
        x: (vector.x * 0.5 + 0.5) * width,
        y: (-vector.y * 0.5 + 0.5) * height,
        w: item.node.offsetWidth || 26,
        h: item.node.offsetHeight || 18
      });
    }

    spots.sort((a, b) => this.rankOf(b.item) - this.rankOf(a.item) || a.index - b.index);

    const taken = [];
    for (const spot of spots) {
      const placed = this.freeSpot(spot, taken, height);
      if (!placed) {
        this.hide(spot.item);
        continue;
      }
      const { item } = spot;
      const className = `tag3d${item.tone ? ` is-${item.tone}` : ''}${placed.moved ? ' is-moved' : ''}`;
      if (item.className !== className) {
        item.className = className;
        item.node.className = className;
      }
      item.node.style.transform = `translate(-50%, -50%) translate(${spot.x.toFixed(1)}px, ${placed.y.toFixed(1)}px)`;
      item.node.style.visibility = 'visible';
      item.node.style.opacity = String(item.opacity);
      taken.push({ x: spot.x, y: placed.y, w: spot.w, h: spot.h });
    }
  }

  dispose() {
    if (this.layer.parentElement) this.layer.parentElement.removeChild(this.layer);
    this.items = [];
  }
}
