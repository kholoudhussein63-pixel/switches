import { SLIDES, CONTENT } from '../data/content.js';
import { OnOffSwitchModel } from '../hardware/OnOffSwitchModel.js';
import { PushButtonModel } from '../hardware/PushButtonModel.js';
import { SelectorSwitchModel } from '../hardware/SelectorSwitchModel.js';
import { KeySwitchModel } from '../hardware/KeySwitchModel.js';
import { ContactorModel } from '../hardware/ContactorModel.js';
import { createComponentSlide } from './componentSlide.js';
import { createTitleSlide } from './titleSlide.js';
import { sequenceCard } from './sequenceCard.js';
import { wiringCard, checklistCard } from './wiringCard.js';

const VIEWPORT_DEFAULTS = { minDistance: 1.5, maxDistance: 32 };

const DEFINITIONS = [
  {
    id: 'onoff',
    contentKey: 'onoff',
    sketchKey: 'onoff',
    factory: (stage) => new OnOffSwitchModel(stage),
    caption: 'مفتاح DPST: ذراع ±35°، كام snap، قطبان 1-2 و 3-4',
    distanceScale: 1.04,
    ghost: true,
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
      { id: 'front', label: 'الواجهة والأطراف', hint: 'Face and terminals', position: [0.12, -0.3, 1], zoom: 0.6, target: [0, -0.85, 0.35] },
      { id: 'side', label: 'جانب — الذراع والكام', hint: 'Side view', position: [1, 0.18, 0.12], zoom: 0.78 },
      { id: 'exploded', label: 'تشريح داخلي', hint: 'Exploded internals', position: [-0.55, 0.5, 1], zoom: 0.92 }
    ]
  },
  {
    id: 'pushbutton',
    contentKey: 'pushbutton',
    sketchKey: 'pushbutton',
    factory: (stage) => new PushButtonModel(stage),
    caption: 'زر START (NO 13-14) وزر STOP (NC 21-22) بزنبرك إرجاع',
    distanceScale: 1.04,
    ghost: true,
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.55, 1] },
      { id: 'front', label: 'القبعات والواجهة', hint: 'Buttons and face', position: [0.1, 0.25, 1], zoom: 0.58, target: [0, 0.35, 0.3] },
      { id: 'blocks', label: 'بلوكات النقاط الخلفية', hint: 'Rear contact blocks', position: [-0.15, 0.1, -1], zoom: 0.66, target: [0, -0.2, -0.35] },
      { id: 'exploded', label: 'الزنبرك والساق', hint: 'Return spring', position: [0.5, 0.6, -0.85], zoom: 0.9 }
    ]
  },
  {
    id: 'selector',
    contentKey: 'selector',
    sketchKey: 'selector',
    factory: (stage) => new SelectorSwitchModel(stage),
    caption: 'دوّار 1 – 0 – 2: مقبض، عمود، كامات وبلوكات نقاط',
    distanceScale: 1.04,
    ghost: true,
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
      { id: 'knob', label: 'المقبض والوضع', hint: 'Knob position', position: [0.15, 0.35, 1], zoom: 0.55, target: [0, 0.3, 0.4] },
      { id: 'terminals', label: 'أطراف البلوكات', hint: 'Contact block terminals', position: [0.1, -0.4, -1], zoom: 0.66, target: [0, -0.7, -0.3] },
      { id: 'exploded', label: 'الكامات والروافع', hint: 'Cams and followers', position: [-0.5, 0.55, -0.85], zoom: 0.9 }
    ]
  },
  {
    id: 'keyswitch',
    contentKey: 'keyswitch',
    sketchKey: 'keyswitch',
    factory: (stage) => new KeySwitchModel(stage),
    caption: 'مفتاح بأسطوانة قفل: مفتاح، كامات، وبلوكا 11-14 / 21-22',
    distanceScale: 1.04,
    ghost: true,
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
      { id: 'face', label: 'واجهة القفل', hint: 'Lock faceplate', position: [0.1, 0.15, 1], zoom: 0.5, target: [0, 0.25, 0.3] },
      { id: 'barrel', label: 'المفتاح والأسطوانة', hint: 'Key and barrel', position: [0.75, 0.35, 0.66], zoom: 0.62 },
      { id: 'blocks', label: 'بلوكات النقاط', hint: 'Contact blocks', position: [-0.2, -0.25, -1], zoom: 0.7, target: [0, -0.5, -0.3] },
      { id: 'exploded', label: 'تشريح كامل', hint: 'Full exploded', position: [0.6, 0.55, -0.85], zoom: 0.95 }
    ]
  },
  {
    id: 'contactor-ext',
    contentKey: 'contactorExt',
    sketchKey: 'contactor',
    factory: (stage) => new ContactorModel(stage, { mode: 'external' }),
    caption: 'الكونتاكتور من الخارج: L1-L3 · T1-T3 · A1-A2 · 13-14 · 21-22',
    distanceScale: 1.08,
    ghost: true,
    extras: [wiringCard(
      'المسار نفسه الذي تتابعه على الجهاز: قدرة ثلاثية الأقطاب من الأعلى إلى الأسفل، ودائرة تحكم منفصلة تمامًا تقرر متى يُغلق هذا المسار. اضغط على أي طرف في المشهد لتقرأ دوره وحالته اللحظية.'
    )],
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
      { id: 'line', label: 'أطراف القدرة L1-L3', hint: 'Line terminals', position: [0.15, 0.45, 1], zoom: 0.55, target: [0, 1.3, 0] },
      { id: 'load', label: 'أطراف الحمل T1-T3', hint: 'Load terminals', position: [0.12, -0.5, 1], zoom: 0.55, target: [0, -1.4, 0.1] },
      { id: 'coil', label: 'الملف A1-A2', hint: 'Coil terminals', position: [-0.65, -0.4, 0.95], zoom: 0.5, target: [0, -1.2, 0.4] },
      { id: 'aux', label: 'النقاط المساعدة', hint: 'Auxiliary blocks', position: [0.95, 0.05, 0.62], zoom: 0.55 },
      { id: 'exploded', label: 'فتح الغلاف', hint: 'Cover off', position: [-0.5, 0.55, 0.95], zoom: 0.95 }
    ]
  },
  {
    id: 'contactor-lab',
    contentKey: 'contactorLab',
    sketchKey: 'contactor',
    factory: (stage) => new ContactorModel(stage, { mode: 'internal' }),
    caption: 'مختبر التوصيل: ملف، قلب متحرك، زنبرك، نقاط وقدرة حية',
    distanceScale: 1.1,
    explainTitle: 'ماذا يحدث داخل الكونتاكتور عند التوصيل',
    extras: [
      sequenceCard(
        'شغّل التغذية من هنا وراقب التتابع نفسه بالأرقام على الشاشات. حرّك منزلق الفك أثناء التغذية: الأسلاك تُعاد بناءها من مواقع الأجزاء، فيبقى المسار المقروس ظاهرًا مفكوكًا بالكامل.'
      ),
      checklistCard('ما الذي تثبتونه هذه الشريحة', [
        { c: '#0284c7', t: 'فصل مساري القدرة والتحكم', d: 'تيار الملف في A1-A2 لا يمر أبدًا في أقطاب L→T؛ أمر كهربائي صغير يفتح مسارًا كبيرًا.' },
        { c: '#16a34a', t: 'تتابع النقاط', d: 'NC 21-22 ينفتح قبل انطباق القدرة، و NO 13-14 ينغلق بعدها — هذا هو ترتيب القفل الآمن.' },
        { c: '#d97706', t: 'الفجوة تتحكم في القوة', d: 'F ∝ (N·I)²/g²: تيار الإقلاع 65 VA ثم يستقر على 8 VA بعد الإغلاق.' },
        { c: '#dc2626', t: 'جهد ناقص = اهتزاز', d: 'تحت 85% Us لا يكتمل الجذب، وتحت 20–75% Us يفصل — القوس يلحم النقاط.' },
        { c: '#64748b', t: 'الزنبرك هو الفاطر', d: 'عند فصل الملف يدفع الزنبرك المرجعي كل الأجزاء للعودة في 5 – 20 ms.' }
      ], 'green')
    ],
    presets: [
      { id: 'overview', label: 'نظرة عامة', hint: 'Overview', position: [1, 0.5, 1] },
      { id: 'magnetic', label: 'الملف والقلب المتحرك', hint: 'Coil and armature', position: [-0.45, -0.4, 0.95], zoom: 0.52, target: [0, -0.8, 0] },
      { id: 'contacts', label: 'نقاط القدرة والجسر', hint: 'Main contacts', position: [0.3, 0.35, 0.95], zoom: 0.5, target: [0, 0.45, 0] },
      { id: 'chute', label: 'مطفئ الشرارة', hint: 'Arc chutes', position: [0.1, 0.85, 0.55], zoom: 0.66, target: [0, 1, 0] },
      { id: 'aux', label: 'النقاط المساعدة', hint: 'Aux blocks', position: [0.98, -0.15, 0.5], zoom: 0.55 },
      { id: 'motor', label: 'الحِمل والتيار', hint: 'Load and current', position: [0.85, 0.25, -0.7], zoom: 0.8 },
      { id: 'exploded', label: 'فك كامل مع التغذية', hint: 'Exploded while live', position: [-0.5, 0.6, 0.9], zoom: 1 }
    ]
  }
];

function slideMeta(id) {
  return SLIDES.find((slide) => slide.id === id);
}

export function buildSlides(handlers) {
  const slides = [createTitleSlide(handlers)];
  for (const definition of DEFINITIONS) {
    slides.push(createComponentSlide({
      ...VIEWPORT_DEFAULTS,
      ...definition,
      meta: slideMeta(definition.id),
      content: CONTENT[definition.contentKey]
    }));
  }
  return slides;
}

export const SLIDE_IDS = SLIDES.map((slide) => slide.id);
