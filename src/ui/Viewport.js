import { el, clear } from '../core/dom.js';
import { Stage } from '../three/Stage.js';
import { LabelLayer } from '../three/Labels.js';
import { renderControl } from './controls.js';

const SYNC_INTERVAL = 0.07;

function readoutRow(readout) {
  const value = el('b', { dir: 'ltr', text: String(readout.value) });
  const node = el('div', { class: `readout${readout.tone ? ` is-${readout.tone}` : ''}` }, [el('span', { text: `${readout.label} ` }), value]);
  let bar = null;
  if (readout.bar !== undefined) {
    bar = el('i');
    node.append(el('div', { class: `meter${readout.barTone ? ` is-${readout.barTone}` : ''}` }, [bar]));
  }
  return { node, value, bar };
}

function stateCell(state) {
  const value = el('span', { class: 'v', dir: 'ltr', text: state.value });
  const node = el('div', { class: `state-cell ${state.tone || ''}` }, [el('span', { class: 'k', text: state.code }), value]);
  return { node, value };
}

export class Viewport {
  constructor(options = {}) {
    this.options = options;
    this.model = null;
    this.stage = null;
    this.labels = null;
    this.activePreset = 0;
    this.syncTimer = SYNC_INTERVAL;
    this.explodeSnap = -1;
    this.readoutRefs = [];
    this.stateRefs = [];
    this.controlNodes = [];
    this.labelItems = [];
    this.split = null;

    this.canvasHost = el('div', { class: 'canvas-host' });
    this.frame = el('div', { class: 'viewport-frame' });

    this.badge = el('span', { class: 'badge', attrs: { 'data-tone': 'open' } }, [
      el('span', { class: 'pulse' }),
      el('span', { class: 'badge-text', dir: 'ltr', text: 'IDLE' })
    ]);
    this.badgeText = this.badge.lastChild;
    this.hudChip = el('span', { class: 'hud-chip', text: options.caption || '' });
    this.partChip = el('span', { class: 'hud-chip is-part', text: 'click a part' });
    this.barStart = el('div', { class: 'bar-group is-start' }, [this.badge, this.hudChip, this.partChip]);

    this.viewletBar = el('div', { class: 'viewlets' });
    this.presetButtons = (options.presets || []).map((preset, index) => {
      const button = el('button', {
        text: preset.label,
        attrs: { type: 'button', title: preset.hint || preset.label },
        on: { click: () => this.setPreset(index) }
      });
      this.viewletBar.append(button);
      return button;
    });

    this.resetLabel = el('span', { class: 'btn-label', text: 'Reset View' });
    this.resetButton = el('button', {
      class: 'btn is-mini',
      attrs: { type: 'button', title: 'إعادة الكاميرا — R' },
      on: { click: () => this.stage && this.stage.resetView() }
    }, [el('span', { class: 'btn-icon', text: '⟲' }), this.resetLabel]);
    this.shrinkButton = el('button', {
      class: 'btn is-mini is-icon',
      text: '−',
      attrs: { type: 'button', 'aria-label': 'تصغير شاشة العرض', title: 'تصغير شاشة العرض (−)' },
      on: { click: () => this.split && this.split.nudge(-6) }
    });
    this.growButton = el('button', {
      class: 'btn is-mini is-icon',
      text: '+',
      attrs: { type: 'button', 'aria-label': 'تكبير شاشة العرض', title: 'تكبير شاشة العرض (+)' },
      on: { click: () => this.split && this.split.nudge(6) }
    });
    this.expandLabel = el('span', { class: 'btn-label', text: 'توسيع' });
    this.expandButton = el('button', {
      class: 'btn is-mini',
      attrs: { type: 'button', title: 'إملأ الشريحة بالمجسم — V' },
      on: { click: () => this.split && this.split.toggleImmersive() }
    }, [this.expandLabel]);
    this.dataLabel = el('span', { class: 'btn-label', text: 'القراءات' });
    this.dataButton = el('button', {
      class: 'btn is-mini is-on',
      attrs: { type: 'button', title: 'إظهار/إخفاء لوحة القراءات اللحظية' },
      on: { click: () => this.toggleDataPanel() }
    }, [this.dataLabel]);
    this.barActions = el('div', { class: 'bar-group is-actions' }, [
      this.resetButton,
      el('div', { class: 'size-cluster' }, [this.shrinkButton, this.growButton]),
      this.expandButton,
      this.dataButton
    ]);
    this.viewerBar = el('div', { class: 'viewer-bar' }, [this.barStart, this.barActions]);
    this.presetsBox = el('div', { class: 'presets-strip' }, [this.viewletBar]);

    this.readoutBox = el('div', { style: { display: 'grid', gap: '5px' } });
    this.stateGrid = el('div', { class: 'state-grid' });
    this.stateColumn = el('div', { class: 'live-state' }, [this.readoutBox, this.stateGrid]);
    this.controlsBar = el('div', { class: 'controls' });

    this.stageBox = el('div', { class: 'viewer-stage' }, [this.canvasHost, this.frame, this.stateColumn]);

    this.node = el('div', { class: 'viewport' }, [this.viewerBar, this.stageBox, this.presetsBox, this.controlsBar]);
  }

  toggleDataPanel() {
    const hidden = this.stateColumn.classList.toggle('is-hidden');
    this.dataButton.classList.toggle('is-on', !hidden);
    if (this.stage) this.stage.resize();
  }

  setImmersive(on) {
    this.expandButton.classList.toggle('is-on', Boolean(on));
    this.expandLabel.textContent = on ? 'تصغير' : 'توسيع';
  }

  createStage() {
    const presets = (this.options.presets || []).map((preset) => ({
      ...preset,
      position: [...preset.position],
      target: preset.target ? [...preset.target] : null
    }));
    return new Stage(this.canvasHost, {
      presets,
      camera: this.options.camera,
      target: this.options.target,
      minDistance: this.options.minDistance,
      maxDistance: this.options.maxDistance
    });
  }

  attach(modelFactory) {
    this.stage = this.createStage();
    this.model = modelFactory(this.stage);
    this.stage.fit(this.model.root, this.options.distanceScale || 1.18);
    this.model.onSelect = (part) => {
      if (this.options.onSelect) this.options.onSelect(part, this.model);
      this.partChip.textContent = part ? `selected · ${part.en}` : 'click a part';
    };
    this.stage.onPick = (part) => {
      if (!part) {
        this.model.select(null);
        return;
      }
      this.model.select(this.model.selected && this.model.selected.id === part.id ? null : part.id);
    };
    this.buildControls();
    this.bindLabels();
    if (this.options.autoRotate) this.stage.setAutoRotate(true, this.options.autoRotateSpeed || 0.7);
    this.setPreset(this.options.initialPreset || 0);
    this.stage.addUpdater((dt, elapsed) => {
      this.model.update(dt, elapsed);
      for (const flow of this.model.flows) flow.update(dt);
      for (const flash of this.model.flashes) flash.update(dt);
      if (this.model.postUpdate) this.model.postUpdate(dt, elapsed);
      if (this.refresh(dt)) this.labels.update();
    });
    return this.stage;
  }

  buildControls() {
    const model = this.model;
    const stateRow = el('div', { class: 'controls-row' });
    this.controlNodes = [];
    for (const spec of model.controls()) {
      const built = renderControl(spec);
      if (!built) continue;
      this.controlNodes.push(built);
      stateRow.append(built.node);
    }
    this.controlsBar.append(stateRow);

    this.explodeToggle = el('button', {
      class: 'btn',
      text: 'فك / تركيب',
      attrs: { type: 'button', title: 'Disassemble / Assemble' },
      on: { click: () => { model.toggleExplode(); } }
    });
    this.explodeSlider = el('input', {
      attrs: { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'Separation' },
      on: { input: () => model.setExplode(Number(this.explodeSlider.value) / 100) }
    });
    this.explodeValue = el('span', { class: 'slider-value', text: '0%' });
    this.isolateBox = el('input', {
      attrs: { type: 'checkbox' },
      on: { change: () => model.setIsolate(this.isolateBox.checked) }
    });
    this.controlsBar.append(el('div', { class: 'controls-row' }, [
      el('span', { class: 'controls-label', text: 'فك / تركيب (Disassemble / Assemble)' }),
      this.explodeToggle,
      el('div', { class: 'slider-wrap' }, [this.explodeSlider, this.explodeValue]),
      el('label', { class: 'switch-line' }, [this.isolateBox, el('span', { text: 'عزل المحدد (Isolate)' })])
    ]));

    if (this.options.ghost) {
      this.ghostSlider = el('input', {
        attrs: { type: 'range', min: 0, max: 100, step: 1, value: 0, 'aria-label': 'X-ray housing' },
        on: { input: () => model.setGhost(Number(this.ghostSlider.value) / 100) }
      });
      this.ghostValue = el('span', { class: 'slider-value', text: '0%' });
      this.controlsBar.append(el('div', { class: 'controls-row' }, [
        el('span', { class: 'controls-label', text: 'غلاف شفاف (X-Ray)' }),
        el('div', { class: 'slider-wrap' }, [this.ghostSlider, this.ghostValue])
      ]));
    }
  }

  bindLabels() {
    this.labels = new LabelLayer(this.canvasHost, this.stage.camera);
    const specs = this.model.labelSpecs().map((spec) => ({
      ...spec,
      object: typeof spec.object === 'string' ? this.model.tagObject(spec.object) : spec.object
    }));
    this.labelItems = this.labels.addMany(specs);
    for (const item of this.labelItems) {
      if (item.forPart) {
        const part = this.model.part(item.forPart);
        if (part) item.object = part.group;
      }
      if (!item.object && !item.position) item.object = this.model.root;
    }
  }

  setPreset(index) {
    this.activePreset = index;
    if (this.stage) this.stage.goToPreset(index);
    this.presetButtons.forEach((button, position) => button.classList.toggle('is-on', position === index));
  }

  syncExplodeUi() {
    const percent = Math.round(this.model.explodeTarget * 100);
    if (percent === this.explodeSnap) return;
    this.explodeSnap = percent;
    this.explodeSlider.value = String(percent);
    this.explodeValue.textContent = `${percent}%`;
    this.explodeToggle.classList.toggle('is-on', percent > 45);
    this.explodeToggle.textContent = percent > 45 ? 'تركيب (Assemble)' : 'فك (Disassemble)';
  }

  syncLabels() {
    for (const item of this.labelItems) {
      if (item.enabledBy) {
        item.visible = Boolean(item.enabledBy(this.model));
        if (item.toneOverride) item.tone = item.toneOverride(this.model);
      } else if (item.requiredExplode !== undefined) {
        item.visible = this.model.explode >= item.requiredExplode;
      }
    }
  }

  syncStateUi() {
    const status = this.model.status();
    this.badgeText.textContent = status.text;
    this.badge.setAttribute('data-tone', status.tone);

    const readouts = this.model.readouts();
    if (readouts.length !== this.readoutRefs.length) {
      clear(this.readoutBox);
      this.readoutRefs = readouts.map((readout) => {
        const row = readoutRow(readout);
        this.readoutBox.append(row.node);
        return row;
      });
    }
    readouts.forEach((readout, index) => {
      const row = this.readoutRefs[index];
      if (row.value.textContent !== String(readout.value)) row.value.textContent = String(readout.value);
      if (row.bar) row.bar.style.width = `${Math.round((readout.bar ?? 0) * 100)}%`;
      const toneClass = readout.tone ? `readout is-${readout.tone}` : 'readout';
      if (row.node.className !== toneClass) row.node.className = toneClass;
    });

    const states = this.model.states();
    if (states.length !== this.stateRefs.length) {
      clear(this.stateGrid);
      this.stateRefs = states.map((state) => {
        const cell = stateCell(state);
        this.stateGrid.append(cell.node);
        return cell;
      });
    }
    states.forEach((state, index) => {
      const cell = this.stateRefs[index];
      if (cell.value.textContent !== state.value) cell.value.textContent = state.value;
      const className = `state-cell ${state.tone || ''}`;
      if (cell.node.className !== className) cell.node.className = className;
    });

    const empty = !readouts.length && !states.length;
    this.stateColumn.style.display = empty ? 'none' : '';
    this.dataButton.disabled = empty;
    this.dataButton.classList.toggle('is-on', !empty && !this.stateColumn.classList.contains('is-hidden'));
  }

  refresh(dt) {
    this.syncTimer += dt;
    if (this.syncTimer < SYNC_INTERVAL) return false;
    this.syncTimer = 0;
    this.syncExplodeUi();
    this.syncLabels();
    this.syncStateUi();
    for (const control of this.controlNodes) control.sync();
    if (this.ghostValue) this.ghostValue.textContent = `${Math.round(this.model.ghostTarget * 100)}%`;
    return true;
  }

  setActive(on) {
    if (!this.stage) return;
    this.stage.setActive(on);
    if (on) this.refresh(1);
  }

  dispose() {
    if (this.labels) this.labels.dispose();
    if (this.stage) this.stage.dispose();
    this.stage = null;
    this.model = null;
    clear(this.controlsBar);
    clear(this.readoutBox);
    clear(this.stateGrid);
    this.readoutRefs = [];
    this.stateRefs = [];
    this.controlNodes = [];
    this.labelItems = [];
  }
}
