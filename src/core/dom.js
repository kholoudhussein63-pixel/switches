export function el(tag, opts = {}, children = []) {
  const node = document.createElement(tag);
  if (opts.class) node.className = opts.class;
  if (opts.text !== undefined) node.textContent = opts.text;
  if (opts.html) node.innerHTML = opts.html;
  if (opts.dir) node.setAttribute('dir', opts.dir);
  if (opts.lang) node.setAttribute('lang', opts.lang);
  if (opts.attrs) {
    for (const [key, value] of Object.entries(opts.attrs)) {
      if (value !== null && value !== undefined && value !== false) node.setAttribute(key, String(value));
    }
  }
  if (opts.style) Object.assign(node.style, opts.style);
  if (opts.on) {
    for (const [type, handler] of Object.entries(opts.on)) node.addEventListener(type, handler);
  }
  for (const child of [].concat(children)) {
    if (!child) continue;
    node.append(child.nodeType ? child : document.createTextNode(String(child)));
  }
  return node;
}

export function mount(parent, ...nodes) {
  parent.append(...nodes.filter(Boolean));
  return parent;
}

export function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
  return node;
}

export function toggleClass(node, name, on) {
  node.classList.toggle(name, Boolean(on));
  return Boolean(on);
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, rate, dt) {
  return lerp(target, current, Math.exp(-rate * dt));
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function smoothstep(t, edge0 = 0, edge1 = 1) {
  const x = clamp((t - edge0) / (edge1 - edge0), 0, 1);
  return x * x * (3 - 2 * x);
}

export function format(value, digits = 0) {
  return Number(value).toFixed(digits);
}

export function labelSpan(text, classList = '', dir) {
  return el('span', { class: classList, text, dir });
}

export function uuid(prefix) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}
