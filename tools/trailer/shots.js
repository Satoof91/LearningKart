// Films the trailer's shots from the real game:  node tools/trailer/shots.js <outdir> <en|ar> [shot names...]
// Each shot becomes <outdir>/<lang>/<shot>/00000.jpg ... + events.json (its voice lines and sound effects).
const path = require('path');
const { open } = require('./rec');
(async () => {
  const lang = process.argv[3] || 'en', other = lang === 'en' ? 'ar' : 'en', only = process.argv.slice(4);
  const out = path.join(process.argv[2], lang);
  const r = await open({ lang }), p = r.p, ev = (f, a) => p.evaluate(f, a);
  const reset = async () => { await r.autopilot(false); await ev(() => { window.__cam = null; window.__lk.S.timeScale = 1; document.body.classList.remove('cine'); }); };
  const near = (lo, hi) => r.until(([lo, hi]) => { const L = window.__lk, S = L.S; return S.mode === 'drive' && S.pickups.some(q => q.alive && (q.kind === 'target' || q.kind === 'apple') && L.T.delta(S.u, q.u) > lo && L.T.delta(S.u, q.u) < hi); }, 90, false, [lo, hi]);
  const SHOTS = {
    // the race start seen from behind the kart, for the countdown (the intro card is hidden)
    async start() {
      await ev(l => {
        const L = window.__lk; L.startLevel('letter', 1, l); document.body.classList.add('cine');
        if (!document.getElementById('cinecss')) { const st = document.createElement('style'); st.id = 'cinecss'; st.textContent = 'body.cine #intro, body.cine #praise { display: none !important; }'; document.head.appendChild(st); }
        window.__cam = c => { const S = L.S, e = L.T.pos(S.u - 8.5, S.d + 2.7), t = L.T.pos(S.u + 14, S.d - 0.6); c.position.set(e.x, e.y + 2.4, e.z); c.lookAt(t.x, t.y + 1.6, t.z); };
      }, lang);
      await r.start(path.join(out, 'start'));
      await r.until(() => window.__lk.S.mode === 'drive', 20, true); console.log('  drive starts at', (r.n / 30).toFixed(2));
      await r.run(4); await r.stop();
    },
    // cold open: the camera swings around the kart while it catches a letter in slow motion
    async hero() {
      await ev(l => { const L = window.__lk; L.startLevel('letter', 1, l); L.S.timeScale = 2; }, lang);
      await r.until(() => window.__lk.S.mode === 'drive', 40); await r.autopilot(true);
      await r.until(() => window.__lk.S.collected >= 1, 60); await ev(() => { window.__lk.S.timeScale = 1; });
      await near(34, 38);
      await ev(() => {
        const L = window.__lk; document.body.classList.add('cine'); window.__ct = 0;
        const mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
        const bez = (a, b, c, k) => (1 - k) * (1 - k) * a + 2 * (1 - k) * k * b + k * k * c;
        window.__cam = c => {
          const S = L.S, k = ease(Math.min(1, window.__ct / 3.8));
          const e = L.T.pos(S.u + bez(10.5, 3, -6.5, k), S.d + bez(5.6, 13, 3.8, k)), t = L.T.pos(S.u + mix(1.2, 6, k * k * k), S.d + mix(0.6, 0, k));
          c.position.set(e.x, e.y + bez(1.7, 1.5, 2.7, k), e.z); c.lookAt(t.x, t.y + 1.15, t.z);
        };
      });
      await r.start(path.join(out, 'hero'));
      const c0 = await ev(() => window.__lk.S.collected);
      let slow = 0;
      for (let i = 0; i < 30 * 4.6; i++) {
        const s = await ev(() => { const L = window.__lk, S = L.S; window.__ct += 1 / 30; let m = 99; for (const q of S.pickups) if (q.alive && q.kind === 'target') { const du = L.T.delta(S.u, q.u); if (du > -1 && du < m) m = du; } return { m, c: S.collected }; });
        if (!slow && s.m < 5) { slow = 1; await ev(() => { window.__lk.S.timeScale = 0.3; }); }
        if (slow === 1 && s.c > c0) slow = 2 + i;
        if (slow > 1 && i - (slow - 2) > 16) { slow = -1; await ev(() => { window.__lk.S.timeScale = 1; }); }
        await r.step();
      }
      await r.stop();
    },
    // a letter race to the finish and the animal that comes with the letter
    async race() { await letter('race', lang, 2, 3); },
    async race2() { await letter('race2', other, other === 'ar' ? 2 : 3, 4); },
    async word() {
      await ev(l => { const L = window.__lk; L.startLevel('word', l === 'en' ? 4 : 1, l); L.S.timeScale = 2; }, lang);
      await r.until(() => window.__lk.S.mode === 'drive', 40); await r.autopilot(true);
      await r.until(() => window.__lk.S.collected >= 1, 60); await ev(() => { window.__lk.S.timeScale = 1; });
      await near(30, 36); await r.start(path.join(out, 'word'));
      await r.until(() => window.__lk.S.mode === 'celebrate', 40, true); await r.run(6); await r.stop();
    },
    async count() {
      await ev(l => { const L = window.__lk; L.startLevel('number', 5, l); L.S.timeScale = 2; }, lang);
      await r.until(() => window.__lk.S.mode === 'drive', 40); await r.autopilot(true);
      await r.until(() => window.__lk.S.collected >= 3, 90); await ev(() => { window.__lk.S.timeScale = 1; });
      await near(26, 32); await r.start(path.join(out, 'count'));
      await r.until(() => window.__lk.S.mode === 'celebrate', 40, true); await r.run(9); await r.stop();
    },
    async add() { await board('add', 'add', 2, () => !window.__lk.add.busy, () => { const A = window.__lk.add, P = A.list[A.round]; window.__lk.addTap(P.sum !== undefined ? P.sum : P.ans); }, 3.5); },
    async sub() { await board('sub', 'sub', 2, () => !window.__lk.add.busy, () => { const A = window.__lk.add, P = A.list[A.round]; window.__lk.addTap(P.sum !== undefined ? P.sum : P.ans); }, 3.5); },
    async mul() { await board('mul', 'mul', 16, () => window.__lk.mg && !window.__lk.mg.busy, () => window.__lk.mulAnswer().click(), 4.5); },
    async mail() { await board('mail', 'mailbox', 1, () => !window.__lk.mail.busy, () => { const M = window.__lk.mail; window.__lk.mailTap(M.parcels[M.round].box); }, 3, 2); },
    async sound1() { await board('sound1', lang === 'en' ? 'houses' : 'madd', 1, () => window.__lk.vg && !window.__lk.vg.busy, () => window.__lk.vowelAnswer().click(), 3, 2); },
    async sound2() { await board('sound2', lang === 'en' ? 'choir' : 'train', 1, () => window.__lk.vg && !window.__lk.vg.busy, () => window.__lk.vowelAnswer().click(), 2.2, 3); },
    async stickers() { await ev(() => window.__lk.toHub()); await r.run(0.5, false); await ev(() => window.__lk.openStickers()); await r.start(path.join(out, 'stickers')); await r.run(4); await r.stop(); await ev(() => window.__lk.onBack()); },
    async garage() {
      await ev(() => { window.__lk.toMap(); window.__lk.openGarage('map'); }); await r.run(2.5, false);
      await r.start(path.join(out, 'garage')); await r.run(0.8);
      const tap = async (sel, t = 0.55) => { await ev(sel => { const e = document.querySelector(sel); if (e && !e.classList.contains('locked')) e.click(); }, sel); await r.run(t); };
      await tap('#gtabs .gtab:nth-child(2)', 0.4);
      for (const i of [1, 3, 4, 7, 5]) await tap(`#gitems .gitem:nth-child(${i})`);
      await tap('#gtabs .gtab:nth-child(1)', 0.4); await tap('#gitems .gitem:nth-child(3)', 0.7); await tap('#gitems .gitem:nth-child(1)', 0.7);
      await tap('#gtabs .gtab:nth-child(3)', 0.4); for (const i of [1, 3, 4]) await tap(`#gitems .gitem:nth-child(${i})`, 0.6);
      await tap('#gtabs .gtab:nth-child(6)', 0.4); for (const i of [2, 3, 4]) await tap(`#gitems .gitem:nth-child(${i})`, 0.6);
      await r.run(1); await r.stop(); await ev(() => window.__lk.closeGarage());
    },
    async hub() { await ev(() => window.__lk.toHub()); await r.run(1.5, false); await r.start(path.join(out, 'hub')); await r.run(5); await r.stop(); },
    async title() { await ev(() => { window.__lk.toTitle(); document.getElementById('title').style.display = 'none'; }); await r.run(1.5, false); await r.start(path.join(out, 'title')); await r.run(9); await r.stop(); await ev(() => { document.getElementById('title').style.display = ''; }); }
  };
  async function letter(name, l, index, from) {
    await ev(([l, i]) => { const L = window.__lk; L.startLevel('letter', i, l); L.S.timeScale = 2; }, [l, index]);
    await r.until(() => window.__lk.S.mode === 'drive', 40); await r.autopilot(true);
    await r.until(n => window.__lk.S.collected >= n, 120, false, from); await ev(() => { window.__lk.S.timeScale = 1; });
    await near(30, 36); await r.start(path.join(out, name));
    await r.until(() => window.__lk.S.mode === 'celebrate', 40, true); await r.run(6.5); await r.stop();
  }
  // a board game: film from the start, answer `rounds` questions right, keep filming `tail` seconds
  async function board(name, kind, index, ready, answer, tail, rounds = 1) {
    await ev(([k, i, l]) => window.__lk.startLevel(k, i, l), [kind, index, lang]);
    await r.start(path.join(out, name)); await r.run(0.4);
    for (let i = 0; i < rounds; i++) { await r.until(ready, 40, true); await r.run(0.5); await ev(answer); await r.run(i === rounds - 1 ? tail : 0.8); }
    await r.stop();
  }
  await r.until(() => window.__lk.S.mode === 'title', 20); await r.run(1, false);
  for (const name of Object.keys(SHOTS)) {
    if (only.length && !only.includes(name)) continue;
    const t = Date.now();
    try { await reset(); await SHOTS[name](); } catch (e) { console.log('  !!', name, e.message.split('\n')[0]); if (r.dir) await r.stop(); }
    console.log(name, ((Date.now() - t) / 1000).toFixed(0) + 's');
  }
  await r.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
