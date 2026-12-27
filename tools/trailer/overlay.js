// Renders the trailer's titles as transparent frames, in the game's own font (the page is the game with
// everything hidden):  renderOverlay({ w, h, scale, frames, fps, items, lang }, outDir)
// Every item is drawn as a pure function of time, so each frame is exact.
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));

function page(o) {
  document.documentElement.style.background = 'transparent'; document.body.style.background = 'transparent';
  for (const e of [...document.body.children]) e.style.display = 'none';
  const st = document.createElement('style');
  st.textContent = `
  #ov{position:fixed;inset:0;display:block!important;overflow:hidden;font-family:LKFont,"Trebuchet MS",sans-serif;font-weight:800;color:#fff;--u:${Math.min(o.w, o.h) / 540}px}
  #ov *{box-sizing:border-box}
  .it{position:absolute;inset:0;display:none}
  .cap{display:none;align-items:flex-end;justify-content:center;padding:0 calc(30*var(--u)) calc(34*var(--u))}
  .cap.mid{align-items:center;padding-bottom:0}
  .cap.top{align-items:flex-start;padding-top:calc(26*var(--u))}
  .cap.low{padding-bottom:calc(118*var(--u))}
  .cap.side{padding-left:40%;padding-bottom:calc(40*var(--u))}
  .cap .ln{display:flex;flex-wrap:wrap;justify-content:center;gap:0 .28em;font-size:calc(var(--fs)*var(--u));line-height:1.12;text-align:center}
  .cap .w{display:inline-block;white-space:nowrap;color:#fff;-webkit-text-stroke:calc(var(--fs)*.2*var(--u)) #2b1b6b;paint-order:stroke fill;stroke-linejoin:round;text-shadow:0 calc(var(--fs)*.11*var(--u)) 0 #2b1b6b,0 calc(var(--fs)*.2*var(--u)) calc(var(--fs)*.3*var(--u)) rgba(20,10,60,.45);will-change:transform}
  .cap .w.y{color:#ffd23f}.cap .w.p{color:#ff8fa3}.cap .w.g{color:#8ce99a}.cap .w.b{color:#8fd3ff}
  .flash{background:#fff}
  .dim{background:linear-gradient(180deg,rgba(43,27,107,.25),rgba(43,27,107,.72))}
  .badges{display:none;flex-direction:column;align-items:center;justify-content:center;gap:calc(14*var(--u))}
  .badges .hd{font-size:calc(52*var(--u));-webkit-text-stroke:calc(8*var(--u)) #2b1b6b;paint-order:stroke fill;text-shadow:0 calc(5*var(--u)) 0 #2b1b6b;margin-bottom:calc(6*var(--u))}
  .badges .row{display:flex;gap:calc(16*var(--u));flex-wrap:wrap;justify-content:center}
  .badge{display:flex;align-items:center;gap:.45em;background:#fff;color:#2b1b6b;font-size:calc(38*var(--u));padding:.32em .9em .4em .5em;border-radius:999px;box-shadow:0 calc(6*var(--u)) 0 #c9bfee,0 calc(12*var(--u)) calc(24*var(--u)) rgba(20,10,60,.35)}
  .badge i{font-style:normal;display:grid;place-items:center;width:1.25em;height:1.25em;border-radius:50%;background:#37b24d;color:#fff;font-size:.9em}
  .end{display:none;flex-direction:column;align-items:center;justify-content:center;gap:calc(8*var(--u));background:radial-gradient(ellipse at 50% 40%,rgba(124,77,255,.55),rgba(43,27,107,.9))}
  .end img{width:calc(140*var(--u));height:calc(140*var(--u));border-radius:calc(34*var(--u));box-shadow:0 calc(8*var(--u)) 0 rgba(0,0,0,.28),0 calc(18*var(--u)) calc(40*var(--u)) rgba(0,0,0,.35)}
  .end .logo{direction:ltr;font-size:calc(98*var(--u));line-height:1;letter-spacing:1px;color:#fff;text-shadow:0 .06em 0 #ff4d6d,0 .12em 0 #a3153a,0 .2em .3em rgba(0,0,0,.3);transform-origin:center}
  .end .logo span{color:#ffd23f}
  .end .tag{font-size:calc(38*var(--u));background:#7c4dff;padding:.08em .9em .2em;border-radius:999px;box-shadow:0 .15em 0 #5b37b8,0 .3em .6em rgba(0,0,0,.25);direction:ltr}
  .end .stores{display:flex;gap:calc(18*var(--u));margin-top:calc(16*var(--u));flex-wrap:wrap;justify-content:center}
  .end .store{background:#111;color:#fff;border:calc(2*var(--u)) solid rgba(255,255,255,.6);border-radius:calc(14*var(--u));padding:calc(8*var(--u)) calc(30*var(--u)) calc(12*var(--u));text-align:center;line-height:1.05}
  .end .store small{display:block;font-size:calc(16*var(--u));font-weight:700;opacity:.85}
  .end .store b{font-size:calc(36*var(--u));font-weight:800}
  .end .free{font-size:calc(30*var(--u));color:#ffd23f;text-shadow:0 calc(3*var(--u)) 0 rgba(0,0,0,.3);margin-top:calc(6*var(--u))}
  `;
  document.head.appendChild(st);
  const ov = document.createElement('div'); ov.id = 'ov'; ov.dir = o.lang === 'ar' ? 'rtl' : 'ltr'; document.body.appendChild(ov);
  const el = (cls, html, parent = ov) => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html || ''; parent.appendChild(d); return d; };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const clamp = k => Math.max(0, Math.min(1, k));
  const outBack = k => { k = clamp(k); return 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2); };
  const outCubic = k => 1 - Math.pow(1 - clamp(k), 3);
  const pop = (e, t, t0, d = 0.32) => { const k = (t - t0) / d; if (k <= 0) { e.style.opacity = 0; return; } e.style.opacity = clamp(k * 4); e.style.transform = `scale(${0.35 + 0.65 * outBack(k)})`; };
  const draws = [];
  for (const it of o.items) {
    if (it.type === 'cap') {
      // text: words separated by spaces; a word may start with a colour mark: {y}word
      const d = el('it cap ' + (it.pos || '')); d.style.setProperty('--fs', it.size || 46);
      const ln = el('ln', '', d), ws = [];
      for (const raw of it.text.split(' ')) { const m = raw.match(/^\{(\w)\}(.*)$/); const w = document.createElement('span'); w.className = 'w' + (m ? ' ' + m[1] : ''); w.textContent = (m ? m[2] : raw).replace(/_/g, ' '); ln.appendChild(w); ws.push(w); }
      const stag = it.stagger == null ? 0.09 : it.stagger;
      draws.push(t => {
        const on = t >= it.t0 && t < it.t1; d.style.display = on ? 'flex' : 'none'; if (!on) return false;
        const out = clamp((it.t1 - t) / 0.16);
        ws.forEach((w, i) => { pop(w, t, it.t0 + i * stag, it.slam ? 0.22 : 0.32); if (it.slam) { const k = clamp((t - it.t0 - i * stag) / 0.22); w.style.transform = `scale(${1 + 1.6 * Math.pow(1 - k, 3)}) rotate(${(i % 2 ? 1 : -1) * 3}deg)`; } w.style.opacity = Math.min(+w.style.opacity, out); });
        ln.style.transform = `translateY(${(1 - out) * 14}px)`;
        return true;
      });
    } else if (it.type === 'flash') {
      const d = el('it flash');
      draws.push(t => { const k = (t - it.t0) / (it.dur || 0.2); const on = k >= 0 && k < 1; d.style.display = on ? 'block' : 'none'; if (on) d.style.opacity = (it.peak || 0.85) * Math.pow(1 - k, 2); return on; });
    } else if (it.type === 'dim') {
      const d = el('it dim');
      draws.push(t => { const on = t >= it.t0 && t < it.t1; d.style.display = on ? 'block' : 'none'; if (on) d.style.opacity = Math.min(clamp((t - it.t0) / 0.3), clamp((it.t1 - t) / 0.2)); return on; });
    } else if (it.type === 'badges') {
      const d = el('it badges'), hd = el('hd', esc(it.head), d), row = el('row', '', d);
      const bs = it.list.map(s => el('badge', `<i>✓</i><span>${esc(s)}</span>`, row));
      draws.push(t => {
        const on = t >= it.t0 && t < it.t1; d.style.display = on ? 'flex' : 'none'; if (!on) return false;
        pop(hd, t, it.t0 + 0.05); bs.forEach((b, i) => pop(b, t, it.t0 + 0.35 + i * (it.step || 0.3)));
        d.style.opacity = clamp((it.t1 - t) / 0.18);
        return true;
      });
    } else if (it.type === 'end') {
      const d = el('it end');
      const img = document.createElement('img'); img.src = o.icon; d.appendChild(img);
      const logo = el('logo', 'Learning<span>Kart</span>', d), tag = el('tag', esc(it.tag), d);
      const stores = el('stores', '', d), sb = it.stores.map(s => el('store', `<small>${esc(s[0])}</small><b>${esc(s[1])}</b>`, stores)), free = el('free', esc(it.free), d);
      draws.push(t => {
        const on = t >= it.t0; d.style.display = on ? 'flex' : 'none'; if (!on) return false;
        d.style.opacity = clamp((t - it.t0) / 0.25);
        pop(img, t, it.t0 + 0.1, 0.45); const lk = clamp((t - it.t0 - 0.35) / 0.4);
        logo.style.opacity = clamp(lk * 4); logo.style.transform = `rotate(-3deg) scale(${0.4 + 0.6 * outBack(lk)})`;
        pop(tag, t, it.t0 + 0.75); sb.forEach((b, i) => pop(b, t, it.t0 + 1.25 + i * 0.18)); pop(free, t, it.t0 + 1.9);
        // a gentle breathing of the icon afterwards
        const k = t - it.t0 - 0.6; if (k > 0) img.style.transform = `scale(${1 + 0.025 * Math.sin(k * 3.2)}) rotate(${1.5 * Math.sin(k * 1.6)}deg)`;
        return true;
      });
    }
  }
  window.__draw = t => { let any = false; for (const f of draws) any = f(t) || any; return any; };
}

async function renderOverlay(o, outDir) {
  fs.rmSync(outDir, { recursive: true, force: true }); fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist'] });
  const ctx = await browser.newContext({ viewport: { width: o.w, height: o.h }, deviceScaleFactor: o.scale });
  const p = await ctx.newPage();
  await p.goto('file://' + path.join(ROOT, 'www/index.html')); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 120000 });
  o.icon = 'data:image/png;base64,' + fs.readFileSync(path.join(ROOT, 'assets/icon-only.png')).toString('base64');
  await p.clock.install(); await p.clock.pauseAt(Date.now() + 1000); // the game behind the titles stands still
  await p.evaluate(() => { window.requestAnimationFrame = () => 0; });
  await p.evaluate(page, o);
  await p.evaluate(() => document.fonts.ready);
  let blank = null, drawn = 0;
  for (let f = 0; f < o.frames; f++) {
    const file = path.join(outDir, String(f).padStart(5, '0') + '.png');
    const any = await p.evaluate(t => window.__draw(t), (f + 0.5) / o.fps);
    if (!any && blank) { fs.copyFileSync(blank, file); continue; }
    await p.screenshot({ path: file, omitBackground: true }); drawn++;
    if (!any) blank = file;
  }
  await browser.close();
  return drawn;
}
module.exports = { renderOverlay };
