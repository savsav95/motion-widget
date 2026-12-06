const { chromium } = require('playwright'); const fs = require('fs');
(async () => {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch(); let p = await b.newPage({ viewport: { width: 540, height: 960 } });
  p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('http://127.0.0.1:8765/test/run.html?plan=../examples/plan-mh370.json'); await p.evaluate(() => window.ready);
  const ids = await p.evaluate(() => Object.keys(STYLES).filter(k => STYLES[k].sample && STYLES[k].ready));
  for (const id of ids) {
    if (fs.existsSync(out + '/' + id + '.jpg')) continue;
    const t0 = Date.now();
    const url = await p.evaluate(async id => {
      await ensureFonts(); await M.ensureStyle(id); const def = STYLES[id];
      const { plan } = M.validatePlan({ ...def.sample, style: id });
      const sz = M.canvasSize(plan.orientation), c = document.createElement('canvas'); c.width = sz.width; c.height = sz.height;
      M.renderFrame(c.getContext('2d'), plan, def.sampleT);
      const s = document.createElement('canvas'); s.width = 240; s.height = 426; s.getContext('2d').drawImage(c, 0, 0, 240, 426);
      return s.toDataURL('image/jpeg', .78);
    }, id).catch(e => { console.log('fail', id, e.message.slice(0, 200)); return null; });
    if (url) fs.writeFileSync(out + '/' + id + '.jpg', Buffer.from(url.split(',')[1], 'base64'));
    console.log(id, Date.now() - t0, 'ms');
  }
  await b.close();
})();
