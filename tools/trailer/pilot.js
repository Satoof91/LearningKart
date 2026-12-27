// 3-second pilot: a letter race, to check speed, smoothness and picture quality of the recorder
const path = require('path');
const { open } = require('./rec');
(async () => {
  const out = process.argv[2];
  const t0 = Date.now();
  const r = await open({ lang: 'en', gpu: process.argv[3] !== 'sw' });
  await r.p.evaluate(() => window.__lk.startLevel('letter', 1, 'en'));
  console.log('drive?', await r.until(() => window.__lk.S.mode === 'drive', 40), await r.p.evaluate(() => window.__lk.S.mode));
  await r.autopilot(true);
  await r.run(2, false);
  r.start(path.join(out, 'pilot'));
  await r.run(3);
  console.log('frames', r.n, 'sec', (Date.now() - t0) / 1000, await r.p.evaluate(() => JSON.stringify({ t: window.__lk.S.t, mode: window.__lk.S.mode, gl: window.__lk.renderer.getContext().getParameter(window.__lk.renderer.getContext().VERSION) })));
  await r.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
