import { el } from '../core/dom.js';
import { wrapCard } from '../ui/mediaCard.js';

const STEPS = [
  { code: '1', en: 'DISCONNECT', ar: 'افصل المغذّي من القاطع الرئيسي وتحقق بغياب الجهد قبل فتح الغطاء.' },
  { code: '2', en: 'L1 L2 L3', ar: 'أدخل المراحل الثلاث إلى أطراف القدرة العلوية، وبرغٍ بعزم 2 – 3.5 N·m.' },
  { code: '3', en: 'T1 T2 T3', ar: 'اخرج من الأطراف السفلية إلى الرله الحرارية ثم إلى ملفات المحرك U V W.' },
  { code: '4', en: 'A1 A2', ar: 'سلسلة التحكم: من Phase عبر STOP (NC 21-22) ثم START (NO 13-14) إلى الملف، و A2 إلى Neutral.' },
  { code: '5', en: 'SEAL-IN', ar: 'ضع نقطة الكونتاكتور المساعدة 13-14 على التوازي مع زر START ليظل الملف مُغذّى بعد إفلات الزر.' },
  { code: '6', en: 'INTERLOCK', ar: 'نقطة NC 21-22 تُمرَّر في سلسلة الملف المعاكس (نجمة/مثلث) لمنع تشغيلهما معًا.' }
];

export function wiringCard(note) {
  const rows = el('div', { class: 'energize-panel' });
  for (const step of STEPS) {
    rows.append(el('div', { class: 'mini' }, [
      el('div', { class: 'mini-h' }, [
        el('span', { class: 'part-code', text: `${step.code} · ${step.en}` })
      ]),
      el('div', { class: 'mini-b', text: step.ar })
    ]));
  }
  return wrapCard('تسلسل التوصيل في اللوحة', [
    el('div', { class: 'prose', html: `<p>${note}</p>` }),
    rows
  ], 'copper');
}

export function checklistCard(title, items, tone = 'slate') {
  const list = el('ul', { class: 'applist' });
  for (const item of items) {
    list.append(el('li', {}, [
      el('span', { class: 'bullet', style: { background: item.c || '#0284c7' } }),
      el('div', {}, [el('b', { text: item.t }), el('div', { class: 'muted', text: item.d })])
    ]));
  }
  return wrapCard(title, [list], tone);
}
