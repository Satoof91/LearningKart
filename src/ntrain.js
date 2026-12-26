// «قطار الأرقام» / the number train (levels: src/ntraindata.js, plan: docs/NUMBER-TRAIN.md).
// What a number means, before any sum: the child finds a train of n wagons, then builds one behind the kart.
//  - it borrows the bridge's clock, walking animals and camera ray (src/bridge.js), and has a scene of its own
//  - s = way along the track, x = dir * s. The kart is at the front, on the side where the language starts to read, so
//    wagon 1 stands next to it and the count runs with the reading: right to left in Arabic, left to right in English
//  - a mistake is seen, never crossed out: an animal without a wagon, or a wagon without an animal
import { WHY, plain } from './why.js';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batch, PROPS, Confetti, blobTex, rng } from './world.js';
import { buildSky, buildHills, buildClouds } from './sky.js';
import { LOOK, worldTheme } from './theme.js';
import { cel, inkMaterial, smoothNormals } from './toon.js';
import { calmOn } from './parade.js';
import { Bridge, $, clamp, damp, ease, pop, geo, GROUND, FRIENDS, COLORS, signTex, markTex } from './bridge.js';
import { trainLevel } from './ntraindata.js';
import { TRAIN_SAY } from './mathvoice.js';

const PITCH = 2.75, MAXW = 40, WAGON = { w: 2.35, h: 1.15, d: 2.3, y: 1.12 };   // from wagon to wagon; most wagons on the screen; a wagon's tub
const ROWS = { 2: [-5.2, 2.6], 3: [-8.6, -2.6, 3.4] }, YARD = 6.4, STAND = -4.8;         // tracks of the parked trains; the loose wagons; where the animals wait
const HEAD = 3.7;                                                       // from the middle of the kart to the first wagon

let PARTS = null;
// everything of a wagon that is not painted: wheels, hubs, the hook and the dark inside
function wagonParts() {
  if (PARTS) return PARTS; const g = geo(), out = [], put = (q, c, x, y, z, sx, sy, sz, rx = 0) => { const p = q.clone().toNonIndexed(); p.scale(sx, sy, sz); if (rx) p.rotateX(rx); p.translate(x, y, z); const n = p.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); p.setAttribute('color', new THREE.BufferAttribute(a, 3)); for (const q in p.attributes) if (!['position', 'normal', 'color'].includes(q)) p.deleteAttribute(q); out.push(p); };
  for (const x of [-0.68, 0.68]) for (const z of [-1, 1]) { put(g.cyl, 0x2b2233, x, 0.44, z * 1.08, 0.44, 0.24, 0.44, Math.PI / 2); put(g.cyl, 0xfff3dc, x, 0.44, z * 1.2, 0.19, 0.1, 0.19, Math.PI / 2); }
  put(g.slab, 0x57527a, PITCH / 2, 0.72, 0, 0.62, 0.17, 0.2); put(g.slab, 0x4a3a52, 0, WAGON.y + WAGON.h / 2 + 0.012, 0, WAGON.w - 0.42, 0.03, WAGON.d - 0.42);
  return PARTS = mergeGeometries(out);
}

export class NumberTrain extends Bridge {
  wire() {
    $('ntback').addEventListener('click', () => { this.g.Sound.click(); this.g.toMap(); });
    $('nthits').addEventListener('click', e => { const b = e.target.closest('button'); if (b) this.touch(b); });
    $('ntgo').addEventListener('click', () => this.go());
    $('ntq').addEventListener('click', () => { if (this.on && !this.busy && !this.done) { this.g.Sound.init(); this.g.Voice.stop(); this.ask(this.run); } });
    $('ntguide').addEventListener('click', () => { if (!this.on || this.busy || this.done) return; this.g.Sound.init(); this.g.Sound.click(); this.hint(); });
  }
  T(k, n) { const t = TRAIN_SAY[this.g.TR().lang][k]; return n ? t(n) : t; }
  // why it was wrong: the line on the sign (`n`: the number that is wanted) and in the voice
  async why(k, n) { const l = this.g.ui().dir === 'rtl' ? 'ar' : 'en', t = WHY[this.g.TR().lang][k]; this.note(plain(WHY[l][k]) + (n ? ' ' + this.D(n) : ''), true); await Promise.all([this.speak(t, ...(n ? [this.say(n)] : [])), this.wait(2.2)]); }
  // recorded lines only: a line that has no clip yet is left out
  async speak(...lines) { const list = lines.filter(t => this.g.Voice.hasClip(t)); if (list.length) await this.g.Voice.say(list, { gap: 160 }); }

  // ---------- open and close ----------
  open(index) {
    this.close(); this.on = true; this.run++; this.t = 0; this.waits = [];
    this.lv = trainLevel(index); this.round = 0; this.errs = 0; this.assisted = 0; this.done = false; this.busy = true; this.lastPraise = -1;
    this.dir = this.g.TR().lang === 'ar' ? 1 : -1; this.theme = worldTheme('ntrain', index); this.G = GROUND[this.theme]; this.see = this.lv.kind === 'see';
    const scene = this.scene = new THREE.Scene(), W = LOOK[this.theme]; scene.fog = new THREE.Fog(W.fog[0], 260, 700); this.cam = new THREE.PerspectiveCamera(34, innerWidth / innerHeight, 1, 2000); this.at = new THREE.Vector3(); this.pos = new THREE.Vector3(); this.v = new THREE.Vector3(); this.toPos = new THREE.Vector3(); this.toAt = new THREE.Vector3();
    buildSky(scene, W); this.sky = new THREE.Group(); const dome = scene.children[0]; dome.rotation.y = 2.5; this.sky.add(dome); const hills = buildHills(scene, rng(51 + index), W); this.clouds = buildClouds(scene, rng(31), W); hills.renderOrder = -4; hills.position.y = -14; this.sky.add(hills, this.clouds); scene.add(this.sky);
    this.kart = this.g.makeKart(); scene.add(this.kart.root); this.k = { s: -30, z: 0, v: 0, goal: -30, gz: 0 }; this.fx = new Confetti(scene, 160); this.o = new THREE.Object3D(); this.c = new THREE.Color();
    const inst = (q, mat, n = MAXW) => { const m = new THREE.InstancedMesh(q, mat, n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; }, shade = W.cel || null;
    const tub = smoothNormals(geo().box.clone()), flat = () => new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.tm = inst(tub, cel(0xffffff, { shade })); this.ti = inst(tub, inkMaterial(0.03, 0.14)); this.pm = inst(wagonParts().clone(), cel(0xffffff, { vertexColors: true, shade }));
    this.mm = inst(flat(), new THREE.MeshBasicMaterial({ map: markTex(), transparent: true, depthWrite: false }), 12); this.shade = inst(flat(), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), 64);
    this.sign = new THREE.Sprite(new THREE.SpriteMaterial({ map: signTex(this.D(1), true), depthTest: false })); this.sign.renderOrder = 5; this.sign.visible = false; scene.add(this.sign); this.signK = 0; this.signOn = null;
    // one kind of animal rides in a round, never the co-pilot
    const pool = FRIENDS.filter(id => id !== (this.g.S.pilot || '')).sort(() => Math.random() - 0.5); this.queue = this.lv.rounds.map((_, i) => pool[i % pool.length]); this.riders = []; this.trains = []; this.marksN = 0;
    this.land(index); this.startRound(true);
  }
  close() {
    if (!this.on) return; this.on = false; this.run++; this.waits = []; this.g.Voice.stop(); this.g.Sound.engineHum(0, false); $('nthits').innerHTML = '';
    for (const r of this.riders) this.free(r); this.riders = []; this.trains = [];
    this.scene.remove(this.kart.root); this.g.dropKart(this.kart); this.clearWorld();
    for (const m of [this.tm, this.ti, this.pm, this.mm, this.shade]) { m.geometry.dispose(); m.dispose(); } this.mm.material.dispose(); this.shade.material.dispose(); this.sign.material.dispose();
    this.scene.traverse(o => { if (o.isSprite) return; if (o.geometry) o.geometry.dispose(); const m = o.material; if (m && !m.userData.paint && !m.userData.shared && !o.userData.ink) m.dispose(); });
    if (this.clouds.children[0] && this.clouds.children[0].material.map) this.clouds.children[0].material.map.dispose();
    this.scene.clear(); this.scene = this.cam = this.kart = this.fx = this.clouds = this.sky = this.sign = null;
  }

  // ---------- the station ----------
  land(index) {
    const G = this.G, g = geo(), d = this.dir, W = this.world = new THREE.Group(), b = new Batch(), r = rng(index * 17 + 5); this.scene.add(W); this.stars = [];
    b.dab(g.slab, G.top, 0, -0.5, -20, 0, 0, 0, 260, 1, 110);
    const track = z => { b.dab(g.slab, 0x6f7086, 0, 0.03, z, 0, 0, 0, 200, 0.05, 3.1); for (let k = -24; k < 24; k++) b.dab(g.slab, k % 2 ? 0xffffff : 0xff5c5c, k * 1.7, 0.07, z + 1.72, 0, 0, 0, 1.7, 0.09, 0.3); };
    const rows = this.see ? ROWS[this.lv.rows] : [0]; rows.forEach(track);
    if (!this.see) {                                                    // the platform where the animals wait, and the mat of the loose wagons
      b.add(g.box, G.rock, -d * 5, 0.05, STAND, 0, 0, 0, 40, 0.7, 2.6); b.dab(g.slab, 0xfff3dc, -d * 5, 0.42, STAND + 1.05, 0, 0, 0, 39.4, 0.05, 0.3);
      b.dab(g.slab, G.lip, -d * 3, 0.03, YARD, 0, 0, 0, 40, 0.05, 3.3);
    }
    const back = rows[0] - 6.5; for (let k = 0; k < 11; k++) G.tree(b, (k - 5) * 7.4 + r() * 3, back - 3 - r() * 8, 1 + r() * 0.5, k);
    for (let k = 0; k < 14; k++) { const x = (k - 6.5) * 5.4 + r() * 2; b.dab(g.ball, G.lip, x, 0.02, back + r() * 2, 0, 0, 0, 1.5, 0.12, 0.6); if (this.theme === 'meadow') PROPS.clump(b, x + 1.5, back + 1.5 + r(), 0.9, COLORS[k % 6]); }
    b.far = true; for (let k = 0; k < 9; k++) b.add(g.knoll, k % 2 ? G.top : G.lip, (k - 4) * 24, -1, -62 - (k & 1) * 10, 0, 0, 0, 20, 7 + (k * 7 % 5), 11); b.far = false;
    if (this.lv.blink) {                                                // the tunnel at the end of the nearest track
      const z = rows[rows.length - 1], m = 11.5, ring = new THREE.TorusGeometry(2.75, 0.46, 8, 18, Math.PI).rotateY(Math.PI / 2);
      b.add(g.knoll, G.rock, d * (m + 7.4), -0.3, z - 0.6, 0, 0, 0, 7.8, 5.4, 4.4); b.add(g.knoll, G.top, d * (m + 8.2), 2.2, z - 1, 0, 0, 0, 6.6, 4.4, 3.7); G.tree(b, d * (m + 9), z - 1.4, 0.62, 1);
      b.dab(g.ball, 0x2b2030, d * (m + 0.55), 0.1, z, 0, 0, 0, 0.7, 2.75, 2.7); b.add(ring, 0xfff3dc, d * m, 0.05, z);
      this.mouth = m;
    }
    b.build(W, { cast: false, ink: [0.03, 0.13], shade: LOOK[this.theme].cel || null });
  }
  // a train: `s` is where its first wagon stands; a wagon keeps its own place `off` behind it
  train(n, s, z, col, mix) {
    const T = { s, z, v: 0, goal: s, top: 13, wagons: [], n }; let off = 0;
    for (let i = 0; i < n; i++) { const k = mix ? mix.size * (mix.odd && i % 2 ? 0.78 : 1) : 1; if (i) off += (PITCH * (k + (T.wagons[i - 1].k)) / 2) * (mix ? mix.gap : 1); T.wagons.push(this.wagon(T, off, mix && mix.many ? COLORS[(i * 2 + n) % COLORS.length] : col, k)); }
    T.len = off; this.trains.push(T); return T;
  }
  wagon(T, off, col, k = 1) { return { T, off, col, k, hop: 0, glow: 0, dim: 0, move: 1, x0: 0, y0: 0, z0: 0, born: 1 }; }
  // a wagon changes places in an arc
  send(w, T, off) { w.x0 = w.x; w.y0 = w.y; w.z0 = w.z; w.T = T; w.off = off; w.move = 0; }
  drop(T) { this.trains = this.trains.filter(q => q !== T); }
  async until(run, f, most = 6) { for (let i = 0; i < most * 20 && !f(); i++) { await this.wait(0.05); if (!this.live(run)) return false; } return this.live(run); }

  // ---------- a round ----------
  async startRound(first) {
    const run = this.run, R = this.R, el = $('nt'); this.busy = true; this.wrongNow = 0; this.gap = null; this.signOn = null; this.sign.visible = false; this.signK = 0; this.marksN = 0; this.trains = []; for (const r of this.riders) this.free(r); this.riders = [];
    el.classList.remove('ask', 'some'); el.classList.toggle('see', this.see); $('nthits').innerHTML = ''; this.bar(); this.card(this.lv.digit || !this.g.Voice.enabled); this.note(''); this.view = this.see ? 'see' : 'yard'; if (first) { this.shot(this.view); this.pos.copy(this.toPos); this.at.copy(this.toAt); this.pos.z += 12; this.pos.y += 7; }
    if (this.see) await this.seeRound(run, R); else await this.buildRound(run, R);
  }
  bar() { $('ntprog').innerHTML = this.lv.rounds.map((_, i) => `<i class="${i < this.round || this.done ? 'on' : i === this.round ? 'now' : ''}"></i>`).join(''); }
  // the card at the top: an ear (hear the number again), then the numeral
  card(show, win) { const q = $('ntq'); q.innerHTML = show ? `<b>${this.D(this.R.n)}</b>` : this.g.ear; q.classList.toggle('win', !!win); }
  note(t, on) { this.g.guide.setHelp('nthelp', t, !!on); $('nthelp').dir = this.g.ui().dir; }
  get L() { return this.g.ui().nthint; }
  async ask(run) { const n = this.R.n, blink = this.lv.blink; await this.speak(...(blink ? [this.T('same')] : this.see ? [this.say(n), this.T('which', n)] : [this.say(n), this.T('build', n)])); return this.live(run); }
  hint() {
    const { guide } = this.g; this.place(); if (this.see) { guide.start('nthelp', this.L.see); guide.handTo($('nthits').querySelector(`[data-n="${this.R.n}"]`)); return; }
    const full = this.T0.wagons.length >= this.R.n; guide.start('nthelp', full ? this.L.go : this.L.tap); guide.handTo(full ? $('ntgo') : $('nthits').querySelector('.loose')); this.speak(this.T(full ? 'go' : 'tap'));
  }
  // a train says how many it is: the name first, then one wagon after the other
  async tell(run, T, name = true) {
    if (name) { await Promise.all([this.speak(this.say(T.wagons.length)), this.wait(0.7)]); if (!this.live(run)) return false; await this.wait(0.15); }
    for (let i = 0; i < T.wagons.length; i++) { T.wagons[i].hop = 1; this.g.Sound.count(i); await Promise.all([this.speak(this.say(i + 1)), this.wait(0.72)]); if (!this.live(run)) return false; }
    return true;
  }

  // ---------- step 1: see it ----------
  mixOf(i) { return this.lv.mix ? { size: [1.12, 0.8, 0.95][(i + this.round) % 3], gap: [1, 1.35, 1.15][(i + this.round * 2) % 3], many: i % 2 === this.round % 2, odd: (i + this.round) % 3 === 2 } : null; }
  async seeRound(run, R) {
    const { Sound } = this.g, zs = ROWS[this.lv.rows], col = i => COLORS[(this.round + i * (this.lv.mix ? 2 : 0)) % COLORS.length]; Object.assign(this.k, { s: 40, v: 0, z: zs[this.lv.rows - 2] }); this.k.goal = 40; this.k.gz = this.k.z; this.phase = 'show';
    const near = zs[zs.length - 1];
    if (R.teach) {                                                      // such a train comes by, is named and counted
      const T = this.train(R.n, -16, zs[zs.length - 1], col(0)); T.goal = T.len / 2; Sound.whoosh(); if (!await this.until(run, () => Math.abs(T.s - T.goal) < 0.2)) return;
      if (!await this.tell(run, T)) return; this.signFor(T, R.n); await this.speak(this.T('is', R.n)); await this.wait(0.5); if (!this.live(run)) return; this.signOn = null; T.goal = 60; T.top = 26; await this.wait(0.9); if (!this.live(run)) return; this.drop(T);
    }
    if (this.lv.blink) {
      this.note(this.L.look); await Promise.all([this.speak(this.T('look')), this.wait(0.8)]); if (!this.live(run)) return; if (!await this.passBy(run, near)) return;
    }
    this.phase = 'in'; Sound.whoosh(); this.rows = R.rows.map((n, i) => { const T = this.train(n, -20 - i * 2, zs[i], col(i), this.mixOf(i)); T.goal = 6.2 - (i * 7 + this.round * 3) % 4; T.top = 24; return T; });
    this.k.goal = 13; if (!await this.until(run, () => this.rows.every(T => Math.abs(T.s - T.goal) < 0.3))) return;
    $('nthits').innerHTML = this.rows.map((T, i) => `<button class="row" data-i="${i}" data-n="${T.n}" aria-label="${T.n}"></button>`).join('');
    this.note(this.lv.blink ? this.L.same : this.L.which(R.n, this.D(R.n), this.lv.digit || !this.g.Voice.enabled)); $('nt').classList.add('ask'); this.busy = false; await this.ask(run);
    if (this.live(run) && !this.busy && this.round === 0 && !this.g.seen('guide:ntrain')) this.hint();
  }
  // the train runs along the nearest track into the tunnel; it can be seen whole for about a second and a half
  async passBy(run, z) { const T = this.train(this.R.n, -20, z, COLORS[(this.round + 3) % COLORS.length]); T.goal = 60; T.top = 12.5; T.v = 12.5; T.hide = this.mouth; this.g.Sound.whoosh(); const ok = await this.until(run, () => T.s - T.len > this.mouth + 1, 8); this.drop(T); if (ok) await this.wait(0.3); return this.live(run); }
  async pickRow(i, b) {
    const T = this.rows[i], R = this.R, run = this.run, { Sound, Voice, haptic, guide } = this.g; if (!T || T.off) return; Sound.init(); haptic('tick'); Voice.stop(); guide.off(); this.busy = true; $('nt').classList.remove('ask'); this.note('');
    if (T.n === R.n) { if (this.round === 0) guide.done('ntrain'); Sound.collect(this.round); return this.win(run, T); }
    // the wrong train says what it is
    this.errs++; this.wrongNow++; Sound.wrong(); if (!await this.tell(run, T, false)) return; this.note(this.L.is(T.n, this.D(T.n))); await Promise.all([this.speak(this.T('is', T.n)), this.wait(0.8)]); if (!this.live(run)) return;
    // compared with the number that is wanted: the extra wagons light up, or the missing places are drawn
    const more = T.n > R.n; if (more) T.wagons.slice(R.n).forEach(w => { w.glow = 1; w.hop = 1; }); else this.gap = { T, n: R.n }; await this.why(more ? 'trainMore' : 'trainLess', R.n); if (!this.live(run)) return; T.wagons.forEach(w => { w.glow = 0; }); this.gap = null;
    T.off = true; T.wagons.forEach(w => { w.dim = 1; }); b.classList.add('no');
    if (this.wrongNow === 1 && this.lv.blink) { if (!await this.again(run)) return; }
    if (this.wrongNow >= 2) { if (this.wrongNow === 2) this.assisted++; const A = this.rows.find(q => q.n === R.n); A.wagons.forEach(w => { w.glow = 1; }); await this.speak(this.T('count')); if (!this.live(run) || !await this.tell(run, A, false)) return; const h = $('nthits').querySelector(`[data-n="${R.n}"]`); if (h) h.classList.add('hint'); }
    this.note(this.lv.blink ? this.L.same : this.L.which(R.n, this.D(R.n), this.lv.digit || !Voice.enabled)); $('nt').classList.add('ask'); this.busy = false; this.ask(run);
  }
  // one more look: the others make room, the train passes again
  async again(run) { const back = this.rows.map(T => T.goal); this.rows.forEach(T => { T.goal = -34; T.top = 30; }); await this.wait(1.1); if (!this.live(run) || !await this.passBy(run, ROWS[this.lv.rows][this.lv.rows - 1])) return false; this.rows.forEach((T, i) => { T.goal = back[i]; }); return this.until(run, () => this.rows.every(T => Math.abs(T.s - T.goal) < 0.3)); }

  // ---------- step 2: how many? ----------
  async buildRound(run, R) {
    const { Sound } = this.g; this.phase = 'arrive'; Object.assign(this.k, { s: -34, z: 0, goal: 9.5, gz: 0 }); Sound.whoosh(); Sound.engineHum(10, true);
    this.T0 = { s: 0, z: 0, v: 0, goal: 0, wagons: [], n: 0, tow: true }; this.trains.push(this.T0);
    this.yard = { s: 0, z: YARD, v: 0, goal: 0, wagons: [], n: 0, still: true }; this.trains.push(this.yard);
    const gap = 2.56, span = (R.loose - 1) * gap, col = this.round; for (let i = 0; i < R.loose; i++) { const w = this.wagon(this.yard, span / 2 - i * gap + 1.4, COLORS[col % COLORS.length]); w.born = -i * 0.12; w.home = w.off; this.yard.wagons.push(w); }
    if (!await this.until(run, () => Math.abs(this.k.goal - this.k.s) < 0.3)) return; Sound.engineHum(0, false);
    this.note(this.L.build(R.n, this.D(R.n), this.lv.digit || !this.g.Voice.enabled)); this.phase = 'ask'; $('nt').classList.add('ask'); this.hits(); this.busy = false; await this.ask(run);
    if (this.live(run) && !this.busy && this.round === 0 && !this.g.seen('guide:ntbuild') && !this.T0.wagons.length) this.hint();
  }
  // a touch area over every loose wagon and every wagon of the train
  hits() { const T = this.T0, Y = this.yard; $('nthits').innerHTML = [...Y.wagons.map((w, i) => `<button class="loose" data-w="${i}" aria-label="+1"></button>`), ...T.wagons.map((w, i) => `<button class="hooked" data-h="${i}" aria-label="−1"></button>`)].join(''); $('nt').classList.toggle('some', T.wagons.length > 0); }
  touch(b) { if (!this.on || this.busy || this.done) return; if (b.dataset.i != null) return this.pickRow(+b.dataset.i, b); if (b.dataset.w != null) return this.hook(this.yard.wagons[+b.dataset.w]); if (b.dataset.h != null) return this.unhook(this.T0.wagons[+b.dataset.h]); }
  hook(w) {
    const { Sound, Voice, haptic, guide } = this.g, T = this.T0; if (!w) return; Sound.init(); haptic('tick'); guide.off(); this.note(this.L.build(this.R.n, this.D(this.R.n), this.lv.digit || !Voice.enabled));
    this.yard.wagons = this.yard.wagons.filter(q => q !== w); T.wagons.push(w); this.send(w, T, (T.wagons.length - 1) * PITCH); const n = T.wagons.length; w.land = () => { Sound.bump(); Sound.count(n - 1); }; Voice.stop(); if (this.lv.aloud) this.speak(this.say(n)); this.hits();
  }
  unhook(w) { const { Sound, Voice, haptic, guide } = this.g, T = this.T0; if (!w) return; Sound.init(); haptic('tick'); guide.off(); Voice.stop(); T.wagons = T.wagons.filter(q => q !== w); T.wagons.forEach((q, i) => { if (q.off !== i * PITCH) this.send(q, T, i * PITCH); }); this.yard.wagons.push(w); this.send(w, this.yard, w.home); Sound.pop(); this.hits(); if (this.lv.aloud && T.wagons.length) this.speak(this.say(T.wagons.length)); }
  async go() {
    if (!this.on || this.busy || this.done || this.see || !this.T0.wagons.length) return; const { Sound, Voice, haptic, guide } = this.g, R = this.R, run = this.run, T = this.T0; Sound.init(); haptic('tick'); Voice.stop(); guide.off(); this.busy = true; $('nt').classList.remove('ask'); $('nthits').innerHTML = ''; this.note('');
    if (this.round === 0) guide.done('ntbuild'); if (!await this.until(run, () => T.wagons.every(w => w.move >= 1), 2)) return;
    // n animals come to the platform and look for a wagon each
    this.view = 'board'; Sound.boost(); const have = T.wagons.length; this.riders = Array.from({ length: R.n }, (_, i) => { const r = this.actor(this.queue[this.round], 2.5); r.s = this.k.s - HEAD - i * PITCH; r.z = STAND; r.born = -i * 0.1; r.y0 = 0.4; return r; });
    await this.wait(0.7 + R.n * 0.1); if (!this.live(run)) return;
    if (have === R.n) return this.win(run, T, true);
    this.errs++; this.wrongNow++; for (let i = 0; i < Math.min(have, R.n); i++) { this.board(this.riders[i], T.wagons[i]); await this.wait(0.42); if (!this.live(run)) return; } await this.wait(0.4); if (!this.live(run)) return;
    const few = have < R.n; Sound.wrong(); if (few) this.riders.slice(have).forEach(r => { r.sad = 2.6; }); else T.wagons.slice(R.n).forEach(w => { w.hop = 1; w.glow = 1; });
    this.note(few ? this.L.few : this.L.many, true); await Promise.all([this.speak(this.T(few ? 'few' : 'many')), this.wait(1.3)]); if (!this.live(run)) return; await this.why(few ? 'noWagon' : 'empty'); if (!this.live(run)) return;
    // the animals get off and the child mends the same train
    this.riders.forEach(r => { r.wagon = null; r.leave = 0.01; }); T.wagons.forEach(w => { w.glow = 0; }); await this.wait(0.6); if (!this.live(run)) return; for (const r of this.riders) this.free(r); this.riders = []; this.view = 'yard';
    if (this.wrongNow >= 2) { if (this.wrongNow === 2) this.assisted++; await this.speak(this.T('count')); if (!this.live(run)) return; for (let i = 0; i < R.n; i++) { this.marksN = i + 1; if (T.wagons[i]) T.wagons[i].hop = 1; Sound.count(i); await Promise.all([this.speak(this.say(i + 1)), this.wait(0.72)]); if (!this.live(run)) return; } }
    this.note(this.L.build(R.n, this.D(R.n), this.lv.digit || !Voice.enabled)); this.phase = 'ask'; $('nt').classList.add('ask'); this.hits(); this.busy = false; this.ask(run);
  }
  board(r, w) { r.x0 = r.a.root.position.x; r.y1 = r.a.root.position.y; r.z0 = r.z; r.wagon = w; r.jump = 0; this.g.Sound.pop(); }

  // ---------- right ----------
  async win(run, T, built) {
    const { Sound, haptic, boardCheer } = this.g, R = this.R; this.phase = 'win'; if (this.rows) this.rows.forEach(q => { if (q !== T) { q.goal = -40; q.top = 26; } }); this.rows = null;
    if (!built) {                                                       // the kart comes to the head of the train, and an animal for every wagon
      this.k.gz = T.z; this.k.goal = Math.max(9.5, T.s + HEAD); this.view = 'board'; this.boardZ = T.z; T.goal = this.k.goal - HEAD; T.top = 8; if (!await this.until(run, () => Math.abs(T.s - T.goal) < 0.25 && Math.abs(this.k.gz - this.k.z) < 0.2, 3)) return;
      this.riders = Array.from({ length: R.n }, (_, i) => { const r = this.actor(this.queue[this.round], 2.5), w = T.wagons[i]; r.s = T.s - w.off; r.z = T.z - 3.4; r.born = -i * 0.05; r.y0 = 0; return r; }); await this.wait(0.35); if (!this.live(run)) return;
    } else T.s = this.k.s - HEAD;
    // the name first, then one, two, three … and the numeral last
    await Promise.all([this.speak(this.say(R.n)), this.wait(0.75)]); if (!this.live(run)) return; await this.wait(0.15);
    for (let i = 0; i < R.n; i++) { this.board(this.riders[i], T.wagons[i]); T.wagons[i].hop = 0.6; Sound.count(i); await Promise.all([this.speak(this.say(i + 1)), this.wait(0.74)]); if (!this.live(run)) return; }
    this.card(true, true); haptic('win'); Sound.fanfare(); this.kart.cheer(); this.riders.forEach(r => { r.joy = 3; }); if (!calmOn()) this.fx.burst(this.v.set(this.dir * (this.k.s - 4), 4, T.z), 44, 11);
    await Promise.all([this.speak(this.T('is', R.n)), this.wait(1.2)]); if (!this.live(run)) return; await Promise.all([boardCheer($('ntq'), 'ntcheer', this), this.wait(1.4)]); if (!this.live(run)) return;
    this.round++; this.bar(); T.tow = true; const last = this.round >= this.lv.rounds.length; this.signOn = null; Sound.engineHum(16, true); this.k.goal = last ? 13 : 70; this.k.top = 24;
    if (!last) { await this.wait(1.5); if (!this.live(run)) return; Sound.engineHum(0, false); this.k.top = 0; return this.startRound(false); }
    this.done = true; this.round--; this.bar(); this.riders.forEach(r => { r.joy = 9; }); await this.wait(0.8); if (!this.live(run)) return; Sound.engineHum(0, false); this.k.top = 0; this.fx.burst(this.v.set(this.dir * 4, 5, T.z), 60, 12); await this.wait(1.5); if (!this.live(run)) return; this.g.boardEnd(this.errs, this.assisted);
  }
  signFor(T, n) { this.sign.material.map = signTex(this.D(n), true); this.sign.material.needsUpdate = true; this.signOn = T; this.signK = 0; }

  // ---------- the camera ----------
  shot(name) {
    const P = this.toPos, A = this.toAt, t = Math.tan(this.cam.fov * Math.PI / 360), asp = this.cam.aspect, d = this.dir, fit = w => w / 2 / (t * asp);
    if (name === 'see') { const D = Math.max(fit(37), 26); A.set(d * 0.5, 0.6, -2.6); P.set(d * 0.5, D * 0.52, -2.6 + D * 0.86); }
    else if (name === 'yard') { const D = Math.max(fit(Math.max(31, this.R.loose * 2.56 + 9)), 25); A.set(-d * 1.4, 1.1, 1.6); P.set(-d * 1.4, D * 0.42, 1.6 + D * 0.9); }
    else { const n = this.R.n, z = this.see ? this.boardZ || 0 : 0, a = 13, b = Math.min(-1, 9.5 - HEAD - Math.max(n, this.T0 ? this.T0.wagons.length : 0) * PITCH), D = Math.max(fit(a - b + 4), 19), m = (a + b) / 2; A.set(d * m, 1.7, z - 0.6); P.set(d * m, D * 0.33 + 1, z + D * 0.92); }
  }

  // ---------- every frame ----------
  frame(dt) {
    if (!this.on) return; this.t += dt; const calm = calmOn(), cam = this.cam, t = this.t, d = this.dir, k = this.k;
    if (cam.aspect !== innerWidth / innerHeight) { cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); }
    const due = this.waits.filter(w => w.t <= t); if (due.length) { this.waits = this.waits.filter(w => w.t > t); due.forEach(w => w.res()); }
    const roll = (q, top) => { const e = q.goal - q.s, want = Math.sign(e) * Math.min(top, Math.sqrt(24 * Math.abs(e))); q.v = Math.abs(e) < 0.04 ? 0 : damp(q.v, want, 6, dt); q.s += q.v * dt; if (Math.sign(q.goal - q.s) !== Math.sign(e) && Math.abs(e) < 1.2) { q.s = q.goal; q.v = 0; } };
    roll(k, k.top || 20); k.z = damp(k.z, k.gz, 4.5, dt); for (const T of this.trains) { if (T.still) continue; if (T.tow) { T.s = k.s - HEAD; T.v = k.v; T.z = k.z; } else roll(T, T.top); }
    const root = this.kart.root; root.position.set(d * k.s, 0.05, k.z); root.rotation.set(0, d * Math.PI / 2 - clamp((k.gz - k.z) * 0.12, -0.5, 0.5) * d, 0); this.kart.tilt.position.y = calm ? 0 : Math.sin(t * 18) * 0.03 * Math.min(1, Math.abs(k.v) / 8); for (const w of this.kart.wheels) w.spin.rotation.x += k.v * dt / w.r;
    const party = this.phase === 'win'; this.kart.animate(dt, { speed: Math.abs(k.v), wave: party, look: -d * 0.75, calm }); for (const a of [this.kart.pilotAnimal, this.kart.driverAnimal]) if (a) a.update(t, party ? 'happy' : 'idle', dt);
    if (party && !calm && k.v > 6 && Math.random() < dt * 20) this.fx.fx.puff({ x: d * (k.s - 2), y: 0.5, z: k.z + (Math.random() - 0.5) * 2 }, 1, 0.8, 0xffeecb);
    this.drawWagons(dt, calm); this.riders.forEach((r, i) => this.ride(r, i, dt, calm)); this.drawFlat();
    this.shot(this.view); for (const q of ['x', 'y', 'z']) { this.pos[q] = damp(this.pos[q], this.toPos[q], 2.8, dt); this.at[q] = damp(this.at[q], this.toAt[q], 3.4, dt); }
    cam.position.copy(this.pos); cam.lookAt(this.at); cam.updateMatrixWorld(); this.sky.position.x = cam.position.x; this.clouds.rotation.y += calm ? 0 : dt * 0.004;
    // the numeral over the train
    this.signK = damp(this.signK, this.signOn ? 1 : 0, 9, dt); this.sign.visible = this.signK > 0.02; if (this.signOn) this.signAt = this.signOn; if (this.sign.visible && this.signAt) { const T = this.signAt, len = T.wagons.length ? T.wagons[T.wagons.length - 1].off : 0, z = 3.5 * this.signK; this.sign.scale.set(z, z * 0.8125, 1); this.sign.position.set(d * (T.s - len / 2), 5.4 + (calm ? 0 : Math.sin(t * 2) * 0.1), T.z); }
    this.place(); this.fx.update(dt); this.g.renderer.render(this.scene, cam);
  }
  drawWagons(dt, calm) {
    const o = this.o, d = this.dir; let n = 0;
    if (this.yard && !this.see) this.yard.show = damp(this.yard.show == null ? 1 : this.yard.show, this.view === 'board' ? 0 : 1, 7, dt);
    for (const T of this.trains) for (const w of T.wagons) {
      w.born = Math.min(1, w.born + dt * 3); if (w.hop > 0) w.hop = Math.max(0, w.hop - dt * 2.4);
      let s = T.s - w.off, x = d * s, y = 0, z = T.z, turn = 0;
      if (w.move < 1) { w.move = Math.min(1, w.move + dt / 0.5); const e = ease(w.move); x = w.x0 + (x - w.x0) * e; y = w.y0 * (1 - e) + Math.sin(w.move * Math.PI) * 2.6; z = w.z0 + (z - w.z0) * e; turn = calm ? 0 : Math.sin(w.move * TAU) * 0.18; if (w.move >= 1) { if (w.land) { w.land(); w.land = null; } w.hop = Math.max(w.hop, 0.35); } }
      w.x = x; w.y = y; w.z = z; const hop = Math.sin(Math.min(1, w.hop) * Math.PI) * (calm ? 0.35 : 0.95), k = w.k * (T.show == null || w.move < 1 ? 1 : T.show) * pop(Math.max(0.001, w.born)); if (w.born <= 0 || k < 0.01 || n >= MAXW || (T.hide && s > T.hide)) { w.seen = false; continue; } w.seen = true;
      const sq = calm ? 0 : Math.sin(Math.min(1, w.hop) * TAU) * 0.08; o.rotation.set(0, 0, turn + (T.v ? Math.sin(this.t * 15 + w.off) * 0.012 : 0)); o.position.set(x, y + hop, z); o.scale.set(k * (d > 0 ? 1 : 1), k * (1 + sq), k); o.updateMatrix(); this.pm.setMatrixAt(n, o.matrix);
      o.position.set(x, y + hop + WAGON.y * k * (1 + sq), z); o.scale.set(WAGON.w * k, WAGON.h * k * (1 + sq), WAGON.d * k); o.updateMatrix(); this.tm.setMatrixAt(n, o.matrix); this.ti.setMatrixAt(n, o.matrix);
      this.c.setHex(w.col); if (w.dim) this.c.lerp(GREY, 0.62); if (w.glow) this.c.lerp(WHITE, 0.25 + Math.sin(this.t * 6) * 0.2); this.tm.setColorAt(n, this.c); this.c.setHex(0xffffff); if (w.dim) this.c.multiplyScalar(0.86); this.pm.setColorAt(n, this.c); n++;
    }
    for (const m of [this.tm, this.ti, this.pm]) { m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  // an animal waits on the platform, jumps into its wagon and rides along
  ride(r, i, dt, calm) {
    const a = r.a, t = this.t, d = this.dir, w = r.wagon; r.born = Math.min(1, r.born + dt * 2.6); if (r.joy > 0) r.joy -= dt; if (r.sad > 0) r.sad -= dt; if (r.leave) r.leave += dt * 2.4;
    a.update(t + i * 0.37, r.joy > 0 && !calm ? 'happy' : 'idle', dt); let x = d * r.s, y = r.y0 + 0.05, z = r.z;
    if (w) { r.jump = Math.min(1, r.jump + dt / 0.5); const e = ease(r.jump), top = (WAGON.y + WAGON.h / 2 - 0.18) * w.k + w.y; x = r.x0 + (w.x - r.x0) * e; y = r.y1 + (top - r.y1) * e + Math.sin(r.jump * Math.PI) * 2 + Math.sin(Math.min(1, w.hop) * Math.PI) * (r.jump >= 1 ? 0.6 : 0); z = r.z0 + (w.z - r.z0) * e; }
    if (r.sad > 0 && a.head) { a.head.rotation.x += 0.22; a.head.rotation.y = Math.sin(t * 9) * 0.35 * Math.min(1, r.sad); }
    a.root.position.set(x, y + (r.joy > 0 && !calm ? Math.abs(Math.sin(t * 7 + i)) * 0.22 : 0), z); r.y = y; a.root.rotation.y = d * 0.3; a.root.scale.setScalar(Math.max(0.001, r.k * (r.born > 0 ? pop(r.born) : 0) * (r.leave ? Math.max(0, 1 - r.leave) : 1)));
  }
  // shadows, and after two mistakes the dashed places of the wagons
  drawFlat() {
    const o = this.o, d = this.dir; let n = 0, m = 0; const put = (x, z, w, h) => { if (n >= 64) return; o.position.set(x, 0.1, z); o.rotation.set(0, 0, 0); o.scale.set(w, 1, h); o.updateMatrix(); this.shade.setMatrixAt(n++, o.matrix); };
    for (const T of this.trains) for (const w of T.wagons) if (w.seen) put(w.x, w.z + 0.15, 3.3 * w.k, 3.1 * w.k); for (const r of this.riders) if (!r.wagon && r.born > 0) put(r.a.root.position.x, r.z, 2.2, 1.8); this.shade.count = n; this.shade.instanceMatrix.needsUpdate = true;
    if (!this.see && this.phase !== 'win') for (let i = this.T0 ? this.T0.wagons.length : 0; i < this.marksN; i++) { o.position.set(d * (this.k.s - HEAD - i * PITCH), 0.16, 0); o.rotation.set(0, 0, 0); o.scale.set(2.5, 1, 3); o.updateMatrix(); this.mm.setMatrixAt(m++, o.matrix); } 
    if (this.see && this.gap) { const T = this.gap.T, last = T.wagons[T.wagons.length - 1].off; for (let i = T.n; i < this.gap.n && m < 12; i++) { o.position.set(d * (T.s - last - (i - T.n + 1) * PITCH), 0.16, T.z); o.rotation.set(0, 0, 0); o.scale.set(2.5, 1, 3); o.updateMatrix(); this.mm.setMatrixAt(m++, o.matrix); } }
    this.mm.count = m; this.mm.instanceMatrix.needsUpdate = true;
  }
  // the touch areas follow what they lie over
  place() {
    const list = $('nthits').children; if (!list.length || this.busy) return; const v = this.v, px = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    const box = (b, a, c, y0, y1, z, minW = 44) => { const [x0, q0] = px(a, y0, z), [x1] = px(c, y0, z), [, q1] = px(a, y1, z), l = Math.min(x0, x1), w = Math.max(minW, Math.abs(x1 - x0)), h = Math.max(44, Math.abs(q1 - q0)); b.style.cssText = `left:${l - (w - Math.abs(x1 - x0)) / 2}px;top:${(q0 + q1) / 2 - h / 2}px;width:${w}px;height:${h}px`; };
    for (const b of list) {
      if (b.dataset.i != null) { const T = this.rows && this.rows[+b.dataset.i]; if (T) box(b, this.dir * (T.s + 2.2), this.dir * (T.s - T.len - 2.2), -0.6, 3.4, T.z); }
      else { const w = b.dataset.w != null ? this.yard.wagons[+b.dataset.w] : this.T0.wagons[+b.dataset.h]; if (w) box(b, this.dir * (w.T.s - w.off + PITCH / 2), this.dir * (w.T.s - w.off - PITCH / 2), -0.5, 2.4, w.T.z, 20); }
    }
  }
}
const TAU = Math.PI * 2, GREY = new THREE.Color(0xb9b4c4), WHITE = new THREE.Color(0xffffff);
