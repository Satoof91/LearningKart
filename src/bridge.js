// «ابنِ الجسر» / Build the bridge: the maths game in 3D (levels: src/bridgedata.js).
// A side view of the road over a river. The child taps a number, that many planks fly into the gaps, and the kart
// drives over them to the friend who waits on the other side; the friend then runs along behind the kart.
//  - its own scene, drawn by the game's renderer, thrown away on leaving (like src/zoo.js)
//  - everything runs on the scene's own clock (this.wait), so a phone that sleeps or is slow does not lose its place
//  - s = way along the road from the edge of the river, in units; x = dir * s (Arabic drives from right to left)
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { makeRunner } from './models.js';
import { Batch, PROPS, Confetti, blobTex, makeStar, rng } from './world.js';
import { buildSky, buildHills, buildClouds } from './sky.js';
import { LOOK, worldTheme } from './theme.js';
import { cel, inkMaterial, smoothNormals } from './toon.js';
import { canvasTexture, FONT } from './text.js';
import { calmOn } from './parade.js';
import { bridgeLevel } from './bridgedata.js';
import { mathQuestion, MATH_WORDS } from './data.js';
import { mulQuestion, divQuestion, MUL_WORDS, numSay } from './mult.js';
import { BRIDGE_SAY } from './mathvoice.js';

export const $ = id => document.getElementById(id), TAU = Math.PI * 2;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
export const ease = k => k * k * (3 - 2 * k), pop = k => (k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2));
const HALF = 2.7, WATER = -4.6, ISLE = 3.4, MAXP = 130;                  // half width of the road, height of the water, width of an island, most planks
export const COLORS = [0xffa62b, 0x4aa8f5, 0xff6b8b, 0x5cc45a, 0xa06cf0, 0xffd23f, 0x35c4b5, 0xf0701a], WOOD = 0xc98b52;
export const FRIENDS = ['lion', 'elephant', 'monkey', 'bear', 'fox', 'sheep', 'cat', 'dog', 'giraffe', 'zebra', 'tiger', 'duck', 'horse', 'camel', 'frog', 'hen'];
export const GROUND = {
  meadow: { top: 0x92da66, lip: 0x74c451, rock: 0xc9986a, dark: 0xa9764c, water: 0x4fbcf2, deep: 0x3aa3e2, foam: 0xe4f8ff, tree: (b, x, z, s, k) => (k % 3 ? PROPS.roundTree(b, x, z, s, k % 2 ? 0x5fc24a : 0x7acb55) : PROPS.pine(b, x, z, s)) },
  snow: { top: 0xf3f8ff, lip: 0xcfe0f5, rock: 0x9fb2d6, dark: 0x7f93bd, water: 0x6fc3ee, deep: 0x4fa5dc, foam: 0xffffff, tree: (b, x, z, s) => PROPS.pine(b, x, z, s, 0x3a9468, true) },
  sunset: { top: 0xf4b56a, lip: 0xe2954f, rock: 0xb86f6a, dark: 0x965257, water: 0x8a7be0, deep: 0x6f5fc8, foam: 0xffe0d0, tree: (b, x, z, s, k) => (k % 2 ? PROPS.palm(b, x, z, s) : PROPS.roundTree(b, x, z, s, k % 3 ? 0xff94bd : 0xf0709f)) }
};
let GEO = null;
export const geo = () => GEO || (GEO = { box: new RoundedBoxGeometry(1, 1, 1, 2, 0.1), slab: new THREE.BoxGeometry(1, 1, 1), ball: new THREE.SphereGeometry(1, 14, 10), cyl: new THREE.CylinderGeometry(1, 1.12, 1, 16), knoll: new THREE.SphereGeometry(1, 22, 8, 0, TAU, 0, Math.PI / 2) });
// where a missing plank belongs: a dashed box
let MARK = null;
export const markTex = () => MARK || (MARK = canvasTexture(128, 192, (g, w, h) => { g.lineWidth = 11; g.lineCap = 'round'; g.setLineDash([22, 20]); g.fillStyle = 'rgba(255,255,255,.34)'; g.strokeStyle = '#fff'; g.beginPath(); g.roundRect(10, 10, w - 20, h - 20, 20); g.fill(); g.stroke(); }));
const signs = new Map();
// a wooden board with a number
export function signTex(text, hot) {
  const key = text + hot; if (signs.has(key)) return signs.get(key);
  const t = canvasTexture(256, 208, (g, w, h) => {
    g.lineWidth = 12; g.strokeStyle = '#1c1216'; g.lineJoin = 'round'; g.fillStyle = '#b97a4a'; g.beginPath(); g.roundRect(10, 18, w - 20, h - 28, 38); g.fill(); g.stroke();
    g.fillStyle = hot ? '#ffd23f' : '#fff3dc'; g.beginPath(); g.roundRect(10, 10, w - 20, h - 40, 38); g.fill(); g.stroke();
    g.fillStyle = '#1c1216'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${text.length > 2 ? 104 : 136}px ${FONT}, sans-serif`; g.fillText(text, w / 2, h / 2 - 2);
  });
  signs.set(key, t); return t;
}

export class Bridge {
  // g: { renderer, S, TR(), ui(), Sound, Voice, haptic, makeKart(), showScreen, boardEnd, boardCheer, toMap, seen(), guide }
  constructor(g) { this.g = g; this.on = false; this.run = 0; this.waits = []; this.wire(); }
  wire() {
    $('brback').addEventListener('click', () => { this.g.Sound.click(); this.g.toMap(); });
    $('brans').addEventListener('click', e => { const b = e.target.closest('[data-n]'); if (b) this.tap(+b.dataset.n, b); });
    $('brguide').addEventListener('click', () => { if (!this.on || this.busy || this.done) return; this.g.Sound.init(); this.g.Sound.click(); this.marks(true); this.hint(); });
  }
  get R() { return this.lv.rounds[this.round]; }
  D(n) { return this.g.TR().digits(n); }
  say(n) { return numSay(this.g.TR().lang, n); }

  // ---------- open and close ----------
  open(index) {
    this.close(); const { S } = this.g; this.on = true; this.run++; this.t = 0; this.waits = [];
    this.lv = bridgeLevel(index); this.round = 0; this.errs = 0; this.assisted = 0; this.streak = 0; this.done = false; this.busy = true; this.lastPraise = -1;
    this.dir = this.g.TR().lang === 'ar' ? -1 : 1; this.theme = worldTheme('bridge', index); this.G = GROUND[this.theme];
    const scene = this.scene = new THREE.Scene(), W = LOOK[this.theme]; scene.fog = new THREE.Fog(W.fog[0], 260, 700); this.cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 1, 2000); this.at = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.v = new THREE.Vector3();
    buildSky(scene, W); this.sky = new THREE.Group(); const dome = scene.children[0]; dome.rotation.y = 2.5; this.sky.add(dome); const hills = buildHills(scene, rng(77 + index), W); this.clouds = buildClouds(scene, rng(31), W); hills.renderOrder = -4; hills.position.y = -14; this.sky.add(hills, this.clouds); scene.add(this.sky);
    this.kart = this.g.makeKart(); scene.add(this.kart.root); this.k = { s: -9, v: 0, y: 0, pitch: 0, roll: 0, boost: 0 };
    this.fx = new Confetti(scene, 160); this.world = null;
    // the planks: one draw call for the paint, one for the ink
    const pg = smoothNormals(geo().box.clone()); this.planks = []; this.o = new THREE.Object3D(); this.c = new THREE.Color();
    const inst = mat => { const m = new THREE.InstancedMesh(pg, mat, MAXP); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.pm = inst(cel(0xffffff, { shade: W.cel || null })); this.pi = inst(inkMaterial(0.03, 0.14));
    this.mm = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: markTex(), transparent: true, depthWrite: false }), MAXP); this.mm.frustumCulled = false; this.mm.count = 0; scene.add(this.mm);
    this.shade = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), 12); this.shade.frustumCulled = false; this.shade.count = 0; scene.add(this.shade);
    // five friends to fetch, never the same twice; the co-pilot is already with us
    const pilot = S.pilot || ''; const pool = FRIENDS.filter(id => id !== pilot).sort(() => Math.random() - 0.5); this.queue = this.lv.rounds.map((_, i) => pool[i % pool.length]); this.crew = []; this.friend = null; this.swim = this.actor('duck', 1.7);
    $('brprog').innerHTML = ''; this.startRound(true);
  }
  close() {
    if (!this.on) return; this.on = false; this.run++; this.waits = []; this.g.Voice.stop(); this.g.Sound.engineHum(0, false);
    for (const a of [...this.crew, this.friend, this.swim]) if (a) this.free(a);
    this.crew = []; this.friend = this.swim = null; this.scene.remove(this.kart.root); this.g.dropKart(this.kart); this.clearWorld();
    for (const m of [this.pm, this.pi, this.mm, this.shade]) { m.geometry.dispose(); m.dispose(); } this.mm.material.dispose(); this.shade.material.dispose();
    this.scene.traverse(o => { if (o.geometry && !o.isSprite) o.geometry.dispose(); const m = o.material; if (m && !m.userData.paint && !m.userData.shared && !o.userData.ink) m.dispose(); });
    if (this.clouds.children[0] && this.clouds.children[0].material.map) this.clouds.children[0].material.map.dispose();
    this.scene.clear(); this.scene = this.cam = this.kart = this.fx = this.clouds = this.sky = null; this.planks = []; this.stars = [];
  }
  // the scene's own clock
  wait(sec) { return new Promise(res => this.waits.push({ t: this.t + sec, res })); }
  live(run) { return this.on && run === this.run; }

  // ---------- the river ----------
  actor(id, tall) { const a = makeRunner(id), k = tall / a.height; a.root.traverse(o => { o.castShadow = false; }); a.root.scale.setScalar(k); this.scene.add(a.root); return { id, a, k, h: tall, s: 0, z: 0, y: 0, v: 0, c: Math.random(), ry: 0, joy: 0, sad: 0, born: 1 }; }
  free(r) { this.scene.remove(r.a.root); r.a.free(); r.a.root.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); }
  clearWorld() {
    if (!this.world) return; this.scene.remove(this.world); this.world.traverse(o => { if (o.isSprite) o.material.dispose(); else if (o.geometry && !o.userData.keep) { o.geometry.dispose(); if (o.material.isMeshBasicMaterial && !o.material.userData.paint && !o.userData.ink) o.material.dispose(); } }); this.world = null; this.stars = [];
  }
  build() {
    const R = this.R, G = this.G, g = geo(), d = this.dir, W = this.world = new THREE.Group(), n = R.spans.reduce((q, p) => q + p.len, 0);
    this.scene.add(W); const U = this.U = n <= 12 ? 2.5 : n <= 24 ? 2.1 : 1.75;           // a plank is narrower on a long bridge
    // the gaps and the islands between them
    let s = 0; this.gaps = []; this.cells = [];
    R.spans.forEach((p, i) => { if (i) s += ISLE; const q = { s0: s, s1: s + p.len * U, len: p.len, i }; for (let k = 0; k < p.len; k++) this.cells.push({ s: s + (k + 0.5) * U, gap: i, pre: k < p.pre, full: false }); s = q.s1; this.gaps.push(q); });
    this.end = s; const b = new Batch(), shade = LOOK[this.theme].cel || null, r = rng(this.round * 13 + n);
    const land = (a, z) => {                                                         // a piece of land from s = a to z, with its cliff
      const w = z - a, x = d * (a + z) / 2, deep = w < 10 ? 7.5 : 22, zc = w < 10 ? 0 : -6.4;
      b.add(g.box, G.rock, x, -3.6, zc, 0, 0, 0, w - 0.3, 6.4, deep - 0.4); b.add(g.box, G.top, x, -0.42, zc, 0, 0, 0, w, 0.95, deep);
      for (let k = 0; k < Math.min(22, w / 1.6); k++) { const q = a + (k + 0.5) * w / Math.min(22, w / 1.6); b.dab(g.ball, G.lip, d * q, -0.82, zc + deep / 2 - 0.02, 0, 0, 0, 0.95, 0.42 + (k % 3) * 0.16, 0.12); if (k % 2) b.dab(g.ball, G.dark, d * q, -2.3 - (k % 3) * 0.6, zc + deep / 2 - 0.2, 0, 0, 0, 0.7, 0.26, 0.1); }
      b.dab(g.slab, 0x6f7086, x, 0.06, 0, 0, 0, 0, w + 0.04, 0.05, HALF * 2 - 0.5); for (const e of [-1, 1]) { const m = Math.max(1, Math.round(w / 1.6)); for (let k = 0; k < m; k++) b.add(g.slab, k % 2 ? 0xffffff : 0xff5c5c, d * (a + (k + 0.5) * w / m), 0.12, e * HALF, 0, 0, 0, w / m, 0.24, 0.42); }
    };
    land(-46, 0); land(s, s + 60); this.gaps.slice(1).forEach(q => land(q.s0 - ISLE, q.s0));
    // life on the banks
    for (let k = 0; k < 9; k++) { G.tree(b, d * (-6 - k * 4.4 - r() * 2), -7 - r() * 7, 0.85 + r() * 0.4, k); G.tree(b, d * (s + 8 + k * 4.6 + r() * 2), -7.5 - r() * 6, 0.85 + r() * 0.4, k + 1); }
    if (this.theme === 'meadow') for (let k = 0; k < 6; k++) { PROPS.clump(b, d * (-4 - k * 4), 3.6 + r() * 0.5, 1, COLORS[k % 6]); PROPS.clump(b, d * (s + 5 + k * 4), 3.7 + r() * 0.5, 1, COLORS[(k + 3) % 6]); }
    PROPS.rock(b, d * (s + 13), 3.4, 0.55); PROPS.rock(b, d * -13, 3.5, 0.6);
    // the far shore
    b.far = true; for (let k = -3; k < 9; k++) { const x = d * (s / 2 + (k - 2.5) * 27); b.add(g.knoll, k % 2 ? G.top : G.lip, x, WATER - 0.4, -62 - (k & 1) * 12, 0, 0, 0, 21, 5 + (k * 7 % 4), 11); G.tree(b, x + 5, -60, 1.5, k + 3); G.tree(b, x - 7, -63, 1.8, k + 4); } b.far = false;
    b.build(W, { cast: false, ink: [0.03, 0.13], shade });
    // the water
    const water = new THREE.Mesh(new THREE.PlaneGeometry(900, 260).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: G.water })); water.position.set(d * s / 2, WATER, -40); W.add(water);
    const wv = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.09, 1, 2, 6).rotateZ(Math.PI / 2), new THREE.MeshBasicMaterial({ color: G.foam }), 46), o = this.o; this.waves = { m: wv, p: Array.from({ length: 46 }, () => ({ x: d * (s / 2 + (r() - 0.5) * (s + 70)), z: 12 - r() * 62, w: (1.6 + r() * 2.6) * (1 + s / 60), ph: r() * 9 })) }; wv.frustumCulled = false; W.add(wv);
    // signs over the gaps
    const text = i => { const p = R.spans[i]; return R.per ? (this.g.TR().lang === 'ar' ? '؟' : '?') : R.kind === 'fit' ? (this.g.TR().lang === 'ar' ? '؟' : '?') : this.D(p.len); };
    this.boards = this.gaps.map((q, i) => { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(text(i), false), depthTest: false })); m.position.set(d * (q.s0 + q.s1) / 2, 4, 0); m.renderOrder = 4; W.add(m); return m; });
    this.planks = []; for (const c of this.cells) if (c.pre) { c.full = true; this.planks.push({ c, x: d * c.s, y: 0, z: 0, rx: 0, rz: 0, col: WOOD, t: 9, still: true }); }
    this.stars = []; this.showMarks = R.marks;
  }
  marks(on) { this.showMarks = on; }

  // ---------- a round ----------
  async startRound(first) {
    const run = this.run, R = this.R; this.busy = true; this.wrongNow = 0; this.reset = false; this.clearWorld(); this.build();
    this.k = { s: first ? -24 : -20, v: 0, y: 0, pitch: 0, roll: 0, boost: 0 }; this.goal = -3.6; this.phase = 'arrive'; this.crew.forEach((r, i) => { r.s = this.k.s - 5 - i * 3.4; r.joy = 0; });
    this.friend = this.actor(this.queue[this.round], 4.1); this.friend.s = this.end + 5.2; this.friend.born = 0;
    const el = $('br'); el.classList.remove('ask'); el.classList.toggle('four', !!this.lv.four); this.bar(); this.equation(); this.help();
    $('brans').innerHTML = R.choices.map(n => `<button data-n="${n}">${this.D(n)}</button>`).join('');
    this.camTo('ask', true); if (first) { this.pos.z += 14; this.pos.y += 7; }
    this.g.Sound.whoosh(); await this.wait(calmOn() ? 0.5 : 1.0); if (!this.live(run)) return;
    // the friend calls from the other side
    this.friend.joy = 1.3; await Promise.race([this.g.Sound.animalCall(this.friend.id, 0.7), this.wait(0.4)]); await this.wait(0.9); if (!this.live(run)) return;
    el.classList.add('ask'); this.busy = false;                       // an answer may come before the question is over
    await this.ask(run);
    if (this.live(run) && !this.busy && this.round === 0 && !this.g.seen('guide:bridge')) this.hint();
  }
  bar() { $('brprog').innerHTML = this.lv.rounds.map((_, i) => `<i class="${i < this.round || this.done ? 'on' : i === this.round ? 'now' : ''}"></i>`).join(''); }
  help() { const h = this.g.ui().bhint, R = this.R; this.g.guide.setHelp('brhelp', h[R.kind], false); $('brhelp').dir = this.g.ui().dir; }
  equation(ans) {
    const R = this.R, D = n => `<span class="n">${this.D(n)}</span>`, O = o => `<span class="op">${o}</span>`, Q = `<span class="q${ans != null ? ' done' : ''}" id="brQ">${ans != null ? this.D(ans) : this.g.TR().lang === 'ar' ? '؟' : '?'}</span>`, el = $('breq');
    el.dir = this.g.TR().lang === 'ar' ? 'rtl' : 'ltr';
    el.innerHTML = { fit: () => Q, add: () => D(R.a) + O('+') + D(R.b) + O('=') + Q, sub: () => D(R.a) + O('−') + D(R.b) + O('=') + Q, miss: () => D(R.a) + O('+') + Q + O('=') + D(R.t), mul: () => D(R.a) + O('×') + D(R.b) + O('=') + Q, fact: () => D(R.a) + O('×') + Q + O('=') + D(R.t), div: () => D(R.t) + O('÷') + D(R.a) + O('=') + Q }[R.kind]();
  }
  // the question: the sum where it has a recording, and always what is asked for («how many planks for both gaps?»)
  async ask(run) {
    const R = this.R, { Voice } = this.g, lang = this.g.TR().lang, W = MATH_WORDS.en, list = [];
    const line = R.kind === 'add' || R.kind === 'sub' ? mathQuestion(R.kind, R.a, R.b) : R.kind === 'mul' ? mulQuestion(R.a, R.b) : R.kind === 'div' ? divQuestion(R.t, R.a) : '';
    if (lang === 'ar') { if (line && Voice.hasClip(line)) list.push(line); }
    else list.push(...({ add: [this.say(R.a), W.plus, this.say(R.b), W.equals], sub: [this.say(R.a), W.minus, this.say(R.b), W.equals], mul: [this.say(R.a), MUL_WORDS.en.times, this.say(R.b), W.equals], div: [this.say(R.t), 'divided by', this.say(R.a), W.equals] }[R.kind] || []).filter(t => Voice.hasClip(t)));
    const what = BRIDGE_SAY[lang][R.kind]; if (Voice.hasClip(what)) list.push(what);
    if (list.length && this.live(run) && !this.busy) await Voice.say(list, { gap: 120 });
  }
  hint() { this.g.guide.start('brhelp', this.g.ui().bhint.tap); this.g.guide.handTo($('brans').querySelector(`[data-n="${this.R.ans}"]`)); }

  async tap(n, el) {
    if (!this.on || this.busy || this.done || !el) return; const { Sound, Voice, haptic, guide } = this.g, R = this.R, run = this.run; Sound.init(); haptic('tick'); Voice.stop(); guide.off(); this.help();
    this.busy = true; const right = n === R.ans, box = el.getBoundingClientRect(); el.classList.add('pick'); $('br').classList.remove('ask');
    await this.lay(n, box, run, right); if (!this.live(run)) return;
    if (right) return this.cross(run, el);
    // wrong: the road shows why
    this.errs++; this.wrongNow++; this.streak = 0; const hole = this.cells.find(c => !c.full);
    if (hole) { this.goal = hole.s - this.U / 2 - 2.4; this.phase = 'try'; Sound.engineHum(12, true); this.camTo('hole'); for (let i = 0; i < 90 && this.k.s < this.goal - 0.25; i++) { await this.wait(0.05); if (!this.live(run)) return; } Sound.bump(); this.k.stop = 1; await this.wait(0.35); }
    else await this.wait(0.7);
    if (!this.live(run)) return; Sound.wrong(); this.friend.sad = 1.6; const left = this.cells.filter(c => !c.full).length; this.say2(hole ? 'few' : 'many', R.per ? 0 : hole ? left : n - this.need()); await this.wait(2.2); if (!this.live(run)) return;
    // back, and the planks go
    this.sink(); this.goal = -3.6; this.phase = 'back'; Sound.engineHum(6, true); this.camTo('ask'); await this.wait(1.1); if (!this.live(run)) return; Sound.engineHum(0, false);
    el.classList.remove('pick'); el.classList.add('no');
    if (this.wrongNow >= 2) { if (this.wrongNow === 2) this.assisted++; this.marks(true); await this.countGaps(run); if (!this.live(run)) return; const a = $('brans').querySelector(`[data-n="${R.ans}"]`); if (a) a.classList.add('hint'); }
    this.phase = 'ask'; $('br').classList.add('ask'); this.help(); this.busy = false;
  }
  need() { return this.cells.filter(c => !c.pre).length; }
  // «one plank is missing» / «two too many»: on the sign above the answers
  say2(k, n) { const t = this.g.ui().bhint[k], num = this.g.ui().dir === 'rtl' ? String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]) : String(n); this.g.guide.setHelp('brhelp', t(n, num), true); const B = BRIDGE_SAY[this.g.TR().lang], v = B[k + n] || B[k]; if (this.g.Voice.hasClip(v)) this.g.Voice.say(v); }
  // the planks fly out of the number the child tapped and land one by one, counted aloud while the count is short
  async lay(n, box, run, right) {
    const R = this.R, { Sound, Voice } = this.g, from = this.ray(box.left + box.width / 2, box.top), gaps = this.gaps.length, list = [];
    const put = (c, gap) => list.push({ c, gap, x: from.x, y: from.y, z: from.z, x0: from.x, y0: from.y, z0: from.z, rx: 0, rz: (Math.random() - 0.5) * 2, t: 0, dur: 0.55, col: COLORS[(R.per || gaps > 2 ? gap : gaps === 2 ? gap : 0) % COLORS.length], extra: !c });
    if (R.per) for (let i = 0; i < gaps; i++) { const free = this.cells.filter(c => c.gap === i); for (let k = 0; k < n; k++) put(free[k], i); }
    else { const free = this.cells.filter(c => !c.pre); for (let k = 0; k < n; k++) put(free[k], free[k] ? free[k].gap : gaps - 1); }
    this.phase = 'lay'; this.camTo('lay');
    const slow = !R.per && gaps <= 2 && n <= 10, whole = gaps > 2 || R.per; let sum = 0, gap = -1, cnt = 0;
    for (const p of list) {
      if (this.planks.length >= MAXP) break;
      if (whole && p.gap !== gap) { if (gap >= 0) await this.wait(right ? (sum > 10 ? 0.95 : 0.6) : 0.12); if (!this.live(run)) return; gap = p.gap; }
      if (!p.c) { const g0 = this.gaps[p.gap]; p.ex = (g0.s0 + g0.s1) / 2 + (Math.random() - 0.5) * 3; p.ez = 5.5 + Math.random() * 2; }
      this.planks.push(p); if (p.c) p.c.full = true; sum++; cnt++;
      const i = cnt; p.land = () => { Sound.tone(300 * Math.pow(2, Math.min(i, 24) / 14), 0.09, { type: 'triangle', vol: 0.13 }); Sound.noiseHit(0.05, { vol: 0.09, freq: 900 }); };
      // counting in jumps: the total of the gaps so far, on the sign and in the voice
      if (whole && right && p.c && this.cells.filter(c => c.gap === p.gap).every(c => c.full)) { const tot = sum, B = this.boards[p.gap]; p.land2 = () => { B.material.map = signTex(this.D(tot), true); B.material.needsUpdate = true; B.userData.pop = 1; Voice.say(this.say(tot)); }; }
      if (slow) { const m = sum; p.land2 = () => { if (right || m < n) Voice.say(this.say(m)); }; await this.wait(0.82); } else await this.wait(whole ? 0.05 : 0.11);
      if (!this.live(run)) return;
    }
    await this.wait(0.75);
  }
  sink() { for (const p of this.planks) if (!p.still && !p.gone) { p.gone = 0.001 + Math.random() * 0.2; if (p.c) p.c.full = p.c.pre; } this.g.Sound.noiseHit(0.5, { vol: 0.14, freq: 700, q: 0.5 }); }
  // the marks light up one after the other while they are counted
  async countGaps(run) {
    const list = this.cells.filter(c => !c.pre), R = this.R, by = this.gaps.length > 2 || R.per || list.length > 12; this.phase = 'count';
    if (by) { let tot = 0; for (const q of this.gaps) { const m = list.filter(c => c.gap === q.i); m.forEach(c => { c.lit = 1; }); tot += m.length; this.g.Sound.count(q.i); await Promise.all([this.g.Voice.say(this.say(R.per ? m.length : tot)), this.wait(0.8)]); if (!this.live(run)) return; } }
    else for (let i = 0; i < list.length; i++) { list[i].lit = 1; this.g.Sound.count(i); await Promise.all([this.g.Voice.say(this.say(i + 1)), this.wait(0.45)]); if (!this.live(run)) return; }
    await this.wait(0.3); this.cells.forEach(c => { c.lit = 0; });
  }
  async cross(run, el) {
    const { Sound, Voice, haptic, guide, boardCheer } = this.g, R = this.R, clean = !this.wrongNow; if (this.round === 0) guide.done('bridge');
    this.equation(R.ans); $('brQ').classList.add('win'); guide.setHelp('brhelp', '', false); Sound.collect(this.round); haptic('tick'); if (clean) this.streak++; if (el) el.classList.add('ok');
    // stars to drive through, only when the bridge was right at the first try
    if (clean) this.gaps.forEach((q, i) => { if (i % Math.ceil(this.gaps.length / 6)) return; const m = makeStar(), h = new THREE.Group(); h.add(m); m.userData.keep = true; m.scale.setScalar(1.15); h.position.set(this.dir * (q.s0 + q.s1) / 2, 3.2, 0); h.userData = { s: (q.s0 + q.s1) / 2, born: 0 }; this.world.add(h); this.stars.push(h); });
    this.boards.forEach(b => { b.userData.out = true; });
    this.phase = 'cross'; this.k.fast = clean && this.streak > 1; this.goal = this.end + 1.6; this.camTo('drive'); Sound.boost(); Sound.engineHum(18, true);
    // every gap that is driven over says where the count is now («٤، ٨، ١٢»)
    let g0 = 0; const jump = this.gaps.length > 2 && !R.per;
    for (let i = 0; i < 700 && this.k.s < this.goal - 0.4; i++) { await this.wait(0.05); if (!this.live(run)) return; if (jump) while (g0 < this.gaps.length && this.k.s > (this.gaps[g0].s0 + this.gaps[g0].s1) / 2) { g0++; Sound.count(g0); } }
    Sound.engineHum(0, false); this.phase = 'hug'; this.camTo('hug'); this.kart.cheer(); this.friend.joy = 2.6; Sound.fanfare(); haptic('win'); if (!calmOn()) this.fx.burst(this.v.set(this.dir * (this.end + 5), 4, 0), 44, 11);
    await Voice.say(this.say(R.ans)); if (!this.live(run)) return;
    await Promise.all([boardCheer($('brQ'), 'brcheer', this), this.wait(1.7)]); if (!this.live(run)) return;
    this.friend.gone = false; this.crew.push(this.friend); this.friend = null; this.round++; this.bar();
    if (this.round < this.lv.rounds.length) return this.startRound(false);
    // the last bridge: everybody dances on the far bank
    this.done = true; this.bar(); this.phase = 'party'; this.camTo('party'); await this.wait(0.6); if (!this.live(run)) return; this.fx.burst(this.v.set(this.dir * (this.end + 6), 5, 0), 60, 12); await this.wait(2.4); if (!this.live(run)) return;
    this.g.boardEnd(this.errs, this.assisted);
  }

  // ---------- the camera ----------
  camTo(name, snap) { this.view = name; if (snap) { this.shot(name); this.pos.copy(this.toPos); this.at.copy(this.toAt); } }
  shot(name) {
    const P = this.toPos || (this.toPos = new THREE.Vector3()), A = this.toAt || (this.toAt = new THREE.Vector3()), t = Math.tan(this.cam.fov * Math.PI / 360), asp = this.cam.aspect, d = this.dir, s = this.k.s, wide = (a, b) => (b - a) / 2 / (t * asp);
    if (name === 'ask' || name === 'lay') { const a = -8.5, b = this.end + 8.5, D = Math.max(wide(a, b), 21), m = (a + b) / 2; A.set(d * m, name === 'lay' ? 0.4 : 0.1, 0); P.set(d * m, D * 0.27 + 1.5, D * 0.98); }
    else if (name === 'hole') { A.set(d * (s + 3), 1.2, 0); P.set(d * (s + 6), 6.2, 21); }
    else if (name === 'drive') { A.set(d * (s + 3.4), 1.9, 0); P.set(d * (s + 9.5), 6.4, 18.5); }
    else if (name === 'hug') { A.set(d * (this.end + 3.2), 2.0, 0); P.set(d * (this.end + 6.4), 5, 17); }
    else { const m = this.end - 1.5; A.set(d * m, 2.2, 0); P.set(d * (m + 5), 6.4, 23); }
    if (asp < 1.6 && name !== 'ask' && name !== 'lay') P.z *= 1.25;
  }
  ray(x, y) { const v = this.v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position).normalize(), k = this.cam.position.z * 0.55 / Math.max(0.2, -v.z); return { x: this.cam.position.x + v.x * k, y: this.cam.position.y + v.y * k, z: this.cam.position.z + v.z * k }; }

  // ---------- every frame ----------
  frame(dt) {
    if (!this.on) return; this.t += dt; const calm = calmOn(), cam = this.cam, t = this.t, d = this.dir;
    if (cam.aspect !== innerWidth / innerHeight) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
    const due = this.waits.filter(w => w.t <= t); if (due.length) { this.waits = this.waits.filter(w => w.t > t); due.forEach(w => w.res()); }
    // the kart: rolls to its goal and brakes in time
    const k = this.k, gap = this.goal - k.s, top = this.phase === 'cross' ? (k.fast ? 19 : 14) + Math.min(14, this.end * 0.12) : this.phase === 'arrive' ? 15 : 9; const want = Math.sign(gap) * Math.min(top, Math.sqrt(2 * 13 * Math.abs(gap))); k.v = Math.abs(gap) < 0.05 ? 0 : damp(k.v, want, 6, dt); k.s += k.v * dt; if (Math.sign(this.goal - k.s) !== Math.sign(gap) && Math.abs(gap) < 1) { k.s = this.goal; k.v = 0; }
    // planks give way a little under the wheels; at a hole the nose dips and the kart rocks
    if (k.stop > 0) k.stop = Math.max(0, k.stop - dt * 0.55); const st = k.stop || 0; k.pitch = damp(k.pitch, st > 0 ? 0.12 + Math.sin(t * 9) * 0.07 * st : 0, 9, dt);
    const on = this.cells.find(c => Math.abs(c.s - k.s) < this.U / 2); k.y = damp(k.y, on ? -0.1 + Math.abs(Math.sin(k.s * Math.PI / this.U)) * 0.12 : 0, 14, dt);
    const root = this.kart.root; root.position.set(d * k.s, k.y + 0.05, 0); root.rotation.set(0, d * Math.PI / 2, 0); this.kart.tilt.rotation.x = k.pitch; this.kart.tilt.position.y = calm ? 0 : Math.sin(t * 18) * 0.03 * Math.min(1, Math.abs(k.v) / 8);
    for (const w of this.kart.wheels) w.spin.rotation.x += k.v * dt / w.r;
    const near = this.phase === 'ask' || this.phase === 'hug' || this.phase === 'party'; this.kart.animate(dt, { speed: Math.abs(k.v), wave: near && this.phase !== 'ask', look: near ? -d * 0.75 : null, calm });
    for (const a of [this.kart.pilotAnimal, this.kart.driverAnimal]) if (a) a.update(t, this.phase === 'hug' || this.phase === 'party' ? 'happy' : 'idle', dt);
    if (this.phase === 'cross' && !calm && Math.abs(k.v) > 5 && Math.random() < dt * 22) this.fx.fx.puff({ x: d * (k.s - 2.2), y: 0.5, z: (Math.random() - 0.5) * 2.4 }, 1, 0.8, k.fast ? COLORS[(t * 9 | 0) % 6] : 0xffeecb);
    // the friends behind the kart, the one on the other side, the duck in the river
    this.crew.forEach((r, i) => { const g = this.phase === 'party' ? this.end - 2.4 - i * 3.1 : k.s - 4.9 - i * 3.2; this.walk(r, g, 0, dt, calm); if (this.phase === 'party' || this.phase === 'hug') r.joy = Math.max(r.joy, 0.2); });
    if (this.friend) this.walk(this.friend, this.friend.s, 0, dt, calm, true);
    const D = this.swim, ds = this.end / 2 + Math.sin(t * 0.13 + 1) * (this.end / 2 + 6); D.s = ds; D.a.update(t, 'idle', dt); D.a.root.position.set(d * ds, WATER - 0.35 + Math.sin(t * 2) * 0.08, -13); D.a.root.rotation.y = d * (Math.cos(t * 0.13 + 1) > 0 ? 1 : -1) * 1.35;
    this.drawPlanks(dt, calm); this.drawWater(t); this.drawShade();
    for (const h of this.stars) { const u = h.userData; u.born += dt; h.children[0].rotation.y = t * 3; if (u.got == null && k.s > u.s - 1.5) { u.got = 0; this.g.Sound.star(); this.fx.fx.right({ x: h.position.x, y: h.position.y, z: 1 }, 0, 0, calm); } if (u.got != null) u.got += dt * 5; h.scale.setScalar(Math.max(0.001, pop(Math.min(1, u.born * 3)) * (u.got != null ? 1 - Math.min(1, u.got) : 1))); h.position.y = 3.6 + Math.sin(t * 3 + u.s) * 0.2; }
    // the camera glides; the signs keep a size that can be read from any distance
    this.shot(this.view); const kk = this.view === 'drive' ? 3.4 : 2.6; for (const q of ['x', 'y', 'z']) { this.pos[q] = damp(this.pos[q], this.toPos[q], kk, dt); this.at[q] = damp(this.at[q], this.toAt[q], kk + 0.6, dt); }
    cam.position.copy(this.pos); cam.lookAt(this.at); cam.updateMatrixWorld(); this.sky.position.x = cam.position.x; this.clouds.rotation.y += calm ? 0 : dt * 0.004;
    const px = cam.position.distanceTo(this.at) * Math.tan(cam.fov * Math.PI / 360) * 2; this.boards.forEach((b, i) => { const u = b.userData, q = this.gaps[i], room = (q.s1 - q.s0 + ISLE) * 1.02, w = Math.min(px * 0.135, room); u.pop = Math.max(0, (u.pop || 0) - dt * 2.4); u.k = damp(u.k == null ? 0 : u.k, u.out ? 0 : 1, 8, dt); const z = w * u.k * (1 + Math.sin(u.pop * Math.PI) * 0.3); b.scale.set(Math.max(0.001, z), Math.max(0.001, z * 0.8125), 1); u.up = damp(u.up || 0, this.view === 'hole' ? 3.4 : 0, 5, dt); b.position.y = 1.2 + u.up + w * 0.55 + (calm ? 0 : Math.sin(t * 1.8 + i) * 0.07 * w * 0.3); });
    this.fx.update(dt); this.g.renderer.render(this.scene, cam);
  }
  drawPlanks(dt, calm) {
    const o = this.o, U = this.U, d = this.dir, k = this.k; let n = 0, m = 0;
    for (const p of this.planks) {
      p.t += dt; let x = p.x, y = p.y, z = p.z, rx = 0, rz = 0, w = 1;
      if (!p.still) { const q = Math.min(1, p.t / p.dur), e = ease(q), tx = p.c ? d * p.c.s : d * p.ex, tz = p.c ? 0 : p.ez; x = p.x0 + (tx - p.x0) * e; z = p.z0 + (tz - p.z0) * e; y = p.y0 + (0 - p.y0) * e + Math.sin(q * Math.PI) * 5; rx = (1 - e) * 2.2; rz = p.rz * (1 - e); w = 0.35 + 0.65 * e;
        if (q >= 1 && p.c) { if (!p.down) { p.down = true; if (p.land) p.land(); if (p.land2) p.land2(); } const b = p.t - p.dur; if (b < 0.3 && !calm) y = -Math.sin(b / 0.3 * Math.PI) * 0.28; }
        // one too many: it misses the bridge and splashes into the river
        if (q >= 1 && !p.c) { const f = p.t - p.dur; y = 0 - 13 * f * f; rx = f * 3; rz = p.rz * f * 2; if (y < WATER && !p.wet) { p.wet = true; this.splash(x, z); } if (y < WATER) { y = WATER - 0.1 + Math.sin(this.t * 3 + p.ex) * 0.1; rx = 0.12; rz = 0.1; } } }
      if (p.gone) { p.gone += dt; const f = Math.max(0, p.gone - 0.2); y -= 15 * f * f; rz += f * p.rz * 2; if (y < WATER - 1.4) { if (!p.wet) { p.wet = true; if (Math.random() < 0.4) this.splash(x, 3); } continue; } }
      if (p.c && p.down !== false && Math.abs(p.c.s - k.s) < U * 0.8 && Math.abs(k.v) > 1) y -= 0.12;
      if (n >= MAXP) break; o.position.set(x, y - 0.38, z); o.rotation.set(rx, 0, rz); o.scale.set(U * 0.95 * w, 0.72 * w, (HALF * 2 + 0.7) * w); o.updateMatrix(); this.pm.setMatrixAt(n, o.matrix); this.pi.setMatrixAt(n, o.matrix); this.pm.setColorAt(n, this.c.setHex(p.col)); n++;
    }
    this.pm.count = this.pi.count = n; this.pm.instanceMatrix.needsUpdate = this.pi.instanceMatrix.needsUpdate = true; if (this.pm.instanceColor) this.pm.instanceColor.needsUpdate = true;
    if (this.showMarks) for (const c of this.cells) if (!c.full) { const l = c.lit ? 1.12 : 1; o.position.set(d * c.s, c.lit ? 0.35 : -0.05, 0); o.rotation.set(0, 0, 0); o.scale.set(U * 0.93 * l, 1, (HALF * 2 + 0.4) * l); o.updateMatrix(); this.mm.setMatrixAt(m, o.matrix); this.mm.setColorAt(m++, this.c.setHex(c.lit ? 0xffe14a : 0xffffff)); }
    this.mm.count = m; this.mm.instanceMatrix.needsUpdate = true; if (this.mm.instanceColor) this.mm.instanceColor.needsUpdate = true;
  }
  splash(x, z) { this.g.Sound.noiseHit(0.25, { vol: 0.09, freq: 1500, q: 0.6 }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; this.fx.fx.add({ x: x + Math.cos(a), y: 0.5 + WATER + 4.9, z: z + Math.sin(a), vx: Math.cos(a) * 3, vz: Math.sin(a) * 2, vy: 5, g: 16, cell: 0, life: 0.45, s0: 0.9, s1: 0.3, col: this.G.foam }); } }
  drawWater(t) { const o = this.o, W = this.waves; W.p.forEach((p, i) => { const q = (Math.sin(t * 0.9 + p.ph) + 1) / 2; o.position.set(p.x + Math.sin(t * 0.25 + p.ph) * 1.6, WATER + 0.06, p.z); o.rotation.set(0, 0, 0); o.scale.set(p.w * (0.4 + q * 0.6), 0.5, (1 + q) * (1 + this.end / 50)); o.updateMatrix(); W.m.setMatrixAt(i, o.matrix); }); W.m.instanceMatrix.needsUpdate = true; }
  drawShade() { const o = this.o; let n = 0; for (const r of [...this.crew, this.friend]) if (r && n < 12) { const w = r.h * 0.95 * Math.max(0.5, 1 - r.y * 0.12) * Math.min(1, r.born); o.position.set(r.a.root.position.x, 0.12, r.z); o.rotation.set(0, 0, 0); o.scale.set(w, 1, w * 0.8); o.updateMatrix(); this.shade.setMatrixAt(n++, o.matrix); } this.shade.count = n; this.shade.instanceMatrix.needsUpdate = true; }
  // an animal walks (or runs) to its place behind the kart, or waits and jumps for joy
  walk(r, goal, z, dt, calm, still) {
    const a = r.a, t = this.t, e = goal - r.s, v = still ? 0 : clamp(e * 3.2, -9, 34); r.v = damp(r.v, Math.abs(e) < 0.15 ? 0 : v, 8, dt); r.s += r.v * dt; r.born = Math.min(1, r.born + dt * 2.2); if (r.joy > 0) r.joy -= dt; if (r.sad > 0) r.sad -= dt;
    const m = Math.min(1, Math.abs(r.v) / 3), happy = r.joy > 0 && !calm; a.update(t, happy && m < 0.3 ? 'happy' : 'idle', dt); let y = 0, pitch = 0, roll = 0, sq = 0;
    if (m > 0.08) {
      r.c += dt * (0.8 + Math.min(3, Math.abs(r.v) * 0.17)); const c = r.c * TAU, q = r.c % 1, h = calm ? 0.2 : 1;
      if (a.gait === 'legs') { y = Math.max(0, Math.sin(c)) * 0.4 * m * h; pitch = Math.cos(c) * 0.09 * m; a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + [0, 0.7, 3.1, 3.8][i]) * 0.8 * m; }); }
      else if (a.gait === 'bird') { y = Math.abs(Math.sin(c)) * 0.3 * m * h; roll = Math.sin(c) * 0.12 * m; a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + i * Math.PI) * 0.9 * m; }); if (!calm) a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.5 + Math.sin(c * 2) * 0.4); }); }
      else { y = Math.sin(Math.PI * q) * 0.9 * m * h; sq = ((Math.sin(Math.PI * q) - 0.25) * 0.12 - Math.max(0, 1 - Math.min(q, 1 - q) * 8) * 0.12) * h; pitch = -Math.cos(Math.PI * q) * 0.12 * h; }
      a.inner.position.y = y / r.k; a.inner.rotation.set(pitch, 0, roll); a.inner.scale.set(1 - sq * 0.7, 1 + sq, 1 - sq * 0.7);
    } else { a.legs.forEach(l => { l.rotation.x = damp(l.rotation.x, 0, 10, dt); }); a.inner.rotation.x = 0; a.inner.rotation.z = 0; }
    if (r.sad > 0 && a.head) { a.head.rotation.x += 0.22; a.head.rotation.y = Math.sin(t * 9) * 0.35 * Math.min(1, r.sad); }
    // running: the way they go, the face half to the child; waiting: towards the kart and the child
    const face = still ? -this.dir * 0.62 : m > 0.3 ? this.dir * (r.v > 0 ? 1.25 : -1.25) : this.dir * 0.55; r.ry = damp(r.ry, face, 7, dt); r.y = y; a.root.position.set(this.dir * r.s, 0.08, z); a.root.rotation.y = r.ry; a.root.scale.setScalar(Math.max(0.001, r.k * pop(r.born)));
  }
}
