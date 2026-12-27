// Frame-by-frame recorder for the trailer: the game runs on a fake clock, so every frame is rendered and
// saved in full (no dropped frames, any machine). Voice lines and sound effects are not recorded as sound:
// they are logged with their time (events.json next to the frames) and the soundtrack is rendered from the log.
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));
const URL = 'file://' + path.join(ROOT, 'www/index.html');
const FPS = 30, STEP = 1000 / FPS;
const DUR = JSON.parse(fs.readFileSync(path.join(__dirname, 'voice-durations.json'), 'utf8'));

// progress that makes the game look lived-in
function seed(o) {
  const L = window.__lk, d = L.Store.data;
  d.settings.uiLang = o.lang; d.settings.voice = true; d.settings.music = false; d.settings.sfx = true;
  const fill = (a, n, st) => { for (let i = 0; i < n; i++) a[i] = st[i % st.length]; };
  fill(d.letters, 9, [3, 3, 2, 3]); fill(d.enLetters, 9, [3, 2, 3]); fill(d.numbers, 6, [3]); fill(d.enNumbers, 6, [3]);
  fill(d.words, 3, [3, 2]); fill(d.enWords, 3, [3, 3, 2]);
  d.totalStars = 214; d.kart = 1; d.look = { body: 'racer', hat: 'cap', skin: 1, pilot: o.lang === 'en' ? 'bear' : 'lion', driver: o.lang === 'en' ? 'girl' : 'boy' };
  for (const k of ['guide:mailbox', 'guide:add', 'guide:sub', 'lesson:add-ar', 'lesson:sub-ar', 'lesson:add-en', 'lesson:sub-en', 'guide:houses', 'guide:swap', 'guide:choir', 'guide:madd', 'guide:train', 'guide:baskets', 'guide:shapes', 'intro:vowels-en', 'intro:vowels-ar', 'guide:mul-baskets', 'guide:mul-jumps', 'guide:mul-garden', 'guide:mul-table']) if (!d.seen.includes(k)) d.seen.push(k);
  d.full = true; L.Store.save();
  try { localStorage.setItem('lk-quality', 0); } catch (e) {}
}

// inside the page: log speech and sound effects, let a clip "last" its real length on the fake clock, camera hook
function hooks(DUR) {
  const L = window.__lk, ev = window.__ev = [];
  const now = () => performance.now();
  L.Voice._clip = function (src, my) {
    return new Promise(res => {
      const e = { k: 'voice', t: now(), src: src.split('/').pop(), end: null }; ev.push(e);
      let done = false; const fin = () => { if (!done) { done = true; e.end = now(); if (this._fin === fin) this._fin = null; res(); } };
      this._fin = fin; setTimeout(fin, (DUR[e.src] || 1.5) * 1000);
      if (my !== this.token) fin();
    });
  };
  for (const n of ['click', 'pop', 'collect', 'star', 'wrong', 'boost', 'bump', 'whoosh', 'gateOpen', 'fanfare', 'count', 'lock']) {
    const o = L.Sound[n].bind(L.Sound); L.Sound[n] = (...a) => { ev.push({ k: 'sfx', t: now(), n, a }); return o(...a); };
  }
  // window.__cam(camera) runs right before each render: cinematic angles without touching the game
  const r = L.renderer, o = r.render.bind(r);
  r.render = (s, c) => { if (window.__cam && c === L.camera) window.__cam(c); o(s, c); };
  L.S.noAdapt = true;
  const st = document.createElement('style');
  st.textContent = 'body.cine #hud, body.cine #cap { display: none !important; } #cap { display: none !important; }';
  document.head.appendChild(st);
}

async function open({ w = 960, h = 540, scale = 2, lang = 'en', gpu = true } = {}) {
  const args = gpu ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const browser = await chromium.launch({ args });
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: scale, hasTouch: true, locale: lang === 'en' ? 'en-US' : 'ar-SA' });
  const p = await ctx.newPage();
  p.on('pageerror', e => console.log('  pageerror', e.message));
  await p.goto(URL); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 120000 });
  await p.evaluate(seed, { lang });
  // from here on the page lives on a fake clock that only moves when we step it
  await p.clock.install();
  await p.reload(); await p.waitForFunction('window.__lk', null, { timeout: 120000 });
  await p.clock.pauseAt(Date.now() + 5000);
  await p.evaluate(hooks, DUR);
  const rec = { p, browser, n: 0, dir: null, t0: 0 };
  // advance the game by one video frame (clock + CSS animations and transitions)
  rec.step = async (shoot = true) => {
    await p.clock.runFor(STEP);
    await p.evaluate(ms => { for (const a of document.getAnimations()) { try { if (a.playState !== 'paused') a.pause(); a.currentTime = (a.currentTime || 0) + ms; } catch (e) {} } }, STEP);
    if (shoot && rec.dir) await p.screenshot({ path: path.join(rec.dir, String(rec.n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 95 });
  };
  rec.run = async (sec, shoot = true) => { for (let i = 0; i < Math.round(sec * FPS); i++) await rec.step(shoot); };
  // step until the page condition holds (filming if a shot is open and film is true)
  rec.until = async (cond, max = 60, film = false, arg) => { for (let i = 0; i < max * FPS; i++) { if (await p.evaluate(cond, arg)) return true; await rec.step(film); } console.log('  !! timeout', String(cond).slice(0, 80)); return false; };
  rec.start = async dir => { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); rec.dir = dir; rec.n = 0; rec.t0 = await p.evaluate(() => performance.now()); };
  // close the shot: write the sound log (times in seconds from the shot's first frame)
  rec.stop = async () => {
    const t0 = rec.t0, t1 = await p.evaluate(() => performance.now());
    const ev = (await p.evaluate(() => window.__ev)).filter(e => (e.end == null ? e.t : e.end) >= t0 && e.t <= t1)
      .map(e => ({ ...e, t: +((e.t - t0) / 1000).toFixed(3), end: e.end == null ? undefined : +((e.end - t0) / 1000).toFixed(3) }));
    fs.writeFileSync(path.join(rec.dir, 'events.json'), JSON.stringify({ frames: rec.n, fps: FPS, events: ev }, null, 1));
    console.log('  shot', path.basename(rec.dir), rec.n, 'frames', (rec.n / FPS).toFixed(1) + 's', ev.length, 'sounds');
    rec.dir = null;
  };
  // drive toward the nearest wanted bubble
  rec.autopilot = on => p.evaluate(on => {
    const L = window.__lk; clearInterval(window.__ap); L.keys.arrowleft = L.keys.arrowright = false; if (!on) return;
    window.__ap = setInterval(() => {
      const S = L.S; let best = null, bd = 1e9;
      for (const q of S.pickups) { if (!q.alive || (q.kind !== 'target' && q.kind !== 'apple')) continue; const du = L.T.delta(S.u, q.u); if (du > -1 && du < bd) { bd = du; best = q; } }
      const want = best ? best.d : 0;
      L.keys.arrowleft = S.d < want - 0.8; L.keys.arrowright = S.d > want + 0.8;
    }, 30);
  }, on);
  return rec;
}
module.exports = { open, FPS, ROOT };
