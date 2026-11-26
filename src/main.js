import { PROJECT, SLIDES } from './data/content.js';
import { Topbar } from './ui/Topbar.js';
import { Statusbar } from './ui/Statusbar.js';
import { buildSlides } from './slides/registry.js';

const app = document.getElementById('app');
const deck = document.getElementById('deck');
const boot = document.getElementById('boot');
const bootFill = document.getElementById('bootFill');
const bootText = boot.querySelector('.boot-text');
const topbarHost = document.getElementById('topbar');
const statusbarHost = document.getElementById('statusbar');

const CHROME_EDGE = 92;

function hasWebGL() {
  try {
    const probe = document.createElement('canvas');
    return Boolean(window.WebGLRenderingContext && (probe.getContext('webgl2') || probe.getContext('webgl')));
  } catch (error) {
    return false;
  }
}

function bootStep(percent, text) {
  bootFill.style.width = `${percent}%`;
  if (text) bootText.textContent = text;
}

function startDeck() {
  const glSupported = hasWebGL();

  if (!glSupported) {
    const notice = document.createElement('div');
    notice.className = 'card';
    notice.style.cssText = 'margin:24px auto;max-width:640px;padding:18px;direction:rtl';
    notice.innerHTML = '<h3 style="color:#b45309">النماذج ثلاثية الأبعاد غير متاحة في هذا المتصفح</h3>'
      + '<p style="color:#334155;line-height:1.9">متصفحك لا يوفّر سياق WebGL، لذلك لن تُرسم المشاهد ثلاثية الأبعاد. '
      + 'كل الشرح والجداول والصور والفيديوهات ستعمل بشكل طبيعي. حدّث المتصفح أو فعّل تسريع GPU لإعادة تشغيل المختبر.</p>';
    deck.append(notice);
  }

  let index = 0;
  let presenting = false;
  let revealedTop = false;
  let revealedBottom = false;

  const statusbar = new Statusbar();
  const handlers = {
    onNavigate: (delta) => go(index + delta),
    onJump: (id) => go(idToIndex(id)),
    onTogglePresenter: () => setPresenter(!presenting),
    onStart: () => {
      setPresenter(true);
      go(1);
    }
  };

  const topbar = new Topbar(handlers);
  topbarHost.replaceWith(topbar.node);
  statusbarHost.replaceWith(statusbar.node);

  const slides = glSupported
    ? buildSlides(handlers)
    : buildSlidesTextOnly(handlers);

  for (const slide of slides) deck.append(slide.node);

  function idToIndex(id) {
    const position = SLIDES.findIndex((slide) => slide.id === id);
    return position < 0 ? 0 : position;
  }

  function currentModel() {
    const viewport = slides[index].viewport;
    return viewport && viewport.model ? viewport.model : null;
  }

  function currentSplit() {
    return slides[index] ? slides[index].split : null;
  }

  function applyChrome(on) {
    app.classList.toggle('is-presenting', on);
    topbar.setPresenter(on);
    if (!on) {
      topbar.setChromeRevealed(false);
      statusbar.setChromeRevealed(false);
      revealedTop = false;
      revealedBottom = false;
    }
  }

  function setPresenter(on) {
    presenting = Boolean(on);
    applyChrome(presenting);
    if (presenting && document.documentElement.requestFullscreen) {
      document.documentElement.requestFullscreen().catch(() => {});
    }
    if (!presenting && document.fullscreenElement && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
    statusbar.setLive(presenting ? 'Presenter mode — حرّك المؤشر قرب الحواف لإظهار الشريط' : 'Interactive mode', presenting ? 'live' : 'idle');
  }

  function show(next) {
    const target = Math.max(0, Math.min(slides.length - 1, next));
    if (target === index && slides[target].node.classList.contains('is-active')) {
      syncHash();
      return;
    }

    for (let position = 0; position < slides.length; position += 1) {
      if (position === target) continue;
      slides[position].setActive(false);
      slides[position].unmount();
    }

    for (const slide of slides) slide.node.classList.toggle('is-active', slide === slides[target]);

    index = target;
    slides[index].setActive(true);
    if (slides[index].split) slides[index].split.apply();

    topbar.sync(index);
    statusbar.sync(SLIDES[index]);
    syncHash();
  }

  function go(next) {
    show(next);
  }

  function syncHash() {
    const hash = `#${SLIDES[index].id}`;
    if (window.location.hash !== hash) window.history.replaceState(null, '', hash);
    document.title = `${SLIDES[index].num} / ${SLIDES.length} · ${PROJECT.titleEn}`;
  }

  window.addEventListener('pointermove', (event) => {
    if (!presenting) return;
    const top = event.clientY < CHROME_EDGE;
    const bottom = event.clientY > window.innerHeight - CHROME_EDGE;
    if (top !== revealedTop) {
      revealedTop = top;
      topbar.setChromeRevealed(top);
    }
    if (bottom !== revealedBottom) {
      revealedBottom = bottom;
      statusbar.setChromeRevealed(bottom);
    }
  });

  document.addEventListener('fullscreenchange', () => {
    if (!document.fullscreenElement && presenting) statusbar.setLive('خرجت من ملء الشاشة — وضع العرض ما زال مفعلاً', 'idle');
  });

  document.addEventListener('keydown', (event) => {
    const tag = event.target && event.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (event.target && event.target.closest && event.target.closest('.split-handle')) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    switch (event.key) {
      case 'ArrowLeft':
      case 'PageDown':
      case ' ':
      case 'Spacebar':
        event.preventDefault();
        go(index + 1);
        break;
      case 'ArrowRight':
      case 'PageUp':
        event.preventDefault();
        go(index - 1);
        break;
      case 'Home':
        event.preventDefault();
        go(0);
        break;
      case 'End':
        event.preventDefault();
        go(slides.length - 1);
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        setPresenter(!presenting);
        break;
      case 'r':
      case 'R': {
        event.preventDefault();
        const viewport = slides[index].viewport;
        if (viewport && viewport.stage) viewport.stage.resetView();
        break;
      }
      case 'e':
      case 'E': {
        const model = currentModel();
        if (model) model.toggleExplode();
        break;
      }
      case 'v':
      case 'V': {
        event.preventDefault();
        const split = currentSplit();
        if (split) split.toggleImmersive();
        break;
      }
      case '+':
      case '=': {
        event.preventDefault();
        const split = currentSplit();
        if (split) split.nudge(6);
        break;
      }
      case '-':
      case '_': {
        event.preventDefault();
        const split = currentSplit();
        if (split) split.nudge(-6);
        break;
      }
      case 'Escape':
        if (presenting) setPresenter(false);
        else if (slides[index].viewport && slides[index].viewport.model) slides[index].viewport.model.select(null);
        break;
      default:
        break;
    }

    const digit = Number(event.key);
    if (Number.isInteger(digit) && digit >= 1 && digit <= slides.length) {
      event.preventDefault();
      go(digit - 1);
    }
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) slides[index].setActive(false);
    else slides[index].setActive(true);
  });

  const initialHash = window.location.hash.slice(1);
  show(initialHash ? idToIndex(initialHash) : 0);
  bootStep(100, 'جاهز');
  boot.classList.add('is-hidden');
  window.setTimeout(() => boot.remove(), 600);

  window.deck = {
    get index() {
      return index;
    },
    get slideId() {
      return SLIDES[index].id;
    },
    ids: SLIDES.map((slide) => slide.id),
    go,
    next: () => go(index + 1),
    prev: () => go(index - 1),
    jump: (id) => go(idToIndex(id)),
    presenter: setPresenter,
    model: currentModel,
    stage: () => {
      const viewport = slides[index].viewport;
      return viewport ? viewport.stage : null;
    },
    status: () => {
      const model = currentModel();
      return model ? model.status().text : 'no-3d';
    },
    readouts: () => {
      const model = currentModel();
      return model ? readoutsMap(model) : {};
    },
    states: () => {
      const model = currentModel();
      return model ? model.states().map((state) => ({ [state.code]: state.value })) : [];
    },
    parts: () => {
      const model = currentModel();
      return model ? model.parts.map((part) => part.id) : [];
    },
    select: (id) => {
      const model = currentModel();
      if (!model) return null;
      model.select(id);
      return model.selected ? model.selected.id : null;
    },
    explode: (value) => {
      const model = currentModel();
      if (model) model.setExplode(value);
      return model ? model.explodeTarget : null;
    },
    energize: (on) => {
      const model = currentModel();
      if (model && model.setEnergized) model.setEnergized(Boolean(on));
      return model ? Boolean(model.energized) : null;
    },
    preset: (name) => {
      const viewport = slides[index].viewport;
      if (!viewport) return -1;
      const position = viewport.options.presets.findIndex((preset) => preset.id === name);
      if (position >= 0) viewport.setPreset(position);
      return position;
    },
    split: () => {
      const split = currentSplit();
      if (!split) return null;
      return {
        ratio: Math.round(split.ratio),
        wide: split.wide,
        immersive: split.immersive,
        viewerHeight: Math.round(split.viewport.node.getBoundingClientRect().height),
        availableHeight: Math.round(split.availableHeight())
      };
    },
    setRatio: (percent) => {
      const split = currentSplit();
      if (!split) return null;
      split.setRatio(percent);
      return Math.round(split.ratio);
    },
    immersive: (on) => {
      const split = currentSplit();
      if (!split) return null;
      if (on === undefined) return split.immersive;
      split.setImmersive(Boolean(on));
      return split.immersive;
    }
  };

  topbar.setJumpOpen(false);
}

function readoutsMap(model) {
  const map = {};
  for (const readout of model.readouts()) map[readout.label] = readout.value;
  return map;
}

function buildSlidesTextOnly(handlers) {
  return SLIDES.map((slide) => {
    const node = document.createElement('section');
    node.className = 'slide';
    node.dataset.slide = slide.id;
    node.innerHTML = `<div class="slide-head"><div class="slide-head-text">
      <div class="slide-kicker" dir="ltr">${slide.kicker}</div>
      <h2 class="slide-title" dir="ltr">${slide.titleEn}</h2>
      <div class="slide-title-ar">${slide.titleAr}</div>
    </div><span class="slide-tag">${slide.tag}</span></div>`;
    return { id: slide.id, node, viewport: null, setActive() {}, unmount() {} };
  });
}

bootStep(35, 'تم تحميل المحرك ثلاثي الأبعاد…');
if (document.readyState === 'complete' || document.readyState === 'interactive') startDeck();
else window.addEventListener('DOMContentLoaded', startDeck);
