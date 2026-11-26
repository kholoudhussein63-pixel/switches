import { el } from '../core/dom.js';
import { Viewport } from '../ui/Viewport.js';
import { ContactorModel } from '../hardware/ContactorModel.js';
import { SplitLayout } from '../ui/SplitLayout.js';
import { wrapCard, videoCard } from '../ui/mediaCard.js';
import { slideHead, explanationCard } from './componentSlide.js';
import { sequenceCard } from './sequenceCard.js';
import { PROJECT, SLIDES, CONTENT, OVERVIEW } from '../data/content.js';

const TITLE_META = SLIDES[0];
const COMPONENT_SLIDES = SLIDES.slice(1);

const PREVIEW_PRESETS = [
  { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
  { id: 'coil', label: 'الملف والقلب', hint: 'Coil and core', position: [-0.4, -0.35, 1], zoom: 0.62, target: [0, -0.55, 0] },
  { id: 'contacts', label: 'نقاط القدرة', hint: 'Main contacts', position: [0.25, 0.4, 0.95], zoom: 0.6, target: [0, 0.35, 0] }
];

function heroCard(handlers) {
  return el('section', { class: 'hero' }, [
    el('div', { class: 'hero-kicker', text: 'IEEE SVU · Interactive 3D Hardware Lab' }),
    el('h1', { class: 'hero-title', html: 'Classic Control Components<br><b>Industrial Switches &amp; Contactors</b>' }),
    el('div', { class: 'hero-title-ar', text: PROJECT.titleAr }),
    el('div', { class: 'hero-actions' }, [
      el('button', {
        class: 'btn is-primary is-lg',
        text: 'ابدأ العرض — Start Presentation',
        attrs: { type: 'button' },
        on: { click: () => handlers.onStart() }
      }),
      el('button', {
        class: 'btn is-lg',
        text: 'وضع العرض التقديمي',
        attrs: { type: 'button' },
        on: { click: () => handlers.onPresenter() }
      })
    ])
  ]);
}

function jumpCard(handlers) {
  const cards = el('div', { class: 'deck-cards' });
  for (const slide of COMPONENT_SLIDES) {
    cards.append(el('button', {
      class: 'deck-card',
      attrs: { type: 'button' },
      on: { click: () => handlers.onJump(slide.id) }
    }, [
      el('span', { class: 'deck-card-num', text: String(slide.num).padStart(2, '0') }),
      el('span', { class: 'deck-card-name', text: slide.titleAr }),
      el('span', { class: 'deck-card-en', text: `${slide.titleEn} · ${slide.tag}` })
    ]));
  }
  return el('section', { class: 'card' }, [
    el('div', { class: 'card-head' }, [
      el('h3', { class: 'card-title' }, [el('i'), el('span', { text: 'الشرائح' })]),
      el('span', { class: 'badge', attrs: { dir: 'ltr' }, text: '06 COMPONENTS' })
    ]),
    el('div', { class: 'card-body' }, [cards])
  ]);
}

function promiseCard() {
  const grid = el('div', { class: 'split' });
  for (const item of OVERVIEW.promise) {
    grid.append(el('div', { class: 'mini' }, [
      el('div', { class: 'mini-h', text: item.t }),
      el('div', { class: 'mini-b', text: item.d })
    ]));
  }
  return wrapCard('ما ستحصل عليه في هذا العرض', [grid], 'green');
}

function legendCard() {
  const legend = el('div', { class: 'legend' });
  for (const entry of OVERVIEW.legend) {
    legend.append(el('span', {}, [el('i', { style: { background: entry.c } }), entry.t]));
  }
  return wrapCard('دليل ألوان المسارات', [legend], 'slate');
}

function glossaryCard() {
  const table = el('table', { class: 'table' }, [
    el('tbody', {}, OVERVIEW.glossary.map((entry) => el('tr', {}, [
      el('td', { class: 'code', text: entry.code }),
      el('td', { class: 'desc', text: entry.desc })
    ])))
  ]);
  return wrapCard('معجم المصطلحات', [table], 'blue');
}

function markingCard() {
  const table = el('table', { class: 'table' }, [
    el('thead', {}, [el('tr', {}, [
      el('th', { text: 'العلامة على الجهاز' }),
      el('th', { text: 'في مخطط الدائرة' }),
      el('th', { text: 'المعنى الهندسي' })
    ])]),
    el('tbody', {}, MARKINGS.map((row) => el('tr', {}, [
      el('td', { class: 'code', text: row[0] }),
      el('td', { class: 'code', text: row[1] }),
      el('td', { class: 'desc', text: row[2] })
    ])))
  ]);
  return wrapCard('من علامة الجهاز إلى الرمز إلى الشرح', [table], 'copper');
}

const MARKINGS = [
  ['ON / OFF', '— (مفتاح) / دائرة مفتوحة', 'يدوي مُحتفَظ به بآلية snap-action'],
  ['1-2 / 3-4', 'قطبان DPST', '1 دخل، 2 خرج — نفس الترتيب لـ 3 و 4'],
  ['13 — 14', 'NO', 'مفتوحة طبيعياً وتُغلق بالأمر'],
  ['21 — 22', 'NC', 'مغلقة طبيعياً وتُفتح بالأمر'],
  ['L1 L2 L3', 'دخول القدرة', 'من القاطع إلى نقاط التلامس الثابتة'],
  ['T1 T2 T3', 'خرج القدرة', 'إلى الرله الحرارية ثم المحرك'],
  ['A1 A2', 'ملف المغنطة', 'جهد التحكم، وهو أمر التشغيل'],
  ['AC-3', 'فئة استخدام', 'وصل وفصل محرك أقفاص أثناء العمل']
];

function labGuideCard() {
  const grid = el('div', { class: 'split is-3' });
  for (const item of LAB_GUIDE) {
    grid.append(el('div', { class: 'mini' }, [
      el('div', { class: 'mini-h', text: item.h }),
      el('div', { class: 'mini-b', text: item.b })
    ]));
  }
  return wrapCard('كيف تتعامل مع أي نموذج', [grid], 'blue');
}

const LAB_GUIDE = [
  { h: 'Drag / Orbit', b: 'اسحب بالفأرة أو باللمس للدوران 360°، وعجلة الفأرة للتقريب.' },
  { h: 'Click a part', b: 'انقر على أي جزء في المشهد ليظهر اسمه ودوره وحالته اللحظية في مفتش الأجزاء.' },
  { h: 'فك / تركيب', b: 'زر الفك يعرض المحاور الميكانيكية، والمنزلق يوقف الفصل عند أي نسبة تريد.' },
  { h: 'Isolate', b: 'يعتّم كل ما عدا الجزء المحدد لرؤية التفصيل الداخلي دون فك.' },
  { h: 'X-Ray', b: 'يجعل الأغطية شبه شفافة — متوفر في الشرائح التي لها غلاف.' },
  { h: 'Reset View', b: 'يعيد الكاميرا إلى وضعية البداية في أي لحظة.' }
];

function operationCard() {
  const list = el('ul', { class: 'applist' });
  OPERATION.forEach((item, index) => {
    list.append(el('li', {}, [
      el('span', { class: 'bullet', style: { background: ACCENTS[index % ACCENTS.length] } }),
      el('div', {}, [el('b', { text: item.t }), el('div', { class: 'muted', text: item.d })])
    ]));
  });
  return wrapCard('الشرائح وأزرار التحكم داخل كل واحدة', [
    el('div', { class: 'energize-panel' }, [list])
  ], 'copper');
}

const ACCENTS = ['#0284c7', '#d97706', '#16a34a', '#dc2626', '#64748b'];

const OPERATION = [
  { t: '02 — مفتاح ON/OFF', d: 'زر ON/OFF يدير الذراع، ومشعر تباعد النقاط يوضح متى تنطبق فعلياً. القطبان 1-2 و 3-4 يتغيران معاً.' },
  { t: '03 — أزرار الضغط', d: 'زر START يعمل بالضغط اللحظي فقط: استمر بالضغط لتبقى النقاط 13-14 مغلقة. زر STOP NC يفتح 21-22 أثناء الضغط.' },
  { t: '04 — مفتاح الاختيار', d: 'ثلاثة أوضاع مستقرة 1 / 0 / 2 مع كامات وبلوكات نقاط، والمصباح يعكس أي بلوك مغلق الآن.' },
  { t: '05 — مفتاح المفتاح', d: 'إدارة المفتاح داخل أو خارج الأسطوانة، ووضع key-retained يمنع سحبه وهو في ON. جرّب الإدارة بدون مفتاح.' },
  { t: '06 — تشريح الكونتاكتور', d: 'زر اختيار مجموعة الأسلاك (القدرة / التحكم / المساعدة) يعزل المسار المطلوب، وتغذية الملف تعمل من هنا أيضاً.' },
  { t: '07 — مختبر التوصيل', d: 'منزلق جهد الملف من 55 إلى 115% Us: انزل به تحت 85% لترى الاهتزاز ونقص الجذب، وتحت 75% ترى الفصل التام.' }
];

export function createTitleSlide(handlers) {
  const viewport = new Viewport({
    presets: PREVIEW_PRESETS,
    caption: 'معاينة حيّة: كونتاكتور AC-3 مُغذّى ومفكوك جزئياً',
    distanceScale: 1.1,
    minDistance: 1.6,
    maxDistance: 30,
    autoRotate: true,
    autoRotateSpeed: 0.55
  });

  const stage = el('div', { class: 'info-col is-stage' }, [viewport.node]);

  const info = el('div', { class: 'info-col is-text' }, [
    heroCard(handlers),
    explanationCard(OVERVIEW.intro, 'ماذا يغطي هذا العرض'),
    legendCard(),
    jumpCard(handlers),
    promiseCard(),
    labGuideCard(),
    operationCard(),
    glossaryCard(),
    markingCard(),
    sequenceCard('شريحة توصيل الكهرباء تُظهر هذا التسلسل كاملاً مع تدفق التيار، وتعمل أيضاً أثناء الفك — لأن مسارات الأسلاك تُعاد بناءها من مواقع الأجزاء اللحظية.'),
    videoCard(CONTENT.contactorLab.video)
  ]);

  const body = el('div', { class: 'slide-body' }, [stage, info]);

  const node = el('section', {
    class: 'slide is-title',
    attrs: { 'data-slide': TITLE_META.id, 'aria-label': PROJECT.titleEn }
  }, [
    slideHead(TITLE_META),
    body,
    el('div', { class: 'slide-credit', text: PROJECT.credit })
  ]);

  const split = new SplitLayout(body, viewport);
  viewport.split = split;

  function mount() {
    if (viewport.stage) return;
    viewport.attach((stageHost) => new ContactorModel(stageHost, { mode: 'internal' }));
    viewport.model.setExplode(0.34);
    viewport.model.setEnergized(true);
  }

  function setActive(on) {
    if (on) mount();
    viewport.setActive(on);
  }

  return { id: TITLE_META.id, node, viewport, split, setActive, unmount: () => viewport.dispose() };
}
