/* نواة منصة الحلال: الثوابت والحسابات والبيانات التجريبية.
   تعمل في المتصفح (window.FarmCore) وفي Node (module.exports) لتوليد البيانات. */
(function (root) {
  'use strict';

  const SPECIES = [
    { id: 'camel', name: 'إبل', unit: 'رأس', gest: 390, young: 'camel_calf' },
    { id: 'sheep', name: 'أغنام', unit: 'رأس', gest: 150, young: 'sheep_baby' },
    { id: 'goat', name: 'ماعز', unit: 'رأس', gest: 150, young: 'goat_k' },
    { id: 'cattle', name: 'أبقار', unit: 'رأس', gest: 283, young: 'cattle_calf' },
  ];

  // الفئات بمصطلحات أهل الحلال. grow: عمر الترقية بالأشهر إلى الفئة التالية حسب الجنس.
  const CATS = [
    { id: 'camel_sire', sp: 'camel', name: 'فحل', sex: 'm' },
    { id: 'camel_f', sp: 'camel', name: 'ناقة', sex: 'f', breeder: true },
    { id: 'camel_ym', sp: 'camel', name: 'قعود', sex: 'm' },
    { id: 'camel_yf', sp: 'camel', name: 'بكرة', sex: 'f' },
    { id: 'camel_calf', sp: 'camel', name: 'حوار', young: true, grow: 12, to: { m: 'camel_ym', f: 'camel_yf' } },
    { id: 'sheep_ram', sp: 'sheep', name: 'كبش', sex: 'm' },
    { id: 'sheep_ewe', sp: 'sheep', name: 'نعجة', sex: 'f', breeder: true },
    { id: 'sheep_lm', sp: 'sheep', name: 'طلي', sex: 'm' },
    { id: 'sheep_lf', sp: 'sheep', name: 'رخل', sex: 'f' },
    { id: 'sheep_baby', sp: 'sheep', name: 'رضيع', young: true, grow: 3, to: { m: 'sheep_lm', f: 'sheep_lf' } },
    { id: 'goat_buck', sp: 'goat', name: 'تيس', sex: 'm' },
    { id: 'goat_doe', sp: 'goat', name: 'عنز', sex: 'f', breeder: true },
    { id: 'goat_k', sp: 'goat', name: 'سخل / سخلة', young: true, grow: 12, to: { m: 'goat_buck', f: 'goat_doe' } },
    { id: 'cattle_bull', sp: 'cattle', name: 'ثور', sex: 'm' },
    { id: 'cattle_cow', sp: 'cattle', name: 'بقرة', sex: 'f', breeder: true },
    { id: 'cattle_calf', sp: 'cattle', name: 'عجل', young: true, grow: 15, to: { m: 'cattle_bull', f: 'cattle_cow' } },
  ];

  // سلالات شائعة في عزب الإمارات، والحقل يقبل أي سلالة أخرى.
  const BREEDS = {
    camel: ['محلي', 'مجاهيم', 'مغاتير', 'وضح', 'صفر', 'شعل', 'عمانية', 'سودانية'],
    sheep: ['نعيمي', 'محلي', 'نجدي', 'صومالي', 'عواسي', 'حري', 'سواكني'],
    goat: ['محلي', 'جبلي', 'بربري', 'شامي', 'نوبي', 'جمنا باري', 'بور'],
    cattle: ['محلي', 'هولشتاين', 'فريزيان', 'جيرسي', 'ساهيوال'],
  };
  const EMIRATES = ['أبوظبي', 'دبي', 'الشارقة', 'عجمان', 'أم القيوين', 'رأس الخيمة', 'الفجيرة'];

  const ITEM_CATS = [
    { id: 'roughage', name: 'أعلاف خشنة' },
    { id: 'conc', name: 'حبوب وأعلاف مركزة' },
    { id: 'supp', name: 'أملاح ومكملات' },
    { id: 'med', name: 'أدوية ولقاحات' },
    { id: 'supplies', name: 'مستلزمات' },
  ];

  const REPRO = ['', 'ملقحة', 'عشار', 'مرضع', 'حايل'];
  const HEALTH = ['سليم', 'تحت العلاج', 'معزول'];
  const STATUS = [
    { id: 'active', name: 'موجود' },
    { id: 'sold', name: 'مباع' },
    { id: 'dead', name: 'نافق' },
    { id: 'slaughtered', name: 'مذبوح' },
  ];

  const EVENT_KINDS = [
    { id: 'vaccine', name: 'تحصين' },
    { id: 'deworm', name: 'تجريع / مكافحة طفيليات' },
    { id: 'treat', name: 'علاج' },
    { id: 'check', name: 'فحص بيطري' },
    { id: 'weight', name: 'وزن' },
    { id: 'mating', name: 'تلقيح (ضراب)' },
    { id: 'preg', name: 'فحص حمل' },
    { id: 'birth', name: 'ولادة' },
    { id: 'wean', name: 'فطام' },
    { id: 'note', name: 'ملاحظة' },
  ];

  // برنامج تحصين استرشادي، يُعدّل حسب توصية الطبيب البيطري.
  const PROGRAM = [
    { title: 'الحمى القلاعية', kind: 'vaccine', sp: ['sheep', 'goat', 'cattle'], every: 180, item: 'm_fmd', note: 'جرعتان للمواليد بفاصل شهر ثم كل 6 أشهر' },
    { title: 'طاعون المجترات الصغيرة', kind: 'vaccine', sp: ['sheep', 'goat'], every: 365, item: 'm_ppr', note: 'من عمر 3 أشهر' },
    { title: 'جدري الأغنام والماعز', kind: 'vaccine', sp: ['sheep', 'goat'], every: 365, item: 'm_pox', note: 'سنوياً' },
    { title: 'التسمم المعوي (الإنتروتوكسيميا)', kind: 'vaccine', sp: ['sheep', 'goat'], every: 180, item: 'm_ent', note: 'قبل الولادة بشهر للأمهات' },
    { title: 'جدري الإبل', kind: 'vaccine', sp: ['camel'], every: 365, item: 'm_cpox', note: 'الحيران من عمر 6 أشهر' },
    { title: 'تجريع الطفيليات الداخلية', kind: 'deworm', sp: ['camel', 'sheep', 'goat', 'cattle'], every: 90, item: 'm_worm', note: 'كل 3 أشهر وقبل التلقيح' },
    { title: 'مكافحة القراد والجرب', kind: 'deworm', sp: ['camel', 'sheep', 'goat', 'cattle'], every: 90, item: 'm_ivm', note: 'رش أو حقن إيفرمكتين' },
  ];

  const EXP_CATS = ['أعلاف', 'أدوية وعلاج', 'معاشات الرعاة', 'كهرباء وماء', 'نقل', 'صيانة ومعدات', 'شراء حلال', 'أخرى'];
  const INC_CATS = ['بيع حلال', 'بيع حليب', 'بيع وبر وصوف', 'بيع سماد', 'أخرى'];

  // ---------- تواريخ ----------
  const pad = (n) => String(n).padStart(2, '0');
  const dstr = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const today = () => dstr(new Date());
  const parseD = (s) => { const p = String(s || '').split('-').map(Number); return new Date(p[0], (p[1] || 1) - 1, p[2] || 1); };
  const addDays = (s, n) => { const d = parseD(s); d.setDate(d.getDate() + n); return dstr(d); };
  const diffDays = (a, b) => Math.round((parseD(b) - parseD(a)) / 86400000);
  const ageMonths = (born, ref) => {
    if (!born) return null;
    const a = parseD(born), b = parseD(ref || today());
    return (b.getFullYear() - a.getFullYear()) * 12 + (b.getMonth() - a.getMonth()) - (b.getDate() < a.getDate() ? 1 : 0);
  };
  const monthKey = (s) => String(s || '').slice(0, 7);

  // ---------- أدوات ----------
  const catById = (id) => CATS.find((c) => c.id === id);
  const spById = (id) => SPECIES.find((s) => s.id === id);
  const isLive = (a) => a.status === 'active';
  const isFeed = (it) => it && it.unitKg > 0;
  const perKg = (it) => (isFeed(it) ? (Number(it.price) || 0) / it.unitKg : 0);
  const unitCost = (it) => (isFeed(it) ? perKg(it) : Number(it.price) || 0);

  // الكمية المخزنة: آخر جرد ثم الوارد ناقص المصروف والتالف.
  function stockMap(items, moves) {
    const q = {};
    items.forEach((it) => { q[it.id] = 0; });
    const sorted = moves.slice().sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : (a.ts || 0) - (b.ts || 0)));
    for (const m of sorted) {
      for (const l of m.lines || []) {
        if (!(l.item in q)) q[l.item] = 0;
        const v = Number(l.qty) || 0;
        if (m.type === 'count') q[l.item] = v;
        else if (m.type === 'in') q[l.item] += v;
        else q[l.item] -= v;
      }
    }
    return q;
  }

  // الاحتياج اليومي للقطيع الحي حسب مقادير العلف، مع زيادة العشار والمرضع والهدر.
  function needs(animals, items, cfg) {
    const rations = cfg.rations || {};
    const boost = 1 + (Number(cfg.boostPct) || 0) / 100;
    const waste = 1 + (Number(cfg.wastePct) || 0) / 100;
    const byItem = {}, byCat = {}, bySp = {};
    let heads = 0;
    const itemMap = Object.fromEntries(items.map((i) => [i.id, i]));
    for (const a of animals) {
      if (!isLive(a)) continue;
      heads++;
      const r = rations[a.cat] || {};
      const mult = (a.repro === 'عشار' || a.repro === 'مرضع') ? boost : 1;
      const c = byCat[a.cat] || (byCat[a.cat] = { heads: 0, kg: 0, cost: 0 });
      const s = bySp[a.sp] || (bySp[a.sp] = { heads: 0, kg: 0, cost: 0 });
      c.heads++; s.heads++;
      for (const id in r) {
        const kg = (Number(r[id]) || 0) * mult * waste;
        if (!kg) continue;
        const cost = kg * perKg(itemMap[id]);
        byItem[id] = (byItem[id] || 0) + kg;
        c.kg += kg; c.cost += cost; s.kg += kg; s.cost += cost;
      }
    }
    let kg = 0, cost = 0;
    for (const id in byItem) { kg += byItem[id]; cost += byItem[id] * perKg(itemMap[id]); }
    return { byItem, byCat, bySp, heads, kg, cost };
  }

  // استحقاقات الصحة: آخر سجل لكل عنوان (ولكل حيوان في العلاج الفردي).
  function dueList(events, ref) {
    const t = ref || today();
    const last = {};
    for (const e of events) {
      if (!['vaccine', 'deworm', 'treat', 'check'].includes(e.kind)) continue;
      const key = e.kind + '|' + e.title + '|' + ((e.animals && e.animals.length === 1) ? e.animals[0] : 'g');
      if (!last[key] || last[key].date < e.date || (last[key].date === e.date && (last[key].ts || 0) < (e.ts || 0))) last[key] = e;
    }
    return Object.values(last)
      .filter((e) => e.nextDue)
      .map((e) => ({ ev: e, due: e.nextDue, days: diffDays(t, e.nextDue) }))
      .sort((a, b) => a.days - b.days);
  }

  // ---------- البيانات التجريبية ----------
  function rng(seed) { let s = seed % 2147483647; if (s <= 0) s += 2147483646; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

  function makeDemo(T) {
    T = T || today();
    const R = rng(20261208);
    const pick = (arr) => arr[Math.floor(R() * arr.length)];
    const between = (a, b) => a + Math.floor(R() * (b - a + 1));
    let tsc = 1;
    const ts = (date) => parseD(date).getTime() + (tsc++);

    const config = {
      farmName: '',
      owner: '',
      emirate: '',
      area: '',
      holdingNo: '',
      currency: 'د.إ',
      species: ['camel', 'sheep', 'goat', 'cattle'],
      wastePct: 5,
      boostPct: 15,
      reorderDays: 14,
      horizon: 30,
      gest: { camel: 390, sheep: 150, goat: 150, cattle: 283 },
      rations: {
        camel_sire: { f_alfalfa: 5, f_rhodes: 3, f_barley: 3, f_dates: 0.5, f_salt: 0.05 },
        camel_f: { f_alfalfa: 4, f_rhodes: 3, f_barley: 2, f_dates: 0.5, f_salt: 0.04 },
        camel_ym: { f_alfalfa: 3, f_rhodes: 2, f_barley: 1.5, f_salt: 0.03 },
        camel_yf: { f_alfalfa: 3, f_rhodes: 2, f_barley: 1.5, f_salt: 0.03 },
        camel_calf: { f_alfalfa: 1.5, f_conc: 1, f_milk: 0.1 },
        sheep_ram: { f_alfalfa: 1.2, f_barley: 0.6, f_rhodes: 0.5, f_salt: 0.01 },
        sheep_ewe: { f_alfalfa: 1, f_barley: 0.4, f_rhodes: 0.6, f_conc: 0.2, f_salt: 0.01 },
        sheep_lm: { f_conc: 0.8, f_alfalfa: 0.5, f_barley: 0.3, f_bran: 0.1, f_corn: 0.1 },
        sheep_lf: { f_alfalfa: 0.7, f_barley: 0.3, f_conc: 0.25 },
        sheep_baby: { f_conc: 0.15, f_alfalfa: 0.1, f_milk: 0.05 },
        goat_buck: { f_alfalfa: 1, f_barley: 0.5, f_rhodes: 0.4, f_salt: 0.01 },
        goat_doe: { f_alfalfa: 0.9, f_barley: 0.35, f_rhodes: 0.4, f_conc: 0.15, f_salt: 0.01 },
        goat_k: { f_alfalfa: 0.5, f_conc: 0.3, f_barley: 0.1 },
        cattle_bull: { f_alfalfa: 6, f_rhodes: 6, f_conc: 4, f_bran: 1, f_salt: 0.05 },
        cattle_cow: { f_alfalfa: 7, f_rhodes: 5, f_conc: 6, f_bran: 1, f_corn: 1, f_salt: 0.05 },
        cattle_calf: { f_alfalfa: 1.5, f_conc: 1.5, f_milk: 0.3, f_straw: 0.5 },
      },
      market: {
        camel_sire: 28000, camel_f: 12000, camel_ym: 7500, camel_yf: 8500, camel_calf: 4500,
        sheep_ram: 2600, sheep_ewe: 1400, sheep_lm: 1150, sheep_lf: 950, sheep_baby: 500,
        goat_buck: 1500, goat_doe: 900, goat_k: 550,
        cattle_bull: 9000, cattle_cow: 7500, cattle_calf: 2800,
      },
      created: T,
    };

    const pens = [
      { id: 'p_camel', name: 'حظيرة الإبل', capacity: 25 },
      { id: 'p_naimi', name: 'حظيرة النعيمي', capacity: 60 },
      { id: 'p_fat', name: 'حظيرة التسمين', capacity: 20 },
      { id: 'p_young', name: 'حظيرة المواليد', capacity: 30 },
      { id: 'p_goat', name: 'حظيرة الماعز', capacity: 20 },
      { id: 'p_cattle', name: 'حظيرة الأبقار', capacity: 6 },
      { id: 'p_iso', name: 'حظيرة العزل', capacity: 5 },
    ];

    const items = [
      { id: 'f_barley', name: 'شعير', cat: 'conc', unit: 'كيس', unitKg: 40, price: 56, supplier: 'مؤسسة الوادي للأعلاف' },
      { id: 'f_alfalfa', name: 'جت (برسيم)', cat: 'roughage', unit: 'بالة', unitKg: 25, price: 34, supplier: 'مزارع الواحة للأعلاف' },
      { id: 'f_rhodes', name: 'رودس', cat: 'roughage', unit: 'بالة', unitKg: 20, price: 24, supplier: 'مزارع الواحة للأعلاف' },
      { id: 'f_straw', name: 'تبن', cat: 'roughage', unit: 'بالة', unitKg: 20, price: 16, supplier: 'مزارع الواحة للأعلاف' },
      { id: 'f_conc', name: 'علف مركز (مكعبات) 16%', cat: 'conc', unit: 'كيس', unitKg: 50, price: 68, supplier: 'مؤسسة الوادي للأعلاف' },
      { id: 'f_bran', name: 'نخالة (سبوس)', cat: 'conc', unit: 'كيس', unitKg: 40, price: 36, supplier: 'مؤسسة الوادي للأعلاف' },
      { id: 'f_corn', name: 'ذرة صفراء مجروشة', cat: 'conc', unit: 'كيس', unitKg: 50, price: 72, supplier: 'مؤسسة الوادي للأعلاف' },
      { id: 'f_dates', name: 'تمر علفي', cat: 'supp', unit: 'كيس', unitKg: 30, price: 40, supplier: 'سوق التمور' },
      { id: 'f_salt', name: 'أملاح معدنية (قوالب لحس)', cat: 'supp', unit: 'قالب', unitKg: 5, price: 14, supplier: 'مؤسسة الوادي للأعلاف' },
      { id: 'f_milk', name: 'بديل حليب للمواليد', cat: 'supp', unit: 'كيس', unitKg: 25, price: 185, supplier: 'صيدلية الريف البيطرية' },
      { id: 'm_fmd', name: 'لقاح الحمى القلاعية', cat: 'med', unit: 'جرعة', unitKg: 0, price: 4.5, supplier: 'صيدلية الريف البيطرية', minQty: 60 },
      { id: 'm_ppr', name: 'لقاح طاعون المجترات الصغيرة', cat: 'med', unit: 'جرعة', unitKg: 0, price: 3, supplier: 'صيدلية الريف البيطرية', minQty: 60 },
      { id: 'm_pox', name: 'لقاح جدري الأغنام والماعز', cat: 'med', unit: 'جرعة', unitKg: 0, price: 2.5, supplier: 'صيدلية الريف البيطرية', minQty: 40 },
      { id: 'm_ent', name: 'لقاح التسمم المعوي', cat: 'med', unit: 'جرعة', unitKg: 0, price: 3.5, supplier: 'صيدلية الريف البيطرية', minQty: 80 },
      { id: 'm_cpox', name: 'لقاح جدري الإبل', cat: 'med', unit: 'جرعة', unitKg: 0, price: 9, supplier: 'صيدلية الريف البيطرية', minQty: 10 },
      { id: 'm_worm', name: 'مجرع طفيليات داخلية', cat: 'med', unit: 'جرعة', unitKg: 0, price: 6, supplier: 'صيدلية الريف البيطرية', minQty: 50 },
      { id: 'm_ivm', name: 'إيفرمكتين حقن', cat: 'med', unit: 'جرعة', unitKg: 0, price: 5, supplier: 'صيدلية الريف البيطرية', minQty: 40 },
      { id: 'm_abx', name: 'مضاد حيوي أوكسي تتراسيكلين', cat: 'med', unit: 'جرعة', unitKg: 0, price: 12, supplier: 'صيدلية الريف البيطرية', minQty: 10 },
      { id: 'm_vit', name: 'فيتامينات AD3E', cat: 'med', unit: 'جرعة', unitKg: 0, price: 3, supplier: 'صيدلية الريف البيطرية', minQty: 30 },
      { id: 's_tags', name: 'أرقام أذن (وسوم)', cat: 'supplies', unit: 'حبة', unitKg: 0, price: 2, supplier: 'صيدلية الريف البيطرية', minQty: 20 },
    ];

    // ---- الحلال ----
    const animals = [];
    let n = 0;
    const tagNo = { camel: 100, sheep: 200, goat: 300, cattle: 400 };
    const pre = { camel: 'إ', sheep: 'غ', goat: 'م', cattle: 'ب' };
    function add(o) {
      n++;
      tagNo[o.sp]++;
      const a = Object.assign({
        id: 'a' + String(n).padStart(3, '0'), tag: pre[o.sp] + '-' + tagNo[o.sp], name: '', breed: BREEDS[o.sp][0],
        status: 'active', health: 'سليم', repro: '', origin: 'مولود', pen: '', weight: 0, note: '', ts: 1000 + n,
      }, o);
      if (!a.sex) a.sex = (catById(a.cat) || {}).sex || 'f';
      animals.push(a);
      return a;
    }
    const camelNames = ['الشعلا', 'الوضحاء', 'المزيونة', 'الهيلا', 'صيته', 'الغالية', 'نجلاء', 'شاهة', 'الجازي', 'مزنة', 'العنود'];
    const camelRepro = ['عشار', 'عشار', 'عشار', 'مرضع', 'عشار', 'حايل', 'مرضع', 'عشار', 'عشار', 'مرضع', 'حايل'];
    const camelDue = [12, 26, 64, 0, 110, 0, 0, 170, 240, 0, 0];
    const sire = add({ sp: 'camel', cat: 'camel_sire', name: 'شاهين', breed: 'مجاهيم', born: addDays(T, -365 * 9 - 40), weight: 640, pen: 'p_camel', origin: 'شراء', buyPrice: 26000, buyDate: addDays(T, -365 * 3) });
    const camelMoms = [];
    camelNames.forEach((nm, i) => {
      const a = add({ sp: 'camel', cat: 'camel_f', name: nm, breed: i % 4 === 3 ? 'وضح' : (i % 5 === 4 ? 'مغاتير' : 'مجاهيم'), born: addDays(T, -365 * between(5, 14) - between(0, 300)), weight: between(430, 520), pen: 'p_camel', repro: camelRepro[i], origin: i < 7 ? 'مولود' : 'شراء' });
      if (a.origin === 'شراء') { a.buyPrice = between(10, 14) * 1000; a.buyDate = addDays(T, -between(500, 1400)); }
      if (a.repro === 'عشار') { a.matedOn = addDays(T, -(config.gest.camel - camelDue[i])); a.mateSire = sire.id; }
      if (a.repro === 'مرضع') camelMoms.push(a);
    });
    add({ sp: 'camel', cat: 'camel_ym', name: 'مسفر', breed: 'مجاهيم', born: addDays(T, -365 * 3 - 80), weight: 390, pen: 'p_camel', dam: camelMoms[0].id, sire: sire.id });
    add({ sp: 'camel', cat: 'camel_ym', name: 'زعيم', breed: 'مجاهيم', born: addDays(T, -365 * 2 - 140), weight: 340, pen: 'p_camel', sire: sire.id });
    add({ sp: 'camel', cat: 'camel_yf', name: 'غلا', breed: 'مجاهيم', born: addDays(T, -365 * 2 - 30), weight: 320, pen: 'p_camel', sire: sire.id });
    const calfDays = [150, 95, 41];
    const camelCalves = camelMoms.map((m, i) => add({ sp: 'camel', cat: 'camel_calf', sex: i === 1 ? 'm' : 'f', name: ['ريم', 'حويّر', 'مها'][i], breed: m.breed, born: addDays(T, -calfDays[i]), weight: [140, 110, 70][i], pen: 'p_camel', dam: m.id, sire: sire.id }));
    camelCalves[2].health = 'تحت العلاج';
    camelMoms.forEach((m, i) => { m.lastBirth = addDays(T, -calfDays[i]); });

    // الأغنام
    const rams = [
      add({ sp: 'sheep', cat: 'sheep_ram', name: 'الأدهم', breed: 'نعيمي', born: addDays(T, -365 * 4), weight: 95, pen: 'p_naimi', origin: 'شراء', buyPrice: 3200, buyDate: addDays(T, -700) }),
      add({ sp: 'sheep', cat: 'sheep_ram', name: 'المزيون', breed: 'نجدي', born: addDays(T, -365 * 3 - 60), weight: 88, pen: 'p_naimi', origin: 'شراء', buyPrice: 2800, buyDate: addDays(T, -420) }),
    ];
    const ewes = [];
    for (let i = 0; i < 40; i++) {
      let repro = 'حايل';
      if (i < 14) repro = 'عشار'; else if (i < 22) repro = 'مرضع'; else if (i < 26) repro = 'ملقحة';
      const e = add({ sp: 'sheep', cat: 'sheep_ewe', breed: i % 5 === 0 ? 'نجدي' : 'نعيمي', born: addDays(T, -between(420, 2300)), weight: between(52, 68), pen: 'p_naimi', repro });
      if (repro === 'عشار') { e.matedOn = addDays(T, -(config.gest.sheep - [6, 11, 15, 19, 24, 33, 40, 48, 57, 66, 78, 90, 104, 118][i])); e.mateSire = rams[i % 2].id; }
      if (repro === 'ملقحة') { e.matedOn = addDays(T, -between(12, 30)); e.mateSire = rams[i % 2].id; }
      if (i % 9 === 4 && e.breed === 'نعيمي') { e.origin = 'شراء'; e.buyPrice = between(12, 16) * 100; e.buyDate = addDays(T, -between(200, 900)); }
      ewes.push(e);
    }
    ewes[20].health = 'تحت العلاج'; ewes[20].pen = 'p_iso'; ewes[20].note = 'التهاب ضرع، الجهة اليسرى';
    const sheepMoms = ewes.slice(14, 22);
    sheepMoms.forEach((m, i) => { m.lastBirth = addDays(T, -[9, 14, 22, 30, 38, 52, 64, 78][i]); });
    const babies = [];
    for (let i = 0; i < 6; i++) {
      const m = sheepMoms[i];
      babies.push(add({ sp: 'sheep', cat: 'sheep_baby', sex: i % 2 ? 'f' : 'm', breed: m.breed, born: m.lastBirth, weight: [5, 6, 8, 10, 12, 15][i], pen: 'p_young', dam: m.id, sire: rams[i % 2].id }));
    }
    for (let i = 0; i < 10; i++) add({ sp: 'sheep', cat: 'sheep_lm', breed: 'نعيمي', born: addDays(T, -between(120, 220)), weight: between(28, 42), pen: 'p_fat', sire: rams[i % 2].id, dam: ewes[24 + (i % 14)].id });
    for (let i = 0; i < 6; i++) add({ sp: 'sheep', cat: 'sheep_lf', breed: 'نعيمي', born: addDays(T, -between(130, 300)), weight: between(26, 38), pen: 'p_naimi', sire: rams[i % 2].id, dam: ewes[26 + i].id });

    // الماعز
    const buck = add({ sp: 'goat', cat: 'goat_buck', name: 'الأشهب', breed: 'محلي', born: addDays(T, -365 * 3), weight: 70, pen: 'p_goat', origin: 'شراء', buyPrice: 1800, buyDate: addDays(T, -500) });
    const does = [];
    for (let i = 0; i < 10; i++) {
      let repro = 'حايل';
      if (i < 3) repro = 'عشار'; else if (i < 5) repro = 'مرضع';
      const d = add({ sp: 'goat', cat: 'goat_doe', breed: i % 3 === 2 ? 'شامي' : 'محلي', born: addDays(T, -between(500, 2000)), weight: between(38, 52), pen: 'p_goat', repro });
      if (repro === 'عشار') { d.matedOn = addDays(T, -(config.gest.goat - [20, 45, 80][i])); d.mateSire = buck.id; }
      if (repro === 'مرضع') d.lastBirth = addDays(T, -[35, 60][i - 3]);
      does.push(d);
    }
    add({ sp: 'goat', cat: 'goat_k', sex: 'm', breed: 'محلي', born: does[3].lastBirth, weight: 9, pen: 'p_young', dam: does[3].id, sire: buck.id });
    add({ sp: 'goat', cat: 'goat_k', sex: 'f', breed: 'محلي', born: does[3].lastBirth, weight: 8, pen: 'p_young', dam: does[3].id, sire: buck.id });
    add({ sp: 'goat', cat: 'goat_k', sex: 'm', breed: 'محلي', born: does[4].lastBirth, weight: 12, pen: 'p_young', dam: does[4].id, sire: buck.id });
    add({ sp: 'goat', cat: 'goat_k', sex: 'f', breed: 'شامي', born: addDays(T, -300), weight: 24, pen: 'p_goat', sire: buck.id, note: 'جاهزة للترقية إلى عنز' });
    add({ sp: 'goat', cat: 'goat_k', sex: 'm', breed: 'محلي', born: addDays(T, -380), weight: 30, pen: 'p_goat', sire: buck.id });

    // الأبقار
    const cows = [
      add({ sp: 'cattle', cat: 'cattle_cow', name: 'حلوة', breed: 'هولشتاين', born: addDays(T, -365 * 5), weight: 560, pen: 'p_cattle', repro: 'مرضع', origin: 'شراء', buyPrice: 8000, buyDate: addDays(T, -800), lastBirth: addDays(T, -70) }),
      add({ sp: 'cattle', cat: 'cattle_cow', name: 'بيضا', breed: 'محلي', born: addDays(T, -365 * 6), weight: 410, pen: 'p_cattle', repro: 'عشار', matedOn: addDays(T, -230), mateSireName: 'ثور فريزيان من عزبة الجيران', origin: 'شراء', buyPrice: 6500, buyDate: addDays(T, -1100) }),
      add({ sp: 'cattle', cat: 'cattle_cow', name: 'نوره', breed: 'محلي', born: addDays(T, -365 * 4), weight: 390, pen: 'p_cattle', repro: 'حايل', origin: 'مولود' }),
    ];
    add({ sp: 'cattle', cat: 'cattle_calf', sex: 'm', breed: 'هولشتاين', born: cows[0].lastBirth, weight: 95, pen: 'p_cattle', dam: cows[0].id });

    // تاريخ: مباع ونافق ومذبوح
    const gone = [];
    for (let i = 0; i < 6; i++) gone.push(add({ sp: 'sheep', cat: 'sheep_lm', breed: 'نعيمي', born: addDays(T, -between(200, 260)), weight: 45, pen: 'p_fat', status: 'sold', statusDate: addDays(T, -24), salePrice: 1150 }));
    gone.push(add({ sp: 'camel', cat: 'camel_ym', name: 'صقر', breed: 'مجاهيم', born: addDays(T, -365 * 3), weight: 380, pen: 'p_camel', status: 'sold', statusDate: addDays(T, -95), salePrice: 7800 }));
    gone.push(add({ sp: 'camel', cat: 'camel_ym', name: 'نمر', breed: 'مجاهيم', born: addDays(T, -365 * 3 - 50), weight: 395, pen: 'p_camel', status: 'sold', statusDate: addDays(T, -95), salePrice: 8200 }));
    gone.push(add({ sp: 'sheep', cat: 'sheep_baby', sex: 'm', breed: 'نعيمي', born: addDays(T, -34), weight: 4, pen: 'p_young', status: 'dead', statusDate: addDays(T, -20), note: 'ضعف عند الولادة', dam: sheepMoms[3].id }));
    gone.push(add({ sp: 'sheep', cat: 'sheep_ewe', breed: 'نعيمي', born: addDays(T, -2600), weight: 50, pen: 'p_naimi', status: 'dead', statusDate: addDays(T, -63), note: 'كِبر سن' }));
    gone.push(add({ sp: 'sheep', cat: 'sheep_lm', breed: 'نعيمي', born: addDays(T, -240), weight: 44, pen: 'p_fat', status: 'slaughtered', statusDate: addDays(T, -8), note: 'ذبيحة ضيوف' }));

    // ---- الأحداث ----
    const events = [];
    let en = 0;
    function ev(o) { en++; const e = Object.assign({ id: 'ev' + String(en).padStart(3, '0'), cost: 0, note: '', ts: ts(o.date) }, o); events.push(e); return e; }
    const liveOf = (sps) => animals.filter((a) => sps.includes(a.sp) && (a.status === 'active' || a.statusDate > T)).map((a) => a.id);
    ev({ kind: 'vaccine', title: 'الحمى القلاعية', date: addDays(T, -152), nextDue: addDays(T, 28), animals: liveOf(['sheep', 'goat', 'cattle']).slice(0, 84), cost: 378, item: 'm_fmd' });
    ev({ kind: 'vaccine', title: 'طاعون المجترات الصغيرة', date: addDays(T, -342), nextDue: addDays(T, 23), animals: liveOf(['sheep', 'goat']).slice(0, 72), cost: 216, item: 'm_ppr' });
    ev({ kind: 'vaccine', title: 'التسمم المعوي (الإنتروتوكسيميا)', date: addDays(T, -184), nextDue: addDays(T, -4), animals: liveOf(['sheep', 'goat']).slice(0, 74), cost: 259, item: 'm_ent' });
    ev({ kind: 'vaccine', title: 'جدري الأغنام والماعز', date: addDays(T, -300), nextDue: addDays(T, 65), animals: liveOf(['sheep', 'goat']).slice(0, 70), cost: 175, item: 'm_pox' });
    ev({ kind: 'vaccine', title: 'جدري الإبل', date: addDays(T, -200), nextDue: addDays(T, 165), animals: liveOf(['camel']).slice(0, 17), cost: 153, item: 'm_cpox' });
    ev({ kind: 'deworm', title: 'تجريع الطفيليات الداخلية', date: addDays(T, -81), nextDue: addDays(T, 9), animals: liveOf(['camel', 'sheep', 'goat', 'cattle']), cost: 560, item: 'm_worm' });
    ev({ kind: 'deworm', title: 'مكافحة القراد والجرب', date: addDays(T, -60), nextDue: addDays(T, 30), animals: liveOf(['camel', 'sheep', 'goat', 'cattle']), cost: 470, item: 'm_ivm' });
    ev({ kind: 'treat', title: 'التهاب ضرع', date: addDays(T, -3), nextDue: addDays(T, 1), animals: [ewes[20].id], cost: 36, note: 'أوكسي تتراسيكلين 3 أيام + حلب الجهة المصابة', item: 'm_abx' });
    ev({ kind: 'treat', title: 'إسهال حوار', date: addDays(T, -2), nextDue: addDays(T, 2), animals: [camelCalves[2].id], cost: 24, note: 'محلول معالجة جفاف + مضاد حيوي' });
    ev({ kind: 'check', title: 'زيارة الطبيب البيطري', date: addDays(T, -45), nextDue: addDays(T, 45), animals: liveOf(['camel']), cost: 400, note: 'فحص عام للإبل وسحب عينات بروسيلا: سلبية' });
    ev({ kind: 'treat', title: 'عرج', date: addDays(T, -40), animals: [ewes[30].id], cost: 15, note: 'تقليم حافر وتطهير' });
    ev({ kind: 'vaccine', title: 'فيتامينات AD3E', date: addDays(T, -35), animals: liveOf(['sheep']).slice(0, 40), cost: 120, item: 'm_vit' });
    // تلقيح وفحص حمل وولادات
    animals.filter((a) => a.matedOn).forEach((a) => {
      ev({ kind: 'mating', title: 'تلقيح', date: a.matedOn, animals: [a.id], sire: a.mateSire || '', sireName: a.mateSireName || '' });
      if (a.repro === 'عشار' && diffDays(a.matedOn, T) > 45) ev({ kind: 'preg', title: 'فحص حمل', date: addDays(a.matedOn, 40), animals: [a.id], result: 'عشار', note: 'بالسونار' });
    });
    animals.filter((a) => a.dam && a.born && diffDays(a.born, T) <= 400).forEach((b) => {
      ev({ kind: 'birth', title: 'ولادة', date: b.born, animals: [b.dam], babies: [b.id], note: b.sex === 'm' ? 'مولود ذكر' : 'مولودة أنثى' });
    });
    [['camel', 'إ'], ['sheep', 'غ']].forEach(([sp]) => {
      animals.filter((a) => a.sp === sp && isLive(a)).slice(0, 4).forEach((a, i) => {
        ev({ kind: 'weight', title: 'وزن', date: addDays(T, -10 - i * 3), animals: [a.id], weight: a.weight });
      });
    });
    ev({ kind: 'wean', title: 'فطام', date: addDays(T, -18), animals: [ewes[25].id], note: 'فطام رخلتين ونقلهما لحظيرة النعيمي' });

    // ---- حركات المخزون ----
    const moves = [];
    let mn = 0;
    function mv(o) { mn++; const m = Object.assign({ id: 'mv' + String(mn).padStart(3, '0'), note: '', ts: ts(o.date) }, o); moves.push(m); return m; }
    const itemBy = Object.fromEntries(items.map((i) => [i.id, i]));
    const live = animals.filter((a) => a.status === 'active');
    const need = needs(live, items, config).byItem;
    const countDate = addDays(T, -30);
    // فواتير الأشهر السابقة (للمالية)
    for (let k = 6; k >= 2; k--) {
      const d = addDays(T, -30 * k + between(-3, 3));
      const lines = Object.keys(need).map((id) => {
        const it = itemBy[id];
        const units = Math.round((need[id] * 30 * (0.9 + R() * 0.2)) / it.unitKg);
        return { item: id, units, qty: units * it.unitKg, cost: Math.round(units * it.price * (0.95 + R() * 0.08)) };
      }).filter((l) => l.units > 0);
      mv({ type: 'in', date: d, supplier: 'مؤسسة الوادي للأعلاف', lines, note: 'توريد شهري' });
    }
    // خطة الأيام المتبقية لكل صنف اليوم
    const target = { f_barley: 7, f_alfalfa: 22, f_rhodes: 41, f_straw: 60, f_conc: 11, f_bran: 55, f_corn: 38, f_dates: 18, f_salt: 95, f_milk: 26 };
    const buys = {
      f_barley: [[-25, 0.55]], f_alfalfa: [[-25, 0.5], [-9, 0.4]], f_rhodes: [[-12, 0.9]], f_conc: [[-16, 0.5]], f_dates: [[-6, 0.7]],
    };
    const opening = [];
    const purchases = {};
    Object.keys(target).forEach((id) => {
      const it = itemBy[id];
      const daily = need[id] || 0;
      const consumed = daily * 29;
      let boughtKg = 0;
      (buys[id] || []).forEach(([day, share]) => {
        const units = Math.max(1, Math.round((consumed * share) / it.unitKg));
        boughtKg += units * it.unitKg;
        (purchases[day] || (purchases[day] = [])).push({ item: id, units, qty: units * it.unitKg, cost: Math.round(units * it.price) });
      });
      const openKg = Math.max(0, target[id] * daily + consumed - boughtKg);
      const units = Math.ceil(openKg / it.unitKg);
      opening.push({ item: id, qty: units * it.unitKg });
    });
    const medOpen = { m_fmd: 120, m_ppr: 50, m_pox: 90, m_ent: 30, m_cpox: 20, m_worm: 140, m_ivm: 95, m_abx: 14, m_vit: 60, s_tags: 45 };
    Object.keys(medOpen).forEach((id) => opening.push({ item: id, qty: medOpen[id] }));
    mv({ type: 'count', date: countDate, lines: opening, note: 'جرد بداية الفترة' });
    Object.keys(purchases).map(Number).sort((a, b) => a - b).forEach((day) => {
      mv({ type: 'in', date: addDays(T, day), supplier: day === -6 ? 'سوق التمور' : 'مؤسسة الوادي للأعلاف', lines: purchases[day], note: 'فاتورة شراء' });
    });
    mv({ type: 'in', date: addDays(T, -20), supplier: 'صيدلية الريف البيطرية', lines: [{ item: 'm_abx', units: 10, qty: 10, cost: 120 }, { item: 'm_vit', units: 40, qty: 40, cost: 120 }], note: 'أدوية' });
    // صرف العلف مسجل أسبوعياً في البيانات التجريبية (29 يوماً حتى أمس)
    [[29, 23], [22, 16], [15, 9], [8, 1]].forEach(([from, to]) => {
      const days = from - to + 1;
      const lines = Object.keys(need).map((id) => ({ item: id, qty: Math.round(need[id] * days * 10) / 10 })).filter((l) => l.qty > 0);
      mv({ type: 'out', date: addDays(T, -to), ration: true, days, lines, note: 'علف ' + days + ' أيام' });
    });
    mv({ type: 'out', date: addDays(T, -3), lines: [{ item: 'm_abx', qty: 3 }], note: 'علاج التهاب ضرع' });
    mv({ type: 'waste', date: addDays(T, -14), lines: [{ item: 'f_alfalfa', qty: 50 }], note: 'بالتين تالفة من المطر' });

    // ---- المالية (يدوي) ----
    const money = [];
    let on = 0;
    function mo(o) { on++; money.push(Object.assign({ id: 'mn' + String(on).padStart(3, '0'), note: '', ts: ts(o.date) }, o)); }
    for (let k = 5; k >= 0; k--) {
      const first = parseD(T); first.setMonth(first.getMonth() - k); first.setDate(1);
      const d = dstr(first);
      if (d > T) continue;
      mo({ kind: 'exp', cat: 'معاشات الرعاة', amount: 3600, date: d, note: 'راعيان' });
      mo({ kind: 'exp', cat: 'كهرباء وماء', amount: between(420, 680), date: addDays(d, 4) > T ? d : addDays(d, 4), note: 'فاتورة الشهر' });
      mo({ kind: 'inc', cat: 'بيع حليب', amount: between(1500, 2300), date: addDays(d, 2) > T ? d : addDays(d, 2), note: 'حليب نياق وأبقار' });
    }
    // مبيعات شهرية من الطليان والقعدان (قيود يدوية للأشهر السابقة)
    for (let k = 5; k >= 1; k--) {
      const first = parseD(T); first.setMonth(first.getMonth() - k); first.setDate(1);
      const heads = between(9, 14);
      mo({ kind: 'inc', cat: 'بيع حلال', amount: heads * between(1080, 1220), date: addDays(dstr(first), between(10, 22)), note: 'بيع ' + heads + ' طلي في سوق الحلال' });
      if (k % 2 === 1) mo({ kind: 'inc', cat: 'بيع حلال', amount: between(7, 9) * 1000, date: addDays(dstr(first), between(5, 25)), note: 'بيع قعود' });
    }
    mo({ kind: 'exp', cat: 'أدوية وعلاج', amount: 400, date: addDays(T, -45), note: 'زيارة الطبيب البيطري' });
    mo({ kind: 'exp', cat: 'نقل', amount: 350, date: addDays(T, -25), note: 'نقل شعير وجت' });
    mo({ kind: 'exp', cat: 'صيانة ومعدات', amount: 1250, date: addDays(T, -70), note: 'معالف جديدة وإصلاح شبك' });
    mo({ kind: 'exp', cat: 'شراء حلال', amount: 2800, date: addDays(T, -150), note: 'كبش نجدي' });
    mo({ kind: 'inc', cat: 'بيع سماد', amount: 900, date: addDays(T, -50), note: 'سماد عضوي' });
    mo({ kind: 'inc', cat: 'بيع وبر وصوف', amount: 450, date: addDays(T, -110), note: 'جز صوف' });
    gone.filter((a) => a.status === 'sold').forEach((a) => mo({ kind: 'inc', cat: 'بيع حلال', amount: a.salePrice, date: a.statusDate, note: 'بيع ' + (a.name || catById(a.cat).name) + ' ' + a.tag, animal: a.id }));

    return { config, pens, items, animals, events, moves, money };
  }

  const api = {
    SPECIES, CATS, BREEDS, EMIRATES, ITEM_CATS, REPRO, HEALTH, STATUS, EVENT_KINDS, PROGRAM, EXP_CATS, INC_CATS,
    dstr, today, parseD, addDays, diffDays, ageMonths, monthKey,
    catById, spById, isLive, isFeed, perKg, unitCost, stockMap, needs, dueList, makeDemo,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.FarmCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
