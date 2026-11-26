import { el } from '../core/dom.js';

function segmentControl(spec) {
  const group = el('div', { class: 'seg', attrs: { role: 'group' } });
  const buttons = spec.options.map((option) => {
    const button = el('button', {
      text: option.text,
      attrs: { 'data-tone': option.tone || 'blue', type: 'button' },
      on: {
        click: () => {
          spec.onChange(option.value);
          sync();
        }
      }
    });
    group.append(button);
    return { button, option };
  });

  function sync() {
    const current = spec.value();
    for (const { button, option } of buttons) {
      button.classList.toggle('is-on', String(option.value) === String(current));
    }
  }

  sync();
  return { node: group, sync };
}

function toggleControl(spec) {
  const button = el('button', {
    class: 'btn',
    text: spec.text,
    on: {
      click: () => {
        const next = !spec.value();
        spec.onChange(next);
        sync();
      }
    }
  });

  function sync() {
    const on = spec.value();
    button.classList.toggle('is-on', Boolean(on));
    if (spec.textOn) button.textContent = on ? spec.textOn : spec.text;
  }

  sync();
  return { node: button, sync };
}

function momentaryControl(spec) {
  const button = el('button', {
    class: 'btn',
    text: spec.text,
    attrs: { type: 'button' },
    on: {
      pointerdown: (event) => {
        event.preventDefault();
        button.classList.add('is-on');
        spec.onPress();
        if (event.pointerId >= 0) button.setPointerCapture(event.pointerId);
      },
      pointerup: () => {
        button.classList.remove('is-on');
        spec.onRelease();
      },
      pointercancel: () => {
        button.classList.remove('is-on');
        spec.onRelease();
      },
      pointerleave: () => {
        if (!button.classList.contains('is-on')) return;
        button.classList.remove('is-on');
        spec.onRelease();
      }
    }
  });

  return { node: button, sync() {} };
}

function sliderControl(spec) {
  const value = el('span', { class: 'slider-value', text: '0' });
  const input = el('input', {
    attrs: {
      type: 'range',
      min: spec.min ?? 0,
      max: spec.max ?? 100,
      step: spec.step ?? 1,
      value: spec.initial ?? 0,
      'aria-label': spec.ariaLabel || spec.label || 'slider'
    },
    on: {
      input: () => {
        const raw = Number(input.value);
        spec.onInput(raw);
        value.textContent = spec.format ? spec.format(raw) : `${raw}%`;
      }
    }
  });

  const wrap = el('div', { class: 'slider-wrap' }, [input, value]);

  function sync() {
    if (spec.value === undefined) return;
    const raw = spec.value();
    if (String(input.value) !== String(raw)) {
      input.value = String(raw);
      value.textContent = spec.format ? spec.format(raw) : `${raw}%`;
    }
  }

  sync();
  return { node: wrap, sync };
}

function checkboxControl(spec) {
  const input = el('input', {
    attrs: { type: 'checkbox' },
    on: { change: () => spec.onChange(input.checked) }
  });
  const node = el('label', { class: 'switch-line' }, [input, el('span', { text: spec.text })]);

  function sync() {
    input.checked = Boolean(spec.value());
  }

  sync();
  return { node, sync };
}

const renderers = {
  segment: segmentControl,
  toggle: toggleControl,
  momentary: momentaryControl,
  slider: sliderControl,
  checkbox: checkboxControl
};

export function renderControl(spec) {
  const renderer = renderers[spec.kind];
  if (!renderer) return null;
  const built = renderer(spec);
  if (!spec.label) return built;
  const row = el('div', { class: 'controls-row' }, [el('span', { class: 'controls-label', text: spec.label }), built.node]);
  return { node: row, sync: built.sync };
}

export function controlRow(children) {
  return el('div', { class: 'controls-row' }, children.filter(Boolean));
}
