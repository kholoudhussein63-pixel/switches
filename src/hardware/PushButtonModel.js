import * as THREE from 'three';
import { HardwareModel, mesh } from '../three/HardwareModel.js';
import { box, cylinder } from '../three/geometries.js';
import {
  matBakelite, matBrushedSteel, matChrome, matColor, matDarkSteel,
  matGloss, matIvory, matSilverContact, matCopperWire
} from '../three/materials.js';
import { screwTerminal, contactPad, compressionSpring, indicatorLamp } from './subassemblies.js';
import { smoothstep, damp } from '../core/dom.js';

const TRAVEL = 0.42;
const MAX_TRAVEL_MM = 3.2;

const STATION_CONFIG = {
  start: {
    x: -1.75,
    name: 'START',
    nameAr: 'زر التشغيل',
    type: 'NO',
    pairs: '13 — 14',
    terminals: ['13', '14'],
    color: 'Green',
    mushroom: false,
    tone: 'green',
    blockDesc: 'بلوك Normally Open: قرصا التلامس متباعدان في الوضع الطبيعي، وجسر النقاط يهبط أثناء الضغط فيكتمل المسار 13→14.',
    collarDesc: 'قبعة تثبيت معدنية تحيط بالزر الأخضر وتُحكم واجهة اللوحة أمام الغبار.',
    capDesc: 'القبعة الخضراء المستديرة للأمر اللحظي — تُترك عند الإفلات ليعيدها الزنبرك إلى الوضع الطبيعي.'
  },
  stop: {
    x: 1.75,
    name: 'STOP',
    nameAr: 'زر الإيقاف',
    type: 'NC',
    pairs: '21 — 22',
    terminals: ['21', '22'],
    color: 'Red',
    mushroom: true,
    tone: 'red',
    blockDesc: 'بلوك Normally Closed: الجسر يضغط القرصين على بعضهما في الوضع الطبيعي، والضغط يرفعهما فينقطع المسار 21→22.',
    collarDesc: 'قبعة الطوارئ ذات الحلقة الصفراء مع إطلاق بالضغط واللف (twist-release) بعد الفعل.',
    capDesc: 'القبعة الفطر الحمراء السطحية ليُضغط عليها بكف اليد أو بالمرفق في حالة الخطر.'
  }
};

export class PushButtonModel extends HardwareModel {
  constructor(stage) {
    super(stage);
    this.press = { start: 0, stop: 0 };
    this.pressTarget = { start: 0, stop: 0 };
    this.held = { start: false, stop: false };
    this.latched = false;
    this.stations = {};
    this.build();
  }

  buildStation(key, config) {
    const station = new THREE.Group();
    station.position.set(config.x, 0, 0);
    station.name = `station-${key}`;
    this.root.add(station);

    const baseOuter = new THREE.Group();
    const base = new THREE.Group();
    baseOuter.add(base);
    mesh(box(2.15, 2.15, 0.62, 0.1), matBakelite(), { parent: base });
    mesh(box(1.6, 0.22, 0.66, 0.04), matDarkSteel(), { parent: base, position: [0, 0.78, 0] });
    station.add(baseOuter);
    this.addPart({
      id: `${key}-base`,
      en: `${config.name} · Base & Terminal Housing`,
      ar: `${config.nameAr} · القاعدة والأطراف`,
      desc: 'قاعدة بلاستيكية تحمل بلوك النقاط وأكمام قفل الأطراف النحاسية، وتُثبَّت على فتحة 22.5 مم من مقدمة اللوحة.',
      role: 'القاعدة هي ما يُبقي الزر في موضعه: كسر أذرع التثبيت يجعل الزر يفلت من اللوحة ويُجهد أسلاك التحكم.',
      group: baseOuter,
      position: [0, 0, 0.34],
      explode: { dir: [0, 0, -1], dist: 1.6 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'Ø22.5 mm', tone: 'steel' }],
      data: [{ k: 'المادة', v: 'PA66 — self-extinguishing' }]
    });

    const blockOuter = new THREE.Group();
    const block = new THREE.Group();
    blockOuter.add(block);
    mesh(box(1.9, 1.66, 1.05, 0.08), matIvory(), { parent: block });
    mesh(box(1.94, 0.9, 0.2, 0.03), matDarkSteel(), { parent: block, position: [0, -0.2, 0.5] });
    const bridge = new THREE.Group();
    mesh(box(0.34, 1.25, 0.16, 0.03), matBrushedSteel(), { parent: bridge });
    contactPad(bridge, { width: 0.5, depth: 0.42, thickness: 0.13, position: [0, -0.66, -0.08], material: matSilverContact() });
    block.add(bridge);

    const pads = [];
    for (let side = -1; side <= 1; side += 1) {
      const pad = contactPad(block, { width: 0.52, depth: 0.44, thickness: 0.14, position: [side * 0.52, -0.72, -0.08] });
      mesh(box(0.13, 0.75, 0.11, 0.02), matCopperWire(), { parent: block, position: [side * 0.52, -1.15, -0.08] });
      pads.push(pad);
    }
    station.add(blockOuter);
    this.addPart({
      id: `${key}-block`,
      en: `${config.name} · ${config.type} Contact Block`,
      ar: `${config.nameAr} · بلوك نقاط ${config.type}`,
      desc: config.blockDesc,
      role: 'بلوك النقاط يُركَّب بأكمام قفل خلف الزر: إن لم تسمع صوت القفل فقد يبقى البلوك مفصولًا وتظهر الدائرة صحيحة وهي مفتوحة.',
      group: blockOuter,
      position: [0, 0, 1.16],
      explode: { dir: [0, 1, 0], dist: 1.9, stagger: 0.25 },
      ghostable: true,
      accent: config.type === 'NO' ? '#16a34a' : '#dc2626',
      tags: [{ text: config.pairs, tone: config.tone }, { text: 'snap-action', tone: '' }],
      data: [
        { k: 'ترقيم الأطراف', v: config.pairs },
        { k: 'التيار الحراري', v: '10 A / 250 V AC' },
        { k: 'تيار الاستخدام AC-15', v: '4 A / 230 V AC' }
      ]
    });

    const plungerOuter = new THREE.Group();
    const plunger = new THREE.Group();
    plungerOuter.add(plunger);
    mesh(cylinder(0.5, 0.5, 1.15, 22), matChrome(), { parent: plunger, rotation: [Math.PI / 2, 0, 0] });
    mesh(box(1.05, 0.16, 0.5, 0.02), matBrushedSteel(), { parent: plunger, position: [0, 0, -0.3] });
    mesh(box(0.16, 1.05, 0.5, 0.02), matBrushedSteel(), { parent: plunger, position: [0, 0, -0.3] });
    station.add(plungerOuter);
    this.addPart({
      id: `${key}-plunger`,
      en: `${config.name} · Plunger`,
      ar: `${config.nameAr} · المكبس`,
      desc: 'المكبس ينقل حركة القبعة إلى جسر النقاط بمسافة محددة (≈ 3.2 mm) مع أذرع تمنع الدوران.',
      role: 'المكبس المكسور أو المصقول يعطي ضغط نقاط ناقصًا، فترتفع مقاومة التلامس ويسخن البلوك من الداخل.',
      group: plungerOuter,
      position: [0, 0, 2.15],
      explode: { dir: [0, 0, 1], dist: 1.5, stagger: 0.1 },
      accent: '#0284c7',
      tags: [{ text: 'stroke ≈ 3.2 mm', tone: 'blue' }],
      data: [{ k: 'المادة', v: 'POM — low friction' }]
    });

    const springOuter = new THREE.Group();
    const spring = compressionSpring(new THREE.Group(), { radius: 0.42, height: 1.0, turns: 7, wire: 0.075 });
    springOuter.add(spring.group);
    station.add(springOuter);
    this.addPart({
      id: `${key}-spring`,
      en: `${config.name} · Return Spring`,
      ar: `${config.nameAr} · الزنبرك المرجعي`,
      desc: 'زنبرك ضغط يعيد المكبس والنقاط إلى الوضع الطبيعي فور الإفلات — وهذا ما يجعل الزر momentary وليس maintained.',
      role: 'زنبرك ضعيف أو مكسور يعني بطء ارتداد: النقاط قد تبقى مغلقة أطول من اللازم أو لا تفتح دائرة الإيقاف أبدًا.',
      group: springOuter,
      position: [0, 0, 2.75],
      explode: { dir: [0, 0.3, 1], dist: 2.5, stagger: 0.15 },
      accent: '#64748b',
      tags: [{ text: '2 – 3 N', tone: 'steel' }],
      data: [{ k: 'الطول قبل الضغط', v: '10 mm' }, { k: 'عدد اللفات', v: '7 — فعّالة' }]
    });

    const collarOuter = new THREE.Group();
    const collar = new THREE.Group();
    collarOuter.add(collar);
    mesh(cylinder(1.05, 1.05, 0.36, 32), matChrome(), { parent: collar, rotation: [Math.PI / 2, 0, 0] });
    mesh(cylinder(0.92, 1.0, 0.14, 32), matDarkSteel(), { parent: collar, position: [0, 0, 0.2], rotation: [Math.PI / 2, 0, 0] });
    if (config.mushroom) {
      mesh(cylinder(1.32, 1.32, 0.1, 36), matColor('yellow'), { parent: collar, position: [0, 0, -0.22], rotation: [Math.PI / 2, 0, 0] });
    }
    station.add(collarOuter);
    this.addPart({
      id: `${key}-collar`,
      en: `${config.name} · Collar / Bezel`,
      ar: `${config.nameAr} · قبعة التثبيت`,
      desc: config.collarDesc,
      role: 'القبعة هي حلقة الإحكام IP65 أمام اللوحة؛ إهمال الجواني يسمح بدخول الغبار والرطوبة إلى بلوك النقاط.',
      group: collarOuter,
      position: [0, 0, 3.15],
      explode: { dir: [0, 0, 1], dist: 3.0, stagger: 0.2 },
      accent: '#94a3b8',
      tags: [{ text: 'IP65 front', tone: 'steel' }],
      data: [{ k: 'عزم الربط', v: '0.6 N·m يدوي' }]
    });

    const capOuter = new THREE.Group();
    const cap = new THREE.Group();
    capOuter.add(cap);
    if (config.mushroom) {
      mesh(cylinder(0.52, 0.52, 0.5, 24), matGloss('red'), { parent: cap, rotation: [Math.PI / 2, 0, 0] });
      mesh(cylinder(1.16, 1.05, 0.42, 36), matGloss('red'), { parent: cap, position: [0, 0, 0.55], rotation: [Math.PI / 2, 0, 0] });
      mesh(cylinder(1.2, 1.2, 0.12, 36), matColor('red'), { parent: cap, position: [0, 0, 0.8], rotation: [Math.PI / 2, 0, 0] });
    } else {
      mesh(cylinder(0.86, 0.82, 0.5, 32), matGloss('green'), { parent: cap, rotation: [Math.PI / 2, 0, 0] });
      mesh(cylinder(0.88, 0.88, 0.1, 32), matColor('green'), { parent: cap, position: [0, 0, 0.28], rotation: [Math.PI / 2, 0, 0] });
    }
    station.add(capOuter);
    this.addPart({
      id: `${key}-cap`,
      en: `${config.name} · ${config.mushroom ? 'Mushroom Cap' : 'Actuator Cap'}`,
      ar: `${config.nameAr} · ${config.mushroom ? 'القبعة الفطر' : 'قبعة الزر'}`,
      desc: config.capDesc,
      role: 'اللون ليس تجميلًا: الأحمر للإيقاف والطوارئ والأخضر للتشغيل، وأي مخالفة للترميز تُعد خللًا في تقييم المخاطر.',
      group: capOuter,
      position: [0, 0, 3.55],
      explode: { dir: [0, 0, 1], dist: 3.7, stagger: 0.3 },
      accent: config.mushroom ? '#dc2626' : '#16a34a',
      tags: [{ text: config.color, tone: config.tone }],
      data: [{ k: 'اللون القياسي', v: config.color }]
    });

    const terminals = [];
    for (let i = 0; i < 2; i += 1) {
      const terminalGroup = new THREE.Group();
      screwTerminal(terminalGroup, { width: 0.42, height: 0.54, depth: 0.6 });
      station.add(terminalGroup);
      const code = config.terminals[i];
      const part = this.addPart({
        id: `${key}-t${i + 1}`,
        en: `${config.name} · Terminal ${code}`,
        ar: `${config.nameAr} · طرف ${code}`,
        desc: `طرف ${code} من بلوك ${config.type} — ${i === 0 ? 'يدخل إليه تيار سلسلة التحكم' : 'يخرج إلى الملف أو النقطة التالية في السلسلة'}.`,
        role: 'استخدم أطرافًا معزولة وسلك تحكم 1.5 mm² مرقّمًا: الأطراف المكشوفة أكثر مصادر الأعطال المتقطعة شيوعًا.',
        group: terminalGroup,
        position: [i === 0 ? -1.05 : 1.05, -0.1, 0.34],
        explode: { dir: [i === 0 ? -1 : 1, -0.5, 0], dist: 1.6, stagger: 0.35 },
        accent: '#d97706',
        tags: [{ text: code, tone: config.tone }],
        data: [{ k: 'عزم الربط', v: '0.4 N·m' }, { k: 'مقطع الكابل', v: '0.5 – 1.5 mm²' }]
      });
      const anchor = new THREE.Object3D();
      anchor.position.set(0, 0.42, 0);
      part.group.add(anchor);
      terminals.push({ code, part, anchor });
    }

    return {
      config,
      block,
      bridge,
      pads,
      plunger,
      spring: spring.group,
      cap,
      terminals
    };
  }

  build() {
    for (const key of ['start', 'stop']) {
      this.stations[key] = this.buildStation(key, STATION_CONFIG[key]);
    }

    const holdingOuter = new THREE.Group();
    const holding = new THREE.Group();
    holdingOuter.add(holding);
    mesh(box(1.5, 0.9, 0.7, 0.06), matIvory(), { parent: holding });
    this.holdBar = contactPad(holding, { width: 0.4, depth: 0.4, thickness: 0.12, position: [-0.42, -0.05, 0.4] });
    this.holdBar2 = contactPad(holding, { width: 0.4, depth: 0.4, thickness: 0.12, position: [0.42, -0.05, 0.4] });
    this.coilLamp = indicatorLamp(holding, { radius: 0.26, position: [0, 0.14, 0.42], color: '#0284c7' });
    const anchor = new THREE.Object3D();
    anchor.position.set(0, 0.66, 0.2);
    holding.add(anchor);
    this.root.add(holdingOuter);
    this.addPart({
      id: 'holding',
      en: 'Holding Circuit (seal-in contact)',
      ar: 'دائرة القفل الذاتي',
      desc: 'نقطة NO مساعدة على الكونتاكتور موضوعة بالتوازي مع زر START: بعد الجذب يمر التيار عبرها بدل الزر فيستمر التشغيل بعد الإفلات.',
      role: 'زر START يلامس الملف لحظة فقط؛ بدون نقطة القفل لن يبقى المحرك يعمل بعد ترك الزر.',
      group: holdingOuter,
      position: [0, -2.05, 0.4],
      explode: { dir: [0, -1, 0.35], dist: 1.5, stagger: 0.45 },
      accent: '#0284c7',
      tags: [{ text: 'NO 13-14', tone: 'green' }, { text: 'seal-in', tone: 'blue' }],
      data: [{ k: 'الوظيفة', v: 'إبقاء أمر التشغيل بعد إفلات الزر' }]
    });
    this.holdingAnchor = anchor;
  }

  setPressed(key, on) {
    this.held[key] = on;
    this.pressTarget[key] = on ? 1 : 0;
    if (key === 'start' && on) this.latched = true;
    if (key === 'stop' && on) this.latched = false;
  }

  animate(dt) {
    for (const key of ['start', 'stop']) {
      const station = this.stations[key];
      this.press[key] = damp(this.press[key], this.pressTarget[key], 24, dt);
      if (Math.abs(this.press[key] - this.pressTarget[key]) < 0.002) this.press[key] = this.pressTarget[key];
      const value = this.press[key];
      const made = smoothstep(value, 0.4, 0.9);

      station.cap.position.z = -value * TRAVEL;
      station.plunger.position.z = -value * TRAVEL;
      station.spring.scale.z = 1 - value * 0.38;
      station.bridge.position.y = made * 0.3;

      const closed = key === 'start' ? this.press.start > 0.4 : this.press.stop < 0.6;
      for (const pad of station.pads) {
        pad.material.emissive.set('#16a34a');
        pad.material.emissiveIntensity = closed ? 0.5 : 0;
      }
    }

    const spread = this.latched ? 0.42 : 0.64;
    this.holdBar.position.x = -spread;
    this.holdBar2.position.x = spread;
    this.holdBar.material.emissive.set('#16a34a');
    this.holdBar2.material.emissive.set('#16a34a');
    this.holdBar.material.emissiveIntensity = this.latched ? 0.5 : 0;
    this.holdBar2.material.emissiveIntensity = this.latched ? 0.5 : 0;
    this.coilLamp.material.emissiveIntensity = this.latched ? 3.4 : 0.12;
    this.stage.blueLight.intensity = 20 + (this.latched ? 16 : 0);
  }

  status() {
    if (this.press.stop > 0.5) return { text: 'STOP PRESSED · NC OPEN', tone: 'fault' };
    if (this.press.start > 0.5) return { text: 'START PRESSED · NO CLOSED', tone: 'closed' };
    return this.latched
      ? { text: 'RUNNING · HOLD CLOSED', tone: 'closed' }
      : { text: 'IDLE · NO OPEN / NC CLOSED', tone: 'open' };
  }

  readouts() {
    return [
      { label: 'START NO 13-14', value: this.press.start > 0.4 ? 'CLOSED' : 'OPEN', tone: this.press.start > 0.4 ? 'live' : 'hot' },
      { label: 'STOP NC 21-22', value: this.press.stop > 0.4 ? 'OPEN' : 'CLOSED', tone: this.press.stop > 0.4 ? 'hot' : 'live' },
      { label: 'TRAVEL START', value: `${(this.press.start * MAX_TRAVEL_MM).toFixed(1)} mm`, bar: this.press.start, barTone: 'gap' },
      { label: 'TRAVEL STOP', value: `${(this.press.stop * MAX_TRAVEL_MM).toFixed(1)} mm`, bar: this.press.stop, barTone: 'gap' },
      { label: 'SPRING LOAD', value: `${(2 + this.press.start * 1.4).toFixed(1)} / ${(2.4 + this.press.stop * 1.6).toFixed(1)} N` },
      { label: 'COIL A1-A2', value: this.latched ? 'ENERGIZED' : 'DE-ENERGIZED', tone: this.latched ? 'live' : 'hot' }
    ];
  }

  states() {
    const noClosed = this.press.start > 0.4;
    const ncClosed = this.press.stop < 0.6;
    return [
      { code: 'NO 13-14', value: noClosed ? 'CLOSED' : 'OPEN', tone: noClosed ? 'is-closed' : 'is-open' },
      { code: 'NC 21-22', value: ncClosed ? 'CLOSED' : 'OPEN', tone: ncClosed ? 'is-closed' : 'is-open' },
      { code: 'HOLD', value: this.latched ? 'SEALED' : 'BROKEN', tone: this.latched ? 'is-closed' : 'is-open' },
      { code: 'COIL', value: this.latched ? 'ON' : 'OFF', tone: this.latched ? 'is-closed' : 'is-open' }
    ];
  }

  controls() {
    return [
      {
        kind: 'momentary',
        text: 'اضغط START',
        onPress: () => this.setPressed('start', true),
        onRelease: () => this.setPressed('start', false)
      },
      {
        kind: 'momentary',
        text: 'اضغط STOP',
        onPress: () => this.setPressed('stop', true),
        onRelease: () => this.setPressed('stop', false)
      },
      {
        kind: 'toggle',
        text: 'فصل الملف (Drop coil)',
        textOn: 'إعادة تغذية الملف',
        value: () => !this.latched,
        onChange: (on) => { this.latched = !on; }
      }
    ];
  }

  labelSpecs() {
    const specs = [];
    for (const key of ['start', 'stop']) {
      const station = this.stations[key];
      specs.push({
        text: key === 'start' ? 'START · NO' : 'STOP · NC',
        object: station.cap,
        tone: key === 'start' ? 'aux' : 'nc'
      });
      for (const terminal of station.terminals) {
        specs.push({ text: terminal.code, object: terminal.anchor, tone: key === 'start' ? 'aux' : 'nc' });
      }
      specs.push({
        text: `${station.config.type} ${station.config.pairs}`,
        object: station.bridge,
        enabledBy: (model) => model.explode > 0.18
      });
    }
    specs.push({ text: this.latched ? 'HOLD CLOSED' : 'HOLD OPEN', object: this.holdingAnchor, tone: this.latched ? 'aux' : 'nc' });
    return specs;
  }

  describePart(part) {
    if (!part) return [];
    const live = [];
    const key = part.id.startsWith('start') ? 'start' : part.id.startsWith('stop') ? 'stop' : null;
    if (key) {
      const pressed = this.press[key] > 0.4;
      live.push({ k: 'الضغط الحالي', v: pressed ? 'مضغوط الآن' : 'مُفلت' });
      live.push({
        k: `حالة ${key === 'start' ? 'NO' : 'NC'}`,
        v: key === 'start' ? (pressed ? 'CLOSED' : 'OPEN') : (pressed ? 'OPEN' : 'CLOSED'),
        ltr: true
      });
      live.push({ k: 'مسافة المكبس', v: `${(this.press[key] * MAX_TRAVEL_MM).toFixed(1)} / 3.2 mm`, ltr: true });
      live.push({ k: 'انضغاط الزنبرك', v: `${Math.round(this.press[key] * 38)}%`, ltr: true });
    }
    if (part.id === 'holding') {
      live.push({ k: 'نقطة القفل', v: this.latched ? 'مغلقة — تحتفظ بالتشغيل' : 'مفتوحة' });
      live.push({ k: 'ملف A1-A2', v: this.latched ? 'ENERGIZED' : 'DE-ENERGIZED', ltr: true });
    }
    return [...(part.data || []), ...live];
  }
}
