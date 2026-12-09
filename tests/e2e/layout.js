// كل الأقسام على عدة مقاسات وبالوضعين الفاتح والداكن: أخطاء الكونسول والتمرير الأفقي.
const { chromium, url, out, finish } = require('./_env');
const ROUTES = ['home', 'herd', 'feed', 'stock', 'health', 'breeding', 'money', 'reports', 'setup'];
(async () => {
  const b = await chromium.launch();
  const errs = [];
  const runs = [['phone', { width: 390, height: 844 }, 'light', true], ['small', { width: 360, height: 740 }, 'light', false], ['tab', { width: 900, height: 1000 }, 'light', false], ['mid', { width: 1100, height: 900 }, 'light', false], ['desk', { width: 1366, height: 900 }, 'light', true], ['dphone', { width: 390, height: 844 }, 'dark', true], ['ddesk', { width: 1366, height: 900 }, 'dark', true]];
  for (const [name, vp, scheme, shots] of runs) {
    const ctx = await b.newContext({ viewport: vp, deviceScaleFactor: 1, locale: 'ar', colorScheme: scheme });
    const p = await ctx.newPage();
    p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(name + ' console: ' + m.text()); });
    p.on('pageerror', (e) => errs.push(name + ' pageerror: ' + e.message));
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForTimeout(1000);
    for (const r of ROUTES) {
      await p.evaluate((h) => { location.hash = h; }, r);
      await p.waitForTimeout(400);
      const w = await p.evaluate(() => document.documentElement.scrollWidth);
      if (w > vp.width + 1) errs.push(name + ' ' + r + ': horizontal overflow ' + w);
      // عناصر تخرج عن حاوياتها داخل الصفحة
      const bad = await p.evaluate(() => {
        const o = [];
        document.querySelectorAll('main .kpi b, main .card h2, main .ph h1, main .btn, main .chip').forEach((el) => { const r = el.getBoundingClientRect(); if (r.right > innerWidth + 1 || r.left < -1) o.push(el.className + ':' + el.textContent.trim().slice(0, 30)); });
        return o.slice(0, 5);
      });
      if (bad.length) errs.push(name + ' ' + r + ': offscreen ' + bad.join(' | '));
      if (shots) await p.screenshot({ path: out + name + '-' + r + '.png', fullPage: true });
    }
    await ctx.close();
  }
  finish(errs);
  await b.close();
})();
