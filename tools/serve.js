// خادم محلي بسيط بلا اعتماديات لتجربة المنصة على الكمبيوتر أو على الجوال من نفس الشبكة.
// التشغيل: node tools/serve.js        أو        npm start
// المنفذ الافتراضي 8080، ويمكن تغييره: PORT=3000 node tools/serve.js
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const root = path.resolve(__dirname, '..');
const port = Number(process.env.PORT) || 8080;
const types = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

http.createServer((req, res) => {
  let rel;
  try { rel = decodeURIComponent(new URL(req.url, 'http://x').pathname); } catch (e) { res.writeHead(400); res.end(); return; }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.join(root, rel);
  // لا يُقدَّم شيء من خارج مجلد المشروع ولا من المجلدات المخفية
  if (!file.startsWith(root + path.sep) || rel.split('/').some((p) => p.startsWith('.')) || rel.startsWith('/node_modules/')) { res.writeHead(404); res.end('Not found'); return; }
  fs.readFile(file, (err, body) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); res.end('Not found'); return; }
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' });
    res.end(body);
  });
}).listen(port, () => {
  console.log('منصة الحلال تعمل على:');
  console.log('  هذا الجهاز:  http://localhost:' + port);
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list || []) if (n.family === 'IPv4' && !n.internal) console.log('  من الجوال (نفس شبكة الواي فاي):  http://' + n.address + ':' + port);
  }
});
