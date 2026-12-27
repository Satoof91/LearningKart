// looks at the real game in Edge: node tools/shot-world.cjs  -> test/shots/w-*.png and draw statistics
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-gl=angle', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 640 }, locale: 'ar-SA' });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => { if (/error|warn/.test(m.type())) console.log(m.type(), m.text().slice(0, 300)); });
  const t0 = Date.now(); await p.goto('file:///' + path.resolve('www/index.html').replace(/\\/g, '/')); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 60000 }); console.log('start ms', Date.now() - t0);
  const shot = n => p.screenshot({ path: `test/shots/w-${n}.png` }), ev = (f, a) => p.evaluate(f, a), wait = ms => new Promise(r => setTimeout(r, ms));
  await wait(1200); await shot('title');
  await ev(() => { const L = window.__lk; L.Store.data.unlockAll = true; for (let i = 0; i < 28; i++) L.Store.data.letters[i] = 3; L.S.noAdapt = true; L.startLevel('letter', +(new URLSearchParams(location.search).get('l') || 0), 'ar'); L.S.introDone = true; });
  await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 30000 }); await wait(2500); await shot('drive1');
  console.log('drive', JSON.stringify(await ev(() => (() => { const i = window.__lk.renderer.info; return { calls: i.render.calls, tris: i.render.triangles, geo: i.memory.geometries, tex: i.memory.textures }; })()))); await wait(5000); await shot('drive2'); await wait(6000); await shot('drive3');
  const fps = await ev(() => new Promise(r => { let n = 0; const t = performance.now(); (function f() { n++; performance.now() - t > 2000 ? r(n / 2) : requestAnimationFrame(f); })(); })); console.log('fps', fps);
  for (const l of (process.argv[2] || '0,24,19').split(',')) {
    await ev(i => { const L = window.__lk; L.startLevel('letter', i, 'ar'); L.S.introDone = true; }, +l); await p.waitForFunction('window.__lk.S.mode === "drive"');
    await ev(() => { const L = window.__lk; L.S.timeScale = 5; window.__ap = setInterval(() => { const q = L.S.mode === 'drive' && L.S.pickups.find(q => q.kind === 'target' && q.alive); if (q) L.hitPickup(q); }, 60); });
    await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 60000 }); await ev(() => { clearInterval(window.__ap); window.__lk.S.timeScale = 1; }); await wait(3200); await shot('cel-' + l); await wait(300);
  }
  await ev(() => window.__lk.toMap('letter')); await wait(2500); await shot('map');
  await b.close();
})();
