// زائر للعرض فقط مع بيانات: قاعدة بيانات بديلة ترفض الكتابة
const { chromium, url, out, finish } = require('./_env');
const WRITE = ['quick', 'addAnimal', 'editAnimal', 'weigh', 'eventFor', 'sell', 'gone', 'restore', 'delAnimal', 'rations', 'buyLow', 'buyPlan', 'buy', 'ration', 'issue', 'count', 'addItem', 'editItem', 'delItem', 'delMove', 'event', 'evprog', 'evdue', 'delEvent', 'healed', 'mating', 'preg', 'birth', 'wean', 'grow', 'addMoney', 'delMoney', 'addPen', 'editPen', 'delPen', 'seed', 'startEmpty', 'wipe'];
const fake = (canWrite) => `(() => {
  const no = () => Promise.reject(Object.assign(new Error('denied'), { code: 'invalid_argument' }));
  const snapC = (arr) => ({ docs: arr.map((d) => ({ id: d.id, data: () => d })), metadata: { fromCache: false } });
  const db = {
    collection: (c) => ({ onSnapshot: (cb) => { setTimeout(() => cb(snapC(window.__demo[c])), 30); return () => {}; }, doc: () => ({ set: no, delete: no }) }),
    doc: () => ({ onSnapshot: (cb) => { setTimeout(() => cb({ exists: true, data: () => window.__demo.config, metadata: { fromCache: false } }), 30); return () => {}; }, set: no, delete: no }),
  };
  window.claude = { use: async (n) => { if (!window.__demo) window.__demo = window.FarmCore.makeDemo(window.FarmCore.today()); return n === 'db' ? db : n === 'user' ? ${canWrite === 'unknown' ? 'null' : '{ can: async () => false }'} : null; } };
})();`;
(async () => {
  const b = await chromium.launch();
  const errs = [];
  for (const mode of ['known', 'unknown']) {
    for (const [w, h] of [[390, 844], [1366, 900]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h } });
      await ctx.addInitScript(fake(mode));
      const p = await ctx.newPage();
      p.on('pageerror', (e) => errs.push(mode + ' pageerror: ' + e.message));
      p.on('console', (m) => { if (m.type() === 'error' && !/fonts\.g/.test(m.text())) errs.push(mode + ' console: ' + m.text()); });
      await p.goto(url); await p.waitForTimeout(1200);
      const visibleWrites = () => p.evaluate((W) => [...document.querySelectorAll('[data-act]')].filter((e) => W.includes(e.dataset.act) && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden').map((e) => e.dataset.act), WRITE);
      if (mode === 'unknown') {
        const before = await visibleWrites();
        if (!before.length) errs.push('unknown: buttons hidden before any refusal');
        await p.click('.ph [data-act=ration]');
        await p.waitForSelector('.dlg [type=submit]');
        await p.click('.dlg [type=submit] >> nth=-1');
        await p.waitForTimeout(600);
        const t = await p.textContent('#toast');
        if (!/للعرض فقط/.test(t)) errs.push('unknown: toast ' + t);
        if (await p.locator('#layer .ov').count()) errs.push('unknown: refused form left open');
        await p.evaluate(() => document.querySelectorAll('#layer .ov').forEach((o) => o.remove()));
        await p.waitForTimeout(300);
      }
      const seen = {};
      for (const r of ['home', 'herd', 'feed', 'stock', 'health', 'breeding', 'money', 'reports', 'setup']) {
        await p.evaluate((x) => { location.hash = x; }, r); await p.waitForTimeout(350);
        const banner = await p.locator('.banner').filter({ hasText: 'للعرض فقط' }).count();
        if (!banner) errs.push(mode + ' ' + w + ' ' + r + ': no view-only note');
        const v = await visibleWrites();
        if (v.length) errs.push(mode + ' ' + w + ' ' + r + ': visible write buttons ' + [...new Set(v)].join(','));
        seen[r] = await p.evaluate(() => document.querySelectorAll('#main [data-act]').length);
        if (w === 390 && r === 'home' && mode === 'known') await p.screenshot({ path: out + 'ro-home-phone.png' });
        if (w === 1366 && r === 'breeding' && mode === 'known') await p.screenshot({ path: out + 'ro-breeding-desk.png' });
      }
      // reading still works: an animal record opens, without edit buttons
      await p.evaluate(() => { location.hash = 'herd'; }); await p.waitForTimeout(300);
      await p.click('#herdList tbody tr >> nth=0');
      await p.waitForSelector('.dlg .facts');
      const fv = await visibleWrites();
      if (fv.length) errs.push(mode + ' ' + w + ' animal view: ' + fv.join(','));
      const foot = (await p.locator('.dlg footer').count()) ? 'present' : 'none';
      if (foot !== 'none') errs.push(mode + ' ' + w + ' empty footer left in animal view');
      if (mode === 'known' && w === 390) await p.screenshot({ path: out + 'ro-animal-phone.png' });
      // export still works for a view-only visitor
      await p.evaluate(() => document.querySelectorAll('#layer .ov').forEach((o) => o.remove()));
      await p.evaluate(() => { location.hash = 'reports'; }); await p.waitForTimeout(300);
      const [dl] = await Promise.all([p.waitForEvent('download', { timeout: 5000 }).catch(() => null), p.click('#main [data-act=csv] >> nth=0').catch(() => null)]);
      if (!dl) errs.push(mode + ' ' + w + ': CSV export did not download');
      console.log(mode, w, 'ok · actions left on pages:', JSON.stringify(seen), '· animal footer: "' + foot + '"');
      await ctx.close();
    }
  }
  finish(errs);
  await b.close();
})();
