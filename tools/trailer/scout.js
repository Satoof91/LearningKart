// Stills of every candidate scene, to choose the trailer's shots:  node tools/trailer/scout.js <outdir> [en|ar]
const path = require('path'), fs = require('fs');
const { open } = require('./rec');
(async () => {
  const out = path.join(process.argv[2], 'scout'), lang = process.argv[3] || 'en';
  fs.mkdirSync(out, { recursive: true });
  const r = await open({ lang }), p = r.p;
  let n = 0;
  const snap = async name => { await p.screenshot({ path: path.join(out, `${lang}-${String(++n).padStart(2, '0')}-${name}.jpg`), type: 'jpeg', quality: 85 }); console.log(' ', name); };
  const ev = (f, a) => p.evaluate(f, a);
  const seen = () => ev(() => { const d = window.__lk.Store.data; for (const k of ['guide:mailbox', 'guide:add', 'guide:sub', 'lesson:add-ar', 'lesson:sub-ar', 'lesson:add-en', 'lesson:sub-en', 'guide:houses', 'guide:swap', 'guide:choir', 'guide:madd', 'guide:train', 'guide:baskets', 'guide:shapes', 'intro:vowels-en', 'intro:vowels-ar', 'guide:mul-baskets', 'guide:mul-jumps', 'guide:mul-garden', 'guide:mul-table']) if (!d.seen.includes(k)) d.seen.push(k); });
  const tryIt = async (name, f) => { try { await f(); } catch (e) { console.log('  !!', name, e.message.split('\n')[0]); } };
  await r.until(() => window.__lk.S.mode === 'title', 20); await r.run(2, false); await snap('title');
  await ev(() => window.__lk.toHub()); await r.run(2, false); await snap('hub');
  await tryIt('letter', async () => {
    await ev(l => { const L = window.__lk; L.startLevel('letter', 2, l); L.S.timeScale = 2; }, lang);
    await r.until(() => window.__lk.S.mode === 'drive', 30); await snap('letter-intro-end'); await r.autopilot(true);
    await r.until(() => window.__lk.S.collected >= 2, 60); await snap('letter-drive');
    await ev(() => { window.__lk.S.timeScale = 2.5; });
    await r.until(() => window.__lk.S.mode === 'celebrate', 90); await ev(() => { window.__lk.S.timeScale = 1; });
    for (const t of [0.6, 1.2, 1.5, 2]) { await r.run(t, false); await snap('letter-celebrate'); }
  });
  await tryIt('word', async () => {
    await ev(l => { const L = window.__lk; L.startLevel('word', l === 'en' ? 4 : 1, l); L.S.timeScale = 2; }, lang);
    await r.run(1, false); await snap('word-intro');
    await r.until(() => window.__lk.S.mode === 'drive' && window.__lk.S.collected >= 2, 90); await r.run(1, false); await snap('word-drive');
    await r.until(() => window.__lk.S.mode === 'celebrate', 90); await ev(() => { window.__lk.S.timeScale = 1; }); await r.run(3, false); await snap('word-celebrate');
  });
  await tryIt('number', async () => {
    await ev(l => { const L = window.__lk; L.startLevel('number', 5, l); L.S.timeScale = 2; }, lang);
    await r.until(() => window.__lk.S.mode === 'drive', 30); await r.run(4, false); await snap('number-drive');
    await r.until(() => window.__lk.S.mode === 'celebrate', 90); await ev(() => { window.__lk.S.timeScale = 1; });
    for (const t of [1.5, 2, 2]) { await r.run(t, false); await snap('number-celebrate'); }
  });
  await r.autopilot(false); await seen();
  await tryIt('mailbox', async () => {
    await ev(l => window.__lk.startLevel('mailbox', 1, l), lang); await r.run(1.5, false); await snap('mailbox');
    await ev(() => { const M = window.__lk.mail; window.__lk.mailTap(M.parcels[M.round].box); }); await r.run(0.8, false); await snap('mailbox-right');
  });
  for (const op of ['add', 'sub']) await tryIt(op, async () => {
    await ev(([op, l]) => window.__lk.startLevel(op, 2, l), [op, lang]); await r.until(() => !window.__lk.add.busy, 40); await snap(op);
    await ev(() => { const A = window.__lk.add, P = A.list[A.round]; window.__lk.addTap(P.sum !== undefined ? P.sum : P.ans); }); await r.run(1.5, false); await snap(op + '-right');
  });
  // the spoken lesson of what + means
  await tryIt('add-lesson', async () => {
    await ev(l => { const L = window.__lk; L.Store.data.seen = L.Store.data.seen.filter(k => !k.startsWith('lesson:add')); L.startLevel('add', 0, l); }, lang);
    for (const t of [1.5, 2, 2, 2]) { await r.run(t, false); await snap('add-lesson'); }
  });
  await seen();
  for (const i of [2, 9, 16, 19]) await tryIt('mul' + i, async () => {
    await ev(([i, l]) => window.__lk.startLevel('mul', i, l), [i, lang]); await r.until(() => window.__lk.mg && !window.__lk.mg.busy, 60); await snap('mul-' + i);
    await ev(() => window.__lk.mulAnswer().click()); await r.run(1.5, false); await snap('mul-' + i + '-right');
  });
  for (const kind of lang === 'en' ? ['houses', 'swap', 'choir'] : ['madd', 'train', 'baskets', 'shapes']) await tryIt(kind, async () => {
    await ev(([k, l]) => window.__lk.startLevel(k, 1, l), [kind, lang]); await r.until(() => window.__lk.vg && !window.__lk.vg.busy, 40); await snap(kind);
    await ev(() => window.__lk.vowelAnswer().click()); await r.run(1, false); await snap(kind + '-right');
  });
  await tryIt('map', async () => { await ev(l => window.__lk.toMap(l === 'en' ? 'enword' : 'word'), lang); await r.run(2, false); await snap('map-words'); await ev(l => window.__lk.toMap(l === 'en' ? 'enletter' : 'letter'), lang); await r.run(2, false); await snap('map-letters'); });
  await tryIt('stickers', async () => { await ev(() => window.__lk.openStickers()); await r.run(2, false); await snap('stickers'); await ev(() => window.__lk.onBack()); });
  await tryIt('garage', async () => {
    await ev(() => { window.__lk.toMap(); window.__lk.openGarage('map'); }); await r.run(3, false); await snap('garage');
    for (const t of [2, 3, 4]) { await p.click(`.gtab:nth-child(${t})`, { force: true }); await r.run(2, false); await snap('garage-tab' + t); }
  });
  await r.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
