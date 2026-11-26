import { el, clear } from '../core/dom.js';

export class PartInspector {
  constructor(title = 'مفتش الأجزاء') {
    this.emptyText = 'انقر على أي جزء من النموذج ثلاثي الأبعاد لعرض اسمه ودوره وحالته اللحظية.';
    this.body = el('div', { class: 'card-body' }, [el('div', { class: 'inspect' }, [el('div', { class: 'inspect-empty', text: this.emptyText })])]);
    this.badge = el('span', { class: 'badge', attrs: { dir: 'ltr', 'data-tone': 'open' }, text: 'CLICK A PART' });
    this.node = el('section', { class: 'card' }, [
      el('div', { class: 'card-head' }, [
        el('h3', { class: 'card-title is-slate' }, [el('i'), el('span', { text: title })]),
        this.badge
      ]),
      this.body
    ]);
    this.current = null;
  }

  show(part, rows, status) {
    const signature = part ? `${part.id}:${status || ''}` : 'empty';
    if (this.current === signature) return;
    this.current = signature;
    this.badge.textContent = part ? (status || part.en) : 'CLICK A PART';
    this.badge.setAttribute('data-tone', part ? 'live' : 'open');
    clear(this.body);
    if (!part) {
      this.body.append(el('div', { class: 'inspect' }, [el('div', { class: 'inspect-empty', text: this.emptyText })]));
      return;
    }
    const tags = el('div', { class: 'chips' }, part.tags.map((tag) => el('span', { class: `chip ${tag.tone ? `is-${tag.tone}` : ''}`, text: tag.text })));
    const rowsNode = el('div', { class: 'inspect-rows' });
    for (const row of rows || []) {
      rowsNode.append(el('div', { class: 'inspect-row' }, [el('span', { class: 'k', text: row.k }), el('span', { class: 'v', dir: row.ltr ? 'ltr' : undefined, text: row.v })]));
    }
    this.body.append(el('div', { class: 'inspect is-live' }, [
      el('div', { class: 'inspect-name' }, [
        el('span', { class: 'en', dir: 'ltr', text: part.en }),
        el('span', { class: 'ar', text: part.ar })
      ]),
      tags,
      el('p', { class: 'inspect-desc', text: part.desc }),
      part.role ? el('p', { class: 'inspect-desc', text: part.role }) : null,
      rowsNode
    ]));
  }
}
