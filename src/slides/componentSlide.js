import { el } from '../core/dom.js';
import { PROJECT } from '../data/content.js';
import { Viewport } from '../ui/Viewport.js';
import { PartInspector } from '../ui/PartInspector.js';
import { wrapCard, photoCard, videoCard } from '../ui/mediaCard.js';
import { SplitLayout } from '../ui/SplitLayout.js';

const BULLETS = ['#0284c7', '#d97706', '#16a34a', '#dc2626', '#64748b'];

export function slideHead(meta) {
  return el('div', { class: 'slide-head' }, [
    el('div', { class: 'slide-head-text' }, [
      el('div', { class: 'slide-kicker', dir: 'ltr', text: meta.kicker }),
      el('h2', { class: 'slide-title', dir: 'ltr', text: meta.titleEn }),
      el('div', { class: 'slide-title-ar', text: meta.titleAr })
    ]),
    el('span', { class: 'slide-tag', text: meta.tag })
  ]);
}

export function explanationCard(html, title = 'الشرح الهندسي') {
  return wrapCard(title, [el('div', { class: 'prose', html })], 'blue');
}

export function tipCard(html) {
  return wrapCard('Pro Tip — من واقع الصيانة', [
    el('div', { class: 'tip' }, [
      el('span', { class: 'tip-tag', dir: 'ltr', text: 'PRO TIP' }),
      el('div', { html })
    ])
  ], 'copper');
}

export function applicationsCard(apps) {
  const list = el('ul', { class: 'applist' });
  apps.forEach((app, index) => {
    list.append(el('li', {}, [
      el('span', { class: 'bullet', style: { background: BULLETS[index % BULLETS.length] } }),
      el('div', {}, [el('b', { text: app.t }), el('div', { class: 'muted', text: app.d })])
    ]));
  });
  return wrapCard('التطبيقات العملية', [list]);
}

export function terminalsCard(terminals) {
  const table = el('table', { class: 'table' }, [
    el('thead', {}, [el('tr', {}, [el('th', { text: 'الطرف / العلامة' }), el('th', { text: 'الدور في التوصيل' })])]),
    el('tbody', {}, terminals.map((row) => el('tr', {}, [
      el('td', { class: 'code', text: row.code }),
      el('td', { class: 'desc', text: row.desc })
    ])))
  ]);
  return wrapCard('ترقيم الأطراف كما هو مكتوب على الجهاز', [table], 'copper');
}

export function specsCard(specs) {
  const table = el('table', { class: 'table' }, [
    el('tbody', {}, specs.map(([key, value]) => el('tr', {}, [
      el('td', { class: 'code', text: key }),
      el('td', { class: 'desc', text: value })
    ])))
  ]);
  return wrapCard('البيانات الفنية', [table], 'slate');
}

export function referenceCard(photo, sketchKey) {
  return wrapCard('صورة مرجعية', [photoCard(photo, sketchKey)], 'slate');
}

const INSPECT_INTERVAL = 0.22;

export function createComponentSlide(config) {
  const viewport = new Viewport({
    presets: config.presets,
    caption: config.caption,
    ghost: config.ghost,
    distanceScale: config.distanceScale,
    minDistance: config.minDistance,
    maxDistance: config.maxDistance,
    camera: config.camera,
    onSelect: (part, model) => syncInspector(part, model)
  });

  const inspector = new PartInspector(config.inspectorTitle || 'مفتش الأجزاء — اضغط على أي جزء');

  const stage = el('div', { class: 'info-col is-stage' }, [viewport.node]);
  const info = el('div', { class: 'info-col is-text' }, [
    inspector.node,
    explanationCard(config.content.explanation, config.explainTitle || undefined),
    tipCard(config.content.tip),
    applicationsCard(config.content.apps),
    terminalsCard(config.content.terminals),
    specsCard(config.content.specs),
    referenceCard(config.content.photo, config.sketchKey),
    videoCard(config.content.video)
  ]);

  const extra = config.extras || [];
  if (extra.length) info.prepend(...extra);

  const body = el('div', { class: 'slide-body' }, [stage, info]);

  const node = el('section', {
    class: 'slide',
    attrs: { 'data-slide': config.id, 'aria-label': config.meta.titleEn }
  }, [slideHead(config.meta), body, el('div', { class: 'slide-credit', text: PROJECT.credit })]);

  const split = new SplitLayout(body, viewport);
  viewport.split = split;

  let syncTimer = 0;

  function syncInspector(part, model) {
    const active = model || viewport.model;
    if (!active) return;
    const target = part || active.selected || null;
    inspector.show(target, active.describePart(target), active.status().text);
  }

  function mount() {
    if (viewport.stage) return;
    const newStage = viewport.attach((host) => config.factory(host, config));
    newStage.addUpdater((dt) => {
      syncTimer += dt;
      if (syncTimer < INSPECT_INTERVAL) return;
      syncTimer = 0;
      syncInspector(viewport.model.selected, viewport.model);
    });
    if (config.onMount) config.onMount(viewport);
  }

  function unmount() {
    viewport.dispose();
    inspector.show(null, [], '');
  }

  function setActive(on) {
    if (on) mount();
    viewport.setActive(on);
  }

  return { id: config.id, node, viewport, split, setActive, unmount, mount };
}
