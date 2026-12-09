// يولّد البيانات التجريبية كعمليات كتابة لقاعدة بيانات المنصة: node tools/make-seed.js 2026-12-08
const C = require('../assets/core.js');
const D = C.makeDemo(process.argv[2] || C.today());
const strip = (o) => { const r = {}; for (const k in o) { const v = o[k]; if (v === '' || v === undefined || v === null) continue; r[k] = v; } return r; };
const ops = [{ op: 'set', path: 'config/main', data: D.config }];
for (const c of ['pens', 'items', 'animals', 'events', 'moves', 'money']) for (const d of D[c]) ops.push({ op: 'set', path: c + '/' + d.id, data: strip(d) });
const chunks = [];
for (let i = 0; i < ops.length; i += 50) chunks.push(ops.slice(i, i + 50));
const fs = require('fs');
const dir = process.argv[3] || '.';
fs.mkdirSync(dir, { recursive: true });
chunks.forEach((ch, i) => fs.writeFileSync(dir + '/seed-' + (i + 1) + '.json', JSON.stringify(ch)));
console.log('ops', ops.length, 'chunks', chunks.length, 'bytes', chunks.map((c) => JSON.stringify(c).length).join(' '));
