// Fast checks with real assertions (about half a minute): `node test/quick.js` after `node build.js`.
// test/game.js is the long playtest with screenshots; this file is for rules that must never break.
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
let failed = 0;
const check = (name, ok, info = '') => { console.log(ok ? 'ok  ' : 'FAIL', name, ok ? '' : info); if (!ok) failed++; };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, locale: 'ar-SA' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../www/index.html'));
  await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 60000 });
  const ev = fn => p.evaluate(fn);
  const shot = n => p.screenshot({ path: `${OUT}/q-${n}.png` });

  // ---- store ----
  const reset = await ev(() => { const L = window.__lk, d = L.Store.data; d.full = true; d.letters[0] = 3; d.totalStars = 9; L.Store.reset(); return { full: L.Store.data.full, letters: L.Store.data.letters[0] || 0 }; });
  check('reset keeps the paid unlock and clears progress', reset.full === true && reset.letters === 0, JSON.stringify(reset));
  await ev(() => { window.__lk.Store.data.full = false; window.__lk.Store.save(); });

  // ---- words on screen ----
  const ap = await ev(() => { const L = window.__lk, out = {}; for (const l of ['ar', 'en']) { L.startLevel('number', 1, l); out[l + 1] = document.getElementById('introtext').textContent; L.startLevel('number', 2, l); out[l + 2] = document.getElementById('introtext').textContent; L.startLevel('number', 5, l); out[l + 5] = document.getElementById('introtext').textContent; } L.toMap('number'); return out; });
  check('one apple, two apples', ap.ar1 === 'اجمع تفاحة واحدة' && ap.ar2 === 'اجمع تفاحتين' && /تفاحات/.test(ap.ar5), JSON.stringify(ap));

  // ---- music ----
  await p.click('body', { force: true });
  const mus = await ev(() => { const S = window.__lk.Sound; S.init(); S.setMusic(true); S.startMusic(); const a = !!S._timer; S.setMusic(false); const b = !!S._timer; S.setMusic(true); const c = !!S._timer; S.stopMusic(); const d = !!S._timer; S.setMusic(window.__lk.Store.data.settings.music); return [a, b, c, d].join(); });
  check('music timer only runs while music is on', mus === 'true,false,true,false', mus);

  // ---- parent gate and locked levels ----
  await ev(() => { window.__lk.toMap('word'); });
  await wait(300);
  const locked = await ev(() => { const n = document.querySelector('.node.paid'); n.click(); return { ask: !document.getElementById('askgu').classList.contains('hidden'), pay: !document.getElementById('paywall').classList.contains('hidden'), text: document.getElementById('askgu').textContent }; });
  check('a locked level asks for a grown-up and shows no price', locked.ask && !locked.pay && !/\$|\d/.test(locked.text), JSON.stringify(locked));
  await shot('ask-grownup');
  await ev(() => document.getElementById('agbtn').click());
  await wait(200); await shot('gate');
  const key = k => ev(`document.querySelector('#pgpad [data-k="${k}"]').click()`);
  const gateOpen = () => ev(() => !document.getElementById('pgate').classList.contains('hidden'));
  for (let i = 0; i < 3; i++) { await key(1); await key('✓'); }
  const lock = await ev(() => ({ until: window.__lk.Gate.until > Date.now(), off: document.getElementById('pgpad').classList.contains('off'), q: document.getElementById('pgq').textContent }));
  check('three wrong answers lock the gate', lock.until && lock.off && (await gateOpen()), JSON.stringify(lock));
  await shot('gate-locked');
  await ev(() => { window.__lk.Gate.until = Date.now() - 1; });
  await wait(700);
  const ans = String(await ev(() => window.__lk.Gate.ans));
  for (const c of ans) await key(c);
  await key('✓'); await wait(200);
  const pay = await ev(() => ({ gate: !document.getElementById('pgate').classList.contains('hidden'), pay: !document.getElementById('paywall').classList.contains('hidden') }));
  check('the right answer opens the offer', !pay.gate && pay.pay, JSON.stringify(pay));
  await ev(() => document.getElementById('pwclose').click());

  // ---- map: one kart pin ----
  const pins = await ev(() => { const L = window.__lk; L.Store.data.unlockAll = true; L.toMap('letter'); const n = document.querySelectorAll('.node .pin').length; L.Store.data.unlockAll = false; L.toMap('letter'); return [n, document.querySelectorAll('.node .pin').length].join(); });
  check('one kart pin on the map', pins === '1,1', pins);
  await shot('map-pin');

  // ---- number levels end with a real choice ----
  const numLevel = async wrongFirst => {
    await ev(() => { const L = window.__lk; L.Store.data.unlockAll = true; L.startLevel('number', 3, 'ar'); L.S.timeScale = 4; L.S.noAdapt = true; L.S.introDone = true; window.__ap = setInterval(() => { const r = L.S.pickups.find(q => q.kind === 'digit' && q.alive && q.right), want = r ? r.d : 0; L.keys.arrowleft = L.S.d < want - 0.8; L.keys.arrowright = L.S.d > want + 0.8; }, 30); });
    await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 60000 });
    for (let k = 0; k < 400 && !(await ev(() => { const L = window.__lk, a = L.S.collected < L.S.need && L.S.pickups.find(q => q.kind === 'apple' && q.alive); if (a) L.hitPickup(a); return L.S.collected >= L.S.need; })); k++) await wait(100);
    await p.waitForFunction(() => window.__lk.S.pickups.filter(q => q.kind === 'digit' && q.alive).length >= 2, null, { timeout: 20000 });
    const row = await p.evaluate(wf => { const L = window.__lk, r = L.S.pickups.filter(q => q.kind === 'digit' && q.alive); const w = wf && r.find(q => !q.right); if (w) setTimeout(() => { if (w.alive) L.hitPickup(w); }, 0); return { n: r.length, right: r.filter(q => q.right).length, digits: r.map(q => q.n).sort().join(), arch: !!L.S.arch }; }, wrongFirst);
    if (!wrongFirst) await shot('number-choice');
    await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 120000 });
    const stars = await ev(() => { clearInterval(window.__ap); const L = window.__lk; for (const k in L.keys) L.keys[k] = false; const st = L.Store.prog('number', 'ar')[3]; L.Store.data.numbers[3] = 0; return st; });
    return { row, stars };
  };
  const n1 = await numLevel(true);
  check('number level: three digits, one right, no gate before the answer', n1.row.n === 3 && n1.row.right === 1 && !n1.row.arch, JSON.stringify(n1.row));
  check('number level: a wrong digit costs a star', n1.stars === 2, String(n1.stars));
  const n2 = await numLevel(false);
  check('number level: right first time is 3 stars', n2.stars === 3, String(n2.stars));
  await ev(() => { const L = window.__lk; L.Store.data.unlockAll = false; L.S.timeScale = 1; L.toMap('number'); });

  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  if (failed) { console.error(`${failed} check(s) FAILED`); process.exit(1); }
  console.log('all quick checks passed');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
