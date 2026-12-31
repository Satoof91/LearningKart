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

  // levels that start with the hands: the test taps the apples, the baskets or the friends until the numbers appear
  await p.evaluate(() => setInterval(() => { const L = window.__lk, A = L.add, G = L.mg, q = s => document.querySelector(s); if (L.S.mode === 'add' && A && A.hands) (q('#adA span:not(.cnt):not(.out)') || q('#adB')).click(); if (L.S.mode === 'mg' && G && G.handsOn) (q('#mgstage .mbk:not(.on)') || q('#mgstage .mbag.next') || q('#mgstage .mgp')).click(); }, 160));
  // ---- store ----
  const reset = await ev(() => { const L = window.__lk, d = L.Store.data; d.full = true; d.letters[0] = 3; d.totalStars = 9; L.Store.reset(); return { full: L.Store.data.full, letters: L.Store.data.letters[0] || 0 }; });
  check('reset keeps the paid unlock and clears progress', reset.full === true && reset.letters === 0, JSON.stringify(reset));
  await ev(() => { window.__lk.Store.data.full = false; window.__lk.Store.save(); });

  // ---- first run: Play goes straight into the first letter with a steering hand ----
  await ev(() => document.getElementById('play').click());
  await ev(() => { window.__lk.S.introDone = true; });
  await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 30000 });
  await wait(900);
  const t0 = await ev(() => { const L = window.__lk; return { kind: L.S.kind, index: L.S.index, hand: document.getElementById('hud').className }; });
  await shot('tutorial');
  await ev(() => { window.__lk.keys.arrowleft = true; }); await wait(500);
  const t1 = await ev(() => { const L = window.__lk; L.keys.arrowleft = false; L.keys.arrowright = true; return document.getElementById('hud').className; });
  await wait(900);
  const t2 = await ev(() => { const L = window.__lk; L.keys.arrowright = false; return { hand: document.getElementById('hud').className, seen: L.Store.data.seen.includes('tut') }; });
  check('first run: Play starts the first letter and a hand teaches left then right', t0.kind === 'letter' && t0.index === 0 && /tut-l/.test(t0.hand) && /tut-r/.test(t1) && !/tut/.test(t2.hand) && t2.seen, JSON.stringify([t0, t1, t2]));
  await ev(() => window.__lk.toTitle());
  await ev(() => document.getElementById('play').click()); await wait(300);
  check('after the first race Play opens the hub', await ev(() => window.__lk.S.mode === 'hub'));

  // ---- words on screen ----
  const ap = await ev(() => { const L = window.__lk, out = {}; for (const l of ['ar', 'en']) { L.startLevel('number', 1, l); out[l + 1] = document.getElementById('introtext').textContent; L.startLevel('number', 2, l); out[l + 2] = document.getElementById('introtext').textContent; L.startLevel('number', 5, l); out[l + 5] = document.getElementById('introtext').textContent; } L.toMap('number'); return out; });
  check('one apple, two apples', ap.ar1 === 'اجمع تفاحة واحدة' && ap.ar2 === 'اجمع تفاحتين' && /تفاحات/.test(ap.ar5), JSON.stringify(ap));

  // ---- build the bridge: every sum fits its gaps; a wrong answer costs a star, the right one brings the kart over ----
  const br = await ev(async () => {
    const L = window.__lk, B = L.bridge, bad = []; L.Store.data.full = true; L.Store.data.seen.push('guide:bridge'); const voice = L.Voice.enabled; L.Voice.enabled = false;
    const f = B.frame, go = async n => { for (let i = 0; i < n * 20; i++) { f.call(B, 0.05); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }, R0 = B.g.renderer.render; B.frame = () => {};
    B.g.renderer.render = () => {};
    for (const l of ['ar', 'en']) for (let i = 0; i < 20; i++) { L.Store.data.unlockAll = true; L.startLevel('bridge', i, l); for (const R of B.lv.rounds) { const open = R.spans.reduce((n, p) => n + p.len - p.pre, 0); if (open !== (R.per ? R.ans * R.spans.length : R.ans) || !R.choices.includes(R.ans) || new Set(R.choices).size !== R.choices.length || R.choices.some(x => x < 1)) bad.push(R); } }
    L.startLevel('bridge', 3, 'ar'); let first = true;
    for (let k = 0; k < 400 && !B.done; k++) { await go(0.5); if (B.busy) continue; const n = first ? B.R.choices.find(x => x !== B.R.ans) : B.R.ans; first = false; document.querySelector(`#brans [data-n="${n}"]`).click(); }
    await go(4); const out = { bad: bad.length, stars: L.Store.prog('bridge', 'ar')[3], end: !document.getElementById('bend').classList.contains('hidden') };
    L.toMap(); out.closed = !B.on; delete B.frame; B.g.renderer.render = R0; L.Voice.enabled = voice; L.Store.data.unlockAll = false; L.Store.data.full = false; L.Store.data.bridge.fill(0); return out;
  });
  check('build the bridge: sums fit the gaps, one mistake gives two stars', br.bad === 0 && br.stars === 2 && br.end && br.closed, JSON.stringify(br));
  // ---- the number train: the asked train is there once; both kinds of level are won, one mistake gives two stars; nothing stays behind ----
  const nt = await ev(async () => {
    const L = window.__lk, N = L.ntrain, bad = [], stars = [], mem = [], D = L.Store.data; D.full = D.unlockAll = true; D.seen.push('guide:ntrain', 'guide:ntbuild'); const voice = L.Voice.enabled; L.Voice.enabled = false;
    const f = N.frame, go = async n => { for (let i = 0; i < n * 20; i++) { f.call(N, 0.05); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }, R0 = N.g.renderer.render, cheer = N.g.boardCheer; N.frame = () => {}; N.g.renderer.render = () => {}; N.g.boardCheer = async () => {};
    for (const l of ['ar', 'en']) for (let i = 0; i < 8; i++) { L.startLevel('ntrain', i, l); for (const R of N.lv.rounds) if (N.see ? R.rows.length !== N.lv.rows || new Set(R.rows).size !== R.rows.length || !R.rows.includes(R.n) : R.loose <= R.n) bad.push([l, i, R]); }
    for (const [i, l] of [[1, 'ar'], [5, 'en']]) {
      L.startLevel('ntrain', i, l); let first = true;
      for (let k = 0; k < 500 && !N.done; k++) {
        await go(0.5); if (N.busy || N.done) continue; const n = N.R.n, want = first ? (N.see ? N.R.rows.find(x => x !== n) : n - 1) : n; first = false;
        if (N.see) document.querySelector(`#nthits [data-n="${want}"]`).click(); else { while (N.T0.wagons.length < want) { document.querySelector('#nthits .loose').click(); await go(0.6); } document.getElementById('ntgo').click(); }
      }
      await go(4); stars.push(L.Store.prog('ntrain', l)[i]);
    }
    const end = !document.getElementById('bend').classList.contains('hidden');
    for (let k = 0; k < 3; k++) { L.startLevel('ntrain', 5, 'ar'); await go(0.5); L.toMap(); mem.push(N.g.renderer.info.memory.geometries); }
    const out = { bad, stars, end, closed: !N.on, mem }; delete N.frame; N.g.renderer.render = R0; N.g.boardCheer = cheer; L.Voice.enabled = voice; D.unlockAll = D.full = false; D.ntrain.fill(0); D.enNtrain.fill(0); return out;
  });
  check('number train: one right train per question, one mistake gives two stars, closes clean', !nt.bad.length && nt.stars.join() === '2,2' && nt.end && nt.closed && nt.mem[1] === nt.mem[2], JSON.stringify(nt));

  // ---- make ten: every question fits the ten seats; a mistake costs a star; the home mission opens once and gives a sticker ----
  const tn = await ev(async () => {
    const L = window.__lk, N = L.ntrain, bad = [], stars = [], mem = [], D = L.Store.data, $ = s => document.querySelector(s); D.full = D.unlockAll = true; D.seen.push('guide:ntfill', 'guide:ntneed', 'guide:ntcross'); const voice = L.Voice.enabled; L.Voice.enabled = false;
    const f = N.frame, go = async n => { for (let i = 0; i < n * 20; i++) { f.call(N, 0.05); await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } }, R0 = N.g.renderer.render, cheer = N.g.boardCheer; N.frame = () => {}; N.g.renderer.render = () => {}; N.g.boardCheer = async () => {};
    const tap = async () => { const b = $('#nthits .wait'), o = { bubbles: true, clientX: 5, clientY: 5 }; b.dispatchEvent(new PointerEvent('pointerdown', o)); dispatchEvent(new PointerEvent('pointerup', o)); await go(0.6); };
    for (const l of ['ar', 'en']) for (let i = 8; i < 11; i++) { L.startLevel('ntrain', i, l); for (const R of N.lv.rounds) if (N.lv.ten === 'cross' ? R.a + R.b !== R.n || R.n <= 10 || R.loose !== R.b || new Set(R.choices).size !== 3 || !R.choices.includes(R.n) : R.a + R.b !== 10 || R.b < 1 || R.loose <= R.b) bad.push([l, i, R]); }
    for (const [i, l, mistakes] of [[8, 'ar', 1], [9, 'en', 3], [10, 'ar', 1]]) {
      L.startLevel('ntrain', i, l); let left = mistakes, on = 0, round = -1;
      for (let k = 0; k < 900 && !N.done; k++) {
        await go(0.5); if (N.busy || N.done) continue; if (N.round !== round) { round = N.round; on = 0; }
        if (N.phase === 'sum') { const n = left > 0 ? N.R.choices.find(x => x !== N.R.n) : N.R.n; left--; $(`#ntans [data-n="${n}"]`).click(); continue; }
        if (N.lv.ten === 'cross') { await tap(); continue; }
        // too few, too many (get ready), then right
        const want = left > 0 ? (N.lv.ten === 'need' && left === 1 ? N.R.b + 1 : N.R.b - 1) : N.R.b; 
        const ready = () => (N.lv.ten === 'need' ? N.waiting.filter(p => p.on).length : N.sat - N.R.a);
        for (let q = 0; q < 14 && ready() !== Math.max(1, want); q++) { if (ready() > Math.max(1, want)) { N.waiting.filter(p => p.on).slice(-1).forEach(p => N.pick10(p)); await go(0.6); } else if (N.lv.ten === 'need') { N.pick10(N.waiting.find(p => !p.on)); await go(0.6); } else await tap(); }
        if (Math.max(1, want) !== N.R.b) left--; $('#ntgo').click();
      }
      await go(1); stars.push(L.Store.prog('ntrain', l)[i]);
    }
    for (let k = 0; k < 3; k++) { L.startLevel('ntrain', 10, 'ar'); await go(0.5); L.toMap(); mem.push(N.g.renderer.info.memory.geometries); }
    L.toMap('ntrain'); $('#mhomew').click(); const home = { open: !$('#homew').classList.contains('hidden'), text: $('#hmtext').textContent }; $('#hmdone').click(); home.kept = D.home.join(''); $('#hmdone').click(); home.shut = $('#homew').classList.contains('hidden');
    L.openStickers(); home.sticker = document.querySelectorAll('.stk.hw').length; L.toMap();
    const out = { bad, stars, closed: !N.on, mem, home }; delete N.frame; N.g.renderer.render = R0; N.g.boardCheer = cheer; L.Voice.enabled = voice; D.unlockAll = D.full = false; D.ntrain.fill(0); D.enNtrain.fill(0); D.home.fill(0); return out;
  });
  check('make ten: the sums fit, mistakes cost stars, the home mission gives one sticker', !tn.bad.length && tn.stars.join() === '2,1,2' && tn.closed && tn.mem[1] === tn.mem[2] && tn.home.open && tn.home.text.length > 9 && tn.home.kept === '000000001000000000000000' && tn.home.shut && tn.home.sticker === 1, JSON.stringify(tn));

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
  // back from a finished level the kart drives along the road to the next one; in calm mode it is simply there
  const dv = await ev(() => { const L = window.__lk, d = L.Store.data, S = L.S, back = () => { S.lang = 'ar'; S.kind = 'letter'; S.index = 0; S.mode = 'celebrate'; L.toMap(); return document.querySelector('.node.next .pin').getAnimations().length; };
    const keep = d.letters.slice(); d.letters.fill(0); L.toMap('letter'); d.letters[0] = 3; const drives = back(); d.settings.calm = true; L.applySettings(); d.letters[1] = 3; const calm = back(); d.settings.calm = false; L.applySettings();
    const sil = document.querySelectorAll('.node.locked .sil').length, emoji = /\p{Extended_Pictographic}/u.test(document.getElementById('map').textContent.replace(/[★✓]/g, '')); d.letters.splice(0, keep.length, ...keep); L.toMap('letter'); return { drives, calm, sil, emoji }; });
  check('map: the kart drives on after a level, not in calm mode; locked letters are shadows; no emoji', dv.drives === 1 && dv.calm === 0 && dv.sil > 20 && !dv.emoji, JSON.stringify(dv));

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

  // ---- tricky facts and the parents' report ----
  const tf = await ev(() => { const L = window.__lk, St = L.Store; St.data.mulMiss = {}; St.factMiss(7, 3); St.factMiss(3, 7); St.factMiss(6, 8); St.factRight(6, 8); St.factRight(6, 8); St.addMiss(1, 'ar'); St.addMiss(1, 'ar'); St.addMiss(4, 'ar'); return { facts: St.trickyFacts(), weak: St.weakLetters('ar') }; });
  check('missed facts are remembered and fade when known', tf.facts.length === 1 && tf.facts[0].g === 3 && tf.facts[0].s === 7 && tf.facts[0].n === 4 && tf.weak[0].i === 1, JSON.stringify(tf));
  await ev(() => { window.__lk.toHub(); window.__lk.openSettings(); window.__lk.openReport(); });
  await wait(300); await shot('report');
  const rep = await ev(() => ({ rows: document.querySelectorAll('#repbody .rrow').length, letters: document.querySelectorAll('#repbody [data-rl]').length, prac: !!document.getElementById('repprac') }));
  check('the report shows the worlds, weak letters and a practise button', rep.rows >= 3 && rep.letters === 2 && rep.prac, JSON.stringify(rep));
  await ev(() => document.getElementById('repprac').click());
  await wait(600);
  const tp = await ev(() => { const L = window.__lk, g = L.mg; return { mode: L.S.mode, rounds: g && g.lv.rounds.length, has: g && g.lv.rounds.some(r => r.g * r.s === 21), practice: g && g.lv.practice }; });
  check('practise these starts a round with the missed fact', tp.mode === 'mg' && tp.rounds >= 6 && tp.has && tp.practice, JSON.stringify(tp));
  await shot('tricky');
  await ev(() => { const L = window.__lk; L.toMap('mul'); L.Store.data.full = true; L.openPractice(); });
  await wait(200); await shot('practice-pick');
  check('the practice picker offers the tricky ones', await ev(() => !!document.querySelector('#mpgrid .tricky')));
  await ev(() => { const L = window.__lk; document.getElementById('mpick').classList.add('hidden'); L.Store.data.full = false; L.Store.data.mulMiss = {}; L.Store.data.miss.fill(0); L.Store.save(); L.toHub(); });

  // ---- review stop on the letters road ----
  const rv0 = await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(0); L.toMap('letter'); const a = document.querySelectorAll('.node.review'); const lockedFirst = a[0].classList.contains('locked'); d.letters.fill(2, 0, 4); d.miss[1] = 3; L.toMap('letter'); const b = document.querySelector('.node.review'); return { n: a.length, lockedFirst, open: b.classList.contains('current'), pin: !!b.querySelector('.pin'), pins: document.querySelectorAll('.node .pin').length }; });
  check('the letters road has a review stop after every 4 letters', rv0.n === 7 && rv0.lockedFirst && rv0.open && rv0.pin && rv0.pins === 1, JSON.stringify(rv0));
  await shot('map-review');
  await ev(() => document.querySelector('.node.review').click());
  await wait(500); await shot('review');
  const rv1 = await ev(() => { const g = window.__lk.rv; return { mode: window.__lk.S.mode, rounds: g.rounds.length, inRange: g.rounds.every(r => r.t < 4 && r.opts.length === 4 && r.opts.includes(r.t)), weak: g.rounds.some(r => r.t === 1), balloons: document.querySelectorAll('.rvb').length }; });
  check('a review asks six questions about learned letters, the weak one among them', rv1.mode === 'rv' && rv1.rounds === 6 && rv1.inRange && rv1.weak && rv1.balloons === 4, JSON.stringify(rv1));
  // one wrong tap, then all right
  await ev(() => { const g = window.__lk.rv, r = g.rounds[0]; window.__lk.reviewTap(r.opts.findIndex(i => i !== r.t)); });
  for (let k = 0; k < 6; k++) {
    await p.waitForFunction(k => { const g = window.__lk.rv; return g.round === k && !g.busy; }, k, { timeout: 15000 });
    await ev(() => { const g = window.__lk.rv, r = g.rounds[g.round]; window.__lk.reviewTap(r.opts.indexOf(r.t)); });
  }
  await p.waitForFunction(() => !document.getElementById('bend').classList.contains('hidden'), null, { timeout: 15000 });
  const rv2 = await ev(() => { const L = window.__lk; return { stars: L.Store.data.rev[0], next: !document.getElementById('bnext').classList.contains('hidden') }; });
  check('one mistake in a review is 2 stars, kept on the stop', rv2.stars === 2 && rv2.next, JSON.stringify(rv2));
  await ev(() => document.getElementById('bnext').click()); await wait(300);
  const rv3 = await ev(() => { const L = window.__lk; return { kind: L.S.kind, index: L.S.index }; });
  check('after the review the road goes on with the fifth letter', rv3.kind === 'letter' && rv3.index === 4, JSON.stringify(rv3));
  await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(0); d.rev.fill(0); d.miss.fill(0); L.Store.save(); L.toHub(); });

  // ---- garage: opens with learning stars, nothing is spent ----
  const g0 = await ev(() => { const L = window.__lk; L.openGarage('hub'); return { locked: document.querySelector('.gitem:nth-child(2)').classList.contains('locked'), next: document.getElementById('gnext').textContent, tabs: document.querySelectorAll('.gtab').length }; });
  const g1 = await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(3, 0, 4); L.closeGarage(); L.openGarage('hub'); const it = document.querySelector('.gitem:nth-child(2)'); const open = !it.classList.contains('locked'); it.click(); return { open, body: d.look.body, stars: L.Store.learnStars(), shown: document.getElementById('gstars').textContent }; });
  check('garage: an item opens at its threshold and costs nothing', g0.locked && /★ (5|٥)$/.test(g0.next) && g0.tabs === 6 && g1.open && g1.body === 'racer' && g1.stars === 12 && g1.shown === '12', JSON.stringify([g0, g1]));
  await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(3); d.words.fill(3); d.numbers.fill(3); d.look.trail = 'rainbow'; L.closeGarage(); L.openGarage('hub'); document.querySelector('.gtab:nth-child(4)').click(); });
  await wait(1200); await shot('garage-trail');
  await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(0); d.words.fill(0); d.numbers.fill(0); d.look.trail = 'none'; d.look.body = 'classic'; L.Store.save(); L.closeGarage(); });

  // ---- Arabic letter shapes: find the letter inside the word ----
  const sh0 = await ev(() => { const L = window.__lk; L.toMap('letter'); const chip = !!document.querySelector('[data-mode="shapes"]'); L.startLevel('shapes', 4, 'ar'); const g = L.vg, r = g.lv.rounds[0]; const tiles = [...document.querySelectorAll('#vgpick .vsh')];
    return { chip, mode: L.S.mode, rounds: g.lv.rounds.length, mid: g.lv.rounds.every(x => x.pos === 'mid' && [...x.word][x.at] === x.ch), tiles: tiles.length === [...r.word].length, zwj: tiles[r.at].textContent.startsWith('‍') || 'أدذرزو'.includes([...r.word][r.at - 1]), ask: document.querySelector('#vgstage .vask').textContent === r.ch, words: new Set(g.lv.rounds.map(x => x.word)).size }; });
  check('letter shapes: five words, the asked letter in the middle, one tile per letter', sh0.mode === 'vg' && sh0.rounds === 5 && sh0.mid && sh0.tiles && sh0.zwj && sh0.ask && sh0.words === 5, JSON.stringify(sh0));
  await wait(2500); await shot('shapes');
  const sh1 = await ev(async () => { const L = window.__lk, g = L.vg; for (let n = 0; n < 40 && g.busy; n++) await new Promise(r => setTimeout(r, 250)); const r = g.lv.rounds[0]; const el = document.querySelector(`#vgpick .vsh[data-k="${r.ans}"]`); el.click(); await new Promise(r => setTimeout(r, 300)); return { ok: el.classList.contains('ok'), busy: g.busy }; });
  check('letter shapes: the right tile turns green', sh1.ok, JSON.stringify(sh1));
  await ev(() => window.__lk.toMap('letter'));

  // ---- hub: sticker book, gift news on the garage card, few chips ----
  const hb = await ev(() => { const L = window.__lk, d = L.Store.data; d.letters.fill(0); d.words.fill(0); d.letters[0] = 3; d.letters[1] = 1; d.words[2] = 2; d.seen.push('gift!'); L.toHub();
    return { cards: [...document.querySelectorAll('.wcard')].map(c => c.dataset.world).join(','), gift: !!document.querySelector('.wcard.w-garage.gift .giftb'), wide: document.getElementById('cards').scrollWidth <= innerWidth, cnt: document.querySelector('.w-stickers .cnt').textContent }; });
  check('hub: five cards fit, the garage card carries the gift', hb.cards === 'letter,word,number,stickers,garage' && hb.gift && hb.wide && /^3\//.test(hb.cnt), JSON.stringify(hb));
  await wait(700); await shot('hub5');
  const sk = await ev(async () => { const L = window.__lk; document.querySelector('.wcard.w-stickers').click(); await new Promise(r => setTimeout(r, 600));
    return { mode: L.S.mode, got: document.querySelectorAll('#stkgrid button.stk').length, gold: document.querySelectorAll('#stkgrid .stk.gold').length, empty: document.querySelectorAll('#stkgrid .stk.empty').length, drawn: [...document.querySelectorAll('#stkgrid img')].every(i => i.src.startsWith('data:') || i.src.startsWith('blob:')) }; });
  check('sticker book: finished letters and words are stickers, 3 stars is gold', sk.mode === 'stickers' && sk.got === 3 && sk.gold === 1 && sk.empty > 30 && sk.drawn, JSON.stringify(sk));
  await shot('stickers');
  const gf = await ev(() => { const L = window.__lk; document.getElementById('stkback').click(); const hub = L.S.mode; L.openGarage('hub'); L.closeGarage(); return { hub, gift: L.Store.data.seen.includes('gift!'), card: !!document.querySelector('.wcard.gift') }; });
  check('opening the garage ends the gift news', gf.hub === 'hub' && !gf.gift && !gf.card, JSON.stringify(gf));
  const ch = await ev(() => { const L = window.__lk, c = () => [...document.querySelectorAll('#chips .chip')].length; L.toMap('letter'); const ar = c(); document.querySelector('#chips .chip[data-group=sound]').click(); const inAr = c(), tab = L.mapTab; document.querySelector('#chips .chip').click(); const back = c(); L.toMap('enletter'); const en = c(); L.toMap('letter');
    return { ar, inAr, tab, back, en }; });
  check('letters world: five chips, the sound games behind one', ch.ar === 5 && ch.inAr >= 2 && ch.back === 5 && ch.en === 4, JSON.stringify(ch));
  await shot('chips');
  await ev(() => { const d = window.__lk.Store.data; d.letters.fill(0); d.words.fill(0); window.__lk.Store.save(); });

  // ---- parents: play time, calm mode, larger text, captions ----
  const st0 = await ev(() => { const L = window.__lk, s = L.Store.data.settings; L.toHub(); L.openSettings(); const rows = document.querySelectorAll('#sgrid .opt').length, segs = document.querySelectorAll('#sgrid .opt.wide .seg button').length;
    s.calm = true; s.bigText = true; s.captions = true; L.applySettings(); const cls = document.body.className; L.Voice.onText('بَطَّة'); const cap = document.getElementById('cap'); const shown = !cap.classList.contains('hidden') && cap.textContent === 'بَطَّة'; L.Voice.onText('');
    const box = document.querySelector('#settings .box'); return { rows, segs, cls, shown, gone: cap.classList.contains('hidden'), scroll: box.scrollHeight >= box.clientHeight }; });
  check('settings: calm mode, larger text and captions apply', st0.rows >= 11 && st0.segs === 4 && /calm/.test(st0.cls) && /big/.test(st0.cls) && st0.shown && st0.gone, JSON.stringify(st0));
  await shot('settings-big');
  const tm = await ev(() => { const L = window.__lk, s = L.Store.data.settings; document.getElementById('sclose').click(); s.calm = false; s.bigText = false; s.captions = false; L.applySettings();
    s.timer = 10; L.playState().used = 599; L.toMap('letter'); const before = !document.getElementById('sleep').classList.contains('hidden'); L.playState().used = 601; L.startLevel('letter', 0, 'ar'); const mode = L.S.mode;
    return { before, asleep: !document.getElementById('sleep').classList.contains('hidden'), mode, title: document.getElementById('sltitle').textContent }; });
  check('play time: when the minutes are used the kart sleeps and no level starts', !tm.before && tm.asleep && ['map', 'hub'].includes(tm.mode) && tm.title.length > 3, JSON.stringify(tm));
  await wait(300); await shot('sleep');
  const wk = await ev(() => { const L = window.__lk; document.getElementById('slpar').click(); const gate = !document.getElementById('pgate').classList.contains('hidden'); document.getElementById('pgclose').click(); const still = !document.getElementById('sleep').classList.contains('hidden');
    L.Store.data.settings.timer = 0; const off = !L.sleepCheck(); document.getElementById('sleep').classList.add('hidden'); L.Store.data.play = null; L.Store.save(); return { gate, still, off }; });
  check('play time: more time only behind the parent gate', wk.gate && wk.still && wk.off, JSON.stringify(wk));

  // ---- addition / subtraction: a lesson of what the sign means comes before the first game, once ----
  for (const [op, lang] of [['add', 'ar'], ['sub', 'ar'], ['add', 'en'], ['sub', 'en']]) {
    await p.evaluate(([op, lang]) => { const L = window.__lk; L.Store.data.seen = L.Store.data.seen.filter(k => k !== `lesson:${op}-${lang}`); L.startLevel(op, 0, lang); }, [op, lang]);
    await wait(2500);
    const l0 = await ev(() => { const L = window.__lk; return { on: !!L.add.inLesson, cls: document.getElementById('add').className, answers: document.querySelectorAll('#adans button').length, skip: getComputedStyle(document.getElementById('adskip')).display }; });
    if (op === 'add' && lang === 'ar') await shot('lesson-add');
    await ev(() => document.getElementById('adskip').click());
    await p.waitForFunction(() => { const A = window.__lk.add; return !A.inLesson && !A.busy; }, null, { timeout: 30000 });
    const l1 = await p.evaluate(([op, lang]) => { const L = window.__lk; return { seen: L.Store.data.seen.includes(`lesson:${op}-${lang}`), answers: document.querySelectorAll('#adans button').length, cls: document.getElementById('add').className }; }, [op, lang]);
    await p.evaluate(([op, lang]) => window.__lk.startLevel(op, 0, lang), [op, lang]); await wait(300);
    const again = await ev(() => !!window.__lk.add.inLesson);
    check(`${op} ${lang}: the lesson comes first, skip starts the game, and it is not shown again`, l0.on && /lesson/.test(l0.cls) && l0.answers === 0 && l0.skip !== 'none' && l1.seen && l1.answers === 3 && !/lesson/.test(l1.cls) && !again, JSON.stringify({ l0, l1, again }));
  }
  await ev(() => window.__lk.toHub());

  // ---- animal parade: friends run along after right picks, for show only ----
  const pr = await ev(async () => {
    const L = window.__lk, S = L.S, P = L.parade, d = L.Store.data, sleep = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 400 && !f(); i++) await sleep(50); };
    S.noAdapt = true; if (!d.seen.includes('tut')) d.seen.push('tut'); d.letters.fill(0); d.letters[3] = d.letters[4] = d.letters[5] = 1; L.toMap('letter');
    const start = async () => { L.startLevel('letter', 9, 'ar'); S.introDone = true; await until(() => S.mode === 'drive' && S.pickups.some(q => q.kind === 'target')); };
    const take = kind => { const q = S.pickups.find(q => q.kind === kind && q.alive); L.hitPickup(q); };
    await start(); const n = [P.count], own = L.cur().animal; take('target'); n.push(P.count); take('wrong'); n.push(P.count); take('target'); n.push(P.count);
    const ids = () => P.r.map(r => r.a.id); L.Voice.stop(); await until(() => S.pickups.some(q => q.kind === 'target' && q.alive)); take('target'); n.push(P.count); const three = ids();
    await until(() => S.pickups.some(q => q.kind === 'target' && q.alive)); take('target'); n.push(P.count); const wrong = S.wrong;
    const inScene = () => { let c = 0; L.scene.children.forEach(o => { if (/^animal:/.test(o.name)) c++; }); return c; }; const on = inScene();
    L.setPaused(true); L.toMap('letter'); const left = [P.count, P.stock.length, inScene()];
    await start(); take('target'); await start(); const again = P.count;                      // restart
    S.collected = S.need; await until(() => S.arch); S.speed = 25; S.timeScale = 4; await until(() => S.mode === 'celebrate'); S.timeScale = 1; const stars = L.Store.prog('letter', 'ar')[9]; L.toHub();
    return { n, three, own, wrong, on, left, again, stars, gone: inScene() };
  });
  check('parade: one friend per right pick, three at most, none for a wrong pick', pr.n.join() === '0,1,1,2,3,3' && pr.wrong === 1, JSON.stringify(pr));
  check('parade: friends already met, all different, never the animal of the level', new Set(pr.three).size === 3 && !pr.three.includes(pr.own), JSON.stringify(pr));
  check('parade: everybody is gone after leaving, on a restart too', pr.on === 3 && pr.left.join() === '0,0,0' && pr.again === 0 && pr.gone === 0, JSON.stringify(pr));
  check('parade: does not change the stars', pr.stars === 3, JSON.stringify(pr));
  const pw = await ev(async () => { const L = window.__lk, S = L.S; L.startLevel('word', 0, 'ar'); S.introDone = true; for (let i = 0; i < 200 && !(S.mode === 'drive' && S.pickups.some(q => q.kind === 'target')); i++) await new Promise(r => setTimeout(r, 50)); L.hitPickup(S.pickups.find(q => q.kind === 'target')); const c = L.parade.count; L.toHub(); return c; });
  check('parade: only on letter levels', pw === 0, pw);
  await ev(() => { const d = window.__lk.Store.data; d.letters.fill(0); window.__lk.Store.save(); });

  // ---- listening race «من ينادي؟» ----
  const cl = await ev(() => { const L = window.__lk, bad = []; const out = {};
    for (const l of ['ar', 'en']) { const v = L.callLevels(l), tr = L.TRACKS[l]; out[l] = v.length; out[l + 'Stars'] = new Set(v.map(x => x.id)).size; out[l + 'Letters'] = v.map((x, i) => (x.letters ? i : '')).join('');
      v.forEach((x, i) => { if (x.rounds.length !== 5 || !x.rounds.some(r => r[0].id === x.id)) bad.push(l + i + ' star');
        for (const f of [x, ...x.rounds.flat()]) { if (!f || !f.say) { bad.push(l + i); continue; } if (!L.Voice.hasClip(f.say)) bad.push(l + i + ' no name ' + f.id); if (!L.Sound.hasCall(f.id)) bad.push(l + i + ' no call ' + f.id); if (f.sound && ![f.sound].flat().every(t => L.Voice.hasClip(t))) bad.push(l + i + ' no sound ' + f.id); }
        for (const [a, b] of x.rounds) { if (a.id === b.id) bad.push(l + i + ' same'); if (x.letters && (!a.own || !b.own || a.ch === b.ch || !tr.letters.some(t => t.ch === a.ch && t.animal === a.id))) bad.push(l + i + ' letter ' + a.id + b.id); } }); }
    out.free = [0, 4, 5, 9].map(i => L.Purchase.isFree('call', i)); out.bad = bad; return out; });
  check('calls: 10 levels per language, own star animals, letters only in the last three', cl.ar === 10 && cl.en === 10 && cl.arStars === 10 && cl.enStars === 10 && cl.arLetters === '789' && cl.enLetters === '789', JSON.stringify(cl));
  check('calls: every animal has its call and its recorded name', cl.bad.length === 0, cl.bad.join());
  check('calls: levels 1-5 free, the rest with the full game', cl.free.join() === 'true,true,false,false', cl.free.join());
  const cr = await ev(async () => {
    const L = window.__lk, S = L.S, R = L.race, d = L.Store.data, o = { overlap: 0, early: 0, log: [] }, nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, n = 900) => { for (let i = 0; i < n && !f(); i++) await nap(20); return !!f(); };
    const nums = JSON.stringify([d.numbers, d.enNumbers, d.letters]), watch = setInterval(() => { if (L.Sound.calling && L.Voice.busy) o.overlap++; if (R.phase === 'call' && S.pickups.some(q => q.spr && q.alive && q.d && q.kind !== 'coin' && q.pop == null)) o.early++; }, 4);
    const round = async kind => { S.timeScale = 4; await until(() => R.phase === 'call'); S.timeScale = 1; o.called = (o.called || 0) + (await until(() => L.Sound.calling, 60) ? 1 : 0); if (S.pickups.some(q => q === (R.R || {}).tp && q)) o.early++; await until(() => R.phase === 'choose'); const w = R.R.who.id; S.speed = 0; L.hitPickup(kind === 'target' ? R.R.tp : R.R.wp); return w; };
    const race = async (picks, lang, i) => { L.startLevel('call', i, lang); await until(() => S.mode === 'drive'); const who = []; for (const k of picks) who.push(await round(k)); const joined = L.parade.count; S.timeScale = 4; await until(() => S.arch); await until(() => S.mode === 'celebrate', 1500); S.timeScale = 1; return { who, joined, need: S.need, wrong: S.wrong, col: S.collected }; };
    if (!d.seen.includes('guide:call')) d.seen.push('guide:call');
    o.a = await race(['target', 'wrong', 'target', 'wrong', 'target', 'target', 'target'], 'ar', 0); await nap(3500); o.ar = d.call.join(''); L.toMap(); o.tab = !!document.querySelector('#chips .chip.on svg.ear');
    o.b = await race(['target', 'target', 'target', 'target', 'target'], 'en', 1); o.en = d.enCall.join(''); o.same = JSON.stringify([d.numbers, d.enNumbers, d.letters]) === nums;
    // sound off: the animal looks out of the bush instead, and the race goes on
    d.settings.sfx = false; L.applySettings(); L.startLevel('call', 0, 'ar'); await until(() => S.mode === 'drive'); S.timeScale = 4; o.mute = await until(() => R.phase === 'choose') && !!R.R.bush.peep; S.timeScale = 1; d.settings.sfx = true; L.applySettings();
    // pause during a call, then leave
    L.startLevel('call', 0, 'ar'); await until(() => S.mode === 'drive'); S.timeScale = 4; await until(() => R.phase === 'call'); S.timeScale = 1; await until(() => L.Sound.calling, 60); L.setPaused(true); await nap(200); o.quiet = !L.Sound.calling; L.setPaused(false); o.again = await until(() => R.phase === 'choose'); L.toHub(); o.left = R.bushes.length + L.parade.count; o.on = R.on;
    clearInterval(watch); return o; });
  const same = cr.a.who[1] === cr.a.who[2] && cr.a.who[3] === cr.a.who[4];
  check('calls: five right picks, the same animal calls again after a wrong one', cr.a.need === 5 && cr.a.col === 5 && cr.a.wrong === 2 && same && cr.b.wrong === 0, JSON.stringify(cr));
  check('calls: 2 mistakes 2 stars, none 3 stars, each language its own list', cr.ar === '2000000000' && cr.en === '0300000000' && cr.tab, JSON.stringify(cr));
  check('calls: numbers and letters keep their own progress', cr.same, JSON.stringify(cr));
  check('calls: the bubbles wait for the call, voice and calls never together', cr.called === 12 && cr.overlap === 0 && cr.early === 0, JSON.stringify(cr));
  check('calls: with the sound off the animal shows itself', cr.mute, JSON.stringify(cr));
  check('calls: pause stops the call, going on repeats it, leaving clears the race', cr.quiet && cr.again && cr.left === 0 && !cr.on, JSON.stringify(cr));

  // ---- my zoo: opens from the sticker book, a tap says the call and then the name, nothing stays behind ----
  await ev(() => { const L = window.__lk, d = L.Store.data; d.full = true; d.settings.sfx = d.settings.voice = true; d.settings.calm = false; L.applySettings(); d.letters.fill(2); L.toHub(); }); await wait(700);
  await ev(() => document.querySelector('.wcard.w-stickers').click()); await wait(700);
  const zo = await ev(async () => { const L = window.__lk, z = L.zoo, V = L.Voice, info = L.renderer.info, o = {}, nap = ms => new Promise(r => setTimeout(r, ms)), until = async (f, n = 200) => { for (let i = 0; i < n && !f(); i++) await nap(50); return !!f(); };
    const said = [], say = V.say; V.say = function (t, ...a) { said.push(t); return say.call(this, t, ...a); }; let over = 0; const watch = setInterval(() => { if (V.busy && L.Sound.calling) over++; }, 15);
    const visit = async () => { document.getElementById('stkzoo').click(); await until(() => z.on && z.acts.length > 2 && z.acts.every(r => r.born > 0.3)); };
    await visit(); o.mode = L.S.mode; o.shown = z.acts.length; o.all = [...z.met].every(id => z.home.has(id)); o.nav = document.querySelectorAll('#zonav button').length; o.tray = document.querySelectorAll('#zotray button').length; await nap(450);
    const who = z.acts.filter(r => L.Sound.hasCall(r.id) && Math.abs(r.x - z.cx) < 12).slice(0, 2), pad = document.getElementById('zopad'); o.who = who.length;
    // through the real pointer path: the finger goes down and up on the animal
    const tap = r => { const [x, y] = z.scr(r.x, r.h * 0.5 - r.wet * r.h * 0.2, r.z); for (const t of ['pointerdown', 'pointerup']) pad.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true })); };
    tap(who[0]); o.first = z.saying; o.call = await until(() => L.Sound.calling, 40); o.name = await until(() => said.length > 0) && said[0] === z.g.info(o.first).say; o.medal = document.getElementById('zomedal').classList.contains('on'); await until(() => !z.saying); said.length = 0;
    // quick taps on two animals: one voice, and the last animal's name is the one that is said
    for (let i = 0; i < 8; i++) { z.hello(who[i % 2]); await nap(60); } o.end = await until(() => !z.saying) && said.length <= 2 && said[said.length - 1] === z.g.info(who[1].id).say; o.said = said.join();
    const btn = k => document.querySelector('#zotray [data-k=' + k + ']').click(); btn('apple'); o.treat = z.treats.length === 1 && await until(() => z.treats.length === 0, 400);
    btn('bubbles'); await until(() => z.bubbles.length > 3); const n = z.bubbles.length, b = z.bubbles.find(b => !b.gone), q = z.scr(b.x, b.y, b.z); o.pop = z.tap(q[0], q[1]) === 'bubble' && n > 3; btn('ball'); o.ball = !!z.ball; btn('dance'); o.dance = z.danceT >= 0;
    for (let i = 0; i < 12; i++) btn('carrot'); o.cap = z.treats.length <= 4;
    const cx = z.cx; for (const [t, x] of [['pointerdown', 500], ['pointermove', 440], ['pointermove', 380], ['pointerup', 380]]) pad.dispatchEvent(new PointerEvent(t, { pointerId: 6, clientX: x, clientY: 330, bubbles: true })); o.drag = z.cx > cx + 1 || cx > z.lim(999) - 2; o.max = z.acts.length <= 10;
    // back: zoo, book, hub; leaving in the middle of a call is silent, and a second visit leaves no more than the first
    z.hello(z.acts.find(r => L.Sound.hasCall(r.id)) || z.acts[0]); await nap(300); document.getElementById('zoback').click(); o.book = L.S.mode; o.quiet = !V.busy && !L.Sound.calling; o.empty = !z.scene && !z.acts.length && !document.querySelector('.zoghost'); await nap(900); const m1 = [info.memory.geometries, info.memory.textures];
    for (let i = 0; i < 2; i++) { await visit(); await nap(300); L.onBack ? L.onBack() : document.getElementById('zoback').click(); await nap(900); } const m2 = [info.memory.geometries, info.memory.textures]; o.leak = m2[0] <= m1[0] && m2[1] <= m1[1] + 1; o.mem = [m1, m2].join(' > ');
    // a new player: one guest, and bushes that show the way
    const d0 = JSON.stringify([L.Store.data.letters, L.Store.data.words, L.Store.data.enLetters, L.Store.data.enWords]); for (const k of ['letters', 'words', 'enLetters', 'enWords']) L.Store.data[k].fill(0); document.getElementById('stkzoo').click(); await until(() => z.acts.length && z.acts[0].born > 0.2); o.guest = z.acts.length === 1; const bu = z.bushes.find(b => b.G.visible); if (bu) z.shakeBush(bu); await nap(500); o.road = !!bu && !document.getElementById('zoroad').classList.contains('hidden'); document.getElementById('zoroad').click(); o.map = L.S.mode; o.off = !z.on;
    const d = L.Store.data; [d.letters, d.words, d.enLetters, d.enWords] = JSON.parse(d0); V.say = say; clearInterval(watch); o.over = over; L.toHub(); o.hub = L.S.mode; return o; });
  check('zoo: opens from the book with the friends, eight places and seven things to do', zo.mode === 'zoo' && zo.shown >= 3 && zo.all && zo.nav === 8 && zo.tray === 7, JSON.stringify(zo));
  check('zoo: a tap gives the call, then the name and the letter medal', !!zo.first && zo.call && zo.name && zo.medal, JSON.stringify(zo));
  check('zoo: quick taps end with one name, calls and voice never together', zo.end && zo.over === 0, JSON.stringify(zo));
  check('zoo: treat is eaten, bubbles pop, ball, dance, never too many treats, drag looks along', zo.treat && zo.pop && zo.ball && zo.dance && zo.cap && zo.drag && zo.max, JSON.stringify(zo));
  check('zoo: back leads to the book, silent and empty, nothing stays in memory', zo.book === 'stickers' && zo.quiet && zo.empty && zo.leak, JSON.stringify(zo));
  check('zoo: a new player finds a guest, and a bush shows the road to the next level', zo.guest && zo.road && zo.map === 'map' && zo.off && zo.hub === 'hub', JSON.stringify(zo));
  // ---- worlds of the race: a fixed table, two in memory at most, nothing left behind ----
  const wt = await ev(() => { const f = window.__lk.worldTheme, row = (k, n, l) => Array.from({ length: n }, (_, i) => f(k, i, l)[1] === 'n' ? 'S' : f(k, i, l)[0] === 's' ? 'U' : 'm').join(''); return { letter: row('letter', 13), haraka: row('haraka', 13), number: row('number', 11), call: row('call', 6), word: row('word', 14), other: [f('add', 9), f('mailbox', 9), f('review', 4), f(undefined, 0), f('letter', -1)].join() }; });
  check('worlds: the first levels are the meadow, then snow, then sunset, fixed by level', wt.letter === 'mmmmSSSSUUUUm' && wt.haraka === wt.letter && wt.number === 'mmmSSSUUUmm' && wt.call === 'mmSSUU' && /^mmmSSSUU(U|m)/.test(wt.word) && wt.other === 'meadow,meadow,meadow,meadow,meadow', JSON.stringify(wt));
  const wm = await p.evaluate(async () => {
    const L = window.__lk, info = L.renderer.info.memory, seen = [], frames = n => new Promise(r => { const f = () => (n-- > 0 ? requestAnimationFrame(f) : r()); f(); }), slots = JSON.stringify(L.ZOO.slots);
    L.S.noAdapt = true; let kept = 0, same = true, sane = true;
    for (let k = 0; k < 12; k++) { L.startLevel('letter', k % 2 ? 8 : 4, 'ar'); await frames(3); seen.push([L.ZOO.world, info.geometries, info.textures, L.bubblesKept()]); kept = Math.max(kept, L.ZOO.kept.size); same = same && JSON.stringify(L.ZOO.slots) === slots; sane = sane && L.ZOO.trees.length > 100 && L.ZOO.decor.length > 10 && L.ZOO.decor.every(g => g.userData.at && g.visible) && L.ZOO.lines.length > 10; }
    const air = L.ZOO.air.mesh.geometry, all = air.instanceCount; document.body.classList.add('calm'); await frames(2); const calm = air.instanceCount, still = L.ZOO.air.still; document.body.classList.remove('calm');
    L.toTitle(); const title = L.ZOO.world; L.startLevel('letter', 4, 'ar'); L.toHub(); const hub = L.ZOO.world; L.startLevel('letter', 4, 'ar'); L.openGarage('title'); const garage = L.ZOO.world; L.closeGarage(); L.toTitle();
    return { seen, kept, same, sane, all, calm, still, home: [title, hub, garage].join() };
  });
  check('worlds: twelve changes leave no geometry or texture behind, two worlds in memory', wm.kept === 2 && wm.seen[4][0] === 'snow' && wm.seen[5][0] === 'sunset' && Math.abs(wm.seen[10][1] - wm.seen[4][1]) <= 4 && Math.abs(wm.seen[11][1] - wm.seen[5][1]) <= 4 && wm.seen[11][2] - wm.seen[5][2] <= 2 + wm.seen[11][3] - wm.seen[5][3], JSON.stringify(wm));
  check('worlds: same enclosure places, trees and decor in each', wm.same && wm.sane, JSON.stringify(wm));
  check('worlds: no flakes, petals or fireflies in calm mode', wm.all > wm.still && wm.calm === wm.still, JSON.stringify([wm.all, wm.calm, wm.still]));
  check('worlds: title, hub and garage are the meadow', wm.home === 'meadow,meadow,meadow', wm.home);

  // ---- the finger reaches every answer: nothing unseen lies over a house, a basket, a box or a number ----
  const cov = await p.evaluate(async () => {
    const L = window.__lk, bad = [], nap = ms => new Promise(r => setTimeout(r, ms)); let seen = 0;
    for (const [k, i, l] of [['houses', 0, 'en'], ['houses', 3, 'en'], ['swap', 0, 'en'], ['choir', 0, 'en'], ['madd', 0, 'ar'], ['train', 0, 'ar'], ['baskets', 0, 'ar'], ['baskets', 3, 'ar'], ['shapes', 0, 'ar'], ['mailbox', 1, 'ar'], ['add', 3, 'ar'], ['mul', 4, 'ar']]) {
      L.Store.data.seen.push('guide:' + k, 'intro:vowels-en', 'intro:vowels-ar', 'lesson:add-ar', 'lesson:mul-5'); L.startLevel(k, i, l); await nap(900);
      for (const e of document.querySelectorAll('#vgpick [data-k], #vgstage button[data-k], #mail .mbox, #adans button, #mgans button')) {
        const q = e.getBoundingClientRect(); if (!q.width || e.closest('.hidden') || getComputedStyle(e).display === 'none') continue; seen++;
        for (const [x, y] of [[0.5, 0.3], [0.5, 0.5], [0.5, 0.75], [0.3, 0.6], [0.7, 0.6]]) { const o = document.elementFromPoint(q.left + q.width * x, q.top + q.height * y); if (!o || !e.contains(o)) bad.push([k, i, e.dataset.k || e.textContent, x, y, o && (o.id || String(o.className))].join()); }
      }
      L.toHub(); await nap(60);
    }
    return { seen, bad };
  });
  check('every answer of the board games takes the finger', cov.seen > 30 && !cov.bad.length, JSON.stringify(cov));

// subtraction with the hands: whichever apples the child takes, exactly the right number stays, also after a wrong answer
  const took = await p.evaluate(async () => {
    const L = window.__lk, nap = ms => new Promise(r => setTimeout(r, ms)), until = async f => { for (let i = 0; i < 300 && !f(); i++) await nap(50); };
    L.Store.data.seen.push('guide:sub', 'lesson:sub-ar'); L.startLevel('sub', 1, 'ar'); await until(() => L.S.mode === 'add' && L.add.op === 'sub' && !L.add.busy && !L.add.hands);
    const P = L.add.list[L.add.round], left = () => document.querySelectorAll('#adA span[data-i]:not(.out)').length, before = left();
    document.querySelector(`#adans [data-n="${P.choices.find(n => n !== P.ans)}"]`).click(); await until(() => !L.add.busy); return { ans: P.ans, before, after: left() };
  });
  check('subtraction: the apples left on the tray are the answer, before and after a mistake', took.ans === took.before && took.ans === took.after, JSON.stringify(took));
    const mute = await p.evaluate(() => window.__lk.SYLLABLES.flat().map(x => x.tts).filter(t => !window.__lk.Voice.hasClip(t)));
  check('every short sound (84) has its recording', !mute.length, mute.join(' '));
  // the letters world: every level circle shows letters, never its number
  const signs = await p.evaluate(async () => {
    const L = window.__lk, out = []; L.Store.data.unlockAll = true;
    for (const t of ['letter', 'haraka', 'mailbox', 'call', 'shapes', 'madd', 'train', 'baskets', 'enletter', 'enmailbox', 'encall', 'enhouses', 'enswap', 'enchoir']) {
      L.toMap(t); await new Promise(r => setTimeout(r, 120)); const g = [...document.querySelectorAll('#world .node:not(.review)')].map(n => (n.querySelector('.glyph,.badge') || n).textContent.trim());
      if (!g.length || g.some(x => /[0-9٠-٩]/.test(x))) out.push(t + ':' + g.join(','));
    }
    return out;
  });
  check('the letters world shows letters on its levels, no numbers', !signs.length, signs.join(' | '));
  check('no page errors', errs.length === 0, errs.join(' | '));
  await b.close();
  if (failed) { console.error(`${failed} check(s) FAILED`); process.exit(1); }
  console.log('all quick checks passed');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
