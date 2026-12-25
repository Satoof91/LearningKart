// «مَن يُنادي؟» / Who's calling? A listening race for ages 3-4: a bush beside the road shakes, the animal inside calls,
// two bubbles come up, and the child steers to the animal that called.
//  - the bubbles never come up before the call has ended (sound off: the animal peeps out of the bush instead)
//  - the voice and the calls never play at the same time
//  - right: the animal hops out, its name is said and it runs along; wrong: the picked animal is named, then the same
//    animal calls again from the next bush, now with help (halo, and after three mistakes straight ahead)
//  - every spoken line is a recorded clip the game already had. Arabic has no recorded name for the cat, dog, hen, ox,
//    pig, owl, quail and yak; English has none for the goat, frog, dove, sparrow, falcon, chimp and reindeer.
import * as THREE from 'three';
import { TRACKS } from './data.js';
import { Batch, blobTex } from './world.js';
import { canvasTexture, drawWord, FONT, roundRect } from './text.js';

// ---------- levels ----------
// [the level's star animal, five rounds of [who calls, the other bubble], true = the bubbles show first letters].
// 1-6 very different, well-known calls, one new one at a time; 7 pairs that sound closer; 8-10 letters, the last one
// with letters that look alike.
const LEVELS = {
  ar: [
    ['duck', ['duck sheep', 'sheep horse', 'horse duck', 'duck horse', 'sheep duck']],
    ['sheep', ['sheep frog', 'duck sheep', 'frog duck', 'sheep duck', 'frog sheep']],
    ['horse', ['horse goat', 'goat duck', 'frog horse', 'horse frog', 'goat horse']],
    ['frog', ['frog horse', 'sparrow frog', 'sheep sparrow', 'frog goat', 'sparrow sheep']],
    ['goat', ['goat frog', 'tiger goat', 'horse tiger', 'goat duck', 'tiger sheep']],
    ['sparrow', ['sparrow duck', 'dove tiger', 'chimp sparrow', 'sparrow chimp', 'dove goat']],
    ['tiger', ['tiger crocodile', 'sheep goat', 'dove sparrow', 'tiger horse', 'goat sheep']],
    ['crocodile', ['duck goat', 'crocodile horse', 'goat frog', 'crocodile goat', 'frog duck'], true],
    ['peacock', ['sheep tiger', 'peacock sparrow', 'tiger goat', 'peacock sheep', 'sparrow tiger'], true],
    ['falcon', ['horse sheep', 'falcon frog', 'duck crocodile', 'falcon sparrow', 'sheep horse'], true]
  ],
  en: [
    ['duck', ['duck sheep', 'sheep cat', 'cat duck', 'duck cat', 'sheep duck']],
    ['dog', ['dog horse', 'cat dog', 'horse cat', 'dog sheep', 'horse dog']],
    ['sheep', ['sheep hen', 'hen horse', 'duck sheep', 'sheep dog', 'hen dog']],
    ['cat', ['cat ox', 'ox duck', 'hen cat', 'cat horse', 'ox hen']],
    ['horse', ['horse pig', 'pig ox', 'owl horse', 'horse owl', 'pig sheep']],
    ['pig', ['pig cat', 'owl pig', 'tiger owl', 'pig horse', 'tiger duck']],
    ['hen', ['hen duck', 'dog tiger', 'duck hen', 'hen owl', 'ox yak']],
    ['owl', ['duck horse', 'owl sheep', 'sheep duck', 'owl horse', 'horse sheep'], true],
    ['tiger', ['crocodile duck', 'tiger owl', 'peacock sheep', 'tiger crocodile', 'peacock horse'], true],
    ['rhino', ['quail owl', 'rhino peacock', 'owl quail', 'rhino duck', 'peacock rhino'], true]
  ]
};
export const CALL_ROUNDS = 5;
const cache = {};
// an animal of a track: its word, the spoken clip, and the first letter of the word (`own`: the letter's own animal, so
// the letter may stand for it in a bubble; «X is for ox» does not start with X)
function friend(lang, id) {
  const tr = TRACKS[lang], L = tr.letters.find(x => x.animal === id), src = L || tr.words.find(x => x.animal === id);
  if (!src) return null;
  const first = src.word[0].toUpperCase(), own = !!L && L.ch === first, let1 = tr.letters.find(x => x.ch === first);
  return { id, animal: id, say: src.say, word: L ? src.word : lang === 'en' ? first + src.word.slice(1).toLowerCase() : src.word, ch: let1 ? first : '', own, biome: src.biome, sound: own ? tr.lines.sound(L) : null };
}
export function callLevels(lang) {
  return cache[lang] || (cache[lang] = LEVELS[lang].map(([star, rounds, letters]) => {
    const pairs = rounds.map(r => r.split(' ').map(id => friend(lang, id)));
    return { ...friend(lang, star), letters: !!letters, rounds: pairs, ids: [...new Set(rounds.flatMap(r => r.split(' ')))] };
  }));
}
// the first round is fixed (the clearest pair); the others come in a new order each time, never the same caller twice running
function plan(lv) {
  const [a, ...rest] = lv.rounds;
  for (let k = 0; k < 40; k++) {
    const r = rest.map(x => [Math.random(), x]).sort((x, y) => x[0] - y[0]).map(x => x[1]), all = [a, ...r];
    if (all.every((x, i) => !i || x[0].id !== all[i - 1][0].id)) return all;
  }
  return lv.rounds.slice();
}

// ---------- drawings ----------
const INK = '#1c1216', TAU = Math.PI * 2;
export const EAR = `<svg class="ear" viewBox="0 0 64 64" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M24 58c-7 0-9-6-9-12 0-5-6-9-6-20C9 13 18 5 29 5s19 8 19 19c0 13-11 14-12 23-1 7-5 11-12 11z" fill="#ffd9b8" stroke="${INK}" stroke-width="4"/><path d="M18 26c0-8 5-13 11-13s11 5 11 11c0 7-8 8-9 14" stroke="#e58a72" stroke-width="4.5"/><path d="M22 28c6-3 9 2 6 7" stroke="#e58a72" stroke-width="4"/><g class="wv" stroke="${INK}" stroke-width="8"><path d="M53 17c2 5 2 10 0 15"/><path d="M59 11c4 9 4 18 0 27"/></g><g class="wv" stroke="#ffd23f" stroke-width="4"><path d="M53 17c2 5 2 10 0 15"/><path d="M59 11c4 9 4 18 0 27"/></g></svg>`;
export const BUSH = 'data:image/svg+xml,' + encodeURIComponent((() => {
  const P = [[64, 44, 29], [33, 66, 24], [96, 66, 24], [48, 76, 21], [80, 77, 21]], hop = (x, y, a, s = 1) => `<path d="M0 0C5-9 15-10 21-4 14 3 6 5 0 0z" transform="translate(${x} ${y}) rotate(${a}) scale(${s})"`;
  const flower = (x, y, r) => [0, 1, 2, 3, 4].map(k => `<circle cx="${x + Math.cos(k * 1.257 - 1.57) * r}" cy="${y + Math.sin(k * 1.257 - 1.57) * r}" r="${r * 0.72}" fill="#ff5c7a" stroke="${INK}" stroke-width="2.4"/>`).join('') + `<circle cx="${x}" cy="${y}" r="${r * 0.62}" fill="#ffd23f"/>`;
  const arcs = (w, s) => [[14, 24, -1], [1, 16, -1], [114, 24, 1], [127, 16, 1]].map(([x, y, d], i) => `<path d="M${x} ${y}q${d * (i % 2 ? 11 : 8)} ${i % 2 ? 17 : 12} 0 ${i % 2 ? 35 : 24}" stroke="${s}" stroke-width="${w}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-12 4 152 104" stroke-linecap="round" stroke-linejoin="round"><g fill="#9a6238" stroke="${INK}" stroke-width="4"><path d="M58 88h12l2 14H56z"/></g>`
    + P.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#5cc04a" stroke="${INK}" stroke-width="3.6"/><path d="M${x - r * 0.72} ${y + r * 0.05}a${r * 0.74} ${r * 0.74} 0 0 1 ${r * 1.2} ${-r * 0.55}a${r * 0.95} ${r * 0.95} 0 0 0 ${-r * 1.2} ${r * 0.55}z" fill="#a8ea6a"/>`).join('')
    + `<g fill="#3f9e3d">${hop(66, 52, 20)}/>${hop(28, 74, -10, 0.8)}/>${hop(92, 74, 15, 0.8)}/>${hop(52, 88, 0, 0.7)}/></g>` + flower(40, 58, 6) + flower(88, 56, 6) + flower(66, 84, 6)
    + `<g fill="none">${arcs(10, INK)}${arcs(5, '#ffd23f')}</g></svg>`;
})());
// the animal as a portrait: the head fills the bubble, so it can be told apart from far down the road
const FACES = new Map();
function face(id, thumb) {
  let f = FACES.get(id); if (f) return f;
  f = { img: new Image(), ok: false, wait: [] }; FACES.set(id, f);
  f.img.onload = () => {
    const c = document.createElement('canvas'), n = 100; c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(f.img, 0, 0, n, n);
    const d = g.getImageData(0, 0, n, n).data, on = (x, y) => d[(y * n + x) * 4 + 3] > 90; let y0 = n, y1 = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (on(x, y)) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    // the head is the upper 60 % (chibi); its middle is measured there, without a tail or a fan beside it
    const h = (y1 - y0) * 0.6; let sx = 0, m = 0; for (let y = y0; y < y0 + h; y++) for (let x = 0; x < n; x++) if (on(x, y)) { sx += x; m++; }
    f.box = { y: y0 / n, h: h / n, x: sx / Math.max(1, m) / n }; f.ok = true; f.wait.splice(0).forEach(fn => fn());
  };
  f.img.src = thumb(id); return f;
}
// round picture: ink line, coloured ring, pale middle; ears and horns may reach over the ring at the top
function drawFace(g, f, cx, cy, R, col) {
  const c = new THREE.Color(col), pale = c.clone().lerp(new THREE.Color(0xffffff), 0.8), disc = (r, s) => { g.fillStyle = s; g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill(); };
  disc(R, INK); disc(R * 0.955, '#' + c.getHexString()); disc(R * 0.83, INK); disc(R * 0.8, '#' + pale.getHexString());
  if (f.ok) {
    const k = R * 1.52 / f.box.h, x = cx - f.box.x * k, y = cy - R * 0.84 - f.box.y * k;
    g.save(); g.beginPath(); g.arc(cx, cy, R * 0.8, 0, Math.PI); g.lineTo(cx - R, cy); g.lineTo(cx - R, cy - R * 1.1); g.lineTo(cx + R, cy - R * 1.1); g.lineTo(cx + R, cy); g.closePath(); g.clip();
    g.imageSmoothingQuality = 'high'; g.drawImage(f.img, x, y, k, k); g.restore();
  }
  g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(cx - R * 0.72, cy - R * 0.5, R * 0.13, R * 0.06, -0.95, 0, TAU); g.fill();
}
const waves = () => canvasTexture(256, 128, g => {
  g.lineCap = 'round';
  for (const [w, s] of [[20, INK], [10, '#ffd23f']]) for (const m of [-1, 1]) [[66, 0.62], [92, 0.66], [116, 0.62]].forEach(([r, a]) => { g.lineWidth = w; g.strokeStyle = s; g.beginPath(); g.arc(128, 70, r, (m > 0 ? 0 : Math.PI) - a * 0.72 - m * 0.3, (m > 0 ? 0 : Math.PI) + a * 0.72 - m * 0.3); g.stroke(); });
});

// ---------- the bush ----------
let BUSHES = null, WAVES = null, SHADE = null;
function bushMesh() {
  if (!BUSHES) {
    const b = new Batch(), g = new THREE.Group();
    // brighter than the park's own bushes, with flowers, and every puff has its own ink line: it must be found at once
    for (const [x, y, z, r] of [[0, 2.5, -0.1, 1.75], [1.75, 1.35, 0, 1.4], [-1.75, 1.35, 0, 1.45], [0.85, 1.05, 1.0, 1.25], [-0.85, 1.05, 1.05, 1.25], [0, 1.2, -1.1, 1.3]]) {
      const g0 = new THREE.SphereGeometry(1, 16, 11);
      b.add(g0, 0x62c94b, x, y, z, 0, 0, 0, r, r * 0.95, r); b.dab(g0, 0xa4e765, x - r * 0.13, y + r * 0.22, z + r * 0.2, 0, 0, 0, r * 0.8, r * 0.74, r * 0.8);
    }
    const dot = new THREE.SphereGeometry(1, 8, 6);
    for (const [x, y, z, s] of [[-0.55, 2.9, 1.52, 1], [0.75, 2.05, 1.95, 0.9], [-1.5, 1.45, 1.7, 1], [2.05, 1.6, 1.35, 1], [-0.2, 1.0, 2.35, 0.85], [0.7, 3.7, 0.95, 0.8]]) {
      for (let k = 0; k < 5; k++) b.add(dot, 0xff5c7a, x + Math.cos(k * 1.257 + 1.57) * 0.21 * s, y + Math.sin(k * 1.257 + 1.57) * 0.21 * s, z, 0, 0, 0, 0.17 * s, 0.17 * s, 0.12 * s);
      b.dab(dot, 0xffd23f, x, y, z + 0.06, 0, 0, 0, 0.13 * s, 0.13 * s, 0.13 * s);
    }
    b.build(g, { cast: false, ink: [0.03, 0.16] }); BUSHES = g; g.traverse(o => { if (o.geometry) o.geometry.userData.shared = true; });
    WAVES = waves(); SHADE = [new THREE.PlaneGeometry(7.6, 6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false })];
  }
  const g = BUSHES.clone(); g.scale.setScalar(1.15); return new THREE.Group().add(g);
}

// ---------- the race ----------
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const popIn = k => (k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2));
const CALL_AT = 54, PAIR = 6, KEEP = 35;      // the bush calls at this distance; the bubbles stand this far before it; they come up with at least about this much road left
export class CallRace {
  // g: { S, scene, T, Sound, Voice, parade, fx, confetti, calm(), thumb, bubble, addPickup, spawnCoin, assist, hintOn(), seen(), guideDone(), hand(el), side(d), slot(at, html, n), ping(), fail(), praise(), track() }
  constructor(g) { this.g = g; this.bushes = []; this.tex = []; this.on = false; }
  start(lv) {
    this.clear(); const { g } = this;
    this.on = true; this.lv = lv; this.rounds = plan(lv); this.i = 0; this.phase = 'go'; this.t = 0; this.quiet = 0; this.guide = !g.seen(); this.R = null; this.stock = lv.ids.slice();
  }
  clear() {
    for (const b of this.bushes) { this.g.scene.remove(b.root); b.mat.dispose(); if (b.peep) b.peep.material.dispose(); }
    for (const t of this.tex) t.dispose();
    this.bushes = []; this.tex = []; this.R = null; this.on = false; this.run = (this.run || 0) + 1; this.g.Sound.stopCall(); this.g.Sound.hush(false); this.chip(false); this.g.side(0); clearTimeout(this.sayT);
  }
  // during the intro: the pictures are drawn one by one, and the first caller is built
  warm() { if (this.stock.length && this.g.S.modeT > (this.warmT || 0)) { face(this.stock.shift(), this.g.thumb); this.warmT = this.g.S.modeT + 0.1; } else if (!this.stock.length && this.on && !this.prepped) { this.prepped = true; this.g.parade.prep(this.rounds[0][0].id); } if (this.g.S.modeT < 0.1) { this.warmT = 0; this.prepped = false; } }

  // ---- sound ----
  // plays the call; `ended` turns true when it is over (by the sound itself, with a clock as a safety net), `silent` when nothing can be heard
  play(id) {
    const { Sound, Voice, S } = this.g, c = this.c = { ended: false, silent: false, t0: performance.now(), d: -1 }, run = this.run;
    const can = Sound.ctx && Sound.sfxOn && Sound.ctx.state === 'running' && Sound.hasCall(id);
    if (!can) { c.silent = c.ended = true; return c; }
    Voice.stop(); Sound.hush(true); this.chip(true);
    Sound.animalCall(id, 1, () => this.c === c && this.run === run && !S.paused && !Voice.busy).then(d => { if (this.c !== c) return; c.d = d; c.t0 = performance.now(); if (!d) this.end(c, true); });
    return c;
  }
  end(c, silent) { if (c.ended) return; c.ended = true; c.silent = !!silent; this.g.Sound.hush(false); this.chip(false); }
  listen() {
    const c = this.c; if (!c || c.ended) return; const ms = performance.now() - c.t0;
    if (c.d < 0) { if (ms > 2500) this.end(c, true); }                                    // never decoded
    else if (!this.g.Sound.calling || ms > c.d * 1000 + 700) this.end(c);
  }
  get calling() { return !!this.c && !this.c.ended; }
  stop() { const was = this.calling; if (this.c) this.c.ended = true; this.c = null; this.g.Sound.stopCall(); this.g.Sound.hush(false); this.chip(false); return was; }
  // the voice waits for a call that was cut off to fade out
  say(lines, opts) { clearTimeout(this.sayT); if (!this.stop()) return this.g.Voice.say(lines, opts); const run = this.run; this.sayWait = true; this.sayT = setTimeout(() => { this.sayWait = false; if (run === this.run && !this.g.S.paused) this.g.Voice.say(lines, opts); }, 180); }
  chip(on) { const t = document.getElementById('target'); if (t) t.classList.toggle('calling', on); }
  // tap on the ear: the call once more, while the child is choosing
  again() { if (this.phase === 'choose' && !this.calling && !this.g.Voice.busy && !this.sayWait) { this.play(this.R.who.id); const b = this.R.bush; b.shake = 0.6; return true; } return false; }
  pause() { clearTimeout(this.sayT); this.sayWait = false; this.stop(); this.g.hand(null); }
  resume() { if (this.phase === 'call') this.phase = 'shake'; this.t = 0; const run = this.run; if (this.phase === 'choose') setTimeout(() => { if (run === this.run && this.phase === 'choose' && !this.g.S.paused) this.play(this.R.who.id); }, 350); }

  // ---- rounds ----
  next(gap) {
    const { g } = this, { S, T, parade } = g, [who, other] = this.rounds[this.i];
    // the free place: not behind an enclosure's sign or its fence, the other side of the road than the last time if both are free
    let best = null; for (const s of [1, -1]) for (const k of [0, 7, 14, 21]) { const p = T.pos(T.wrapU(S.u + gap + k), s * 12), c = Math.min(26, g.room(p)) - k * 0.2 - (s === this.side ? 4 : 0) + Math.random(); if (!best || c > best.c) best = { c, s, k }; }
    const side = this.side = best.s, root = new THREE.Group(), body = bushMesh(), u = T.wrapU(S.u + gap + best.k), mat = new THREE.SpriteMaterial({ map: WAVES, transparent: true, depthWrite: false, depthTest: false });
    const w = new THREE.Sprite(mat); w.position.y = 2.6; w.renderOrder = 1; w.visible = false;
    root.position.copy(T.pos(u, side * 12)); root.rotation.y = T.heading(u) + Math.PI + side * 0.3; root.add(body, w); const sh = new THREE.Mesh(...SHADE); sh.position.y = 0.14; root.add(sh);
    g.scene.add(root); const bush = { root, body, w, mat, u, side, shake: 0, open: 0 }; this.bushes.push(bush);
    this.R = { who, other, bush, tp: null }; this.phase = 'go'; this.t = 0;
    if (parade.has(who.id)) parade.leave(who.id);      // it ran along: now it goes and hides again
    parade.prep(who.id);
  }
  bubbleFor(f, u, d, right, col) {
    let L = { ch: f.ch, id: f.id, say: f.say };
    if (!this.lv.letters) {
      const fc = face(f.id, this.g.thumb), t = canvasTexture(256, 256, c => drawFace(c, fc, 128, 128, 126, col)); this.tex.push(t); L.map = t;
      if (!fc.ok) fc.wait.push(() => { const c = t.image.getContext('2d'); c.clearRect(0, 0, 256, 256); drawFace(c, fc, 128, 128, 126, col); t.needsUpdate = true; });
    }
    const p = this.g.bubble(u, d, L, right, col);
    return this.g.addPickup(Object.assign(p, { near: 6.8, far: 10.4, base: 6.8, r: 3.6, born: 0, announced: true, asked: true }));
  }
  pair() {
    const { g, R } = this, { S, T } = g, u = T.wrapU(R.bush.u - PAIR), side = Math.random() < 0.5 ? 1 : -1, cols = [[0x3da5ff, 0xff922b], [0xff4d6d, 0x20c997], [0x8a5cf6, 0xffb703]][this.i % 3], k = Math.random() < 0.5 ? 0 : 1;
    const tp = R.tp = this.bubbleFor(R.who, u, side * 5.3, true, cols[k]), wp = R.wp = this.bubbleFor(R.other, u, -side * 5.3, false, cols[1 - k]);
    tp.pair = wp; wp.pair = tp; g.Sound.pop();
    if (tp.glow && (this.guide || (g.hintOn() && (S.missStreak >= 1 || S.recentWrong)))) tp.glow.visible = true;
    if (S.missStreak >= 3) { g.assist(tp); wp.d = -side * 7.4; }
    for (let i = 0; i < 3; i++) g.spawnCoin(T.wrapU(R.bush.u + 10 + i * 9), (this.i % 2 ? 1 : -1) * (i - 1) * 2.4);
  }
  // how fast the kart goes: it slows down to listen, and gives time to choose
  speed(base) {
    const { g, R } = this; if (!this.on || !R || this.phase === 'done') return base; const k = base / 25, du = g.T.delta(g.S.u, R.bush.u);
    if (this.phase === 'choose') return 11.5 * k;
    if (du > CALL_AT + 4) return base;
    return Math.min(10 * k, Math.max(1.5, (du - PAIR - KEEP) * 0.8));
  }
  frame(dt) {
    if (!this.on) return; const { g } = this, { S, T, Voice } = g; this.t += dt; this.listen(); this.draw(dt);
    if (S.arch || S.collected >= S.need) { this.phase = 'done'; return; }
    if (!this.R) this.next(104);
    const R = this.R, du = T.delta(S.u, R.bush.u), b = R.bush;
    this.quiet = Voice.busy || this.sayWait ? 0 : this.quiet + dt;
    if (this.phase === 'go' && du < CALL_AT && this.quiet > 0.25) { this.phase = 'shake'; this.t = 0; b.shake = 9; g.Sound.rustle(); this.leaves(b, 5); if (this.guide) g.hand('target'); }
    else if (this.phase === 'shake' && this.t > 0.45) { this.phase = 'call'; this.t = 0; b.shake = 9; this.play(R.who.id); if (this.c.silent) this.peep(R); }
    else if (this.phase === 'call' && this.c && this.c.ended) {
      if (this.c.silent && !b.peep) { this.peep(R); this.t = 0; }
      if (!Voice.busy && this.t > (b.peep ? 0.9 : 0.1)) { b.shake = 0.3; this.phase = 'choose'; this.t = 0; this.pair(); g.hand(null); }
    } else if (this.phase === 'choose') {
      if (this.guide) g.side(Math.abs(S.d - R.tp.d) > 2 ? R.tp.d - S.d : 0);      // the hand shows which side to press until the kart is there
      if (R.tp.missed) { g.side(0); this.next(104); }
    }
  }
  // sound off or no sound: the animal looks out of the bush, and the race becomes a matching game
  peep(R) {
    this.g.hand(null);
    const fc = face(R.who.id, this.g.thumb), t = canvasTexture(256, 256, c => drawFace(c, fc, 128, 128, 126, 0xffd23f)); this.tex.push(t);
    const s = R.bush.peep = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false })); s.position.set(0, 4.2, 0); s.scale.setScalar(0.01); s.renderOrder = 1; s.userData.t = 0; R.bush.root.add(s);
    if (!fc.ok) fc.wait.push(() => { drawFace(t.image.getContext('2d'), fc, 128, 128, 126, 0xffd23f); t.needsUpdate = true; });
  }
  leaves(b, n) { if (this.g.calm()) return; const p = b.root.position.clone(); p.y = 3; this.g.confetti.burst(p, n * 2, 4 + n * 0.4, [0x7fd35f, 0x4fb54a, 0x2f8f3f], 0.9); this.g.fx.puff(p, Math.min(6, n), 1.5, 0xd8f5b8); }
  draw(dt) {
    const { S, T } = this.g, calm = this.g.calm();
    for (const b of this.bushes) {
      const du = T.delta(S.u, b.u), far = 1 + clamp((du - 22) * 0.022, 0, 0.75), call = this.R && this.R.bush === b && this.calling && this.c.d > 0;
      if (b.shake > 0) b.shake -= dt; const q = calm ? 0.25 : 1, on = b.shake > 0 && (this.phase !== 'go' || b !== this.R.bush);
      const s = on ? Math.sin(S.t * 34) * q : 0, a = b.open ? popIn(Math.min(1, (b.open += dt) / 0.5)) : 1, sq = (on ? Math.sin(S.t * 17) * 0.07 * q : Math.sin(S.t * 2.2) * 0.015 * q) + (b.open && !calm ? Math.sin(Math.min(1, b.open / 0.45) * Math.PI) * 0.28 : 0);
      b.body.rotation.z = s * 0.075; b.body.position.x = s * 0.09; b.body.scale.set(far * (1 - sq * 0.6), far * (1 + sq), far * a); b.root.visible = du > -22;
      // sound waves in the rhythm of the call
      b.w.visible = !!call; if (call) { const k = calm ? 0.9 : (S.t * 2.6) % 1, w = (7.4 + k * 2.2) * far; b.w.scale.set(w * 1.35, w * 0.675, 1); b.w.position.y = 2.6 * far; b.mat.opacity = calm ? 1 : Math.min(1, 3 - k * 2.6); }
      if (b.peep) { const p = b.peep.userData; p.t += dt; const k = b.open ? Math.max(0, 1 - b.open * 5) : popIn(Math.min(1, p.t / 0.45)); b.peep.scale.setScalar(Math.max(0.01, 4.4 * far * k)); b.peep.position.y = (3 + 2.9 * k) * far; }
    }
    while (this.bushes.length > 2 && T.delta(S.u, this.bushes[0].u) < -22) { const b = this.bushes.shift(); this.g.scene.remove(b.root); b.mat.dispose(); if (b.peep) b.peep.material.dispose(); }
  }
  hit(p, at) {
    const { g, R } = this, { S } = g; g.hand(null); g.side(0);
    if (p.kind === 'target') {
      const n = S.collected++; S.missStreak = 0; S.recentWrong = false; p.pair.alive = false; p.pair.pop = 0;
      g.right(at, n, `<img class="pal" alt="" src="${g.thumb(R.who.id)}">`);
      R.bush.open = 0.0001; R.bush.shake = 0; this.leaves(R.bush, 9);
      const from = R.bush.root.position.clone(); from.y = 1.4; g.parade.right(R.who.id, from, R.bush.side);
      if (this.guide) { this.guide = false; g.guideDone(); }
      this.i++; const last = S.collected >= S.need;
      this.say(last ? [R.who.say, g.praise(), g.track().lines.gate] : this.i % 2 ? [R.who.say] : [R.who.say, g.praise()], { gap: 300 });
      if (last) this.phase = 'done'; else this.next(118);
    } else {
      // the guided first round costs nothing
      if (!this.guide) S.wrong++; S.recentWrong = true; S.missStreak++; p.pair.handled = true; g.wrong(p, at);
      R.bush.shake = 0.5; this.say([p.letter.say]); this.next(112);
    }
    p.pop = 0;
  }

  // ---- the end: the call, then the name with its first letter; everything through one queue ----
  tell(praise) {
    const { Sound, Voice, S } = this.g, A = this.lv, my = S.stageT = (S.stageT || 0) + 1, on = () => S.stageT === my && S.mode === 'celebrate'; Voice.stop();
    Sound.animalCall(A.id, 0.9, on).then(d => setTimeout(() => { if (on()) Voice.say([A.sound || A.say].concat(praise ? [praise] : []), { gap: 450 }); }, d * 1000 + 150));
  }
  // the gate's board and the end card: the star animal, its first letter, its name
  signTexture() {
    const A = this.lv, fc = face(A.id, this.g.thumb), t = canvasTexture(512, 384, () => {}), draw = () => {
      const g = t.image.getContext('2d'); g.fillStyle = '#fffdf0'; roundRect(g, 8, 8, 496, 368, 48); g.fill(); g.lineWidth = 14; g.strokeStyle = '#ff4d6d'; roundRect(g, 14, 14, 484, 356, 42); g.stroke();
      drawFace(g, fc, 256, 156, 122, 0xffd23f); drawWord(g, A.word, 256, 322, A.word.length > 6 ? 62 : 78, '#3a2a7a', A.ch ? '#ff4d6d' : null, null, 0); t.needsUpdate = true; };
    draw(); if (!fc.ok) fc.wait.push(draw); t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; return t;      // the board is seen from its back
  }
  card(cv) {
    const A = this.lv, fc = face(A.id, this.g.thumb), draw = () => {
      const g = cv.getContext('2d'), cx = cv.width / 2, x = A.ch ? cx - 92 : cx, en = this.g.track().lang === 'en'; g.clearRect(0, 0, cv.width, cv.height);
      drawFace(g, fc, x, 146, 134, 0xffd23f);
      if (A.ch) { const X = cx + 158, Y = 158; g.fillStyle = INK; g.beginPath(); g.arc(X, Y, 92, 0, TAU); g.fill(); g.fillStyle = '#ff4d6d'; g.beginPath(); g.arc(X, Y, 86, 0, TAU); g.fill(); g.direction = en ? 'ltr' : 'rtl'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${en ? 104 : 132}px ${FONT}, sans-serif`; g.fillStyle = '#fff'; g.fillText(en ? A.ch + A.ch.toLowerCase() : A.ch, X, Y + (en ? 12 : 18)); }
      drawWord(g, A.word, cx, 350, A.word.length > 6 ? 82 : 108, '#2b1b6b', A.ch ? '#ff4d6d' : null, null, 0); };
    draw(); if (!fc.ok) { const run = this.run; fc.wait.push(() => { if (run === this.run) draw(); }); }
  }
}
