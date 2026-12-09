// يشغّل كل اختبارات المتصفح بالترتيب ويعرض النتيجة: npm run test:e2e
const { spawnSync } = require('child_process');
const path = require('path');

const SUITES = ['layout.js', 'flows.js', 'mating.js', 'readonly.js'];
const failed = [];
for (const s of SUITES) {
  console.log('\n=== ' + s);
  const r = spawnSync(process.execPath, [path.join(__dirname, s)], { stdio: 'inherit' });
  if (r.status !== 0) failed.push(s);
}
console.log('\n' + (failed.length ? 'FAILED: ' + failed.join(', ') : 'All browser tests passed') + '\nScreenshots: tests/output/');
process.exitCode = failed.length ? 1 : 0;
