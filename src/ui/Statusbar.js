import { el } from '../core/dom.js';
import { PROJECT } from '../data/content.js';

export class Statusbar {
  constructor() {
    this.credit = el('div', { class: 'credit', dir: 'rtl' }, [
      el('span', { text: 'إعداد: ' }),
      el('b', { text: 'م. خلود حسين' }),
      el('span', { text: ' | ' }),
      el('b', { text: 'IEEE SVU' })
    ]);

    this.keys = el('div', { class: 'hint-keys' }, [
      el('span', { class: 'key', text: '←' }),
      el('span', { class: 'key', text: '→' }),
      el('span', { text: 'navigate' }),
      el('span', { class: 'key', text: '1-7' }),
      el('span', { text: 'jump' }),
      el('span', { class: 'key', text: 'F' }),
      el('span', { text: 'presenter' })
    ]);
    this.note = el('span', { dir: 'ltr' });
    this.live = el('span', { class: 'dot-live' });
    this.statusText = el('span', { class: 'statusbar-note' }, [this.live, this.note]);

    this.node = el('footer', { class: 'statusbar' }, [this.credit, el('div', { class: 'deck-hint' }, [this.keys]), this.statusText]);
    this.deckHint = this.node.querySelector('.deck-hint');
  }

  sync(slide) {
    this.note.textContent = `${PROJECT.titleEn.split(':')[0]} · ${slide.tag}`;
    this.credit.setAttribute('dir', 'rtl');
  }

  setChromeRevealed(revealed) {
    this.node.classList.toggle('is-revealed', revealed);
  }

  setLive(text, tone) {
    this.live.style.background = tone === 'live' ? '#16a34a' : tone === 'hot' ? '#dc2626' : '#64748b';
    this.note.textContent = text;
  }
}
