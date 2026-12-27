// Headless playtest: title -> map -> letter level (autopilot) -> celebration -> number levels -> settings
const { chromium } = require('playwright');
const path = require('path');
const OUT = path.join(__dirname, 'shots'); require('fs').mkdirSync(OUT, { recursive: true });
const wait = ms => new Promise(r => setTimeout(r, ms));
// every check prints OK or "... WRONG": the wrong ones are counted and the run fails at the end
const wrong = [], log0 = console.log;
console.log = (...a) => { if (a.some(x => typeof x === 'string' && /WRONG$/.test(x))) wrong.push(a.map(String).join(' ').slice(0, 200)); log0(...a); };
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, deviceScaleFactor: 1, hasTouch: true, isMobile: false, locale: 'ar-SA' });
  const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errs.push('console: ' + m.text()); });
  await p.goto('file://' + path.resolve(__dirname, '../www/index.html'));
  await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 60000 });
  // levels that start with the hands: the test taps the apples, the baskets or the friends until the numbers appear
  await p.evaluate(() => setInterval(() => { const L = window.__lk, A = L.add, G = L.mg, q = s => document.querySelector(s); if (L.S.mode === 'add' && A && A.hands) (q('#adA span:not(.cnt):not(.out)') || q('#adB')).click(); if (L.S.mode === 'mg' && G && G.handsOn) (q('#mgstage .mbk:not(.on)') || q('#mgstage .mbag.next') || q('#mgstage .mgp')).click(); }, 160));
  await wait(1500); await p.screenshot({ path: OUT + '/1-title.png' });
  // Play opens the home (hub) with the worlds as cards; the letters card opens the letters road
  // first run: Play goes straight into the first letter; the home (hub) comes after
  await p.click('#play', { force: true }); await wait(1200);
  const first = await p.evaluate(() => ({ mode: window.__lk.S.mode, kind: window.__lk.S.kind, index: window.__lk.S.index }));
  console.log('first run play', JSON.stringify(first), ['intro', 'drive'].includes(first.mode) && first.kind === 'letter' && first.index === 0 ? 'OK' : 'FIRST RUN WRONG');
  await p.evaluate(() => window.__lk.toHub()); await wait(1200); await p.screenshot({ path: OUT + '/2-hub.png' });
  const hub = await p.evaluate(() => ({ mode: window.__lk.S.mode, cards: [...document.querySelectorAll('.wcard')].map(c => c.dataset.world).join(',') }));
  console.log('hub', JSON.stringify(hub), hub.mode === 'hub' && hub.cards === 'letter,word,number,stickers,garage' ? 'OK' : 'HUB WRONG');
  await p.click('.wcard[data-world=letter]', { force: true }); await wait(800); await p.screenshot({ path: OUT + '/2-map.png' });
  await p.click('.node.current', { force: true }); await wait(1200); await p.screenshot({ path: OUT + '/3-intro.png' });
  // the kart must not start while the intro line is still being spoken (real time: the time scale is set below)
  await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 60000 });
  const intro = await p.evaluate(() => ({ done: window.__lk.S.introDone, busy: window.__lk.Voice.busy, t: Math.round(window.__lk.S.t * 10) / 10 }));
  console.log('intro waited for voice', JSON.stringify(intro), intro.done && !intro.busy ? 'OK' : 'KART STARTED EARLY');
  // autopilot: steer toward the nearest target bubble ahead
  const auto = () => p.evaluate(() => {
    const L = window.__lk; L.S.timeScale = 2.5; L.S.noAdapt = true;
    clearInterval(window.__ap);
    window.__ap = setInterval(() => {
      const S = L.S; let best = null, bd = 1e9;
      for (const q of S.pickups) { if (!q.alive || !(['target', 'apple'].includes(q.kind) || (q.kind === 'digit' && q.right))) continue; const du = L.T.delta(S.u, q.u); if (du > -1 && du < bd) { bd = du; best = q; } }
      const want = best ? best.d : 0;
      L.keys.arrowleft = S.d < want - 0.8; L.keys.arrowright = S.d > want + 0.8;
    }, 30);
  });
  await auto();
  await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 1', null, { timeout: 600000 });
  await wait(1500); await p.screenshot({ path: OUT + '/4-drive.png' });
  // also hit one wrong letter on purpose to see the feedback
  await p.evaluate(() => { const L = window.__lk; const w = L.S.pickups.find(q => q.kind === 'wrong' && q.alive); if (w) L.hitPickup(w); });
  // the ✕ must actually appear (its class stays on after the 1 s animation, so watch the opacity; headless WebGL frames can lag)
  const xSeen = await p.waitForFunction(() => parseFloat(getComputedStyle(document.getElementById('xmark')).opacity) > 0.5, null, { timeout: 3000, polling: 50 }).then(() => true, () => false);
  console.log('wrong pick shows ✕', xSeen ? 'OK' : 'NO X MARK');
  await p.screenshot({ path: OUT + '/5-wrong.png' });
  await p.waitForFunction('window.__lk.S.arch', null, { timeout: 600000 });
  await wait(1200); await p.screenshot({ path: OUT + '/6-gate.png' });
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(2500); await p.screenshot({ path: OUT + '/7-celebrate.png' });
  const prog = await p.evaluate(() => ({ letters: window.__lk.Store.data.letters.slice(0, 3), stars: window.__lk.Store.data.totalStars, wrong: window.__lk.S.wrong }));
  console.log('progress', JSON.stringify(prog));
  // next level button -> letter 2 intro
  await p.click('#cnext', { force: true }); await wait(1500); await p.screenshot({ path: OUT + '/8-next-intro.png' });
  // map with a finished node
  await p.evaluate(() => window.__lk.toMap()); await wait(1500); await p.screenshot({ path: OUT + '/9-map-progress.png' });
  // number level 3
  await p.evaluate(() => { window.__lk.Store.data.unlockAll = true; window.__lk.startLevel('number', 3); });
  await auto();
  await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 2', null, { timeout: 600000 });
  await wait(600); await p.screenshot({ path: OUT + '/10-number-drive.png' });
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(3500); await p.screenshot({ path: OUT + '/11-number-celebrate.png' });
  // number 0
  await p.evaluate(() => window.__lk.startLevel('number', 0)); await auto();
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(1500); await p.screenshot({ path: OUT + '/12-zero.png' });
  // pause + settings
  await p.evaluate(() => window.__lk.startLevel('letter', 9)); await auto();
  await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 60000 });
  await wait(2500); await p.screenshot({ path: OUT + '/13-letter10-drive.png' });
  await p.click('#pausebtn', { force: true }); await wait(300); const paused = await p.evaluate(() => window.__lk.S.paused); await p.screenshot({ path: OUT + '/14-pause.png' });
  await p.evaluate(() => { window.__lk.toMap(); window.__lk.openSettings(); }); await wait(500); await p.screenshot({ path: OUT + '/15-settings.png' });
  await p.evaluate(() => { document.getElementById('settings').classList.add('hidden'); window.__lk.openGate(); }); await wait(400); await p.screenshot({ path: OUT + '/16-parent-gate.png' });
  await p.evaluate(() => document.getElementById('pgate').classList.add('hidden'));
  // a child who never steers must not get 3 stars
  await p.evaluate(() => { clearInterval(window.__ap); const L = window.__lk; for (const k in L.keys) L.keys[k] = false; L.startLevel('letter', 4, 'ar'); L.S.timeScale = 4; L.S.noAdapt = true; });
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  const passive = await p.evaluate(() => ({ stars: window.__lk.Store.data.letters[4], misses: window.__lk.S.misses, assisted: window.__lk.S.assisted }));
  console.log('passive child', JSON.stringify(passive), passive.stars <= 1 ? 'OK' : 'TOO MANY STARS');
  // English track: letter A, number 3, and the ABC map with every animal (shows all new animals)
  await p.evaluate(() => { window.__lk.startLevel('letter', 0, 'en'); }); await auto();
  await wait(1200); await p.screenshot({ path: OUT + '/17-en-intro.png' });
  await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 1', null, { timeout: 600000 });
  await wait(800); await p.screenshot({ path: OUT + '/18-en-drive.png' });
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(2500); await p.screenshot({ path: OUT + '/19-en-celebrate.png' });
  const enProg = await p.evaluate(() => window.__lk.Store.prog('letter', 'en').slice(0, 2));
  console.log('english progress', JSON.stringify(enProg));
  await p.evaluate(() => window.__lk.startLevel('number', 3, 'en')); await auto();
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(4500); await p.screenshot({ path: OUT + '/20-en-number.png' });
  await p.evaluate(() => { clearInterval(window.__ap); const L = window.__lk; L.Store.prog('letter', 'en').fill(3); L.toMap('enletter'); });
  for (const [i, x] of [[0, 0], [1, 0.5], [2, 1]]) {
    await p.evaluate(x => { const el = document.getElementById('path'); el.scrollLeft = (el.scrollWidth - el.clientWidth) * x; }, x);
    await wait(2500); await p.screenshot({ path: OUT + `/21-en-map-${i}.png` });
  }
  // word mode: build «دب» (Arabic) and "HEN" (English) with the autopilot
  for (const [lang, tag] of [['ar', 'ar'], ['en', 'en']]) {
    await p.evaluate(lang => { window.__lk.Store.data.unlockAll = true; window.__lk.startLevel('word', 0, lang); }, lang); await auto();
    await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 1', null, { timeout: 600000 });
    await wait(900); await p.screenshot({ path: OUT + `/28-word-${tag}-drive.png` });
    await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
    await wait(2500); await p.screenshot({ path: OUT + `/29-word-${tag}-card.png` });
    console.log('word', tag, 'stars', await p.evaluate(lang => window.__lk.Store.prog('word', lang)[0], lang));
  }
  // harakat mode: read أ with fatha / kasra / damma (6 syllables), stars go to the harakat array only
  if (await p.evaluate(() => window.__lk.HARAKA_ENABLED)) {
    const before = await p.evaluate(() => JSON.stringify(window.__lk.Store.data.numbers));
    await p.evaluate(() => { const L = window.__lk; L.Store.data.letters[0] = Math.max(1, L.Store.data.letters[0]); L.startLevel('haraka', 0, 'ar'); }); await auto();
    await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 1', null, { timeout: 600000 });
    await wait(900); await p.screenshot({ path: OUT + '/34-haraka-drive.png' });
    await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
    await wait(2500); await p.screenshot({ path: OUT + '/35-haraka-card.png' });
    const h = await p.evaluate(() => { const L = window.__lk, d = L.Store.data; return { star: d.harakat[0], need: L.S.need, numbers: JSON.stringify(d.numbers) }; });
    console.log('haraka stars', h.star, h.need === 6 ? 'OK' : 'need=' + h.need, h.numbers === before ? 'numbers untouched' : 'NUMBERS CHANGED');
    // first 5 harakat letters are free, the 6th needs the full game
    console.log('haraka free', await p.evaluate(() => { const P = window.__lk.Purchase; return [P.isFree('haraka', 4), P.isFree('haraka', 5)].join(','); }));
  }
  // garage: a level that crosses a star threshold announces the gift; then customise and drive with a co-pilot
  await p.evaluate(() => { const L = window.__lk, d = L.Store.data; for (const k of ['letters', 'numbers', 'enLetters', 'enNumbers', 'words', 'enWords', 'harakat']) d[k].fill(0); d.letters[0] = 1; d.letters[1] = 1; L.startLevel('letter', 2, 'ar'); }); await auto();
  await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 600000 });
  await wait(1500);
  console.log('gift text', await p.evaluate(() => document.getElementById('friend').textContent));
  // the garage spends the road stars: 100 in the wallet, then racer 6 + bunny hat 20 + colour 4 = 30 spent
  await p.evaluate(() => { clearInterval(window.__ap); const d = window.__lk.Store.data; d.letters.fill(1, 0, 12); d.enLetters.fill(1, 0, 6); d.letters.fill(3, 0, 28); d.owned = { body: [], color: [], hat: [], trail: [] }; window.__lk.toTitle(); });
  // the map header shows the same wallet the garage spends
  const titleStars = await p.evaluate(() => { const L = window.__lk; L.toMap(); const t = document.getElementById('totstars').textContent; L.toTitle(); return t; });
  await wait(800); await p.click('#garagebtn', { force: true }); await wait(1500);
  const pickItem = async (tab, n) => { await p.click(`.gtab:nth-child(${tab})`, { force: true }); await wait(200); await p.click(`.gitem:nth-child(${n})`, { force: true }); await wait(250); };
  await pickItem(1, 2); await pickItem(3, 4); await pickItem(2, 6); await pickItem(6, 2);
  await wait(1500); await p.screenshot({ path: OUT + '/30-garage.png' });
  await p.click('.gtab:nth-child(3)', { force: true }); await wait(1500); await p.screenshot({ path: OUT + '/31-garage-hats.png' });
  const look = await p.evaluate(() => ({ look: window.__lk.Store.data.look, color: window.__lk.Store.data.kart, wallet: window.__lk.Store.data.totalStars, shown: document.getElementById('gstars').textContent }));
  console.log('garage look', JSON.stringify(look), 'map showed', titleStars, look.shown === titleStars && look.look.body === 'racer' && look.look.hat === 'bunny' && look.color === 5 ? 'OK garage opens by learning stars' : 'WRONG GARAGE');
  await p.click('#gclose', { force: true }); await wait(500);
  await p.evaluate(() => window.__lk.startLevel('letter', 3, 'ar')); await auto();
  await p.waitForFunction('window.__lk.S.mode === "drive" && window.__lk.S.collected >= 1', null, { timeout: 600000 });
  await wait(500); await p.screenshot({ path: OUT + '/32-drive-copilot.png' });
  await p.evaluate(() => clearInterval(window.__ap));
  // back button chain: road -> hub -> title
  const chain = await p.evaluate(() => { const L = window.__lk, m = []; L.toMap('letter'); L.onBack(); m.push(L.S.mode); L.onBack(); m.push(L.S.mode); return m.join('>'); });
  console.log('back chain', chain, chain === 'hub>title' ? 'OK' : 'BACK WRONG');
  // English interface: switch on the title; the learning track follows, and the hub switch can pick the other track
  await p.evaluate(() => { const L = window.__lk; L.Store.prog('letter', 'en').fill(0); L.toTitle(); });
  await wait(800); await p.click('#tlang', { force: true }); await wait(300); await p.click('#play', { force: true }); await wait(1200);
  await p.screenshot({ path: OUT + '/22-ui-en-hub.png' });
  await p.click('.wcard[data-world=letter]', { force: true }); await wait(800);
  await p.screenshot({ path: OUT + '/22-ui-en-map.png' });
  const ui = await p.evaluate(() => ({ lang: document.documentElement.lang, dir: document.documentElement.dir, chip: document.querySelector('#chips .chip.on .cl').textContent, saved: window.__lk.Store.data.settings.uiLang, track: window.__lk.Store.data.settings.track }));
  console.log('english ui', JSON.stringify(ui), ui.dir === 'ltr' && ui.track === 'en' && ui.chip === 'Letter race' ? 'OK' : 'EN UI WRONG');
  // the hub's أ ب ت switch changes everything back to Arabic: menus (rtl) and the letters taught
  await p.click('#mhome', { force: true }); await wait(600); await p.click('#trackpill [data-track=ar]', { force: true }); await wait(300);
  await p.click('.wcard[data-world=letter]', { force: true }); await wait(800);
  const back = await p.evaluate(() => ({ dir: document.documentElement.dir, ui: window.__lk.Store.data.settings.uiLang, chip: document.querySelector('#chips .chip.on .cl').textContent, glyph: document.querySelector('#world .node .glyph, #world .node .badge').textContent }));
  console.log('hub switch -> ar', JSON.stringify(back), back.dir === 'rtl' && back.ui === 'ar' && back.chip === 'سباق الحروف' && /[؀-ۿ]/.test(back.glyph) ? 'OK' : 'LANG SWITCH WRONG');
  await p.evaluate(() => window.__lk.startLevel('letter', 1, 'ar')); await wait(1500); await p.screenshot({ path: OUT + '/23-ui-en-intro.png' });
  await p.click('#pausebtn', { force: true }); await wait(400); await p.screenshot({ path: OUT + '/24-ui-en-pause.png' });
  await p.evaluate(() => { window.__lk.toMap(); window.__lk.openGate(); }); await wait(400); await p.screenshot({ path: OUT + '/25-ui-en-gate.png' });
  await p.evaluate(() => { document.getElementById('pgate').classList.add('hidden'); window.__lk.openSettings(); }); await wait(500); await p.screenshot({ path: OUT + '/26-ui-en-settings.png' });
  await p.evaluate(() => { document.getElementById('settings').classList.add('hidden'); window.__lk.toTitle(); }); await wait(1500); await p.screenshot({ path: OUT + '/27-ui-en-title.png' });
  await p.click('#tlang', { force: true }); await wait(300);
  console.log('back to arabic', await p.evaluate(() => document.documentElement.dir));
  // mailbox («أول حرف»): one wrong pick, then the right boxes; every line it speaks must be a recorded clip
  await p.evaluate(() => { const L = window.__lk, said = []; const o = L.Voice.say.bind(L.Voice); L.Voice.say = (t, x) => { said.push(...[t].flat(2)); return o(t, x); }; window.__said = said; L.Store.data.seen.push('guide:mailbox', 'guide:add', 'guide:sub', 'lesson:add-ar', 'lesson:sub-ar', 'lesson:add-en', 'lesson:sub-en'); /* the lessons have their own check in quick.js */ /* normal play; the guides have their own check */ L.Store.data.mailbox.fill(0); L.startLevel('mailbox', 1, 'ar'); });
  await wait(1200); await p.screenshot({ path: OUT + '/40-mailbox.png' });
  await p.evaluate(() => { const M = window.__lk.mail; window.__lk.mailTap([0, 1, 2].find(k => k !== M.parcels[0].box)); });
  for (let i = 0; i < 6; i++) {
    await wait(700);
    const k = await p.evaluate(() => { const M = window.__lk.mail; return M.done ? -1 : M.parcels[M.round].box; });
    if (k < 0) break;
    await p.evaluate(k => window.__lk.mailTap(k), k);
    await p.waitForFunction(() => { const M = window.__lk.mail; return M.done || !M.busy; }, null, { timeout: 30000 });
  }
  await wait(1500); await p.screenshot({ path: OUT + '/41-mailbox-end.png' });
  const mail = await p.evaluate(() => { const L = window.__lk; return { stars: L.Store.data.mailbox[1], errs: L.mail.errs, unrecorded: window.__said.filter(t => !L.Voice.hasClip(t)) }; });
  console.log('mailbox', JSON.stringify(mail), mail.stars === 2 && mail.errs === 1 && !mail.unrecorded.length ? 'OK' : 'MAILBOX WRONG');
  await p.evaluate(() => window.__lk.onBack()); await wait(500);
  console.log('mailbox back ->', await p.evaluate(() => window.__lk.S.mode + ' / ' + document.querySelector('#chips .chip.on .cl').textContent));
  // addition («الجمع»): one wrong answer, then the sums; the voice counts the apples with recorded number clips
  await p.evaluate(() => { const L = window.__lk; window.__said.length = 0; L.Store.data.add.fill(0); L.toMap('add'); });
  await wait(600); await p.screenshot({ path: OUT + '/42-add-road.png' });
  const addChips = await p.evaluate(() => [...document.querySelectorAll('#chips .chip .cl')].map(c => c.textContent).join(','));
  await p.evaluate(() => window.__lk.startLevel('add', 0, 'ar'));
  await p.waitForFunction(() => !window.__lk.add.busy, null, { timeout: 30000 }); await p.screenshot({ path: OUT + '/43-add.png' });
  await p.evaluate(() => { const P = window.__lk.add.list[0]; window.__lk.addTap(P.choices.find(n => n !== P.sum)); });
  for (let i = 0; i < 6; i++) {
    await p.waitForFunction(() => { const A = window.__lk.add; return A.done || !A.busy; }, null, { timeout: 60000 });
    const s = await p.evaluate(() => { const A = window.__lk.add; return A.done ? -1 : A.list[A.round].sum; });
    if (s < 0) break;
    await p.evaluate(s => window.__lk.addTap(s), s);
  }
  await p.waitForFunction(() => window.__lk.add.done, null, { timeout: 60000 }); await wait(1500); await p.screenshot({ path: OUT + '/44-add-end.png' });
  const add = await p.evaluate(() => { const L = window.__lk; return { stars: L.Store.data.add[0], errs: L.add.errs, unrecorded: window.__said.filter(t => !L.Voice.hasClip(t)) }; });
  console.log('addition', JSON.stringify(add), 'chips', addChips, add.stars === 2 && add.errs === 1 && !add.unrecorded.length && addChips.includes(',') ? 'OK' : 'ADDITION WRONG');
  // subtraction («الطرح»): one wrong answer, then the right ones; the apples left are counted with recorded clips
  await p.evaluate(() => { const L = window.__lk; window.__said.length = 0; L.Store.data.sub.fill(0); L.startLevel('sub', 0, 'ar'); });
  await p.waitForFunction(() => !window.__lk.add.busy, null, { timeout: 30000 }); await p.screenshot({ path: OUT + '/45-sub.png' });
  await p.evaluate(() => { const P = window.__lk.add.list[0]; window.__lk.addTap(P.choices.find(n => n !== P.ans)); });
  for (let i = 0; i < 6; i++) {
    await p.waitForFunction(() => { const A = window.__lk.add; return A.done || !A.busy; }, null, { timeout: 60000 });
    const s = await p.evaluate(() => { const A = window.__lk.add; return A.done ? -1 : A.list[A.round].ans; });
    if (s < 0) break;
    await p.evaluate(s => window.__lk.addTap(s), s);
  }
  await p.waitForFunction(() => window.__lk.add.done, null, { timeout: 60000 }); await wait(1200);
  const sub = await p.evaluate(() => { const L = window.__lk; return { stars: L.Store.data.sub[0], addKept: L.Store.data.add[0], errs: L.add.errs, unrecorded: window.__said.filter(t => !L.Voice.hasClip(t)), chips: (L.toMap('sub'), [...document.querySelectorAll('#chips .chip .cl')].map(c => c.textContent).join(',')) }; });
  console.log('subtraction', JSON.stringify(sub), sub.stars === 2 && sub.errs === 1 && sub.addKept === 2 && !sub.unrecorded.length && sub.chips.split(',').length >= 3 ? 'OK' : 'SUBTRACTION WRONG');
  // vowel games: English houses / swap / choir, Arabic caterpillar / train / baskets. One wrong tap, then the right
  // answers (every singer in the choir); every spoken line must be a recorded clip
  // the short lesson before the first vowel game of a language: it starts on its own, skip ends it, the game follows
  for (const [kind, lang] of [['houses', 'en'], ['madd', 'ar']]) {
    await p.evaluate(([kind, lang]) => { const L = window.__lk; L.Store.data.seen.push('guide:' + kind); L.startLevel(kind, 0, lang); }, [kind, lang]);
    await wait(2500); await p.screenshot({ path: `${OUT}/47-lesson-${lang}.png` });
    const on = await p.evaluate(() => window.__lk.introState().on);
    await p.click('#vgiskip', { force: true });
    await p.waitForFunction(() => !window.__lk.introState().on && !window.__lk.vg.busy, null, { timeout: 30000 });
    const ls = await p.evaluate(lang => ({ seen: window.__lk.Store.data.seen.includes('intro:vowels-' + lang), answers: document.querySelectorAll('#vgpick [data-k]').length }), lang);
    console.log('lesson', lang, on, JSON.stringify(ls), on && ls.seen && ls.answers > 0 ? 'OK' : 'LESSON WRONG');
  }
  for (const kind of ['houses', 'swap', 'choir', 'madd', 'train', 'baskets']) {
    const lang = ['houses', 'swap', 'choir'].includes(kind) ? 'en' : 'ar';
    await p.evaluate(([kind, lang]) => { const L = window.__lk; window.__said.length = 0; L.Store.data.seen.push('guide:' + kind); L.Store.data[kind].fill(0); L.startLevel(kind, 1, lang); }, [kind, lang]);
    await p.waitForFunction(() => window.__lk.vg && !window.__lk.vg.busy, null, { timeout: 30000 });
    if (kind === 'swap' || kind === 'madd') await p.screenshot({ path: `${OUT}/46-${kind}.png` });
    await p.evaluate(() => { const G = window.__lk.vg, a = window.__lk.vowelAnswer(), r = G.lv.rounds[0]; const w = [...document.querySelectorAll('#vgpick [data-k], #vgstage .vsinger')].find(e => e !== a && !(r.need && r.need.includes(+e.dataset.k))); w.click(); });
    for (let i = 0; i < 40; i++) {
      await p.waitForFunction(() => { const G = window.__lk.vg; return G.done || !G.busy; }, null, { timeout: 60000 });
      if (await p.evaluate(() => { const G = window.__lk.vg; if (G.done) return true; window.__lk.vowelAnswer().click(); return false; })) break;
      await wait(120);
    }
    const v = await p.evaluate(kind => { const L = window.__lk; return { stars: L.Store.data[kind][1], errs: L.vg.errs, unrecorded: [...new Set(window.__said.filter(t => !L.Voice.hasClip(t)))] }; }, kind);
    console.log(kind, JSON.stringify(v), v.stars === 2 && v.errs === 1 && !v.unrecorded.length ? 'OK' : 'VOWEL GAME WRONG');
    await p.evaluate(() => document.getElementById('bend').classList.add('hidden'));
  }
  // the vowel chips: English and Arabic letter worlds
  const vchips = await p.evaluate(() => { const L = window.__lk, c = () => [...document.querySelectorAll('#chips .chip .cl')].length; L.toMap('enletter'); const en = c(); L.toMap('letter'); return { en, ar: c() }; });
  console.log('vowel chips', JSON.stringify(vchips), vchips.en === 4 && vchips.ar === 5 ? 'OK' : 'CHIPS WRONG');
  // multiplication («الضرب»): the twenty levels in Arabic, some in English (a table level plays its lesson first).
  // One wrong tap, then the right answers; the missed question comes back once (6 rounds, 9 in the hero level);
  // every spoken line must be a recorded clip
  for (const [i, lang] of [...Array.from({ length: 20 }, (_, i) => [i, 'ar']), [2, 'en'], [4, 'en'], [7, 'en'], [10, 'en'], [14, 'en'], [16, 'en'], [18, 'en'], [19, 'en']]) {
    await p.evaluate(([i, lang]) => { const L = window.__lk; window.__said.length = 0; L.Store.data.seen = L.Store.data.seen.filter(k => !k.startsWith('lesson:mul')); L.Store.data.seen.push('guide:mul-baskets', 'guide:mul-jumps', 'guide:mul-garden', 'guide:mul-table'); L.Store.data.full = true; L.Store.prog('mul', lang).fill(0); L.startLevel('mul', i, lang); }, [i, lang]);
    if (await p.evaluate(() => window.__lk.mg.inLesson)) { await wait(7000); await p.screenshot({ path: `${OUT}/49-mul-${lang}-${i + 1}-lesson.png` }); }
    await p.waitForFunction(() => window.__lk.mg && !window.__lk.mg.busy, null, { timeout: 90000 });
    await p.screenshot({ path: `${OUT}/50-mul-${lang}-${i + 1}.png` });
    await p.evaluate(() => { const a = window.__lk.mulAnswer(); [...document.querySelectorAll('#mgans button')].find(e => e !== a).click(); });
    let rounds = 0;
    for (let k = 0; k < 12; k++) {
      await p.waitForFunction(() => { const G = window.__lk.mg; return G.done || !G.busy; }, null, { timeout: 90000 });
      if (i > 6 && (k === 2 || k === 3)) await p.screenshot({ path: `${OUT}/52-mul-${lang}-${i + 1}-round${k + 1}.png` });
      if (await p.evaluate(() => { const G = window.__lk.mg; if (G.done) return true; window.__lk.mulAnswer().click(); return false; })) break;
      rounds++; await wait(k === 0 ? 2500 : 120);
      if (k === 0) await p.screenshot({ path: `${OUT}/51-mul-${lang}-${i + 1}-counted.png` });
    }
    const m = await p.evaluate(([i, lang]) => { const L = window.__lk; return { stars: L.Store.prog('mul', lang)[i], errs: L.mg.errs, unrecorded: [...new Set(window.__said.filter(t => !L.Voice.hasClip(t)))] }; }, [i, lang]);
    console.log('mul', lang, i + 1, JSON.stringify(m), 'rounds', rounds, m.stars === 2 && m.errs === 1 && rounds === (i === 19 ? 9 : 6) && !m.unrecorded.length ? 'OK' : 'MULTIPLICATION WRONG');
    await p.evaluate(() => document.getElementById('bend').classList.add('hidden'));
  }
  // division («القسمة»): the five levels in Arabic, two in English; one wrong tap is explained, and the question comes back once
  for (const [i, lang] of [[0, 'ar'], [1, 'ar'], [2, 'ar'], [3, 'ar'], [4, 'ar'], [0, 'en'], [3, 'en']]) {
    await p.evaluate(([i, lang]) => { const L = window.__lk; L.Store.data.seen = L.Store.data.seen.filter(k => !k.startsWith('lesson:div')); L.Store.data.seen.push('guide:mul-share', 'guide:mul-bags', 'guide:mul-rows'); L.Store.data.full = true; L.Store.prog('div', lang).fill(0); L.startLevel('div', i, lang); }, [i, lang]);
    await p.waitForFunction(() => window.__lk.mg && window.__lk.mg.kind === 'div' && !window.__lk.mg.busy, null, { timeout: 90000 }); await p.screenshot({ path: `${OUT}/53-div-${lang}-${i + 1}.png` });
    const sums = await p.evaluate(() => window.__lk.mg.lv.rounds.every(r => r.g * r.ans === r.total && r.choices.includes(r.ans) && new Set(r.choices).size === 3));
    await p.evaluate(() => { const a = window.__lk.mulAnswer(); [...document.querySelectorAll('#mgans button')].find(e => e !== a).click(); }); await wait(700);
    const told = await p.evaluate(() => { const h = document.getElementById('mghelp'); return new Promise(r => { const t0 = Date.now(), f = () => (h.classList.contains('guide') ? r(h.textContent) : Date.now() - t0 > 9000 ? r('') : setTimeout(f, 60)); f(); }); });
    let rounds = 0;
    for (let k = 0; k < 9; k++) {
      await p.waitForFunction(() => { const G = window.__lk.mg; return G.done || !G.busy; }, null, { timeout: 90000 });
      if (await p.evaluate(() => { const G = window.__lk.mg; if (G.done) return true; window.__lk.mulAnswer().click(); return false; })) break;
      rounds++; await wait(120);
    }
    const m = await p.evaluate(([i, lang]) => ({ stars: window.__lk.Store.prog('div', lang)[i], errs: window.__lk.mg.errs }), [i, lang]);
    console.log('div', lang, i + 1, JSON.stringify(m), 'rounds', rounds, 'told:', told, m.stars === 2 && m.errs === 1 && rounds === 6 && sums && told ? 'OK' : 'DIVISION WRONG');
    await p.evaluate(() => document.getElementById('bend').classList.add('hidden'));
  }
  const mchips = await p.evaluate(() => { const L = window.__lk; L.toMap('mul'); return { chips: [...document.querySelectorAll('#chips .chip .cl')].map(c => c.textContent).join(','), nodes: document.querySelectorAll('#world .node').length }; });
  console.log('mul road', JSON.stringify(mchips), mchips.chips.split(',').length === 7 && mchips.nodes === 20 ? 'OK' : 'MUL ROAD WRONG');
  // multiplication practice: 🎯 on the road, the table of seven: ten questions, no level stars, no «next» on the end card
  await p.evaluate(() => { window.__said.length = 0; document.getElementById('mprac').click(); });
  await wait(400); await p.screenshot({ path: `${OUT}/53-mul-practice-pick.png` });
  const sw = await p.evaluate(() => { const L = window.__lk, o = () => document.querySelector('#mporder .on').dataset.o; const r = [o()]; document.querySelector('#mporder [data-o="1"]').click(); r.push(o(), L.Store.data.settings.practiceMix); document.querySelector('#mporder [data-o="0"]').click(); r.push(o()); return r.join(','); });
  console.log('mul practice switch', sw, sw === '0,1,true,0' ? 'OK' : 'MUL PRACTICE SWITCH WRONG');
  const picks = await p.evaluate(() => { const n = document.querySelectorAll('#mpgrid button:not(.tricky)').length; document.querySelector('#mpgrid [data-t="7"]').click(); return n; });
  let prounds = 0;
  for (let k = 0; k < 14; k++) {
    await p.waitForFunction(() => { const G = window.__lk.mg; return G.done || !G.busy; }, null, { timeout: 90000 });
    if (k === 1) await p.screenshot({ path: `${OUT}/53-mul-practice-round2.png` });
    if (await p.evaluate(() => { const G = window.__lk.mg; if (G.done) return true; window.__lk.mulAnswer().click(); return false; })) break;
    prounds++; await wait(120);
  }
  await wait(600); await p.screenshot({ path: `${OUT}/53-mul-practice-end.png` });
  const pr = await p.evaluate(() => { const L = window.__lk, G = L.mg; return { sevens: G.lv.rounds.every(r => r.g === 7), ordered: G.lv.rounds.slice(0, 10).every((r, i) => r.s === i + 1), facts: new Set(G.lv.rounds.map(r => r.s)).size, next: !document.getElementById('bnext').classList.contains('hidden'), prog: L.Store.prog('mul', 'ar').filter(x => x).length, unrecorded: [...new Set(window.__said.filter(t => !L.Voice.hasClip(t)))] }; });
  console.log('mul practice', picks, prounds, JSON.stringify(pr), picks === 11 && prounds === 10 && pr.sevens && pr.ordered && pr.facts === 10 && !pr.next && !pr.unrecorded.length ? 'OK' : 'MUL PRACTICE WRONG');
  await p.evaluate(() => { document.getElementById('bend').classList.add('hidden'); window.__lk.toMap('mul'); });
  console.log('paused', paused);
  console.log('errors', errs.length ? errs : 'none');
  await b.close();
  if (wrong.length || errs.length) { console.error('FAIL: ' + wrong.length + ' wrong check(s), ' + errs.length + ' error(s)'); wrong.forEach(w => console.error('  ' + w)); process.exit(1); }
  log0('ALL OK');
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
