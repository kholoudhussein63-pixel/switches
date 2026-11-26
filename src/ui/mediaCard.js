import { el } from '../core/dom.js';

const SKETCHES = {
  onoff: `
    <rect x="86" y="34" width="68" height="52" rx="7" fill="#eef2f6" stroke="#64748b" stroke-width="2"/>
    <rect x="76" y="26" width="88" height="12" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6"/>
    <path d="M112 30 L112 12 L128 6" fill="none" stroke="#0284c7" stroke-width="5" stroke-linecap="round"/>
    <circle cx="120" cy="12" r="4" fill="#0284c7"/>
    <rect x="70" y="86" width="26" height="16" rx="3" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="144" y="86" width="26" height="16" rx="3" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <path d="M96 94 L112 94 M128 94 L144 94" stroke="#94a3b8" stroke-width="2"/>
    <path d="M112 94 L128 82" stroke="#dc2626" stroke-width="2.4"/>
    <circle cx="112" cy="94" r="3.2" fill="#64748b"/><circle cx="128" cy="82" r="3.2" fill="#64748b"/>
    <text x="70" y="112" class="sk-lbl">1</text><text x="112" y="112" class="sk-lbl">2</text>
    <text x="146" y="72" class="sk-lbl">ON/OFF</text>`,
  pushbutton: `
    <circle cx="70" cy="46" r="24" fill="#16a34a" stroke="#0f172a" stroke-width="2"/>
    <circle cx="70" cy="46" r="14" fill="#22c55e"/>
    <rect x="52" y="66" width="36" height="10" rx="3" fill="#cbd5e1" stroke="#64748b" stroke-width="1.6"/>
    <rect x="56" y="76" width="28" height="34" rx="4" fill="#eef2f6" stroke="#94a3b8" stroke-width="1.6"/>
    <path d="M60 92 H80" stroke="#c2701a" stroke-width="2"/>
    <circle cx="170" cy="46" r="24" fill="#dc2626" stroke="#0f172a" stroke-width="2"/>
    <ellipse cx="170" cy="44" rx="15" ry="11" fill="#ef4444"/>
    <rect x="152" y="66" width="36" height="10" rx="3" fill="#cbd5e1" stroke="#64748b" stroke-width="1.6"/>
    <rect x="156" y="76" width="28" height="34" rx="4" fill="#eef2f6" stroke="#94a3b8" stroke-width="1.6"/>
    <path d="M160 88 H184" stroke="#dc2626" stroke-width="2"/>
    <text x="46" y="122" class="sk-lbl">START NO 13-14</text>
    <text x="146" y="122" class="sk-lbl">STOP NC 21-22</text>`,
  selector: `
    <circle cx="120" cy="56" r="34" fill="#eef2f6" stroke="#64748b" stroke-width="2"/>
    <circle cx="120" cy="56" r="20" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6"/>
    <rect x="116" y="20" width="8" height="24" rx="3" fill="#0284c7"/>
    <path d="M120 56 L96 34" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <path d="M120 56 L144 34" stroke="#cbd5e1" stroke-width="3" stroke-linecap="round"/>
    <text x="86" y="26" class="sk-lbl">1</text><text x="117" y="14" class="sk-lbl">0</text><text x="146" y="26" class="sk-lbl">2</text>
    <rect x="84" y="94" width="72" height="16" rx="4" fill="#fff7ed" stroke="#c2701a" stroke-width="1.8"/>
    <path d="M100 94 V84 M140 94 V84" stroke="#94a3b8" stroke-width="2"/>
    <text x="70" y="122" class="sk-lbl">11</text><text x="134" y="122" class="sk-lbl">13-14</text>`,
  keyswitch: `
    <circle cx="120" cy="62" r="30" fill="#eef2f6" stroke="#64748b" stroke-width="2"/>
    <circle cx="120" cy="62" r="16" fill="#ffffff" stroke="#94a3b8" stroke-width="1.6"/>
    <rect x="117" y="52" width="6" height="20" fill="#64748b"/>
    <path d="M120 46 L120 20 L132 12 L144 20 L144 34 L120 46 Z" fill="#d97706" stroke="#7c2d12" stroke-width="2"/>
    <circle cx="132" cy="24" r="5" fill="#fde68a" stroke="#7c2d12" stroke-width="1.6"/>
    <text x="84" y="30" class="sk-lbl">OFF</text><text x="150" y="30" class="sk-lbl">ON</text>
    <rect x="86" y="98" width="68" height="14" rx="4" fill="#fff7ed" stroke="#c2701a" stroke-width="1.8"/>
    <text x="76" y="124" class="sk-lbl">11</text><text x="136" y="124" class="sk-lbl">14</text>`,
  contactor: `
    <rect x="72" y="30" width="96" height="72" rx="8" fill="#eef2f6" stroke="#64748b" stroke-width="2"/>
    <rect x="82" y="38" width="76" height="26" rx="4" fill="#ffffff" stroke="#94a3b8" stroke-width="1.4"/>
    <rect x="72" y="18" width="96" height="14" rx="4" fill="#dbe3ec" stroke="#64748b" stroke-width="1.6"/>
    <rect x="84" y="8" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="113" y="8" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="142" y="8" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="84" y="92" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="113" y="92" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="142" y="92" width="14" height="12" rx="2" fill="#fff7ed" stroke="#c2701a" stroke-width="2"/>
    <rect x="168" y="44" width="26" height="22" rx="3" fill="#f0fdf4" stroke="#16a34a" stroke-width="1.8"/>
    <rect x="46" y="44" width="26" height="22" rx="3" fill="#fef2f2" stroke="#dc2626" stroke-width="1.8"/>
    <text x="84" y="6" class="sk-lbl">L1 L2 L3</text>
    <text x="84" y="118" class="sk-lbl">T1 T2 T3</text>
    <text x="168" y="40" class="sk-lbl">13-14</text>
    <text x="42" y="40" class="sk-lbl">21-22</text>
    <text x="90" y="54" class="sk-lbl">A1</text><text x="140" y="54" class="sk-lbl">A2</text>`
};

function sketchMarkup(key) {
  const body = SKETCHES[key] || SKETCHES.contactor;
  return `<svg viewBox="0 0 240 128" role="img" aria-label="reference sketch">
    <style>
      .sk-lbl { font: 700 8px "JetBrains Mono", monospace; fill: #334155; }
    </style>
    <rect x="0" y="0" width="240" height="128" fill="#f7fbff"/>
    <g stroke-opacity="0.5"><path d="M0 32 H240 M0 64 H240 M0 96 H240 M60 0 V128 M120 0 V128 M180 0 V128" stroke="#dbeafe" stroke-width="1"/></g>
    ${body}
  </svg>`;
}

export function photoCard(photo, sketchKey) {
  const fallback = el('div', {
    class: 'photo-fallback',
    html: `${sketchMarkup(sketchKey)}<p>صورة مرجعية غير موجودة بعد — ضَع ملفًا حقيقيًا باسم <code>${photo.src}</code></p>`
  });
  const caption = el('figcaption', { text: photo.caption });
  const image = el('img', {
    attrs: { src: photo.src, alt: photo.alt, loading: 'lazy' },
    style: { opacity: '0', position: 'absolute', inset: '0', transition: 'opacity 0.35s ease' }
  });
  image.addEventListener('load', () => {
    image.style.opacity = '1';
    fallback.style.display = 'none';
  });
  image.addEventListener('error', () => {
    image.style.display = 'none';
  });
  return el('figure', { class: 'photo-card' }, [fallback, image, caption]);
}

export function videoCard(video) {
  const openLink = el('a', {
    class: 'url',
    dir: 'ltr',
    text: `youtube.com/watch?v=${video.id}`,
    attrs: { href: `https://www.youtube.com/watch?v=${video.id}`, target: '_blank', rel: 'noopener noreferrer' }
  });

  const info = el('div', { class: 'video-link' }, [
    el('div', { class: 'play', text: '▶' }),
    el('h4', { text: video.title, dir: 'rtl' }),
    el('p', { text: video.note, dir: 'rtl' }),
    el('div', { dir: 'ltr' }, [openLink])
  ]);

  const card = el('button', {
    class: 'video-frame',
    attrs: { type: 'button', 'aria-label': `Load video: ${video.title}` },
    on: {
      click: () => {
        const frame = el('iframe', {
          attrs: {
            src: `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`,
            title: video.title,
            allow: 'accelerometer; autoplay; encrypted-media; picture-in-picture',
            allowfullscreen: ''
          }
        });
        card.replaceChildren(frame);
      }
    }
  }, [info]);

  const footer = el('div', { class: 'controls-row', style: { justifyContent: 'space-between' } }, [
    el('span', { class: 'muted', dir: 'rtl', text: 'اضغط على البطاقة لتحميل الفيديو من YouTube.' }),
    el('a', {
      class: 'btn',
      dir: 'rtl',
      text: 'بحث فيديوهات مشابهة',
      style: { textDecoration: 'none' },
      attrs: { href: video.search, target: '_blank', rel: 'noopener noreferrer' }
    })
  ]);

  return el('div', { class: 'card' }, [el('div', { class: 'card-body is-tight' }, [card, footer])]);
}

export function wrapCard(title, bodyNodes, tone = '') {
  const card = el('section', { class: 'card' }, [
    el('div', { class: 'card-head' }, [el('h3', { class: `card-title ${tone}` }, [el('i'), el('span', { text: title })])]),
    el('div', { class: 'card-body' }, bodyNodes)
  ]);
  return card;
}
