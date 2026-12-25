// stills: hero camera angles + garage markup
const path = require('path'), fs = require('fs');
const { open } = require('./rec');
(async () => {
  const out = path.join(process.argv[2], 'cam'); fs.mkdirSync(out, { recursive: true });
  const r = await open({ lang: 'en' }), p = r.p;
  await p.evaluate(() => { const L = window.__lk; L.startLevel('letter', 1, 'en'); });
  await r.until(() => window.__lk.S.mode === 'drive', 40); await r.autopilot(true);
  await r.until(() => window.__lk.S.collected >= 1, 60);
  await r.until(() => { const L = window.__lk, S = L.S; return S.pickups.some(q => q.alive && q.kind === 'target' && L.T.delta(S.u, q.u) > 5 && L.T.delta(S.u, q.u) < 8 && Math.abs(S.d - q.d) < 1.2); }, 60);
  console.log(await p.evaluate(() => { const L = window.__lk, S = L.S, c = L.camera; const k = L.T.pos(S.u, S.d); return JSON.stringify({ cam: c.position.toArray().map(x => +x.toFixed(1)), fov: c.fov, kart: k.toArray().map(x => +x.toFixed(1)), u: S.u, d: S.d, speed: S.speed, pk: S.pickups.filter(q => q.alive).slice(0, 4).map(q => [q.kind, +L.T.delta(S.u, q.u).toFixed(1), q.d, +q.obj.position.y.toFixed(1)]) }); }));
  await p.screenshot({ path: path.join(out, '0-normal.jpg'), type: 'jpeg', quality: 90 });
  const angles = {
    'rear-low': [-5.5, 2.6, 1.1, 7, 0, 1.6], 'side-low': [-1, 5.5, 0.9, 3, 0, 1.2], 'front34': [9, 3.2, 1.5, 0, 0, 1.0], 'front-low': [11, -2.6, 0.8, 0, 0, 1.3], 'rear-high': [-7, -3, 3.2, 8, 0, 1.2]
  };
  await p.evaluate(() => document.body.classList.add('cine'));
  for (const [name, a] of Object.entries(angles)) {
    await p.evaluate(a => { const L = window.__lk; window.__cam = c => { const S = L.S, e = L.T.pos(S.u + a[0], S.d + a[1]), t = L.T.pos(S.u + a[3], S.d + a[4]); c.position.set(e.x, e.y + a[2], e.z); c.lookAt(t.x, t.y + a[5], t.z); }; }, a);
    await p.evaluate(() => { window.__lk.S.timeScale = 0.0001; }); await r.step(false);
    await p.screenshot({ path: path.join(out, `1-${name}.jpg`), type: 'jpeg', quality: 90 });
  }
  await p.evaluate(() => { window.__cam = null; window.__lk.S.timeScale = 1; document.body.classList.remove('cine'); });
  await r.autopilot(false);
  await p.evaluate(() => { window.__lk.toMap(); window.__lk.openGarage('map'); }); await r.run(3, false);
  await p.screenshot({ path: path.join(out, '2-garage.jpg'), type: 'jpeg', quality: 90 });
  console.log(await p.evaluate(() => document.getElementById('gtabs').outerHTML.slice(0, 900) + '\n' + document.getElementById('gitems').innerHTML.slice(0, 900)));
  await p.click('.gtab:nth-child(2)', { force: true }); await r.run(1, false);
  console.log(await p.evaluate(() => document.getElementById('gitems').innerHTML.slice(0, 700)));
  await p.screenshot({ path: path.join(out, '3-garage-color.jpg'), type: 'jpeg', quality: 90 });
  await p.evaluate(() => window.__lk.closeGarage()); await p.evaluate(() => window.__lk.openStickers()); await r.run(2, false);
  await p.screenshot({ path: path.join(out, '4-stickers.jpg'), type: 'jpeg', quality: 90 });
  await p.evaluate(() => window.__lk.toHub()); await r.run(2, false);
  await p.screenshot({ path: path.join(out, '5-hub.jpg'), type: 'jpeg', quality: 90 });
  console.log(JSON.stringify((await p.evaluate(() => window.__ev)).slice(0, 14)));
  await r.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
