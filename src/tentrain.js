// «كوّن عشرة» / make ten: levels 9-11 of the number train (levels: src/ntraindata.js, plan: docs/NUMBER-TRAIN.md).
// One wagon with ten seats, two rows of five, so that a full row is seen at a glance and is not counted.
//   fill  : a passengers sit, the child moves others to the empty seats        8 + ? = 10   (the voice counts on: 9, 10)
//   need  : the child first gets the missing passengers ready, then they board 7 + ? = 10
//   cross : nine sit and b wait: one fills the ten, the rest ride in the next wagon, and only then «how many?»
//           9 + 4 = 10 + 3 = 13
// A mistake is seen: an empty seat keeps the kart from leaving, a passenger too many finds no seat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { NumberTrain } from './ntrain.js';
import { Batch } from './world.js';
import { LOOK } from './theme.js';
import { cel, inkMaterial, smoothNormals } from './toon.js';
import { calmOn } from './parade.js';
import { $, damp, ease, pop, geo, COLORS } from './bridge.js';
import { TEN_SAY } from './mathvoice.js';
import { MATH_WORDS, mathQuestion } from './data.js';
import { sign } from './why.js';

const SEAT = 2.1, LEN = 11.4, DEEP = 4.5, FLOOR = 1.2, STEP = 0.8, ROW = 1.05;   // a seat, the wagon, its floor, how much higher the back row sits
const HITCH = 3 + LEN / 2, WAIT = 6.2, READY = 3.9, MAXP = 24;                   // kart to wagon; where the passengers wait, and where the chosen ones stand
const SAT = 0x4aa8f5, NEW = 0xffa62b, WHITE = new THREE.Color(0xffffff);

let HEAD = null, BODY = null;
// a passenger is a plain peg doll: an animal would draw the eye away from how many there are
function doll() {
  if (HEAD) return; const put = (q, c, x, y, z, s) => { const p = q.clone().toNonIndexed(); p.scale(s, s, s); p.translate(x, y, z); const n = p.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([k.r, k.g, k.b], i * 3); p.setAttribute('color', new THREE.BufferAttribute(a, 3)); p.deleteAttribute('uv'); return p; };
  const ball = new THREE.SphereGeometry(1, 16, 12);
  HEAD = mergeGeometries([put(ball, 0xffd3a6, 0, 1.52, 0, 0.5), ...[-0.17, 0.17].map(x => put(ball, 0x1c1216, x, 1.5, 0.45, 0.075)), put(new THREE.TorusGeometry(1, 0.24, 6, 10, Math.PI).rotateZ(Math.PI), 0x9c3b4a, 0, 1.38, 0.475, 0.12)]);
  // the body and a round cap of the same colour
  BODY = smoothNormals(mergeGeometries([new THREE.CapsuleGeometry(0.55, 0.45, 5, 14).translate(0, 0.72, 0), new THREE.SphereGeometry(0.55, 14, 6, 0, Math.PI * 2, 0, Math.PI * 0.42).rotateX(-0.2).translate(0, 1.6, -0.02)])); ball.dispose();
}

export class TenTrain extends NumberTrain {
  wire() {
    super.wire(); const H = $('nthits');
    H.addEventListener('pointerdown', e => { const b = e.target.closest('.pas'); if (b && this.ready()) this.grab(b, e); });
    addEventListener('pointermove', e => { if (this.held) this.drag(e); });
    addEventListener('pointerup', () => { if (this.held) this.release(); }); addEventListener('pointercancel', () => { if (this.held) this.release(true); });
    $('ntans').addEventListener('click', e => { const b = e.target.closest('button'); if (b && this.ready()) this.answer(+b.dataset.n, b); });
  }
  ready() { return this.on && this.lv.ten && !this.busy && !this.done; }
  U(k) { return sign(TEN_SAY[this.g.ui().dir === 'rtl' ? 'ar' : 'en'][k]); }
  Y(k) { return TEN_SAY[this.g.TR().lang][k]; }
  open(index) {
    this.people = []; this.held = null; super.open(index);
  }
  close() {
    if (this.on && this.dolls) { for (const m of this.dolls) { this.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m.dispose(); } this.dolls = null; }
    $('nt').classList.remove('ten', 'pick', 'sum'); $('ntans').innerHTML = ''; this.people = []; this.held = null; this.cars = []; super.close();
  }
  land(index) {
    super.land(index); this.cars = []; $('nt').classList.toggle('ten', !!this.lv.ten); if (!this.lv.ten) return;
    doll(); const shade = LOOK[this.theme].cel || null, inst = (q, m) => { const i = new THREE.InstancedMesh(q, m, MAXP); i.frustumCulled = false; i.count = 0; this.scene.add(i); return i; };
    this.dolls = [inst(BODY.clone(), cel(0xffffff, { shade })), inst(BODY.clone(), inkMaterial(0.025, 0.12)), inst(HEAD.clone(), cel(0xffffff, { vertexColors: true, shade }))];
    for (let i = 0; i < (this.lv.ten === 'cross' ? 2 : 1); i++) this.cars.push({ i, g: this.wagon10(i, shade), s: -60, v: 0, tow: !i });
  }
  // the wagon with ten seats: low in front, the back row a step higher, so that every seat can be seen
  wagon10(i, shade) {
    const g = geo(), b = new Batch(), G = new THREE.Group(), col = i ? COLORS[4] : COLORS[2], back = -DEEP / 2 + 0.12;
    b.add(g.box, col, 0, 0.92, 0, 0, 0, 0, LEN, 0.62, DEEP); b.add(g.box, col, 0, FLOOR + 0.42, -ROW, 0, 0, 0, LEN - 0.3, STEP, 2.1);
    b.add(g.box, col, 0, FLOOR + 1.25, back, 0, 0, 0, LEN, 1.5, 0.3); for (const x of [-1, 1]) b.add(g.box, col, x * (LEN / 2 - 0.12), FLOOR + 0.7, -0.2, 0, 0, 0, 0.3, 1.5, DEEP - 0.5);
    for (let k = 0; k < 10; k++) b.dab(g.slab, i ? 0x5f3aa0 : 0xb02f52, (k % 5 - 2) * SEAT, (k < 5 ? FLOOR + STEP : FLOOR) + 0.05, k < 5 ? -ROW : ROW, 0, 0, 0, 1.55, 0.09, 1.5);
    for (const x of [-4.1, -1.4, 1.4, 4.1]) for (const z of [-1, 1]) { b.dab(g.cyl, 0x2b2233, x, 0.5, z * DEEP / 2, Math.PI / 2, 0, 0, 0.5, 0.26, 0.5); b.dab(g.cyl, 0xfff3dc, x, 0.5, z * (DEEP / 2 + 0.13), Math.PI / 2, 0, 0, 0.21, 0.1, 0.21); }
    b.add(g.slab, 0x57527a, this.dir * (LEN / 2 + 0.7), 0.72, 0, 0, 0, 0, 1.6, 0.2, 0.24);
    b.build(G, { cast: false, ink: [0.03, 0.13], shade }); this.world.add(G); G.visible = false; return G;
  }
  // seat k of the train: 0-9 in the first wagon, 10-19 in the next; seat 0 is next to the kart, where the reading starts
  seat(k) { const c = this.cars[k > 9 ? 1 : 0], q = k % 10; return { s: c.s + (2 - q % 5) * SEAT, y: (q < 5 ? FLOOR + STEP : FLOOR) + 0.1, z: q < 5 ? -ROW : ROW }; }
  person(seat, col) { const p = { seat, col, home: 0, x: 0, y: 0, z: 0, move: 1, born: 1, hop: 0, glow: 0, x0: 0, y0: 0, z0: 0 }; this.people.push(p); return p; }
  go2(p) { p.x0 = p.x; p.y0 = p.y; p.z0 = p.z; p.move = 0; }
  // the sum on the card; `x`: the number that is asked for
  eq(a, b, t, win) { const D = n => (n === '?' ? `<u>${this.g.TR().lang === 'ar' ? '؟' : '?'}</u>` : `<b>${this.D(n)}</b>`), q = $('ntq'); q.dir = this.g.TR().lang === 'ar' ? 'rtl' : 'ltr'; q.innerHTML = `${D(a)}<i>+</i>${D(b)}<i>=</i>${D(t)}`; q.classList.toggle('win', !!win); }
  // the sum said in words: one sentence in Arabic, single words in English
  sum(a, b) { return this.g.TR().lang === 'ar' ? [mathQuestion('add', a, b)] : [this.say(a), MATH_WORDS.en.plus, this.say(b), MATH_WORDS.en.equals]; }
  get waiting() { return this.people.filter(p => p.seat == null); }
  get sat() { return this.people.filter(p => p.seat != null).length; }

  async startRound(first) {
    if (!this.lv.ten) { $('ntq').removeAttribute('dir'); return super.startRound(first); }
    const run = this.run, R = this.R, { Sound } = this.g, el = $('nt'); this.busy = true; this.wrongNow = 0; this.trains = []; this.yard = this.T0 = this.rows = null; this.marksN = 0; this.held = null; this.people = []; this.hint10 = false;
    el.classList.remove('ask', 'some', 'see', 'pick', 'sum'); $('nthits').innerHTML = ''; $('ntans').innerHTML = ''; this.bar(); this.note(''); this.phase = 'arrive'; this.view = 'ten'; if (first) { this.shot('ten'); this.pos.copy(this.toPos); this.at.copy(this.toAt); this.pos.z += 12; this.pos.y += 7; }
    if (this.lv.ten === 'cross') this.eq(R.a, R.b, '?'); else this.eq(R.a, '?', 10);
    Object.assign(this.k, { s: -34, z: 0, goal: 9, gz: 0, v: 0 }); if (this.cars[1]) { this.cars[1].tow = false; this.cars[1].s = -60; }
    for (let i = 0; i < R.a; i++) this.person(i, SAT);
    for (let i = 0; i < R.loose; i++) { const p = this.person(null, NEW); p.home = 1 + ((R.loose - 1) / 2 - i) * 2.15; p.born = -0.8 - i * 0.12; p.x = this.dir * p.home; p.y = 0.1; p.z = WAIT; }
    Sound.whoosh(); Sound.engineHum(10, true); if (!await this.until(run, () => Math.abs(this.k.goal - this.k.s) < 0.3)) return; Sound.engineHum(0, false); await this.wait(0.4); if (!this.live(run)) return;
    // how many sit there already is named, not counted
    this.people.forEach(p => { if (p.seat != null) p.hop = 0.7; }); await Promise.all([this.speak(this.say(R.a)), this.wait(0.8)]); if (!this.live(run)) return;
    this.again10(); await this.ask(run); if (this.live(run) && !this.busy && this.round === 0 && !this.g.seen('guide:' + this.key()) && this.sat === R.a && !this.waiting.some(p => p.on)) this.hint();
  }
  key() { return 'nt' + this.lv.ten; }
  // the child's turn
  again10() { this.phase = 'ask'; this.note(this.U(this.lv.ten)); $('nt').classList.add('ask'); this.hits10(); this.busy = false; }
  async ask(run) { if (!this.lv.ten) return super.ask(run); const R = this.R; await this.speak(...(this.phase === 'sum' ? [this.Y('all')] : this.lv.ten === 'cross' ? [...this.sum(R.a, R.b), this.Y('cross')] : [this.Y(this.lv.ten)])); return this.live(run); }
  hint() {
    if (!this.lv.ten) return super.hint(); const { guide } = this.g; this.place();
    if (this.phase === 'sum') { guide.start('nthelp', this.U('all') + ' 👇'); guide.handTo($('ntans').querySelector(`[data-n="${this.R.n}"]`)); return this.speak(this.Y('all')); }
    const need = this.lv.ten === 'need', full = need ? this.waiting.filter(p => p.on).length >= this.R.b : this.sat >= 10; if (full) { guide.start('nthelp', this.g.ui().nthint.go); return guide.handTo($('ntgo')); }
    const k = need ? 'pick' : 'tap'; guide.start('nthelp', this.U(k) + ' 👇'); guide.handTo($('nthits').querySelector('.wait')); this.speak(this.Y(k));
  }
  hits10() {
    const need = this.lv.ten === 'need', w = this.people.map((p, i) => (p.seat == null ? `<button class="pas wait" data-p="${i}" aria-label="+1"></button>` : p.col === NEW && !need ? `<button class="pas" data-p="${i}" aria-label="−1"></button>` : ''));
    $('nthits').innerHTML = w.join(''); $('nt').classList.toggle('some', this.lv.ten !== 'cross' && (need ? this.waiting.some(p => p.on) : this.sat > this.R.a));
  }

  // ---------- the hands: a passenger is dragged to a seat, or only tapped ----------
  touch(b) { if (!b.dataset.p) return super.touch(b); }                 // passengers answer to the pointer, not to the click
  grab(b, e) { const { Sound, haptic, guide, Voice } = this.g, p = this.people[+b.dataset.p]; if (!p || p.move < 1) return; e.preventDefault(); Sound.init(); haptic('tick'); guide.off(); Voice.stop(); this.note(this.U(this.lv.ten)); this.held = { p, x: e.clientX, y: e.clientY, far: false }; }
  drag(e) {
    const H = this.held; if (!H.far && Math.hypot(e.clientX - H.x, e.clientY - H.y) < 12) return; H.far = true; if (this.lv.ten === 'need') return;
    // the finger's place on an upright sheet that leans from the platform to the wagon
    const o = this.cam.position, v = this.v.set(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2, 0.5).unproject(this.cam).sub(o), n = [0, 0.9, 0.44], t = (n[1] * (0.1 - o.y) + n[2] * (WAIT - o.z)) / (n[1] * v.y + n[2] * v.z);
    if (t > 0) { H.p.held = true; H.p.x = o.x + v.x * t; H.p.y = Math.max(0.1, o.y + v.y * t); H.p.z = o.z + v.z * t; }
  }
  release(cancel) {
    const { p, far } = this.held; this.held = null; p.held = false; if (!this.ready() || this.phase !== 'ask') { this.go2(p); return; }
    if (this.lv.ten === 'need') { if (!cancel) this.pick10(p); return; }
    const over = Math.abs(p.x - this.dir * this.cars[0].s) < LEN / 2 + 1 && p.z < WAIT - 2; if (cancel || (far && (p.seat == null) !== over)) return this.go2(p);
    if (p.seat == null) this.sit(p); else this.stand(p);
  }
  sit(p) {
    const { Sound, Voice } = this.g, free = [...Array(10).keys()].find(k => !this.people.some(q => q.seat === k)); this.go2(p);
    if (free == null) { p.hop = 1; Sound.pop(); this.note(this.U('full'), true); this.speak(this.Y('full')); return; }
    p.seat = free; const n = this.sat; p.land = () => { Sound.bump(); Sound.count(n - 1); }; Voice.stop(); this.hits10();
    if (this.lv.ten === 'cross') return this.crossed(); this.speak(this.say(n));
  }
  stand(p) { p.seat = null; this.go2(p); this.g.Sound.pop(); const row = this.people.filter(q => q.seat != null && q.col === NEW); row.forEach((q, i) => { const k = this.R.a + i; if (q.seat !== k) { q.seat = k; this.go2(q); } }); this.hits10(); this.speak(this.say(this.sat)); }
  pick10(p) { p.on = !p.on; this.go2(p); this.g.Sound.pop(); this.hits10(); const n = this.waiting.filter(q => q.on).length; if (n) this.speak(this.say(n)); }

  async go() {
    if (!this.lv.ten) return super.go(); if (!this.ready() || this.phase !== 'ask' || this.lv.ten === 'cross') return;
    const { Sound, Voice, haptic, guide } = this.g, run = this.run, R = this.R, need = this.lv.ten === 'need'; Sound.init(); haptic('tick'); Voice.stop(); guide.off(); this.busy = true; $('nt').classList.remove('ask'); $('nthits').innerHTML = ''; this.note(''); if (this.round === 0) guide.done(this.key());
    if (!await this.until(run, () => this.people.every(p => p.move >= 1), 2)) return; const came = need ? this.waiting.filter(p => p.on) : []; let extra = [];
    if (need) for (const [i, p] of came.entries()) {                     // the chosen ones board one by one, and the voice counts on
      if (R.a + i >= 10) { extra = came.slice(i); break; } p.seat = R.a + i; this.go2(p); p.land = () => Sound.count(p.seat); await Promise.all([this.speak(this.say(R.a + i + 1)), this.wait(0.75)]); if (!this.live(run)) return;
    }
    if (this.sat === 10 && !extra.length) return this.win10(run);
    this.errs++; this.wrongNow++; const k = extra.length ? 'many' : 'few'; this.hint10 = k === 'few';
    if (k === 'few') { Sound.engineHum(8, true); this.k.goal = 9.8; await this.wait(0.45); if (!this.live(run)) return; this.k.goal = 9; Sound.engineHum(0, false); Sound.bump(); } else for (const p of extra) { p.x0 = p.x; p.z0 = p.z; p.y0 = p.y; p.hop = 1; p.glow = 1; }
    Sound.wrong(); this.note(this.U(k), true); await Promise.all([this.speak(this.Y(k)), this.wait(2.2)]); if (!this.live(run)) return; extra.forEach(p => { p.glow = 0; });
    if (need) came.forEach(p => { if (p.seat != null) { p.seat = null; this.go2(p); } });
    if (this.wrongNow >= 2) {                                            // the empty seats are counted together
      if (this.wrongNow === 2) this.assisted++; this.hint10 = true; const from = this.sat; for (let i = from; i < 10; i++) { this.lit = i; Sound.count(i - from); await Promise.all([this.speak(this.say(i - from + 1)), this.wait(0.75)]); if (!this.live(run)) return; } this.lit = null;
    }
    this.hint10 = this.wrongNow >= 2; this.again10();
  }
  async win10(run) {
    const { Sound, haptic, boardCheer } = this.g, R = this.R; this.phase = 'win'; this.hint10 = false; this.eq(R.a, 10 - R.a, 10, true); haptic('win'); Sound.fanfare(); this.kart.cheer(); this.people.forEach((p, i) => { p.hop = 1; p.cheer = i * 0.05; });
    if (!calmOn()) this.fx.burst(this.v.set(this.dir * 2, 5, 0), 44, 11);
    await Promise.all([this.speak(...this.sum(R.a, 10 - R.a), this.say(10)), this.wait(1.6)]); if (!this.live(run)) return; return this.leave10(run, boardCheer);
  }
  async leave10(run, boardCheer) {
    const { Sound } = this.g; await Promise.all([boardCheer($('ntq'), 'ntcheer', this), this.wait(1.3)]); if (!this.live(run)) return;
    this.round++; this.bar(); const last = this.round >= this.lv.rounds.length; Sound.engineHum(16, true); this.k.goal = 70; this.k.top = 24; await this.wait(1.7); if (!this.live(run)) return; Sound.engineHum(0, false); this.k.top = 0;
    if (!last) return this.startRound(false);
    this.done = true; this.round--; this.bar(); this.fx.burst(this.v.set(this.dir * 2, 5, 0), 60, 12); await this.wait(0.7); if (this.live(run)) this.g.boardEnd(this.errs, this.assisted);
  }

  // ---------- over the ten ----------
  async crossed() {
    const { Sound, guide } = this.g, run = this.run, R = this.R; this.busy = true; if (this.round === 0) guide.done(this.key()); $('nt').classList.remove('ask'); $('nthits').innerHTML = ''; this.note('');
    if (!await this.until(run, () => this.people.every(p => p.move >= 1), 2)) return; this.people.forEach(p => { if (p.seat != null) p.hop = 0.8; });
    await Promise.all([this.speak(this.say(10)), this.wait(0.9)]); if (!this.live(run)) return;
    // the next wagon hooks on, and the others get in: now it is ten and a few
    this.phase = 'sum'; this.view = 'two'; this.k.goal = 14.5; const c = this.cars[1]; c.s = -34; Sound.whoosh(); if (!await this.until(run, () => Math.abs(c.s - (this.cars[0].s - LEN - 1.3)) < 0.15 && Math.abs(this.k.s - this.k.goal) < 0.2, 5)) return; c.tow = true; Sound.bump();
    for (const [i, p] of this.waiting.entries()) { p.seat = 10 + i; this.go2(p); p.land = () => Sound.pop(); await this.wait(0.16); if (!this.live(run)) return; } await this.wait(0.6); if (!this.live(run)) return;
    this.eq(10, R.b - 1, '?'); Sound.pop(); this.choices();
  }
  choices() { const R = this.R; $('ntans').innerHTML = R.choices.map(n => `<button data-n="${n}">${this.D(n)}</button>`).join(''); this.note(this.U('all')); $('nt').classList.add('ask', 'sum'); this.busy = false; this.ask(this.run); }
  async count10(run) { this.people.forEach(p => { if (p.seat < 10) p.hop = 0.6; }); await Promise.all([this.speak(this.say(10)), this.wait(0.9)]); if (!this.live(run)) return false; for (const p of this.people.filter(q => q.seat > 9)) { p.hop = 1; this.g.Sound.count(p.seat - 10); await Promise.all([this.speak(this.say(p.seat + 1)), this.wait(0.75)]); if (!this.live(run)) return false; } return true; }
  async answer(n, b) {
    if (this.phase !== 'sum') return; const { Sound, Voice, haptic, guide, boardCheer } = this.g, run = this.run, R = this.R; Sound.init(); haptic('tick'); Voice.stop(); guide.off(); this.busy = true; $('nt').classList.remove('ask'); this.note('');
    if (n !== R.n) {
      this.errs++; this.wrongNow++; b.classList.add('no'); Sound.wrong(); this.note(this.U('on'), true); await Promise.all([this.speak(this.Y('on')), this.wait(1.4)]); if (!this.live(run) || !await this.count10(run)) return;
      if (this.wrongNow >= 2) { if (this.wrongNow === 2) this.assisted++; const h = $('ntans').querySelector(`[data-n="${R.n}"]`); if (h) h.classList.add('hint'); }
      this.note(this.U('all')); $('nt').classList.add('ask'); this.busy = false; return this.ask(run);
    }
    $('nt').classList.remove('sum'); Sound.collect(this.round); if (!await this.count10(run)) return; this.phase = 'win'; this.eq(R.a, R.b, R.n, true); haptic('win'); Sound.fanfare(); this.kart.cheer(); this.people.forEach(p => { p.hop = 1; }); if (!calmOn()) this.fx.burst(this.v.set(0, 5, 0), 44, 11);
    await Promise.all([this.speak(...this.sum(R.a, R.b), this.say(R.n)), this.wait(1.6)]); if (this.live(run)) return this.leave10(run, boardCheer);
  }

  // ---------- picture ----------
  shot(name) {
    if (name !== 'ten' && name !== 'two') return super.shot(name); const P = this.toPos, A = this.toAt, t = Math.tan(this.cam.fov * Math.PI / 360), D = Math.max((name === 'ten' ? 26 : 35) / 2 / (t * this.cam.aspect), name === 'ten' ? 21.5 : 21), x = this.dir * (name === 'ten' ? 1.6 : 0.6), y = name === 'ten' ? 2 : 2.1, z = name === 'ten' ? 1.9 : 0;
    A.set(x, y, z); P.set(x, y + D * 0.42, z + D * 0.9);
  }
  drawWagons(dt, calm) {
    super.drawWagons(dt, calm); if (!this.dolls) return; const d = this.dir, o = this.o, [body, ink, head] = this.dolls; let n = 0;
    this.cars.forEach((c, i) => { const to = (i ? this.cars[0].s - LEN - 1.3 : this.k.s - HITCH); if (c.tow) c.s = to; else if (this.phase === 'sum') c.s = damp(c.s, to, 3.4, dt); c.g.visible = c.s > -55; c.g.position.set(d * c.s, calm ? 0 : Math.sin(this.t * 16 + i) * 0.03 * Math.min(1, Math.abs(this.k.v) / 8), 0); });
    for (const p of this.people) {
      p.born = Math.min(1, p.born + dt * 2.6); if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 2.2);
      if (!p.held) {
        const q = p.seat != null ? this.seat(p.seat) : { s: p.home, y: 0.1, z: p.on ? READY : WAIT }, x = d * q.s;
        if (p.move < 1) { p.move = Math.min(1, p.move + dt / 0.45); const e = ease(p.move); p.x = p.x0 + (x - p.x0) * e; p.y = p.y0 + (q.y - p.y0) * e + Math.sin(p.move * Math.PI) * 1.5; p.z = p.z0 + (q.z - p.z0) * e; if (p.move >= 1 && p.land) { p.land(); p.land = null; } } else { p.x = x; p.y = q.y; p.z = q.z; }
      }
      if (p.born <= 0 || n >= MAXP) continue; const k = pop(p.born) * (p.held ? 1.15 : 1), hop = Math.sin(Math.min(1, p.hop) * Math.PI) * (calm ? 0.25 : 0.7);
      o.position.set(p.x, p.y + hop, p.z); o.rotation.set(0, 0, p.held && !calm ? Math.sin(this.t * 9) * 0.12 : 0); o.scale.setScalar(Math.max(0.001, k)); o.updateMatrix(); for (const m of this.dolls) m.setMatrixAt(n, o.matrix);
      this.c.setHex(p.col); if (p.glow) this.c.lerp(WHITE, 0.3 + Math.sin(this.t * 6) * 0.25); body.setColorAt(n, this.c); n++;
    }
    for (const m of [body, ink, head]) { m.count = n; m.instanceMatrix.needsUpdate = true; } if (body.instanceColor) body.instanceColor.needsUpdate = true;
  }
  // the dashed places on the empty seats, and soft shadows under the waiting passengers
  drawFlat() {
    super.drawFlat(); if (!this.dolls) return; const o = this.o, d = this.dir, calm = calmOn(); let m = 0, n = this.shade.count;
    if (this.phase !== 'sum' && this.phase !== 'win') for (let i = 0; i < 10; i++) { if (this.people.some(p => p.seat === i && p.move >= 1)) continue; const q = this.seat(i), k = this.lit === i ? 1.35 : this.hint10 && !calm ? 1 + Math.sin(this.t * 6) * 0.1 : 1; o.position.set(d * q.s, q.y + 0.03, q.z); o.rotation.set(0, 0, 0); o.scale.set(1.5 * k, 1, 1.5 * k); o.updateMatrix(); this.mm.setMatrixAt(m++, o.matrix); }
    this.mm.count = m; this.mm.instanceMatrix.needsUpdate = true;
    const put = (x, z, w, h) => { if (n >= 64) return; o.position.set(x, 0.12, z); o.rotation.set(0, 0, 0); o.scale.set(w, 1, h); o.updateMatrix(); this.shade.setMatrixAt(n++, o.matrix); };
    for (const c of this.cars) if (c.g.visible) put(d * c.s, 0.3, LEN + 1.6, DEEP + 1.4); for (const p of this.people) if (p.seat == null && p.born > 0) put(p.x, p.z, 1.7, 1.4); this.shade.count = n; this.shade.instanceMatrix.needsUpdate = true;
  }
  place() {
    if (!this.lv.ten) return super.place(); const list = $('nthits').children; if (!list.length || this.busy) return; const v = this.v, px = (x, y, z) => { v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; };
    for (const b of list) { const p = this.people[+b.dataset.p], [x0, y0] = px(p.x - 0.98, p.y - 0.2, p.z), [x1, y1] = px(p.x + 0.98, p.y + 2.3, p.z), h = Math.max(44, y0 - y1); b.style.cssText = `left:${x0}px;top:${(y0 + y1) / 2 - h / 2}px;width:${x1 - x0}px;height:${h}px`; }
  }
}
