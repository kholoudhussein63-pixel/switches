import { el } from '../core/dom.js';
import { wrapCard } from '../ui/mediaCard.js';

const SEQUENCE = [
  { t: '0 – 5 ms', d: 'يتغذى الملف A1-A2 فيبدأ التيار في البناء؛ القوة الدافعة المغناطيسية MMF = N·I.' },
  { t: '15 – 30 ms', d: 'يكتمل الجذب: القلب المتحرك يهبط ضاغطاً الزنبرك المرجعي، والفجوة الهوائية من ~1.3 mm إلى الصفر.' },
  { t: '+2 – 3 ms', d: 'جسر النقاط ينطبق على L1-T1 / L2-T2 / L3-T3 بعد نهاية شوط القلب المتحرك.' },
  { t: 'قبل إغلاق القدرة', d: 'بلوك NC 21-22 ينفتح قبل نقاط القدرة، و NO 13-14 ينغلق بعدها بقليل.' },
  { t: '0 – 3 ms', d: 'قوس إقلاع المحرك (6× التيار المقنّن) يمتط في مطفئ الشرارة ثم يستقر الحِمل.' }
];

export function sequenceCard(note) {
  const table = el('table', { class: 'table' }, [
    el('thead', {}, [el('tr', {}, [el('th', { text: 'التسلسل' }), el('th', { text: 'ما يحدث فعلاً' })])]),
    el('tbody', {}, SEQUENCE.map((row) => el('tr', {}, [
      el('td', { class: 'code', text: row.t }),
      el('td', { class: 'desc', text: row.d })
    ])))
  ]);
  return wrapCard('من أمر التشغيل إلى دوران المحرك', [
    el('div', { class: 'energize-panel' }, [
      el('div', { class: 'tip' }, [
        el('span', { class: 'tip-tag', dir: 'ltr', text: 'LIVE LAB' }),
        el('div', { text: note })
      ]),
      table
    ])
  ], 'green');
}
