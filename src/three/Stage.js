import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { clamp } from '../core/dom.js';

const TRANSITION_TIME = 0.62;

class SelectionBracket {
  constructor(color) {
    this.geometry = new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1));
    this.material = new THREE.LineBasicMaterial({ color: new THREE.Color(color), transparent: true, opacity: 0.9, depthTest: false });
    this.line = new THREE.LineSegments(this.geometry, this.material);
    this.line.renderOrder = 900;
    this.line.visible = false;
    this.box = new THREE.Box3();
    this.size = new THREE.Vector3();
    this.center = new THREE.Vector3();
  }

  focus(object3d) {
    if (!object3d) {
      this.line.visible = false;
      return;
    }
    this.box.setFromObject(object3d);
    if (this.box.isEmpty()) {
      this.line.visible = false;
      return;
    }
    this.box.getSize(this.size);
    this.box.getCenter(this.center);
    this.line.position.copy(this.center);
    this.line.scale.set(
      Math.max(this.size.x, 0.08) + 0.08,
      Math.max(this.size.y, 0.08) + 0.08,
      Math.max(this.size.z, 0.08) + 0.08
    );
    this.line.visible = true;
  }

  setColor(hex) {
    this.material.color.set(hex);
  }

  dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}

export class Stage {
  constructor(host, options = {}) {
    this.host = host;
    this.options = options;
    this.updaters = [];
    this.pickables = [];
    this.parts = new Map();
    this.active = false;
    this.frame = 0;
    this.elapsed = 0;
    this.pointerInside = false;
    this.dragging = false;
    this.dragDistance = 0;
    this.model = null;
    this.explodeProvider = null;
    this.onHover = null;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.Fog(new THREE.Color('#e8f2fd'), 26, 60);
    this.camera = new THREE.PerspectiveCamera(36, 1, 0.05, 200);
    this.defaultView = {
      position: new THREE.Vector3(...(options.camera || [7.2, 4.6, 8.6])),
      target: new THREE.Vector3(...(options.target || [0, 0.2, 0]))
    };
    this.camera.position.copy(this.defaultView.position);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    host.append(this.renderer.domElement);

    this.world = new THREE.Group();
    this.scene.add(this.world);
    this.overlay = new THREE.Group();
    this.scene.add(this.overlay);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.075;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.8;
    this.controls.panSpeed = 0.7;
    this.controls.minDistance = options.minDistance || 2.2;
    this.controls.maxDistance = options.maxDistance || 28;
    this.controls.maxPolarAngle = Math.PI * 0.95;
    this.controls.target.copy(this.defaultView.target);

    this.presets = options.presets || [];
    this.transition = null;

    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.hovered = null;
    this.selected = null;
    this.hoverBracket = new SelectionBracket('#0284c7');
    this.selectBracket = new SelectionBracket('#d97706');
    this.overlay.add(this.hoverBracket.line, this.selectBracket.line);

    this.buildEnvironment();
    this.buildLights();
    this.buildGround();
    this.bindEvents();
    this.resize();
    this.renderer.setAnimationLoop(() => this.tick());
  }

  buildEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const room = new RoomEnvironment();
    this.envTexture = pmrem.fromScene(room, 0.04).texture;
    this.scene.environment = this.envTexture;
    this.scene.environmentIntensity = 0.6;
    pmrem.dispose();
    room.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      for (const material of [].concat(node.material || [])) if (material) material.dispose();
    });
  }

  buildLights() {
    this.scene.add(new THREE.AmbientLight(new THREE.Color('#e6f2ff'), 0.4));
    this.scene.add(new THREE.HemisphereLight(new THREE.Color('#ffffff'), new THREE.Color('#a7bcd1'), 0.6));

    this.keyLight = new THREE.DirectionalLight(new THREE.Color('#ffffff'), 2.3);
    this.keyLight.position.set(6.5, 11, 7.5);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.mapSize.set(2048, 2048);
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.024;
    Object.assign(this.keyLight.shadow.camera, { near: 1, far: 42, left: -13, right: 13, top: 13, bottom: -13 });
    this.keyLight.shadow.camera.updateProjectionMatrix();
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.fillLight = new THREE.DirectionalLight(new THREE.Color('#cfe8ff'), 0.7);
    this.fillLight.position.set(-8, 5.5, -6);
    this.scene.add(this.fillLight);

    this.copperLight = new THREE.PointLight(new THREE.Color('#d97706'), 24, 16, 2);
    this.copperLight.position.set(3.6, 1.9, 3.4);
    this.scene.add(this.copperLight);

    this.blueLight = new THREE.PointLight(new THREE.Color('#0284c7'), 20, 16, 2);
    this.blueLight.position.set(-3.8, 2.6, -2.8);
    this.scene.add(this.blueLight);

    this.arcLight = new THREE.PointLight(new THREE.Color('#bfdbfe'), 0, 8, 2);
    this.arcLight.position.set(0, 1.4, 1.4);
    this.scene.add(this.arcLight);
  }

  buildGround() {
    const ground = new THREE.Group();
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(11, 72),
      new THREE.MeshStandardMaterial({ color: new THREE.Color('#e5effb'), roughness: 0.93, metalness: 0.02 })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.receiveShadow = true;
    ground.add(disc);

    const ring = new THREE.Mesh(
      new THREE.RingGeometry(6.05, 6.2, 96),
      new THREE.MeshBasicMaterial({ color: new THREE.Color('#7dd3fc'), transparent: true, opacity: 0.55 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    ground.add(ring);

    const grid = new THREE.GridHelper(22, 44, new THREE.Color('#9fc6e8'), new THREE.Color('#dceaf9'));
    grid.material.transparent = true;
    grid.material.opacity = 0.4;
    grid.position.y = 0.005;
    ground.add(grid);

    this.scene.add(ground);
  }

  bindEvents() {
    const canvas = this.renderer.domElement;
    this.onResize = () => this.resize();
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.onResize);
      this.observer.observe(this.host);
    } else {
      window.addEventListener('resize', this.onResize);
    }

    this.onPointerMove = (event) => {
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.pointerInside = true;
      if (this.dragging) this.dragDistance += Math.abs(event.movementX || 0) + Math.abs(event.movementY || 0);
    };
    this.onPointerDown = (event) => {
      this.dragging = true;
      this.dragDistance = 0;
      const rect = canvas.getBoundingClientRect();
      this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    };
    this.onPointerUp = () => {
      if (!this.dragging) return;
      this.dragging = false;
      if (this.dragDistance > 7) return;
      const part = this.hitTest();
      if (this.onPick) this.onPick(part);
    };
    this.onPointerLeave = () => {
      this.pointerInside = false;
      this.dragging = false;
      this.setHovered(null);
    };

    canvas.addEventListener('pointermove', this.onPointerMove);
    canvas.addEventListener('pointerdown', this.onPointerDown);
    canvas.addEventListener('pointerup', this.onPointerUp);
    canvas.addEventListener('pointercancel', this.onPointerUp);
    canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.windowPointerUp = (event) => {
      if (event.target !== canvas) this.onPointerUp();
    };
    window.addEventListener('pointerup', this.windowPointerUp);
  }

  registerPart(part) {
    this.parts.set(part.id, part);
    if (part.pick === false) return;
    part.group.traverse((node) => {
      if (!node.isMesh) return;
      node.userData.partId = part.id;
      if (!this.pickables.includes(node)) this.pickables.push(node);
    });
  }

  hitTest() {
    if (!this.pickables.length) return null;
    this.raycaster.setFromCamera(this.pointer, this.camera);
    const hits = this.raycaster.intersectObjects(this.pickables, false);
    for (const hit of hits) {
      const id = hit.object.userData.partId;
      if (id && this.parts.has(id)) return this.parts.get(id);
    }
    return null;
  }

  setHovered(part) {
    if (this.hovered === part) return;
    this.hovered = part || null;
    this.renderer.domElement.style.cursor = part ? 'pointer' : 'grab';
    if (this.onHover) this.onHover(this.hovered);
    this.updateHoverBracket();
  }

  updateHoverBracket() {
    if (!this.hovered || (this.selected && this.selected.id === this.hovered.id)) {
      this.hoverBracket.line.visible = false;
      return;
    }
    this.hoverBracket.focus(this.hovered.group);
  }

  setSelected(part) {
    this.selected = part || null;
    if (part) {
      this.selectBracket.focus(part.group);
      this.selectBracket.setColor(part.accent || '#d97706');
    } else {
      this.selectBracket.line.visible = false;
    }
    this.updateHoverBracket();
  }

  goToPreset(index) {
    const preset = this.presets[index];
    if (!preset) return;
    const offset = preset.id === 'exploded' && this.explodeProvider ? this.explodeProvider() : 0;
    const position = preset.position instanceof THREE.Vector3
      ? preset.position.clone()
      : new THREE.Vector3(...preset.position).addScaledVector(new THREE.Vector3(0.42, 0.5, 0.78).normalize(), offset * 2.4);
    this.animateTo(position, new THREE.Vector3(...(preset.target || this.defaultView.target.toArray())));
  }

  resetView() {
    this.animateTo(this.defaultView.position, this.defaultView.target);
  }

  animateTo(position, target) {
    this.transition = {
      fromPosition: this.camera.position.clone(),
      fromTarget: this.controls.target.clone(),
      toPosition: position.clone(),
      toTarget: target.clone(),
      t: 0
    };
  }

  addUpdater(fn) {
    this.updaters.push(fn);
    return () => {
      const index = this.updaters.indexOf(fn);
      if (index >= 0) this.updaters.splice(index, 1);
    };
  }

  frameDistance(size, forward, focus, scale) {
    const vertical = THREE.MathUtils.degToRad(this.camera.fov);
    const horizontal = 2 * Math.atan(Math.tan(vertical / 2) * this.camera.aspect);
    const right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), forward);
    if (right.lengthSq() < 1e-6) right.set(1, 0, 0);
    right.normalize();
    const up = new THREE.Vector3().crossVectors(forward, right).normalize();
    const tanX = Math.tan(horizontal / 2);
    const tanY = Math.tan(vertical / 2);
    const corner = new THREE.Vector3();
    let distance = 0;
    for (let index = 0; index < 8; index += 1) {
      corner.set(
        ((index & 1 ? 1 : -1) * size.x) / 2 - focus.x,
        ((index & 2 ? 1 : -1) * size.y) / 2 - focus.y,
        ((index & 4 ? 1 : -1) * size.z) / 2 - focus.z
      );
      const toward = corner.dot(forward);
      distance = Math.max(
        distance,
        toward + Math.abs(corner.dot(right)) / tanX,
        toward + Math.abs(corner.dot(up)) / tanY
      );
    }
    return clamp(distance * scale, this.controls.minDistance + 0.4, this.controls.maxDistance);
  }

  fit(object3d, distanceScale = 1.14) {
    const bounds = new THREE.Box3().setFromObject(object3d);
    if (bounds.isEmpty()) return;
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    const view = new THREE.Vector3(0.62, 0.42, 1).normalize();
    const distance = this.frameDistance(size, view, new THREE.Vector3(), distanceScale);
    this.defaultView.target.copy(center);
    this.defaultView.position.copy(center).addScaledVector(view, distance);
    this.controls.target.copy(center);
    this.camera.position.copy(this.defaultView.position);
    for (const preset of this.presets) {
      if (preset.position instanceof THREE.Vector3) continue;
      const forward = new THREE.Vector3(...preset.position).normalize();
      const focus = preset.target ? new THREE.Vector3(...preset.target) : new THREE.Vector3();
      const span = this.frameDistance(size, forward, focus, distanceScale * (preset.zoom || 1));
      preset.position = [center.x + forward.x * span, center.y + forward.y * span, center.z + forward.z * span];
      preset.target = [center.x + focus.x, center.y + focus.y, center.z + focus.z];
    }
  }

  resize() {
    const width = Math.max(1, this.host.clientWidth);
    const height = Math.max(1, this.host.clientHeight);
    this.renderer.setSize(width, height, false);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
  }

  tick() {
    if (!this.active) return;
    const delta = this.clockDelta();
    this.elapsed += delta;
    this.frame += 1;

    if (this.transition) {
      this.transition.t = Math.min(1, this.transition.t + delta / TRANSITION_TIME);
      const eased = 1 - Math.pow(1 - this.transition.t, 3);
      this.camera.position.lerpVectors(this.transition.fromPosition, this.transition.toPosition, eased);
      this.controls.target.lerpVectors(this.transition.fromTarget, this.transition.toTarget, eased);
      if (this.transition.t >= 1) this.transition = null;
    }

    for (const fn of this.updaters.slice()) fn(delta, this.elapsed);

    if (this.pointerInside && !this.dragging && this.frame % 2 === 0) this.setHovered(this.hitTest());
    if (this.frame % 3 === 0 && this.model) {
      if (this.selected) this.selectBracket.focus(this.model.part(this.selected.id)?.group || null);
      this.updateHoverBracket();
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }

  clockDelta() {
    const now = performance.now() / 1000;
    const delta = this.lastTime ? Math.min(0.05, now - this.lastTime) : 0.016;
    this.lastTime = now;
    return delta;
  }

  setActive(on) {
    this.active = Boolean(on);
    if (this.active) {
      this.lastTime = performance.now() / 1000;
      this.resize();
    }
  }

  setAutoRotate(on, speed = 0.7) {
    this.controls.autoRotate = Boolean(on);
    this.controls.autoRotateSpeed = speed;
  }

  dispose() {
    this.active = false;
    this.renderer.setAnimationLoop(null);
    this.updaters = [];
    this.controls.dispose();
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('pointermove', this.onPointerMove);
    canvas.removeEventListener('pointerdown', this.onPointerDown);
    canvas.removeEventListener('pointerup', this.onPointerUp);
    canvas.removeEventListener('pointercancel', this.onPointerUp);
    canvas.removeEventListener('pointerleave', this.onPointerLeave);
    window.removeEventListener('pointerup', this.windowPointerUp);
    if (this.observer) this.observer.disconnect();
    else window.removeEventListener('resize', this.onResize);
    this.hoverBracket.dispose();
    this.selectBracket.dispose();
    if (this.envTexture) this.envTexture.dispose();
    this.scene.traverse((node) => {
      if (node.geometry) node.geometry.dispose();
      for (const material of [].concat(node.material || [])) {
        if (!material) continue;
        for (const value of Object.values(material)) if (value && value.isTexture) value.dispose();
        material.dispose();
      }
    });
    this.scene.clear();
    this.renderer.dispose();
    if (canvas.parentElement) canvas.parentElement.removeChild(canvas);
  }
}
