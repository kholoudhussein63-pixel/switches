import { el, clamp } from '../core/dom.js';

const WIDE_KEY = 'deck.viewer.split';
const STACK_KEY = 'deck.viewer.stack';
const WIDE = '(min-width: 1181px)';
const MIN_VIEWER = 280;
const MIN_TEXT = 220;
const STACK_FLOOR = 300;

function readRatio(key, fallback) {
  const raw = Number(window.localStorage.getItem(key));
  return Number.isFinite(raw) && raw >= 20 && raw <= 92 ? raw : fallback;
}

export class SplitLayout {
  constructor(body, viewport) {
    this.body = body;
    this.viewport = viewport;
    this.applyTimer = 0;
    this.retryFrame = 0;
    const slide = body.parentElement;
    this.wide = window.matchMedia(WIDE).matches;
    this.ratios = {
      wide: readRatio(WIDE_KEY, 60),
      stack: readRatio(STACK_KEY, 86)
    };
    this.immersive = false;

    this.handle = el('div', {
      class: 'split-handle',
      attrs: {
        role: 'separator',
        tabindex: '0',
        'aria-label': 'حجم شاشة العرض — اسحب أو استخدم الأسهم',
        'aria-orientation': 'vertical'
      }
    }, [el('i'), el('span', { class: 'split-grip', text: '⋮' })]);

    this.stage = body.children[0];
    this.text = body.children[1];
    body.append(this.handle);
    body.classList.add('has-split');

    this.onDragMove = (event) => {
      if (!this.dragging) return;
      event.preventDefault();
      const move = this.wide ? event.clientX - this.start : event.clientY - this.start;
      const span = this.wide ? this.bodyRect.width : (this.dragSpan || this.slideRect.height);
      if (!span) return;
      this.setRatio(this.startRatio + (move / span) * 100);
    };
    this.onDragEnd = () => {
      if (!this.dragging) return;
      this.dragging = false;
      this.handle.classList.remove('is-dragging');
      document.body.classList.remove('is-resizing-split');
    };
    this.handle.addEventListener('pointerdown', (event) => this.onDragStart(event));
    this.handle.addEventListener('dblclick', () => this.setRatio(this.wide ? 60 : 86));
    this.handle.addEventListener('keydown', (event) => this.onKey(event));
    window.addEventListener('pointermove', this.onDragMove);
    window.addEventListener('pointerup', this.onDragEnd);
    window.addEventListener('pointercancel', this.onDragEnd);
    window.addEventListener('resize', () => this.apply());

    this.media = window.matchMedia(WIDE);
    if (this.media.addEventListener) this.media.addEventListener('change', (event) => {
      this.wide = event.matches;
      this.apply();
    });

    if (window.ResizeObserver) {
      this.observer = new ResizeObserver(() => this.scheduleApply());
      this.observer.observe(slide);
      const head = slide.querySelector('.slide-head');
      if (head) this.observer.observe(head);
      if (viewport.controlsBar) this.observer.observe(viewport.controlsBar);
    }

    this.apply();
  }

  scheduleApply() {
    if (this.applyTimer) return;
    this.applyTimer = window.setTimeout(() => {
      this.applyTimer = 0;
      this.apply();
    }, 0);
  }

  onDragStart(event) {
    event.preventDefault();
    this.dragging = true;
    this.start = this.wide ? event.clientX : event.clientY;
    this.startRatio = this.ratio;
    this.bodyRect = this.body.getBoundingClientRect();
    this.slideRect = this.body.parentElement.getBoundingClientRect();
    this.dragSpan = this.wide ? this.bodyRect.width : this.availableHeight();
    this.handle.classList.add('is-dragging');
    document.body.classList.add('is-resizing-split');
    if (event.pointerId >= 0 && this.handle.setPointerCapture) {
      try {
        this.handle.setPointerCapture(event.pointerId);
      } catch (error) {
        this.dragging = true;
      }
    }
  }

  onKey(event) {
    const step = event.shiftKey ? 8 : 3;
    if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
      event.preventDefault();
      this.setRatio(this.ratio - step);
    }
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
      event.preventDefault();
      this.setRatio(this.ratio + step);
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      this.toggleImmersive();
    }
  }

  get ratio() {
    return this.wide ? this.ratios.wide : this.ratios.stack;
  }

  clampRatio(ratio) {
    if (!this.wide) return clamp(ratio, 24, 92);
    const width = this.body.getBoundingClientRect().width || window.innerWidth;
    const min = (MIN_VIEWER / width) * 100;
    const max = 100 - (MIN_TEXT / width) * 100;
    return clamp(ratio, min, max);
  }

  setRatio(ratio) {
    const next = this.clampRatio(ratio);
    if (this.wide) this.ratios.wide = next;
    else this.ratios.stack = next;
    window.localStorage.setItem(this.wide ? WIDE_KEY : STACK_KEY, String(Math.round(next)));
    this.apply();
  }

  nudge(percent) {
    if (this.immersive) this.setImmersive(false);
    this.setRatio(this.ratio + percent);
  }

  toggleImmersive() {
    this.setImmersive(!this.immersive);
  }

  setImmersive(on) {
    this.immersive = Boolean(on);
    this.body.classList.toggle('is-immersive', this.immersive);
    this.body.parentElement.classList.toggle('is-immersive', this.immersive);
    if (this.viewport.node) this.viewport.node.classList.toggle('is-immersive', this.immersive);
    this.viewport.setImmersive(this.immersive);
    this.apply();
  }

  intrinsicHeight() {
    const bar = this.viewport.viewerBar ? this.viewport.viewerBar.offsetHeight : 0;
    const presets = this.viewport.presetsBox ? this.viewport.presetsBox.offsetHeight : 0;
    const controls = this.viewport.controlsBar ? this.viewport.controlsBar.scrollHeight : 0;
    if (!bar && !controls) return STACK_FLOOR;
    return clamp(bar + presets + 9 + Math.min(controls, 200) + 160, STACK_FLOOR, 520);
  }

  availableHeight() {
    const slide = this.body.parentElement;
    if (!slide || !this.body.isConnected) return 0;
    const slideRect = slide.getBoundingClientRect();
    if (!slideRect.height) return 0;
    const bodyRect = this.body.getBoundingClientRect();
    const padBottom = parseFloat(window.getComputedStyle(slide).paddingBottom) || 0;
    const top = Math.max(bodyRect.top, slideRect.top);
    return Math.max(STACK_FLOOR, slideRect.bottom - padBottom - top);
  }

  retry() {
    if (this.retryFrame) return;
    this.retryFrame = window.requestAnimationFrame(() => {
      this.retryFrame = 0;
      this.apply();
    });
  }

  apply() {
    if (this.immersive) {
      this.body.style.gridTemplateColumns = '';
      this.body.style.gridTemplateRows = '';
      this.viewport.node.style.height = '';
      this.handle.setAttribute('aria-disabled', 'true');
      return;
    }
    this.handle.removeAttribute('aria-disabled');
    if (this.wide) {
      this.body.style.gridTemplateRows = '';
      this.body.style.gridTemplateColumns = `minmax(${MIN_VIEWER}px, ${this.ratio}%) 12px minmax(${MIN_TEXT}px, 1fr)`;
      this.viewport.node.style.height = '';
      this.handle.setAttribute('aria-orientation', 'vertical');
      this.handle.classList.toggle('is-vertical', true);
      this.handle.classList.toggle('is-horizontal', false);
      this.handle.lastChild.textContent = '⋮';
      return;
    }
    this.body.style.gridTemplateColumns = '';
    this.body.style.gridTemplateRows = '';
    const available = this.availableHeight();
    if (!available) {
      this.viewport.node.style.height = '';
      this.retry();
    } else {
      const floor = this.intrinsicHeight();
      const max = Math.max(available, floor);
      this.viewport.node.style.height = `${Math.round(clamp((available * this.ratio) / 100, floor, max))}px`;
    }
    this.handle.setAttribute('aria-orientation', 'horizontal');
    this.handle.classList.toggle('is-vertical', false);
    this.handle.classList.toggle('is-horizontal', true);
    this.handle.lastChild.textContent = '⋯';
  }
}
