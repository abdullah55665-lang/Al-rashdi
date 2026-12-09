// اختبارات الحسابات والبيانات التجريبية في assets/core.js. بلا اعتماديات: npm test
const test = require('node:test');
const assert = require('node:assert');
const C = require('../assets/core.js');

const near = (a, b, m) => assert.ok(Math.abs(a - b) < 1e-9, m + ': got ' + a + ', want ' + b);

test('stock: a count resets the balance, then in, out and waste apply in date order', () => {
  const items = [{ id: 'b', unitKg: 40, price: 50 }, { id: 'v', unitKg: 0, price: 12 }];
  const mv = [
    { type: 'out', date: '2026-12-05', ts: 2, lines: [{ item: 'b', qty: 30 }] },
    { type: 'in', date: '2026-12-01', ts: 1, lines: [{ item: 'b', qty: 400 }] },
    { type: 'count', date: '2026-12-03', ts: 1, lines: [{ item: 'b', qty: 1000 }] },
    { type: 'waste', date: '2026-12-05', ts: 3, lines: [{ item: 'b', qty: 10 }] },
    { type: 'in', date: '2026-12-06', ts: 1, lines: [{ item: 'v', qty: 5 }] },
  ];
  const q = C.stockMap(items, mv);
  assert.strictEqual(q.b, 960);
  assert.strictEqual(q.v, 5);
  near(C.perKg(items[0]), 1.25, 'perKg');
  assert.strictEqual(C.perKg(items[1]), 0);
  assert.strictEqual(C.unitCost(items[1]), 12);
});

test('needs: feed amounts per head, pregnant boost and waste', () => {
  const items = [{ id: 'b', unitKg: 40, price: 50 }];
  const an = [
    { id: 1, sp: 'sheep', cat: 'sheep_ewe', status: 'active', repro: 'عشار' },
    { id: 2, sp: 'sheep', cat: 'sheep_ewe', status: 'active', repro: 'حايل' },
    { id: 3, sp: 'sheep', cat: 'sheep_ewe', status: 'active' },
    { id: 4, sp: 'sheep', cat: 'sheep_ewe', status: 'sold', repro: 'عشار' },
  ];
  const r = C.needs(an, items, { rations: { sheep_ewe: { b: 2 } }, boostPct: 20, wastePct: 10 });
  // 2 كجم × 1.1 هدر × (1.2 عشار + 1 + 1) = 7.04 كجم، والتكلفة 7.04 × 1.25 = 8.8
  assert.strictEqual(r.heads, 3);
  near(r.kg, 7.04, 'kg');
  near(r.cost, 8.8, 'cost');
  near(r.byItem.b, 7.04, 'byItem');
  near(r.bySp.sheep.kg, 7.04, 'bySp');
  assert.strictEqual(r.byCat.sheep_ewe.heads, 3);
});

test('dates and the due list', () => {
  assert.strictEqual(C.diffDays('2026-12-01', '2026-12-09'), 8);
  assert.strictEqual(C.addDays('2026-12-30', 3), '2027-01-02');
  assert.strictEqual(C.addDays('2028-02-28', 1), '2028-02-29');
  const due = C.dueList([
    { kind: 'vaccine', title: 'x', date: '2026-10-01', nextDue: '2026-11-01', animals: [1, 2] },
    { kind: 'vaccine', title: 'x', date: '2026-11-02', nextDue: '2027-05-02', animals: [1, 2] },
    { kind: 'treat', title: 'y', date: '2026-12-01', nextDue: '2026-12-05', animals: [3] },
    { kind: 'note', title: 'z', date: '2026-12-01', nextDue: '2026-12-02' },
  ], '2026-12-09');
  assert.strictEqual(due.length, 2);
  assert.strictEqual(due[0].days, -4, 'overdue comes first');
  assert.strictEqual(due[1].ev.date, '2026-11-02', 'the latest dose wins');
});

test('demo data: every reference points to a real record', () => {
  const D = C.makeDemo(C.today());
  const ids = (a) => new Set(a.map((x) => x.id));
  const pens = ids(D.pens), its = ids(D.items), ans = ids(D.animals);
  assert.strictEqual(D.config.currency, 'د.إ');
  assert.strictEqual(D.config.farmName, '', 'the farm name stays generic');
  assert.ok(D.animals.every((a) => pens.has(a.pen)), 'pens exist');
  assert.ok(D.animals.every((a) => C.catById(a.cat) && C.catById(a.cat).sp === a.sp), 'category matches species');
  assert.ok(D.animals.every((a) => (!a.dam || ans.has(a.dam)) && (!a.sire || ans.has(a.sire))), 'parents exist');
  assert.ok(D.animals.every((a) => !a.breed || (C.BREEDS[a.sp] || []).includes(a.breed)), 'breeds valid');
  assert.ok(D.moves.every((m) => m.lines.every((l) => its.has(l.item))), 'move items exist');
  assert.ok(D.events.every((e) => (e.animals || []).every((x) => ans.has(x))), 'event animals exist');
  assert.ok(D.money.every((m) => m.amount > 0 && (m.kind === 'inc' ? C.INC_CATS : C.EXP_CATS).includes(m.cat)), 'money categories valid');
  assert.strictEqual(new Set(D.animals.map((a) => a.tag)).size, D.animals.length, 'tags unique');
  const st = C.stockMap(D.items, D.moves);
  assert.ok(Object.values(st).every((v) => v >= 0), 'no negative stock');
});

test('demo data: mating sire and father are kept apart', () => {
  const D = C.makeDemo(C.today());
  const am = Object.fromEntries(D.animals.map((a) => [a.id, a]));
  const male = (id, sp) => am[id] && am[id].sex === 'm' && am[id].sp === sp;
  assert.ok(D.animals.every((a) => !a.mateSire || male(a.mateSire, a.sp)), 'mating sire is a male of the same species');
  assert.ok(D.animals.every((a) => !a.sire || male(a.sire, a.sp)), 'father is a male of the same species');
  assert.ok(D.animals.filter((a) => a.matedOn).every((a) => a.sex === 'f' && (a.mateSire || a.mateSireName)), 'each mating has a female and a sire');
  assert.ok(!D.animals.some((a) => a.sire && a.sire === a.mateSire), 'father and mating sire are not mixed');
  assert.ok(D.animals.filter((a) => a.matedOn).every((a) => D.events.some((e) => e.kind === 'mating' && e.date === a.matedOn && e.animals.includes(a.id) && (e.sire || '') === (a.mateSire || '') && (e.sireName || '') === (a.mateSireName || ''))), 'each mating has a matching history record');
});

test('demo data uses UAE terms and dirhams', () => {
  const txt = JSON.stringify(C.makeDemo(C.today()));
  assert.ok(!/عليقة|ريال|ر\.س|عارضي|بلدي|رواتب/.test(txt), 'found: ' + (txt.match(/عليقة|ريال|ر\.س|عارضي|بلدي|رواتب/g) || []).join(','));
});
