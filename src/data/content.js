export const PROJECT = {
  titleEn: 'Classic Control Components: Industrial Switches & Contactors',
  titleAr: 'مكونات التحكم الكلاسيكية: المفاتيح الصناعية والكونتاكتورات',
  credit: 'إعداد: م. خلود حسين | IEEE SVU',
  logo: 'assets/ieee-svu-logo.png'
};

export const SLIDES = [
  {
    id: 'title',
    num: 1,
    kicker: 'Slide 01 · Overview',
    titleEn: 'Classic Control Fundamentals: Switches & Contactors',
    titleAr: 'أساسيات التحكم الكلاسيكي: المفاتيح والكونتاكتور',
    tag: 'Interactive 3D Hardware Lab'
  },
  {
    id: 'onoff',
    num: 2,
    kicker: 'Slide 02 · Manual Switching',
    titleEn: 'On-Off Switch',
    titleAr: 'مفتاح التشغيل والإيقاف',
    tag: 'ON / OFF · 1-2 · 3-4'
  },
  {
    id: 'pushbutton',
    num: 3,
    kicker: 'Slide 03 · Momentary Switching',
    titleEn: 'Push Button Switch — START (NO) & STOP (NC)',
    titleAr: 'مفتاح الضغط اللحظي — تشغيل NO وإيقاف NC',
    tag: 'NO 13-14 · NC 21-22'
  },
  {
    id: 'selector',
    num: 4,
    kicker: 'Slide 04 · Rotary Switching',
    titleEn: 'Selector Switch (Rotary)',
    titleAr: 'مفتاح الاختيار الدوّار',
    tag: '1 · 0 · 2 — Manual / Off / Auto'
  },
  {
    id: 'keyswitch',
    num: 5,
    kicker: 'Slide 05 · Authorised Switching',
    titleEn: 'Key-Operated Switch',
    titleAr: 'مفتاح المفتاح (المُشغَّل بالمفتاح)',
    tag: 'OFF · ON · Key Retained'
  },
  {
    id: 'contactor-ext',
    num: 6,
    kicker: 'Slide 06 · Electromagnetic Switching',
    titleEn: '3D Contactor — External Anatomy, Terminals & Wiring',
    titleAr: 'الكونتاكتور: التشريح الخارجي والأطراف والتوصيل',
    tag: 'L1 L2 L3 · T1 T2 T3 · A1 A2 · 13-14 · 21-22'
  },
  {
    id: 'contactor-lab',
    num: 7,
    kicker: 'Slide 07 · Live Energization Lab',
    titleEn: '3D Contactor — Full Internal Dissection & Energization',
    titleAr: 'الكونتاكتور: التفكيك الداخلي الكامل وتوصيل الكهرباء',
    tag: 'توصيل الكهرباء · فك وتركيب · X-Ray'
  }
];

export const CONTENT = {
  onoff: {
    explanation: `<p><span class="strong">مفتاح ON/OFF</span> هو أبسط عنصر في دوائر التحكم وظيفته وصل أو فصل المسار الرئيسي <span class="tech">power path</span> يدويًا. في وضع <code>OFF</code> تكون نقاط التلامس <code>1-2</code> متباعدة فيصبح الدائرة <b>مفتوحة</b> ولا يمر أي تيار، وعند تحريك الذراع إلى <code>ON</code> تنطبق النقاط على بعضها فيتكوّن مسار ناقل كامل بين الدخل والخرج.</p>
      <p>النوع الصناعي الأشهر في اللوحات هو <code>DPST</code> (قطبان / اتجاه واحد) لأنه يفصل قطبي المرحلة معًا فيُضمن <b>عزلًا كاملًا</b> للحِمل، بينما يكفي <code>SPST</code> في دوائر التحكم منخفضة التيار. الذراع أو الـ<em>rocker</em> يعمل بآلية <b>العمل السريع</b> <span class="tech">snap-action</span>: الزنبرك الداخلي يُغلق أو يفتح النقاط بسرعة ثابتة مستقلًا عن سرعة يد المشغّل، وهذا يقلل زمن القوس الكهربائي على النقاط.</p>`,
    tip: `المفتاح المصنّف <span class="tech">AC-1</span> (حِمل مقاومي مثل السخانات والإضاءة) <b>لا يصلح</b> لقطع محرك يعمل: تيار الإقلاع <span class="tech">inrush</span> يصل إلى 6–8 أضعار التيار المقنّن، والقطع تحت هذا الحِمل المِحثّي يولّد قوسًا يلحم النقاط. للتحكم في المحركات اختر مفتاحًا مصنّفًا <span class="tech">AC-3</span> أو استخدم المفتاح كمفصل عزل <span class="tech">isolator</span> بعد أن يفتح الكونتاكتور الدائرة. فحص سريع بالمُلتيمتر: <code>1-2</code> يجب أن يعطي <span class="tech">continuity</span> في وضع <code>ON</code> فقط، والفارق المقاس على النقاط المغلقة يجب أن يكون قرب الصفر (أقل من <span class="tech">50 mΩ</span>).`,
    apps: [
      { t: 'مفتاح رئيسي للوحات التحكم والإنارة', d: 'عزل كامل للحِمل قبل الصيانة مع إمكانية القفل بقفل أمان (Lockable).' },
      { t: 'مفصل عزل للمحركات', d: 'فصل المغذّي قبل فتح غطاء اللوحة، ويُستخدم بعد توقف المحرك وليس لقطعه أثناء العمل.' },
      { t: 'دوائر التحكم low-current', d: 'تشغيل/إيقاف دوائر الإشارة والمرحلات وملفات الكونتاكتور.' },
      { t: 'أنظمة التكييف والمراوح', d: 'تحديد وضع تشغيل المشعِات والمراوح في اللوحات الفرعية.' },
      { t: 'بطاريات وUPS', d: 'مفتاح بطارية قاطع للتيار المستمر مع تصنيف DC مناسب لقدرة القطع.' }
    ],
    terminals: [
      { code: '1 — 2', desc: 'القطب الأول: الدخل ثم الخرج. متصلان (CLOSED) في وضع ON ومنفصلان في OFF.' },
      { code: '3 — 4', desc: 'القطب الثاني في مفتاح DPST. يُستخدم لقطع القطب المحايد أو المرحلة الثانية معًا.' },
      { code: 'ON / OFF', desc: 'العلامة القياسية على الواجهة: ON = نقاط مغلقة، OFF = نقاط مفتوحة ومعزولة.' }
    ],
    specs: [
      ['Standard', 'IEC/EN 60947-1 & 60947-3'],
      ['Rating', '10 A / 250 V AC (AC-1)'],
      ['Motor duty', 'Switch only if rated AC-3'],
      ['Poles', 'SPST / DPST (2-pole isolation)'],
      ['Action', 'Snap-action, maintained'],
      ['Cut-out', 'Ø22.3 mm panel, IP65 front'],
      ['Contacts', 'AgNi alloy, silver-plated brass']
    ],
    photo: { src: 'assets/on-off-switch.jpg', alt: 'Industrial ON-OFF switch', caption: 'صورة مرجعية: مفتاح ON/OFF صناعي بواجهة 22 مم وذراع إحكام الإغلاق.' },
    video: {
      id: 'kyX95sW2FmQ',
      title: 'Motor Starter ON–OFF circuit explained',
      note: 'شرح عملي لدائرة التشغيل والإيقاف ودور المفاتيح فيها.',
      search: 'https://www.youtube.com/results?search_query=on+off+switch+wiring+control+panel+tutorial'
    }
  },

  pushbutton: {
    explanation: `<p>زر الضغط <span class="tech">push button</span> عنصر <b>لحظي</b> <span class="tech">momentary</span>: النقاط تغيّر حالتها فقط أثناء الضغط، وبمجرد الإفلات يعيدها <span class="hl-copper">الزنبرك المرجعي</span> <span class="tech">return spring</span> إلى وضعها الطبيعي. لذلك لا يُستخدم للتشغيل المستمر مباشرة، بل كـ<em>أمر</em> لملف الكونتاكتور الذي يحتفظ بالتشغيل عبر نقطة قفل ذاتي.</p>
      <p><span class="strong">START – NO</span>: النقطة <code>13-14</code> مفتوحة في الوضع الطبيعي و تُغلق لحظيًا عند الضغط. <span class="strong">STOP – NC</span>: النقطة <code>21-22</code> مغلقة طبيعيًا وتُفتح عند الضغط لقطع دائرة التحكم. بلوكات النقاط تُركَّب خلف الزر بأكمام قفل، وكل بلوك يحمل ترقيمًا قياسيًّا: المشترك <code>11-12</code>،Normally Open <code>13-14</code>، Normally Closed <code>21-22</code>.</p>
      <p>في دائرة <span class="tech">start–stop with holding</span> يوضع زر START بالتوازي مع نقطة <code>NO</code> مساعدة للكونتاكتور، فإذا ضغطته مر التيار لملف <code>A1-A2</code> فينجذب الكونتاكتور وتُغلق نقطته المساعدة ويصبح التيار يدخل إليها بدل الزر بعد إفلاته — هذا هو <b>القفل الذاتي</b> <span class="tech">seal-in / latching</span>.</p>`,
    tip: `زر <code>STOP</code> يجب أن يكون دائمًا <b>NC</b> وأن يوضع في بداية سلسلة دائرة التحكم: بهذا يصبح انقطاع أي سلك أو توصيلة مفكوكة مكافئًا لأمر إيقاف — وهو مبدأ <span class="hl-red">fail-safe</span>. لو استُخدم NC كـ START فإن سلكًا مقطوعًا لن يُشغّل الجهاز فقط (عطل بسيط)، أما لو استُخدم NO كـ STOP فلن يتوقف الجهاز أبدًا. زر الطوارئ <span class="tech">E-Stop</span> يكون <span class="tech">mushroom-head</span> أحمر على خلفية صفراء بآلية <span class="tech">twist-release</span> ويُصنَّف كمحمول قسريًا <span class="tech">positively driven (forced guidance)</span> طبقًا لـ IEC 60947-5-1`,
    apps: [
      { t: 'محطة تشغيل/إيقاف محرك', d: 'START NO + STOP NC على سلسلة التحكم مع الكونتاكتور والقفل الذاتي.' },
      { t: 'إيقاف طوارئ E-Stop', d: 'NC مع توجيه قسري، يقطع ملف الكونتاكتور فورًا ولا يعتمد على برنامج.' },
      { t: 'وضع الرفس Jog / Inching', d: 'ضغط لحظي يُشغّل المحرك فقط أثناء إمساك الزر — لضبط مواضع الماكينات.' },
      { t: 'إعادة تعيين الأعطال Reset', d: 'زر NO لحظي لعزل إشارة الخطأ من المرحل أو PLC بعد إزالة السبب.' },
      { t: 'أزرار بمؤشر مضيء', d: 'نسخة مزودة بمصباح أو LED يُظهر حالة الدائرة من لوحة التشغيل.' }
    ],
    terminals: [
      { code: '11 — 12', desc: 'المشترك (Common) لبلوك النقاط — يدخل إليه تيار سلسلة التحكم.' },
      { code: '13 — 14', desc: 'بلوك NO: مفتوح طبيعيًا، يُغلق فقط أثناء الضغط (زر START).' },
      { code: '21 — 22', desc: 'بلوك NC: مغلق طبيعيًا، يفتح أثناء الضغط (زر STOP / E-Stop).' }
    ],
    specs: [
      ['Standard', 'IEC/EN 60947-5-1'],
      ['Thermal current', '10 A, 250 V AC'],
      ['Utilisation', 'AC-15: 4 A / 230 V AC'],
      ['Contacts', '1NO + 1NC, snap-action'],
      ['Mechanical life', '≥ 1,000,000 operations'],
      ['Bore', 'Ø22.5 mm, IP65 cap'],
      ['Return', 'Compression spring, 2–3 N']
    ],
    photo: { src: 'assets/push-button.jpg', alt: 'Industrial push button START STOP', caption: 'صورة مرجعية: أزرار 22 مم بقبعات حمراء/خضراء وبلوكات NO و NC خلفها.' },
    video: {
      id: 'o5FzuijyvRs',
      title: 'Push Buttons Explained: NO vs NC types & wiring',
      note: 'الفرق بين NO و NC مع الرموز ورسم التوصيل.',
      search: 'https://www.youtube.com/results?search_query=push+button+NO+NC+wiring+start+stop+contactor'
    }
  },

  selector: {
    explanation: `<p>مفتاح الاختيار الدوّار <span class="tech">selector / rotary switch</span> عنصر <b>مُحتفَظ به</b> <span class="tech">maintained</span>: يبقى في الوضع الذي أُديِر إليه حتى يُحرَّك يدويًا مرة أخرى. المقبض يدير عمودًا داخليًا تحمل كامات <span class="tech">cam discs</span> عند زوايا محددة (مثل 45° و 60°)، وكل كامة تضغط على رافع بلوك نقاط فتفتح أو تغلق دائرة عند الزاوية المقابلة.</p>
      <p>في الوضع <code>0</code> (منتصف) تكون جميع البلوكات مفتوحة، وعند <code>1</code> يُغلق البلوك الأيسر وعند <code>2</code> يُغلق البلوك الأيمن. الوصف الأشهر <code>1 – 0 – 2</code> هو <span class="strong">Manual – Off – Auto</span>: في <code>1</code> يعمل المشغّل محليًا من اللوحة، وفي <code>2</code> تُسلَّم السيطرة إلى <span class="tech">PLC</span> أو مرحل المؤقت، ويبقى <code>0</code> وضعًا محايدًا يفتح الدائرتين معًا.</p>
      <p>زاوية الفصل الواضحة والمقبِض البارز يجعلان حالة المفتاح مقروءة من بعيد، وهذا سبب تفضيله على الأزرار في دوائر تحديد <b>نمط التشغيل</b> <span class="tech">mode selection</span>.</p>`,
    tip: `لا تسمح أبدًا بأن تُغلق دائرتا <code>Manual</code> و <code>Auto</code> في نفس اللحظة: إن تغذية ملف الكونتاكتور من مصدرين (المشغّل المحلي وخرج الـPLC) معًا تعني <span class="hl-red">back-feed</span> داخل خرج الـPLC وقد تحرقه. الحل: بلوكات مختارة بحيث يفتح أحدهما قبل أن يُغلق الآخر (<span class="tech">make-before-break</span> ممنوع، استخدم <span class="tech">break-before-make</span>) مع تأكيد برمجي (interlock). كذلك دوّر المقبض إلى <code>0</code> أولًا ثم إلى الوضع المطلوب — التحويل المباشر من 1 إلى 2 يمرّ بحمولة لحظية على النقاط`,
    apps: [
      { t: 'اختيار نمط التشغيل', d: 'Manual / Off / Auto لتقسيم السيطرة بين اللوحة ونظام التحكم.' },
      { t: 'تبديل مضخات Duty–Standby', d: 'تحديد أي مضخة تعمل رئيسية والأخرى احتياطية في مجموعات الضخ.' },
      { t: 'تحديد وضع التكييف', d: 'Fan / Cool / Auto أو Low-Med-High لسرعات المراوح.' },
      { t: 'اختيار مصدر التغذية', d: 'Main / Generator أو Plant A / Plant B مع منع التشغيل المتوازي.' },
      { t: 'اختبار وصيانة', d: 'وضع Test لعزل حِمل حقيقي وتشغيل مؤشر محلي أثناء القياس.' }
    ],
    terminals: [
      { code: '11 — 12', desc: 'المشترك لبلوك A (الوضع 1).' },
      { code: '13 — 14', desc: 'نقاط NO لبلوك A: تُغلق عند التدوير إلى الوضع 1.' },
      { code: '21 — 22', desc: 'نقاط NC لبلوك B: تنفتح عند التدوير إلى الوضع 2.' },
      { code: '31 — 34', desc: 'بلوك C إضافي للتطبيقات متعددة الأوضاع (0–1–2–3).' }
    ],
    specs: [
      ['Standard', 'IEC/EN 60947-3 & 60947-5-1'],
      ['Positions', '1 – 0 – 2 (3-position, maintained)'],
      ['Cam angle', '45° / 60° per contact block'],
      ['Thermal current', '10 A / 250 V AC'],
      ['Contacts', 'Up to 6 stackable blocks'],
      ['Bore', 'Ø22.5 mm, IP54 knob'],
      ['Actuation', 'Cam + roller follower']
    ],
    photo: { src: 'assets/selector-switch.jpg', alt: 'Selector rotary switch 1-0-2', caption: 'صورة مرجعية: مفتاح اختيار 1-0-2 مع قبعة دوّارة وبلوكات نقاط قابلة للتجميع.' },
    video: {
      id: 'R81s8g5T6xk',
      title: 'Rotary Switch: How it works & how to wire it',
      note: 'آلية الكامات وترقيم الأطراف وطريقة التوصيل.',
      search: 'https://www.youtube.com/results?search_query=selector+switch+1-0-2+manual+off+auto+wiring'
    }
  },

  keyswitch: {
    explanation: `<p>مفتاح المُشغَّل بالمفتاح <span class="tech">key-operated switch</span> هو في الأصل مفتاح اختيار محكوم بأسطوانة قفل <span class="tech">lock barrel</span>: العمود الداخلي يدور فقط بالمفتاح الصحيح، وتحته كامات تُغيّر حالة بلوكات النقاط تمامًا كما في مفتاح الـ<em>selector</em>. الفرق الجوهري هو <b>التحكم في الوصول</b> <span class="tech">access control</span>: لا يستطيع أي مشغّل تغيير حالة الدائرة بلا صلاحية.</p>
      <p>الوضعان الأساسيان <code>OFF</code> و <code>ON</code> مع وضع <code>0</code> الذي يمكن فيه <b>سحب المفتاح</b> <span class="tech">key removable at 0 only</span>. في النوع <span class="tech">key-retained</span> يبقى المفتاح محبوسًا في أي وضع آخر — فتُغلَق اللوحة ويسقط المفتاح في يد المسؤول. الزنبرك الداخلي يعطي إحساسًا واضحًا بـ<em>اللقمة</em> <span class="tech">notch feel</span> عند كل وضع، والنقاط تعمل بآلية <span class="tech">snap-action</span> لتحديد حالة الدائرة بسرعة.</p>
      <p>كهربائيًا يُستخدم لتبديل سلسلة تحكم (<span class="tech">control circuit</span>) وليس لقطع قدرة: الملف الذي ينجذب بهذا المفتاح هو ملف الكونتاكتور أو مرحل متوسط، والقدرة يقطعها الكونتاكتور نفسه.</p>`,
    tip: `اختر سلوك المفتاح حسب الإجراء التشغيلي: <span class="tech">maintained</span> إذا كان الجهاز يجب أن يبقى يعمل بعد إزالة المفتاح، و<span class="tech">momentary / spring-return-to-0</span> إذا كان الأمر يحتاج إمساكًا مستمرًا (مثل وضع <em>Override</em> أو إعادة تعيين أعطال الخطوط). في تطبيقات LOTO لا يُعتبر مفتاح المفتاح عازلًا آمنًا وحده — يجب فصل مفصل عزل أو قاطع وتعليق القفل عليه، لأن المفتاح لا يعطي <span class="tech">visible break</span> موثّقًا. وسجّل أرقام المفاتيح (keying code) لتفادي مفتاح عام يفتح كل لوحات المصنع`,
    apps: [
      { t: 'تصريح تشغيل الماكينة', d: 'بدء التشغيل بمفتاح المشرف لتسجيل المسؤولية ومنع التشغيل العشوائي.' },
      { t: 'ونش ورافعة صناعية', d: 'تفعيل دائرة إذن الحركة Enable قبل أوامر الرفع.' },
      { t: 'لوحة إنذار حريق / bypass', d: 'وضع Bypass للصيانة بمفتاح لدى مسؤول السلامة فقط.' },
      { t: 'مولد وATS', d: 'اختيار Auto / Off / Manual Hand-start بمفتاح للتدخل الطارئ.' },
      { t: 'شواحن مركبات ومعدات', d: 'تشغيل نقطة شحن محددة بمفتاح لتفادي الاستخدام غير المصرّح.' }
    ],
    terminals: [
      { code: 'OFF / ON', desc: 'وضعان مستقران: OFF = النقاط مفتوحة، ON = النقاط مغلقة ويظل الملف مُغذّى.' },
      { code: '0 (Key-out)', desc: 'الوضع المحايد الوحيد الذي يمكن سحب المفتاح فيه، وكل الدوائر مفتوحة.' },
      { code: '11 — 14', desc: 'مسار بلوك NO القياسي: المشترك 11 إلى 14 عند الوضع ON.' },
      { code: '21 — 22', desc: 'بلوك NC يُفتح عند ON — يُستخدم لإلغاء قفل وضع آخر (interlock).' }
    ],
    specs: [
      ['Standard', 'IEC/EN 60947-3, 60947-5-1'],
      ['Barrel', 'Ø19 mm, 2-key set, same/different keying'],
      ['Positions', '2-position (OFF/ON) or 3-position 1-0-2'],
      ['Action', 'Maintained or spring-return'],
      ['Thermal current', '10 A / 250 V AC'],
      ['Bore', 'Ø22.5 mm, IP54 face'],
      ['Security', 'Up to 10,000 key permutations']
    ],
    photo: { src: 'assets/key-switch.jpg', alt: 'Key operated switch', caption: 'صورة مرجعية: مفتاح بمفتاح تشغيل، أسطوانة قفل، قبعة معدنية وبلوك نقاط خلفي.' },
    video: {
      id: 'qXDfCFdZ5mY',
      title: 'How-To: Key switch installation & wiring',
      note: 'التركيب في اللوحة وتوصيل بلوكات النقاط.',
      search: 'https://www.youtube.com/results?search_query=key+switch+wiring+control+panel+22mm'
    }
  },

  contactorExt: {
    explanation: `<p>الكونتاكتور <span class="tech">contactor</span> هو مفتاح كهرومغناطيسي يُشغَّل عن بُعد: دائرة تحكم صغيرة التيار تُغذّي الملف <code>A1-A2</code>، فينشأ تدفّق مغناطيسي يسحب القلب المتحرك <span class="tech">armature</span>، وهذا الحركة الميكانيكية تُغلق نقاط القدرة الرئيسية التي تمرّر تيار المحرك. لذلك يفصل التصميم بين <b>مسارين</b>: مسار القدرة <code>L1/L2/L3 → T1/T2/T3</code> ومسار التحكم <code>A1/A2</code> + النقاط المساعدة.</p>
      <p>ترقيم الأطراف قياسي حسب <span class="tech">IEC 60947</span>: الدخول <code>L1 L2 L3</code> في الأعلى والخروج <code>T1 T2 T3</code> في الأسفل (ترقيم زوجي على نفس العمود: 1/2 للعمود الأول، 3/4 للثاني، 5/6 للثالث). الملف <code>A1</code> و <code>A2</code>، والنقطة المساعدة <span class="tech">NO</span> تُرقَّم <code>13-14</code> و <span class="tech">NC</span> تُرقَّم <code>21-22</code>. الفئة <span class="tech">AC-3</span> تعني وصل وفصل محرك أقفاص سنجابية أثناء عمله، أما <span class="tech">AC-1</span> فالحِمل المقاومي.</p>
      <p>النقاط المساعدة <b>لا تُستخدم لتمرير قدرة</b>: تيارها المقنّن للحرارة أعلى من تيار الاستخدام الموصى به (عادة 10 A حراري مقابل 3–4 A فعلي في دوائر التحكم)، والهدف منها المنطق والقفل الذاتي والإشارة.</p>`,
    tip: `أشهر سببين لتعطل الكونتاكتورهما <span class="hl-blue">جهد ملف منخفض</span> و<b>عزم ربط ناقص</b>: إذا كان الجهد عند <code>A1-A2</code> أقل من 85% من الجهد المقنّن لا يكتمل جذب القلب فتظل النقاط في حالة اهتزاز وقوس جزئي يُولّد حرارة تلحم النقاط — قِس الجهد <em>تحت التحميل</em> وليس على لوحة مفكوكة. وبعد تركيب الكابل اشْدُد براغي الأطراف بعزمها الموصى به (عادة <span class="tech">2–3.5 N·m</span> لأحجام القدرة الصغيرة): التوصيلة الرخوة تسخّن وتحرق البلاستيك من الداخل قبل أن يظهر أي عطل كهربائي. ولا تنسَ أن تصاعد حرارة الملف يخفض عمره العازل: تأكد من تهوية اللوحة وعدم سدّ قنوات القوس بالأعلى`,
    apps: [
      { t: 'بادئ مباشر DOL', d: 'التركيبة الأشهر: كونتاكتور + رله حراري لبدء وإيقاف محرك أقفاص سنجابية.' },
      { t: 'بادئ نجمة/مثلث', d: 'ثلاثة كونتاكتورات (Line, Star, Delta) مع قفل ميكانيكي وكهربائي لمنع التوازي.' },
      { t: 'مجمعات مكثفات', d: 'فئة AC-6b مع مقاومات معايرة لتقليل تيار الإغلاق على المكثفات.' },
      { t: 'كونتاكتورات إنارة', d: 'أحمال مغناطيسية/فلورية بتيار مغنطة عالي يتطلب تصنيفًا خاصًا.' },
      { t: 'ضاغط وتكييف صناعي', d: 'فصل/وصل الضواغط من دائرة تحكم منخفضة الجهد مع قفل ضغط الزيت.' }
    ],
    terminals: [
      { code: 'L1 / L2 / L3', desc: 'أطراف القدرة الداخلة (Line): من القاطع أو المغذّي ثلاثي الطور إلى نقاط التلامس الثابتة.' },
      { code: 'T1 / T2 / T3', desc: 'أطراف القدرة الخارجة (Load): إلى الرله الحراري ثم المحرك. نفس الرقم مع L يعني نفس العمود.' },
      { code: 'A1 / A2', desc: 'ملف المغنطة Coil — بجهد التحكم (24 V / 110 V / 230 V AC أو DC). هو أمر التشغيل.' },
      { code: '13 — 14', desc: 'نقطة مساعدة NO: تفتح سلسلة القفل الذاتي عند التغذية وتُغلقها بعد جذب الكونتاكتور.' },
      { code: '21 — 22', desc: 'نقطة مساعدة NC: تُستخدم في قفل وضع معاكس (مثلاً مثلث/نجمة) أو إيقاف طارئ.' }
    ],
    specs: [
      ['Standard', 'IEC/EN 60947-4-1, UL 60947-4'],
      ['Category', 'AC-3: 9 A / 400 V (7.5 kW motor)'],
      ['Poles', '3-pole main + 1NO + 1NC aux'],
      ['Coil supply', '220–230 V AC, 50 Hz'],
      ['Pickup / holding', '65 VA / 8 VA'],
      ['Operate voltage', '≥ 85% Us pull-in, 20–75% Us drop-out'],
      ['Timing', 'Pick-up 15–30 ms, bounce ≤ 3 ms']
    ],
    photo: { src: 'assets/contactor.jpg', alt: 'Three pole AC contactor', caption: 'صورة مرجعية: كونتاكتور ثلاثي الأقطاب بأطراف L/T وبلاوك نقاط مساعدة على الجانب.' },
    video: {
      id: 'QHMgSogaT7E',
      title: 'How to wire a contactor — working principle',
      note: 'التوصيل الحقيقي لأطراف القدرة والتحكم خطوة بخطوة.',
      search: 'https://www.youtube.com/results?search_query=how+to+wire+a+contactor+A1+A2+L1+T1+tutorial'
    }
  },

  contactorLab: {
    explanation: `<p>عند تغذية <code>A1-A2</code> يمر التيار في الملف النحاسي فينشأ قوة دافعة مغناطيسية <span class="tech">MMF = N·I</span>. التدفّق يسير في مسار مغناطيسي مكدّس من رقائق السيليكون <span class="tech">E-I laminated core</span>، ويجد في مواجهته <span class="hl-copper">فجوة هوائية</span> <span class="tech">air gap</span> يفصل القلب الثابت عن القلب المتحرك. قوة الجذب تقريبًا:</p>
      <p class="tech" style="text-align:center; color:#0f172a; font-weight:700;">F ≈ (N·I)² · μ₀ · A / (2 · g²)</p>
      <p>القوة تتناسب عكسيًا مع <b>مربع</b> الفجوة: عندما تكون الفجوة كبيرة (الكونتاكتور مفتوح) تكون القوة ضعيفة وتيار الإقلاع كبير، وبمجرد أن يقترب القلب المتحرك تتضاعف القوة بشدة فيُغلق بالكامل. هنا يعمل <span class="tech">shading / splitting ring</span> حلقة نحاسية صغيرة على وجه القلب على إزاحة الطور المغناطيسي حتى لا يسقط التدفّق عند مرور جهد الـAC باللحظة الصفرية — وبهذا يختفي الأزيز والاهتزاز.</p>
      <p>الحركة تنتقل عبر جسر عزل إلى <span class="strong">جسر النقاط المتحركة</span>: ضغط الزنبرك المرجعي للأسفل يُغلق <code>L1-T1</code>, <code>L2-T2</code>, <code>L3-T3</code> ويضغط نقاط المساعدة <code>13-14</code> فتنغلق و <code>21-22</code> فتنفتح. عند فصل <code>A1-A2</code> يتلاشى المجال، فيدفع <b>الزنبرك المرجعي</b> القلب المتحرك والأجزاء إلى وضعها الأصلي فتُفتح النقاط بقوة الزنبرك وسرعة <span class="tech">snap</span> ويُمتط القوس داخل <span class="strong">مطفئ الشرارة</span> <span class="tech">arc chute</span> حيث تُقسَّم الشرارة إلى أقصر وتُبَرَّد بالصفائح.</p>`,
    tip: `ثلاثة أخطاء ميدانية تُفسد هذا الميكانيكا: <b>1)</b> صنفرة أو تقليل فجوة الهواء — الفجوة محسوبة لضمان فتح مؤكد وفصل كافٍ، وأي تقليل فيها قد يمنع الارتداد الكامل ويُبقي النقاط شبه ملتصقة. <b>2)</b> الاستمرار مع نقاط ملحومة: اللحام يعني فقدان المسافة وارتفاع مقاومة التلامس؛ استبدل مجموعة النقاط أو الكونتاكتور كاملًا ولا تحاول فكّ اللحام بمبرد. <b>3)</b> تجاهل قياس مقاومة التلامس: قِسها بأوهم-متر (ميكرو-أوميتر)، وأي انحراف من بضع مئات <span class="tech">µΩ</span> إلى أرقام أعلى يشير إلى نقاط متآكلة أو توصيلة رخوة. وأخيرًا: الكونتاكتور المشغَّل بمفتاح ON/OFF على الملف مباشرة يتحمّل تيار الإقلاع كهربائيًا وليس ميكانيكيًا — استخدم دائمًا دائرة تحكم مناسبة مع رله حراري للحماية من التحميل الزائد`,
    apps: [
      { t: 'تحليل أعطال الاهتزاز (Hum)', d: 'ملف بجهد ناقص أو وجه القلب متسخ بمسار طلاء/غبار يمنعه من الإغلاق الكامل — نظّف الوجه ولا تُسمّره.' },
      { t: 'صيانة دورية للنقاط', d: 'فحص تباعد النقاط (Contact gap) والضغط الزنبركي قبل موسم الأحمال.' },
      { t: 'تصميم لوحات التحكم', d: 'اختيار تيار الملف ومعايرة زمن الفصل مع حماية القوس ومنع تداخل دوائر التحكم.' },
      { t: 'تحليل أعطال الإيقاف المفاجئ', d: 'تسلسل التشغيل مع منحنيات الحمل AC-3/AC-4 وقدرة القطع الفعلية عند الفصل تحت التيار.' },
      { t: 'تدريب وتشغيل', d: 'عرض مرئي لتسلسل الأحداث من أمر التشغيل إلى دوران المحرك في أقل من 30 ms.' }
    ],
    terminals: [
      { code: 'A1 — A2', desc: 'بداية التغذية: الملف يتحوّل إلى مغناطيس ويبدأ التسلسل الميكانيكي بالكامل.' },
      { code: 'L1 → T1', desc: 'العمود الأول: ثلاث نقاط متحركة تنطبق على ثلاث نقاط ثابتة موصولة بقضبان نحاسية.' },
      { code: '13 — 14', desc: 'NO مساعدة: تنغلق في نهاية حركة الجذب — تُستعمل لقفل الأمر.' },
      { code: '21 — 22', desc: 'NC مساعدة: تُفتح مع نفس الحركة — تُستعمل لمنع التشغيل المعاكس.' }
    ],
    specs: [
      ['Air gap (open)', '≈ 1.0 – 1.5 mm'],
      ['Contact gap', '≈ 3 – 5 mm per pole'],
      ['Magnetic circuit', 'E-I laminated Si-steel, shading ring'],
      ['Arc chute', 'De-ion plates, top-mounted, removable'],
      ['Coil temp rise', 'Class F (155 °C) insulation'],
      ['Bounce time', '≤ 3 ms on make'],
      ['Spring force', 'Returns armature in 5 – 20 ms']
    ],
    photo: { src: 'assets/contactor-cutaway.jpg', alt: 'Contactor internal cut-away', caption: 'صورة مرجعية: مقطع داخلي يوضح الملف، القلب المتحرك، الزنبرك ومطفئ الشرارة.' },
    video: {
      id: '6VhlymyjHQw',
      title: 'Electrical magnetic contactor — parts inside',
      note: 'تشريح داخلي للأجزاء ودور كل منها أثناء الجذب.',
      search: 'https://www.youtube.com/results?search_query=contactor+internal+parts+armature+coil+arc+chute+explainer'
    }
  }
};

export const OVERVIEW = {
  intro: `<p>هذا العرض التفاعلي يعرض <span class="strong">أربعة مفاتيح صناعية</span> و<span class="strong">كونتاكتور ثلاثي الأقطاب</span> كنماذج ثلاثية الأبعاد حقيقية يمكن <b>فكّها وتركيبها وتشغيلها</b>. كل شريحة تعرض المكوّن من الداخل والخارج، وأطرافه المرقّمة بالاصطلاح العالمي <span class="tech">IEC</span>، مع الشرح الهندسي بالعربية والتطبيقات الميدانية و<em>Pro Tip</em> من واقع الصيانة.</p>`,
  promise: [
    { t: 'فكّ وتركيب حقيقي', d: 'محرّك فكّ على المحاور الميكانيكية الصحيحة، منزلق فصل، ونقر على أي جزء لعرض دوره وحالته اللحظية.' },
    { t: 'تشغيل حيّ', d: 'حالة النقاط، الملف، القلب المتحرك، الزنبرك وتيار المسار كلها تتحرك وتُقرأ أمامك لحظة بلحظة.' },
    { t: 'أطراف بالمعيار', d: 'كل العلامات بالإنجليزية كما ستجدها على الجهاز: ON/OFF · 1-2 · 13-14 · 21-22 · L1/L2/L3 · T1/T2/T3 · A1/A2 · AC-3.' }
  ],
  legend: [
    { c: '#0284c7', t: 'مسار التحكم / الملف' },
    { c: '#d97706', t: 'نحاس — ملفات وقضبان' },
    { c: '#16a34a', t: 'نقطة مغلقة / تيار نشط' },
    { c: '#dc2626', t: 'نقطة مفتوحة / خطر' },
    { c: '#64748b', t: 'هيكل معدني وعزل' }
  ],
  glossary: [
    { code: 'NO', desc: 'Normally Open — مفتوحة في الوضع الطبيعي وتُغلق بالأمر.' },
    { code: 'NC', desc: 'Normally Closed — مغلقة طبيعيًا وتُفتح بالأمر.' },
    { code: '1-2 / 3-4', desc: 'ترقيم أقطاب المفتاح اليدوي: 1 دخل، 2 خرج.' },
    { code: '13-14 / 21-22', desc: 'ترقيم النقاط المساعدة: NO ثم NC.' },
    { code: 'L / T', desc: 'Line = الدخل، Load/Load terminal = الخرج للحِمل.' },
    { code: 'A1 / A2', desc: 'طرفا ملف المغنطة في الكونتاكتور.' },
    { code: 'AC-3', desc: 'فئة استخدام: وصل وفصل محرك أقفاص أثناء التشغيل.' },
    { code: 'MMF', desc: 'القوة الدافعة المغناطيسية = عدد اللفات × التيار.' }
  ]
};
