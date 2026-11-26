import * as THREE from 'three';
import { HardwareModel, mesh } from '../three/HardwareModel.js';
import { box, cylinder, plateStack, eCoreGeometry, curvePath } from '../three/geometries.js';
import {
  matBakelite, matBrushedSteel, matChrome, matColor, matCopper, matCopperWire,
  matDarkSteel, matGlass, matIvory, matIronLaminate
} from '../three/materials.js';
import { CurrentFlow, ArcFlash } from '../three/CurrentFlow.js';
import { screwTerminal, coilWinding, compressionSpring, contactPad, indicatorLamp, busBar } from './subassemblies.js';
import { clamp, damp, lerp } from '../core/dom.js';

const POLE_X = [-0.62, 0, 0.62];
const LINE = ['L1', 'L2', 'L3'];
const LOAD = ['T1', 'T2', 'T3'];

const GAP_TRAVEL = 0.28;
const ARMATURE_CLOSED_Y = -0.7;
const BRIDGE_CLOSED_Y = 0.55;
const FIXED_PAD_Y = 0.3;
const ARC_Y = 0.36;
const MECH_Z = 0.05;
const REAR_Z = -0.16;
const RISER_Z = 0.22;

const AIR_GAP_MM = 1.3;
const CONTACT_GAP_MM = 4.2;
const INRUSH_VA = 65;
const HOLD_VA = 8;
const RATED_A = 9;
const CORE_RELUCTANCE = 0.16;
const FLUX_UP = 120;
const FLUX_DOWN = 80;
const CHATTER_FLOOR = 0.35;
const UNDERTIME = 0.09;
const PULL_IN = 0.84;
const DROP_OUT = 0.3;
const CONTACT_RESISTANCE_MOHM = 0.4;

function paint(node, material) {
  node.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  return node;
}

function fluxMaterial() {
  const material = matIronLaminate();
  material.emissive = new THREE.Color('#38bdf8');
  material.emissiveIntensity = 0;
  material.userData.glow = true;
  return material;
}

function liveCopper() {
  return markGlow(matCopperWire());
}

function markGlow(material) {
  material.emissive = new THREE.Color('#f59e0b');
  material.emissiveIntensity = 0;
  material.userData.glow = true;
  return material;
}

function panelMaterial() {
  const material = matColor('slate');
  material.roughness = 0.52;
  material.metalness = 0.18;
  return material;
}

export class ContactorModel extends HardwareModel {
  constructor(stage, options = {}) {
    super(stage, options);
    this.mode = options.mode === 'external' ? 'external' : 'internal';
    this.energized = false;
    this.voltage = 100;
    this.loadFactor = 72;
    this.loadOn = true;
    this.focus = 'all';
    this.current = 0;
    this.flux = 0;
    this.gap = 1;
    this.travel = 0;
    this.pulled = false;
    this.chatter = 0;
    this.loadCurrent = 0;
    this.motorSpeed = 0;
    this.motorAngle = 0;
    this.pickupMs = 0;
    this.releaseMs = 0;
    this.timing = null;
    this.mainClosed = false;
    this.noClosed = false;
    this.ncClosed = true;
    this.wasMainClosed = false;
    this.poleFlows = [];
    this.poleArcs = [];
    this.auxFlows = [];
    this.flowSignature = '';
    this.build();
    this.buildWiring();
  }

  build() {
    this.buildBase();
    this.buildMagnet();
    this.buildContactStack();
    this.buildAuxBlocks();
    this.buildTerminals();
    this.buildMotor();
    if (this.mode === 'external') this.buildEnclosure();
    else this.buildShroud();
  }

  buildBase() {
    const outer = new THREE.Group();
    const body = new THREE.Group();
    outer.add(body);
    mesh(box(3.1, 0.3, 1.6, 0.08), matBakelite(), { parent: body, name: 'base-plate' });
    for (const x of [-1.32, 1.32]) {
      mesh(box(0.44, 0.42, 1.5, 0.05), matDarkSteel(), { parent: body, position: [x, -0.06, 0] });
      mesh(cylinder(0.13, 0.13, 0.5, 14), matChrome(), { parent: body, position: [x, 0.05, 0.6], rotation: [Math.PI / 2, 0, 0] });
    }
    mesh(box(2.6, 0.12, 0.16, 0.02), matBrushedSteel(), { parent: body, position: [0, -0.06, -0.74] });
    mesh(box(2.1, 0.22, 0.12, 0.02), matIvory(), { parent: body, position: [0, -0.02, 0.8] });
    this.addPart({
      id: 'base',
      en: 'Base Frame + DIN Clip',
      ar: 'القاعدة والتثبيت على قضيب DIN',
      desc: 'قاعدة بلاستيكية تحمل القلب الثابت والملف وتثبّت الكونتاكتور على قضيب DIN 35 mm، ومنها تخرج أطراف القدرة السفلية.',
      role: 'علامات الاتجاه على القاعدة (L للأعلى و T للأسفل) هي ما يمنع توصيل القدرة عكس المسار؛ التركيب المقلوب يضع مطفئ الشرارة في غير موضعه.',
      group: outer,
      position: [0, -1.62, 0],
      explode: { dir: [0, -1, 0], dist: 1.7, stagger: 0.6 },
      accent: '#334155',
      tags: [{ text: 'DIN 35 mm', tone: 'steel' }, { text: 'IEC 60947-4-1', tone: '' }],
      data: [{ k: 'التركيب', v: 'TS35/7.5 أو TS35/15' }, { k: 'درجة الحماية', v: 'IP20 على القاعدة' }]
    });
  }

  buildMagnet() {
    const coreOuter = new THREE.Group();
    const core = new THREE.Group();
    coreOuter.add(core);
    this.coreMaterial = fluxMaterial();
    const eCore = eCoreGeometry({ width: 1.34, height: 0.94, depth: 0.62, legRatio: 0.3 });
    eCore.position.y = 0.06;
    paint(eCore, this.coreMaterial);
    core.add(eCore);
    mesh(box(1.42, 0.1, 0.68, 0.02), matDarkSteel(), { parent: core, position: [0, -0.42, 0] });
    this.addPart({
      id: 'core-fixed',
      en: 'Fixed Laminated Core (E)',
      ar: 'القلب الثابت المكدّس',
      desc: 'قلب على شكل E من رقائق فولاذ سيليكوني معزولة: يجمع التدفق القادم من الملف ويوجهه عبر فجوة الهواء إلى القلب المتحرك.',
      role: 'التكدّس يقلل التيارات الدوامية التي تسخّن القلب وتسبب أزيزًا. وجه القلب المتسخ أو المطلي يمنع الإغلاق الكامل فيبقى القلب المتحرك يهتز.',
      group: coreOuter,
      position: [0, -1.12, REAR_Z],
      explode: { dir: [-0.25, -0.45, -1], dist: 1.55, stagger: 0.5 },
      accent: '#475569',
      tags: [{ text: 'E-core Si-Fe', tone: 'steel' }],
      data: [{ k: 'سماكة الرقائق', v: '0.35 – 0.5 mm' }, { k: 'المسار المغناطيسي', v: 'E-I مع فجوة هوائية' }]
    });

    const ringOuter = new THREE.Group();
    const rings = new THREE.Group();
    ringOuter.add(rings);
    this.ringMaterials = [];
    for (const x of [-0.45, 0, 0.45]) {
      const material = matCopper();
      material.userData.glow = true;
      material.emissive = new THREE.Color('#fbbf24');
      material.emissiveIntensity = 0.1;
      mesh(new THREE.TorusGeometry(0.19, 0.032, 8, 26), material, {
        parent: rings,
        position: [x, 0.36, 0],
        rotation: [Math.PI / 2, 0, 0],
        name: 'shading-ring'
      });
      this.ringMaterials.push(material);
    }
    this.addPart({
      id: 'shading-ring',
      en: 'Shading / Splitting Ring',
      ar: 'حلقة الإطفاء المغناطيسية',
      desc: 'حلقات نحاسية قصيرة على أوجه القلب تُنشئ تدفقًا في غير طور التدفق الرئيسي، فلا يصل المحصّل المغناطيسي إلى الصفر عند مرور جهد الـAC باللحظة الصفرية.',
      role: 'حلقة مفصولة أو مكسورة تعطي أزيزًا عاليًا واهتزازًا للقلب المتحرك رغم جهد سليم — علامة تشخيص تُسمع قبل أن تُقاس.',
      group: ringOuter,
      position: [0, -1.12, REAR_Z],
      explode: { dir: [0, 0.55, -0.8], dist: 1.35, stagger: 0.32 },
      accent: '#d97706',
      tags: [{ text: 'Cu shorted turn', tone: 'copper' }],
      data: [{ k: 'الوظيفة', v: 'إبقاء التدفق حاضر عند عبور الصفر' }, { k: 'الأثر', v: 'يزيل الأزيز ويثبّت القلب' }]
    });

    const coilOuter = new THREE.Group();
    const coil = new THREE.Group();
    coilOuter.add(coil);
    mesh(cylinder(0.72, 0.72, 0.74, 30), matIvory(), { parent: coil, name: 'bobbin' });
    mesh(box(1.54, 0.8, 0.06, 0.02), matIvory(), { parent: coil, position: [0, 0, 0.38] });
    mesh(box(1.54, 0.8, 0.06, 0.02), matIvory(), { parent: coil, position: [0, 0, -0.38] });
    const winding = coilWinding(coil, { radius: 0.8, height: 0.62, turns: 12, wire: 0.12 });
    winding.name = 'coil-winding';
    this.coilMaterial = winding.material;
    this.coilMaterial.emissiveIntensity = 0;
    for (const side of [-1, 1]) {
      mesh(box(0.09, 0.5, 0.1, 0.01), liveCopper(), { parent: coil, position: [side * 0.82, -0.24, 0.2] });
    }
    this.addPart({
      id: 'coil',
      en: 'Magnet Coil (A1–A2)',
      ar: 'ملف المغنطة',
      desc: 'ملف نحاسي على بوبين حول القلب: عند تغذية A1-A2 تنشأ قوة دافعة مغناطيسية MMF = N·I تدفع التدفق عبر الفجوة الهوائية. تيار الإقلاع نحو 65 VA والذيار المستمر نحو 8 VA.',
      role: 'جهد أقل من 85% من المقنن يمنع اكتمال الجذب فتبقى النقاط في اهتزاز وقوس جزئي يحرق النقاط. حرارة الملف الزائدة تقصّر عمر العزل (Class F = 155 °C).',
      group: coilOuter,
      position: [0, -1.06, REAR_Z],
      explode: { dir: [-1, -0.15, 0.15], dist: 2.05, stagger: 0.42 },
      accent: '#d97706',
      tags: [{ text: 'A1 / A2', tone: 'coil' }, { text: '230 V AC', tone: '' }],
      data: [{ k: 'Pickup / holding', v: '65 VA / 8 VA' }, { k: 'العزل', v: 'Class F 155 °C' }]
    });

    const armatureOuter = new THREE.Group();
    const armature = new THREE.Group();
    armatureOuter.add(armature);
    this.armatureInner = armature;
    this.armatureMaterial = fluxMaterial();
    mesh(box(1.36, 0.17, 0.62, 0.02), this.armatureMaterial, { parent: armature, name: 'armature-bar' });
    mesh(box(1.5, 0.07, 0.54, 0.01), matBrushedSteel(), { parent: armature, position: [0, 0.11, 0] });
    for (const x of [-0.6, 0.6]) {
      mesh(box(0.16, 0.44, 0.5, 0.02), matBrushedSteel(), { parent: armature, position: [x, 0.26, 0] });
    }
    this.addPart({
      id: 'armature',
      en: 'Moving Core (Armature)',
      ar: 'القلب المتحرك',
      desc: 'لوح فولاذي مكدّس على دليلين بلاستيكيين: ينخفض نحو القلب الثابت عند الجذب، وهذه الحركة هي مصدر كل الإشارات الميكانيكية في الكونتاكتور.',
      role: 'القوة تتناسب مع (N·I)² وتقيل عكسيًا مع مربع الفجوة: كلما قصُرت الفجوة تضاعفت القوة، لذلك يكفي جزء من المليمتر ليكتمل الجذب. الصدأ أو الطلاء على الوجه يترك فجوة فعالية أكبر ويُضعف الجذب.',
      group: armatureOuter,
      position: [0, ARMATURE_CLOSED_Y, REAR_Z],
      explode: { dir: [0, 0.5, 1], dist: 1.9, stagger: 0.18 },
      accent: '#64748b',
      tags: [{ text: 'stroke ≈ 1.3 mm', tone: 'steel' }],
      data: [{ k: 'زمن الجذب', v: '15 – 30 ms' }, { k: 'الدليل', v: 'دليلا بلاستيك يمنع الاحتكاك' }]
    });

    const springOuter = new THREE.Group();
    const springs = new THREE.Group();
    springOuter.add(springs);
    this.springNodes = [];
    for (const x of [-1.02, 1.02]) {
      const built = compressionSpring(springs, { radius: 0.13, height: 0.98, turns: 9, wire: 0.05, position: [x, 0, 0] });
      mesh(cylinder(0.17, 0.17, 0.06, 14), matBrushedSteel(), { parent: built.group, position: [0, 0.49, 0] });
      this.springNodes.push(built.group);
    }
    this.addPart({
      id: 'return-spring',
      en: 'Return Spring',
      ar: 'الزنبرك المرجعي',
      desc: 'زنبركان ضاغطان تحت القلب المتحرك: يدفعانه إلى الأعلى (فتح مؤكد) عندما يتلاشى التدفق، ويخزّنان الطاقة اللازمة لقطع سريع للنقاط.',
      role: 'زنبرك ضعيف أو مكسور يعني فصلًا بطيئًا وقوسًا طويلًا على النقاط، وهو أشهر سبب لوحام النقاط بعد فصل حِمل حِثّي. لا يُعوَّض الزنبرك بربط سلك أو شدّ يدوي.',
      group: springOuter,
      position: [0, -1.15, RISER_Z + 0.16],
      explode: { dir: [0, -0.5, 1], dist: 1.55, stagger: 0.28 },
      accent: '#94a3b8',
      tags: [{ text: 'snap return', tone: 'steel' }],
      data: [{ k: 'زمن الارتداد', v: '5 – 20 ms' }, { k: 'الوظيفة', v: 'فتح مؤكد + ضغط تلامس' }]
    });

    const linkOuter = new THREE.Group();
    const link = new THREE.Group();
    linkOuter.add(link);
    this.linkInner = link;
    mesh(box(0.22, 1.5, 0.34, 0.04), matIvory(), { parent: link, position: [0, 0.78, 0], name: 'push-rod' });
    mesh(box(0.36, 0.1, 0.42, 0.02), matDarkSteel(), { parent: link, position: [0, 1.44, 0] });
    mesh(box(0.5, 0.1, 0.3, 0.02), matBrushedSteel(), { parent: link, position: [-0.9, 1.3, 0.06] });
    this.addPart({
      id: 'linkage',
      en: 'Insulated Push-Rod',
      ar: 'ساق الدفع المعزولة',
      desc: 'ساق عازل يربط القلب المتحرك بجسر النقاط المتحركة وبساق بلوك المساعدة، فينقل الحركة مع عزل كهربائي تام بين دائرة القدرة ودائرة التحكم.',
      role: 'الشقّ أو التآكل في الساق العازل قد يوصل جهد القدرة إلى سلسلة التحكم — خطر صدمة كهربائية وليس مجرد عطل وظيفي.',
      group: linkOuter,
      position: [0, ARMATURE_CLOSED_Y - 0.06, REAR_Z],
      explode: { dir: [0.3, 0.8, 0.55], dist: 2.15, stagger: 0.24 },
      accent: '#e2e8f0',
      tags: [{ text: 'isolates control', tone: '' }],
      data: [{ k: 'المادة', v: 'نايلون PA مقاوم للتتبع السطحي' }]
    });
  }

  buildContactStack() {
    const bridgeOuter = new THREE.Group();
    const bridge = new THREE.Group();
    bridgeOuter.add(bridge);
    this.bridgeInner = bridge;
    mesh(box(1.9, 0.15, 0.44, 0.03), matBrushedSteel(), { parent: bridge, name: 'contact-bridge' });
    this.movingPads = [];
    for (let i = 0; i < 3; i += 1) {
      const pad = contactPad(bridge, { width: 0.34, depth: 0.3, thickness: 0.1, position: [POLE_X[i], -0.15, 0] });
      pad.name = `moving-pad-${LINE[i]}`;
      this.movingPads.push(pad);
    }
    this.addPart({
      id: 'bridge',
      en: 'Moving Contact Bridge',
      ar: 'جسر النقاط المتحركة',
      desc: 'قضيب ناقل يحمله ساق الدفع، وتحته ثلاث نقاط متحركة من سبيكة فضة-نيكل: ينخفض فينطبق على النقاط الثابتة في الأعمدة الثلاثة.',
      role: 'الأقطاب لا تنطبق في نفس اللحظة تمامًا: الأوسط يسبق طرفيه بجزء من المليمتر، لذلك يُقاس التباعد لكل عمود على حدة عند الصيانة.',
      group: bridgeOuter,
      position: [0, BRIDGE_CLOSED_Y, MECH_Z],
      explode: { dir: [0, 1, 0.35], dist: 2.25, stagger: 0.08 },
      accent: '#0284c7',
      tags: [{ text: '3-pole', tone: 'blue' }, { text: 'AgNi tips', tone: 'green' }],
      data: [{ k: 'ضغط التلامس', v: 'يزداد مع تجاوز الإغلاق (overtravel)' }, { k: 'مقاومة التلامس', v: 'أقل من 0.5 mΩ نموذجيًا' }]
    });

    const fixedOuter = new THREE.Group();
    const fixed = new THREE.Group();
    fixedOuter.add(fixed);
    this.fixedPads = [];
    for (let i = 0; i < 3; i += 1) {
      const pad = contactPad(fixed, { width: 0.34, depth: 0.3, thickness: 0.11, position: [POLE_X[i], 0, 0] });
      pad.name = `fixed-pad-${LOAD[i]}`;
      this.fixedPads.push(pad);
      mesh(box(0.42, 0.12, 0.42, 0.03), matBakelite(), { parent: fixed, position: [POLE_X[i], -0.14, 0] });
      mesh(box(0.2, 0.34, 0.2, 0.02), matCopper(), { parent: fixed, position: [POLE_X[i], -0.34, 0] });
    }
    mesh(box(2.1, 0.12, 0.5, 0.03), matDarkSteel(), { parent: fixed, position: [0, -0.62, 0] });
    this.addPart({
      id: 'main-contacts',
      en: 'Fixed Power Contacts',
      ar: 'نقاط القدرة الثابتة',
      desc: 'ثلاث نقاط ثابتة محمولة على حامل عازل يسندها زنبرك ضغط صغير، فيضمن تلامسًا كافيًا حتى مع تآكل سطح النقطة.',
      role: 'هبوط الجهد المقاس على النقاط المغلقة هو الحكم: قِسه بأوهم-متر. أي ارتفاع من بضع مئات µΩ إلى أرقام أعلى يشير إلى نقاط متآكلة أو ملحومة جزئيًا.',
      group: fixedOuter,
      position: [0, FIXED_PAD_Y, MECH_Z],
      explode: { dir: [0, 0.9, -0.4], dist: 2.7, stagger: 0.02 },
      accent: '#c2701a',
      tags: [{ text: 'AC-3', tone: 'blue' }, { text: 'L → T', tone: 'copper' }],
      data: [{ k: 'تباعد النقاط', v: '≈ 3 – 5 mm' }, { k: 'قدرة القطع', v: 'AC-3: 9 A / 400 V' }]
    });

    const busOuter = new THREE.Group();
    const bus = new THREE.Group();
    busOuter.add(bus);
    this.busMaterials = [];
    for (let i = 0; i < 3; i += 1) {
      const line = busBar(bus, {
        width: 0.22,
        thickness: 0.09,
        length: 1.45,
        position: [POLE_X[i] + 0.34, 0.78, REAR_Z],
        rotation: [Math.PI / 2, 0, 0]
      });
      line.node.name = `bus-L${i + 1}`;
      this.busMaterials.push(markGlow(line.material));
      const drop = mesh(box(0.3, 0.1, 0.34, 0.01), line.material, { parent: bus, position: [POLE_X[i] + 0.22, 0.16, -0.04] });
      drop.name = `L-drop-${i + 1}`;
      const riser = busBar(bus, {
        width: 0.22,
        thickness: 0.09,
        length: 1.7,
        position: [POLE_X[i] - 0.34, -0.6, RISER_Z],
        rotation: [Math.PI / 2, 0, 0]
      });
      riser.node.name = `bus-T${i + 1}`;
      this.busMaterials.push(markGlow(riser.material));
      const braid = plateStack({ width: 0.26, height: 0.36, depth: 0.34, count: 6, gap: 0.055, material: matCopper() });
      braid.position.set(POLE_X[i] - 0.34, 0.42, RISER_Z - 0.06);
      braid.name = `flex-braid-${i + 1}`;
      bus.add(braid);
    }
    this.addPart({
      id: 'busbars',
      en: 'Copper Bus Bars + Flex Braids',
      ar: 'القضبان النحاسية والفتائل المرنة',
      desc: 'قضبان نحاسية تهبط من أطراف L إلى النقاط الثابتة وتصعد من أطراف T، مع فتائل مرنة (braid) توصل التيار إلى الجسر المتحرك دون أن تعيق حركته.',
      role: 'الفتائل هي ما يسمح للجسر بالحركة مع بقاء مسار التيار: أي توصيلة صلبة بدل الفتيل تتحول إلى زنبرك يعرقل الارتداد وتسخن عند مرور تيار الإقلاع.',
      group: busOuter,
      position: [0, 0, MECH_Z - 0.05],
      explode: { dir: [-0.85, 0.2, -0.5], dist: 2.45, stagger: 0.35 },
      accent: '#c2701a',
      tags: [{ text: 'Cu ETP', tone: 'copper' }],
      data: [{ k: 'مسار القدرة', v: 'L → نقطة ثابتة → جسر متحرك → فتيل → T' }]
    });

    const chuteOuter = new THREE.Group();
    const chute = new THREE.Group();
    chuteOuter.add(chute);
    for (let i = 0; i < 3; i += 1) {
      mesh(box(0.56, 0.44, 0.52, 0.04), matBakelite(), { parent: chute, position: [POLE_X[i], 0, 0], name: `chute-${i + 1}` });
      mesh(box(0.5, 0.05, 0.46, 0.01), matIvory(), { parent: chute, position: [POLE_X[i], 0.21, 0] });
      const plates = plateStack({ width: 0.42, height: 0.3, depth: 0.4, count: 5, gap: 0.08, material: matDarkSteel() });
      plates.position.set(POLE_X[i], -0.02, 0);
      plates.name = `de-ion-plates-${i + 1}`;
      chute.add(plates);
    }
    this.addPart({
      id: 'arc-chute',
      en: 'Arc Chute + De-ion Plates',
      ar: 'مطفئ الشرارة ورقائق إزالة التأين',
      desc: 'غرفة فوق كل عمود بها رقائق معدنية معزولة تقسّم القوس إلى أقواس قصيرة وتبرّده، فتنطفئ الشرارة في جزء من الميلي ثانية عند فصل تيار القدرة.',
      role: 'قنوات القوس المسدودة بالغبار أو بالبلاستيك الذائب تمنع خروج الغازات المؤينة فيبقى القوس مشتعلًا — أخطر أسباب لحام النقاط عند الفصل تحت الحِمل.',
      group: chuteOuter,
      position: [0, 1.2, MECH_Z],
      explode: { dir: [0, 1, 0], dist: 3.3, stagger: 0 },
      accent: '#1e293b',
      tags: [{ text: 'de-ion plates', tone: 'steel' }, { text: 'removable', tone: '' }],
      data: [{ k: 'عدد الغرف', v: '3 (قطب لكل غرفة)' }, { k: 'التركيب', v: 'قابلة للفك للفحص والاستبدال' }]
    });
  }

  buildAuxBlocks() {
    const specs = [
      {
        id: 'aux-no', code: '13 — 14', en: 'Auxiliary NO Block', ar: 'بلوك المساعدة NO', tone: 'green', y: 0.5,
        desc: 'بلوك نقاط مساعد NO يُغلق في نهاية حركة الجذب (بعد إغلاق نقاط القدرة): وظيفته منطقية بحتة — قفل ذاتي seal-in، إشارة تشغيل، أو إذن للمرحلة التالية.',
        role: 'لا تمرّر به قدرة: التيار الموصى به في دوائر التحكم أقل بكثير من التيار الحراري (نحو 3–4 A فعلي مقابل 10 A حراري). استخدامه لقطع حِمل يُلحم النقاط الصغيرة فورًا.'
      },
      {
        id: 'aux-nc', code: '21 — 22', en: 'Auxiliary NC Block', ar: 'بلوك المساعدة NC', tone: 'red', y: -0.1,
        desc: 'بلوك NC ينفتح مع بداية الحركة: يُستخدم كحلقة ترابط كهربائية (interlock) في دوائر النجمة/المثلث، أو في سلسلة الإيقاف الطارئ.',
        role: 'فتح NC قبل إغلاق القدرة بجزء من الميلي ثانية هو ما يمنع توازي ملفين في دوائر العكس؛ لو تأخر الفتح لتكوّن قصر بين طورين.'
      }
    ];
    this.auxBlocks = [];
    for (const spec of specs) {
      const outer = new THREE.Group();
      const block = new THREE.Group();
      outer.add(block);
      mesh(box(0.62, 0.8, 0.86, 0.05), spec.tone === 'green' ? matColor('green') : matColor('red'), { parent: block, name: 'aux-case' });
      mesh(box(0.5, 0.28, 0.06, 0.01), matIvory(), { parent: block, position: [0, 0.18, 0.45] });
      const stem = mesh(box(0.1, 0.44, 0.1, 0.02), matIvory(), { parent: block, position: [0.44, 0.34, -0.08] });
      stem.name = 'aux-stem';
      const follower = mesh(box(0.12, 0.46, 0.14, 0.02), matBrushedSteel(), { parent: block, position: [-0.1, -0.02, -0.06] });
      follower.name = 'aux-follower';
      const padTop = contactPad(block, { width: 0.26, depth: 0.24, thickness: 0.07, position: [-0.1, -0.3, -0.06] });
      const padBottom = contactPad(block, { width: 0.26, depth: 0.24, thickness: 0.07, position: [-0.1, -0.46, -0.06] });
      const lamp = indicatorLamp(block, { radius: 0.1, position: [0.14, 0.3, 0.44], color: spec.tone === 'green' ? '#16a34a' : '#dc2626' });
      this.addPart({
        id: spec.id,
        en: spec.en,
        ar: spec.ar,
        desc: spec.desc,
        role: spec.role,
        group: outer,
        position: [-1.64, spec.y, MECH_Z],
        explode: { dir: [-1, 0.15, 0.35], dist: 2.35, stagger: 0.2 },
        ghostable: true,
        accent: spec.tone === 'green' ? '#16a34a' : '#dc2626',
        tags: [{ text: spec.code, tone: spec.tone }, { text: 'aux', tone: '' }],
        data: [{ k: 'ترقيم IEC', v: spec.code }, { k: 'التيار', v: '10 A حراري / 3 A تحكم' }]
      });
      this.auxBlocks.push({ ...spec, follower, padTop, padBottom, lamp, stem });

      for (let i = 0; i < 2; i += 1) {
        const terminalGroup = new THREE.Group();
        screwTerminal(terminalGroup, { width: 0.26, height: 0.34, depth: 0.4 });
        const code = spec.code.split(' — ')[i];
        this.addPart({
          id: `${spec.id}-${code}`,
          en: `Terminal ${code}`,
          ar: `طرف ${code}`,
          desc: `طرف ${code} في بلوك ${spec.tone === 'green' ? 'NO' : 'NC'} المساعد — ${i === 0 ? 'المشترك القادم من سلسلة التحكم' : 'الخرج الذي يذهب إلى الملف أو إلى الخطوة التالية في المخطط'}.`,
          role: 'التسلسل القياسي: 13-14 تُغلق بعد نقاط القدرة، و 21-22 تُفتح قبلها. احترم هذا الترتيب في المخطط وفي التوصيل الحقيقي معًا.',
          group: terminalGroup,
          position: [-1.64 + (i - 0.5) * 0.34, spec.y - 0.5, MECH_Z - 0.4],
          explode: { dir: [-1, -0.35, -0.3], dist: 1.5, stagger: 0.62 },
          accent: spec.tone === 'green' ? '#16a34a' : '#dc2626',
          tags: [{ text: code, tone: spec.tone }],
          data: [{ k: 'نوع النقطة', v: spec.tone === 'green' ? 'NO (13 → 14)' : 'NC (21 → 22)' }]
        });
      }
    }
  }

  buildTerminals() {
    for (let i = 0; i < 3; i += 1) {
      this.makeTerminal(LINE[i], [POLE_X[i], 1.44, REAR_Z], {
        dir: [0, 0.9, 0.45], dist: 1.5, stagger: 0.05, group: 'power',
        role: `دخل القدرة للعمود ${i + 1}: من مخرج القاطع أو مفصل العزل إلى نقطة التلامس الثابتة. تيار إقلاع المحرك يمرّ من هذا الطرف بالكامل.`,
        path: 'من القاطع ثلاثي الأقطاب إلى الطرف العلوي L'
      });
      this.makeTerminal(LOAD[i], [POLE_X[i] - 0.34, -1.46, RISER_Z], {
        dir: [0, -0.85, 0.55], dist: 1.6, stagger: 0.55, group: 'power',
        role: `خرج الحِمل للعمود ${i + 1}: إلى الرله الحراري ثم إلى ملفات المحرك (U/V/W). الرقم التالي لـ L على نفس العمود حسب IEC.`,
        path: `من الطرف ${LOAD[i]} إلى الرله الحراري ثم إلى المحرك`
      });
    }
    this.makeTerminal('A1', [-1.16, -1.26, 0.62], {
      dir: [-0.7, -0.5, 1], dist: 1.7, stagger: 0.68, group: 'coil',
      role: 'بداية الملف: هنا يبدأ أمر التشغيل. كل منطق التحكم (START / STOP / الرله الحراري / القفل الذاتي) يسبق هذا الطرف.',
      path: 'من سلسلة التحكم إلى الملف'
    });
    this.makeTerminal('A2', [1.16, -1.26, 0.62], {
      dir: [0.7, -0.5, 1], dist: 1.7, stagger: 0.68, group: 'coil',
      role: 'نهاية الملف: تُرجَع إلى طرف التحكم المرجعي. فصل A2 يقطع التغذية عن الملف فيدفع الزنبرك القلب المتحرك للأعلى وتفتح النقاط.',
      path: 'من الملف إلى مرجع دائرة التحكم'
    });
  }

  makeTerminal(code, position, options) {
    const outer = new THREE.Group();
    const body = new THREE.Group();
    outer.add(body);
    const power = options.group === 'power';
    screwTerminal(body, { width: power ? 0.42 : 0.3, height: power ? 0.56 : 0.4, depth: power ? 0.62 : 0.46 });
    const tag = mesh(box(0.44, 0.2, 0.04, 0.01), matIvory(), { parent: body, position: [0, -0.02, power ? 0.36 : 0.28] });
    tag.name = `tag-${code}`;
    if (power) {
      mesh(cylinder(0.2, 0.2, 0.2, 14), matCopper(), { parent: body, position: [0, -0.36, 0], rotation: [Math.PI / 2, 0, 0] });
    }
    const anchor = new THREE.Object3D();
    anchor.position.set(0, 0.42, 0);
    body.add(anchor);
    const part = this.addPart({
      id: code,
      en: `Terminal ${code}`,
      ar: `طرف ${code}`,
      desc: options.role,
      role: options.path,
      group: outer,
      position,
      explode: { dir: options.dir, dist: options.dist, stagger: options.stagger },
      accent: power ? '#c2701a' : '#0284c7',
      tags: [{ text: code, tone: power ? 'power' : 'coil' }],
      data: [
        { k: 'الوظيفة', v: options.path },
        { k: 'عزم الربط', v: power ? '2.5 – 3.5 N·m' : '0.5 N·m' },
        { k: 'أقصى مقطع', v: power ? '4 mm²' : '2.5 mm²' }
      ]
    });
    part.anchor = anchor;
    return part;
  }

  buildMotor() {
    const outer = new THREE.Group();
    const motor = new THREE.Group();
    outer.add(motor);
    mesh(cylinder(0.52, 0.52, 1.24, 30), matColor('blue'), { parent: motor, rotation: [0, 0, Math.PI / 2], name: 'motor-frame' });
    for (let i = 0; i < 8; i += 1) {
      mesh(box(1.2, 0.05, 0.14, 0.01), matColor('blue'), { parent: motor, position: [0, 0.28 - i * 0.08, 0.32] });
    }
    mesh(cylinder(0.44, 0.44, 0.16, 26), matDarkSteel(), { parent: motor, position: [-0.68, 0, 0], rotation: [0, 0, Math.PI / 2] });
    mesh(box(0.56, 0.3, 0.5, 0.04), matIvory(), { parent: motor, position: [0, 0.62, 0], name: 'motor-box' });
    mesh(cylinder(0.09, 0.09, 0.6, 16), matChrome(), { parent: motor, position: [0.88, 0, 0], rotation: [0, 0, Math.PI / 2] });
    this.fan = new THREE.Group();
    this.fan.position.set(-0.82, 0, 0);
    motor.add(this.fan);
    for (let i = 0; i < 6; i += 1) {
      mesh(box(0.05, 0.3, 0.1, 0), matBrushedSteel(), {
        parent: this.fan,
        position: [0, Math.sin(i * 1.047) * 0.2, Math.cos(i * 1.047) * 0.2],
        rotation: [i * 1.047, 0, 0]
      });
    }
    this.motorLamp = indicatorLamp(motor, { radius: 0.09, position: [0.24, 0.66, 0.2], color: '#16a34a' });
    this.addPart({
      id: 'load-motor',
      en: 'Three-phase Motor (Load)',
      ar: 'المحرك ثلاثي الطور (الحِمل)',
      desc: 'الحِمل الذي صُمم الكونتاكتور لأجله: محرك أقفاص سنجابية 7.5 kW / 400 V. فئة AC-3 تعني وصل وفصل المحرك أثناء عمله، وتيار الإقلاع 6–8 أضعاف المقنن لثوانٍ قليلة.',
      role: 'تيار الإقلاع هو ما يُسخّن القضبان والفتائل لحظة الإغلاق: إذا كان الكونتاكتور أصغر من الحِمل أو النقاط متآكلة، يرتفع هبوط الجهد وتزداد الحرارة عند كل بدء تشغيل.',
      group: outer,
      position: [2.95, -0.9, 0.02],
      explode: { dir: [1, -0.2, 0.25], dist: 2.4, stagger: 0.45 },
      accent: '#0284c7',
      tags: [{ text: 'M 3~ 7.5 kW', tone: 'blue' }, { text: 'AC-3', tone: 'copper' }],
      data: [{ k: 'التيار المقنن', v: '9 A / 400 V' }, { k: 'الإقلاع', v: '6 – 8 × Ie لمدة 0.3 – 2 s' }]
    });
  }

  buildEnclosure() {
    const coverOuter = new THREE.Group();
    const cover = new THREE.Group();
    coverOuter.add(cover);
    mesh(box(3.0, 0.18, 1.42, 0.06), matDarkSteel(), { parent: cover, position: [0, 0, -0.06], name: 'top-cover' });
    for (let i = 0; i < 5; i += 1) {
      mesh(box(2.2, 0.06, 0.1, 0), matBakelite(), { parent: cover, position: [0, 0.1, -0.46 + i * 0.24] });
    }
    this.addPart({
      id: 'cover-top',
      en: 'Top Cover / Arc-chute Access',
      ar: 'الغطاء العلوي للوصول إلى مطفئ الشرارة',
      desc: 'غطاء علوي يحمي مطافئ الشرارة ويوجّه الغازات المؤينة للخارج، ويمكن فكه لفحص الرقائق أو استبدال غرفة قوس كاملة.',
      role: 'فك الغطاء أثناء العمل يعرّض القوس للخروج الحر: لا تفتح كونتاكتورًا تحت الحِمل، وافصل مفصل العزل أولًا وتحقق بعداد الجهد قبل اللمس.',
      group: coverOuter,
      position: [0, 1.66, 0],
      explode: { dir: [0, 1, 0], dist: 2.6, stagger: 0 },
      ghostable: true,
      accent: '#475569',
      tags: [{ text: 'IP20 cover', tone: 'steel' }],
      data: [{ k: 'الفك', v: 'براغي أو مشابك للوصول إلى مطفئ الشرارة' }]
    });

    const faceOuter = new THREE.Group();
    const face = new THREE.Group();
    faceOuter.add(face);
    mesh(box(2.9, 3.1, 0.16, 0.07), panelMaterial(), { parent: face, name: 'front-face' });
    mesh(box(2.16, 0.92, 0.05, 0.01), matIvory(), { parent: face, position: [-0.12, 0.7, 0.1], name: 'nameplate' });
    for (let i = 0; i < 4; i += 1) {
      mesh(box(1.9, 0.05, 0.02, 0), matDarkSteel(), { parent: face, position: [-0.12, 0.98 - i * 0.18, 0.13] });
    }
    const windowFrame = new THREE.Group();
    windowFrame.position.set(0.98, 0.2, 0.12);
    face.add(windowFrame);
    mesh(box(0.46, 0.46, 0.05, 0.03), matGlass('#dbeafe', 0.5), { parent: windowFrame });
    this.windowDisc = mesh(cylinder(0.15, 0.15, 0.05, 18), matColor('red'), { parent: windowFrame, position: [0, -0.08, 0], rotation: [Math.PI / 2, 0, 0] });
    this.windowDisc.name = 'status-window';
    this.windowMaterial = this.windowDisc.material;
    this.windowMaterial.userData.glow = true;
    this.windowMaterial.emissive = new THREE.Color('#dc2626');
    this.windowMaterial.emissiveIntensity = 0.1;
    this.addPart({
      id: 'housing-face',
      en: 'Front Face + Nameplate',
      ar: 'الواجهة ولوحة البيانات',
      desc: 'الواجهة التي تحمل لوحة البيانات (التيار، الفئة AC-3، جهد الملف) ونافذة الحالة الميكانيكية التي تُظهر جذب القلب من الخارج دون فتح اللوحة.',
      role: 'اقرأ لوحة البيانات دائمًا قبل الاستبدال: ملف 24 V DC داخل جسم بنفس المقاس يحترق فورًا إذا وُصل بجهد 230 V AC.',
      group: faceOuter,
      position: [0, -0.02, 0.84],
      explode: { dir: [0, 0, 1], dist: 2.3, stagger: 0.1 },
      ghostable: true,
      accent: '#94a3b8',
      tags: [{ text: 'AC-3 9 A', tone: 'copper' }, { text: 'coil 230 V', tone: 'coil' }],
      data: [{ k: 'لوحة البيانات', v: 'Ue / Ie / AC-3 / Us' }, { k: 'نافذة الحالة', v: 'أحمر = مرتد، أخضر = مجذوب' }]
    });

    const shellOuter = new THREE.Group();
    const shell = new THREE.Group();
    shellOuter.add(shell);
    mesh(box(2.9, 3.1, 0.14, 0.06), panelMaterial(), { parent: shell, position: [0, 0, -0.78], name: 'rear-shell' });
    for (const x of [-1.44, 1.44]) {
      mesh(box(0.14, 3.1, 1.6, 0.05), panelMaterial(), { parent: shell, position: [x, 0, 0], name: x < 0 ? 'side-left' : 'side-right' });
    }
    this.addPart({
      id: 'housing-shell',
      en: 'Moulded Shell',
      ar: 'الهيكل البلاستيكي المصبوب',
      desc: 'هيكل يحتضن الملف والقلب والقضبان ويحدّد مسار القوس إلى الأعلى، ويعزل أجزاء القدرة الحية عن يد المشغّل وعن مسار التحكم.',
      role: 'الهيكل المشقوق أو المحروق حول أطراف القدرة يعني فقدان العزل: استبدل الوحدة كاملة، فدرجة الحماية IP20 تعتمد على سلامة الغلاف.',
      group: shellOuter,
      position: [0, -0.02, 0],
      explode: { dir: [0, 0, -1], dist: 2.1, stagger: 0.35 },
      ghostable: true,
      accent: '#64748b',
      tags: [{ text: 'IP20', tone: 'steel' }],
      data: [{ k: 'المادة', v: 'PA66 GF ذاتي الإطفاء' }]
    });
  }

  buildShroud() {
    const shroudOuter = new THREE.Group();
    const shroud = new THREE.Group();
    shroudOuter.add(shroud);
    const glass = matGlass('#cfe8ff', 0.13);
    glass.depthWrite = false;
    mesh(box(2.86, 3.0, 0.06, 0.04), glass, { parent: shroud, position: [0, 0, 0.78], name: 'glass-front' });
    mesh(box(2.86, 3.0, 0.06, 0.04), glass, { parent: shroud, position: [0, 0, -0.78], name: 'glass-rear' });
    for (const x of [-1.42, 1.42]) {
      mesh(box(0.06, 3.0, 1.56, 0.04), glass, { parent: shroud, position: [x, 0, 0], name: 'glass-side' });
    }
    mesh(box(2.9, 0.06, 1.62, 0.02), glass, { parent: shroud, position: [0, 1.5, 0], name: 'glass-top' });
    this.addPart({
      id: 'glass-shroud',
      en: 'Semi-transparent Shroud',
      ar: 'الغلاف الشفاف',
      desc: 'غلاف شفاف يحفظ حدود الكونتاكتور الحقيقية أمام العين مع إبقاء كل الأجزاء الداخلية مرئية أثناء التشغيل والتفكيك.',
      role: 'الغلاف الشفاف أداة عرض فقط: الكونتاكتور الحقيقي IP20 لا يُفتح تحت التيار، وأي عرض داخلي لا يبرر لمس أجزاء حية.',
      group: shroudOuter,
      position: [0, -0.02, 0],
      explode: { dir: [0, 0.2, 1], dist: 1.2, stagger: 0.05 },
      ghostable: true,
      pick: false,
      accent: '#bae6fd',
      tags: [{ text: 'X-ray shell', tone: 'blue' }],
      data: [{ k: 'الشفافية', v: 'تتلاشى مع شريط X-Ray' }]
    });
  }

  buildWiring() {
    const scene = this.stage.world;
    this.coilFlow = new CurrentFlow({
      scene,
      color: '#fbbf24',
      dots: 14,
      speed: 0.5,
      radius: 0.045,
      curve: curvePath([[0, 0, 0], [0, 1, 0]])
    });
    this.coilFlow.anchors = [
      { part: 'A1', at: [0, 0.3, 0] },
      { part: 'A1', at: [0, -0.1, 0] },
      { part: 'coil', at: [-0.82, -0.3, 0.2] },
      { part: 'coil', at: [-0.4, 0.2, 0.34] },
      { part: 'coil', at: [0.4, -0.24, 0.34] },
      { part: 'coil', at: [0.82, -0.3, 0.2] },
      { part: 'A2', at: [0, -0.1, 0] },
      { part: 'A2', at: [0, 0.3, 0] }
    ];

    for (let i = 0; i < 3; i += 1) {
      const x = POLE_X[i];
      const flow = new CurrentFlow({
        scene,
        color: '#fde68a',
        dots: 16,
        speed: 0.34,
        radius: 0.05,
        curve: curvePath([[0, 0, 0], [0, 1, 0]])
      });
      flow.anchors = [
        { part: LINE[i], at: [0, -0.24, 0] },
        { part: 'busbars', at: [x + 0.34, 1.28, REAR_Z] },
        { part: 'busbars', at: [x + 0.34, 0.5, REAR_Z] },
        { part: 'busbars', at: [x + 0.22, 0.16, -0.04] },
        { part: 'main-contacts', at: [x, 0.06, 0] },
        { part: 'bridge', at: [x, -0.16, 0] },
        { part: 'busbars', at: [x - 0.34, 0.46, RISER_Z - 0.06] },
        { part: 'busbars', at: [x - 0.34, -0.2, RISER_Z] },
        { part: 'busbars', at: [x - 0.34, -1.08, RISER_Z] },
        { part: LOAD[i], at: [0, 0.26, 0] },
        { part: 'load-motor', at: [-0.62, 0.62, 0.02] },
        { part: 'load-motor', at: [0, 0.56, 0] }
      ];
      this.poleFlows.push(flow);
    }

    const auxPairs = [
      { from: 'aux-no-13', to: 'aux-no-14', color: '#4ade80', key: 'noClosed' },
      { from: 'aux-nc-21', to: 'aux-nc-22', color: '#f87171', key: 'ncClosed' }
    ];
    for (const pair of auxPairs) {
      const flow = new CurrentFlow({
        scene,
        color: pair.color,
        dots: 8,
        speed: 0.22,
        radius: 0.038,
        curve: curvePath([[0, 0, 0], [0, 1, 0]])
      });
      flow.anchors = [
        { part: pair.from, at: [0, 0.26, 0] },
        { part: pair.from, at: [0, -0.3, 0.2] },
        { part: 'aux-' + (pair.key === 'noClosed' ? 'no' : 'nc'), at: [0, -0.36, -0.06] },
        { part: pair.to, at: [0, -0.3, 0.2] },
        { part: pair.to, at: [0, 0.26, 0] }
      ];
      this.auxFlows.push({ flow, key: pair.key });
    }

    for (let i = 0; i < 3; i += 1) {
      this.poleArcs.push(new ArcFlash({
        scene,
        position: new THREE.Vector3(POLE_X[i], ARC_Y, MECH_Z),
        color: '#bfdbfe'
      }));
    }
    this.auxFlash = new ArcFlash({ scene, position: new THREE.Vector3(-1.74, 0, 0), color: '#fecaca' });

    this.flows.push(this.coilFlow, ...this.poleFlows, ...this.auxFlows.map((item) => item.flow));
    this.flashes.push(...this.poleArcs, this.auxFlash);
    this.rebuildFlows(true);
  }

  anchorPoint(anchor) {
    const point = new THREE.Vector3(anchor.at[0], anchor.at[1], anchor.at[2]);
    const part = this.part(anchor.part);
    if (part) point.add(part.group.position);
    return point;
  }

  rebuildFlows(force) {
    const signature = `${this.explode.toFixed(2)}:${Math.round(this.travel * 16)}`;
    if (!force && signature === this.flowSignature) return;
    this.flowSignature = signature;
    for (const flow of this.flows) {
      if (!flow.anchors) continue;
      const points = flow.anchors.map((anchor) => this.anchorPoint(anchor));
      const curve = curvePath(points.map((p) => [p.x, p.y, p.z]));
      flow.curve = curve;
      if (flow.conductor) {
        const previous = flow.conductor.geometry;
        flow.conductor.geometry = new THREE.TubeGeometry(curve, Math.max(32, Math.round(curve.getLength() * 26)), 0.03, 8, false);
        previous.dispose();
      }
    }
  }

  setEnergized(on) {
    const next = Boolean(on);
    if (next === this.energized) return;
    this.energized = next;
    this.timing = { mode: next ? 'pickup' : 'release', t: 0 };
  }

  setVoltage(percent) {
    this.voltage = clamp(percent, 55, 115);
  }

  setLoadPercent(percent) {
    this.loadFactor = clamp(percent, 0, 100);
  }

  setLoadOn(on) {
    this.loadOn = Boolean(on);
  }

  setFocus(group) {
    this.focus = group || 'all';
    this.applyMaterials();
  }

  animate(dt, elapsed) {
    const supply = this.voltage / 100;
    const gapRatio = clamp(this.gap, 0, 1);
    const iTarget = this.energized ? clamp(((CORE_RELUCTANCE + gapRatio) / (1 + CORE_RELUCTANCE)) * supply, 0, 1.1) : 0;
    const iRate = this.energized ? (this.current < iTarget ? 46 : 9) : 15;
    this.current = damp(this.current, iTarget, iRate, dt);
    this.flux = damp(this.flux, this.energized ? supply : 0, this.energized ? FLUX_UP : FLUX_DOWN, dt);

    if (!this.pulled && this.flux >= PULL_IN) this.pulled = true;
    else if (this.pulled && this.flux < DROP_OUT) this.pulled = false;

    const settled = !this.timing || this.timing.t > UNDERTIME;
    const straining = this.energized && !this.pulled && settled && this.flux > CHATTER_FLOOR;
    this.chatter = straining ? clamp((this.flux - CHATTER_FLOOR) / (PULL_IN - CHATTER_FLOOR), 0, 1) : 0;

    this.gap = clamp(damp(this.gap, this.pulled ? 0 : 1, this.pulled ? 26 : 14, dt), -0.06, 1.06);
    const buzz = straining ? Math.sin(elapsed * 62) * 0.035 * this.chatter : 0;
    const shown = clamp(this.gap + buzz, 0, 1.04);
    this.travel = clamp(1 - shown, 0, 1.06);

    if (this.timing) {
      this.timing.t += dt;
      if (this.timing.mode === 'pickup' && this.pulled) {
        this.pickupMs = this.timing.t * 1000;
        this.timing = null;
      } else if (this.timing.mode === 'release' && !this.pulled) {
        this.releaseMs = this.timing.t * 1000;
        this.timing = null;
      }
    }

    const stroke = shown * GAP_TRAVEL;
    this.armatureInner.position.y = stroke;
    this.linkInner.position.y = stroke;
    this.bridgeInner.position.y = stroke;
    for (const spring of this.springNodes) {
      const length = 0.7 + stroke;
      spring.scale.y = clamp(length / 0.98, 0.45, 1.1);
      spring.position.y = 0.03 + stroke * 0.5;
    }

    this.mainClosed = this.travel > 0.9;
    this.noClosed = this.travel > 0.82;
    this.ncClosed = this.travel < 0.16;

    const fluxGlow = clamp(this.flux, 0, 1.1);
    this.coilMaterial.emissiveIntensity = 0.05 + fluxGlow * 1.5;
    this.coreMaterial.emissiveIntensity = fluxGlow * 0.6;
    this.armatureMaterial.emissiveIntensity = fluxGlow * 0.75;
    for (const material of this.ringMaterials) {
      material.emissiveIntensity = 0.08 + fluxGlow * 1.1;
    }
    const loadGlow = this.mainClosed ? clamp(this.loadCurrent / 40, 0.12, 0.95) : 0.02;
    for (const material of this.busMaterials) {
      material.emissiveIntensity = loadGlow;
    }

    const steady = RATED_A * (this.loadFactor / 100) * (this.loadOn ? 1 : 0);
    if (this.mainClosed) {
      if (!this.wasMainClosed) this.loadCurrent = Math.max(steady * 6, 1);
      this.loadCurrent = damp(this.loadCurrent, steady, this.loadCurrent > steady * 1.5 ? 2.6 : 18, dt);
    } else {
      this.loadCurrent = damp(this.loadCurrent, 0, 13, dt);
    }

    const interfaceY = ARC_Y + stroke * 0.6;
    this.poleArcs.forEach((flash, index) => flash.group.position.set(POLE_X[index], interfaceY, MECH_Z));
    const auxPosition = this.part('aux-no').group.position;
    this.auxFlash.group.position.set(auxPosition.x - 0.1, auxPosition.y - 0.38, auxPosition.z - 0.06);

    if (this.mainClosed && !this.wasMainClosed) {
      for (const flash of this.poleArcs) flash.fire(0.55);
      this.auxFlash.fire(0.35);
    }
    if (!this.mainClosed && this.wasMainClosed) {
      const strength = this.loadCurrent > 1.5 ? 1.6 : 0.5;
      for (const flash of this.poleArcs) flash.fire(strength);
      this.auxFlash.fire(strength * 0.7);
    }
    if (this.chatter > 0.3 && Math.random() < this.chatter * dt * 20) {
      this.poleArcs[Math.floor(Math.random() * 3)].fire(0.4);
    }
    this.wasMainClosed = this.mainClosed;

    const padTone = this.mainClosed ? '#16a34a' : '#dc2626';
    for (const pad of this.movingPads) {
      pad.material.emissive.set(padTone);
      pad.material.emissiveIntensity = this.mainClosed ? 0.5 : 0.05;
    }
    for (const pad of this.fixedPads) {
      pad.material.emissive.set(padTone);
      pad.material.emissiveIntensity = this.mainClosed ? 0.55 : 0.05;
    }

    for (const block of this.auxBlocks) {
      const closed = block.id === 'aux-no' ? this.noClosed : this.ncClosed;
      block.follower.position.y = -0.02 - (closed ? 0.09 : 0);
      block.follower.rotation.z = (closed ? 0.14 : 0) * (block.id === 'aux-no' ? 1 : -1);
      block.stem.position.y = 0.34 - this.travel * 0.28;
      block.padTop.material.emissive.set(closed ? '#16a34a' : '#dc2626');
      block.padBottom.material.emissive.set(closed ? '#16a34a' : '#dc2626');
      block.padTop.material.emissiveIntensity = closed ? 0.55 : 0.05;
      block.padBottom.material.emissiveIntensity = closed ? 0.55 : 0.05;
      block.lamp.material.emissiveIntensity = closed ? 3.2 : 0.08;
    }

    this.coilFlow.setEnabled(this.energized, clamp(this.current, 0, 1));
    this.coilFlow.setSpeed(0.12 + clamp(this.current, 0, 1) * 0.5);
    for (const flow of this.poleFlows) {
      const intensity = clamp(this.loadCurrent / 30, 0, 1);
      flow.setEnabled(this.mainClosed && this.loadCurrent > 0.4, 0.4 + intensity);
      flow.setSpeed(0.16 + intensity * 0.4);
    }
    for (const item of this.auxFlows) {
      item.flow.setEnabled(Boolean(this[item.key]), 0.85);
      item.flow.setSpeed(0.22);
    }

    this.motorSpeed = damp(this.motorSpeed, this.mainClosed && this.loadOn ? 21 : 0, 2.6, dt);
    this.motorAngle += this.motorSpeed * dt;
    this.fan.rotation.x = this.motorAngle;
    this.motorLamp.material.emissiveIntensity = clamp(this.motorSpeed / 21, 0, 1) * 3.4;

    if (this.windowMaterial) {
      const green = this.travel > 0.85;
      this.windowMaterial.emissive.set(green ? '#16a34a' : '#dc2626');
      this.windowMaterial.color.set(green ? '#e7f6ec' : '#fbe9e9');
      this.windowMaterial.emissiveIntensity = green ? 2.4 : 0.25;
      this.windowDisc.position.y = green ? 0.08 : -0.08;
    }

    this.stage.arcLight.position.set(0, interfaceY + 0.15, MECH_Z + 0.4);
    let arcPower = 0;
    for (const flash of this.poleArcs) arcPower = Math.max(arcPower, flash.life);
    this.stage.arcLight.intensity = arcPower * 12 + this.chatter * 3;

    this.rebuildFlows(false);
  }

  coilVA() {
    return lerp(HOLD_VA, INRUSH_VA, clamp(this.gap, 0, 1)) * clamp(this.voltage / 100, 0, 1.2);
  }

  contactGapMm() {
    return (1 - clamp(this.travel / 0.98, 0, 1)) * CONTACT_GAP_MM;
  }

  status() {
    if (this.chatter > 0.25 && !this.pulled) return { text: 'CHATTER · INCOMPLETE PICKUP', tone: 'fault' };
    if (this.energized && this.mainClosed) return { text: 'ENERGIZED · L→T CLOSED', tone: 'energized' };
    if (this.energized) return { text: 'COIL ON · PICKING UP', tone: 'live' };
    return { text: 'DE-ENERGIZED · CONTACTS OPEN', tone: 'off' };
  }

  readouts() {
    const list = [
      { label: 'COIL SUPPLY', value: `${Math.round(this.voltage)}% Us` },
      { label: 'COIL VA', value: `${this.coilVA().toFixed(0)} VA`, tone: this.energized ? 'live' : 'off' },
      { label: 'MAGNETIC FLUX', value: `${Math.round(clamp(this.flux, 0, 1) * 100)}%`, bar: clamp(this.flux, 0, 1), barTone: 'magnet' },
      { label: 'AIR GAP', value: `${(clamp(this.gap, 0, 1) * AIR_GAP_MM).toFixed(2)} mm`, bar: clamp(this.gap, 0, 1), barTone: 'gap' },
      { label: 'CONTACT GAP', value: `${this.contactGapMm().toFixed(1)} mm`, bar: clamp(this.travel, 0, 1), barTone: 'gap' },
      { label: 'LOAD CURRENT', value: `${this.loadCurrent.toFixed(1)} A`, bar: clamp(this.loadCurrent / 54, 0, 1), barTone: 'magnet' },
      { label: 'PICK-UP / DROP-OUT', value: `${this.pickupMs.toFixed(0)} / ${this.releaseMs.toFixed(0)} ms` }
    ];
    if (this.chatter > 0.25) {
      list.splice(1, 0, { label: 'UNDER-VOLTAGE', value: 'PARTIAL PICKUP', tone: 'fault' });
    }
    return list;
  }

  states() {
    const arc = this.stage.arcLight.intensity > 1;
    return [
      { code: 'COIL A1-A2', value: this.energized ? 'ENERGIZED' : 'DE-ENERGIZED', tone: this.energized ? 'is-closed' : 'is-open' },
      { code: 'L1 → T1', value: this.mainClosed ? 'CLOSED' : 'OPEN', tone: this.mainClosed ? 'is-closed' : 'is-open' },
      { code: 'L2 → T2', value: this.mainClosed ? 'CLOSED' : 'OPEN', tone: this.mainClosed ? 'is-closed' : 'is-open' },
      { code: 'L3 → T3', value: this.mainClosed ? 'CLOSED' : 'OPEN', tone: this.mainClosed ? 'is-closed' : 'is-open' },
      { code: '13 — 14 NO', value: this.noClosed ? 'CLOSED' : 'OPEN', tone: this.noClosed ? 'is-closed' : 'is-open' },
      { code: '21 — 22 NC', value: this.ncClosed ? 'CLOSED' : 'OPEN', tone: this.ncClosed ? 'is-closed' : 'is-open' },
      { code: 'LOAD', value: this.loadCurrent > 0.5 ? 'RUNNING' : 'STOPPED', tone: this.loadCurrent > 0.5 ? 'is-closed' : 'is-open' },
      { code: 'ARC', value: arc ? 'QUENCHING' : 'IDLE', tone: arc ? 'is-closed' : 'is-open' }
    ];
  }

  controls() {
    const list = [
      {
        kind: 'toggle',
        label: 'توصيل الكهرباء',
        text: 'تغذية الملف A1-A2 (Energize)',
        textOn: 'ملف مُغذّى — فصل (De-energize)',
        value: () => this.energized,
        onChange: (on) => this.setEnergized(on)
      },
      {
        kind: 'momentary',
        text: 'اضغط للجذب (Hold to pick up)',
        onPress: () => this.setEnergized(true),
        onRelease: () => this.setEnergized(false)
      },
      {
        kind: 'slider',
        label: 'جهد الملف',
        min: 55,
        max: 115,
        step: 1,
        initial: () => this.voltage,
        value: () => Math.round(this.voltage),
        format: (raw) => `${raw}% Us`,
        onInput: (raw) => this.setVoltage(raw)
      },
      {
        kind: 'slider',
        label: 'تيار الحِمل',
        min: 0,
        max: 100,
        step: 1,
        initial: () => this.loadFactor,
        value: () => Math.round(this.loadFactor),
        format: (raw) => `${(RATED_A * raw / 100).toFixed(1)} A`,
        onInput: (raw) => this.setLoadPercent(raw)
      },
      {
        kind: 'checkbox',
        text: 'الحِمل متصل (قدرة على المحرك)',
        value: () => this.loadOn,
        onChange: (on) => this.setLoadOn(on)
      }
    ];
    if (this.mode === 'external') {
      list.unshift({
        kind: 'segment',
        label: 'مجموعة الأسلاك',
        options: [
          { value: 'all', text: 'الكل' },
          { value: 'power', text: 'القدرة L/T', tone: 'copper' },
          { value: 'coil', text: 'التحكم A1-A2', tone: 'blue' },
          { value: 'aux', text: 'المساعدة 13-14 / 21-22', tone: 'green' }
        ],
        value: () => this.focus,
        onChange: (value) => this.setFocus(value)
      });
    }
    return list;
  }

  focusGroup(id) {
    if (/^(L|T)[123]$/.test(id) || ['busbars', 'bridge', 'main-contacts', 'arc-chute'].includes(id)) return 'power';
    if (id === 'A1' || id === 'A2' || ['coil', 'core-fixed', 'shading-ring', 'armature', 'return-spring', 'linkage'].includes(id)) return 'coil';
    if (id.startsWith('aux')) return 'aux';
    return null;
  }

  inFocus(part) {
    if (this.mode !== 'external' || this.focus === 'all' || !part) return true;
    const group = this.focusGroup(part.id);
    return group === null || group === this.focus;
  }

  applyMaterials() {
    super.applyMaterials();
    if (this.mode !== 'external' || this.focus === 'all') return;
    for (const part of this.parts) {
      const group = this.focusGroup(part.id);
      if (!group || group === this.focus || part === this.selected) continue;
      for (const material of part.materials) {
        const base = material.userData.baseOpacity ?? 1;
        const opacity = Math.min(material.opacity, base * 0.16);
        material.opacity = opacity;
        if (!material.transparent) {
          material.transparent = true;
          material.needsUpdate = true;
        }
        material.depthWrite = false;
      }
    }
  }

  labelSpecs() {
    const specs = [];
    for (let i = 0; i < 3; i += 1) {
      specs.push({
        text: LINE[i],
        object: this.part(LINE[i]).anchor,
        tone: 'power',
        title: 'Line terminal — power in',
        enabledBy: (model) => model.inFocus(model.part(LINE[i]))
      });
      specs.push({
        text: LOAD[i],
        object: this.part(LOAD[i]).anchor,
        tone: 'power',
        title: 'Load terminal — to motor',
        enabledBy: (model) => model.inFocus(model.part(LOAD[i]))
      });
    }
    for (const code of ['A1', 'A2']) {
      specs.push({
        text: code,
        object: this.part(code).anchor,
        tone: 'coil',
        title: 'Coil terminal — control supply',
        enabledBy: (model) => model.inFocus(model.part(code))
      });
    }
    for (const id of ['aux-no-13', 'aux-no-14', 'aux-nc-21', 'aux-nc-22']) {
      const part = this.part(id);
      specs.push({
        text: id.split('-').pop(),
        object: part.group,
        tone: id.startsWith('aux-no') ? 'aux' : 'nc',
        enabledBy: (model) => model.inFocus(part)
      });
    }
    if (this.mode === 'internal') {
      specs.push(
        { text: 'AIR GAP g', object: this.part('armature').group, tone: 'off', enabledBy: (model) => model.gap > 0.2 },
        { text: 'COIL 65 VA → 8 VA', object: this.part('coil').group, tone: 'coil', requiredExplode: 0.3 },
        { text: 'ARMATURE', object: this.part('armature').group, tone: 'off', requiredExplode: 0.32 },
        { text: 'RETURN SPRING', object: this.part('return-spring').group, tone: 'off', requiredExplode: 0.35 },
        { text: 'ARC CHUTE', object: this.part('arc-chute').group, tone: 'power', requiredExplode: 0.2 },
        { text: 'SHADING RING', object: this.part('shading-ring').group, tone: 'coil', requiredExplode: 0.42 },
        { text: 'FLEX BRAID', object: this.part('busbars').group, tone: 'power', requiredExplode: 0.4 },
        { text: 'PUSH-ROD', object: this.part('linkage').group, tone: 'off', requiredExplode: 0.45 },
        {
          text: 'L→T CLOSED',
          object: this.part('bridge').group,
          tone: 'aux',
          enabledBy: (model) => model.mainClosed,
          toneOverride: (model) => (model.mainClosed ? 'aux' : 'off')
        },
        {
          text: 'M 3~ 7.5 kW',
          position: new THREE.Vector3(2.95, -0.12, 0.5),
          tone: 'power'
        }
      );
    } else {
      specs.push(
        { text: 'AC-3 9 A / 400 V', object: 'nameplate', tone: 'off' },
        {
          text: 'PICKED UP',
          object: 'status-window',
          tone: 'aux',
          enabledBy: (model) => model.travel > 0.85,
          toneOverride: () => 'aux'
        }
      );
    }
    return specs;
  }

  describePart(part) {
    if (!part) return [];
    const rows = [...(part.data || [])];
    if (/^[LT][123]$/.test(part.id)) {
      rows.push({ k: 'الحالة اللحظية', v: this.mainClosed ? 'داخل مسار التيار (مغلق)' : 'دائرة مفتوحة' });
      rows.push({ k: 'التيار الآن', v: `${this.loadCurrent.toFixed(1)} A`, ltr: true });
      rows.push({ k: 'هبوط الجهد على القطب', v: this.mainClosed ? `${(this.loadCurrent * CONTACT_RESISTANCE_MOHM).toFixed(1)} mV` : '—', ltr: true });
    }
    if (part.id === 'A1' || part.id === 'A2') {
      rows.push({ k: 'الحالة اللحظية', v: this.energized ? 'الملف مُغذّى' : 'لا جهد على الملف' });
      rows.push({ k: 'قدرة الملف', v: `${this.coilVA().toFixed(0)} VA`, ltr: true });
      rows.push({ k: 'نسبة الجهد', v: `${Math.round(this.voltage)}% Us${this.voltage < 85 ? ' — أقل من حد الجذب' : ''}`, ltr: false });
    }
    if (['bridge', 'main-contacts', 'busbars'].includes(part.id)) {
      rows.push({ k: 'تباعد النقاط', v: `${this.contactGapMm().toFixed(1)} mm`, ltr: true });
      rows.push({ k: 'الحالة', v: this.mainClosed ? 'مغلق — تمرير القدرة' : 'مفتوح — عزل كامل' });
    }
    if (part.id.startsWith('aux')) {
      const no = part.id.startsWith('aux-no');
      const closed = no ? this.noClosed : this.ncClosed;
      rows.push({ k: 'الحالة', v: closed ? 'CLOSED' : 'OPEN', ltr: true });
      rows.push({ k: 'ترتيب الحركة', v: no ? 'تُغلق بعد نقاط القدرة' : 'تُفتح قبل نقاط القدرة' });
    }
    if (['coil', 'core-fixed', 'shading-ring', 'armature', 'return-spring', 'linkage'].includes(part.id)) {
      rows.push({ k: 'التدفق الآن', v: `${Math.round(clamp(this.flux, 0, 1) * 100)}%`, ltr: true });
      rows.push({ k: 'الفجوة الهوائية', v: `${(clamp(this.gap, 0, 1) * AIR_GAP_MM).toFixed(2)} mm`, ltr: true });
      rows.push({ k: 'الزنبرك', v: this.pulled ? 'مضغوط (القلب جذب)' : 'مدفوع للفتح' });
      if (part.id === 'shading-ring') {
        rows.push({ k: 'الأزيز', v: this.chatter > 0.25 ? 'اهتزاز: حلقة أو وجه متسخ' : 'ثابت بلا أزيز' });
      }
    }
    if (part.id === 'arc-chute') {
      rows.push({ k: 'القوس الآن', v: this.stage.arcLight.intensity > 1 ? 'قوس نشط يُطفأ في الرقائق' : 'لا قوس' });
    }
    if (part.id === 'load-motor') {
      rows.push({ k: 'الحالة', v: this.loadCurrent > 0.5 ? 'RUNNING' : 'STOPPED', ltr: true });
      rows.push({ k: 'تيار الخط', v: `${this.loadCurrent.toFixed(1)} A`, ltr: true });
      rows.push({ k: 'السرعة النسبية', v: `${Math.round(clamp(this.motorSpeed / 21, 0, 1) * 100)}%`, ltr: true });
    }
    if (['cover-top', 'housing-face', 'housing-shell', 'glass-shroud'].includes(part.id)) {
      rows.push({ k: 'الحالة الميكانيكية', v: this.travel > 0.85 ? 'مجذوب (PICKED UP)' : 'مرتد (DROP-OFF)' });
      rows.push({ k: 'عند الفك', v: 'الآلية تستمر في العمل ويمكن مشاهدة كل حركة أثناء التغذية' });
    }
    if (this.chatter > 0.25) {
      rows.push({ k: 'تحذير', v: `جهد ${Math.round(this.voltage)}% Us أقل من 85%: جذب غير مكتمل وقوس جزئي على النقاط` });
    }
    return rows;
  }

  dispose() {
    const scene = this.stage.world;
    for (const flow of this.flows) flow.dispose(scene);
    for (const flash of this.flashes) flash.dispose(scene);
    this.flows = [];
    this.flashes = [];
    super.dispose();
  }
}
