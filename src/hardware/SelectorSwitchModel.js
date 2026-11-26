import * as THREE from 'three';
import { HardwareModel, mesh } from '../three/HardwareModel.js';
import { box, cylinder } from '../three/geometries.js';
import {
  matBakelite, matBrushedSteel, matChrome, matColor, matDarkSteel, matGloss,
  matIvory, matSilverContact, matCopperWire
} from '../three/materials.js';
import { screwTerminal, contactPad, compressionSpring, indicatorLamp } from './subassemblies.js';
import { smoothstep, damp, clamp } from '../core/dom.js';

const DETENTS = [
  { position: '1', angle: -0.785, label: 'Manual', block: 0 },
  { position: '0', angle: 0, label: 'Off', block: -1 },
  { position: '2', angle: 0.785, label: 'Auto', block: 2 }
];
const WINDOW = 0.42;

function camLift(angle, detent) {
  const delta = Math.abs(angle - detent);
  return smoothstep(1 - clamp(delta / WINDOW, 0, 1), 0.15, 0.7);
}

export class SelectorSwitchModel extends HardwareModel {
  constructor(stage) {
    super(stage);
    this.position = '0';
    this.angle = 0;
    this.angleTarget = 0;
    this.blocks = [];
    this.build();
  }

  build() {
    const plateOuter = new THREE.Group();
    const plate = new THREE.Group();
    plateOuter.add(plate);
    mesh(cylinder(1.3, 1.3, 0.26, 44), matDarkSteel(), { parent: plate, rotation: [Math.PI / 2, 0, 0] });
    mesh(cylinder(1.42, 1.42, 0.08, 44), matColor('yellow'), { parent: plate, position: [0, 0, -0.14], rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 3; i += 1) {
      const mark = mesh(box(0.12, 0.34, 0.04, 0), matIvory(), { parent: plate, position: [Math.sin(DETENTS[i].angle) * 1.05, Math.cos(DETENTS[i].angle) * 1.05, 0.15] });
      mark.rotation.z = -DETENTS[i].angle;
    }
    mesh(box(1.5, 0.42, 0.05, 0.03), matIvory(), { parent: plate, position: [0, -0.72, 0.15] });
    this.root.add(plateOuter);
    this.addPart({
      id: 'faceplate',
      en: 'Dial Face Plate',
      ar: 'واجهة التدريج',
      desc: 'واجهة تحمل علامات الأوضاع 1 · 0 · 2 وحلقة الأمان الصفراء، وتُظهر للمشغّل الوضع الحالي من مسافة.',
      role: 'قراءة الوضع من الواجهة وحدها غير كافية للتأكد من فصل الدائرة: يجب تأكيد الحالة من مؤشر النقاط أو من قياس.',
      group: plateOuter,
      position: [0, 0.1, 1.05],
      explode: { dir: [0, 0, 1], dist: 1.1, stagger: 0.05 },
      ghostable: true,
      accent: '#0284c7',
      tags: [{ text: '1 · 0 · 2', tone: 'blue' }],
      data: [{ k: 'الحلقة', v: 'IP54 face ring, Zn' }]
    });

    const knobOuter = new THREE.Group();
    const knob = new THREE.Group();
    knobOuter.add(knob);
    mesh(cylinder(0.62, 0.5, 0.95, 26), matGloss('ink'), { parent: knob, position: [0, 0, 0.5], rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 12; i += 1) {
      const grip = mesh(box(0.1, 0.1, 0.85, 0.02), matBrushedSteel(), {
        parent: knob,
        position: [Math.cos(i * 0.5236) * 0.58, Math.sin(i * 0.5236) * 0.58, 0.5]
      });
      grip.rotation.z = i * 0.5236;
    }
    mesh(box(0.18, 1.25, 0.16, 0.05), matColor('blue'), { parent: knob, position: [0, 0.5, 0.98] });
    this.root.add(knobOuter);
    this.addPart({
      id: 'knob',
      en: 'Selector Knob',
      ar: 'مقبض الاختيار',
      desc: 'المقبض الذي يديره المشغّل: يلتحم بالمحور ويحدد الوضع بالأرقام 1 / 0 / 2 مع إحساس واضح باللقلقة.',
      role: 'المقبض المرتخي يعطي زاوية غير دقيقة بين اللقلقتين، وقد يبقى بلوك نقاط في وضع غير مقصود تمامًا.',
      group: knobOuter,
      position: [0, 0.1, 1.2],
      explode: { dir: [0, 0.25, 1], dist: 2.4, stagger: 0.05 },
      accent: '#0284c7',
      tags: [{ text: '±45°', tone: '' }, { text: 'maintained', tone: 'blue' }],
      data: [{ k: 'زاوية الخطوة', v: '45° لكل وضع' }]
    });

    const shaftOuter = new THREE.Group();
    const shaft = new THREE.Group();
    shaftOuter.add(shaft);
    mesh(cylinder(0.2, 0.2, 3.4, 20), matChrome(), { parent: shaft, position: [0, 0, -0.9], rotation: [Math.PI / 2, 0, 0] });
    mesh(box(0.44, 0.06, 1.4, 0.01), matBrushedSteel(), { parent: shaft, position: [0, 0.1, -1.3] });
    hexCollar(shaft, { position: [0, 0, 0.35] });
    this.root.add(shaftOuter);
    this.addPart({
      id: 'shaft',
      en: 'Rotary Shaft + Collar',
      ar: 'عمود الدوران والياقة',
      desc: 'عمود معدني يحمل الكامات ويدور بزاوية المقبض نفسها، مع ياقة تحدد عمق التركيب وتمنع الدوران الزائد.',
      role: 'أي تآكل في شق ربط المقبض يُفقد العلاقة بين زاوية المقبض وزاوية الكام: المؤشر يقول 0 والنقاط مغلقة.',
      group: shaftOuter,
      position: [0, 0.1, 0.6],
      explode: { dir: [0, 1, 0.2], dist: 2.1, stagger: 0.15 },
      accent: '#64748b',
      tags: [{ text: 'Ø7 mm D-shaft', tone: 'steel' }],
      data: [{ k: 'المادة', v: 'C360 brass, nickel plated' }]
    });

    const camsOuter = new THREE.Group();
    const cams = new THREE.Group();
    camsOuter.add(cams);
    this.camDiscs = [];
    for (let i = 0; i < 3; i += 1) {
      const disc = new THREE.Group();
      disc.position.z = -0.75 - i * 0.62;
      cams.add(disc);
      const lobe = mesh(cylinder(0.5, 0.5, 0.12, 28), matChrome(), { parent: disc, rotation: [Math.PI / 2, 0, 0] });
      lobe.scale.set(1, 1, 1.85);
      lobe.position.y = 0.16;
      mesh(box(0.08, 0.9, 0.14, 0.02), matBrushedSteel(), { parent: disc, position: [0, 0.3, 0] });
      this.camDiscs.push({ disc, lobe, index: i });
    }
    this.root.add(camsOuter);
    this.addPart({
      id: 'cams',
      en: 'Cam Stack',
      ar: 'مجموعة الكامات',
      desc: 'ثلاث كامات على عمود واحد، كل كامة لها بروز بزاوية محددة يحدد أي وضع يفتح أي بلوك نقاط.',
      role: 'الكامات هي التي تصنع تسلسل break-before-make: لو استُخدمت كامات make-before-make لتلامست دائرتا Manual و Auto معًا.',
      group: camsOuter,
      position: [0, 0.1, -0.15],
      explode: { dir: [0, 0.7, -1], dist: 1.9, stagger: 0.25 },
      accent: '#d97706',
      tags: [{ text: '3 cams', tone: 'copper' }],
      data: [{ k: 'زاوية البروز', v: '45° لكل كامة' }]
    });

    const blockSpecs = [
      { id: 'blockA', x: -0.95, code: '11 — 14', ar: 'البلوك الأيسر (Manual)', detent: DETENTS[0].angle, tone: 'green',
        desc: 'بلوك نقاط NO يُغلق عند الوضع 1 (Manual): يمر التيار إلى دائرة التشغيل المحلي من اللوحة.' },
      { id: 'blockB', x: 0, code: '21 — 22', ar: 'البلوك الأوسط (Interlock)', detent: null, tone: 'red',
        desc: 'بلوك NC مفتوح في الوضعين 1 و 2 ومغلق في الوضع 0 — يعمل كحلقة أمان تمنع التشغيل اليدوي والمؤتمت معًا.' },
      { id: 'blockC', x: 0.95, code: '31 — 34', ar: 'البلوك الأيمن (Auto)', detent: DETENTS[2].angle, tone: 'green',
        desc: 'بلوك نقاط NO يُغلق عند الوضع 2 (Auto): يسلّم السيطرة إلى خرج الـPLC أو مرحل المؤقت.' }
    ];

    for (const spec of blockSpecs) {
      const blockOuter = new THREE.Group();
      const block = new THREE.Group();
      blockOuter.add(block);
      mesh(box(0.86, 1.35, 1.1, 0.05), matIvory(), { parent: block });
      const follower = new THREE.Group();
      follower.position.set(0, 0.72, 0.55);
      block.add(follower);
      mesh(cylinder(0.2, 0.2, 0.16, 16), matChrome(), { parent: follower, rotation: [0, 0, Math.PI / 2] });
      mesh(box(0.16, 0.9, 0.14, 0.02), matBrushedSteel(), { parent: follower, position: [0, -0.42, -0.1] });
      const bridge = mesh(box(0.16, 0.7, 0.1, 0.02), matCopperWire(), { parent: block, position: [0, -0.2, -0.1] });
      const padA = contactPad(block, { width: 0.42, depth: 0.4, thickness: 0.12, position: [-0.28, -0.52, -0.1] });
      const padB = contactPad(block, { width: 0.42, depth: 0.4, thickness: 0.12, position: [0.28, -0.52, -0.1] });
      const spring = compressionSpring(block, { radius: 0.13, height: 0.42, turns: 5, wire: 0.045, position: [0, 0.32, 0.2] });
      const lamp = indicatorLamp(block, { radius: 0.16, position: [0, -0.78, 0.3], color: spec.tone === 'green' ? '#16a34a' : '#dc2626' });
      this.root.add(blockOuter);

      const terminals = [];
      for (let i = 0; i < 2; i += 1) {
        const terminalGroup = new THREE.Group();
        screwTerminal(terminalGroup, { width: 0.34, height: 0.46, depth: 0.5 });
        blockOuter.add(terminalGroup);
        const code = spec.code.split(' — ')[i];
        const part = this.addPart({
          id: `${spec.id}-t${i + 1}`,
          en: `Terminal ${code}`,
          ar: `طرف ${code}`,
          desc: `طرف ${code} من ${spec.ar} — ${i === 0 ? 'دخل البلوك من سلسلة التحكم' : 'خرج البلوك إلى الملف أو المحرك'}.`,
          role: 'ترقيم الأطراف على الكام هو ما يجعل قراءة المخطط ممكنة: لا تُبدل الأسلاك دون توثيق الرقمين معًا.',
          group: terminalGroup,
          position: [(i - 0.5) * 0.62, -0.95, -0.55],
          explode: { dir: [(i - 0.5) * 0.8, -1, -0.3], dist: 1.4, stagger: 0.5 },
          accent: '#d97706',
          tags: [{ text: code, tone: spec.tone }],
          data: [{ k: 'العزم', v: '0.4 N·m' }]
        });
        const anchor = new THREE.Object3D();
        anchor.position.set(0, 0.36, 0);
        part.group.add(anchor);
        terminals.push({ code, part, anchor });
      }

      const part = this.addPart({
        id: spec.id,
        en: `Contact Block ${spec.code}`,
        ar: spec.ar,
        desc: spec.desc,
        role: 'المتابعة اللحظية: رافع الكام يدفع الجسر فينطبق القرصان؛ أي ارتفاع في ضغط الزنبرك يُبطئ الفتح عند العودة.',
        group: blockOuter,
        position: [spec.x, 0.05, -0.95],
        explode: { dir: [spec.x * 0.6, -0.5, -1], dist: 1.7, stagger: 0.35 },
        ghostable: true,
        accent: spec.tone === 'green' ? '#16a34a' : '#dc2626',
        tags: [{ text: spec.code, tone: spec.tone }, { text: 'cam-driven', tone: '' }],
        data: [
          { k: 'ترقيم الأطراف', v: spec.code },
          { k: 'زاوية الكام', v: spec.detent === null ? 'وضع 0 فقط' : '45°' },
          { k: 'التيار الحراري', v: '10 A / 250 V AC' }
        ]
      });
      this.blocks.push({ ...spec, part, follower, bridge, padA, padB, spring: spring.group, lamp, terminals, lift: 0 });
    }

    const bodyOuter = new THREE.Group();
    const body = new THREE.Group();
    bodyOuter.add(body);
    mesh(box(3.1, 2.6, 1.5, 0.12), matBakelite(), { parent: body });
    mesh(box(3.16, 0.2, 1.56, 0.04), matDarkSteel(), { parent: body, position: [0, 1.2, 0] });
    mesh(box(2.6, 0.3, 0.2, 0.03), matIvory(), { parent: body, position: [0, -1.0, 0.78] });
    this.root.add(bodyOuter);
    this.addPart({
      id: 'housing',
      en: 'Switch Housing',
      ar: 'جسم المفتاح',
      desc: 'الجسم الذي يحتفظ بالكامات وبلوكات النقاط على نفس المحور ويحدد المسافة بينها، ويُركَّب خلف اللوحة.',
      role: 'جسم مكسور يعني فقدان المحاذاة: الكام قد يلامس الرافع في وضع خطأ — وهو أخطر أعطال مفاتيح الاختيار.',
      group: bodyOuter,
      position: [0, 0.1, -1.55],
      explode: { dir: [0, 0, -1], dist: 2.2 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'IEC 60947-3', tone: 'steel' }],
      data: [{ k: 'عدد البلوكات', v: 'حتى 6 بلوكات قابلة للتجميع' }]
    });

    const shaftAnchor = new THREE.Object3D();
    shaftAnchor.position.set(0, 1.3, 0);
    this.part('knob').group.add(shaftAnchor);
    this.anchors = { face: shaftAnchor };
  }

  setPosition(next) {
    this.position = next;
    const detent = DETENTS.find((item) => item.position === next);
    this.angleTarget = detent ? detent.angle : 0;
  }

  animate(dt) {
    this.angle = damp(this.angle, this.angleTarget, 10, dt);
    const rounded = Math.round(this.angle / 0.01) * 0.01;
    this.part('knob').group.rotation.z = -this.angle;
    this.part('shaft').group.rotation.z = -this.angle;
    this.part('cams').group.rotation.z = -this.angle;

    for (const block of this.blocks) {
      const detent = block.detent === null ? 0 : block.detent;
      const active = block.detent === null
        ? 1 - Math.max(camLift(this.angle, DETENTS[0].angle), camLift(this.angle, DETENTS[2].angle))
        : camLift(this.angle, detent);
      block.lift = active;
      const travel = (block.detent === null ? (1 - active) : active) * 0.34;
      block.follower.position.y = 0.72 - travel * 0.4;
      block.follower.rotation.x = travel * 0.5;
      block.bridge.position.y = -0.2 - travel;
      block.bridge.rotation.z = travel * 0.35;
      block.spring.scale.z = 1 - travel * 0.5;
      const closedAmount = block.detent === null ? 1 - travel / 0.34 : travel / 0.34;
      const glow = clamp(closedAmount, 0, 1);
      block.padA.material.emissive.set('#16a34a');
      block.padB.material.emissive.set('#16a34a');
      block.padA.material.emissiveIntensity = glow * 0.55;
      block.padB.material.emissiveIntensity = glow * 0.55;
      block.lamp.material.emissiveIntensity = 0.1 + glow * 3.2;
    }
    this.stage.arcLight.intensity = rounded === 0 ? 0 : 4;
  }

  status() {
    const detent = DETENTS.find((item) => item.position === this.position);
    return { text: `${this.position} · ${detent.label.toUpperCase()}`, tone: this.position === '0' ? 'off' : 'on' };
  }

  readouts() {
    const angleDeg = (this.angle * 57.2958).toFixed(0);
    return [
      { label: 'SHAFT ANGLE', value: `${angleDeg}°` },
      { label: 'BLOCK A (1)', value: this.blocks[0].lift > 0.5 ? 'CLOSED' : 'OPEN', tone: this.blocks[0].lift > 0.5 ? 'live' : 'hot' },
      { label: 'BLOCK B (0)', value: this.blocks[1].lift > 0.5 ? 'CLOSED' : 'OPEN', tone: this.blocks[1].lift > 0.5 ? 'live' : 'hot' },
      { label: 'BLOCK C (2)', value: this.blocks[2].lift > 0.5 ? 'CLOSED' : 'OPEN', tone: this.blocks[2].lift > 0.5 ? 'live' : 'hot' },
      { label: 'CAM LIFT', value: `${(Math.max(...this.blocks.map((b) => b.lift)) * 2.4).toFixed(1)} mm`, bar: Math.max(...this.blocks.map((b) => b.lift)), barTone: 'gap' }
    ];
  }

  states() {
    return [
      { code: 'POSITION', value: this.position, tone: this.position === '0' ? 'is-open' : 'is-closed' },
      { code: 'MODE', value: (DETENTS.find((item) => item.position === this.position) || {}).label.toUpperCase(), tone: this.position === '0' ? 'is-open' : 'is-closed' },
      { code: 'MANUAL', value: this.blocks[0].lift > 0.5 ? 'ON' : 'OFF', tone: this.blocks[0].lift > 0.5 ? 'is-closed' : 'is-open' },
      { code: 'AUTO', value: this.blocks[2].lift > 0.5 ? 'ON' : 'OFF', tone: this.blocks[2].lift > 0.5 ? 'is-closed' : 'is-open' }
    ];
  }

  controls() {
    return [
      {
        kind: 'segment',
        label: 'الوضع',
        options: [
          { value: '1', text: '1 · Manual', tone: 'on' },
          { value: '0', text: '0 · Off' },
          { value: '2', text: '2 · Auto', tone: 'on' }
        ],
        value: () => this.position,
        onChange: (value) => this.setPosition(value)
      }
    ];
  }

  labelSpecs() {
    const specs = [
      { text: '1 Manual', object: this.part('faceplate').group, position: new THREE.Vector3(-1.5, 1.1, 1.1), tone: 'aux' },
      { text: '0 Off', position: new THREE.Vector3(0, 1.62, 1.1), tone: '' },
      { text: '2 Auto', position: new THREE.Vector3(1.5, 1.1, 1.1), tone: 'coil' }
    ];
    for (const block of this.blocks) {
      specs.push({ text: block.code, object: block.part.group, tone: block.tone === 'green' ? 'aux' : 'nc' });
      for (const terminal of block.terminals) {
        specs.push({ text: terminal.code, object: terminal.anchor, tone: block.tone === 'green' ? 'aux' : 'nc' });
      }
      specs.push({ text: 'CAM', object: this.part('cams').group, position: new THREE.Vector3(block.x, 0.9, -0.6), enabledBy: (model) => model.explode > 0.25 });
    }
    return specs;
  }

  describePart(part) {
    if (!part) return [];
    const live = [];
    const block = this.blocks.find((item) => part.id.startsWith(item.id));
    if (block) {
      const closed = block.lift > 0.5;
      live.push({ k: 'الحالة اللحظية', v: closed ? 'CLOSED — الكام يدفع الرافع' : 'OPEN', ltr: true });
      live.push({ k: 'رفع الكام', v: `${(block.lift * 2.4).toFixed(2)} mm`, ltr: true });
      live.push({ k: 'زاوية العمود', v: `${(this.angle * 57.2958).toFixed(0)}° → ${this.position}`, ltr: true });
    }
    if (part.id === 'knob' || part.id === 'shaft' || part.id === 'cams') {
      live.push({ k: 'زاوية العمود', v: `${(this.angle * 57.2958).toFixed(0)}°`, ltr: true });
      live.push({ k: 'الوضع', v: `${this.position} · ${(DETENTS.find((i) => i.position === this.position) || {}).label}` });
    }
    return [...(part.data || []), ...live];
  }
}

function hexCollar(parent, options = {}) {
  const node = mesh(cylinder(0.72, 0.72, 0.3, 6), matBrushedSteel(), { parent, position: options.position });
  node.name = 'collar';
  return node;
}
