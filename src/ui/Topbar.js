import { el, toggleClass } from '../core/dom.js';
import { PROJECT, SLIDES } from '../data/content.js';

function logoFallback() {
  return el('svg', {
    attrs: { viewBox: '0 0 64 64', width: '40', height: '40', role: 'img', 'aria-label': 'IEEE SVU' },
    html: `
      <rect x="3" y="9" width="58" height="46" rx="9" fill="#ffffff" stroke="#0284c7" stroke-width="2.4"/>
      <path d="M12 40 L20 40 L24 24 L30 48 L35 32 L39 40 L52 40" fill="none" stroke="#d97706"
            stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="32" y="19" text-anchor="middle" font-family="Inter, Arial" font-size="10" font-weight="700" fill="#0f172a">IEEE</text>
      <text x="32" y="54" text-anchor="middle" font-family="Inter, Arial" font-size="7.5" font-weight="700" fill="#0284c7">SVU</text>`
  });
}

export class Topbar {
  constructor(handlers) {
    this.handlers = handlers;
    this.total = SLIDES.length;

    this.logoBox = el('div', { class: 'brand-logo' });
    const fallback = logoFallback();
    const image = el('img', { attrs: { src: PROJECT.logo, alt: 'IEEE SVU logo' }, style: { display: 'none' } });
    image.addEventListener('load', () => {
      fallback.style.display = 'none';
      image.style.display = 'block';
    });
    this.logoBox.append(fallback, image);

    this.title = el('div', { class: 'brand-title', dir: 'ltr' });
    this.slideLabel = el('div', { class: 'brand-sub' });

    this.prev = el('button', {
      class: 'btn is-icon',
      text: '‹',
      attrs: { type: 'button', title: 'السابق — ArrowRight', 'aria-label': 'Previous slide' },
      on: { click: () => this.handlers.onNavigate(-1) }
    });
    this.next = el('button', {
      class: 'btn is-icon',
      text: '›',
      attrs: { type: 'button', title: 'التالي — ArrowLeft', 'aria-label': 'Next slide' },
      on: { click: () => this.handlers.onNavigate(1) }
    });

    this.counterValue = el('span', { class: 'mono', dir: 'ltr' });
    this.counter = el('span', { class: 'badge', attrs: { title: 'شريحة' } }, [this.counterValue]);

    this.jumpButton = el('button', {
      class: 'btn',
      text: 'الشرائح',
      attrs: { type: 'button', 'aria-expanded': 'false' },
      on: { click: () => this.toggleJump() }
    });
    this.jumpMenu = el('div', { class: 'jump-menu', attrs: { role: 'menu' } });
    this.jumpItems = SLIDES.map((slide) => {
      const item = el('button', {
        class: 'jump-item',
        attrs: { type: 'button', role: 'menuitem' },
        on: { click: () => this.goTo(slide.id) }
      }, [
        el('span', { class: 'jump-num', text: String(slide.num).padStart(2, '0') }),
        el('span', { class: 'jump-name', text: slide.titleAr }),
        el('span', { class: 'jump-en', text: slide.tag })
      ]);
      this.jumpMenu.append(item);
      return item;
    });

    this.presenterLabel = el('span', { class: 'presenter-label', text: 'وضع العرض' });
    this.presenter = el('button', {
      class: 'btn',
      attrs: { type: 'button', title: 'F' },
      on: { click: () => this.handlers.onTogglePresenter() }
    }, [this.presenterLabel]);

    this.progressFill = el('i');
    this.node = el('header', { class: 'topbar' }, [
      el('div', { class: 'brand' }, [this.logoBox, el('div', { class: 'brand-text' }, [this.title, this.slideLabel])]),
      el('div', { class: 'nav-cluster' }, [this.prev, this.counter, this.next]),
      el('div', { class: 'track-meta' }, [el('div', { class: 'jump' }, [this.jumpButton, this.jumpMenu]), this.presenter]),
      el('div', { class: 'progress' }, [this.progressFill])
    ]);

    document.addEventListener('click', (event) => {
      if (!this.jumpMenu.contains(event.target) && event.target !== this.jumpButton) this.setJumpOpen(false);
    });
  }

  toggleJump() {
    this.setJumpOpen(!this.jumpMenu.classList.contains('is-open'));
  }

  setJumpOpen(open) {
    toggleClass(this.jumpMenu, 'is-open', open);
    this.jumpButton.setAttribute('aria-expanded', String(Boolean(open)));
  }

  goTo(id) {
    this.setJumpOpen(false);
    this.handlers.onJump(id);
  }

  sync(index) {
    const slide = SLIDES[index];
    this.counterValue.textContent = `${slide.num} / ${this.total}`;
    this.title.textContent = slide.titleEn;
    this.slideLabel.textContent = `${slide.titleAr} · ${slide.kicker}`;
    this.progressFill.style.width = `${((index + 1) / this.total) * 100}%`;
    this.prev.disabled = index === 0;
    this.next.disabled = index === this.total - 1;
    this.jumpItems.forEach((item, position) => item.classList.toggle('is-current', position === index));
  }

  setPresenter(on) {
    this.presenter.classList.toggle('is-on', on);
    this.presenterLabel.textContent = on ? 'خروج من وضع العرض' : 'وضع العرض';
  }

  setChromeRevealed(revealed) {
    this.node.classList.toggle('is-revealed', revealed);
  }
}
