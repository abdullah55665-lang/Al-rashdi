/* منصة الحلال: الواجهة والتخزين. */
(() => {
  'use strict';
  const C = window.FarmCore;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = (v) => { const n = parseFloat(String(v ?? '').replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const nf = (n, d = 0) => (Number.isFinite(+n) ? (+n).toLocaleString('en-US', { maximumFractionDigits: d }) : '—');
  const kg = (n) => { n = +n || 0; return '<span class="nw">' + nf(n, Math.abs(n) < 10 ? 2 : Math.abs(n) < 100 ? 1 : 0) + ' كجم</span>'; };
  const kgT = (n) => { n = +n || 0; return nf(n, Math.abs(n) < 10 ? 2 : Math.abs(n) < 100 ? 1 : 0) + ' كجم'; };
  const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const ic = (n) => '<svg class="i" aria-hidden="true"><use href="#i-' + n + '"/></svg>';
  const glyph = (sp, cls) => '<svg class="' + (cls || '') + '" viewBox="0 0 32 24" aria-hidden="true"><use href="#g-' + sp + '"/></svg>';

  // ---------- تواريخ ----------
  const fD = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short' });
  const fDY = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', { day: 'numeric', month: 'short', year: 'numeric' });
  const fM = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', { month: 'long', year: 'numeric' });
  const fMs = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', { month: 'short' });
  const fFull = new Intl.DateTimeFormat('ar-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  let fH = null;
  try { fH = new Intl.DateTimeFormat('ar-AE-u-ca-islamic-umalqura-nu-latn', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { fH = null; }
  const dd = (s) => (s ? '<span class="nw">' + fD.format(C.parseD(s)) + '</span>' : '—');
  const todayLong = () => { const n = new Date(); return fFull.format(n) + (fH ? ' · ' + fH.format(n) : ''); };
  const ddy = (s) => (s ? '<span class="nw">' + fDY.format(C.parseD(s)) + '</span>' : '—');
  const ddyT = (s) => (s ? fDY.format(C.parseD(s)) : '');
  const monthName = (mk) => fM.format(C.parseD(mk + '-01'));
  const daysW = (n) => { n = Math.abs(Math.round(n)); return n === 0 ? 'أقل من يوم' : n === 1 ? 'يوم' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يوماً'; };
  const rel = (days) => (days === 0 ? 'اليوم' : days === 1 ? 'غداً' : days === -1 ? 'أمس' : days > 0 ? 'بعد ' + daysW(days) : 'منذ ' + daysW(days));
  function ageTxt(born) {
    if (!born) return '—';
    const days = C.diffDays(born, C.today());
    if (days < 31) return daysW(days);
    const m = C.ageMonths(born);
    if (m < 12) return m === 1 ? 'شهر' : m === 2 ? 'شهرين' : m <= 10 ? m + ' أشهر' : m + ' شهراً';
    const y = Math.floor(m / 12), r = m % 12;
    const ys = y === 1 ? 'سنة' : y === 2 ? 'سنتين' : y <= 10 ? y + ' سنوات' : y + ' سنة';
    return r ? ys + ' و' + (r === 1 ? 'شهر' : r === 2 ? 'شهرين' : r + ' أشهر') : ys;
  }

  // ---------- الحالة ----------
  const COLS = ['animals', 'items', 'moves', 'events', 'money', 'pens'];
  const S = { animals: [], items: [], moves: [], events: [], money: [], pens: [], config: null };
  const DEMO_CFG = C.makeDemo(C.today()).config;
  const Store = { mode: 'boot', db: null, loaded: {}, slow: false, err: null, readonly: false };
  const LS_KEY = 'halal-farm-v1';
  const THEME_KEY = 'halal-theme';
  let theme = 'auto';
  try { theme = localStorage.getItem(THEME_KEY) || 'auto'; } catch (e) { theme = 'auto'; }
  function setTheme(t) {
    theme = ['light', 'dark'].includes(t) ? t : 'auto';
    const r = document.documentElement;
    if (theme === 'auto') delete r.dataset.theme; else r.dataset.theme = theme;
    try { localStorage.setItem(THEME_KEY, theme); } catch (e) { /* التخزين غير متاح */ }
  }
  setTheme(theme);
  const GROUPS = [
    { id: 'daily', name: 'التشغيل اليومي' },
    { id: 'care', name: 'الرعاية البيطرية' },
    { id: 'admin', name: 'الإدارة' },
  ];
  const ROUTES = [
    { id: 'home', name: 'لوحة المتابعة', short: 'الرئيسية', ic: 'home', grp: 'daily' },
    { id: 'herd', name: 'سجل الحلال', short: 'الحلال', ic: 'herd', grp: 'daily' },
    { id: 'feed', name: 'الأعلاف والاحتياج', short: 'الأعلاف', ic: 'wheat', grp: 'daily' },
    { id: 'stock', name: 'المخزون', ic: 'box', grp: 'daily' },
    { id: 'health', name: 'الصحة والتحصين', short: 'الصحة', ic: 'health', grp: 'care' },
    { id: 'breeding', name: 'التكاثر والمواليد', short: 'التكاثر', ic: 'heart', grp: 'care' },
    { id: 'money', name: 'المالية', ic: 'coins', grp: 'admin' },
    { id: 'reports', name: 'التقارير', ic: 'doc', grp: 'admin' },
    { id: 'setup', name: 'الإعدادات', ic: 'gear', grp: 'admin' },
  ];
  const UI = {
    route: 'home',
    herd: { q: '', sp: '', cat: '', pen: '', st: 'active' },
    horizon: null,
    moveType: '',
    evKind: '',
    month: C.today().slice(0, 7),
    repMonth: C.today().slice(0, 7),
    anim: true,
  };

  function cfg() {
    const c = Object.assign({}, DEMO_CFG, S.config || {});
    c.rations = Object.assign({}, S.config ? {} : DEMO_CFG.rations, (S.config && S.config.rations) || {});
    c.market = Object.assign({}, (S.config && S.config.market) || (S.config ? {} : DEMO_CFG.market));
    c.gest = Object.assign({}, DEMO_CFG.gest, (S.config && S.config.gest) || {});
    return c;
  }
  const cur = () => cfg().currency || 'د.إ';
  const sn = (n, d) => (n < 0 ? '\u2066\u2212' + nf(-n, d) + '\u2069' : nf(n, d));
  const mon = (n, d = 0) => '<span class="nw">' + sn(+n || 0, d) + ' ' + esc(cur()) + '</span>';
  const monT = (n, d = 0) => sn(+n || 0, d) + ' ' + cur();
  const PLATFORM = 'منصة الحلال';
  const farmLabel = (c) => { const n = String((c && c.farmName) || '').trim(); return n && n !== PLATFORM ? n : ''; };
  // الأنواع الظاهرة: المختارة في الإعدادات، وأي نوع فيه حلال موجود حتى لو أُلغي اختياره.
  function spOn(D) {
    const en = Array.isArray(D.c.species) && D.c.species.length ? D.c.species : C.SPECIES.map((s) => s.id);
    return C.SPECIES.filter((s) => en.includes(s.id) || D.live.some((a) => a.sp === s.id));
  }

  // ---------- التخزين ----------
  const clean = (o) => JSON.parse(JSON.stringify(o));
  const chains = {};
  function put(col, obj) {
    obj = clean(obj);
    if (Store.mode === 'db') {
      const path = col + '/' + obj.id;
      const run = () => Store.db.collection(col).doc(obj.id).set(obj);
      const p = (chains[path] || Promise.resolve()).then(run, run);
      chains[path] = p.catch(() => {});
      return p.catch((e) => { writeFail(e); throw e; });
    }
    const arr = S[col];
    const i = arr.findIndex((x) => x.id === obj.id);
    if (i >= 0) arr[i] = obj; else arr.push(obj);
    saveLocal(); schedule();
    return Promise.resolve();
  }
  function del(col, id) {
    if (Store.mode === 'db') {
      const path = col + '/' + id;
      const run = () => Store.db.collection(col).doc(id).delete();
      const p = (chains[path] || Promise.resolve()).then(run, run);
      chains[path] = p.catch(() => {});
      return p.catch((e) => { writeFail(e); throw e; });
    }
    S[col] = S[col].filter((x) => x.id !== id);
    saveLocal(); schedule();
    return Promise.resolve();
  }
  function putCfg(c) {
    const body = clean(c);
    if (Store.mode === 'db') {
      const run = () => Store.db.doc('config/main').set(body);
      const p = (chains.cfg || Promise.resolve()).then(run, run);
      chains.cfg = p.catch(() => {});
      return p.catch((e) => { writeFail(e); throw e; });
    }
    S.config = body; saveLocal(); schedule();
    return Promise.resolve();
  }
  function writeFail(e) {
    const code = (e && e.code) || 'unavailable';
    if (code === 'invalid_argument') { if (!Store.readonly) { Store.readonly = true; schedule(); } toast('لا تملك صلاحية التعديل على هذه البيانات: المنصة للعرض فقط'); }
    else if (code === 'quota_exceeded') toast('امتلأت سعة قاعدة البيانات. احذف سجلات قديمة ثم أعد المحاولة');
    else toast('تعذر الحفظ الآن، تحقق من الاتصال ثم أعد المحاولة');
  }
  function saveLocal() {
    if (Store.mode !== 'local') return;
    try { const o = { config: S.config }; COLS.forEach((c) => { o[c] = S[c]; }); localStorage.setItem(LS_KEY, JSON.stringify(o)); } catch (e) { /* التخزين غير متاح */ }
  }
  const allLoaded = () => COLS.every((c) => Store.loaded[c]) && Store.loaded.config;

  function startDb(db) {
    Store.mode = 'db'; Store.db = db; Store.loaded = {};
    const timer = setTimeout(() => { if (!allLoaded()) { Store.slow = true; schedule(); } }, 10000);
    const done = () => { if (allLoaded()) { clearTimeout(timer); Store.slow = false; } schedule(); };
    COLS.forEach((c) => {
      db.collection(c).onSnapshot((snap) => {
        S[c] = snap.docs.map((d) => Object.assign({}, d.data(), { id: d.id }));
        if (!snap.metadata.fromCache) Store.loaded[c] = true;
        done();
      }, (err) => { Store.err = err && err.code; Store.loaded[c] = true; done(); });
    });
    db.doc('config/main').onSnapshot((snap) => {
      S.config = snap.exists ? Object.assign({}, snap.data()) : null;
      if (!snap.metadata.fromCache) Store.loaded.config = true;
      done();
    }, (err) => { Store.err = err && err.code; Store.loaded.config = true; done(); });
  }
  // البيانات القديمة كانت تحفظ فحل التلقيح في خانة الأب: يُنقل إذا طابق سجل التلقيح نفسه
  function splitMateSire(d) {
    (d.animals || []).forEach((a) => {
      if (a.mateSire !== undefined || a.mateSireName !== undefined || !a.matedOn || !a.sire) return;
      if ((d.events || []).some((e) => e.kind === 'mating' && e.date === a.matedOn && (e.animals || []).includes(a.id) && e.sire === a.sire)) { a.mateSire = a.sire; a.sire = ''; }
    });
  }
  function startLocal() {
    Store.mode = 'local';
    let data = null;
    try { data = JSON.parse(localStorage.getItem(LS_KEY) || 'null'); } catch (e) { data = null; }
    if (!data || !Array.isArray(data.animals)) data = C.makeDemo(C.today());
    splitMateSire(data);
    COLS.forEach((c) => { S[c] = Array.isArray(data[c]) ? data[c] : []; Store.loaded[c] = true; });
    S.config = data.config || null; Store.loaded.config = true;
    saveLocal(); schedule();
  }
  async function boot() {
    readHash();
    render();
    const cl = window.claude;
    let db = null;
    if (cl && typeof cl.use === 'function') {
      const usePromise = cl.use('db').catch(() => null);
      db = await Promise.race([usePromise, new Promise((r) => setTimeout(() => r('wait'), 9000))]);
      if (db === 'wait') {
        startLocal();
        usePromise.then((d) => { if (d) { Store.lateDb = d; schedule(); } });
        return;
      }
    }
    if (db) { startDb(db); roCheck(cl); } else startLocal();
  }
  // من يملك العرض فقط يرى المنصة بلا أزرار تعديل. إن لم يُعرف ذلك مسبقاً فأول حفظ مرفوض يكشفه.
  async function roCheck(cl) {
    try {
      const u = await cl.use('user');
      if (!u || typeof u.can !== 'function') return;
      if ((await u.can('data.write')) === false) { Store.readonly = true; schedule(); }
    } catch (e) { /* غير معروف: يقرره أول حفظ */ }
  }

  // ---------- مشتقات ----------
  function derive() {
    const c = cfg();
    const t = C.today();
    const live = S.animals.filter(C.isLive);
    const items = S.items.slice().sort((a, b) => C.ITEM_CATS.findIndex((x) => x.id === a.cat) - C.ITEM_CATS.findIndex((x) => x.id === b.cat) || String(a.name).localeCompare(String(b.name), 'ar'));
    const itemMap = Object.fromEntries(items.map((i) => [i.id, i]));
    const stock = C.stockMap(items, S.moves);
    const need = C.needs(S.animals, items, c);
    const pens = Object.fromEntries(S.pens.map((p) => [p.id, p]));
    const amap = Object.fromEntries(S.animals.map((a) => [a.id, a]));
    const daysLeft = (id) => { const n = need.byItem[id] || 0; return n > 0 ? Math.max(0, stock[id] || 0) / n : Infinity; };
    const value = live.reduce((s, a) => s + (num(c.market[a.cat]) || 0), 0);
    return { c, t, live, items, itemMap, stock, need, pens, amap, daysLeft, value };
  }
  const catName = (id) => (C.catById(id) || {}).name || '—';
  const spName = (id) => (C.spById(id) || {}).name || '—';
  const penName = (D, id) => (D.pens[id] ? D.pens[id].name : '—');
  const aLabel = (a) => (a ? '<bdi class="tag">' + esc(a.tag) + '</bdi>' + (a.name ? ' ' + esc(a.name) : '') : '—');
  const aText = (a) => (a ? a.tag + (a.name ? ' ' + a.name : '') : '');
  const unitsOf = (it, qty) => (C.isFeed(it) ? qty / it.unitKg : qty);
  function qtyTxt(it, qty) {
    if (!it) return nf(qty, 1);
    if (C.isFeed(it)) return kg(qty) + ' <small class="nw">≈ ' + nf(qty / it.unitKg, 1) + ' ' + esc(it.unit) + '</small>';
    return '<span class="nw">' + nf(qty, 1) + ' ' + esc(it.unit) + '</span>';
  }
  function stockState(D, it) {
    const q = D.stock[it.id] || 0;
    if (C.isFeed(it)) {
      const n = D.need.byItem[it.id] || 0;
      if (!n) return q > 0 ? { k: 'line', t: 'غير مستخدم' } : { k: 'line', t: '—' };
      const d = q / n;
      if (q <= 0) return { k: 'red', t: 'نافد' };
      if (d < Math.min(7, D.c.reorderDays)) return { k: 'red', t: 'حرج' };
      if (d < D.c.reorderDays) return { k: 'tan', t: 'اطلب الآن' };
      return { k: 'green', t: 'كافٍ' };
    }
    if (q <= 0) return { k: 'red', t: 'نافد' };
    if (it.minQty && q < it.minQty) return { k: 'tan', t: 'منخفض' };
    return { k: 'green', t: 'كافٍ' };
  }
  function lastRationDate() {
    let d = '';
    for (const m of S.moves) if (m.type === 'out' && m.ration && m.date > d) d = m.date;
    if (!d) for (const m of S.moves) if (m.type === 'out' && /^(عليقة|علف)\s/.test(m.note || '') && m.date > d) d = m.date;
    return d;
  }
  function pregnant(D) {
    return D.live.filter((a) => a.repro === 'عشار' && a.matedOn).map((a) => {
      const g = num(D.c.gest[a.sp]) || C.spById(a.sp).gest;
      const due = C.addDays(a.matedOn, g);
      return { a, due, days: C.diffDays(D.t, due), pct: Math.min(100, Math.max(0, (C.diffDays(a.matedOn, D.t) / g) * 100)) };
    }).sort((x, y) => x.days - y.days);
  }
  const PREG_CHECK = { camel: 60, sheep: 35, goat: 35, cattle: 45 };
  const WEAN = { camel: 365, sheep: 90, goat: 90, cattle: 180 };
  function growCandidates(D) {
    return D.live.filter((a) => { const c = C.catById(a.cat); return c && c.young && c.grow && C.ageMonths(a.born) >= c.grow; });
  }
  function nextTag(sp) {
    const pre = { camel: 'إ', sheep: 'غ', goat: 'م', cattle: 'ب' }[sp] || 'ح';
    let max = { camel: 100, sheep: 200, goat: 300, cattle: 400 }[sp] || 0;
    S.animals.forEach((a) => { if (a.sp === sp) { const m = String(a.tag).match(/(\d+)\s*$/); if (m) max = Math.max(max, +m[1]); } });
    return pre + '-' + (max + 1);
  }

  function alerts(D) {
    const out = [];
    D.items.filter(C.isFeed).forEach((it) => {
      const n = D.need.byItem[it.id] || 0;
      if (!n) return;
      const days = D.daysLeft(it.id);
      if (days < D.c.reorderDays) {
        const buyKg = Math.max(0, n * D.c.horizon - (D.stock[it.id] || 0));
        const units = Math.ceil(buyKg / it.unitKg);
        out.push({ lvl: days < 7 ? 'bad' : 'warn', w: days, t: esc(it.name) + ' يكفي ' + daysW(Math.floor(days)) + ' فقط', s: 'اطلب ' + nf(units) + ' ' + esc(it.unit) + ' (' + mon(units * it.price) + ') لتغطية ' + daysW(D.c.horizon), act: 'buy', id: it.id, b: 'شراء' });
      }
    });
    D.items.filter((i) => !C.isFeed(i) && i.minQty).forEach((it) => {
      const q = D.stock[it.id] || 0;
      if (q < it.minQty) out.push({ lvl: q <= 0 ? 'bad' : 'warn', w: 20, t: esc(it.name) + ': المتبقي ' + nf(q) + ' ' + esc(it.unit), s: 'الحد الأدنى ' + nf(it.minQty) + ' ' + esc(it.unit), act: 'buy', id: it.id, b: 'شراء' });
    });
    const lr = lastRationDate();
    const miss = lr ? C.diffDays(lr, D.t) : 1;
    if (miss >= 1 && D.live.length) out.push({ lvl: miss > 2 ? 'warn' : 'ok', w: 15, t: miss === 1 ? 'لم يُسجّل علف اليوم بعد' : 'لم يُسجّل صرف العلف منذ ' + daysW(miss - 1), s: 'الصرف اليومي ' + kg(D.need.kg) + ' لـ ' + nf(D.live.length) + ' رأس', act: 'ration', b: 'تسجيل' });
    C.dueList(S.events, D.t).forEach((d) => {
      if (d.days > 14) return;
      const n = (d.ev.animals || []).length;
      out.push({ lvl: d.days < 0 ? 'bad' : 'warn', w: d.days, t: esc(d.ev.title) + (d.days < 0 ? ' متأخر ' + daysW(-d.days) : ' مستحق ' + rel(d.days)), s: esc(groupTxt(D, d.ev.animals || [])) + (n > 1 ? '' : ''), act: 'evdue', id: d.ev.id, b: 'تسجيل' });
    });
    pregnant(D).filter((p) => p.days <= 21).forEach((p) => {
      out.push({ lvl: p.days < 0 ? 'bad' : 'warn', w: p.days + 5, t: 'ولادة متوقعة ' + rel(p.days) + ': ' + esc(catName(p.a.cat)) + ' ' + aLabel(p.a), s: 'التلقيح ' + ddyT(p.a.matedOn), act: 'birth', id: p.a.id, b: 'تسجيل ولادة' });
    });
    D.live.filter((a) => a.repro === 'ملقحة' && a.matedOn && C.diffDays(a.matedOn, D.t) >= (PREG_CHECK[a.sp] || 40)).slice(0, 3).forEach((a) => {
      out.push({ lvl: 'ok', w: 30, t: 'فحص حمل مستحق: ' + aLabel(a), s: 'ملقحة منذ ' + daysW(C.diffDays(a.matedOn, D.t)), act: 'preg', id: a.id, b: 'فحص' });
    });
    const g = growCandidates(D);
    if (g.length) out.push({ lvl: 'ok', w: 40, t: nf(g.length) + ' من المواليد تجاوزوا عمر الفئة', s: g.slice(0, 4).map((a) => esc(a.tag)).join('، ') + (g.length > 4 ? '…' : '') + ' (مثل حوار إلى قعود أو بكرة)', act: 'grow', b: 'ترقية' });
    return out.sort((a, b) => ({ bad: 0, warn: 1, ok: 2 }[a.lvl] - { bad: 0, warn: 1, ok: 2 }[b.lvl]) || a.w - b.w);
  }
  function groupTxt(D, ids) {
    if (!ids.length) return 'القطيع';
    if (ids.length === 1) { const a = D.amap[ids[0]]; return a ? catName(a.cat) + ' ' + aText(a) : 'رأس واحد'; }
    const sps = {};
    ids.forEach((id) => { const a = D.amap[id]; if (a) sps[a.sp] = (sps[a.sp] || 0) + 1; });
    return Object.keys(sps).map((s) => spName(s)).join(' و') + ' · ' + nf(ids.length) + ' رأس';
  }

  // ---------- عرض ----------
  let rq = 0, deferred = false;
  function schedule() { if (rq) return; rq = requestAnimationFrame(() => { rq = 0; render(); }); }
  function render(force) {
    const ae = document.activeElement;
    const inMain = ae && $('#main').contains(ae) && /^(INPUT|SELECT|TEXTAREA)$/.test(ae.tagName);
    if (inMain && !force && ae.type !== 'checkbox') { deferred = true; return; }
    const keep = inMain ? { id: ae.id, s: ae.selectionStart, e: ae.selectionEnd } : null;
    const D = derive();
    renderChrome(D);
    const main = $('#main');
    let html;
    if (!allLoaded() && Store.mode !== 'local') html = loadingView();
    else if (Store.mode === 'db' && !S.animals.length && !S.items.length && !S.config) html = onboardView();
    else html = (VIEWS[UI.route] || VIEWS.home)(D);
    document.body.classList.toggle('ro', !!Store.readonly);
    main.innerHTML = '<div class="wrap' + (UI.anim ? ' anim' : '') + '">' + crumb() + modeBanner() + html + '</div>';
    if (UI.anim) setTimeout(() => { UI.anim = false; }, 900);
    if (keep && keep.id) {
      const el = document.getElementById(keep.id);
      if (el) { el.focus({ preventScroll: true }); try { if (keep.s != null) el.setSelectionRange(keep.s, keep.e); } catch (e) { /* نوع لا يدعم التحديد */ } }
    }
  }
  document.addEventListener('focusout', () => setTimeout(() => { if (deferred && !($('#main').contains(document.activeElement) && /^(INPUT|SELECT|TEXTAREA)$/.test(document.activeElement.tagName))) { deferred = false; render(); } }, 0));

  function renderChrome(D) {
    const fl = farmLabel(D.c);
    $('#farmName').textContent = fl + (D.c.emirate ? ' · ' + D.c.emirate : '');
    $('#farmBox').hidden = !fl;
    $('#today').textContent = todayLong();
    const sy = $('#sync');
    if (Store.mode === 'db') { sy.className = 'sync ok'; sy.lastChild.textContent = Store.slow ? 'بانتظار الاتصال' : 'متزامن'; }
    else if (Store.mode === 'local') { sy.className = 'sync local'; sy.lastChild.textContent = 'على هذا الجهاز'; }
    else { sy.className = 'sync'; sy.lastChild.textContent = 'جاري التحميل'; }
    const al = allLoaded() ? alerts(D).filter((a) => a.lvl !== 'ok').length : 0;
    const badge = { home: al };
    const link = (r) => '<a href="#' + r.id + '"' + (UI.route === r.id ? ' aria-current="page"' : '') + '>' + ic(r.ic) + '<span>' + r.name + '</span>' + (badge[r.id] ? '<b>' + badge[r.id] + '</b>' : '') + '</a>';
    $('#side').innerHTML = GROUPS.map((g) => '<p class="sg">' + g.name + '</p>' + ROUTES.filter((r) => r.grp === g.id).map(link).join('')).join('') +
      '<p class="ver">' + (Store.mode === 'db' ? 'البيانات محفوظة في قاعدة بيانات المنصة وتتزامن بين أجهزتك.' : Store.mode === 'local' ? 'البيانات محفوظة في هذا المتصفح.' : '') + '</p>';
    const tabs = ['home', 'herd', 'feed', 'stock'];
    const more = !tabs.includes(UI.route);
    $('#tabs').innerHTML = tabs.map((id) => { const r = ROUTES.find((x) => x.id === id); return '<a href="#' + id + '"' + (UI.route === id ? ' aria-current="page"' : '') + '>' + ic(r.ic) + '<span>' + (r.short || r.name) + '</span>' + (badge[id] ? '<b>' + badge[id] + '</b>' : '') + '</a>'; }).join('') +
      '<button type="button" data-act="more"' + (more ? ' aria-current="page"' : '') + '>' + ic('grid') + '<span>المزيد</span></button>';
  }
  function crumb() {
    const r = ROUTES.find((x) => x.id === UI.route) || ROUTES[0];
    const g = GROUPS.find((x) => x.id === r.grp) || GROUPS[0];
    return '<nav class="crumb" aria-label="المسار"><a href="#home">منصة الحلال</a>' + (r.id === 'home' ? '' : '<i>/</i><span>' + g.name + '</span>') + '<i>/</i><b>' + r.name + '</b></nav>';
  }
  function modeBanner() {
    if (Store.readonly) return '<div class="banner info"><p>تتصفح بيانات العزبة للعرض فقط. التعديل لصاحب المنصة ومن منحهم صلاحية التعديل.</p></div>';
    if (Store.lateDb) return '<div class="banner info"><p>قاعدة البيانات السحابية أصبحت متاحة. البيانات الحالية محفوظة على هذا الجهاز فقط.</p><button class="btn sm" type="button" data-act="useDb">الانتقال للسحابة</button></div>';
    if (Store.mode === 'local' && UI.route === 'home') return '<div class="banner info"><p>تعمل المنصة الآن بوضع الجهاز: البيانات تُحفظ في هذا المتصفح فقط. افتح الرابط من حسابك في Claude لتتزامن بين الجوال والكمبيوتر.</p></div>';
    if (Store.slow) return '<div class="banner"><p>تعذر الوصول لقاعدة البيانات حتى الآن. ما يظهر قد لا يكون آخر نسخة.</p></div>';
    return '';
  }
  function loadingView() {
    return '<div class="ph"><div><h1>جاري تحميل بيانات العزبة</h1><p>نقرأ سجل الحلال والمخزون من قاعدة البيانات.</p></div></div><div class="kpis">' + '<div class="kpi"><span>…</span><b>—</b></div>'.repeat(4) + '</div>';
  }
  function onboardView() {
    if (Store.readonly) return '<div class="ph"><div><h1>لم تُدخل بيانات هذه العزبة بعد</h1><p>ستظهر هنا عندما يضيفها صاحب المنصة.</p></div></div>';
    return '<div class="ph"><div><h1>ابدأ إعداد عزبتك</h1><p>قاعدة البيانات جاهزة وفارغة. حمّل بيانات تجريبية لتجربة كل الأقسام، أو ابدأ بإدخال حلالك مباشرة.</p></div></div>' +
      '<div class="g3"><button class="kpi" type="button" data-act="seed"><span>مستحسن للتجربة</span><b>بيانات تجريبية</b><small>102 رأس، 20 صنف علف ودواء، حركات شهر كامل</small></button>' +
      '<button class="kpi" type="button" data-act="startEmpty"><span>للبدء الفعلي</span><b>عزبة فارغة</b><small>أصناف الأعلاف الأساسية ومقاديرها جاهزة، بدون حلال</small></button></div>';
  }

  const VIEWS = {};

  // ===== الرئيسية =====
  VIEWS.home = (D) => {
    const al = alerts(D);
    const feeds = D.items.filter((i) => C.isFeed(i) && D.need.byItem[i.id] > 0).sort((a, b) => D.daysLeft(a.id) - D.daysLeft(b.id));
    const worst = feeds[0];
    let finding;
    if (worst && D.daysLeft(worst.id) < D.c.reorderDays) {
      const d = D.daysLeft(worst.id);
      const lows = feeds.filter((f) => D.daysLeft(f.id) < D.c.reorderDays);
      const buy = lows.reduce((s, it) => s + Math.ceil(Math.max(0, D.need.byItem[it.id] * D.c.horizon - (D.stock[it.id] || 0)) / it.unitKg) * it.price, 0);
      finding = '<div class="finding"><div><b>' + esc(worst.name) + ' يكفي ' + daysW(Math.floor(d)) + ' فقط' + (lows.length === 2 ? '، وصنف آخر تحت حد الطلب' : lows.length === 3 ? '، وصنفان آخران تحت حد الطلب' : lows.length > 3 ? '، و' + nf(lows.length - 1) + ' أصناف أخرى تحت حد الطلب' : '') + '.</b><span>شراء احتياج ' + daysW(D.c.horizon) + ' للأصناف المنخفضة يكلف تقريباً ' + mon(buy) + '.</span></div><button class="btn pri" type="button" data-act="buyLow">' + ic('in') + 'طلب الشراء</button></div>';
    } else if (worst) {
      finding = '<div class="finding ok"><div><b>المخزون يغطي احتياج القطيع ' + daysW(Math.floor(D.daysLeft(worst.id))) + ' على الأقل.</b><span>أقرب صنف للنفاد: ' + esc(worst.name) + '.</span></div></div>';
    } else finding = '<div class="finding ok"><div><b>أضف حلالك وأصناف العلف ليبدأ حساب الاحتياج.</b></div><button class="btn pri" type="button" data-act="addAnimal">' + ic('plus') + 'إضافة حيوان</button></div>';

    const mk = D.t.slice(0, 7);
    const fin = monthMoney(mk);
    const preg = pregnant(D);
    const due30 = preg.filter((p) => p.days <= 30).length;
    const dues = C.dueList(S.events, D.t);
    const overdue = dues.filter((d) => d.days < 0).length;
    const sick = D.live.filter((a) => a.health && a.health !== 'سليم').length;
    const perHead = D.live.length ? D.need.cost / D.live.length : 0;

    const kpis = '<div class="kpis">' +
      kpi('الحلال الموجود', nf(D.live.length) + ' رأس', C.SPECIES.map((s) => { const n = D.live.filter((a) => a.sp === s.id).length; return n ? s.name + ' ' + n : ''; }).filter(Boolean).join(' · '), '', 'herd') +
      kpi('احتياج العلف الشهري', nf(D.need.kg * 30) + ' كجم', nf(D.need.kg, 0) + ' كجم يومياً', '', 'feed') +
      kpi('تكلفة العلف الشهرية', monT(D.need.cost * 30), monT(perHead, 1) + ' للرأس يومياً', '', 'feed') +
      kpi('صافي ' + fMs.format(C.parseD(mk + '-01')), monT(fin.inc - fin.exp), 'إيراد ' + nf(fin.inc) + ' · مصروف ' + nf(fin.exp), fin.inc - fin.exp < 0 ? 'bad' : 'good', 'money') +
      kpi('ولادات متوقعة (30 يوم)', nf(due30), nf(preg.length) + ' عشار إجمالاً', due30 ? 'warn' : '', 'breeding') +
      kpi('الصحة', overdue ? nf(overdue) + ' متأخر' : 'لا متأخرات', nf(sick) + ' تحت العلاج', overdue ? 'bad' : 'good', 'health') +
      '</div>';

    const tally = '<section class="card"><h2>القطيع رأساً برأس <small>القيمة التقديرية ' + mon(D.value) + '</small></h2><div class="tally">' +
      C.SPECIES.map((s) => {
        const list = D.live.filter((a) => a.sp === s.id).sort((a, b) => C.CATS.findIndex((c) => c.id === a.cat) - C.CATS.findIndex((c) => c.id === b.cat));
        if (!list.length) return '';
        const cats = {};
        list.forEach((a) => { cats[a.cat] = (cats[a.cat] || 0) + 1; });
        return '<div class="tg"><h3>' + s.name + ' ' + nf(list.length) + ' <span>' + Object.keys(cats).map((c) => catName(c) + ' ' + cats[c]).join(' · ') + '</span></h3><div class="heads">' +
          list.map((a) => {
            const c = C.catById(a.cat) || {};
            const st = a.health !== 'سليم' ? 'sick' : a.repro === 'عشار' ? 'preg' : a.repro === 'مرضع' ? 'milk' : '';
            return '<button type="button" class="' + st + (c.young ? ' y' : '') + '" data-act="animal" data-id="' + esc(a.id) + '" title="' + esc(aText(a) + ' · ' + catName(a.cat)) + '" aria-label="' + esc(aText(a)) + '">' + glyph(s.id) + '</button>';
          }).join('') + '</div></div>';
      }).join('') +
      '</div><div class="legend"><span><i></i>سليم</span><span><i style="background:var(--tan)"></i>عشار</span><span><i style="background:var(--green)"></i>مرضع</span><span><i style="background:var(--red)"></i>تحت العلاج</span><span>الصغير مرسوم أصغر</span></div></section>';

    const scaleMax = Math.max(60, D.c.horizon * 2);
    const runway = '<section class="card"><h2>كم يكفي المخزون <small>بالأيام حسب الاستهلاك الحالي · الخط عند ' + daysW(D.c.reorderDays) + '</small></h2>' +
      (feeds.length ? '<div class="bars">' + feeds.map((it) => {
        const d = D.daysLeft(it.id);
        const st = d < 7 ? 'bad' : d < D.c.reorderDays ? 'warn' : '';
        return '<div class="br"><div class="lb">' + esc(it.name) + '<small>' + kgT(D.need.byItem[it.id]) + ' يومياً</small></div><div class="trk"><i class="' + st + '" style="width:' + Math.min(100, (d / scaleMax) * 100).toFixed(1) + '%"></i><span class="mk" style="inset-inline-start:' + ((D.c.reorderDays / scaleMax) * 100).toFixed(1) + '%"></span></div><div class="v">' + (d === Infinity ? '—' : (d > scaleMax ? '+' : '') + daysW(Math.floor(Math.min(d, 999)))) + '<small>' + kgT(D.stock[it.id] || 0) + '</small></div></div>';
      }).join('') + '</div><div class="br" style="margin-top:6px"><span></span><div class="scale"><span>0</span><span>' + Math.round(scaleMax / 2) + '</span><span>' + scaleMax + ' يوم</span></div><span></span></div>' : '<div class="empty">لا توجد أعلاف داخلة في مقادير العلف بعد.</div>') + '</section>';

    const alertList = '<section class="card"><h2>المهام والتنبيهات <small>' + nf(al.length) + ' بند</small></h2>' + (al.length ? '<ul class="alerts">' + al.slice(0, 9).map(alertRow).join('') + '</ul>' : '<div class="empty">لا توجد مهام عاجلة اليوم.</div>') + '</section>';

    const costRows = D.items.filter((i) => D.need.byItem[i.id] > 0).map((it) => ({ it, kgM: D.need.byItem[it.id] * 30, cost: D.need.byItem[it.id] * 30 * C.perKg(it) })).sort((a, b) => b.cost - a.cost);
    const maxC = Math.max(1, ...costRows.map((r) => r.cost));
    const costCard = '<section class="card"><h2>أين تذهب تكلفة العلف <small>شهرياً · الإجمالي ' + mon(D.need.cost * 30) + '</small></h2><div class="bars">' +
      costRows.map((r) => '<div class="br"><div class="lb">' + esc(r.it.name) + '<small>' + nf(r.kgM) + ' كجم · ' + nf(Math.ceil(r.kgM / r.it.unitKg)) + ' ' + esc(r.it.unit) + '</small></div><div class="trk"><i class="ink" style="width:' + ((r.cost / maxC) * 100).toFixed(1) + '%"></i></div><div class="v">' + mon(r.cost) + '<small>' + nf((r.cost / Math.max(1, D.need.cost * 30)) * 100) + '%</small></div></div>').join('') + '</div></section>';

    const recent = recentActivity(D).slice(0, 8);
    const recentCard = '<section class="card"><h2>آخر الحركات</h2>' + (recent.length ? '<ul class="tl">' + recent.map((r) => '<li><time>' + dd(r.date) + '</time><div>' + r.html + '</div></li>').join('') + '</ul>' : '<div class="empty">لا حركات بعد.</div>') + '</section>';

    return '<div class="ph"><div><h1>' + esc(farmLabel(D.c) || 'لوحة المتابعة') + '</h1><p class="only-md">' + esc(todayLong()) + '</p></div><div class="acts"><button class="btn pri" type="button" data-act="ration">' + ic('out') + 'علف اليوم</button></div></div>' +
      finding + kpis + '<div class="g2 w">' + tally + runway + '</div><div class="g2">' + alertList + costCard + '</div>' + recentCard;
  };
  function kpi(label, val, sub, cls, go) {
    return '<button type="button" class="kpi ' + (cls || '') + '" data-act="go" data-id="' + go + '"><span>' + esc(label) + '</span><b>' + esc(val) + '</b><small>' + esc(sub) + '</small></button>';
  }
  function alertRow(a) {
    return '<li class="al ' + a.lvl + '"><span class="dot"></span><p>' + a.t + '<small>' + a.s + '</small></p>' + (a.act ? '<button class="btn sm" type="button" data-act="' + a.act + '" data-id="' + esc(a.id || '') + '">' + esc(a.b) + '</button>' : '') + '</li>';
  }
  function recentActivity(D) {
    const r = [];
    S.moves.forEach((m) => {
      const t = { in: 'وارد', out: 'صرف', waste: 'تالف', count: 'جرد' }[m.type];
      const cost = (m.lines || []).reduce((s, l) => s + (num(l.cost) || 0), 0);
      r.push({ date: m.date, ts: m.ts || 0, html: '<b>' + t + '</b> · ' + esc(m.note || '') + '<small>' + (m.lines || []).slice(0, 3).map((l) => esc((D.itemMap[l.item] || {}).name || l.item)).join('، ') + ((m.lines || []).length > 3 ? ' و' + ((m.lines || []).length - 3) + ' أخرى' : '') + (cost ? ' · ' + mon(cost) : '') + '</small>' });
    });
    S.events.forEach((e) => r.push({ date: e.date, ts: e.ts || 0, html: '<b>' + esc(evName(e.kind)) + '</b> · ' + esc(e.title || '') + '<small>' + esc(groupTxt(D, e.animals || [])) + (e.kind === 'mating' && (e.sire || e.sireName) ? ' · الفحل ' + esc(sireTxt(D, e.sire, e.sireName)) : '') + '</small>' }));
    S.money.forEach((m) => r.push({ date: m.date, ts: m.ts || 0, html: '<b>' + (m.kind === 'inc' ? 'إيراد' : 'مصروف') + '</b> · ' + esc(m.cat) + '<small>' + mon(m.amount) + (m.note ? ' · ' + esc(m.note) : '') + '</small>' }));
    return r.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts));
  }
  const evName = (k) => (C.EVENT_KINDS.find((x) => x.id === k) || {}).name || k;

  // ===== الحلال =====
  VIEWS.herd = (D) => {
    const f = UI.herd;
    const base = S.animals.filter((a) => (f.st === 'all' ? true : f.st === 'active' ? C.isLive(a) : a.status === f.st));
    const counts = {};
    base.forEach((a) => { counts[a.sp] = (counts[a.sp] || 0) + 1; });
    const vis = C.SPECIES.filter((s) => counts[s.id] || spOn(D).includes(s));
    const catOpts = C.CATS.filter((c) => (f.sp ? c.sp === f.sp : vis.some((s) => s.id === c.sp)));
    return '<div class="ph"><div><h1>سجل الحلال</h1><p>' + nf(D.live.length) + ' رأس موجود · القيمة التقديرية ' + mon(D.value) + '</p></div><div class="acts"><button class="btn" type="button" data-act="birth">' + ic('heart') + 'ولادة</button><button class="btn pri" type="button" data-act="addAnimal">' + ic('plus') + 'إضافة حيوان</button></div></div>' +
      '<div class="seg" role="group" aria-label="النوع"><button type="button" data-act="hsp" data-id="" aria-pressed="' + !f.sp + '">الكل<b>' + nf(base.length) + '</b></button>' + vis.map((s) => '<button type="button" data-act="hsp" data-id="' + s.id + '" aria-pressed="' + (f.sp === s.id) + '">' + s.name + '<b>' + nf(counts[s.id] || 0) + '</b></button>').join('') + '</div>' +
      '<div class="filters"><input class="q" id="herdQ" type="search" placeholder="ابحث برقم الوسم أو الاسم أو السلالة" value="' + esc(f.q) + '" aria-label="بحث">' +
      '<select id="herdCat" aria-label="الفئة"><option value="">كل الفئات</option>' + catOpts.map((c) => '<option value="' + c.id + '"' + (f.cat === c.id ? ' selected' : '') + '>' + (f.sp ? '' : spName(c.sp) + ': ') + c.name + '</option>').join('') + '</select>' +
      '<select id="herdPen" aria-label="الحظيرة"><option value="">كل الحظائر</option>' + S.pens.map((p) => '<option value="' + esc(p.id) + '"' + (f.pen === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>').join('') + '</select>' +
      '<select id="herdSt" aria-label="الحالة">' + [['active', 'الموجود'], ['sold', 'المباع'], ['dead', 'النافق'], ['slaughtered', 'المذبوح'], ['all', 'الكل']].map(([v, t]) => '<option value="' + v + '"' + (f.st === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></div>' +
      '<div id="herdList">' + herdBody(D) + '</div>' + compCard(D);
  };
  function compCard(D) {
    const rows = spOn(D).map((s) => {
      const l = D.live.filter((a) => a.sp === s.id);
      if (!l.length) return null;
      return { s, n: l.length, m: l.filter((a) => a.sex === 'm').length, f: l.filter((a) => a.sex !== 'm').length, young: l.filter((a) => (C.catById(a.cat) || {}).young).length, preg: l.filter((a) => a.repro === 'عشار').length, milk: l.filter((a) => a.repro === 'مرضع').length, sick: l.filter((a) => a.health && a.health !== 'سليم').length, val: l.reduce((t, a) => t + (num(D.c.market[a.cat]) || 0), 0) };
    }).filter(Boolean);
    if (!rows.length) return '';
    const T = {};
    rows.forEach((r) => ['n', 'm', 'f', 'young', 'preg', 'milk', 'sick', 'val'].forEach((k) => { T[k] = (T[k] || 0) + r[k]; }));
    const cells = (r) => '<td class="n" data-l="العدد"><b>' + nf(r.n) + '</b></td><td class="n" data-l="ذكور">' + nf(r.m) + '</td><td class="n" data-l="إناث">' + nf(r.f) + '</td><td class="n" data-l="منها صغار">' + nf(r.young) + '</td><td class="n" data-l="عشار">' + nf(r.preg) + '</td><td class="n" data-l="مرضع">' + nf(r.milk) + '</td><td class="n" data-l="تحت العلاج">' + nf(r.sick) + '</td><td class="n" data-l="القيمة التقديرية">' + mon(r.val) + '</td>';
    return '<section class="card"><h2>تركيبة القطيع الموجود <small>حسب النوع</small></h2><div class="tw"><table class="stack"><thead><tr><th>النوع</th><th class="n">العدد</th><th class="n">ذكور</th><th class="n">إناث</th><th class="n">منها صغار</th><th class="n">عشار</th><th class="n">مرضع</th><th class="n">تحت العلاج</th><th class="n">القيمة التقديرية</th></tr></thead><tbody>' +
      rows.map((r) => '<tr><td class="h">' + r.s.name + '</td>' + cells(r) + '</tr>').join('') + '</tbody>' + (rows.length > 1 ? '<tfoot><tr><td>الإجمالي</td>' + cells(T) + '</tr></tfoot>' : '') + '</table></div></section>';
  }
  function herdBody(D) {
    const f = UI.herd;
    const base = S.animals.filter((a) => (f.st === 'all' ? true : f.st === 'active' ? C.isLive(a) : a.status === f.st));
    const q = f.q.trim();
    let list = base.filter((a) => (!f.sp || a.sp === f.sp) && (!f.cat || a.cat === f.cat) && (!f.pen || a.pen === f.pen) &&
      (!q || [a.tag, a.name, a.breed, a.note, catName(a.cat), a.repro, a.health, a.mateSireName, a.sireName].some((v) => String(v || '').includes(q))));
    list = list.sort((a, b) => C.SPECIES.findIndex((s) => s.id === a.sp) - C.SPECIES.findIndex((s) => s.id === b.sp) || C.CATS.findIndex((c) => c.id === a.cat) - C.CATS.findIndex((c) => c.id === b.cat) || String(a.tag).localeCompare(String(b.tag), 'ar', { numeric: true }));
    const val = list.filter(C.isLive).reduce((s, a) => s + (num(D.c.market[a.cat]) || 0), 0);
    const byCat = {};
    list.forEach((a) => { byCat[a.cat] = (byCat[a.cat] || 0) + 1; });
    return '<p class="note">' + nf(list.length) + ' نتيجة' + (Object.keys(byCat).length ? ': ' + Object.keys(byCat).map((c) => catName(c) + ' ' + byCat[c]).join(' · ') : '') + (f.st === 'active' && list.length ? ' · قيمتها ' + monT(val) : '') + '</p>' +
      (list.length ? '<section class="card flush"><div class="tw"><table class="stack"><thead><tr><th>الوسم</th><th>الفئة</th><th>السلالة</th><th>العمر</th><th class="n">الوزن</th><th>الحظيرة</th><th>الحالة</th></tr></thead><tbody>' +
        list.map((a) => '<tr class="click" data-act="animal" data-id="' + esc(a.id) + '"><td class="h">' + aLabel(a) + '</td><td data-l="الفئة">' + esc(spName(a.sp)) + ' · ' + esc(catName(a.cat)) + (a.sex ? ' <span class="mute">' + (a.sex === 'm' ? 'ذكر' : 'أنثى') + '</span>' : '') + '</td><td data-l="السلالة">' + esc(a.breed || '—') + '</td><td data-l="العمر">' + esc(ageTxt(a.born)) + '</td><td class="n" data-l="الوزن">' + (a.weight ? kg(a.weight) : '—') + '</td><td data-l="الحظيرة">' + esc(penName(D, a.pen)) + '</td><td data-l="الحالة"><span class="chips">' + chipsFor(a) + '</span></td></tr>').join('') +
        '</tbody></table></div></section>' : '<div class="empty" style="margin-top:12px">لا توجد نتائج بهذه الفلاتر.</div>');
  }
  function chipsFor(a) {
    const out = [];
    if (a.status !== 'active') out.push('<span class="chip line">' + esc((C.STATUS.find((s) => s.id === a.status) || {}).name || a.status) + (a.statusDate ? ' ' + ddyT(a.statusDate) : '') + '</span>');
    if (a.health && a.health !== 'سليم') out.push('<span class="chip red">' + esc(a.health) + '</span>');
    if (a.repro === 'عشار') out.push('<span class="chip tan">عشار</span>');
    else if (a.repro === 'مرضع') out.push('<span class="chip green">مرضع</span>');
    else if (a.repro === 'ملقحة') out.push('<span class="chip line">ملقحة</span>');
    if (!out.length) out.push('<span class="chip">سليم</span>');
    return out.join('');
  }

  // ===== الأعلاف والاحتياج =====
  VIEWS.feed = (D) => {
    const H = UI.horizon || D.c.horizon || 30;
    const feeds = D.items.filter((i) => C.isFeed(i) && D.need.byItem[i.id] > 0).sort((a, b) => D.need.byItem[b.id] * C.perKg(b) - D.need.byItem[a.id] * C.perKg(a));
    let tKg = 0, tCost = 0, tBuy = 0;
    const rows = feeds.map((it) => {
      const day = D.need.byItem[it.id];
      const per = day * H;
      const cost = per * C.perKg(it);
      const have = Math.max(0, D.stock[it.id] || 0);
      const buyKg = Math.max(0, per - have);
      const buyU = Math.ceil(buyKg / it.unitKg);
      const days = D.daysLeft(it.id);
      tKg += per; tCost += cost; tBuy += buyU * it.price;
      const st = days < 7 ? 'red' : days < D.c.reorderDays ? 'tan' : 'green';
      return '<tr><td class="h">' + esc(it.name) + '<small>' + esc(it.unit) + ' ' + nf(it.unitKg) + ' كجم · ' + mon(it.price, 2) + '</small></td><td class="n" data-l="يومياً">' + kg(day) + '</td><td class="n" data-l="للفترة">' + kg(per) + '</td><td class="n" data-l="بالوحدات">' + nf(Math.ceil(per / it.unitKg)) + ' ' + esc(it.unit) + '</td><td class="n" data-l="التكلفة">' + mon(cost) + '</td><td class="n" data-l="المتوفر">' + kg(have) + '</td><td class="n" data-l="يكفي"><span class="chip ' + st + '">' + daysW(Math.floor(Math.min(days, 999))) + '</span></td><td class="n" data-l="للشراء">' + (buyU ? nf(buyU) + ' ' + esc(it.unit) + '<small>' + mon(buyU * it.price) + '</small>' : '<span class="mute">لا يلزم</span>') + '</td></tr>';
    }).join('');
    const perHeadDay = D.live.length ? D.need.cost / D.live.length : 0;
    const spRows = C.SPECIES.filter((s) => D.need.bySp[s.id]).map((s) => {
      const x = D.need.bySp[s.id];
      return '<tr><td class="h">' + s.name + '</td><td class="n" data-l="الرؤوس">' + nf(x.heads) + '</td><td class="n" data-l="يومياً">' + kg(x.kg) + '</td><td class="n" data-l="للفترة">' + kg(x.kg * H) + '</td><td class="n" data-l="التكلفة">' + mon(x.cost * H) + '</td><td class="n" data-l="للرأس يومياً">' + kg(x.kg / x.heads) + '<small>' + mon(x.cost / x.heads, 2) + '</small></td></tr>';
    }).join('');
    const catRows = C.CATS.filter((c) => D.need.byCat[c.id]).map((c) => {
      const x = D.need.byCat[c.id];
      const r = D.c.rations[c.id] || {};
      const parts = Object.keys(r).filter((k) => num(r[k]) > 0).map((k) => esc((D.itemMap[k] || {}).name || k) + ' ' + nf(r[k], 2));
      return '<tr><td class="h">' + spName(c.sp) + ' · ' + c.name + '<small>' + (parts.join(' · ') || 'بدون مقادير') + '</small></td><td class="n" data-l="الرؤوس">' + nf(x.heads) + '</td><td class="n" data-l="للرأس يومياً">' + kg(x.kg / x.heads) + '<small>' + mon(x.cost / x.heads, 2) + '</small></td><td class="n" data-l="للمجموعة شهرياً">' + kg(x.kg * 30) + '<small>' + mon(x.cost * 30) + '</small></td></tr>';
    }).join('');
    return '<div class="ph"><div><h1>الأعلاف والاحتياج</h1><p>الاحتياج = مقدار علف كل فئة × عدد رؤوسها الموجودة، مع زيادة ' + nf(D.c.boostPct) + '% للعشار والمرضع و' + nf(D.c.wastePct) + '% هدر.</p></div><div class="acts"><button class="btn" type="button" data-act="rations">' + ic('edit') + 'تعديل مقادير العلف</button><button class="btn pri" type="button" data-act="buyLow">' + ic('in') + 'طلب الشراء</button></div></div>' +
      '<div class="ctl"><div class="seg" role="group" aria-label="المدة">' + [[1, 'يوم'], [7, 'أسبوع'], [30, 'شهر'], [90, '3 أشهر'], [365, 'سنة']].map(([v, t]) => '<button type="button" data-act="horizon" data-id="' + v + '" aria-pressed="' + (H === v) + '">' + t + '</button>').join('') + '</div>' +
      '<label>مدة مخصصة (يوم)<input class="inp" id="feedH" type="number" min="1" max="730" inputmode="numeric" value="' + H + '"></label>' +
      '<label>نسبة الهدر %<input class="inp" id="feedW" type="number" min="0" max="50" step="0.5" inputmode="decimal" value="' + esc(D.c.wastePct) + '"></label>' +
      '<label>زيادة العشار والمرضع %<input class="inp" id="feedB" type="number" min="0" max="100" step="1" inputmode="decimal" value="' + esc(D.c.boostPct) + '"></label></div>' +
      '<div class="kpis">' +
      '<div class="kpi"><span>الاحتياج لمدة ' + daysW(H) + '</span><b>' + nf(tKg) + ' كجم</b><small>' + nf(tKg / 1000, 2) + ' طن · ' + nf(D.need.kg) + ' كجم يومياً</small></div>' +
      '<div class="kpi"><span>تكلفة العلف للفترة</span><b>' + monT(tCost) + '</b><small>' + monT(D.need.cost) + ' يومياً</small></div>' +
      '<div class="kpi"><span>تكلفة الرأس يومياً</span><b>' + monT(perHeadDay, 2) + '</b><small>' + monT(perHeadDay * 30) + ' شهرياً للرأس</small></div>' +
      '<div class="kpi ' + (tBuy ? 'warn' : 'good') + '"><span>المطلوب شراؤه للفترة</span><b>' + monT(tBuy) + '</b><small>بعد خصم المتوفر في المخزون</small></div></div>' +
      '<section class="card"><h2>الاحتياج حسب الصنف <small>' + nf(D.live.length) + ' رأس · ' + daysW(H) + '</small></h2>' + (rows ? '<div class="tw"><table class="stack"><thead><tr><th>الصنف</th><th class="n">يومياً</th><th class="n">للفترة</th><th class="n">بالوحدات</th><th class="n">التكلفة</th><th class="n">المتوفر</th><th class="n">يكفي</th><th class="n">للشراء</th></tr></thead><tbody>' + rows + '</tbody><tfoot><tr><td>الإجمالي</td><td class="n" data-l="يومياً">' + kg(D.need.kg) + '</td><td class="n" data-l="للفترة">' + kg(tKg) + '</td><td></td><td class="n" data-l="التكلفة">' + mon(tCost) + '</td><td></td><td></td><td class="n" data-l="للشراء">' + mon(tBuy) + '</td></tr></tfoot></table></div>' : '<div class="empty">لا يوجد احتياج. أضف حلالاً أو عدّل مقادير العلف.</div>') + '</section>' +
      '<div class="g2"><section class="card"><h2>حسب النوع</h2><div class="tw"><table class="stack"><thead><tr><th>النوع</th><th class="n">الرؤوس</th><th class="n">يومياً</th><th class="n">للفترة</th><th class="n">التكلفة</th><th class="n">للرأس يومياً</th></tr></thead><tbody>' + spRows + '</tbody></table></div></section>' +
      '<section class="card"><h2>مقادير العلف حسب الفئة <small>كجم للرأس يومياً</small></h2><div class="tw"><table class="stack"><thead><tr><th>الفئة ومقادير العلف</th><th class="n">الرؤوس</th><th class="n">للرأس يومياً</th><th class="n">للمجموعة شهرياً</th></tr></thead><tbody>' + catRows + '</tbody></table></div></section></div>' +
      '<section class="card"><h2>قائمة الشراء <small>لتغطية ' + daysW(H) + '</small></h2>' + purchaseList(D, H) + '</section>';
  };
  function purchasePlan(D, H) {
    return D.items.filter((i) => C.isFeed(i) && D.need.byItem[i.id] > 0).map((it) => {
      const buyKg = Math.max(0, D.need.byItem[it.id] * H - Math.max(0, D.stock[it.id] || 0));
      const units = Math.ceil(buyKg / it.unitKg);
      return { it, units, cost: units * it.price };
    }).filter((x) => x.units > 0);
  }
  function purchaseList(D, H) {
    const plan = purchasePlan(D, H);
    if (!plan.length) return '<div class="empty">المخزون يكفي هذه المدة، لا حاجة للشراء.</div>';
    const total = plan.reduce((s, x) => s + x.cost, 0);
    return '<ul class="tl">' + plan.map((x) => '<li><time>' + nf(x.units) + ' ' + esc(x.it.unit) + '</time><div><b>' + esc(x.it.name) + '</b> · ' + mon(x.cost) + '<small>' + nf(x.units * x.it.unitKg) + ' كجم · ' + esc(x.it.supplier || '') + '</small></div></li>').join('') + '</ul><div class="sum" style="margin-top:12px"><span>الإجمالي التقريبي</span><b>' + mon(total) + '</b></div><div class="acts" style="margin-top:12px"><button class="btn" type="button" data-act="copyPlan" data-id="' + H + '">' + ic('copy') + 'نسخ القائمة</button><button class="btn pri" type="button" data-act="buyPlan" data-id="' + H + '">' + ic('in') + 'تسجيلها كفاتورة شراء</button></div>';
  }

  // ===== المخزون =====
  VIEWS.stock = (D) => {
    const lr = lastRationDate();
    const miss = lr ? C.diffDays(lr, D.t) : 1;
    const value = D.items.reduce((s, it) => s + Math.max(0, D.stock[it.id] || 0) * C.unitCost(it), 0);
    const low = D.items.filter((it) => ['red', 'tan'].includes(stockState(D, it).k)).length;
    const lastIn = S.moves.filter((m) => m.type === 'in').sort((a, b) => (a.date < b.date ? 1 : -1))[0];
    const groups = C.ITEM_CATS.map((g) => {
      const its = D.items.filter((i) => i.cat === g.id);
      if (!its.length) return '';
      return '<section class="card"><h2>' + g.name + ' <small>' + nf(its.length) + ' صنف</small></h2><div class="tw"><table class="stack"><thead><tr><th>الصنف</th><th class="n">المتوفر</th><th class="n">القيمة</th><th class="n">' + (g.id === 'med' || g.id === 'supplies' ? 'الحد الأدنى' : 'الاستهلاك اليومي') + '</th><th class="n">يكفي</th><th>الحالة</th></tr></thead><tbody>' +
        its.map((it) => {
          const q = D.stock[it.id] || 0;
          const st = stockState(D, it);
          const feed = C.isFeed(it);
          const n = D.need.byItem[it.id] || 0;
          return '<tr class="click" data-act="item" data-id="' + esc(it.id) + '"><td class="h">' + esc(it.name) + '<small>' + esc(it.unit) + (feed ? ' ' + nf(it.unitKg) + ' كجم' : '') + ' · ' + mon(it.price, 2) + '</small></td><td class="n" data-l="المتوفر">' + qtyTxt(it, q) + '</td><td class="n" data-l="القيمة">' + mon(Math.max(0, q) * C.unitCost(it)) + '</td><td class="n" data-l="' + (feed ? 'يومياً' : 'الحد الأدنى') + '">' + (feed ? (n ? kg(n) : '—') : (it.minQty ? nf(it.minQty) + ' ' + esc(it.unit) : '—')) + '</td><td class="n" data-l="يكفي">' + (feed && n ? daysW(Math.floor(Math.min(D.daysLeft(it.id), 999))) : '—') + '</td><td data-l="الحالة"><span class="chip ' + st.k + '">' + st.t + '</span></td></tr>';
        }).join('') + '</tbody></table></div></section>';
    }).join('');
    const types = [['', 'الكل'], ['in', 'وارد'], ['out', 'صرف'], ['waste', 'تالف'], ['count', 'جرد']];
    const moves = S.moves.filter((m) => !UI.moveType || m.type === UI.moveType).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0))).slice(0, 60);
    return '<div class="ph"><div><h1>المخزون</h1><p>الكمية = آخر جرد + الوارد − المصروف والتالف. الأعلاف بالكيلو، والأدوية بالجرعة.</p></div><div class="acts"><button class="btn pri" type="button" data-act="buy">' + ic('in') + 'وارد (شراء)</button><button class="btn" type="button" data-act="ration">' + ic('out') + 'علف اليوم</button><button class="btn" type="button" data-act="issue">صرف أو تالف</button><button class="btn" type="button" data-act="count">' + ic('count') + 'جرد</button><button class="btn" type="button" data-act="addItem">' + ic('plus') + 'صنف جديد</button></div></div>' +
      (miss >= 1 && D.live.length ? '<div class="banner"><p>' + (miss === 1 ? 'لم يُسجّل علف اليوم بعد' : 'آخر صرف علف مسجل ' + ddyT(lr) + '، أي قبل ' + daysW(miss)) + '. الصرف اليومي ' + kgT(D.need.kg) + '.</p><button class="btn sm" type="button" data-act="ration">تسجيل الآن</button></div>' : '') +
      '<div class="kpis"><div class="kpi"><span>قيمة المخزون</span><b>' + monT(value) + '</b><small>' + nf(D.items.length) + ' صنف</small></div><div class="kpi ' + (low ? 'bad' : 'good') + '"><span>أصناف تحتاج طلب</span><b>' + nf(low) + '</b><small>حد الطلب ' + daysW(D.c.reorderDays) + '</small></div><div class="kpi"><span>آخر توريد</span><b>' + (lastIn ? esc(ddyT(lastIn.date)) : '—') + '</b><small>' + (lastIn ? esc(lastIn.supplier || '') : '') + '</small></div><div class="kpi"><span>آخر صرف علف</span><b>' + (lr ? esc(ddyT(lr)) : '—') + '</b><small>' + (lr ? rel(C.diffDays(D.t, lr)) : 'لم تُسجّل') + '</small></div></div>' +
      groups +
      '<section class="card"><div class="ch"><h2>سجل الحركات</h2><div class="seg" role="group" aria-label="نوع الحركة">' + types.map(([v, t]) => '<button type="button" data-act="mtype" data-id="' + v + '" aria-pressed="' + (UI.moveType === v) + '">' + t + '</button>').join('') + '</div></div>' +
      (moves.length ? '<div class="tw"><table class="stack"><thead><tr><th>التاريخ</th><th>النوع</th><th>الأصناف</th><th class="n">التكلفة</th><th></th></tr></thead><tbody>' + moves.map((m) => {
        const t = { in: ['green', 'وارد'], out: ['line', 'صرف'], waste: ['red', 'تالف'], count: ['tan', 'جرد'] }[m.type] || ['line', m.type];
        const cost = (m.lines || []).reduce((s, l) => s + (num(l.cost) || 0), 0);
        return '<tr><td class="h">' + ddy(m.date) + '<small>' + esc(m.note || '') + (m.supplier ? ' · ' + esc(m.supplier) : '') + '</small></td><td data-l="النوع"><span class="chip ' + t[0] + '">' + t[1] + '</span></td><td data-l="الأصناف">' + (m.lines || []).map((l) => { const it = D.itemMap[l.item]; return '<span class="nw">' + esc(it ? it.name : l.item) + ' ' + (it && C.isFeed(it) ? nf(l.qty, 1) + ' كجم' : nf(l.qty) + (it ? ' ' + esc(it.unit) : '')) + '</span>'; }).join('، ') + '</td><td class="n" data-l="التكلفة">' + (cost ? mon(cost) : '—') + '</td><td class="n"><button class="ib" type="button" data-act="delMove" data-id="' + esc(m.id) + '" aria-label="حذف الحركة">' + ic('trash') + '</button></td></tr>';
      }).join('') + '</tbody></table></div>' : '<div class="empty">لا توجد حركات.</div>') + '</section>';
  };

  // ===== الصحة =====
  VIEWS.health = (D) => {
    const dues = C.dueList(S.events, D.t);
    const sick = D.live.filter((a) => a.health && a.health !== 'سليم');
    const mk = D.t.slice(0, 7);
    const costM = S.events.filter((e) => C.monthKey(e.date) === mk).reduce((s, e) => s + (num(e.cost) || 0), 0);
    const kinds = [['', 'الكل'], ['vaccine', 'تحصين'], ['deworm', 'طفيليات'], ['treat', 'علاج'], ['check', 'فحص'], ['weight', 'وزن']];
    const recs = S.events.filter((e) => ['vaccine', 'deworm', 'treat', 'check', 'weight', 'note'].includes(e.kind) && (!UI.evKind || e.kind === UI.evKind)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0))).slice(0, 50);
    return '<div class="ph"><div><h1>الصحة والتحصين</h1><p>المواعيد القادمة تُحسب من آخر تحصين أو علاج مسجل وموعد تكراره.</p></div><div class="acts"><button class="btn pri" type="button" data-act="event">' + ic('plus') + 'تسجيل تحصين أو علاج</button></div></div>' +
      '<div class="kpis"><div class="kpi ' + (dues.some((d) => d.days < 0) ? 'bad' : 'good') + '"><span>متأخر</span><b>' + nf(dues.filter((d) => d.days < 0).length) + '</b><small>موعد فات ولم يُسجّل</small></div><div class="kpi warn"><span>خلال 14 يوماً</span><b>' + nf(dues.filter((d) => d.days >= 0 && d.days <= 14).length) + '</b><small>تحصين أو متابعة</small></div><div class="kpi ' + (sick.length ? 'bad' : 'good') + '"><span>تحت العلاج</span><b>' + nf(sick.length) + '</b><small>رأس</small></div><div class="kpi"><span>تكلفة العلاج هذا الشهر</span><b>' + monT(costM) + '</b><small>من سجلات الصحة</small></div></div>' +
      '<div class="g2"><section class="card"><h2>المواعيد القادمة</h2>' + (dues.length ? '<ul class="alerts">' + dues.slice(0, 12).map((d) => alertRow({ lvl: d.days < 0 ? 'bad' : d.days <= 14 ? 'warn' : 'ok', t: esc(d.ev.title) + ' · ' + (d.days < 0 ? 'متأخر ' + daysW(-d.days) : rel(d.days)), s: esc(groupTxt(D, d.ev.animals || [])) + ' · آخر مرة ' + ddyT(d.ev.date) + ' · الموعد ' + ddyT(d.due), act: 'evdue', id: d.ev.id, b: 'تسجيل' })).join('') + '</ul>' : '<div class="empty">لا مواعيد مسجلة.</div>') + '</section>' +
      '<section class="card"><h2>تحت العلاج والعزل</h2>' + (sick.length ? '<ul class="alerts">' + sick.map((a) => { const last = S.events.filter((e) => (e.animals || []).includes(a.id) && e.kind === 'treat').sort((x, y) => (x.date < y.date ? 1 : -1))[0]; return '<li class="al bad"><span class="dot"></span><p>' + esc(catName(a.cat)) + ' ' + aLabel(a) + ' · ' + esc(a.health) + '<small>' + (last ? esc(last.title) + ' منذ ' + daysW(C.diffDays(last.date, D.t)) + (last.note ? ' · ' + esc(last.note) : '') : esc(a.note || '')) + ' · ' + esc(penName(D, a.pen)) + '</small></p><button class="btn sm" type="button" data-act="healed" data-id="' + esc(a.id) + '">' + ic('check') + 'تعافى</button></li>'; }).join('') + '</ul>' : '<div class="empty">كل الحلال سليم.</div>') + '</section></div>' +
      '<section class="card"><h2>برنامج التحصين الاسترشادي <small>يُعدّل حسب توصية الطبيب البيطري</small></h2><div class="tw"><table class="stack"><thead><tr><th>التحصين</th><th>الأنواع</th><th>التكرار</th><th>آخر مرة</th><th>القادم</th><th></th></tr></thead><tbody>' +
      C.PROGRAM.filter((p) => p.sp.some((x) => spOn(D).some((s) => s.id === x))).map((p) => {
        const last = S.events.filter((e) => e.title === p.title).sort((a, b) => (a.date < b.date ? 1 : -1))[0];
        const next = last ? (last.nextDue || C.addDays(last.date, p.every)) : '';
        const days = next ? C.diffDays(D.t, next) : null;
        return '<tr><td class="h">' + esc(p.title) + '<small>' + esc(p.note) + '</small></td><td data-l="الأنواع">' + p.sp.map(spName).join('، ') + '</td><td data-l="التكرار">كل ' + (p.every >= 360 ? 'سنة' : p.every >= 170 ? '6 أشهر' : '3 أشهر') + '</td><td data-l="آخر مرة">' + (last ? ddy(last.date) : '<span class="mute">لم يُسجّل</span>') + '</td><td data-l="القادم">' + (next ? '<span class="chip ' + (days < 0 ? 'red' : days <= 14 ? 'tan' : 'green') + '">' + esc(ddyT(next)) + '</span>' : '—') + '</td><td class="n"><button class="btn sm" type="button" data-act="evprog" data-id="' + esc(p.title) + '">تسجيل</button></td></tr>';
      }).join('') + '</tbody></table></div></section>' +
      '<section class="card"><div class="ch"><h2>السجل الصحي</h2><div class="seg" role="group" aria-label="نوع السجل">' + kinds.map(([v, t]) => '<button type="button" data-act="ekind" data-id="' + v + '" aria-pressed="' + (UI.evKind === v) + '">' + t + '</button>').join('') + '</div></div>' +
      (recs.length ? '<div class="tw"><table class="stack"><thead><tr><th>التاريخ</th><th>النوع</th><th>العنوان</th><th>الحلال</th><th class="n">التكلفة</th><th></th></tr></thead><tbody>' + recs.map((e) => '<tr><td class="h">' + ddy(e.date) + '</td><td data-l="النوع">' + esc(evName(e.kind)) + '</td><td data-l="العنوان">' + esc(e.title) + (e.weight ? ' ' + kg(e.weight) : '') + (e.note ? '<small>' + esc(e.note) + '</small>' : '') + '</td><td data-l="الحلال">' + esc(groupTxt(D, e.animals || [])) + '</td><td class="n" data-l="التكلفة">' + (e.cost ? mon(e.cost) : '—') + '</td><td class="n"><button class="ib" type="button" data-act="delEvent" data-id="' + esc(e.id) + '" aria-label="حذف السجل">' + ic('trash') + '</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">لا سجلات.</div>') + '</section>';
  };

  // ===== التكاثر =====
  VIEWS.breeding = (D) => {
    const preg = pregnant(D);
    const mated = D.live.filter((a) => a.repro === 'ملقحة');
    const milk = D.live.filter((a) => a.repro === 'مرضع');
    const yearAgo = C.addDays(D.t, -365);
    const births = S.events.filter((e) => e.kind === 'birth' && e.date >= yearAgo);
    const babies = births.reduce((s, e) => s + ((e.babies || []).length || 1), 0);
    const breeders = D.live.filter((a) => (C.catById(a.cat) || {}).breeder).length;
    const deadYoung = S.animals.filter((a) => a.status === 'dead' && a.born && a.born >= yearAgo).length;
    const recentBirths = S.events.filter((e) => e.kind === 'birth').sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 12);
    return '<div class="ph"><div><h1>التكاثر والمواليد</h1><p>موعد الولادة = تاريخ التلقيح + مدة الحمل (' + spOn(D).map((s) => s.name + ' ' + nf(num(D.c.gest[s.id]) || s.gest) + ' يوماً').join('، ') + ').</p></div><div class="acts"><button class="btn" type="button" data-act="mating">تسجيل تلقيح</button><button class="btn" type="button" data-act="preg">فحص حمل</button><button class="btn pri" type="button" data-act="birth">' + ic('plus') + 'تسجيل ولادة</button></div></div>' +
      '<div class="kpis"><div class="kpi warn"><span>عشار</span><b>' + nf(preg.length) + '</b><small>' + nf(preg.filter((p) => p.days <= 30).length) + ' تلد خلال 30 يوماً</small></div><div class="kpi"><span>ملقحة بانتظار الفحص</span><b>' + nf(mated.length) + '</b><small>' + nf(mated.filter((a) => C.diffDays(a.matedOn || D.t, D.t) >= (PREG_CHECK[a.sp] || 40)).length) + ' مستحقة للفحص</small></div><div class="kpi good"><span>مواليد آخر 12 شهراً</span><b>' + nf(babies) + '</b><small>' + nf(births.length) + ' ولادة</small></div><div class="kpi"><span>نسبة الولادة السنوية</span><b>' + (breeders ? nf((births.length / breeders) * 100) + '%' : '—') + '</b><small>من ' + nf(breeders) + ' أم منتجة</small></div><div class="kpi ' + (deadYoung ? 'bad' : '') + '"><span>نفوق المواليد</span><b>' + (babies ? nf((deadYoung / babies) * 100, 1) + '%' : '—') + '</b><small>' + nf(deadYoung) + ' رأس خلال السنة</small></div></div>' +
      '<section class="card"><h2>العشار حسب موعد الولادة</h2>' + (preg.length ? '<div class="tw"><table class="stack"><thead><tr><th>الأم</th><th>التلقيح</th><th>الولادة المتوقعة</th><th>مدة الحمل</th><th></th></tr></thead><tbody>' + preg.map((p) => '<tr><td class="h">' + esc(catName(p.a.cat)) + ' ' + aLabel(p.a) + '<small>' + esc(spName(p.a.sp)) + ' · ' + esc(p.a.breed || '') + (sireTxt(D, p.a.mateSire, p.a.mateSireName) ? ' · الفحل ' + esc(sireTxt(D, p.a.mateSire, p.a.mateSireName)) : '') + '</small></td><td data-l="التلقيح">' + ddy(p.a.matedOn) + '</td><td data-l="الولادة المتوقعة"><span class="chip ' + (p.days < 0 ? 'red' : p.days <= 21 ? 'tan' : 'line') + '">' + esc(ddyT(p.due)) + ' · ' + rel(p.days) + '</span></td><td data-l="مدة الحمل" style="min-width:8em"><div class="trk"><i class="' + (p.days <= 21 ? 'warn' : 'ink') + '" style="width:' + p.pct.toFixed(0) + '%"></i></div></td><td class="n"><button class="btn sm" type="button" data-act="birth" data-id="' + esc(p.a.id) + '">ولادة</button></td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">لا توجد عشار مسجلة.</div>') + '</section>' +
      '<div class="g2"><section class="card"><h2>ملقحة بانتظار فحص الحمل</h2>' + (mated.length ? '<ul class="alerts">' + mated.map((a) => { const d = C.diffDays(a.matedOn || D.t, D.t); const ready = d >= (PREG_CHECK[a.sp] || 40); return alertRow({ lvl: ready ? 'warn' : 'ok', t: esc(catName(a.cat)) + ' ' + aLabel(a), s: 'ملقحة منذ ' + daysW(d) + (sireTxt(D, a.mateSire, a.mateSireName) ? ' من ' + esc(sireTxt(D, a.mateSire, a.mateSireName)) : '') + (ready ? ' · جاهزة للفحص' : ' · الفحص بعد ' + daysW((PREG_CHECK[a.sp] || 40) - d)), act: 'preg', id: a.id, b: 'فحص' }); }).join('') + '</ul>' : '<div class="empty">لا يوجد.</div>') + '</section>' +
      '<section class="card"><h2>المرضعات وموعد الفطام</h2>' + (milk.length ? '<ul class="alerts">' + milk.map((a) => { const w = a.lastBirth ? C.addDays(a.lastBirth, WEAN[a.sp] || 90) : ''; const d = w ? C.diffDays(D.t, w) : null; return alertRow({ lvl: d != null && d <= 0 ? 'warn' : 'ok', t: esc(catName(a.cat)) + ' ' + aLabel(a), s: (a.lastBirth ? 'ولدت ' + ddyT(a.lastBirth) + ' · الفطام ' + (d <= 0 ? 'مستحق' : rel(d)) : 'تاريخ الولادة غير مسجل'), act: 'wean', id: a.id, b: 'فطام' }); }).join('') + '</ul>' : '<div class="empty">لا يوجد.</div>') + '</section></div>' +
      mateRegister(D) +
      '<section class="card"><h2>آخر المواليد</h2>' + (recentBirths.length ? '<div class="tw"><table class="stack"><thead><tr><th>التاريخ</th><th>الأم</th><th>المولود</th><th>الحالة الآن</th></tr></thead><tbody>' + recentBirths.map((e) => { const m = D.amap[(e.animals || [])[0]]; const bs = (e.babies || []).map((id) => D.amap[id]).filter(Boolean); return '<tr><td class="h">' + ddy(e.date) + '</td><td data-l="الأم">' + aLabel(m) + '</td><td data-l="المولود">' + (bs.length ? bs.map((b) => '<button class="lnk" type="button" data-act="animal" data-id="' + esc(b.id) + '">' + esc(b.tag) + '</button> ' + (b.sex === 'm' ? 'ذكر' : 'أنثى')).join('، ') : esc(e.note || '')) + '</td><td data-l="الحالة الآن"><span class="chips">' + bs.map(chipsFor).join('') + '</span></td></tr>'; }).join('') + '</tbody></table></div>' : '<div class="empty">لا مواليد مسجلة.</div>') + '</section>';
  };

  // سجل التلقيح: كل أنثى موجودة لها تلقيح مسجل، الأحدث أولاً
  function mateRegister(D) {
    const fem = D.live.filter((a) => a.sex === 'f');
    const list = fem.filter((a) => a.matedOn).sort((x, y) => (x.matedOn < y.matedOn ? 1 : x.matedOn > y.matedOn ? -1 : String(x.tag).localeCompare(String(y.tag), 'ar', { numeric: true })));
    const none = fem.filter((a) => !a.matedOn && (C.catById(a.cat) || {}).breeder).length;
    return '<section class="card"><div class="ch"><h2>سجل التلقيح</h2><button class="btn sm" type="button" data-act="csv" data-id="mating">' + ic('down') + 'تصدير</button></div>' +
      '<p class="note">' + nf(list.length) + ' أنثى لها تلقيح مسجل' + (none ? ' · ' + nf(none) + ' أنثى منتجة بلا تلقيح مسجل (أضفه من بطاقتها: تعديل ← بيانات التلقيح)' : '') + '</p>' +
      (list.length ? '<div class="tw"><table class="stack"><thead><tr><th>الأنثى</th><th>تاريخ التلقيح</th><th>الفحل الملقح</th><th>الحالة</th><th>الولادة المتوقعة</th></tr></thead><tbody>' +
        list.map((a) => { const due = a.repro === 'عشار' ? C.addDays(a.matedOn, num(D.c.gest[a.sp]) || C.spById(a.sp).gest) : ''; return '<tr class="click" data-act="animal" data-id="' + esc(a.id) + '"><td class="h">' + esc(catName(a.cat)) + ' ' + aLabel(a) + '<small>' + esc(spName(a.sp)) + (a.breed ? ' · ' + esc(a.breed) : '') + '</small></td><td data-l="تاريخ التلقيح">' + ddy(a.matedOn) + '</td><td data-l="الفحل الملقح">' + esc(sireTxt(D, a.mateSire, a.mateSireName) || '—') + '</td><td data-l="الحالة">' + (a.repro ? '<span class="chip ' + (a.repro === 'عشار' ? 'tan' : a.repro === 'مرضع' ? 'green' : 'line') + '">' + esc(a.repro) + '</span>' : '—') + '</td><td data-l="الولادة المتوقعة">' + (due ? ddy(due) : '—') + '</td></tr>'; }).join('') +
        '</tbody></table></div>' : '<div class="empty">لا يوجد تلقيح مسجل بعد.</div>') + '</section>';
  }

  // ===== المالية =====
  function moneyEntries() {
    const r = S.money.map((m) => ({ id: m.id, date: m.date, kind: m.kind, cat: m.cat, amount: num(m.amount), note: m.note || '', src: m.animal ? 'بيع حلال' : 'يدوي', manual: true, ts: m.ts || 0 }));
    S.moves.filter((m) => m.type === 'in').forEach((m) => {
      const items = Object.fromEntries(S.items.map((i) => [i.id, i]));
      let feed = 0, med = 0;
      (m.lines || []).forEach((l) => { const it = items[l.item]; const c = num(l.cost); if (it && (it.cat === 'med' || it.cat === 'supplies')) med += c; else feed += c; });
      if (feed) r.push({ id: m.id + '-f', date: m.date, kind: 'exp', cat: 'أعلاف', amount: feed, note: (m.supplier || '') + (m.note ? ' · ' + m.note : ''), src: 'من المخزون', ts: m.ts || 0 });
      if (med) r.push({ id: m.id + '-m', date: m.date, kind: 'exp', cat: 'أدوية وعلاج', amount: med, note: (m.supplier || '') + (m.note ? ' · ' + m.note : ''), src: 'من المخزون', ts: m.ts || 0 });
    });
    return r;
  }
  function monthMoney(mk) {
    const list = moneyEntries().filter((e) => C.monthKey(e.date) === mk);
    const inc = list.filter((e) => e.kind === 'inc').reduce((s, e) => s + e.amount, 0);
    const exp = list.filter((e) => e.kind === 'exp').reduce((s, e) => s + e.amount, 0);
    return { list, inc, exp };
  }
  const shiftMonth = (mk, n) => { const d = C.parseD(mk + '-01'); d.setMonth(d.getMonth() + n); return C.dstr(d).slice(0, 7); };
  VIEWS.money = (D) => {
    const mk = UI.month;
    const m = monthMoney(mk);
    const months = [5, 4, 3, 2, 1, 0].map((k) => shiftMonth(mk, -k));
    const ms = months.map((k) => Object.assign({ k }, monthMoney(k)));
    const max = Math.max(1, ...ms.map((x) => Math.max(x.inc, x.exp)));
    const byCat = {};
    m.list.filter((e) => e.kind === 'exp').forEach((e) => { byCat[e.cat] = (byCat[e.cat] || 0) + e.amount; });
    const cats = Object.entries(byCat).sort((a, b) => b[1] - a[1]);
    const maxCat = Math.max(1, ...cats.map((c) => c[1]));
    const heads = D.live.length || 1;
    return '<div class="ph"><div><h1>المالية</h1><p>المصروفات تشمل فواتير الأعلاف والأدوية من المخزون تلقائياً، وأجور العلاج والقيود اليدوية.</p></div><div class="acts"><button class="btn pri" type="button" data-act="addMoney">' + ic('plus') + 'مصروف أو إيراد</button></div></div>' +
      '<div class="ctl"><div class="seg"><button type="button" data-act="month" data-id="-1" aria-label="الشهر السابق">' + ic('prev') + '</button><button type="button" aria-pressed="true">' + esc(monthName(mk)) + '</button><button type="button" data-act="month" data-id="1" aria-label="الشهر التالي">' + ic('next') + '</button></div></div>' +
      '<div class="kpis"><div class="kpi good"><span>الإيرادات</span><b>' + monT(m.inc) + '</b><small>' + nf(m.list.filter((e) => e.kind === 'inc').length) + ' قيد</small></div><div class="kpi bad"><span>المصروفات</span><b>' + monT(m.exp) + '</b><small>' + nf(m.list.filter((e) => e.kind === 'exp').length) + ' قيد</small></div><div class="kpi ' + (m.inc - m.exp >= 0 ? 'good' : 'bad') + '"><span>الصافي</span><b>' + monT(m.inc - m.exp) + '</b><small>' + (m.inc - m.exp >= 0 ? 'ربح' : 'خسارة') + ' الشهر</small></div><div class="kpi"><span>المصروف للرأس</span><b>' + monT(m.exp / heads, 1) + '</b><small>على ' + nf(heads) + ' رأس موجود</small></div></div>' +
      '<div class="g2 w"><section class="card"><h2>آخر 6 أشهر <small><i class="lg inc">■</i> إيراد · <i class="lg exp">■</i> مصروف</small></h2><div class="mchart">' +
      ms.map((x) => '<button type="button" class="mcol' + (x.k === mk ? ' cur' : '') + '" data-act="setMonth" data-id="' + x.k + '" title="' + esc(monthName(x.k) + ': إيراد ' + nf(x.inc) + ' · مصروف ' + nf(x.exp)) + '"><div class="mbars"><i class="inc" style="height:' + ((x.inc / max) * 100).toFixed(1) + '%"></i><i class="exp" style="height:' + ((x.exp / max) * 100).toFixed(1) + '%"></i></div><span>' + esc(fMs.format(C.parseD(x.k + '-01'))) + '<b>' + (x.inc - x.exp >= 0 ? 'ربح ' : 'عجز ') + nf(Math.abs(x.inc - x.exp) / 1000, 1) + ' ألف</b></span></button>').join('') + '</div></section>' +
      '<section class="card"><h2>المصروفات حسب البند</h2>' + (cats.length ? '<div class="bars">' + cats.map(([c, v]) => '<div class="br"><div class="lb">' + esc(c) + '</div><div class="trk"><i class="bad" style="width:' + ((v / maxCat) * 100).toFixed(1) + '%"></i></div><div class="v">' + mon(v) + '<small>' + nf((v / Math.max(1, m.exp)) * 100) + '%</small></div></div>').join('') + '</div>' : '<div class="empty">لا مصروفات هذا الشهر.</div>') + '</section></div>' +
      '<section class="card"><h2>قيود ' + esc(monthName(mk)) + '</h2>' + (m.list.length ? '<div class="tw"><table class="stack"><thead><tr><th>التاريخ</th><th>البند</th><th>البيان</th><th>المصدر</th><th class="n">المبلغ</th><th></th></tr></thead><tbody>' + m.list.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : b.ts - a.ts)).map((e) => '<tr><td class="h">' + ddy(e.date) + '</td><td data-l="البند"><span class="chip ' + (e.kind === 'inc' ? 'green' : 'line') + '">' + esc(e.cat) + '</span></td><td data-l="البيان">' + esc(e.note || '—') + '</td><td data-l="المصدر"><span class="mute">' + esc(e.src) + '</span></td><td class="n" data-l="المبلغ"><b style="color:var(--' + (e.kind === 'inc' ? 'green' : 'red') + ')">' + mon(e.kind === 'inc' ? e.amount : -e.amount) + '</b></td><td class="n">' + (e.manual ? '<button class="ib" type="button" data-act="delMoney" data-id="' + esc(e.id) + '" aria-label="حذف القيد">' + ic('trash') + '</button>' : '') + '</td></tr>').join('') + '</tbody></table></div>' : '<div class="empty">لا قيود هذا الشهر.</div>') + '</section>';
  };

  // ===== التقارير =====
  function profileRows(c) {
    return [['العزبة', farmLabel(c)], ['المالك', c.owner], ['الإمارة', c.emirate], ['المنطقة', c.area], ['رقم الحيازة', c.holdingNo]]
      .map(([k, v]) => [k, String(v || '').trim()]).filter(([, v]) => v);
  }
  function monthData(D, mk) {
    const inM = (d) => C.monthKey(d) === mk;
    const c = D.c;
    const herd = spOn(D).map((s) => {
      const list = D.live.filter((a) => a.sp === s.id);
      const cats = {};
      list.forEach((a) => { cats[a.cat] = (cats[a.cat] || 0) + 1; });
      return { s, n: list.length, cats: C.CATS.filter((k) => cats[k.id]).map((k) => k.name + ' ' + cats[k.id]).join('، '), preg: list.filter((a) => a.repro === 'عشار').length, value: list.reduce((t, a) => t + (num(c.market[a.cat]) || 0), 0) };
    }).filter((h) => h.n);
    const soldL = S.animals.filter((a) => a.status === 'sold' && inM(a.statusDate || ''));
    const used = {};
    S.moves.filter((m) => (m.type === 'out' || m.type === 'waste') && inM(m.date)).forEach((m) => (m.lines || []).forEach((l) => { used[l.item] = (used[l.item] || 0) + num(l.qty); }));
    const usedRows = Object.keys(used).map((id) => D.itemMap[id]).filter(Boolean).map((it) => ({ it, qty: used[it.id], cost: used[it.id] * C.unitCost(it) })).sort((a, b) => b.cost - a.cost);
    const fin = monthMoney(mk);
    const byCat = (kind) => { const o = {}; fin.list.filter((e) => e.kind === kind).forEach((e) => { o[e.cat] = (o[e.cat] || 0) + e.amount; }); return Object.entries(o).sort((a, b) => b[1] - a[1]); };
    const evs = S.events.filter((e) => inM(e.date));
    const health = ['vaccine', 'deworm', 'treat', 'check'].map((k) => { const l = evs.filter((e) => e.kind === k); return { name: evName(k), n: l.length, cost: l.reduce((t, e) => t + num(e.cost), 0) }; });
    return {
      mk, c, herd, live: D.live.length, value: D.value, preg: herd.reduce((t, h) => t + h.preg, 0),
      births: S.events.filter((e) => e.kind === 'birth' && inM(e.date)).reduce((t, e) => t + ((e.babies || []).length || 1), 0),
      bought: S.animals.filter((a) => a.origin === 'شراء' && a.buyDate && inM(a.buyDate)).length,
      sold: soldL.length, soldSum: soldL.reduce((t, a) => t + num(a.salePrice), 0),
      dead: S.animals.filter((a) => a.status === 'dead' && inM(a.statusDate || '')).length,
      slaughtered: S.animals.filter((a) => a.status === 'slaughtered' && inM(a.statusDate || '')).length,
      usedRows, usedCost: usedRows.reduce((t, r) => t + r.cost, 0), needKg: D.need.kg * 30, needCost: D.need.cost * 30,
      fin, inc: byCat('inc'), exp: byCat('exp'), health, overdue: C.dueList(S.events, D.t).filter((d) => d.days < 0),
      stock: D.items.filter((it) => C.isFeed(it) && (D.need.byItem[it.id] > 0 || (D.stock[it.id] || 0) > 0)).map((it) => ({ it, q: Math.max(0, D.stock[it.id] || 0), n: D.need.byItem[it.id] || 0, days: D.daysLeft(it.id) })),
      reorder: c.reorderDays,
    };
  }
  function reportText(R) {
    const L = [];
    L.push('منصة الحلال · التقرير الشهري لشهر ' + monthName(R.mk));
    profileRows(R.c).forEach(([k, v]) => L.push(k + ': ' + v));
    L.push('');
    L.push('أولاً: الحلال');
    L.push('• الموجود الآن: ' + R.live + ' رأس' + (R.herd.length ? ' (' + R.herd.map((h) => h.s.name + ' ' + h.n).join('، ') + ')' : ''));
    L.push('• حركة الشهر: مواليد ' + R.births + ' · شراء ' + R.bought + ' · بيع ' + R.sold + ' · نفوق ' + R.dead + ' · ذبح ' + R.slaughtered);
    L.push('• العشار: ' + R.preg + ' · القيمة التقديرية للقطيع: ' + monT(R.value));
    L.push('');
    L.push('ثانياً: المصروف من المخزون');
    if (!R.usedRows.length) L.push('• لا صرف مسجل');
    else { R.usedRows.forEach((r) => L.push('• ' + r.it.name + ': ' + (C.isFeed(r.it) ? nf(r.qty) + ' كجم (' + nf(r.qty / r.it.unitKg, 1) + ' ' + r.it.unit + ')' : nf(r.qty) + ' ' + r.it.unit) + ' بقيمة ' + monT(r.cost))); L.push('• الإجمالي: ' + monT(R.usedCost)); }
    L.push('• الاحتياج الشهري القادم: ' + nf(R.needKg) + ' كجم بتكلفة ' + monT(R.needCost));
    L.push('');
    L.push('ثالثاً: المالية');
    L.push('• الإيرادات: ' + monT(R.fin.inc) + ' · المصروفات: ' + monT(R.fin.exp) + ' · الصافي: ' + monT(R.fin.inc - R.fin.exp));
    L.push('');
    L.push('رابعاً: الصحة والتحصين');
    L.push('• ' + R.health.map((h) => h.name + ' ' + h.n).join('، '));
    if (R.overdue.length) L.push('• متأخر: ' + R.overdue.map((d) => d.ev.title).join('، '));
    L.push('');
    L.push('خامساً: المخزون الحالي');
    R.stock.forEach((x) => L.push('• ' + x.it.name + ': ' + nf(x.q) + ' كجم' + (x.n ? '، يكفي ' + daysW(Math.floor(Math.min(x.days, 999))) : '')));
    return L.join('\n');
  }
  function reportHtml(R) {
    const issued = fDY.format(new Date());
    const meta = profileRows(R.c).concat([['الفترة', monthName(R.mk)], ['تاريخ الإصدار', issued]]);
    const sec = (no, title, body) => '<section><h3><span class="no">' + no + '</span>' + title + '</h3>' + body + '</section>';
    const kv = (pairs) => '<div class="kv n' + pairs.length + '">' + pairs.map(([k, v]) => '<div><span>' + k + '</span><b>' + v + '</b></div>').join('') + '</div>';
    // الصفوف مصفوفات خلايا؛ الأولى عنوان الصف، والبقية تأخذ تسميتها من رأس العمود لعرض الجوال.
    const cell = (v, i) => (i === 0 ? '<td class="h">' + v + '</td>' : '<td' + (head0[i][1] ? ' class="n"' : '') + (v === '' ? '' : ' data-l="' + head0[i][0] + '"') + '>' + v + '</td>');
    let head0 = [];
    const tbl = (head, rows, foot) => { head0 = head; return '<div class="tw"><table class="stack"><thead><tr>' + head.map(([t, n]) => '<th' + (n ? ' class="n"' : '') + '>' + t + '</th>').join('') + '</tr></thead><tbody>' + rows.map((c) => '<tr>' + c.map(cell).join('') + '</tr>').join('') + '</tbody>' + (foot ? '<tfoot><tr>' + foot.map((v, i) => (i === 0 ? '<td>' + v + '</td>' : cell(v, i))).join('') + '</tr></tfoot>' : '') + '</table></div>'; };
    const none = (t) => '<p class="note">' + t + '</p>';
    const after = (t) => '<p class="note" style="margin-top:10px">' + t + '</p>';
    const herd = kv([['الموجود الآن', nf(R.live) + ' رأس'], ['مواليد الشهر', nf(R.births)], ['شراء', nf(R.bought)], ['بيع', nf(R.sold)], ['نفوق', nf(R.dead)], ['ذبح', nf(R.slaughtered)]]) +
      (R.herd.length ? tbl([['النوع'], ['العدد', 1], ['التركيب'], ['عشار', 1], ['القيمة التقديرية', 1]],
        R.herd.map((h) => [h.s.name, nf(h.n), esc(h.cats), nf(h.preg), mon(h.value)]),
        ['الإجمالي', nf(R.live), '', nf(R.preg), mon(R.value)]) : none('لا يوجد حلال مسجل.')) +
      (R.sold ? after('قيمة المبيعات المسجلة هذا الشهر ' + mon(R.soldSum) + '.') : '');
    const feed = (R.usedRows.length ? tbl([['الصنف'], ['الكمية', 1], ['بالوحدات', 1], ['القيمة', 1]],
      R.usedRows.map((r) => [esc(r.it.name), C.isFeed(r.it) ? kg(r.qty) : nf(r.qty) + ' ' + esc(r.it.unit), C.isFeed(r.it) ? nf(r.qty / r.it.unitKg, 1) + ' ' + esc(r.it.unit) : '—', mon(r.cost)]),
      ['الإجمالي', '', '', mon(R.usedCost)]) : none('لا يوجد صرف مسجل في هذا الشهر.')) +
      after('الاحتياج الشهري القادم حسب القطيع الحالي ' + kg(R.needKg) + ' بتكلفة تقديرية ' + mon(R.needCost) + '.');
    const net = R.fin.inc - R.fin.exp;
    const money = kv([['الإيرادات', mon(R.fin.inc)], ['المصروفات', mon(R.fin.exp)], [net >= 0 ? 'صافي الربح' : 'صافي العجز', mon(net)]]) +
      (R.inc.length || R.exp.length ? tbl([['البند'], ['النوع'], ['المبلغ', 1]],
        R.inc.map(([k, v]) => [esc(k), 'إيراد', mon(v)]).concat(R.exp.map(([k, v]) => [esc(k), 'مصروف', mon(v)]))) : none('لا قيود مالية في هذا الشهر.'));
    const health = tbl([['النوع'], ['عدد السجلات', 1], ['التكلفة', 1]], R.health.map((h) => [esc(h.name), nf(h.n), h.cost ? mon(h.cost) : '—'])) +
      after(R.overdue.length ? 'مواعيد متأخرة: ' + R.overdue.map((d) => esc(d.ev.title)).join('، ') + '.' : 'لا توجد مواعيد تحصين أو متابعة متأخرة.');
    const stock = R.stock.length ? tbl([['الصنف'], ['المتوفر', 1], ['الاستهلاك اليومي', 1], ['يكفي', 1]],
      R.stock.map((x) => [esc(x.it.name), kg(x.q), x.n ? kg(x.n) : '—', x.n ? '<span class="chip ' + (x.days < 7 ? 'red' : x.days < R.reorder ? 'tan' : 'green') + '">' + daysW(Math.floor(Math.min(x.days, 999))) + '</span>' : '—'])) : none('لا أعلاف مسجلة.');
    return '<article class="doc"><header class="doc-h"><div class="brand"><span class="emb">' + glyph('camel') + '</span><span><b>منصة الحلال</b><small>نظام إدارة العِزَب والثروة الحيوانية</small></span></div><h2>التقرير الشهري<small>' + esc(monthName(R.mk)) + '</small></h2></header>' +
      '<div class="doc-meta">' + meta.map(([k, v]) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>' +
      sec(1, 'الحلال', herd) + sec(2, 'المصروف من المخزون', feed) + sec(3, 'المالية', money) + sec(4, 'الصحة والتحصين', health) + sec(5, 'المخزون الحالي', stock) +
      '<footer class="doc-f">صدر هذا التقرير من منصة الحلال بتاريخ ' + esc(issued) + '. القيم التقديرية مبنية على الأسعار المسجلة في الإعدادات، وأرقام القطيع والمخزون كما هي يوم الإصدار.</footer></article>';
  }
  function reportFile(R) {
    const sym = (document.getElementById('g-camel') || {}).outerHTML || '';
    const css = ':root{--sheet:#fff;--ink:#16211d;--mute:#59665f;--line:#dfe5e2;--panel:#f6f8f7;--pri:#0b5a43;--pribg:#e2efe9;--red:#b42318;--redbg:#fdeceb;--tan:#9a5b00;--tanbg:#fcf0dc;--green:#1a7346;--greenbg:#e3f2e9;--band:#0a3f30;--bandink:#f3f8f5}' +
      '*{box-sizing:border-box}body{margin:0;padding:24px;background:#eef2f0;color:var(--ink);font:15px/1.6 "IBM Plex Sans Arabic",Tahoma,"Segoe UI",sans-serif}p{margin:0}h2,h3{margin:0}' +
      '.doc{max-width:960px;margin:0 auto;background:var(--sheet);border:1px solid var(--line);border-radius:10px;overflow:hidden}' +
      '.doc-h{background:var(--band);color:var(--bandink);padding:16px 22px;display:flex;flex-wrap:wrap;gap:12px 20px;align-items:center;justify-content:space-between;-webkit-print-color-adjust:exact;print-color-adjust:exact}' +
      '.brand{display:flex;align-items:center;gap:12px}.brand b{display:block;font-size:17px}.brand small{display:block;font-size:12.5px;opacity:.8}' +
      '.emb{width:42px;height:42px;border-radius:9px;border:1px solid rgba(255,255,255,.3);display:grid;place-items:center}.emb svg{width:30px;height:22px;fill:currentColor}' +
      'h2{font-size:18px}h2 small{display:block;font-size:12.5px;font-weight:500;opacity:.8}' +
      '.doc-meta{display:grid;grid-template-columns:repeat(auto-fit,minmax(11em,1fr));background:var(--panel);border-bottom:1px solid var(--line)}.doc-meta div{padding:10px 22px}.doc-meta span,.kv span{display:block;font-size:12px;color:var(--mute)}.doc-meta b{font-weight:600}' +
      'section{padding:16px 22px 18px;border-bottom:1px solid var(--line)}h3{display:flex;align-items:center;gap:8px;margin-bottom:12px;font-size:15px}.no{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:6px;background:var(--pribg);color:var(--pri);font-size:13px}' +
      '.kv{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:12px}@media(max-width:600px){.kv{grid-template-columns:repeat(2,minmax(0,1fr))}.kv.n3{grid-template-columns:minmax(0,1fr)}}.kv div{border:1px solid var(--line);border-radius:6px;padding:8px 12px;background:var(--panel)}.kv b{font-size:17px}' +
      '.tw{border:1px solid var(--line);border-radius:6px;overflow:hidden}table{width:100%;border-collapse:collapse;font-size:14px}th{background:var(--panel);color:var(--mute);font-size:12.5px;font-weight:600;text-align:start;padding:8px 12px;border-bottom:1px solid var(--line)}td{padding:8px 12px;border-bottom:1px solid var(--line)}tbody tr:last-child td{border-bottom:0}tfoot td{background:var(--panel);font-weight:700;border-top:1px solid var(--line)}.n{text-align:end;white-space:nowrap}td.h{font-weight:600}' +
      '.nw{white-space:nowrap}.note{font-size:13px;color:var(--mute)}.chip{display:inline-block;padding:0 8px;border-radius:4px;font-size:12.5px;font-weight:600;line-height:1.85}.chip.red{background:var(--redbg);color:var(--red)}.chip.tan{background:var(--tanbg);color:var(--tan)}.chip.green{background:var(--greenbg);color:var(--green)}' +
      '.doc-f{padding:12px 22px;font-size:12.5px;color:var(--mute);background:var(--panel)}@media print{body{padding:0;background:#fff}.doc{border:0;border-radius:0}section{break-inside:avoid}}';
    return '<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' + esc('التقرير الشهري · ' + (farmLabel(R.c) || PLATFORM) + ' · ' + monthName(R.mk)) + '</title><style>' + css + '</style></head><body><svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>' + sym + '</defs></svg>' + reportHtml(R) + '</body></html>';
  }
  VIEWS.reports = (D) => {
    const mk = UI.repMonth;
    return '<div class="ph"><div><h1>التقارير</h1><p>تقرير شهري رسمي قابل للتنزيل والطباعة، وتصدير الجداول بصيغة CSV تفتح في Excel، ونسخة احتياطية كاملة.</p></div></div>' +
      '<div class="ctl"><div class="seg"><button type="button" data-act="rmonth" data-id="-1" aria-label="الشهر السابق">' + ic('prev') + '</button><button type="button" aria-pressed="true">' + esc(monthName(mk)) + '</button><button type="button" data-act="rmonth" data-id="1" aria-label="الشهر التالي">' + ic('next') + '</button></div><button class="btn pri" type="button" data-act="dlReport">' + ic('down') + 'تنزيل التقرير</button><button class="btn" type="button" data-act="copyReport">' + ic('copy') + 'نسخ كنص</button></div>' +
      reportHtml(monthData(D, mk)) +
      '<section class="card"><h2>تصدير الجداول <small>CSV يفتح في Excel</small></h2><div class="sheet">' +
      [['herd', 'سجل الحلال', 'herd'], ['stock', 'المخزون الحالي', 'box'], ['moves', 'حركات المخزون', 'out'], ['money', 'القيود المالية', 'coins'], ['health', 'السجل الصحي', 'health'], ['mating', 'سجل التلقيح', 'heart'], ['needs', 'الاحتياج الشهري', 'wheat']].map(([k, t, i]) => '<button type="button" data-act="csv" data-id="' + k + '">' + ic(i) + t + '</button>').join('') + '</div></section>' +
      '<section class="card"><h2>النسخ الاحتياطي</h2><p class="note" style="margin-bottom:12px">ملف JSON يحتوي كل بيانات العزبة. احتفظ به دورياً، ويمكن استيراده لاحقاً.</p><div class="acts"><button class="btn" type="button" data-act="backup">' + ic('down') + 'تنزيل نسخة احتياطية</button><label class="btn" data-ro-hide>' + ic('in') + 'استيراد نسخة<input type="file" id="importFile" accept=".json,application/json" hidden></label></div></section>';
  };

  // ===== الإعدادات =====
  const CURRENCIES = [['د.إ', 'درهم إماراتي (د.إ)'], ['ر.س', 'ريال سعودي (ر.س)'], ['ر.ع', 'ريال عماني (ر.ع)'], ['د.ك', 'دينار كويتي (د.ك)'], ['ر.ق', 'ريال قطري (ر.ق)'], ['د.ب', 'دينار بحريني (د.ب)']];
  VIEWS.setup = (D) => {
    const c = D.c;
    const sps = spOn(D);
    const en = Array.isArray(c.species) && c.species.length ? c.species : C.SPECIES.map((s) => s.id);
    const emi = [['', '—']].concat(C.EMIRATES.map((e) => [e, e]));
    if (c.emirate && !C.EMIRATES.includes(c.emirate)) emi.push([c.emirate, c.emirate]);
    return '<div class="ph"><div><h1>الإعدادات</h1><p>بيانات العزبة، أنواع الحلال، العملة، الأسعار التقديرية، مدد الحمل، والحظائر.</p></div></div>' +
      '<form class="card" id="cfgForm"><h2>بيانات العزبة</h2><div class="fgrid">' +
      fld({ id: 'farmName', label: 'اسم العزبة', value: farmLabel(c), ph: 'مثال: عزبة الخير' }) +
      fld({ id: 'owner', label: 'اسم المالك', value: c.owner || '' }) +
      fld({ id: 'emirate', label: 'الإمارة', type: 'select', value: c.emirate || '', opts: emi }) +
      fld({ id: 'area', label: 'المنطقة', value: c.area || '', ph: 'مثال: الخزنة' }) +
      fld({ id: 'holdingNo', label: 'رقم الحيازة أو الترخيص', value: c.holdingNo || '' }) +
      fld({ id: 'currency', label: 'العملة', type: 'select', value: c.currency || 'د.إ', opts: CURRENCIES.some(([v]) => v === c.currency) || !c.currency ? CURRENCIES : CURRENCIES.concat([[c.currency, c.currency]]) }) +
      '</div>' +
      '<div class="form-sec"><p class="sub">أنواع الحلال في العزبة</p><p class="note">تظهر الأنواع المختارة في النماذج والتقارير، والنوع الذي فيه حلال موجود يبقى ظاهراً.</p><div class="chk">' +
      C.SPECIES.map((s) => '<label><input type="checkbox" name="sp_' + s.id + '"' + (en.includes(s.id) ? ' checked' : '') + '> ' + s.name + '</label>').join('') + '</div></div>' +
      '<div class="form-sec"><p class="sub">الحساب والتنبيهات</p><div class="fgrid">' +
      fld({ id: 'horizon', label: 'مدة الشراء الافتراضية (يوم)', type: 'number', value: c.horizon, min: 1 }) +
      fld({ id: 'reorderDays', label: 'حد الطلب: نبّهني عندما يكفي المخزون أقل من (يوم)', type: 'number', value: c.reorderDays, min: 1 }) +
      fld({ id: 'wastePct', label: 'نسبة الهدر في العلف %', type: 'number', value: c.wastePct, step: '0.5', min: 0 }) +
      fld({ id: 'boostPct', label: 'زيادة علف العشار والمرضع %', type: 'number', value: c.boostPct, min: 0 }) + '</div></div>' +
      '<div class="form-sec"><p class="sub">مدة الحمل (يوم)</p><div class="fgrid">' + sps.map((s) => fld({ id: 'gest_' + s.id, label: s.name, type: 'number', value: c.gest[s.id], min: 30 })).join('') + '</div></div>' +
      '<div class="form-sec"><p class="sub">السعر السوقي التقديري للرأس (' + esc(cur()) + ')</p><div class="fgrid">' + C.CATS.filter((k) => sps.some((s) => s.id === k.sp)).map((k) => fld({ id: 'mk_' + k.id, label: spName(k.sp) + ': ' + k.name, type: 'number', value: c.market[k.id] || 0, min: 0 })).join('') + '</div></div>' +
      '<div class="acts" style="margin-top:18px"><button class="btn pri" type="submit">' + ic('check') + 'حفظ الإعدادات</button></div><p class="note" style="margin-top:8px">تغيير العملة يغيّر الرمز فقط ولا يحوّل الأسعار المسجلة.</p></form>' +
      '<section class="card"><div class="ch"><h2>الحظائر</h2><button class="btn sm" type="button" data-act="addPen">' + ic('plus') + 'حظيرة</button></div><div class="tw"><table class="stack"><thead><tr><th>الحظيرة</th><th class="n">الموجود</th><th class="n">السعة</th><th>الإشغال</th><th></th></tr></thead><tbody>' +
      S.pens.map((p) => { const n = D.live.filter((a) => a.pen === p.id).length; const pct = p.capacity ? (n / p.capacity) * 100 : 0; return '<tr><td class="h">' + esc(p.name) + '</td><td class="n" data-l="الموجود">' + nf(n) + '</td><td class="n" data-l="السعة">' + (p.capacity ? nf(p.capacity) : '—') + '</td><td data-l="الإشغال" style="min-width:7em"><div class="trk"><i class="' + (pct > 100 ? 'bad' : pct > 85 ? 'warn' : 'ink') + '" style="width:' + Math.min(100, pct).toFixed(0) + '%"></i></div></td><td class="n"><button class="ib" type="button" data-act="editPen" data-id="' + esc(p.id) + '" aria-label="تعديل ' + esc(p.name) + '">' + ic('edit') + '</button></td></tr>'; }).join('') +
      '</tbody></table></div></section>' +
      '<section class="card"><h2>المظهر</h2><div class="seg" role="group" aria-label="المظهر">' + [['auto', 'حسب الجهاز'], ['light', 'فاتح'], ['dark', 'داكن']].map(([v, t]) => '<button type="button" data-act="theme" data-id="' + v + '" aria-pressed="' + (theme === v) + '">' + t + '</button>').join('') + '</div></section>' +
      '<section class="card"><h2>البيانات</h2><p style="margin-bottom:12px">' + (Store.mode === 'db' ? 'البيانات محفوظة في قاعدة بيانات المنصة وتتزامن بين الجوال والكمبيوتر وكل من تشارك معه الرابط بصلاحية التعديل.' : 'البيانات محفوظة في هذا المتصفح فقط.') + '</p><div class="acts"><button class="btn" type="button" data-act="seed">إعادة تحميل البيانات التجريبية</button><button class="btn danger" type="button" data-act="wipe">' + ic('trash') + 'حذف كل البيانات</button></div></section>';
  };

  // ---------- النماذج ----------
  function fld(o) {
    const id = 'f-' + o.id;
    let input;
    if (o.type === 'select') input = '<select id="' + id + '" name="' + o.id + '"' + (o.req ? ' required' : '') + '>' + o.opts.map(([v, t]) => '<option value="' + esc(v) + '"' + (String(v) === String(o.value ?? '') ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select>';
    else if (o.type === 'textarea') input = '<textarea id="' + id + '" name="' + o.id + '" rows="2">' + esc(o.value) + '</textarea>';
    else input = '<input id="' + id + '" name="' + o.id + '" type="' + (o.type || 'text') + '" value="' + esc(o.value ?? '') + '"' + (o.step ? ' step="' + o.step + '"' : (o.type === 'number' ? ' step="any"' : '')) + (o.min != null ? ' min="' + o.min + '"' : '') + (o.req ? ' required' : '') + (o.type === 'number' ? ' inputmode="decimal"' : '') + (o.list ? ' list="' + o.list + '"' : '') + (o.ph ? ' placeholder="' + esc(o.ph) + '"' : '') + '>';
    return '<label class="fld' + (o.full ? ' full' : '') + '" data-f="' + o.id + '"' + (o.hide ? ' hidden' : '') + '><span>' + esc(o.label) + (o.req ? ' <b class="req">*</b>' : '') + '</span>' + input + (o.hint ? '<small>' + esc(o.hint) + '</small>' : '') + '</label>';
  }
  function dialog(o) {
    const ov = document.createElement('div');
    ov.className = 'ov';
    ov.innerHTML = '<form class="dlg' + (o.wide ? ' wide' : '') + '"><header><h2>' + esc(o.title) + '</h2><button type="button" class="ib" data-x aria-label="إغلاق">' + ic('close') + '</button></header><div class="dbody">' + o.body + '</div>' +
      (o.foot === false ? '' : '<footer>' + (o.foot || '<button class="btn pri" type="submit">' + ic('check') + (o.ok || 'حفظ') + '</button><button type="button" class="btn" data-x>إلغاء</button>') + '</footer>') + '</form>';
    $('#layer').appendChild(ov);
    document.body.classList.add('locked');
    const f = ov.querySelector('form');
    const close = () => { ov.remove(); if (!$('#layer').children.length) document.body.classList.remove('locked'); if (deferred) { deferred = false; render(); } };
    ov.addEventListener('click', (e) => { if (e.target === ov || e.target.closest('[data-x]')) close(); });
    f.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!o.onSubmit) return close();
      const btn = f.querySelector('[type=submit]');
      if (btn) btn.disabled = true;
      try {
        const r = await o.onSubmit(f, Object.fromEntries(new FormData(f)));
        if (r !== false) close();
      } catch (err) { if (!(err && err.code)) console.error(err); if (Store.readonly) close(); } finally { if (btn) btn.disabled = false; }
    });
    if (Store.readonly) { const ft = f.querySelector('footer'); if (ft && ![...ft.children].some((c) => getComputedStyle(c).display !== 'none' && !c.classList.contains('sp'))) ft.remove(); }
    if (o.onMount) o.onMount(f, close);
    return { f, close };
  }
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const ovs = $$('#layer .ov'); if (ovs.length) { ovs[ovs.length - 1].remove(); if (!$('#layer').children.length) document.body.classList.remove('locked'); } } });
  function confirmBox(title, text, okLabel, onOk) {
    dialog({ title, body: '<p>' + text + '</p>', foot: '<button class="btn pri" type="submit">' + esc(okLabel) + '</button><button type="button" class="btn" data-x>إلغاء</button>', onSubmit: async () => { await onOk(); } });
  }
  function toast(msg, undo) {
    const t = $('#toast');
    t.innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button type="button">تراجع</button>' : '');
    t.hidden = false;
    clearTimeout(toast.tm);
    if (undo) t.querySelector('button').onclick = () => { t.hidden = true; undo(); };
    toast.tm = setTimeout(() => { t.hidden = true; }, undo ? 7000 : 3200);
  }
  const opts = (arr) => arr.map((x) => (Array.isArray(x) ? x : [x, x]));
  const optHtml = (arr) => arr.map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + '</option>').join('');

  // ----- الفحل: من حلال العزبة أو من خارجها بالاسم -----
  const EXT = '__ext';
  const stTxt = (a) => (a.status === 'active' ? '' : ' (' + ((C.STATUS.find((s) => s.id === a.status) || {}).name || a.status) + ')');
  const sireOpts = (sp, skip) => [['', '—']].concat(
    S.animals.filter((x) => x.sp === sp && x.sex === 'm' && x.id !== skip && !(C.catById(x.cat) || {}).young)
      .sort((x, y) => (x.status !== 'active') - (y.status !== 'active') || String(x.tag).localeCompare(String(y.tag), 'ar', { numeric: true }))
      .map((x) => [x.id, aText(x) + stTxt(x)]),
    [[EXT, 'فحل من خارج العزبة']]);
  const sireTxt = (D, id, name) => (id && D.amap[id] ? aText(D.amap[id]) : name ? name + ' (من خارج العزبة)' : '');
  function sireFields(key, label, sp, id, name, o) {
    o = o || {};
    const v = id || (name ? EXT : '');
    return fld({ id: key, label, type: 'select', value: v, opts: sireOpts(sp, o.skip) }) +
      fld({ id: key + 'Name', label: o.nameLabel || 'اسم الفحل', value: name || '', hide: v !== EXT, ph: 'مثال: فحل عزبة الجيران' });
  }
  function bindSire(f, key, skip) {
    const sel = f.elements[key];
    const upd = () => { $('[data-f=' + key + 'Name]', f).hidden = sel.value !== EXT; };
    sel.addEventListener('change', upd);
    return {
      refill: (sp) => { const was = sel.value; sel.innerHTML = optHtml(sireOpts(sp, skip)); sel.value = was === EXT ? EXT : ''; upd(); },
      set: (id, name) => { sel.value = id || (name ? EXT : ''); f.elements[key + 'Name'].value = name || ''; upd(); },
    };
  }
  const sireVal = (v, key) => (v[key] === EXT ? { id: '', name: (v[key + 'Name'] || '').trim() } : { id: v[key] || '', name: '' });

  // يبقي سجل التلقيح متوافقاً مع بيانات التلقيح في بطاقة الأنثى: التصحيح يعدّل السجل، والتلقيح الجديد يُضاف
  async function syncMating(prev, next) {
    const p = prev || {};
    if ((p.matedOn || '') === (next.matedOn || '') && (p.mateSire || '') === (next.mateSire || '') && (p.mateSireName || '') === (next.mateSireName || '')) return;
    const cur = p.matedOn ? S.events.filter((e) => e.kind === 'mating' && e.date === p.matedOn && (e.animals || []).includes(p.id)).sort((x, y) => (y.ts || 0) - (x.ts || 0))[0] : null;
    const inCycle = ['ملقحة', 'عشار'].includes(p.repro);
    const detach = async (e) => { const rest = e.animals.filter((x) => x !== p.id); if (rest.length) await put('events', Object.assign({}, e, { animals: rest })); else await del('events', e.id); };
    const fresh = () => put('events', { id: uid('ev'), kind: 'mating', title: 'تلقيح', date: next.matedOn, animals: [next.id], sire: next.mateSire || '', sireName: next.mateSireName || '', cost: 0, note: '', ts: Date.now() });
    if (!next.matedOn) { if (cur && inCycle) await detach(cur); return; }
    if (cur && (inCycle || p.matedOn === next.matedOn)) {
      if (cur.animals.length === 1) await put('events', Object.assign({}, cur, { date: next.matedOn, sire: next.mateSire || '', sireName: next.mateSireName || '' }));
      else { await detach(cur); await fresh(); }
      return;
    }
    await fresh();
  }

  // ----- حيوان -----
  function animalForm(a) {
    const D = derive();
    const isNew = !a;
    const sps = spOn(D);
    a = a || { sp: UI.herd.sp || (sps[0] || C.SPECIES[0]).id, status: 'active', health: 'سليم', origin: 'مولود', repro: '' };
    if (isNew) { a.cat = C.CATS.find((c) => c.sp === a.sp && c.breeder).id; a.tag = nextTag(a.sp); a.pen = (S.pens.find((p) => D.live.some((x) => x.pen === p.id && x.sp === a.sp)) || S.pens[0] || {}).id || ''; a.born = ''; }
    const isF = (a.sex || (C.catById(a.cat) || {}).sex || 'f') === 'f';
    const females = (sp) => [['', '—']].concat(S.animals.filter((x) => x.sp === sp && x.sex === 'f' && (C.catById(x.cat) || {}).breeder).map((x) => [x.id, aText(x)]));
    const body = '<div class="fgrid">' +
      fld({ id: 'sp', label: 'النوع', type: 'select', value: a.sp, opts: C.SPECIES.filter((s) => s.id === a.sp || sps.includes(s)).map((s) => [s.id, s.name]), req: true }) +
      fld({ id: 'cat', label: 'الفئة', type: 'select', value: a.cat, opts: C.CATS.filter((c) => c.sp === a.sp).map((c) => [c.id, c.name]), req: true }) +
      fld({ id: 'sex', label: 'الجنس', type: 'select', value: a.sex || (C.catById(a.cat) || {}).sex || 'f', opts: [['f', 'أنثى'], ['m', 'ذكر']] }) +
      fld({ id: 'tag', label: 'رقم الوسم', value: a.tag, req: true }) +
      fld({ id: 'name', label: 'الاسم (اختياري)', value: a.name || '' }) +
      fld({ id: 'breed', label: 'السلالة', value: a.breed || C.BREEDS[a.sp][0], list: 'breedList' }) +
      fld({ id: 'born', label: 'تاريخ الميلاد', type: 'date', value: a.born || '' }) +
      fld({ id: 'weight', label: 'الوزن (كجم)', type: 'number', value: a.weight || '', min: 0 }) +
      fld({ id: 'pen', label: 'الحظيرة', type: 'select', value: a.pen || '', opts: [['', '—']].concat(S.pens.map((p) => [p.id, p.name])) }) +
      fld({ id: 'health', label: 'الحالة الصحية', type: 'select', value: a.health || 'سليم', opts: opts(C.HEALTH) }) +
      fld({ id: 'dam', label: 'الأم', type: 'select', value: a.dam || '', opts: females(a.sp) }) +
      sireFields('sire', 'الأب (الفحل)', a.sp, a.sire, a.sireName, { skip: a.id, nameLabel: 'اسم الأب' }) +
      fld({ id: 'origin', label: 'المصدر', type: 'select', value: a.origin || 'مولود', opts: [['مولود', 'مولود في العزبة'], ['شراء', 'شراء']] }) +
      fld({ id: 'buyPrice', label: 'سعر الشراء', type: 'number', value: a.buyPrice || '', min: 0, hide: a.origin !== 'شراء' }) +
      fld({ id: 'buyDate', label: 'تاريخ الشراء', type: 'date', value: a.buyDate || (isNew ? C.today() : ''), hide: a.origin !== 'شراء' }) +
      fld({ id: 'note', label: 'ملاحظات (لون، علامات، طبع)', type: 'textarea', value: a.note || '', full: true }) +
      '</div>' +
      '<div class="form-sec" data-sec="mate"' + (isF ? '' : ' hidden') + '><p class="sub">بيانات التلقيح</p><p class="note">آخر تلقيح لهذه الأنثى والفحل الذي لقّحها. يُحسب منه موعد الولادة، ويُضاف إلى سجلها وسجل التلقيح.</p><div class="fgrid">' +
      fld({ id: 'matedOn', label: 'تاريخ التلقيح', type: 'date', value: a.matedOn || '' }) +
      sireFields('mateSire', 'الفحل الملقح', a.sp, a.mateSire, a.mateSireName) +
      fld({ id: 'repro', label: 'الحالة التناسلية', type: 'select', value: a.repro || '', opts: [['', '—'], ['ملقحة', 'ملقحة'], ['عشار', 'عشار (حامل)'], ['مرضع', 'مرضع'], ['حايل', 'حايل (غير حامل)']] }) +
      '</div><p class="note" data-due></p></div>' +
      '<datalist id="breedList">' + C.BREEDS[a.sp].map((b) => '<option value="' + esc(b) + '">').join('') + '</datalist>' +
      (isNew ? '<label class="cb" data-f="addMoney"' + (a.origin !== 'شراء' ? ' hidden' : '') + '><input type="checkbox" name="addMoney" checked> تسجيل سعر الشراء كمصروف في المالية</label>' : '');
    dialog({
      title: isNew ? 'إضافة حيوان' : 'تعديل ' + aText(a), body, wide: true,
      onMount: (f) => {
        const sp = f.elements.sp, cat = f.elements.cat;
        const father = bindSire(f, 'sire', a.id), mate = bindSire(f, 'mateSire');
        const sexUpd = () => { $('[data-sec=mate]', f).hidden = f.elements.sex.value !== 'f'; };
        const dueUpd = () => { const d = f.elements.matedOn.value; $('[data-due]', f).textContent = d ? 'الولادة المتوقعة إذا ثبت الحمل: ' + ddyT(C.addDays(d, num(D.c.gest[sp.value]) || C.spById(sp.value).gest)) : ''; };
        const sync = () => {
          const s = sp.value;
          if (!C.CATS.some((c) => c.id === cat.value && c.sp === s)) {
            cat.innerHTML = C.CATS.filter((c) => c.sp === s).map((c) => '<option value="' + c.id + '">' + esc(c.name) + '</option>').join('');
            f.elements.dam.innerHTML = females(s).map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + '</option>').join('');
            father.refill(s); mate.refill(s);
            $('#breedList', f).innerHTML = C.BREEDS[s].map((b) => '<option value="' + esc(b) + '">').join('');
            f.elements.breed.value = C.BREEDS[s][0];
            if (isNew) { f.elements.tag.value = nextTag(s); const pn = S.pens.find((p) => D.live.some((x) => x.pen === p.id && x.sp === s)); if (pn) f.elements.pen.value = pn.id; }
          }
          const c = C.catById(cat.value);
          if (c && c.sex) f.elements.sex.value = c.sex;
          sexUpd(); dueUpd();
        };
        sp.addEventListener('change', sync);
        cat.addEventListener('change', sync);
        f.elements.sex.addEventListener('change', sexUpd);
        f.elements.matedOn.addEventListener('change', () => { if (f.elements.matedOn.value && ['', 'حايل'].includes(f.elements.repro.value)) f.elements.repro.value = 'ملقحة'; dueUpd(); });
        dueUpd();
        f.elements.origin.addEventListener('change', () => { const b = f.elements.origin.value === 'شراء'; $('[data-f=buyPrice]', f).hidden = !b; $('[data-f=buyDate]', f).hidden = !b; if (isNew) $('[data-f=addMoney]', f).hidden = !b; });
      },
      onSubmit: async (f, v) => {
        const tag = v.tag.trim();
        if (S.animals.some((x) => x.tag === tag && x.id !== a.id)) { toast('رقم الوسم مستخدم لحيوان آخر'); return false; }
        const fem = v.sex === 'f';
        const father = sireVal(v, 'sire');
        const mate = fem ? sireVal(v, 'mateSire') : { id: '', name: '' };
        const matedOn = fem ? v.matedOn : '';
        if (v.sire === EXT && !father.name) { toast('اكتب اسم الأب'); return false; }
        if (fem && v.mateSire === EXT && !mate.name) { toast('اكتب اسم الفحل الملقح'); return false; }
        if ((mate.id || mate.name) && !matedOn) { toast('أدخل تاريخ التلقيح'); return false; }
        if (matedOn && matedOn > C.today()) { toast('تاريخ التلقيح لا يكون بعد اليوم'); return false; }
        if (matedOn && v.born && matedOn < v.born) { toast('تاريخ التلقيح قبل تاريخ الميلاد'); return false; }
        const o = Object.assign({}, a, {
          id: a.id || uid('a'), sp: v.sp, cat: v.cat, sex: v.sex, tag, name: v.name.trim(), breed: v.breed.trim(), born: v.born, weight: num(v.weight),
          pen: v.pen, health: v.health, repro: fem ? v.repro : '', matedOn, mateSire: mate.id, mateSireName: mate.name, dam: v.dam, sire: father.id, sireName: father.name,
          origin: v.origin, buyPrice: v.origin === 'شراء' ? num(v.buyPrice) : 0, buyDate: v.origin === 'شراء' ? v.buyDate : '', note: v.note.trim(), ts: a.ts || Date.now(),
        });
        await put('animals', o);
        await syncMating(isNew ? null : a, o);
        if (isNew && v.addMoney && o.origin === 'شراء' && o.buyPrice > 0) await put('money', { id: uid('mn'), kind: 'exp', cat: 'شراء حلال', amount: o.buyPrice, date: o.buyDate || C.today(), note: 'شراء ' + catName(o.cat) + ' ' + o.tag, animal: o.id, ts: Date.now() });
        toast(isNew ? 'أضيف ' + aText(o) : 'حُفظت التعديلات');
      },
    });
  }
  function animalView(id) {
    const D = derive();
    const a = D.amap[id];
    if (!a) return;
    const r = D.c.rations[a.cat] || {};
    const mult = (a.repro === 'عشار' || a.repro === 'مرضع' ? 1 + D.c.boostPct / 100 : 1) * (1 + D.c.wastePct / 100);
    let dayKg = 0, dayCost = 0;
    Object.keys(r).forEach((k) => { const q = num(r[k]) * mult; dayKg += q; dayCost += q * C.perKg(D.itemMap[k]); });
    const since = a.origin === 'شراء' && a.buyDate ? a.buyDate : a.born;
    const daysIn = since ? Math.max(0, C.diffDays(since, a.status === 'active' ? D.t : (a.statusDate || D.t))) : 0;
    const kids = S.animals.filter((x) => x.dam === a.id || x.sire === a.id);
    const evs = S.events.filter((e) => (e.animals || []).includes(a.id) || (e.babies || []).includes(a.id)).sort((x, y) => (x.date < y.date ? 1 : -1));
    const preg = a.repro === 'عشار' && a.matedOn ? C.addDays(a.matedOn, D.c.gest[a.sp]) : '';
    const live = a.status === 'active';
    const facts = (rows) => '<div class="facts">' + rows.map(([k, v]) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>';
    const matings = S.events.filter((e) => e.kind === 'mating' && (e.animals || []).includes(a.id)).length;
    const mateBox = a.sex === 'f' ? '<div><p class="sub">بيانات التلقيح</p>' + facts([
      ['الحالة التناسلية', a.repro || '—'],
      ['تاريخ التلقيح', a.matedOn ? ddyT(a.matedOn) + ' · ' + rel(C.diffDays(D.t, a.matedOn)) : '—'],
      ['الفحل الملقح', sireTxt(D, a.mateSire, a.mateSireName) || '—'],
      ['الولادة المتوقعة', preg ? ddyT(preg) + ' · ' + rel(C.diffDays(D.t, preg)) : '—'],
      ['آخر ولادة', a.lastBirth ? ddyT(a.lastBirth) : '—'],
      ['مرات التلقيح المسجلة', nf(matings)]]) + '</div>' : '';
    const servedBy = a.sex === 'm' ? S.animals.filter((x) => x.mateSire === a.id && x.matedOn).sort((x, y) => (x.matedOn < y.matedOn ? 1 : -1)) : [];
    const servedBox = servedBy.length ? '<div><p class="sub">الإناث الملقحة منه (' + nf(servedBy.length) + ')</p><div class="chips">' + servedBy.map((x) => '<button class="chip line" type="button" data-act="animal" data-id="' + esc(x.id) + '">' + esc(aText(x)) + ' · ' + esc(ddyT(x.matedOn)) + (x.repro ? ' · ' + esc(x.repro) : '') + '</button>').join('') + '</div></div>' : '';
    const body = '<div class="ahead">' + glyph(a.sp, 'big') + '<div><h3>' + aLabel(a) + '</h3><p class="mute">' + esc(spName(a.sp)) + ' · ' + esc(catName(a.cat)) + ' · ' + (a.sex === 'm' ? 'ذكر' : 'أنثى') + ' · ' + esc(a.breed || '') + '</p><div class="chips" style="margin-top:6px">' + chipsFor(a) + '</div></div></div>' +
      '<div class="facts">' +
      [['العمر', ageTxt(a.born) + (a.born ? ' · ' + ddyT(a.born) : '')], ['الوزن', a.weight ? kgT(a.weight) : '—'], ['الحظيرة', penName(D, a.pen)], ['المصدر', a.origin === 'شراء' ? 'شراء ' + (a.buyPrice ? monT(a.buyPrice) : '') : 'مولود في العزبة'],
        ['الأم', a.dam && D.amap[a.dam] ? aText(D.amap[a.dam]) : '—'], ['الأب', sireTxt(D, a.sire, a.sireName) || '—'],
        ['علفه اليومي', kgT(dayKg) + ' · ' + monT(dayCost, 2)], ['علف شهري', kgT(dayKg * 30) + ' · ' + monT(dayCost * 30)],
        ['تكلفة علف تقديرية', monT(dayCost * daysIn) + ' خلال ' + daysW(daysIn)], ['القيمة السوقية', monT(num(D.c.market[a.cat]))]]
        .concat(a.status !== 'active' ? [[(C.STATUS.find((s) => s.id === a.status) || {}).name || '', ddyT(a.statusDate) + (a.salePrice ? ' · ' + monT(a.salePrice) : '')]] : [])
        .map(([k, v]) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>' +
      (a.note ? '<p class="banner info">' + esc(a.note) + '</p>' : '') + mateBox + servedBox +
      (Object.keys(r).length ? '<div><p class="sub">مقادير العلف (كجم يومياً)</p><p>' + Object.keys(r).filter((k) => num(r[k]) > 0).map((k) => esc((D.itemMap[k] || {}).name || k) + ' ' + nf(num(r[k]) * mult, 2)).join(' · ') + '</p></div>' : '') +
      (kids.length ? '<div><p class="sub">النسل (' + kids.length + ')</p><div class="chips">' + kids.map((k) => '<button class="chip line" type="button" data-act="animal" data-id="' + esc(k.id) + '">' + esc(aText(k)) + ' · ' + esc(catName(k.cat)) + '</button>').join('') + '</div></div>' : '') +
      '<div><p class="sub">السجل</p>' + (evs.length ? '<ul class="tl">' + evs.slice(0, 20).map((e) => '<li><time>' + dd(e.date) + '</time><div><b>' + esc(evName(e.kind)) + '</b> · ' + esc(e.title) + (e.weight ? ' ' + kg(e.weight) : '') + (e.result ? ' · ' + esc(e.result) : '') + (e.kind === 'mating' && (e.sire || e.sireName) ? ' · الفحل ' + esc(sireTxt(D, e.sire, e.sireName)) : '') + (e.note ? '<small>' + esc(e.note) + '</small>' : '') + '</div></li>').join('') + '</ul>' : '<p class="note">لا سجلات بعد.</p>') + '</div>';
    const foot = '<button type="button" class="btn pri" data-act="editAnimal" data-id="' + esc(a.id) + '">' + ic('edit') + 'تعديل</button>' +
      (live ? '<button type="button" class="btn" data-act="weigh" data-id="' + esc(a.id) + '">' + ic('scale') + 'وزن</button><button type="button" class="btn" data-act="eventFor" data-id="' + esc(a.id) + '">' + ic('health') + 'علاج / تحصين</button>' +
        (a.sex === 'f' && (C.catById(a.cat) || {}).breeder ? '<button type="button" class="btn" data-act="birth" data-id="' + esc(a.id) + '">' + ic('heart') + 'ولادة</button>' : '') +
        '<button type="button" class="btn" data-act="sell" data-id="' + esc(a.id) + '">بيع</button><button type="button" class="btn" data-act="gone" data-id="' + esc(a.id) + '">نفوق / ذبح</button>' : '<button type="button" class="btn" data-act="restore" data-id="' + esc(a.id) + '">إرجاعه للموجود</button>') +
      '<span class="sp"></span><button type="button" class="btn danger" data-act="delAnimal" data-id="' + esc(a.id) + '">' + ic('trash') + 'حذف</button>';
    dialog({ title: catName(a.cat) + ' ' + aText(a), body, wide: true, foot });
  }
  function closeAll() { $$('#layer .ov').forEach((o) => o.remove()); document.body.classList.remove('locked'); }
  function closeTop() { const ovs = $$('#layer .ov'); if (ovs.length) ovs[ovs.length - 1].querySelector('[data-x]').click(); }
  function statusForm(a, mode) {
    const sell = mode === 'sell';
    const D = derive();
    dialog({
      title: (sell ? 'بيع ' : 'نفوق أو ذبح ') + aText(a),
      body: '<div class="fgrid">' + (sell ? fld({ id: 'price', label: 'سعر البيع', type: 'number', value: D.c.market[a.cat] || '', min: 0, req: true }) : fld({ id: 'st', label: 'الحالة', type: 'select', value: 'dead', opts: [['dead', 'نافق'], ['slaughtered', 'مذبوح']] })) +
        fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) + fld({ id: 'note', label: sell ? 'المشتري / ملاحظة' : 'السبب', value: '', full: true }) + '</div>',
      ok: sell ? 'تسجيل البيع' : 'تسجيل',
      onSubmit: async (f, v) => {
        const o = Object.assign({}, a, { status: sell ? 'sold' : v.st, statusDate: v.date, salePrice: sell ? num(v.price) : 0, note: v.note ? (a.note ? a.note + ' · ' : '') + v.note : a.note });
        await put('animals', o);
        if (sell && num(v.price) > 0) await put('money', { id: uid('mn'), kind: 'inc', cat: 'بيع حلال', amount: num(v.price), date: v.date, note: 'بيع ' + catName(a.cat) + ' ' + a.tag + (v.note ? ' · ' + v.note : ''), animal: a.id, ts: Date.now() });
        toast(sell ? 'سُجّل البيع وأضيف للإيرادات' : 'سُجّلت الحالة');
      },
    });
  }
  function weighForm(a) {
    dialog({
      title: 'وزن ' + aText(a),
      body: '<div class="fgrid">' + fld({ id: 'weight', label: 'الوزن (كجم)', type: 'number', value: a.weight || '', min: 0, req: true }) + fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) + '</div>' + (a.weight ? '<p class="note">الوزن السابق ' + kgT(a.weight) + '</p>' : ''),
      onSubmit: async (f, v) => {
        await put('events', { id: uid('ev'), kind: 'weight', title: 'وزن', date: v.date, animals: [a.id], weight: num(v.weight), cost: 0, note: a.weight ? 'التغير ' + (num(v.weight) - a.weight >= 0 ? '+' : '') + nf(num(v.weight) - a.weight, 1) + ' كجم' : '', ts: Date.now() });
        await put('animals', Object.assign({}, a, { weight: num(v.weight) }));
        toast('سُجّل الوزن');
      },
    });
  }

  // ----- صنف -----
  function itemForm(it) {
    const isNew = !it;
    it = it || { cat: 'roughage', unit: 'كيس', unitKg: 40, price: 0 };
    dialog({
      title: isNew ? 'صنف جديد' : 'تعديل ' + it.name,
      body: '<div class="fgrid">' + fld({ id: 'name', label: 'اسم الصنف', value: it.name || '', req: true }) + fld({ id: 'cat', label: 'التصنيف', type: 'select', value: it.cat, opts: C.ITEM_CATS.map((c) => [c.id, c.name]) }) +
        fld({ id: 'unit', label: 'وحدة الشراء', value: it.unit, list: 'unitList', req: true }) + fld({ id: 'unitKg', label: 'وزن الوحدة (كجم)', type: 'number', value: it.unitKg, min: 0, hint: 'للأعلاف: 40 للكيس مثلاً. اتركه 0 للأدوية والمستلزمات (تُعدّ بالحبة أو الجرعة)' }) +
        fld({ id: 'price', label: 'سعر الوحدة', type: 'number', value: it.price, min: 0, req: true }) + fld({ id: 'minQty', label: 'الحد الأدنى (للأدوية بالوحدة)', type: 'number', value: it.minQty || '', min: 0 }) +
        fld({ id: 'supplier', label: 'المورد', value: it.supplier || '', full: true }) + '</div><datalist id="unitList"><option value="كيس"><option value="بالة"><option value="قالب"><option value="كرتون"><option value="جرعة"><option value="عبوة"><option value="حبة"></datalist>',
      onSubmit: async (f, v) => {
        const o = Object.assign({}, it, { id: it.id || uid('i'), name: v.name.trim(), cat: v.cat, unit: v.unit.trim(), unitKg: num(v.unitKg), price: num(v.price), minQty: num(v.minQty), supplier: v.supplier.trim() });
        await put('items', o);
        toast(isNew ? 'أضيف الصنف' : 'حُفظ الصنف');
      },
    });
  }
  function itemView(id) {
    const D = derive();
    const it = D.itemMap[id];
    if (!it) return;
    const q = D.stock[id] || 0;
    const mv = S.moves.filter((m) => (m.lines || []).some((l) => l.item === id)).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : (b.ts || 0) - (a.ts || 0))).slice(0, 30);
    const n = D.need.byItem[id] || 0;
    const users = C.CATS.filter((c) => num((D.c.rations[c.id] || {})[id]) > 0 && D.need.byCat[c.id]);
    const body = '<div class="facts">' + [['المتوفر', C.isFeed(it) ? kgT(q) + ' ≈ ' + nf(q / it.unitKg, 1) + ' ' + it.unit : nf(q) + ' ' + it.unit], ['القيمة', monT(Math.max(0, q) * C.unitCost(it))], ['السعر', monT(it.price, 2) + ' / ' + it.unit + (C.isFeed(it) ? ' (' + monT(C.perKg(it), 2) + ' للكيلو)' : '')], ['المورد', it.supplier || '—']]
      .concat(n ? [['الاستهلاك اليومي', kgT(n)], ['الاستهلاك الشهري', kgT(n * 30) + ' · ' + nf(Math.ceil((n * 30) / it.unitKg)) + ' ' + it.unit], ['يكفي', daysW(Math.floor(Math.min(D.daysLeft(id), 999)))], ['تكلفة شهرية', monT(n * 30 * C.perKg(it))]] : [])
      .map(([k, v]) => '<div><span>' + esc(k) + '</span><b>' + esc(v) + '</b></div>').join('') + '</div>' +
      (users.length ? '<div><p class="sub">يدخل في علف</p><p>' + users.map((c) => esc(spName(c.sp) + ' ' + c.name) + ' ' + nf(num(D.c.rations[c.id][id]), 2) + ' كجم × ' + nf(D.need.byCat[c.id].heads)).join(' · ') + '</p></div>' : '') +
      '<div><p class="sub">الحركات</p>' + (mv.length ? '<ul class="tl">' + mv.map((m) => { const l = m.lines.find((x) => x.item === id); return '<li><time>' + dd(m.date) + '</time><div><b>' + ({ in: 'وارد', out: 'صرف', waste: 'تالف', count: 'جرد' }[m.type]) + '</b> ' + (C.isFeed(it) ? kgT(l.qty) : nf(l.qty) + ' ' + esc(it.unit)) + (l.cost ? ' · ' + mon(l.cost) : '') + '<small>' + esc(m.note || '') + '</small></div></li>'; }).join('') + '</ul>' : '<p class="note">لا حركات.</p>') + '</div>';
    dialog({
      title: it.name, body, wide: true,
      foot: '<button type="button" class="btn pri" data-act="buy" data-id="' + esc(id) + '">' + ic('in') + 'شراء</button><button type="button" class="btn" data-act="editItem" data-id="' + esc(id) + '">' + ic('edit') + 'تعديل</button><span class="sp"></span><button type="button" class="btn danger" data-act="delItem" data-id="' + esc(id) + '">' + ic('trash') + 'حذف</button>',
    });
  }

  // ----- حركات المخزون -----
  function lineRow(D, l, mode) {
    const list = D.items.filter((it) => (mode === 'ration' ? C.isFeed(it) : true));
    const it = D.itemMap[l.item] || list[0];
    const inMode = mode === 'in';
    return '<div class="ln"><label class="lsel">الصنف<select class="cell" data-k="item">' + list.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === (it && it.id) ? ' selected' : '') + '>' + esc(x.name) + '</option>').join('') + '</select></label>' +
      (inMode ? '<label><span>الكمية <span data-u>' + esc(it ? it.unit : '') + '</span></span><input class="cell" data-k="units" type="number" step="any" min="0" inputmode="decimal" value="' + esc(l.units ?? '') + '"></label><label>سعر الوحدة<input class="cell" data-k="price" type="number" step="any" min="0" inputmode="decimal" value="' + esc(l.price ?? (it ? it.price : '')) + '"></label>'
        : '<label><span>الكمية <span data-u>' + esc(it ? (C.isFeed(it) ? 'كجم' : it.unit) : '') + '</span></span><input class="cell" data-k="qty" type="number" step="any" min="0" inputmode="decimal" value="' + esc(l.qty ?? '') + '"></label><label class="mute" style="align-self:center" data-eq></label>') +
      '<button type="button" class="ib" data-rm aria-label="حذف السطر">' + ic('trash') + '</button><div class="tot" data-tot></div></div>';
  }
  function bindLines(f, D, mode) {
    const box = $('.lines', f);
    const upd = () => {
      let total = 0, totalKg = 0;
      $$('.ln', box).forEach((row) => {
        const it = D.itemMap[$('[data-k=item]', row).value];
        if (!it) return;
        const u = $('[data-u]', row);
        if (mode === 'in') {
          u.textContent = it.unit;
          const units = num($('[data-k=units]', row).value), price = num($('[data-k=price]', row).value);
          total += units * price; totalKg += C.isFeed(it) ? units * it.unitKg : 0;
          $('[data-tot]', row).innerHTML = units ? (C.isFeed(it) ? nf(units * it.unitKg) + ' كجم · ' : '') + 'المجموع ' + mon(units * price) : '';
        } else {
          u.textContent = C.isFeed(it) ? 'كجم' : it.unit;
          const q = num($('[data-k=qty]', row).value);
          total += q * C.unitCost(it); totalKg += C.isFeed(it) ? q : 0;
          $('[data-eq]', row).innerHTML = C.isFeed(it) && q ? '≈ ' + nf(q / it.unitKg, 1) + ' ' + esc(it.unit) : '';
          $('[data-tot]', row).innerHTML = q ? 'القيمة ' + mon(q * C.unitCost(it)) + ' · المتوفر ' + (C.isFeed(it) ? kgT(D.stock[it.id] || 0) : nf(D.stock[it.id] || 0) + ' ' + esc(it.unit)) : '';
        }
      });
      const s = $('[data-sum]', f);
      if (s) s.innerHTML = '<span>' + (mode === 'in' ? 'إجمالي الفاتورة' : 'القيمة') + (totalKg ? ' · ' + kgT(totalKg) : '') + '</span><b>' + mon(total) + '</b>';
    };
    box.addEventListener('input', upd);
    box.addEventListener('change', (e) => {
      if (e.target.dataset.k === 'item' && mode === 'in') { const it = D.itemMap[e.target.value]; const p = $('[data-k=price]', e.target.closest('.ln')); if (it && p) p.value = it.price; }
      upd();
    });
    box.addEventListener('click', (e) => { if (e.target.closest('[data-rm]')) { e.target.closest('.ln').remove(); upd(); } });
    $('[data-addline]', f).addEventListener('click', () => { box.insertAdjacentHTML('beforeend', lineRow(D, {}, mode)); upd(); });
    upd();
  }
  function readLines(f) {
    return $$('.ln', f).map((row) => { const o = {}; $$('[data-k]', row).forEach((el) => { o[el.dataset.k] = el.dataset.k === 'item' ? el.value : num(el.value); }); return o; });
  }
  function purchaseForm(pre) {
    const D = derive();
    const lines = pre && pre.length ? pre : [{}];
    dialog({
      title: 'وارد مخزون (فاتورة شراء)', wide: true,
      body: '<div class="fgrid">' + fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) + fld({ id: 'supplier', label: 'المورد', value: (D.itemMap[lines[0].item] || {}).supplier || '', list: 'supList' }) + fld({ id: 'note', label: 'رقم الفاتورة / ملاحظة', value: '' }) + '</div>' +
        '<datalist id="supList">' + Array.from(new Set(S.items.map((i) => i.supplier).filter(Boolean))).map((s) => '<option value="' + esc(s) + '">').join('') + '</datalist>' +
        '<div class="lines">' + lines.map((l) => lineRow(D, l, 'in')).join('') + '</div><div><button type="button" class="btn sm" data-addline>' + ic('plus') + 'إضافة صنف</button></div><div class="sum" data-sum></div>' +
        '<label class="cb"><input type="checkbox" name="updPrice" checked> تحديث سعر الصنف بآخر سعر شراء</label>',
      ok: 'حفظ الفاتورة',
      onMount: (f) => bindLines(f, D, 'in'),
      onSubmit: async (f, v) => {
        const ls = readLines(f).filter((l) => l.units > 0 && D.itemMap[l.item]);
        if (!ls.length) { toast('أدخل كمية صنف واحد على الأقل'); return false; }
        const out = ls.map((l) => { const it = D.itemMap[l.item]; return { item: l.item, units: l.units, qty: C.isFeed(it) ? l.units * it.unitKg : l.units, cost: Math.round(l.units * l.price * 100) / 100 }; });
        await put('moves', { id: uid('mv'), type: 'in', date: v.date, supplier: v.supplier.trim(), note: v.note.trim() || 'فاتورة شراء', lines: out, ts: Date.now() });
        if (v.updPrice) for (const l of ls) { const it = D.itemMap[l.item]; if (l.price > 0 && l.price !== it.price) await put('items', Object.assign({}, it, { price: l.price, supplier: v.supplier.trim() || it.supplier })); }
        toast('حُفظت الفاتورة وأضيفت للمخزون والمالية');
      },
    });
  }
  function issueForm() {
    const D = derive();
    dialog({
      title: 'صرف أو تالف', wide: true,
      body: '<div class="fgrid">' + fld({ id: 'type', label: 'النوع', type: 'select', value: 'out', opts: [['out', 'صرف (استهلاك)'], ['waste', 'تالف / هدر']] }) + fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) + fld({ id: 'note', label: 'السبب / ملاحظة', value: '' }) + '</div>' +
        '<div class="lines">' + lineRow(D, {}, 'out') + '</div><div><button type="button" class="btn sm" data-addline>' + ic('plus') + 'إضافة صنف</button></div><div class="sum" data-sum></div>',
      onMount: (f) => bindLines(f, D, 'out'),
      onSubmit: async (f, v) => {
        const ls = readLines(f).filter((l) => l.qty > 0).map((l) => ({ item: l.item, qty: l.qty }));
        if (!ls.length) { toast('أدخل الكمية'); return false; }
        await put('moves', { id: uid('mv'), type: v.type, date: v.date, note: v.note.trim() || (v.type === 'waste' ? 'تالف' : 'صرف'), lines: ls, ts: Date.now() });
        toast('سُجّل ' + (v.type === 'waste' ? 'التالف' : 'الصرف'));
      },
    });
  }
  function rationForm() {
    const D = derive();
    const lr = lastRationDate();
    const miss = lr ? Math.max(1, C.diffDays(lr, D.t)) : 1;
    const feeds = D.items.filter((i) => C.isFeed(i) && D.need.byItem[i.id] > 0);
    dialog({
      title: 'تسجيل علف اليوم', wide: true,
      body: '<p>الكميات محسوبة من مقادير العلف × ' + nf(D.live.length) + ' رأس موجود (مع الهدر وزيادة العشار والمرضع). عدّلها إن صرفت غير ذلك.</p>' +
        '<div class="fgrid">' + fld({ id: 'date', label: 'التاريخ', type: 'date', value: D.t, req: true }) + fld({ id: 'days', label: 'عدد الأيام', type: 'number', value: miss, min: 1, hint: miss > 1 ? 'آخر صرف علف مسجل ' + ddyT(lr) + '، فاقترحنا ' + daysW(miss) : 'يوم واحد' }) + '</div>' +
        '<div class="tw"><table><thead><tr><th>الصنف</th><th class="n">ليوم واحد (كجم)</th><th class="n">المجموع</th><th class="n">المتوفر</th></tr></thead><tbody>' +
        feeds.map((it) => '<tr><td>' + esc(it.name) + '</td><td class="n"><input class="cell" style="max-width:8em" data-rid="' + esc(it.id) + '" type="number" step="any" min="0" inputmode="decimal" value="' + (Math.round(D.need.byItem[it.id] * 10) / 10) + '"></td><td class="n" data-rt="' + esc(it.id) + '"></td><td class="n">' + kg(D.stock[it.id] || 0) + '</td></tr>').join('') + '</tbody></table></div><div class="sum" data-sum></div>',
      ok: 'تسجيل الصرف',
      onMount: (f) => {
        const upd = () => {
          const days = Math.max(1, num(f.elements.days.value));
          let t = 0, c = 0;
          $$('[data-rid]', f).forEach((inp) => { const q = num(inp.value) * days; t += q; c += q * C.perKg(D.itemMap[inp.dataset.rid]); $('[data-rt="' + inp.dataset.rid + '"]', f).innerHTML = kg(q); });
          $('[data-sum]', f).innerHTML = '<span>إجمالي الصرف ' + kgT(t) + '</span><b>' + mon(c) + '</b>';
        };
        f.addEventListener('input', upd); upd();
      },
      onSubmit: async (f, v) => {
        const days = Math.max(1, Math.round(num(v.days)));
        const lines = $$('[data-rid]', f).map((inp) => ({ item: inp.dataset.rid, qty: Math.round(num(inp.value) * days * 10) / 10 })).filter((l) => l.qty > 0);
        if (!lines.length) return;
        await put('moves', { id: uid('mv'), type: 'out', date: v.date, ration: true, days, note: days > 1 ? 'علف ' + daysW(days) : 'علف يومي', lines, ts: Date.now() });
        toast('سُجّل صرف العلف وخُصم من المخزون');
      },
    });
  }
  function countForm() {
    const D = derive();
    dialog({
      title: 'جرد المخزون', wide: true,
      body: '<p>أدخل الكمية الفعلية الموجودة. تُحفظ الأصناف التي تغيرت فقط، وتصبح نقطة بداية جديدة لحساب المخزون.</p><div class="fgrid">' + fld({ id: 'date', label: 'تاريخ الجرد', type: 'date', value: D.t, req: true }) + '</div>' +
        '<div class="tw"><table><thead><tr><th>الصنف</th><th class="n">حسب السجل</th><th class="n">الفعلي</th><th>الوحدة</th></tr></thead><tbody>' +
        D.items.map((it) => { const q = Math.max(0, D.stock[it.id] || 0); const feed = C.isFeed(it); return '<tr><td>' + esc(it.name) + '</td><td class="n">' + nf(feed ? q : q, 1) + '</td><td class="n"><input class="cell" style="max-width:8em" data-cid="' + esc(it.id) + '" data-was="' + (Math.round(q * 10) / 10) + '" type="number" step="any" min="0" inputmode="decimal" value="' + (Math.round(q * 10) / 10) + '"></td><td>' + (feed ? 'كجم' : esc(it.unit)) + '</td></tr>'; }).join('') + '</tbody></table></div>',
      ok: 'حفظ الجرد',
      onSubmit: async (f, v) => {
        const lines = $$('[data-cid]', f).filter((i) => i.value !== '' && Math.abs(num(i.value) - num(i.dataset.was)) > 0.001).map((i) => ({ item: i.dataset.cid, qty: num(i.value), was: num(i.dataset.was) }));
        if (!lines.length) { toast('لا فروقات عن السجل'); return; }
        await put('moves', { id: uid('mv'), type: 'count', date: v.date, note: 'جرد (' + lines.length + ' صنف)', lines, ts: Date.now() });
        toast('حُفظ الجرد');
      },
    });
  }

  // ----- صحة -----
  function eventForm(pre) {
    const D = derive();
    pre = pre || {};
    const prog = C.PROGRAM.find((p) => p.title === pre.title);
    const kind = pre.kind || (prog ? prog.kind : 'vaccine');
    const targets = [['all', 'كل الحلال الموجود']].concat(C.SPECIES.filter((s) => D.live.some((a) => a.sp === s.id)).map((s) => ['sp:' + s.id, 'كل ' + s.name])).concat(D.live.some((a) => a.sp === 'sheep') && D.live.some((a) => a.sp === 'goat') ? [['sp:sheep+goat', 'الأغنام والماعز']] : []).concat(S.pens.map((p) => ['pen:' + p.id, 'حظيرة: ' + p.name])).concat([['one', 'حيوان واحد']]);
    let tgt = pre.animal ? 'one' : (prog ? (prog.sp.length === 4 ? 'all' : 'sp:' + prog.sp.join('+')) : 'all');
    if (!targets.some((t) => t[0] === tgt)) targets.splice(1, 0, [tgt, tgt.slice(3).split('+').map(spName).join(' و')]);
    if (pre.group && pre.group.length) tgt = 'same';
    if (tgt === 'same') targets.unshift(['same', 'نفس المجموعة السابقة (' + pre.group.length + ' رأس)']);
    const meds = D.items.filter((i) => !C.isFeed(i));
    const body = '<div class="fgrid">' +
      fld({ id: 'kind', label: 'النوع', type: 'select', value: kind, opts: C.EVENT_KINDS.filter((k) => ['vaccine', 'deworm', 'treat', 'check', 'note'].includes(k.id)).map((k) => [k.id, k.name]) }) +
      fld({ id: 'title', label: 'العنوان', value: pre.title || '', list: 'evTitles', req: true, ph: 'مثال: الحمى القلاعية' }) +
      fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) +
      fld({ id: 'target', label: 'الحلال المستهدف', type: 'select', value: tgt, opts: targets }) +
      fld({ id: 'one', label: 'الحيوان', type: 'select', value: pre.animal || '', opts: D.live.map((a) => [a.id, aText(a) + ' · ' + catName(a.cat)]), hide: tgt !== 'one' }) +
      fld({ id: 'nextDue', label: 'الموعد القادم', type: 'date', value: prog ? C.addDays(C.today(), prog.every) : (pre.nextDue || ''), hint: 'يُقترح تلقائياً حسب برنامج التحصين' }) +
      fld({ id: 'stockItem', label: 'خصم من المخزون', type: 'select', value: prog ? prog.item : '', opts: [['', 'بدون خصم']].concat(meds.map((m) => [m.id, m.name + ' (متوفر ' + nf(D.stock[m.id] || 0) + ')'])) }) +
      fld({ id: 'perHead', label: 'الكمية لكل رأس', type: 'number', value: 1, min: 0 }) +
      fld({ id: 'cost', label: 'تكلفة إضافية (أجرة طبيب، أدوية خارجية)', type: 'number', value: '', min: 0 }) +
      fld({ id: 'note', label: 'ملاحظات', type: 'textarea', value: '', full: true }) + '</div>' +
      '<label class="cb" data-f="sick"' + (kind === 'treat' ? '' : ' hidden') + '><input type="checkbox" name="markSick" checked> وضع الحيوان "تحت العلاج"</label>' +
      '<datalist id="evTitles">' + C.PROGRAM.map((p) => '<option value="' + esc(p.title) + '">').join('') + ['التهاب ضرع', 'إسهال', 'التهاب رئوي', 'عرج', 'جرب', 'حمى', 'زيارة الطبيب البيطري', 'فيتامينات AD3E'].map((t) => '<option value="' + t + '">').join('') + '</datalist>' +
      '<div class="sum" data-sum></div>';
    const resolve = (f) => {
      const t = f.elements.target.value;
      if (t === 'one') return [f.elements.one.value].filter(Boolean);
      if (t === 'same') return pre.group.filter((id) => D.amap[id] && C.isLive(D.amap[id]));
      if (t === 'all') return D.live.map((a) => a.id);
      if (t.startsWith('sp:')) { const sps = t.slice(3).split('+'); return D.live.filter((a) => sps.includes(a.sp)).map((a) => a.id); }
      if (t.startsWith('pen:')) { const p = t.slice(4); return D.live.filter((a) => a.pen === p).map((a) => a.id); }
      return [];
    };
    dialog({
      title: 'تسجيل تحصين أو علاج', body, wide: true,
      onMount: (f) => {
        const upd = () => {
          $('[data-f=one]', f).hidden = f.elements.target.value !== 'one';
          $('[data-f=sick]', f).hidden = !(f.elements.kind.value === 'treat' && f.elements.target.value === 'one');
          const ids = resolve(f);
          const it = D.itemMap[f.elements.stockItem.value];
          const need = it ? ids.length * num(f.elements.perHead.value) : 0;
          const cost = (it ? need * C.unitCost(it) : 0) + num(f.elements.cost.value);
          $('[data-sum]', f).innerHTML = '<span>' + nf(ids.length) + ' رأس' + (it ? ' · ' + nf(need) + ' ' + esc(it.unit) + ' من ' + esc(it.name) + (need > (D.stock[it.id] || 0) ? ' <span class="chip red">المخزون لا يكفي</span>' : '') : '') + '</span><b>' + mon(cost) + '</b>';
        };
        f.elements.title.addEventListener('change', () => {
          const p = C.PROGRAM.find((x) => x.title === f.elements.title.value.trim());
          if (p) { f.elements.kind.value = p.kind; f.elements.nextDue.value = C.addDays(f.elements.date.value || C.today(), p.every); f.elements.stockItem.value = p.item; }
          upd();
        });
        f.elements.date.addEventListener('change', () => { const p = C.PROGRAM.find((x) => x.title === f.elements.title.value.trim()); if (p) f.elements.nextDue.value = C.addDays(f.elements.date.value, p.every); });
        f.addEventListener('input', upd); f.addEventListener('change', upd); upd();
      },
      onSubmit: async (f, v) => {
        const ids = resolve(f);
        if (!ids.length) { toast('لا يوجد حلال في المجموعة المختارة'); return false; }
        const it = D.itemMap[v.stockItem];
        const qty = it ? ids.length * num(v.perHead) : 0;
        const cost = (it ? qty * C.unitCost(it) : 0) + num(v.cost);
        await put('events', { id: uid('ev'), kind: v.kind, title: v.title.trim(), date: v.date, nextDue: v.nextDue || '', animals: ids, cost: Math.round(cost * 100) / 100, item: it ? it.id : '', note: v.note.trim(), ts: Date.now() });
        if (it && qty > 0) await put('moves', { id: uid('mv'), type: 'out', date: v.date, note: v.title.trim(), lines: [{ item: it.id, qty }], ts: Date.now() });
        if (v.kind === 'treat' && ids.length === 1 && v.markSick) { const a = D.amap[ids[0]]; if (a && a.health === 'سليم') await put('animals', Object.assign({}, a, { health: 'تحت العلاج' })); }
        if (num(v.cost) > 0) await put('money', { id: uid('mn'), kind: 'exp', cat: 'أدوية وعلاج', amount: num(v.cost), date: v.date, note: v.title.trim(), ts: Date.now() });
        toast('سُجّل ' + v.title.trim() + ' لـ ' + nf(ids.length) + ' رأس');
      },
    });
  }

  // ----- تكاثر -----
  function matingForm() {
    const D = derive();
    const fem = (sp) => D.live.filter((a) => a.sp === sp && a.sex === 'f' && (C.catById(a.cat) || {}).breeder && !['عشار', 'ملقحة'].includes(a.repro));
    const sps = spOn(D);
    const sp0 = (sps.find((s) => fem(s.id).length) || sps[0] || C.SPECIES[0]).id;
    const chk = (sp) => { const l = fem(sp); return l.length ? l.map((a) => '<label><input type="checkbox" name="f_' + esc(a.id) + '"> ' + aLabel(a) + '</label>').join('') : '<p class="note">لا توجد إناث متاحة للتلقيح.</p>'; };
    dialog({
      title: 'تسجيل تلقيح', wide: true,
      body: '<div class="fgrid">' + fld({ id: 'sp', label: 'النوع', type: 'select', value: sp0, opts: sps.map((s) => [s.id, s.name]) }) + fld({ id: 'date', label: 'تاريخ التلقيح', type: 'date', value: C.today(), req: true }) + sireFields('sire', 'الفحل الملقح', sp0, '', '') + '</div>' +
        '<div class="ch" style="margin:0"><p class="sub">الإناث</p><button type="button" class="lnk" data-all>تحديد الكل</button></div><div class="chk" data-list>' + chk(sp0) + '</div>',
      onMount: (f) => {
        const pick = bindSire(f, 'sire');
        f.elements.sp.addEventListener('change', () => { const s = f.elements.sp.value; $('[data-list]', f).innerHTML = chk(s); pick.refill(s); });
        $('[data-all]', f).addEventListener('click', () => { const boxes = $$('[data-list] input', f); const all = boxes.every((b) => b.checked); boxes.forEach((b) => { b.checked = !all; }); });
      },
      onSubmit: async (f, v) => {
        const ids = Object.keys(v).filter((k) => k.startsWith('f_')).map((k) => k.slice(2));
        if (!ids.length) { toast('اختر أنثى واحدة على الأقل'); return false; }
        const s = sireVal(v, 'sire');
        if (v.sire === EXT && !s.name) { toast('اكتب اسم الفحل الملقح'); return false; }
        if (v.date > C.today()) { toast('تاريخ التلقيح لا يكون بعد اليوم'); return false; }
        for (const id of ids) await put('animals', Object.assign({}, D.amap[id], { repro: 'ملقحة', matedOn: v.date, mateSire: s.id, mateSireName: s.name }));
        await put('events', { id: uid('ev'), kind: 'mating', title: 'تلقيح', date: v.date, animals: ids, sire: s.id, sireName: s.name, cost: 0, note: '', ts: Date.now() });
        toast('سُجّل تلقيح ' + nf(ids.length) + ' رأس');
      },
    });
  }
  function pregForm(id) {
    const D = derive();
    const cands = D.live.filter((a) => a.sex === 'f' && (C.catById(a.cat) || {}).breeder).sort((a, b) => (b.repro === 'ملقحة') - (a.repro === 'ملقحة'));
    if (!cands.length) { toast('لا توجد إناث منتجة مسجلة'); return; }
    dialog({
      title: 'فحص حمل',
      body: '<div class="fgrid">' + fld({ id: 'animal', label: 'الأنثى', type: 'select', value: id || (cands[0] || {}).id, opts: cands.map((a) => [a.id, aText(a) + ' · ' + catName(a.cat) + (a.repro ? ' · ' + a.repro : '')]), full: true }) +
        fld({ id: 'result', label: 'النتيجة', type: 'select', value: 'عشار', opts: [['عشار', 'عشار (حامل)'], ['حايل', 'حايل (غير حامل)']] }) + fld({ id: 'date', label: 'تاريخ الفحص', type: 'date', value: C.today(), req: true }) +
        fld({ id: 'matedOn', label: 'تاريخ التلقيح (لحساب موعد الولادة)', type: 'date', value: (D.amap[id] || {}).matedOn || '' }) + fld({ id: 'note', label: 'طريقة الفحص / ملاحظة', value: 'بالسونار' }) + '</div>',
      onMount: (f) => { f.elements.animal.addEventListener('change', () => { f.elements.matedOn.value = (D.amap[f.elements.animal.value] || {}).matedOn || ''; }); },
      onSubmit: async (f, v) => {
        const a = D.amap[v.animal];
        if (!a) return false;
        if (v.result === 'عشار' && !v.matedOn) { toast('أدخل تاريخ التلقيح لحساب موعد الولادة'); return false; }
        if (v.matedOn && v.matedOn > v.date) { toast('تاريخ التلقيح بعد تاريخ الفحص'); return false; }
        const nx = Object.assign({}, a, { repro: v.result, matedOn: v.matedOn || a.matedOn || '' });
        await put('animals', nx);
        await syncMating(a, nx);
        await put('events', { id: uid('ev'), kind: 'preg', title: 'فحص حمل', date: v.date, animals: [a.id], result: v.result, cost: 0, note: v.note, ts: Date.now() });
        toast(aText(a) + ': ' + v.result + (v.result === 'عشار' ? '، الولادة المتوقعة ' + ddyT(C.addDays(v.matedOn, D.c.gest[a.sp])) : ''));
      },
    });
  }
  function birthForm(id) {
    const D = derive();
    const moms = D.live.filter((a) => a.sex === 'f' && (C.catById(a.cat) || {}).breeder).sort((a, b) => (b.repro === 'عشار') - (a.repro === 'عشار'));
    if (!moms.length) { toast('لا توجد أمهات مسجلة'); return; }
    const m0 = D.amap[id] && moms.includes(D.amap[id]) ? D.amap[id] : moms[0];
    const babyRow = (i, sp, tag) => '<div class="fgrid" data-baby="' + i + '"><p class="sub full" style="grid-column:1/-1">المولود ' + (i + 1) + '</p>' + fld({ id: 'b' + i + '_tag', label: 'رقم الوسم', value: tag, req: true }) + fld({ id: 'b' + i + '_sex', label: 'الجنس', type: 'select', value: 'f', opts: [['f', 'أنثى'], ['m', 'ذكر']] }) + fld({ id: 'b' + i + '_w', label: 'الوزن (كجم)', type: 'number', value: '', min: 0 }) + fld({ id: 'b' + i + '_name', label: 'الاسم', value: '' }) + '</div>';
    const tagN = (sp, i) => { const t = nextTag(sp); const m = t.match(/^(.*-)(\d+)$/); return m ? m[1] + (+m[2] + i) : t; };
    // الفحل الملقح للأم إذا كان تلقيحها في حدود مدة الحمل قبل الولادة
    const mateOf = (m, date) => { if (!m.matedOn || !(m.mateSire || m.mateSireName)) return null; const d = C.diffDays(m.matedOn, date || C.today()); const g = num(D.c.gest[m.sp]) || C.spById(m.sp).gest; return d >= g * 0.8 && d <= g * 1.2 ? { id: m.mateSire || '', name: m.mateSireName || '', on: m.matedOn } : null; };
    dialog({
      title: 'تسجيل ولادة', wide: true,
      body: '<div class="fgrid">' + fld({ id: 'mom', label: 'الأم', type: 'select', value: m0.id, opts: moms.map((a) => [a.id, aText(a) + ' · ' + catName(a.cat) + (a.repro === 'عشار' ? ' · عشار' : '')]), full: true }) +
        fld({ id: 'date', label: 'تاريخ الولادة', type: 'date', value: C.today(), req: true }) + fld({ id: 'count', label: 'عدد المواليد', type: 'select', value: '1', opts: [['1', 'واحد'], ['2', 'توأم'], ['3', 'ثلاثة']] }) +
        fld({ id: 'pen', label: 'حظيرة المواليد', type: 'select', value: (S.pens.find((p) => /مواليد/.test(p.name)) || {}).id || m0.pen, opts: S.pens.map((p) => [p.id, p.name]) }) +
        sireFields('sire', 'الأب (الفحل)', m0.sp, (mateOf(m0, C.today()) || {}).id, (mateOf(m0, C.today()) || {}).name, { nameLabel: 'اسم الأب' }) + '</div><p class="note" data-from></p><div data-babies>' + babyRow(0, m0.sp, tagN(m0.sp, 0)) + '</div>',
      ok: 'تسجيل الولادة',
      onMount: (f) => {
        const redo = () => { const m = D.amap[f.elements.mom.value]; const n = +f.elements.count.value; $('[data-babies]', f).innerHTML = Array.from({ length: n }, (_, i) => babyRow(i, m.sp, tagN(m.sp, i))).join(''); };
        const pick = bindSire(f, 'sire');
        let touched = false;
        const fromMate = () => { const m = D.amap[f.elements.mom.value]; const t = mateOf(m, f.elements.date.value); if (!touched) pick.set(t ? t.id : '', t ? t.name : ''); $('[data-from]', f).textContent = t ? 'الأب من تلقيح الأم بتاريخ ' + ddyT(t.on) + '.' : ''; };
        f.elements.sire.addEventListener('change', () => { touched = true; });
        f.elements.mom.addEventListener('change', () => { const m = D.amap[f.elements.mom.value]; touched = false; pick.refill(m.sp); redo(); fromMate(); });
        f.elements.count.addEventListener('change', redo);
        f.elements.date.addEventListener('change', fromMate);
        fromMate();
      },
      onSubmit: async (f, v) => {
        const m = D.amap[v.mom];
        const sp = C.spById(m.sp);
        const n = +v.count;
        const father = sireVal(v, 'sire');
        if (v.sire === EXT && !father.name) { toast('اكتب اسم الأب'); return false; }
        const ids = [];
        for (let i = 0; i < n; i++) {
          const tag = (v['b' + i + '_tag'] || '').trim();
          if (S.animals.some((x) => x.tag === tag)) { toast('رقم الوسم ' + tag + ' مستخدم'); return false; }
          const o = { id: uid('a'), sp: m.sp, cat: sp.young, sex: v['b' + i + '_sex'], tag, name: (v['b' + i + '_name'] || '').trim(), breed: m.breed, born: v.date, weight: num(v['b' + i + '_w']), pen: v.pen, health: 'سليم', repro: '', dam: m.id, sire: father.id, sireName: father.name, origin: 'مولود', status: 'active', note: '', ts: Date.now() + i };
          ids.push(o.id);
          await put('animals', o);
        }
        await put('animals', Object.assign({}, m, { repro: 'مرضع', lastBirth: v.date }));
        await put('events', { id: uid('ev'), kind: 'birth', title: 'ولادة', date: v.date, animals: [m.id], babies: ids, cost: 0, note: n > 1 ? 'توأم' : '', ts: Date.now() });
        toast('مبروك! سُجّل ' + (n > 1 ? nf(n) + ' مواليد' : 'المولود') + ' للأم ' + aText(m));
      },
    });
  }
  function weanForm(id) {
    const D = derive();
    const m = D.amap[id];
    if (!m) return;
    const kids = D.live.filter((a) => a.dam === m.id && (C.catById(a.cat) || {}).young);
    dialog({
      title: 'فطام مواليد ' + aText(m),
      body: '<div class="fgrid">' + fld({ id: 'date', label: 'تاريخ الفطام', type: 'date', value: C.today(), req: true }) + fld({ id: 'pen', label: 'نقل المواليد إلى', type: 'select', value: '', opts: [['', 'بدون نقل']].concat(S.pens.map((p) => [p.id, p.name])) }) + '</div><p>' + (kids.length ? 'المواليد: ' + kids.map((k) => esc(aText(k))).join('، ') : 'لا مواليد صغار مسجلين لها.') + ' وتتحول الأم إلى "حايل".</p>',
      ok: 'تسجيل الفطام',
      onSubmit: async (f, v) => {
        await put('animals', Object.assign({}, m, { repro: 'حايل', lastWean: v.date }));
        if (v.pen) for (const k of kids) await put('animals', Object.assign({}, k, { pen: v.pen }));
        await put('events', { id: uid('ev'), kind: 'wean', title: 'فطام', date: v.date, animals: [m.id], babies: kids.map((k) => k.id), cost: 0, note: '', ts: Date.now() });
        toast('سُجّل الفطام');
      },
    });
  }
  function growForm() {
    const D = derive();
    const list = growCandidates(D);
    if (!list.length) { toast('لا يوجد مواليد يحتاجون ترقية'); return; }
    dialog({
      title: 'ترقية فئة المواليد', wide: true,
      body: '<p>هؤلاء تجاوزوا عمر فئتهم. اختر من تريد ترقيته.</p><div class="chk">' + list.map((a) => { const c = C.catById(a.cat); const to = C.catById(c.to[a.sex] || c.to.f); return '<label><input type="checkbox" name="g_' + esc(a.id) + '" checked> ' + aLabel(a) + ' · ' + esc(ageTxt(a.born)) + ' · إلى ' + esc(to.name) + '</label>'; }).join('') + '</div>',
      ok: 'ترقية',
      onSubmit: async (f, v) => {
        let n = 0;
        for (const k of Object.keys(v)) { if (!k.startsWith('g_')) continue; const a = D.amap[k.slice(2)]; const c = C.catById(a.cat); await put('animals', Object.assign({}, a, { cat: c.to[a.sex] || c.to.f })); n++; }
        toast('رُقّي ' + nf(n) + ' رأس');
      },
    });
  }

  // ----- مالية -----
  function moneyForm() {
    dialog({
      title: 'مصروف أو إيراد',
      body: '<div class="fgrid">' + fld({ id: 'kind', label: 'النوع', type: 'select', value: 'exp', opts: [['exp', 'مصروف'], ['inc', 'إيراد']] }) + fld({ id: 'cat', label: 'البند', type: 'select', value: C.EXP_CATS[2], opts: opts(C.EXP_CATS) }) +
        fld({ id: 'amount', label: 'المبلغ (' + cur() + ')', type: 'number', value: '', min: 0, req: true }) + fld({ id: 'date', label: 'التاريخ', type: 'date', value: C.today(), req: true }) + fld({ id: 'note', label: 'البيان', value: '', full: true }) + '</div>' +
        '<p class="note">فواتير الأعلاف والأدوية تُسجّل من "وارد المخزون" لتدخل المخزون والمالية معاً.</p>',
      onMount: (f) => { f.elements.kind.addEventListener('change', () => { f.elements.cat.innerHTML = opts(f.elements.kind.value === 'inc' ? C.INC_CATS : C.EXP_CATS).map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + '</option>').join(''); }); },
      onSubmit: async (f, v) => {
        if (!(num(v.amount) > 0)) { toast('أدخل المبلغ'); return false; }
        await put('money', { id: uid('mn'), kind: v.kind, cat: v.cat, amount: num(v.amount), date: v.date, note: v.note.trim(), ts: Date.now() });
        UI.month = v.date.slice(0, 7);
        toast('سُجّل القيد');
      },
    });
  }

  // ----- مقادير العلف -----
  function rationsEditor() {
    const D = derive();
    const feeds = D.items.filter(C.isFeed);
    const sps = spOn(D);
    let sp = (sps.find((s) => D.need.bySp[s.id]) || sps[0] || C.SPECIES[0]).id;
    const block = (s) => C.CATS.filter((c) => c.sp === s).map((c) => {
      const r = D.c.rations[c.id] || {};
      const heads = (D.need.byCat[c.id] || {}).heads || 0;
      return '<div class="ratc"><h3>' + esc(c.name) + ' <small>' + nf(heads) + ' رأس · المجموع <span data-tot="' + c.id + '"></span></small></h3><div class="ratg">' + feeds.map((it) => '<label>' + esc(it.name) + '<input type="number" step="any" min="0" inputmode="decimal" data-c="' + c.id + '" data-i="' + esc(it.id) + '" value="' + esc(r[it.id] != null ? r[it.id] : 0) + '"></label>').join('') + '</div></div>';
    }).join('');
    const state = JSON.parse(JSON.stringify(D.c.rations));
    dialog({
      title: 'مقادير العلف اليومية للرأس (كجم)', wide: true,
      body: '<div class="seg" role="group" data-sps>' + sps.map((s) => '<button type="button" data-sp="' + s.id + '" aria-pressed="' + (s.id === sp) + '">' + s.name + '</button>').join('') + '</div><div data-blocks class="split">' + block(sp) + '</div><p class="note">الكميات قبل إضافة الهدر وزيادة العشار والمرضع. مرجع تقريبي: الإبل تأكل نحو 1.5–2% من وزنها مادة جافة يومياً، والأغنام والماعز 3–4%.</p>',
      ok: 'حفظ المقادير',
      onMount: (f) => {
        const tot = () => { $$('[data-tot]', f).forEach((el) => { const c = el.dataset.tot; let s = 0, cost = 0; Object.keys(state[c] || {}).forEach((k) => { const q = num(state[c][k]); s += q; cost += q * C.perKg(D.itemMap[k]); }); el.innerHTML = kgT(s) + ' · ' + mon(cost, 2); }); };
        f.addEventListener('input', (e) => { const t = e.target; if (!t.dataset.c) return; state[t.dataset.c] = state[t.dataset.c] || {}; state[t.dataset.c][t.dataset.i] = num(t.value); t.setAttribute('value', t.value); tot(); });
        $('[data-sps]', f).addEventListener('click', (e) => { const b = e.target.closest('[data-sp]'); if (!b) return; sp = b.dataset.sp; $$('[data-sp]', f).forEach((x) => x.setAttribute('aria-pressed', x === b)); $('[data-blocks]', f).innerHTML = block(sp); $$('[data-c]', f).forEach((inp) => { const v = (state[inp.dataset.c] || {})[inp.dataset.i]; inp.value = v != null ? v : 0; inp.setAttribute('value', inp.value); }); tot(); });
        tot();
      },
      onSubmit: async () => {
        const clean2 = {};
        Object.keys(state).forEach((c) => { clean2[c] = {}; Object.keys(state[c]).forEach((k) => { if (num(state[c][k]) > 0) clean2[c][k] = num(state[c][k]); }); });
        await putCfg(Object.assign({}, cfg(), { rations: clean2 }));
        toast('حُفظت مقادير العلف وأعيد حساب الاحتياج');
      },
    });
  }
  function penForm(p) {
    const isNew = !p;
    p = p || {};
    const D = derive();
    const n = p.id ? D.live.filter((a) => a.pen === p.id).length : 0;
    dialog({
      title: isNew ? 'حظيرة جديدة' : 'تعديل ' + p.name,
      body: '<div class="fgrid">' + fld({ id: 'name', label: 'الاسم', value: p.name || '', req: true, ph: 'مثال: حظيرة النعيمي' }) + fld({ id: 'capacity', label: 'السعة (رأس)', type: 'number', value: p.capacity || '', min: 0 }) + '</div>',
      foot: '<button class="btn pri" type="submit">' + ic('check') + 'حفظ</button><button type="button" class="btn" data-x>إلغاء</button>' + (isNew ? '' : '<span class="sp"></span><button type="button" class="btn danger" data-act="delPen" data-id="' + esc(p.id) + '"' + (n ? ' disabled title="انقل الحلال منها أولاً"' : '') + '>' + ic('trash') + 'حذف</button>'),
      onSubmit: async (f, v) => { await put('pens', { id: p.id || uid('p'), name: v.name.trim(), capacity: num(v.capacity) }); toast('حُفظت الحظيرة'); },
    });
  }

  // ---------- تصدير ----------
  async function saveFile(name, text, mime) {
    try {
      const dl = window.claude && window.claude.use ? await window.claude.use('downloads') : null;
      if (dl) { await dl.save({ filename: name, data: text }); toast('حُفظ الملف'); return; }
    } catch (e) {
      if (e && e.code === 'declined') return;
      if (e && e.code === 'host_unavailable') { toast('افتح المنصة من المتصفح أو الكمبيوتر لحفظ الملفات'); return; }
    }
    try {
      const url = URL.createObjectURL(new Blob([text], { type: mime }));
      const a = document.createElement('a');
      a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) { copyText(text); }
  }
  async function copyText(text, msg) {
    try { await navigator.clipboard.writeText(text); toast(msg || 'نُسخ'); }
    catch (e) { dialog({ title: 'انسخ النص', body: '<textarea class="cell" rows="12" readonly>' + esc(text) + '</textarea>', foot: '<button type="button" class="btn" data-x>إغلاق</button>' }); }
  }
  const csvCell = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const toCsv = (rows) => '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\n');
  function exportCsv(kind) {
    const D = derive();
    let rows = [];
    if (kind === 'herd') {
      rows.push(['الوسم', 'الاسم', 'النوع', 'الفئة', 'الجنس', 'السلالة', 'تاريخ الميلاد', 'العمر', 'الوزن كجم', 'الحظيرة', 'الحالة', 'الصحة', 'التناسل', 'تاريخ التلقيح', 'الفحل الملقح', 'الأم', 'الأب', 'المصدر', 'سعر الشراء', 'ملاحظات']);
      S.animals.forEach((a) => rows.push([a.tag, a.name, spName(a.sp), catName(a.cat), a.sex === 'm' ? 'ذكر' : 'أنثى', a.breed, a.born, ageTxt(a.born), a.weight, penName(D, a.pen), (C.STATUS.find((s) => s.id === a.status) || {}).name, a.health, a.repro, a.matedOn, sireTxt(D, a.mateSire, a.mateSireName), aText(D.amap[a.dam]), sireTxt(D, a.sire, a.sireName), a.origin, a.buyPrice || '', a.note]));
    } else if (kind === 'mating') {
      rows.push(['الوسم', 'الاسم', 'النوع', 'الفئة', 'السلالة', 'الحالة التناسلية', 'تاريخ التلقيح', 'الفحل الملقح', 'الولادة المتوقعة', 'آخر ولادة', 'مرات التلقيح المسجلة']);
      D.live.filter((a) => a.sex === 'f').sort((x, y) => C.SPECIES.findIndex((s) => s.id === x.sp) - C.SPECIES.findIndex((s) => s.id === y.sp) || String(x.tag).localeCompare(String(y.tag), 'ar', { numeric: true }))
        .forEach((a) => rows.push([a.tag, a.name, spName(a.sp), catName(a.cat), a.breed, a.repro, a.matedOn, sireTxt(D, a.mateSire, a.mateSireName), a.repro === 'عشار' && a.matedOn ? C.addDays(a.matedOn, num(D.c.gest[a.sp]) || C.spById(a.sp).gest) : '', a.lastBirth, S.events.filter((e) => e.kind === 'mating' && (e.animals || []).includes(a.id)).length]));
    } else if (kind === 'stock') {
      rows.push(['الصنف', 'التصنيف', 'الوحدة', 'وزن الوحدة كجم', 'سعر الوحدة', 'المتوفر', 'المتوفر بالوحدات', 'القيمة', 'الاستهلاك اليومي كجم', 'يكفي (يوم)', 'المورد']);
      D.items.forEach((it) => { const q = D.stock[it.id] || 0; const n = D.need.byItem[it.id] || 0; rows.push([it.name, (C.ITEM_CATS.find((c) => c.id === it.cat) || {}).name, it.unit, it.unitKg || '', it.price, Math.round(q * 10) / 10, Math.round(unitsOf(it, q) * 10) / 10, Math.round(Math.max(0, q) * C.unitCost(it)), Math.round(n * 10) / 10, n ? Math.floor(D.daysLeft(it.id)) : '', it.supplier]); });
    } else if (kind === 'moves') {
      rows.push(['التاريخ', 'النوع', 'الصنف', 'الكمية', 'الوحدة', 'التكلفة', 'المورد', 'ملاحظة']);
      S.moves.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((m) => (m.lines || []).forEach((l) => { const it = D.itemMap[l.item] || {}; rows.push([m.date, { in: 'وارد', out: 'صرف', waste: 'تالف', count: 'جرد' }[m.type], it.name || l.item, l.qty, C.isFeed(it) ? 'كجم' : it.unit, l.cost || '', m.supplier || '', m.note || '']); }));
    } else if (kind === 'money') {
      rows.push(['التاريخ', 'النوع', 'البند', 'المبلغ', 'البيان', 'المصدر']);
      moneyEntries().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((e) => rows.push([e.date, e.kind === 'inc' ? 'إيراد' : 'مصروف', e.cat, e.amount, e.note, e.src]));
    } else if (kind === 'health') {
      rows.push(['التاريخ', 'النوع', 'العنوان', 'عدد الرؤوس', 'الحلال', 'الموعد القادم', 'التكلفة', 'ملاحظة']);
      S.events.slice().sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((e) => rows.push([e.date, evName(e.kind), e.title, (e.animals || []).length, groupTxt(D, e.animals || []), e.nextDue || '', e.cost || '', [e.kind === 'mating' && (e.sire || e.sireName) ? 'الفحل ' + sireTxt(D, e.sire, e.sireName) : '', e.note || ''].filter(Boolean).join(' · ')]));
    } else if (kind === 'needs') {
      rows.push(['الصنف', 'يومياً كجم', 'شهرياً كجم', 'شهرياً بالوحدات', 'الوحدة', 'التكلفة الشهرية', 'المتوفر كجم', 'يكفي (يوم)']);
      D.items.filter((i) => D.need.byItem[i.id] > 0).forEach((it) => { const n = D.need.byItem[it.id]; rows.push([it.name, Math.round(n * 10) / 10, Math.round(n * 30), Math.ceil((n * 30) / it.unitKg), it.unit, Math.round(n * 30 * C.perKg(it)), Math.round(D.stock[it.id] || 0), Math.floor(D.daysLeft(it.id))]); });
    }
    saveFile('halal-' + kind + '-' + C.today() + '.csv', toCsv(rows), 'text/csv');
  }
  function backup() {
    const o = { app: 'halal-farm', version: 1, exported: C.today(), config: S.config || cfg() };
    COLS.forEach((c) => { o[c] = S[c]; });
    saveFile('halal-backup-' + C.today() + '.json', JSON.stringify(o, null, 1), 'application/json');
  }
  function prog(i, n, label) {
    const t = $('#toast');
    clearTimeout(toast.tm);
    t.hidden = false;
    t.innerHTML = '<div style="flex:1"><span>' + esc(label) + ' ' + i + ' من ' + n + '</span><div class="prog" style="margin-top:6px"><i style="width:' + ((i / Math.max(1, n)) * 100).toFixed(0) + '%"></i></div></div>';
  }
  async function bulkWrite(data) {
    const jobs = [];
    if (data.config) jobs.push(() => putCfg(data.config));
    COLS.forEach((c) => (data[c] || []).forEach((d) => { if (d && d.id) jobs.push(() => put(c, d)); }));
    if (Store.mode === 'local') {
      if (data.config) S.config = clean(data.config);
      COLS.forEach((c) => { const map = Object.fromEntries(S[c].map((x) => [x.id, x])); (data[c] || []).forEach((d) => { if (d && d.id) map[d.id] = clean(d); }); S[c] = Object.values(map); });
      saveLocal(); schedule();
      return;
    }
    for (let i = 0; i < jobs.length; i++) {
      let ok = false, tries = 0;
      while (!ok && tries < 4) {
        try { await jobs[i](); ok = true; } catch (e) { tries++; if (e && (e.code === 'invalid_argument' || e.code === 'quota_exceeded')) throw e; await new Promise((r) => setTimeout(r, 1500 * tries)); }
      }
      prog(i + 1, jobs.length, 'جاري الحفظ');
      if (i % 20 === 19) await new Promise((r) => setTimeout(r, 300));
    }
  }
  async function wipeAll() {
    if (Store.mode === 'local') { COLS.forEach((c) => { S[c] = []; }); S.config = null; saveLocal(); schedule(); return; }
    const jobs = [];
    COLS.forEach((c) => S[c].forEach((d) => jobs.push(() => del(c, d.id))));
    jobs.push(() => Store.db.doc('config/main').delete());
    for (let i = 0; i < jobs.length; i++) {
      try { await jobs[i](); } catch (e) { await new Promise((r) => setTimeout(r, 1200)); }
      prog(i + 1, jobs.length, 'جاري الحذف');
      if (i % 20 === 19) await new Promise((r) => setTimeout(r, 300));
    }
  }

  // ---------- الأحداث ----------
  const ACT = {
    go: (el) => { location.hash = el.dataset.id; },
    quick: () => dialog({
      title: 'إضافة سريعة', foot: false,
      body: '<div class="sheet">' + [['addAnimal', 'إضافة حيوان', 'herd'], ['birth', 'تسجيل ولادة', 'heart'], ['buy', 'وارد مخزون (شراء)', 'in'], ['ration', 'علف اليوم', 'out'], ['event', 'تحصين أو علاج', 'health'], ['mating', 'تلقيح', 'heart'], ['addMoney', 'مصروف أو إيراد', 'coins'], ['issue', 'صرف أو تالف', 'out']].map(([a, t, i]) => '<button type="button" data-act="' + a + '" data-close>' + ic(i) + t + '</button>').join('') + '</div>',
    }),
    more: () => dialog({ title: 'الأقسام', foot: false, body: '<div class="sheet">' + GROUPS.map((g) => '<p class="sg">' + g.name + '</p>' + ROUTES.filter((r) => r.grp === g.id).map((r) => '<a href="#' + r.id + '" data-close' + (UI.route === r.id ? ' aria-current="page"' : '') + '>' + ic(r.ic) + r.name + '</a>').join('')).join('') + '</div>' }),
    addAnimal: () => animalForm(null),
    editAnimal: (el) => { closeTop(); animalForm(S.animals.find((a) => a.id === el.dataset.id)); },
    animal: (el) => animalView(el.dataset.id),
    weigh: (el) => { closeTop(); weighForm(S.animals.find((a) => a.id === el.dataset.id)); },
    eventFor: (el) => { closeTop(); eventForm({ animal: el.dataset.id, kind: 'treat' }); },
    sell: (el) => { closeTop(); statusForm(S.animals.find((a) => a.id === el.dataset.id), 'sell'); },
    gone: (el) => { closeTop(); statusForm(S.animals.find((a) => a.id === el.dataset.id), 'gone'); },
    restore: async (el) => {
      const a = S.animals.find((x) => x.id === el.dataset.id);
      if (!a) return;
      // إرجاع حيوان مباع يلغي قيد بيعه حتى لا يُحسب الإيراد مرتين عند بيعه لاحقاً.
      const sale = a.status === 'sold' ? S.money.filter((m) => m.animal === a.id && m.kind === 'inc') : [];
      await put('animals', Object.assign({}, a, { status: 'active', statusDate: '', salePrice: 0 }));
      for (const m of sale) await del('money', m.id);
      closeTop();
      toast(sale.length ? 'أعيد للموجود وأُلغي قيد بيعه من الإيرادات' : 'أعيد للموجود');
    },
    delAnimal: (el) => {
      const a = S.animals.find((x) => x.id === el.dataset.id);
      confirmBox('حذف ' + aText(a), 'سيُحذف السجل نهائياً. للبيع أو النفوق استخدم "بيع" أو "نفوق / ذبح" ليبقى في التاريخ.', 'حذف', async () => { const copy = Object.assign({}, a); await del('animals', a.id); closeAll(); toast('حُذف ' + aText(a), () => put('animals', copy)); });
    },
    hsp: (el) => { UI.herd.sp = el.dataset.id; UI.herd.cat = ''; render(true); },
    horizon: (el) => { UI.horizon = +el.dataset.id; render(true); },
    rations: () => rationsEditor(),
    buyLow: () => { const D = derive(); const plan = purchasePlan(D, D.c.horizon).filter((x) => D.daysLeft(x.it.id) < D.c.reorderDays); purchaseForm((plan.length ? plan : purchasePlan(D, D.c.horizon)).map((x) => ({ item: x.it.id, units: x.units, price: x.it.price }))); },
    buyPlan: (el) => { const D = derive(); purchaseForm(purchasePlan(D, +el.dataset.id).map((x) => ({ item: x.it.id, units: x.units, price: x.it.price }))); },
    copyPlan: (el) => { const D = derive(); const H = +el.dataset.id; const plan = purchasePlan(D, H); copyText('طلب أعلاف ' + (farmLabel(D.c) || '') + ' لمدة ' + daysW(H) + '\n' + plan.map((x) => '• ' + x.it.name + ': ' + x.units + ' ' + x.it.unit + ' (' + nf(x.units * x.it.unitKg) + ' كجم)').join('\n') + '\nالإجمالي التقريبي: ' + monT(plan.reduce((s, x) => s + x.cost, 0)), 'نُسخت قائمة الشراء'); },
    buy: (el) => { const D = derive(); const id = el.dataset.id; if (id && D.itemMap[id]) { const it = D.itemMap[id]; const n = D.need.byItem[id] || 0; const units = C.isFeed(it) && n ? Math.max(1, Math.ceil(Math.max(0, n * D.c.horizon - (D.stock[id] || 0)) / it.unitKg)) : Math.max(1, (it.minQty || 10) - (D.stock[id] || 0)); closeTop(); purchaseForm([{ item: id, units, price: it.price }]); } else purchaseForm(); },
    ration: () => rationForm(),
    issue: () => issueForm(),
    count: () => countForm(),
    addItem: () => itemForm(null),
    item: (el) => itemView(el.dataset.id),
    editItem: (el) => { closeTop(); itemForm(S.items.find((i) => i.id === el.dataset.id)); },
    delItem: (el) => {
      const it = S.items.find((i) => i.id === el.dataset.id);
      const used = S.moves.some((m) => (m.lines || []).some((l) => l.item === it.id));
      confirmBox('حذف ' + it.name, used ? 'لهذا الصنف حركات مسجلة ستبقى في السجل بدون اسم. هل تريد الحذف؟' : 'سيُحذف الصنف.', 'حذف', async () => { const copy = Object.assign({}, it); await del('items', it.id); closeAll(); toast('حُذف الصنف', () => put('items', copy)); });
    },
    mtype: (el) => { UI.moveType = el.dataset.id; render(true); },
    delMove: (el) => { const m = S.moves.find((x) => x.id === el.dataset.id); confirmBox('حذف الحركة', 'سيُعاد حساب المخزون بدون هذه الحركة.', 'حذف', async () => { const copy = Object.assign({}, m); await del('moves', m.id); toast('حُذفت الحركة', () => put('moves', copy)); }); },
    event: () => eventForm(),
    evprog: (el) => eventForm({ title: el.dataset.id }),
    evdue: (el) => { const e = S.events.find((x) => x.id === el.dataset.id); if (!e) return eventForm(); const single = (e.animals || []).length === 1; eventForm({ title: e.title, kind: e.kind, animal: single ? e.animals[0] : '', group: single ? null : e.animals }); },
    ekind: (el) => { UI.evKind = el.dataset.id; render(true); },
    delEvent: (el) => { const e = S.events.find((x) => x.id === el.dataset.id); confirmBox('حذف السجل', 'سيُحذف "' + esc(e.title) + '" بتاريخ ' + ddyT(e.date) + '.', 'حذف', async () => { const copy = Object.assign({}, e); await del('events', e.id); toast('حُذف السجل', () => put('events', copy)); }); },
    healed: async (el) => {
      const a = S.animals.find((x) => x.id === el.dataset.id);
      if (!a) return;
      // يعود من حظيرة العزل إلى حظيرة فيها حلال من نوعه.
      const iso = (pid) => pid === 'p_iso' || /عزل/.test((S.pens.find((p) => p.id === pid) || {}).name || '');
      let pen = a.pen;
      if (pen && iso(pen)) { const back = S.pens.find((p) => !iso(p.id) && S.animals.some((x) => x.pen === p.id && x.sp === a.sp && x.id !== a.id && C.isLive(x))); if (back) pen = back.id; }
      await put('animals', Object.assign({}, a, { health: 'سليم', pen }));
      await put('events', { id: uid('ev'), kind: 'note', title: 'تعافى', date: C.today(), animals: [a.id], cost: 0, note: '', ts: Date.now() }); toast(aText(a) + ' تعافى'); },
    mating: () => matingForm(),
    preg: (el) => pregForm(el.dataset.id),
    birth: (el) => { if (el.closest('.dlg')) closeTop(); birthForm(el.dataset.id); },
    wean: (el) => weanForm(el.dataset.id),
    grow: () => growForm(),
    addMoney: () => moneyForm(),
    delMoney: (el) => { const m = S.money.find((x) => x.id === el.dataset.id); confirmBox('حذف القيد', 'سيُحذف قيد ' + esc(m.cat) + ' بمبلغ ' + esc(monT(m.amount)) + '.', 'حذف', async () => { const copy = Object.assign({}, m); await del('money', m.id); toast('حُذف القيد', () => put('money', copy)); }); },
    month: (el) => { UI.month = shiftMonth(UI.month, +el.dataset.id); render(true); },
    setMonth: (el) => { UI.month = el.dataset.id; render(true); },
    rmonth: (el) => { UI.repMonth = shiftMonth(UI.repMonth, +el.dataset.id); render(true); },
    copyReport: () => copyText(reportText(monthData(derive(), UI.repMonth)), 'نُسخ التقرير'),
    dlReport: () => saveFile('halal-report-' + UI.repMonth + '.html', reportFile(monthData(derive(), UI.repMonth)), 'text/html'),
    theme: (el) => { setTheme(el.dataset.id); render(true); },
    csv: (el) => exportCsv(el.dataset.id),
    backup: () => backup(),
    addPen: () => penForm(null),
    editPen: (el) => penForm(S.pens.find((p) => p.id === el.dataset.id)),
    delPen: async (el) => { await del('pens', el.dataset.id); closeTop(); toast('حُذفت الحظيرة'); },
    seed: () => confirmBox('تحميل البيانات التجريبية', 'ستُضاف بيانات عزبة تجريبية (102 رأس وأعلاف وحركات). السجلات التجريبية السابقة تُستبدل، وما أضفته أنت يبقى.', 'تحميل', () => { bulkWrite(C.makeDemo(C.today())).then(() => toast('حُمّلت البيانات التجريبية')).catch((e) => toast('توقف التحميل: ' + ((e && e.code) || 'خطأ'))); }),
    startEmpty: async () => { const d = C.makeDemo(C.today()); try { await bulkWrite({ config: d.config, items: d.items, pens: d.pens }); toast('جاهزة. أضف حلالك الآن'); } catch (e) { if (!Store.readonly) toast('توقف الإعداد: ' + ((e && e.code) || 'خطأ')); } },
    wipe: () => dialog({
      title: 'حذف كل البيانات', body: '<p>سيُحذف كل شيء: الحلال والمخزون والسجلات والمالية. اكتب كلمة <b>حذف</b> للتأكيد.</p>' + fld({ id: 'confirm', label: 'التأكيد', value: '', req: true }), ok: 'حذف نهائي',
      onSubmit: async (f, v) => { if (v.confirm.trim() !== 'حذف') { toast('اكتب كلمة حذف للتأكيد'); return false; } wipeAll().then(() => toast('حُذفت كل البيانات')); },
    }),
    useDb: () => { const d = Store.lateDb; Store.lateDb = null; startDb(d); },
  };
  const WRITE_ACTS = ['quick', 'addAnimal', 'editAnimal', 'weigh', 'eventFor', 'sell', 'gone', 'restore', 'delAnimal', 'rations', 'buyLow', 'buyPlan', 'buy', 'ration', 'issue', 'count', 'addItem', 'editItem', 'delItem', 'delMove', 'event', 'evprog', 'evdue', 'delEvent', 'healed', 'mating', 'preg', 'birth', 'wean', 'grow', 'addMoney', 'delMoney', 'addPen', 'editPen', 'delPen', 'seed', 'startEmpty', 'wipe'];
  (function () {
    const st = document.createElement('style');
    st.textContent = WRITE_ACTS.map((a) => 'body.ro [data-act="' + a + '"]').concat(['body.ro [data-ro-hide]', 'body.ro #cfgForm [type=submit]']).join(',') + '{display:none!important}';
    document.head.appendChild(st);
  })();
  // أخطاء الحفظ تُعرض للمستخدم في writeFail، فلا تُترك كأخطاء غير معالجة
  window.addEventListener('unhandledrejection', (e) => { if (e.reason && e.reason.code) e.preventDefault(); });
  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el && ACT[el.dataset.act]) {
      e.preventDefault();
      if (Store.readonly && WRITE_ACTS.includes(el.dataset.act)) { toast('المنصة للعرض فقط'); return; }
      const top = el.closest('[data-close]') || el.hasAttribute('data-close');
      if (top) closeTop();
      ACT[el.dataset.act](el, e);
      return;
    }
    const lnk = e.target.closest('a[data-close]');
    if (lnk) closeTop();
  });
  $('#main').addEventListener('input', (e) => {
    const t = e.target;
    if (t.id === 'herdQ') { UI.herd.q = t.value; const box = $('#herdList'); if (box) box.innerHTML = herdBody(derive()); }
  });
  let cfgTimer = 0;
  $('#main').addEventListener('change', (e) => {
    const t = e.target;
    if (t.id === 'herdCat') { UI.herd.cat = t.value; render(true); }
    else if (t.id === 'herdPen') { UI.herd.pen = t.value; render(true); }
    else if (t.id === 'herdSt') { UI.herd.st = t.value; render(true); }
    else if (t.id === 'feedH') { UI.horizon = Math.max(1, Math.min(730, Math.round(num(t.value)) || 30)); render(true); }
    else if (t.id === 'feedW' || t.id === 'feedB') {
      const key = t.id === 'feedW' ? 'wastePct' : 'boostPct';
      const v = Math.max(0, num(t.value));
      clearTimeout(cfgTimer);
      cfgTimer = setTimeout(() => { putCfg(Object.assign({}, cfg(), { [key]: v })); }, 300);
    } else if (t.id === 'importFile' && t.files && t.files[0] && Store.readonly) {
      t.value = ''; toast('المنصة للعرض فقط');
    } else if (t.id === 'importFile' && t.files && t.files[0]) {
      const file = t.files[0];
      file.text().then((txt) => {
        let data;
        try { data = JSON.parse(txt); } catch (err) { toast('الملف ليس نسخة احتياطية صالحة'); return; }
        if (!data || data.app !== 'halal-farm' || !Array.isArray(data.animals)) { toast('الملف ليس نسخة احتياطية من منصة الحلال'); return; }
        confirmBox('استيراد نسخة احتياطية', 'سيُستورد ' + data.animals.length + ' حيوان و' + (data.moves || []).length + ' حركة مخزون. السجلات بنفس المعرّف تُستبدل.', 'استيراد', async () => { await bulkWrite(data); toast('اكتمل الاستيراد'); });
      });
      t.value = '';
    }
  });
  $('#main').addEventListener('submit', async (e) => {
    if (e.target.id !== 'cfgForm') return;
    e.preventDefault();
    if (Store.readonly) { toast('المنصة للعرض فقط'); return; }
    const v = Object.fromEntries(new FormData(e.target));
    const c = cfg();
    const species = C.SPECIES.filter((s) => v['sp_' + s.id]).map((s) => s.id);
    if (!species.length) { toast('اختر نوعاً واحداً على الأقل من الحلال'); return; }
    const txt = (k) => String(v[k] || '').trim();
    const n = Object.assign({}, c, {
      farmName: txt('farmName'), owner: txt('owner'), emirate: txt('emirate'), area: txt('area'), holdingNo: txt('holdingNo'), currency: v.currency || 'د.إ', species,
      horizon: Math.max(1, Math.round(num(v.horizon))), reorderDays: Math.max(1, Math.round(num(v.reorderDays))), wastePct: Math.max(0, num(v.wastePct)), boostPct: Math.max(0, num(v.boostPct)),
      gest: Object.assign({}, c.gest), market: Object.assign({}, c.market),
    });
    // الأنواع غير الظاهرة تحتفظ بقيمها السابقة.
    C.SPECIES.forEach((s) => { if (('gest_' + s.id) in v) n.gest[s.id] = Math.max(30, Math.round(num(v['gest_' + s.id]))); });
    C.CATS.forEach((k) => { if (('mk_' + k.id) in v) n.market[k.id] = Math.max(0, num(v['mk_' + k.id])); });
    await putCfg(n);
    UI.horizon = null;
    $('#main').focus({ preventScroll: true });
    render(true);
    toast('حُفظت الإعدادات');
  });

  function readHash() { const h = location.hash.replace('#', ''); UI.route = ROUTES.some((r) => r.id === h) ? h : 'home'; }
  window.addEventListener('hashchange', () => { readHash(); UI.anim = true; $$('#layer .ov').forEach((o) => o.remove()); document.body.classList.remove('locked'); render(true); window.scrollTo(0, 0); });
  window.addEventListener('focus', () => schedule());
  setInterval(() => { if (!document.hidden && !$('#layer').children.length) schedule(); }, 60000);

  boot();
})();
