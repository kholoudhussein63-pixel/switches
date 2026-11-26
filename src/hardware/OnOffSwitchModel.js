import * as THREE from 'three';
import { HardwareModel, mesh } from '../three/HardwareModel.js';
import { box, cylinder } from '../three/geometries.js';
import {
  matBakelite, matBrushedSteel, matChrome, matCopper, matCopperWire,
  matDarkSteel, matGloss, matIvory, matColor
} from '../three/materials.js';
import { screwTerminal, hexNut, compressionSpring, contactPad, indicatorLamp } from './subassemblies.js';
import { smoothstep, damp } from '../core/dom.js';

const OFF_ANGLE = 0.62;
const ON_ANGLE = -0.62;
const CONTACT_GAP = 3.4;

export class OnOffSwitchModel extends HardwareModel {
  constructor(stage) {
    super(stage);
    this.state = 'off';
    this.angle = OFF_ANGLE;
    this.angleTarget = OFF_ANGLE;
    this.snap = 0;
    this.anchors = {};
    this.build();
  }

  anchor(name, parent, position) {
    const node = new THREE.Object3D();
    node.position.set(...position);
    node.name = name;
    parent.add(node);
    this.anchors[name] = node;
    return node;
  }

  build() {
    const body = new THREE.Group();
    mesh(box(3.1, 2.1, 1.6, 0.16), matBakelite(), { parent: body });
    mesh(box(3.16, 0.22, 1.66, 0.06), matDarkSteel(), { parent: body, position: [0, 0.7, 0] });
    mesh(box(1.6, 0.44, 1.68, 0.05), matIvory(), { parent: body, position: [0, -0.18, 0.02] });
    this.addPart({
      id: 'housing',
      en: 'Main Housing',
      ar: 'الجسم الرئيسي (Bakelite)',
      desc: 'غلاف عازل حراري مقاوم للصدمات يحمل محور المفتاح ويعزل النقاط الداخلية ويثبتها داخل اللوحة.',
      role: 'أي تشقق أو اصفرار في الجسم يعني أن العزل فقد خصائصه: استبدل المفتاح كاملًا ولا تُعد استخدامه.',
      group: body,
      position: [0, 0, -0.95],
      explode: { dir: [0, 0, -1], dist: 1.8 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'IEC 60947-3', tone: 'steel' }, { text: 'PA66 GF', tone: '' }],
      data: [
        { k: 'المادة', v: 'Polyamide 6.6 GF — عازل حراري' },
        { k: 'الوظيفة', v: 'حامل المحور + عزل النقاط + حماية IP20 من اللمس' }
      ]
    });

    const bezel = new THREE.Group();
    mesh(cylinder(1.04, 1.04, 0.32, 40), matDarkSteel(), { parent: bezel, rotation: [Math.PI / 2, 0, 0] });
    mesh(cylinder(0.94, 0.98, 0.12, 40), matColor('ink'), { parent: bezel, position: [0, 0, 0.18], rotation: [Math.PI / 2, 0, 0] });
    mesh(box(1.3, 0.4, 0.06, 0.03), matIvory(), { parent: bezel, position: [0, -0.52, 0.2] });
    this.addPart({
      id: 'bezel',
      en: 'Face Plate / Bezel',
      ar: 'واجهة اللوحة والقبعة الأمامية',
      desc: 'الواجهة المعدنية التي تُثبَّت على فتحة اللوحة وتُظهر علامة ON/OFF وتعطي حماية IP الأمامية.',
      role: 'يجب أن تلامس سطح اللوحة بالكامل مع جواني الإحكام، و إلا تسقط درجة الحماية IP65 ويدخل الغبار للنقاط.',
      group: bezel,
      position: [0, 0.1, 0.18],
      explode: { dir: [0, 0, 1], dist: 1.2, stagger: 0.1 },
      ghostable: true,
      accent: '#0284c7',
      tags: [{ text: 'Ø22.5 mm', tone: 'blue' }, { text: 'IP65 front', tone: 'blue' }],
      data: [{ k: 'القطر الخارجي', v: 'Ø30 mm على فتحة Ø22.5 mm' }, { k: 'المادة', v: 'Zn مصبوغ مطلي بالنيكل' }]
    });

    const collar = new THREE.Group();
    mesh(cylinder(0.6, 0.6, 1.05, 26), matChrome(), { parent: collar, rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 8; i += 1) {
      mesh(box(0.09, 0.08, 1.0, 0), matBrushedSteel(), {
        parent: collar,
        position: [Math.cos(i * 0.785) * 0.6, Math.sin(i * 0.785) * 0.6, 0]
      });
    }
    hexNut(collar, { acrossFlat: 1.34, height: 0.32, position: [0, 0, -0.34] });
    this.addPart({
      id: 'collar',
      en: 'Mounting Sleeve + Hex Nut',
      ar: 'الكم الملولب والصامولة السداسية',
      desc: 'كمّ مُلولب يمر عبر فتحة اللوحة مع صامولة سداسية تُثبّت المفتاح ميكانيكيًا وتُؤرض الوعاء المعدني للوحة.',
      role: 'ربط الصامولة بغير العزم الصحيح يترك المفتاح يدور داخل الفتحة، وهذا يُجهد لحام النقاط بمرور الوقت.',
      group: collar,
      position: [0, 0.1, 0.62],
      explode: { dir: [0, 0, 1], dist: 2.1, stagger: 0.2 },
      accent: '#64748b',
      tags: [{ text: 'M22 × 1', tone: 'steel' }],
      data: [{ k: 'عزم الربط', v: '0.4 N·m كحد أقصى' }]
    });

    const lever = new THREE.Group();
    mesh(cylinder(0.2, 0.2, 0.5, 20), matBrushedSteel(), { parent: lever, position: [0, 0, 0.7], rotation: [Math.PI / 2, 0, 0] });
    mesh(box(0.34, 1.45, 0.3, 0.1), matGloss('blue'), { parent: lever, position: [0, 0.6, 0.98] });
    mesh(box(0.42, 0.44, 0.34, 0.12), matColor('ink'), { parent: lever, position: [0, 1.32, 0.98] });
    this.addPart({
      id: 'lever',
      en: 'Actuator Lever',
      ar: 'ذراع التشغيل',
      desc: 'الجزء الذي يلمسه المشغّل: يدور ±35° حول المحور وينقل الحركة إلى الكام والنقاط المتحركة.',
      role: 'زاوية الذراع هي ما يجعل حالة المفتاح مقروءة من بعيد — أي ذراع مكسور أو مرتخي يعني قراءة حالة خاطئة على اللوحة.',
      group: lever,
      position: [0, 0.1, 0.2],
      explode: { dir: [0, 0.4, 1], dist: 2.7, stagger: 0.05 },
      accent: '#0284c7',
      tags: [{ text: 'ON / OFF', tone: 'blue' }, { text: '±35°', tone: '' }],
      data: [{ k: 'الحركة', v: 'Maintained مع snap-action' }, { k: 'العمر الميكانيكي', v: '≥ 10,000 عملية' }]
    });

    const mechanism = new THREE.Group();
    mesh(cylinder(0.17, 0.17, 1.5, 16), matBrushedSteel(), { parent: mechanism, position: [0, 0, -0.15], rotation: [Math.PI / 2, 0, 0] });
    mesh(box(0.48, 0.32, 0.4, 0.05), matDarkSteel(), { parent: mechanism, position: [0, -0.18, -0.5] });
    const cam = mesh(cylinder(0.34, 0.34, 0.16, 22), matChrome(), { parent: mechanism, position: [0, 0, -0.62], rotation: [Math.PI / 2, 0, 0] });
    cam.scale.set(1, 1, 1.7);
    compressionSpring(mechanism, { radius: 0.16, height: 0.5, turns: 6, wire: 0.05, position: [0.44, -0.24, -0.6] });
    this.addPart({
      id: 'snap-mechanism',
      en: 'Snap Mechanism & Cam',
      ar: 'آلية العمل السريع والكام',
      desc: 'كام مع زنبرك يفصلان سرعة انطباق النقاط عن سرعة يد المشغّل: عند تجاوز زاوية اللقمة يُطلق الزنبرك النقاط دفعة واحدة.',
      role: 'بدون snap-action يطول زمن القوس على النقاط أثناء التشغيل تحت الحمل، فتتآكل أو تلحم أسرع بعدة أضعاف.',
      group: mechanism,
      position: [0, 0.1, -0.5],
      explode: { dir: [0, 1, 0], dist: 2.0, stagger: 0.3 },
      accent: '#d97706',
      tags: [{ text: 'snap-action', tone: 'copper' }],
      data: [{ k: 'زاوية الإطلاق', v: '≈ 18° بعد منتصف الحركة' }]
    });

    const contacts = new THREE.Group();
    this.poles = [];
    for (let pole = 0; pole < 2; pole += 1) {
      const x = pole === 0 ? -0.8 : 0.8;
      const moving = new THREE.Group();
      moving.position.set(x, 0.1, -0.05);
      contacts.add(moving);
      const blade = mesh(box(0.16, 1.2, 0.1, 0.02), matCopper(), { parent: moving, position: [0, -0.45, 0] });
      contactPad(moving, { width: 0.42, depth: 0.42, thickness: 0.12, position: [0, -1.03, 0] });
      mesh(box(0.3, 0.2, 0.3, 0.04), matBrushedSteel(), { parent: moving, position: [0, 0.16, 0] });

      const fixed = new THREE.Group();
      fixed.position.set(x, -1.02, -0.05);
      contacts.add(fixed);
      for (let side = -1; side <= 1; side += 1) {
        contactPad(fixed, { width: 0.44, depth: 0.44, thickness: 0.14, position: [0, 0, side * 0.4] });
        mesh(box(0.15, 0.9, 0.12, 0.02), matCopperWire(), { parent: fixed, position: [0, -0.52, side * 0.4] });
      }
      this.poles.push({ moving, fixed, blade });
    }
    this.addPart({
      id: 'contacts',
      en: 'Internal Contact Set (1-2 / 3-4)',
      ar: 'مجموعة النقاط الداخلية',
      desc: 'قطبان مستقلان: لكل قطب شفرة نحاسية متحركة وقرصا تلامس ثابتان من سبيكة فضية عند الطرفين 1-2 و 3-4.',
      role: 'أول إنذار على تآكل النقاط هو ارتفاع مقاومة التلامس فوق ~50 mΩ أو اسوداد موضعي على أحد القرصين.',
      group: contacts,
      position: [0, 0, -0.9],
      explode: { dir: [0, -1, -0.25], dist: 1.5, stagger: 0.4 },
      accent: '#16a34a',
      tags: [{ text: 'AgNi', tone: 'green' }, { text: 'DPST', tone: '' }],
      data: [{ k: 'المادة', v: 'AgNi على نحاس مطلي بالفضة' }, { k: 'ضغط النقاط', v: '≈ 1.2 N لكل قطب' }]
    });

    const terminalSpecs = [
      { id: 't1', code: '1', x: -0.8, desc: 'دخل القطب الأول — من القاطع أو مصدر التغذية.' },
      { id: 't2', code: '2', x: -0.3, desc: 'خرج القطب الأول — إلى الحِمل أو دائرة التحكم.' },
      { id: 't3', code: '3', x: 0.3, desc: 'دخل القطب الثاني (القطب الثاني للمرحلة أو المحايد).' },
      { id: 't4', code: '4', x: 0.8, desc: 'خرج القطب الثاني — مع 2 يشكّلان عزلًا ثنائي القطب.' }
    ];
    this.terminals = [];
    for (const spec of terminalSpecs) {
      const group = new THREE.Group();
      screwTerminal(group, { width: 0.4, height: 0.5, depth: 0.58 });
      this.root.add(group);
      const part = this.addPart({
        id: spec.id,
        en: `Terminal ${spec.code}`,
        ar: `طرف التوصيل ${spec.code}`,
        desc: spec.desc,
        role: 'شدّ البرغي بعزمه الموصى به: التوصيلة الرخوة نقطة ساخنة تحرق البلاستيك من الخلف قبل أي عطل كهربائي.',
        group,
        position: [spec.x, -1.72, -1.32],
        explode: { dir: [spec.x, -1, -0.35], dist: 1.4, stagger: 0.25 },
        accent: '#d97706',
        tags: [{ text: spec.code, tone: 'copper' }],
        data: [{ k: 'عزم الربط', v: '0.5 – 0.6 N·m' }, { k: 'مقطع الكابل', v: 'حتى 2.5 mm²' }]
      });
      this.anchor(`anchor-${spec.id}`, part.group, [0, 0.4, 0]);
      this.terminals.push({ ...spec, part });
    }

    const pilot = new THREE.Group();
    mesh(cylinder(0.42, 0.42, 0.22, 24), matDarkSteel(), { parent: pilot, position: [0, 0, 0.06], rotation: [Math.PI / 2, 0, 0] });
    this.pilotLamp = indicatorLamp(pilot, { radius: 0.3, position: [0, 0, 0.2], color: '#16a34a' });
    this.root.add(pilot);
    const pilotPart = this.addPart({
      id: 'pilot',
      en: 'Pilot Indicator',
      ar: 'مصباح التأكيد',
      desc: 'مصباح LED خلفي يُغذى من نقطة مساعدة ويُظهر حالة المفتاح للمشغّل من على بُعد داخل اللوحة.',
      role: 'لا تعتمد على المصباح وحده لتأكيد الفصل: مصباح محترق يعطي قراءة OFF على دائرة ما زالت حية.',
      group: pilot,
      position: [0, 1.14, 0.36],
      explode: { dir: [0, 1, 0.5], dist: 1.7, stagger: 0.15 },
      accent: '#16a34a',
      tags: [{ text: 'ON = lit', tone: 'green' }],
      data: [{ k: 'التغذية', v: '230 V AC عبر LED داخلي' }]
    });

    const load = new THREE.Group();
    mesh(box(1.1, 1.3, 0.6, 0.1), matDarkSteel(), { parent: load, position: [0, -0.5, 0] });
    this.loadLamp = indicatorLamp(load, { radius: 0.42, position: [0, 0.32, 0.28], color: '#fbbf24' });
    mesh(cylinder(0.1, 0.1, 2.4, 10), matCopperWire(), { parent: load, position: [-1.6, -1.05, 0], rotation: [0, 0, Math.PI / 2] });
    this.root.add(load);
    const loadPart = this.addPart({
      id: 'load',
      en: 'Load (Indicator / Lamp)',
      ar: 'الحِمل (مصباح توضيحي)',
      desc: 'حِمل رمزي يوضّح الأثر الكهربائي الحقيقي لإغلاق النقاط: يتوصّل التيار فقط عند تباعد صفري بين الشفرة والأقراص.',
      role: 'في لوحة حقيقية يكون الحِمل محركًا أو محولًا؛ يجب أن يكون تياره أقل من التيار المقنّن للمفتاح وفئة استخدامه مناسبة.',
      group: load,
      position: [3.3, -1.05, -0.9],
      explode: { dir: [1, 0, 0], dist: 1.6, stagger: 0.35 },
      accent: '#fbbf24',
      tags: [{ text: 'LOAD', tone: 'copper' }],
      data: [{ k: 'نوع الحِمل', v: 'مقاومي AC-1 (مصباح)' }]
    });

    this.anchor('lever-anchor', this.part('lever').group, [0, 0.4, 1.0]);
    this.anchor('onoff-mark', this.part('bezel').group, [0, -0.52, 0.26]);
    this.anchor('pilot-anchor', pilotPart.group, [0, 0, 0.32]);
    this.anchor('load-anchor', loadPart.group, [0, 0.9, 0]);
  }

  setState(next) {
    this.state = next;
    this.angleTarget = next === 'on' ? ON_ANGLE : OFF_ANGLE;
  }

  animate(dt) {
    this.angle = damp(this.angle, this.angleTarget, 11, dt);
    const progress = (this.angle - OFF_ANGLE) / (ON_ANGLE - OFF_ANGLE);
    this.snap = smoothstep(progress, 0.34, 0.66);

    this.part('lever').group.rotation.z = this.angle;
    this.part('snap-mechanism').group.rotation.z = this.angle * 0.9;
    for (const pole of this.poles) {
      pole.moving.rotation.z = -this.snap * 0.36;
      pole.moving.position.y = 0.1 - this.snap * 0.03;
      pole.blade.material.emissive.set('#16a34a');
      pole.blade.material.emissiveIntensity = this.snap * 0.5;
    }

    this.pilotLamp.material.emissiveIntensity = 0.12 + this.snap * 3.1;
    this.loadLamp.material.emissiveIntensity = this.snap * 4.4;
    this.stage.arcLight.position.set(0, -0.9, -0.95);
    this.stage.arcLight.intensity = this.snap * 9;
  }

  status() {
    return this.state === 'on'
      ? { text: 'ON · CONTACTS CLOSED', tone: 'closed' }
      : { text: 'OFF · CONTACTS OPEN', tone: 'open' };
  }

  readouts() {
    const gap = (1 - this.snap) * CONTACT_GAP;
    return [
      { label: 'POLE 1 (1-2)', value: this.snap > 0.5 ? 'CLOSED' : 'OPEN', tone: this.snap > 0.5 ? 'live' : 'hot' },
      { label: 'POLE 2 (3-4)', value: this.snap > 0.5 ? 'CLOSED' : 'OPEN', tone: this.snap > 0.5 ? 'live' : 'hot' },
      { label: 'LEVER', value: `${(this.angle * 57.3).toFixed(0)}°` },
      { label: 'CONTACT GAP', value: `${gap.toFixed(2)} mm`, bar: gap / CONTACT_GAP, barTone: 'gap' },
      { label: 'RATED', value: '10 A / 250 V' }
    ];
  }

  states() {
    return [
      { code: 'ON/OFF', value: this.state.toUpperCase(), tone: this.snap > 0.5 ? 'is-closed' : 'is-open' },
      { code: 'LOAD', value: this.snap > 0.5 ? 'ENERGIZED' : 'DE-ENERGIZED', tone: this.snap > 0.5 ? 'is-closed' : 'is-open' }
    ];
  }

  controls() {
    return [
      {
        kind: 'segment',
        label: 'الحالة',
        options: [
          { value: 'on', text: 'ON', tone: 'on' },
          { value: 'off', text: 'OFF', tone: 'red' }
        ],
        value: () => this.state,
        onChange: (value) => this.setState(value)
      }
    ];
  }

  labelSpecs() {
    const closed = () => this.snap > 0.5;
    return [
      { text: 'ON / OFF', tone: 'blue', object: 'onoff-mark' },
      { text: '1', object: 'anchor-t1', tone: 'power' },
      { text: '2', object: 'anchor-t2', tone: 'power' },
      { text: '3', object: 'anchor-t3', tone: 'power' },
      { text: '4', object: 'anchor-t4', tone: 'power' },
      { text: 'SNAP CAM', object: 'lever-anchor', enabledBy: (model) => model.explode > 0.2 },
      { text: 'PILOT', object: 'pilot-anchor', tone: 'aux' },
      { text: closed() ? 'LIVE' : 'DEAD', object: 'load-anchor', tone: closed() ? 'aux' : 'nc' }
    ];
  }

  describePart(part) {
    if (!part) return [];
    const live = [];
    if (part.id === 'contacts') {
      live.push({ k: 'الحالة اللحظية', v: this.snap > 0.5 ? 'CLOSED — مسار ناقل كامل' : 'OPEN — لا يمر تيار', ltr: true });
      live.push({ k: 'تباعد النقاط', v: `${((1 - this.snap) * CONTACT_GAP).toFixed(2)} mm`, ltr: true });
    }
    if (part.id === 'lever') live.push({ k: 'الزاوية', v: `${(this.angle * 57.3).toFixed(0)}° → ${this.state.toUpperCase()}`, ltr: true });
    if (part.id.startsWith('t')) {
      live.push({ k: 'التوصيل', v: this.snap > 0.5 ? 'متصل بالقطب المقابل (1→2 أو 3→4)' : 'منفصل — دائرة مفتوحة' });
      live.push({ k: 'الجهد المتوقع', v: this.snap > 0.5 ? '≈ 0 V على النقاط المغلقة' : 'جهد المصدر كامل على الفجوة' });
    }
    if (part.id === 'pilot') live.push({ k: 'المصباح', v: this.snap > 0.5 ? 'مضاء (ON)' : 'مطفأ (OFF)' });
    if (part.id === 'load') live.push({ k: 'الحِمل', v: this.snap > 0.5 ? 'يعمل — تيار يمر' : 'متوقف' });
    return [...(part.data || []), ...live];
  }
}
