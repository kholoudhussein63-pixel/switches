import * as THREE from 'three';
import { HardwareModel, mesh } from '../three/HardwareModel.js';
import { box, cylinder } from '../three/geometries.js';
import {
  matBakelite, matBrass, matBrushedSteel, matChrome, matColor, matDarkSteel,
  matGloss, matIvory, matSilverContact
} from '../three/materials.js';
import { screwTerminal, contactPad, compressionSpring, indicatorLamp, hexNut, washerDisc } from './subassemblies.js';
import { smoothstep, damp, clamp, lerp } from '../core/dom.js';

const FULL_TURN = Math.PI / 2;
const KEY_OUT_TRAVEL = 1.75;

function lockRatio(angle) {
  return smoothstep(Math.abs(angle) / FULL_TURN, 0.42, 0.74);
}

export class KeySwitchModel extends HardwareModel {
  constructor(stage) {
    super(stage);
    this.position = 'OFF';
    this.angle = 0;
    this.angleTarget = 0;
    this.keyOut = false;
    this.slide = 0;
    this.keyRetained = true;
    this.retainedNotice = '';
    this.blocks = [];
    this.pins = [];
    this.build();
  }

  build() {
    const faceOuter = new THREE.Group();
    const face = new THREE.Group();
    faceOuter.add(face);
    mesh(cylinder(1.16, 1.16, 0.16, 40), matDarkSteel(), { parent: face, rotation: [Math.PI / 2, 0, 0] });
    mesh(cylinder(1.28, 1.28, 0.06, 40), matColor('red'), { parent: face, position: [0, 0, -0.1], rotation: [Math.PI / 2, 0, 0] });
    mesh(cylinder(0.72, 0.72, 0.2, 32), matBrushedSteel(), { parent: face, position: [0, 0, 0.06], rotation: [Math.PI / 2, 0, 0] });
    const offMark = mesh(box(0.44, 0.1, 0.04, 0), matIvory(), { parent: face, position: [-0.86, 0.42, 0.1] });
    offMark.name = 'mark-off';
    const onMark = mesh(box(0.1, 0.44, 0.04, 0), matIvory(), { parent: face, position: [-0.42, 0.86, 0.1] });
    onMark.name = 'mark-on';
    mesh(box(0.5, 0.12, 0.05, 0.02), matColor('green'), { parent: face, position: [0.86, -0.42, 0.1], rotation: [0, 0, -0.7] });
    const keyhole = mesh(cylinder(0.3, 0.3, 0.24, 20), matBakelite(), { parent: face, position: [0, 0, 0.12], rotation: [Math.PI / 2, 0, 0] });
    keyhole.name = 'keyhole';
    this.root.add(faceOuter);
    this.addPart({
      id: 'faceplate',
      en: 'Escutcheon Ring',
      ar: 'طوق الواجهة',
      desc: 'طوق معدني عليه علامات OFF و ON وحلقة حمراء تدل على أن هذا المفتاح محكوم بالمفاتيح؛ يغطي ثقب اللوحة Ø22.5 mm ويحدد موضع القراء.',
      role: 'الطوق وحده لا يثبت الأسطوانة: بدون الياقة السداسية الخلفية تدور الأسطوانة داخل الثقب فيفقد المفتاح إحساس اللقمة ويتغير ترقيم الأوضاع.',
      group: faceOuter,
      position: [0, 0.05, 1.24],
      explode: { dir: [0, 0.1, 1], dist: 1.5, stagger: 0.05 },
      ghostable: true,
      accent: '#0284c7',
      tags: [{ text: 'OFF / ON', tone: 'blue' }, { text: 'IP54 front', tone: '' }],
      data: [{ k: 'قطر الثقب', v: 'Ø22.5 mm' }, { k: 'الحلقة', v: 'red security ring' }]
    });

    const collarOuter = new THREE.Group();
    const collar = new THREE.Group();
    collarOuter.add(collar);
    hexNut(collar, { acrossFlat: 1.32, height: 0.3, position: [0, 0, 0.62] });
    washerDisc(collar, { radius: 0.78, thickness: 0.09, position: [0, 0, 0.46] });
    for (let i = 0; i < 5; i += 1) {
      mesh(cylinder(0.58, 0.58, 0.05, 26), matBrushedSteel(), { parent: collar, position: [0, 0, 0.9 + i * 0.07], rotation: [Math.PI / 2, 0, 0] });
    }
    this.root.add(collarOuter);
    this.addPart({
      id: 'collar',
      en: 'Mounting Collar',
      ar: 'ياقة التركيب',
      desc: 'صامولة سداسية وكمامة وياقة مثقّبة تثبيت أسطوانة القفل في لوحة التشغيل وتضبط عمق الواجهة.',
      role: 'شدّ الياقة بأكثر من اللازم يعصر جسم الأسطوانة فيزداد عزم الدوران ويُحسّ أن اللقمة غير واضحة — عطل شائع يبدو وكأنه تآكل في الكامات.',
      group: collarOuter,
      position: [0, 0.05, 1.0],
      explode: { dir: [0.85, 0.1, 1], dist: 2.2, stagger: 0.15 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'M22 × 1', tone: 'steel' }],
      data: [{ k: 'العزم', v: '0.5 N·m' }]
    });

    const barrelOuter = new THREE.Group();
    const barrel = new THREE.Group();
    barrelOuter.add(barrel);
    mesh(cylinder(0.62, 0.62, 2.1, 30), matBrass(), { parent: barrel, name: 'barrel-shell', rotation: [Math.PI / 2, 0, 0] });
    const plug = new THREE.Group();
    plug.name = 'barrel-plug';
    barrel.add(plug);
    mesh(cylinder(0.44, 0.44, 1.95, 24), matChrome(), { parent: plug, rotation: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 3; i += 1) {
      mesh(box(0.14, 0.16, 1.5, 0), matDarkSteel(), { parent: plug, position: [0.36, 0, -0.1 + i * 0.42], rotation: [0, 0, 0.2] });
    }
    mesh(box(0.16, 0.5, 0.9, 0.02), matBrushedSteel(), { parent: plug, name: 'plug-tail', position: [0, 0, -1.35] });
    for (let i = 0; i < 4; i += 1) {
      const pin = new THREE.Group();
      pin.position.set(0, 0, -0.75 + i * 0.42);
      barrel.add(pin);
      const node = mesh(cylinder(0.08, 0.08, 0.42, 12), matSilverContact(), { parent: pin, rotation: [Math.PI / 2, 0, 0] });
      node.name = `pin-${i + 1}`;
      const flag = mesh(box(0.1, 0.1, 0.14, 0), matColor('amber'), { parent: pin, position: [0, 0.16, 0] });
      flag.visible = false;
      this.pins.push({ group: pin, node, stagger: (i % 2 === 0 ? 1 : -1) * (0.1 + i * 0.035) });
    }
    this.root.add(barrelOuter);
    this.plug = plug;
    this.addPart({
      id: 'barrel',
      en: 'Lock Barrel',
      ar: 'أسطوانة القفل',
      desc: 'أسطوانة نحاسية بها سدادات ودبابيس متدرجة: المفتاح الصحيح وحده يرتب الدبابيس على خط القصّ فيسمح للسدادات بالدوران وتحريك عمود الكامات.',
      role: 'أسطوانة متآكلة أو مليئة بالغبار تعطي دورانًا ناعمًا بلا لقمة واضحة، وقد تبقى بين وضعين — أخطر حالات مفاتيح التشغيل لأنها حالة نقاط غير معروفة.',
      group: barrelOuter,
      position: [0, 0.05, 0.2],
      explode: { dir: [0, 1, 0.35], dist: 2.1, stagger: 0.25 },
      accent: '#c9a227',
      tags: [{ text: 'Ø19 mm', tone: 'copper' }, { text: '2 keys', tone: '' }],
      data: [{ k: 'احتمالات المفاتيح', v: 'حتى 10,000' }, { k: 'الدبابيس', v: '4-pin tumbler, brass shell' }]
    });

    const keyOuter = new THREE.Group();
    const keyInner = new THREE.Group();
    keyOuter.add(keyInner);
    const bow = mesh(cylinder(0.52, 0.52, 0.14, 26), matColor('blue'), { parent: keyInner, position: [0, 0, 1.6] });
    bow.name = 'key-bow';
    bow.rotation.x = Math.PI / 2;
    mesh(cylinder(0.2, 0.2, 0.2, 16), matBrushedSteel(), { parent: keyInner, position: [0, 0.3, 1.6], rotation: [Math.PI / 2, 0, 0] });
    const neck = mesh(box(0.24, 0.28, 0.45, 0.04), matBrushedSteel(), { parent: keyInner, position: [0, 0, 1.28] });
    neck.name = 'key-neck';
    const blade = mesh(box(0.5, 0.13, 1.5, 0.01), matChrome(), { parent: keyInner, position: [0, 0, 0.34] });
    blade.name = 'key-blade';
    for (let i = 0; i < 3; i += 1) {
      const bit = mesh(box(0.16, 0.1, 0.16, 0), matGloss('ink'), { parent: keyInner, position: [0.24, 0, 0.55 - i * 0.42] });
      bit.name = `bitting-${i + 1}`;
    }
    this.root.add(keyOuter);
    this.keyInner = keyInner;
    this.addPart({
      id: 'key',
      en: 'Key (Bow + Blade)',
      ar: 'المفتاح (المقبض والنصل)',
      desc: 'نصل محفور بمدرّجات ارتفاعها محدد يرفع كل دبوس بارتفاع صحيح؛ عند اصطفاف الدبابيس على خط القصّ يدور المقبض وينقل الحركة إلى الأسطوانة.',
      role: 'المفتاح العام (master/key-alike) يلغي فكرة صلاحية التشغيل تمامًا: سجّل رمز كل مفتاح واستبدل الأسطوانة عند شكوى من سهولة الفتح.',
      group: keyOuter,
      position: [0, 0.05, 1.55],
      explode: { dir: [0, 0.2, 1], dist: 3.4, stagger: 0 },
      accent: '#0284c7',
      tags: [{ text: '90° turn', tone: 'blue' }, { text: 'key-out @ 0', tone: '' }],
      data: [{ k: 'المادة', v: 'nickel-plated brass blade' }]
    });

    const camOuter = new THREE.Group();
    const camGroup = new THREE.Group();
    camOuter.add(camGroup);
    for (let i = 0; i < 2; i += 1) {
      const disc = new THREE.Group();
      disc.position.z = -0.35 - i * 0.62;
      camGroup.add(disc);
      const lobe = mesh(cylinder(0.46, 0.46, 0.11, 26), matChrome(), { parent: disc, rotation: [Math.PI / 2, 0, 0] });
      lobe.scale.set(1, 1, 1.75);
      lobe.position.y = 0.18;
      mesh(box(0.09, 0.86, 0.12, 0.02), matBrushedSteel(), { parent: disc, position: [0, 0.28, 0], rotation: [0, 0, i === 0 ? 0 : Math.PI] });
      mesh(cylinder(0.17, 0.17, 0.2, 14), matDarkSteel(), { parent: disc, rotation: [Math.PI / 2, 0, 0] });
    }
    this.root.add(camOuter);
    this.camGroup = camGroup;
    this.addPart({
      id: 'cams',
      en: 'Cam Discs',
      ar: 'كامات التشغيل',
      desc: 'قرصان على ذيل الأسطوانة: كل كامة تدفع رافع بلوك نقاط بزاوية 90°، واحدة تُغلق 11-14 والأخرى تُفتح 21-22 في نفس اللحظة.',
      role: 'زاوية الكام هي التي تصنع break-before-make: لو تلامس البلوكان قبل اكتمال الدوران لتغذّى ملفان معًا في لحظة واحدة.',
      group: camOuter,
      position: [0, 0.05, -0.75],
      explode: { dir: [0, 0.55, -1], dist: 1.7, stagger: 0.4 },
      accent: '#d97706',
      tags: [{ text: '2 cams', tone: 'copper' }],
      data: [{ k: 'زاوية الكام', v: '90° لكل وضع' }]
    });

    const blockSpecs = [
      { id: 'blockNO', x: -0.72, code: '11 — 14', ar: 'بلوك NO (11-14)', tone: 'green', closedAtOn: true,
        desc: 'بلوك نقاط مفتوح في OFF ويُنطبق عند ON: يمرر الأمر إلى ملف الكونتاكتور أو دائرة الإذن.' },
      { id: 'blockNC', x: 0.72, code: '21 — 22', ar: 'بلوك NC (21-22)', tone: 'red', closedAtOn: false,
        desc: 'بلوك نقاط مغلق في وضع OFF وينفتح عند ON: يُستخدم كحلقة ترابط تمنع الوضع الآخر أثناء التصريح.' }
    ];

    for (const spec of blockSpecs) {
      const blockOuter = new THREE.Group();
      const block = new THREE.Group();
      blockOuter.add(block);
      mesh(box(0.82, 1.3, 0.95, 0.05), matIvory(), { parent: block });
      const follower = new THREE.Group();
      follower.position.set(0, 0.62, 0.52);
      block.add(follower);
      mesh(cylinder(0.17, 0.17, 0.14, 14), matChrome(), { parent: follower, rotation: [0, 0, Math.PI / 2] });
      mesh(box(0.14, 0.82, 0.12, 0.02), matBrushedSteel(), { parent: follower, position: [0, -0.38, -0.08] });
      const bridge = mesh(box(0.15, 0.66, 0.1, 0.02), matSilverContact(), { parent: block, position: [0, -0.18, -0.08] });
      bridge.name = `${spec.id}-bridge`;
      const padA = contactPad(block, { width: 0.4, depth: 0.36, thickness: 0.11, position: [-0.27, -0.5, -0.08] });
      const padB = contactPad(block, { width: 0.4, depth: 0.36, thickness: 0.11, position: [0.27, -0.5, -0.08] });
      const spring = compressionSpring(block, { radius: 0.12, height: 0.4, turns: 5, wire: 0.04, position: [0, 0.3, 0.16] });
      const lamp = indicatorLamp(block, { radius: 0.14, position: [0, -0.74, 0.26], color: spec.closedAtOn ? '#16a34a' : '#dc2626' });
      this.root.add(blockOuter);

      const terminals = [];
      for (let i = 0; i < 2; i += 1) {
        const terminalGroup = new THREE.Group();
        screwTerminal(terminalGroup, { width: 0.32, height: 0.44, depth: 0.48 });
        blockOuter.add(terminalGroup);
        const code = spec.code.split(' — ')[i];
        const terminalPart = this.addPart({
          id: `${spec.id}-t${i + 1}`,
          en: `Terminal ${code}`,
          ar: `طرف ${code}`,
          desc: `طرف ${code} داخل ${spec.ar} — ${i === 0 ? 'المشترك الذي يأتي من سلسلة التحكم' : 'الخرج الذي يذهب إلى الملف أو إلى البلوك التالي'}.`,
          role: 'ترقيم 11-14 و 21-22 هو المرجع الوحيد الصحيح عند قراءة المخطط: لا تتعامل مع الألوان وحدها.',
          group: terminalGroup,
          position: [(i - 0.5) * 0.56, -0.9, -0.48],
          explode: { dir: [(i - 0.5) * 0.7, -1, -0.35], dist: 1.3, stagger: 0.6 },
          accent: '#d97706',
          tags: [{ text: code, tone: spec.closedAtOn ? 'green' : 'red' }],
          data: [{ k: 'العزم', v: '0.4 N·m' }, { k: 'الأقصى', v: '2.5 mm²' }]
        });
        const anchor = new THREE.Object3D();
        anchor.name = `anchor-${spec.id}-t${i + 1}`;
        anchor.position.set(0, 0.34, 0);
        terminalPart.group.add(anchor);
        terminals.push({ code, anchor });
      }

      const part = this.addPart({
        id: spec.id,
        en: `Contact Block ${spec.code}`,
        ar: spec.ar,
        desc: spec.desc,
        role: 'نقاط الفضة-نيكل تحتمل ملايين العمليات، لكن أقواس دوائر التحكم تبني طبقة أكسيد على سطحها: نظّفها أو استبدل البلوك إذا ارتفع هبوط الجهد المقاس على النقاط المغلقة.',
        group: blockOuter,
        position: [spec.x, 0.05, -1.35],
        explode: { dir: [spec.x * 0.7, -0.35, -1], dist: 1.9, stagger: 0.5 },
        ghostable: true,
        accent: spec.closedAtOn ? '#16a34a' : '#dc2626',
        tags: [{ text: spec.code, tone: spec.closedAtOn ? 'green' : 'red' }, { text: 'snap-action', tone: '' }],
        data: [
          { k: 'ترقيم الأطراف', v: spec.code },
          { k: 'التيار الحراري', v: '10 A / 250 V AC' },
          { k: 'التصنيف', v: 'AC-15 / DC-13' }
        ]
      });
      this.blocks.push({ ...spec, part, follower, bridge, padA, padB, spring: spring.group, lamp, terminals, closed: 0 });
    }

    const bodyOuter = new THREE.Group();
    const body = new THREE.Group();
    bodyOuter.add(body);
    mesh(box(2.5, 1.9, 1.4, 0.12), matBakelite(), { parent: body });
    mesh(box(2.56, 0.18, 1.46, 0.04), matDarkSteel(), { parent: body, position: [0, 0.9, 0] });
    mesh(box(2.0, 0.26, 0.16, 0.03), matIvory(), { parent: body, position: [0, -0.72, 0.72] });
    this.root.add(bodyOuter);
    this.addPart({
      id: 'housing',
      en: 'Switch Body',
      ar: 'جسم المفتاح',
      desc: 'جسم باكييت يحمل الأسطوانة والكامات وبلوكات النقاط على نفس المحور، ويُغلف خلف اللوحة ضد الغبار والالتماس العرضي.',
      role: 'الجسم هو ضابط المسافة بين الرافع والنقاط: أي كسر فيه يعني نقاطًا نصف مطابقة أو تباعد زائد يفصل الدائرة أثناء التشغيل.',
      group: bodyOuter,
      position: [0, 0.05, -2.35],
      explode: { dir: [0, 0, -1], dist: 2.4, stagger: 0.65 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'IEC 60947-3', tone: 'steel' }],
      data: [{ k: 'عدد البلوكات', v: 'حتى 6 بلوكات جانبية' }]
    });
  }

  setPosition(next) {
    if (!this.inserted()) {
      this.retainedNotice = 'KEY OUT — لا يمكن إدارة المفتاح وهو مسحوب';
      return;
    }
    this.position = next;
    this.angleTarget = next === 'ON' ? -FULL_TURN : 0;
    this.retainedNotice = '';
  }

  setKeyOut(out) {
    if (out && this.position === 'ON' && this.keyRetained) {
      this.retainedNotice = 'RETAINED — المفتاح محبوس في وضع ON';
      return;
    }
    this.keyOut = Boolean(out);
    if (this.keyOut) {
      this.position = 'OFF';
      this.angleTarget = 0;
    }
    this.retainedNotice = '';
  }

  setRetained(on) {
    this.keyRetained = Boolean(on);
    if (!this.keyRetained && this.keyOut) this.retainedNotice = '';
  }

  inserted() {
    return this.slide > 0.5;
  }

  animate(dt) {
    this.angle = damp(this.angle, this.angleTarget, 9, dt);
    this.slide = damp(this.slide, this.keyOut ? 0 : 1, 6.5, dt);
    const travel = lockRatio(this.angle);

    this.keyInner.rotation.z = this.angle;
    this.keyInner.position.z = (1 - this.slide) * KEY_OUT_TRAVEL;
    this.plug.rotation.z = this.angle;
    this.camGroup.rotation.z = this.angle;
    for (const pin of this.pins) {
      pin.group.position.y = lerp(pin.stagger, 0, this.slide);
    }

    for (const block of this.blocks) {
      const closed = block.closedAtOn ? travel : 1 - travel;
      block.closed = closed;
      const press = closed * 0.3;
      block.follower.position.y = 0.62 - press * 0.55;
      block.follower.rotation.x = press * 0.62;
      block.bridge.position.y = -0.18 - press;
      block.bridge.rotation.z = press * 0.4;
      block.spring.scale.z = 1 - press * 0.55;
      const glow = clamp(closed, 0, 1);
      block.padA.material.emissive.set(block.closedAtOn ? '#16a34a' : '#dc2626');
      block.padB.material.emissive.set(block.closedAtOn ? '#16a34a' : '#dc2626');
      block.padA.material.emissiveIntensity = glow * 0.5;
      block.padB.material.emissiveIntensity = glow * 0.5;
      block.lamp.material.emissiveIntensity = 0.08 + glow * 3.1;
    }

    const switching = Math.sin(Math.PI * travel) * (Math.abs(this.angle - this.angleTarget) > 0.02 ? 1 : 0);
    this.stage.arcLight.intensity = switching * 7;
    this.stage.arcLight.position.set(0, -0.4, -1.3);
  }

  status() {
    if (this.keyOut && this.slide < 0.4) return { text: 'KEY OUT · ISOLATED', tone: 'off' };
    if (this.position === 'ON') return { text: 'ON · 11-14 CLOSED', tone: 'on' };
    return { text: 'OFF · 21-22 CLOSED', tone: 'open' };
  }

  readouts() {
    const travel = lockRatio(this.angle);
    return [
      { label: 'KEY ANGLE', value: `${(Math.abs(this.angle) * 57.2958).toFixed(0)}°` },
      { label: 'NO 11 — 14', value: this.blocks[0].closed > 0.5 ? 'CLOSED' : 'OPEN', tone: this.blocks[0].closed > 0.5 ? 'live' : 'hot' },
      { label: 'NC 21 — 22', value: this.blocks[1].closed > 0.5 ? 'CLOSED' : 'OPEN', tone: this.blocks[1].closed > 0.5 ? 'live' : 'hot' },
      { label: 'KEY STATE', value: this.keyState() },
      { label: 'CAM LIFT', value: `${(travel * 2.2).toFixed(2)} mm`, bar: travel, barTone: 'gap' }
    ];
  }

  keyState() {
    if (this.slide < 0.4) return 'WITHDRAWN';
    if (this.position === 'ON' && this.keyRetained) return 'RETAINED';
    return 'REMOVABLE AT 0';
  }

  states() {
    const no = this.blocks[0].closed > 0.5;
    const nc = this.blocks[1].closed > 0.5;
    return [
      { code: 'POSITION', value: this.position, tone: this.position === 'ON' ? 'is-closed' : 'is-open' },
      { code: '11 — 14', value: no ? 'CLOSED' : 'OPEN', tone: no ? 'is-closed' : 'is-open' },
      { code: '21 — 22', value: nc ? 'CLOSED' : 'OPEN', tone: nc ? 'is-closed' : 'is-open' },
      { code: 'KEY', value: this.keyState(), tone: this.slide < 0.4 ? 'is-open' : 'is-closed' }
    ];
  }

  controls() {
    return [
      {
        kind: 'segment',
        label: 'الحالة',
        options: [
          { value: 'OFF', text: 'OFF · 0' },
          { value: 'ON', text: 'ON', tone: 'on' }
        ],
        value: () => this.position,
        onChange: (value) => this.setPosition(value)
      },
      {
        kind: 'toggle',
        label: 'المفتاح',
        text: 'سحب المفتاح (Key out)',
        textOn: 'المفتاح مسحوب (Withdrawn)',
        value: () => this.keyOut,
        onChange: (on) => this.setKeyOut(on)
      },
      {
        kind: 'momentary',
        label: 'تجربة',
        text: 'Override ON (رجوع زنبركي)',
        onPress: () => {
          if (this.inserted()) {
            this.position = 'ON';
            this.angleTarget = -FULL_TURN;
          }
        },
        onRelease: () => {
          this.position = 'OFF';
          this.angleTarget = 0;
        }
      },
      {
        kind: 'checkbox',
        text: 'المفتاح محبوس في ON (key-retained)',
        value: () => this.keyRetained,
        onChange: (on) => this.setRetained(on)
      }
    ];
  }

  labelSpecs() {
    const specs = [
      { text: 'OFF 0', object: 'mark-off', tone: 'off' },
      { text: 'ON', object: 'mark-on', tone: 'aux' },
      { text: 'LOCK BARREL', object: 'barrel-shell', tone: 'coil', requiredExplode: 0.35 },
      { text: 'KEY BLADE', object: 'key-blade', tone: '', requiredExplode: 0.35 },
      { text: 'CAM', object: this.camGroup, tone: 'power', requiredExplode: 0.3 }
    ];
    for (const block of this.blocks) {
      specs.push({ text: block.code, object: block.part.group, tone: block.closedAtOn ? 'aux' : 'nc' });
      for (const terminal of block.terminals) {
        specs.push({ text: terminal.code, object: terminal.anchor, tone: block.closedAtOn ? 'aux' : 'nc' });
      }
    }
    return specs;
  }

  describePart(part) {
    if (!part) return [];
    const live = [];
    const block = this.blocks.find((item) => part.id.startsWith(item.id));
    if (block) {
      live.push({ k: 'الحالة اللحظية', v: block.closed > 0.5 ? 'CLOSED' : 'OPEN', ltr: true });
      live.push({ k: 'استمرار 11-14', v: this.blocks[0].closed > 0.5 ? 'CONTINUITY' : 'OPEN LOOP', ltr: true });
      live.push({ k: 'زاوية المفتاح', v: `${(Math.abs(this.angle) * 57.2958).toFixed(0)}° → ${this.position}`, ltr: true });
    }
    if (['key', 'barrel', 'cams', 'collar', 'faceplate'].includes(part.id)) {
      live.push({ k: 'زاوية المفتاح', v: `${(Math.abs(this.angle) * 57.2958).toFixed(0)}°`, ltr: true });
      live.push({ k: 'حالة المفتاح', v: this.keyState(), ltr: true });
      if (part.id === 'key') {
        live.push({ k: 'يمكن سحبه الآن', v: this.position === 'OFF' ? 'YES — عند 0 فقط' : 'NO — RETAINED' });
      }
      if (part.id === 'barrel') {
        live.push({ k: 'الدبابيس على خط القصّ', v: this.slide > 0.5 ? 'ALIGNED (مفتاح مُدخَل)' : 'NOT ALIGNED', ltr: true });
      }
    }
    if (this.retainedNotice) live.push({ k: 'ملاحظة', v: this.retainedNotice });
    return [...(part.data || []), ...live];
  }
}
