// إعداد مشترك لاختبارات المتصفح: مسار الصفحة ومجلد اللقطات وطريقة إنهاء الاختبار.
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch (e) {
  console.error('Playwright is not installed. Run:  npm install  then  npx playwright install chromium');
  process.exit(1);
}
const root = path.join(__dirname, '..', '..');
const out = path.join(root, 'tests', 'output') + path.sep;
fs.mkdirSync(out, { recursive: true });
const url = pathToFileURL(path.join(root, 'index.html')).href;

// يطبع النتيجة ويجعل رمز الخروج 1 عند وجود أخطاء، ليعرف npm أن الاختبار فشل.
function finish(errs) {
  console.log(errs.length ? 'ERRORS\n' + errs.join('\n') : 'no errors');
  if (errs.length) process.exitCode = 1;
}

module.exports = { chromium, url, out, finish };
