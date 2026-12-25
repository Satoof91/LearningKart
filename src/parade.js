// Animal Parade (letter race): every right pick brings an animal friend that runs along on the sand beside the kart,
// cheers at the gate and dances around the new friend at the end. For show only: it never touches the kart, the stars,
// the questions or the bubbles, and no animal may cover a letter bubble on the screen (see plan).
import * as THREE from 'three';
import { makeRunner } from './models.js';
import { blobTex } from './world.js';

const TAU = Math.PI * 2, UP = new THREE.Vector3(0, 1, 0);
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const pop = k => (k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2));      // grows a little too far, then settles
export const calmOn = () => document.body.classList.contains('calm');                            // calm mode or the device's "reduce motion"
export const STARTERS = ['duck', 'lion', 'bear'];
const OUT = 12.2, GAP = 0.07;                                                                    // where they run (kerb 9.8, fence 14); least space to a bubble, 1 = half the screen height
const DANCE = [[4.3, 0.2, 3], [7.7, 0.9, 3], [5, 4.4, 2.6]];                                // x, z in the enclosure and height: right of the new animal, in front of the bushes, away from the card and the sign

export class Parade {
  // g: { scene, camera, renderer, S, T, fx, Sound, Voice, max(), friends() }
  constructor(g) { this.g = g; this.r = []; this.stock = []; this.lvl = -1; this.picks = 0; this.tick = 0; this.v = new THREE.Vector3(); this.q = new THREE.Vector3(); this.o = new THREE.Object3D(); this.shadow = null; }
  get count() { return this.r.length; }

  // the level's friends are built and drawn once, tiny, during the intro: nothing is left to load when one joins
  warm() {
    const { S, scene } = this.g;
    if (this.lvl !== S.lvl) { this.lvl = S.lvl; this.ids = this.g.friends().slice(0, this.g.max()); this.warmT = 0; }
    for (const a of this.stock) if (a.warm > 0 && --a.warm === 0) { a.root.visible = false; for (const m of a.meshes || []) m.frustumCulled = true; }
    if (S.modeT > this.warmT && this.stock.length < this.ids.length) {
      const a = this.build(this.ids[this.stock.length]); this.warmT = S.modeT + 0.12; a.warm = 2; a.root.visible = true; a.root.scale.setScalar(0.001);
      for (const m of a.meshes || []) m.frustumCulled = false;
      a.root.position.copy(this.g.T.pos(S.u, 0)).y = 1; scene.add(a.root);
    }
  }
  build(id) {
    const a = makeRunner(id); a.root.traverse(o => { o.castShadow = false; }); a.root.visible = false; this.stock.push(a);
    if (!this.shadow) { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); this.shadow = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }), 3); this.shadow.frustumCulled = false; this.g.scene.add(this.shadow); }
    return a;
  }
  clear() {
    for (const a of this.stock) { this.g.scene.remove(a.root); a.free(); }
    this.stock = []; this.r = []; this.picks = 0; this.hush(); this.callQ = null; if (this.shadow) this.shadow.visible = false;
  }

  // ---- picks ----
  // id, from, at (listening race): this animal joins, out of the bush at `from` on side `at`; the oldest friend makes room
  right(id, from, at) {
    const { S, fx } = this.g; this.picks++;
    if (id) { if (this.has(id)) this.leave(id); while (this.r.length >= Math.min(3, this.g.max())) this.leave(this.r[0].a.id); for (const r of this.r) r.joy = 0.0001; }
    const n = this.r.length;
    if (!id && n >= Math.min(3, this.g.max())) { for (const r of this.r) r.joy = 0.0001; return; }   // full: everybody jumps for joy
    if (!id && (!this.ids || this.lvl !== S.lvl)) { this.lvl = S.lvl; this.ids = this.g.friends().slice(0, this.g.max()); }
    if (!id && n >= this.ids.length) return;
    const a = id ? this.stock.find(a => a.id === id) || this.build(id) : this.stock[n] || this.build(this.ids[n]); if (!a.root.parent) this.g.scene.add(a.root);
    a.warm = 0; for (const m of a.meshes || []) m.frustumCulled = true;
    // half its width, from the middle of the feet: a tail swings round when they spin
    let hw = a.height * 0.42; const m = a.meshes && a.meshes[1];
    if (m) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox, H = b.max.y - b.min.y; hw = a.height / H * Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z); }
    const tall = 2.35 + a.height * 0.25, k = tall / a.height, side = id ? (this.r.filter(r => r.side === at).length > 1 ? -at : at) : n ? (n % 2 ? -this.side : this.side) : (this.side = S.d > 0 ? 1 : -1);   // the first one pops out on the side the kart is on, then they alternate
    const r = { a, side, from, k, h: tall, hw: hw * k, want: 3 + n * 1.5, du: 6, d: OUT, tdu: 6, td: OUT, born: 0, joy: 0, shake: 0, c: Math.random(), state: 'run' };
    this.r.push(r); this.plan(r, true); r.du = r.tdu; r.d = r.td; a.root.visible = true;
    if (!calmOn() && !from) { const p = this.g.T.pos(S.u + r.du, r.side * r.d); p.y = 0.8; fx.puff(p, 6, 1.7, 0xfff0cf, this.g.T.heading(S.u), S.speed * 0.9); }
    this.callQ = id ? null : { id: a.id, t: S.t };      // the listening race: no other call while the child listens
  }
  has(id) { return this.r.some(r => r.a.id === id); }
  // built ahead of time and drawn tiny for two frames, so nothing is left to load when it hops out
  prep(id) {
    if (this.stock.some(a => a.id === id && !this.r.some(r => r.a === a))) return; const a = this.build(id);
    a.warm = 3; a.root.visible = true; a.root.scale.setScalar(0.001); for (const m of a.meshes || []) m.frustumCulled = false; a.root.position.copy(this.g.T.pos(this.g.S.u, 0)).y = 1; this.g.scene.add(a.root);
  }
  // off it goes in a puff
  leave(id) {
    const r = this.r.find(r => r.a.id === id); if (!r) return; const { S, T, fx, scene } = this.g;
    if (!calmOn() && r.a.root.visible) fx.puff(r.a.root.position.clone().setY(1.2), 6, 1.7, 0xfff0cf, T.heading(S.u), S.speed * 0.6);
    this.r = this.r.filter(x => x !== r); this.stock = this.stock.filter(x => x !== r.a); scene.remove(r.a.root); r.a.free();
  }
  wrong() { for (const r of this.r) r.shake = 0.6; }

  // a short, quiet animal call after a friend joins, only in silence: any voice line cuts it off
  hush() { if (this.calling) this.g.Sound.stopCall(); this.calling = 0; }
  call(dt) {
    const { S, Sound, Voice } = this.g, q = this.callQ; if (Voice.busy) { this.hush(); this.quiet = 0; } else this.quiet = (this.quiet || 0) + dt;
    if (this.calling && S.t - this.calling > 3) this.calling = 0;
    if (!q) return; if (S.t - q.t > 5 || !Sound.hasCall(q.id)) { this.callQ = null; return; }
    if (this.quiet > 0.35) { this.callQ = null; this.calling = S.t; Sound.animalCall(q.id, 0.3, () => !Voice.busy && this.calling > 0 && S.mode === 'drive' && !S.paused); }
  }

  // ---- where to run: never over a letter bubble, neither now nor in the next second and a half ----
  // screen box around a standing thing: [x, y, half width, half height, size of one unit there], 1 = half the screen height
  box(p, hw, y0, y1, out) {
    const c = this.g.camera, v = this.q.copy(p); v.y = (y0 + y1) / 2; v.applyMatrix4(c.matrixWorldInverse); const z = -v.z; if (z < 1) return null;
    const f = 1 / (z * Math.tan(c.fov * Math.PI / 360)); out[0] = v.x * f; out[1] = v.y * f; out[2] = hw * f; out[3] = (y1 - y0) / 2 * f * 1.03; out[4] = f; return out;
  }
  // a place on the road `D` further along, seen as if the kart (and the camera behind it) were already there
  ahead(u, d, D) {
    const { S, T } = this.g, p = T.pos(u, d, this.v); if (!D) return p;
    const a = this.f || (this.f = new Map()); let f = a.get(D);
    if (!f) { const h = T.heading(S.u) - T.heading(S.u + D); a.set(D, f = { p: T.pos(S.u + D), q: T.pos(S.u), c: Math.cos(h), s: Math.sin(h) }); }
    const x = p.x - f.p.x, z = p.z - f.p.z; return p.set(f.q.x + x * f.c + z * f.s, 0, f.q.z - x * f.s + z * f.c);
  }
  bubbles(D) {
    const { S, T } = this.g, l = [];
    for (const p of S.pickups) {
      if (!p.spr || p.dead) continue; const du = T.delta(S.u, p.u) - D; if (du < -5.5 || du > 120) continue;
      const n = p.near || 4.6, b = clamp(n + (du - 22) * 0.04, n, p.far || 8), y = 3 + (b - 4.6) * 0.3, w = b * (p.glow && p.glow.visible ? 0.72 : 0.5) + 0.35, q = this.box(this.ahead(p.u, p.d, D), w, y - w, y + w, [0, 0, 0, 0]); if (q) l.push(q);
    }
    return l;
  }
  // slide: how far the kart may have steered to the side by then (near things move more on the screen than far ones)
  gap(a, list, slide = 0) { let g = 9; for (const b of list) g = Math.min(g, Math.max(Math.abs(a[0] - b[0] + slide * (a[4] - b[4])) - a[2] - b[2], Math.abs(a[1] - b[1]) - a[3] - b[3])); return g; }
  slides(t) { const d = this.g.S.d; return t ? [Math.max(-6.4 - d, -13 * t), 0, Math.min(6.4 - d, 13 * t)] : [0]; }
  // how much higher than its own height an animal may reach here before it could touch a bubble, wherever the kart steers next
  room(r, base, list) {
    let m = 3; for (const s of this.slides(0.35)) for (const b of list) if (Math.abs(base[0] - b[0] + s * (base[4] - b[4])) < base[2] + b[2] + GAP) m = Math.min(m, (b[1] - b[3] - GAP * 0.6 - base[1] - base[3]) / base[4]);
    return m;
  }
  plan(r, joining) {
    const { S, camera } = this.g, sp = Math.max(12, S.speed), mates = this.r.filter(x => x !== r && x.side === r.side).map(x => this.box(this.ahead(S.u + x.tdu, x.side * x.td, 0), x.hw, 0, x.h, [0, 0, 0, 0])).filter(Boolean), B = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(k => [k * 0.15 * sp, this.bubbles(k * 0.15 * sp)]); let best = 1e9; const o = [0, 0, 0, 0];
    const near = this.r.filter(x => x !== r && x.side === r.side);
    for (const td of [OUT, OUT + 0.5]) for (let du = -26; du <= 17; du = du < -5 ? -5 : du + 1.5) {
      let c = du < -5 ? 45 : Math.abs(du - r.want) * 0.5 + (joining ? 0 : Math.abs(du - r.tdu) * 0.35) + (td - OUT);
      for (const x of near) c += Math.max(0, 6 - (x.born > r.born ? x.tdu - du : du - x.tdu)) * 5;      // the one that joined later stays behind
      B.forEach(([D, list], k) => {
        const b = this.box(this.ahead(S.u + D + du, r.side * td, D), r.hw, 0, r.h * 1.06, o); if (!b) return;
        for (const s of this.slides(k * 0.15)) { const g = this.gap(b, list, s); if (g < GAP) c += (s ? 12 : 30) + (GAP - g) * 80; }
        if (!k) { const m = this.gap(b, mates); if (m < 0.04) c += 14 + (0.04 - m) * 40; c += Math.max(0, Math.abs(b[0]) + b[2] - camera.aspect * 0.97) * 26; if (b[1] - b[3] < -0.5 && Math.abs(b[0]) + b[2] > camera.aspect - 0.42) c += 4; }     // on the screen, and not under the steering buttons
      });
      if (c < best) { best = c; r.tdu = du; r.td = td; }
    }
  }

  // ---- every frame ----
  frame(dt) {
    const { S, T, camera } = this.g, calm = calmOn();
    if (S.kind !== 'letter' && S.kind !== 'call') return;
    if (S.kind === 'call') for (const a of this.stock) if (a.warm > 0 && --a.warm === 0) { a.root.visible = false; for (const m of a.meshes || []) m.frustumCulled = true; }
    if (S.mode === 'intro') { if (S.kind === 'letter') this.warm(); return; }
    if (!this.r.length || !['drive', 'arrive', 'celebrate'].includes(S.mode)) return;
    if (S.mode === 'drive') this.call(dt); else { this.hush(); this.callQ = null; }
    camera.updateMatrixWorld(); this.f = null;
    const now = this.bubbles(0), toGate = S.arch ? T.delta(S.u, S.archU) : 999, rows = { 1: 0, '-1': 0 }, o = [0, 0, 0, 0];
    if (++this.tick % 5 === 0 && S.mode === 'drive' && toGate > 48) this.plan(this.r[(this.tick / 5) % this.r.length]);
    this.r.forEach((r, i) => {
      const row = rows[r.side]++; r.born += dt; if (r.joy) { r.joy += dt; if (r.joy > 0.95) r.joy = 0; } if (r.shake > 0) r.shake -= dt;
      if (S.mode === 'celebrate') return this.dance(r, i, dt, calm);
      let max = 13, still = false;
      if (toGate <= 48) {                                                        // the finish: run ahead, wait in front of the gate and cheer
        const at = toGate - 4.5 - row * 5; r.tdu = at; r.td = OUT - 0.2; max = 24; still = Math.abs(r.du - at) < 0.8 || r.wait; if (still) { r.wait = true; r.du = at; }
      }
      const post = Math.abs(T.delta(S.u + r.du, 8)) < 9 || this.g.bushes().some(b => b.side === r.side && Math.abs(T.delta(S.u + r.du, b.u)) < 5);                             // past the posts of the zoo's entrance: a step towards the road (round a bush too)
      r.du += clamp((r.tdu - r.du) * 3, -max, max) * dt; r.d += clamp(((post ? 10.2 : r.td) - r.d) * 5, -6, 6) * dt;
      const u = S.u + r.du, a = r.a, p = T.pos(u, r.side * r.d, a.root.position), h = T.heading(u);
      a.root.visible = r.du > -24 && !(S.mode === 'arrive' && r.du < -14);
      if (!a.root.visible) return;
      const b = this.box(p, r.hw, 0, r.h * 1.06, o), g = b ? this.gap(b, now) : 9;
      r.gap = g; if (g < GAP && !still) { r.du -= dt * 16; r.d = post ? r.d : Math.min(OUT + 0.6, r.d + dt * 5); }      // too close after all: fall back and outwards at once
      const room = b ? Math.max(0, this.room(r, b, now) - 0.25) : 3; r.room = r.room == null ? room : Math.min(room, r.room + dt * 3);   // hops stay lower than any bubble behind them
      const look = still ? 2.6 : 0.5;
      r.turn = damp(r.turn == null ? look : r.turn, look, 6, dt); a.root.rotation.y = h - r.side * r.turn;
      if (still) this.cheer(r, dt, calm, true); else this.run(r, dt, calm);
      const k = Math.min(1, r.born / 0.42), e = calm ? Math.min(1, k * 1.2) : pop(k), st = calm ? 0 : Math.sin(Math.min(1, r.born / 0.6) * Math.PI * 3) * Math.min(1, r.room + 0.2) * (1 - Math.min(1, r.born / 0.6)) * 0.3;
      const free = still ? 1 : Math.max(0, r.room - (r.y || 0)), up = calm ? 0 : Math.min(1.2, free) * Math.sin(Math.PI * k) * (k < 1 ? 1 : 0);
      a.root.scale.set(r.k * e * (1 - st * 0.6), Math.min(r.k * e * (1 + st), r.k * (1 + (free - up) / (r.h + (r.y || 0)))), r.k * e * (1 - st * 0.6)); p.y = 0.05 + up;
      if (r.from) { const q = Math.min(1, r.born / 0.8), w = q * q * (3 - 2 * q), y = p.y; p.lerpVectors(r.from, p, w); p.y = r.from.y * (1 - w) + y * w + (calm ? 1 : 3) * Math.sin(Math.PI * q); if (q >= 1) r.from = null; }      // out of the bush in one big hop
    });
    this.shadows();
  }
  run(r, dt, calm) {
    const { S, T, fx } = this.g, a = r.a, q0 = r.c % 1, legs = a.gait === 'legs', bird = a.gait === 'bird';
    r.c += dt * (calm ? 1.7 : legs ? 2.5 : bird ? 2.7 : 2.1); const c = r.c * TAU, q = r.c % 1;
    a.update(S.t, 'idle', dt);
    const hop = calm ? 0 : Math.min(1, r.room); let y, sq = 0, pitch = 0, roll = 0;
    if (legs) { y = Math.max(0, Math.sin(c)) * 0.42 * hop; pitch = Math.cos(c) * (calm ? 0.02 : 0.10); sq = (Math.max(0, Math.sin(c)) - 0.4) * 0.07 * hop; a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + [0, 0.7, 3.1, 3.8][i]) * (calm ? 0.45 : 0.85); }); }
    else if (bird) { y = Math.abs(Math.sin(c)) * 0.34 * hop; roll = Math.sin(c) * (calm ? 0.05 : 0.13); a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + i * Math.PI) * (calm ? 0.5 : 0.95); }); if (!calm) a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.5 + Math.sin(c * 2) * 0.38); }); pitch = 0.08; }
    else { y = Math.sin(Math.PI * q) * 0.95 * hop; sq = ((Math.sin(Math.PI * q) - 0.25) * 0.13 - Math.max(0, 1 - Math.min(q, 1 - q) * 8) * 0.14) * (calm ? 0 : 1); pitch = calm ? 0 : -Math.cos(Math.PI * q) * 0.13; roll = calm ? Math.sin(c) * 0.05 : 0; }
    if (a.ears.length && !calm && a.id !== 'elephant') a.ears.forEach((e, i) => { e.rotation.z += (i ? -1 : 1) * Math.cos(c) * 0.10; });
    if (!calm && q < q0) { const p = a.root.position.clone(); p.y = 0.35; fx.puff(p, 1, 0.75, 0xffeecb, T.heading(S.u), S.speed * 0.45); }   // a little sand at every landing
    this.pose(r, y, sq, pitch, roll, calm);
    if (a.head) a.head.rotation.y = -r.side * (0.72 + Math.sin(S.t * 0.9 + a.phase) * 0.22);     // the face turns to the child
  }
  // joy, wiggle and the pose of the moment, shared by running and waiting
  pose(r, y, sq, pitch, roll, calm) {
    const { S } = this.g, a = r.a; let spin = 0;
    if (r.joy && !calm) { const k = r.joy / 0.95; y = Math.max(y, Math.sin(Math.PI * k) * Math.min(1.8, r.room)); spin = TAU * k * k * (3 - 2 * k); sq += Math.sin(Math.PI * k) * 0.08; a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.9 + Math.sin(S.t * 30) * 0.5); }); }
    y = Math.min(y, r.room); sq = Math.min(sq, (r.room - y) / r.h); r.y = y + Math.max(0, sq) * r.h;       // jump, stretch and the leap at the start share the free height
    if (r.shake > 0) roll += Math.sin(r.shake * 34) * r.shake * (calm ? 0.1 : 0.34);
    a.inner.position.y = y / r.k; a.inner.rotation.set(pitch, spin, roll); a.inner.scale.set(1 - sq * 0.7, 1 + sq, 1 - sq * 0.7);
  }
  cheer(r, dt, calm) {
    const a = r.a, S = this.g.S; for (const l of a.legs) l.rotation.x = damp(l.rotation.x, 0, 10, dt);
    a.inner.rotation.x = damp(a.inner.rotation.x, 0, 10, dt); a.inner.rotation.z = calm ? Math.sin(S.t * 2.4) * 0.05 : 0; a.update(S.t, calm ? 'idle' : 'happy', dt);
  }
  // the end: they pop up one after the other beside the new animal and dance in step
  dance(r, i, dt, calm) {
    const { S, fx } = this.g, a = r.a, G = S.stage && S.stage.group; if (!G) return; const spot = S.stage.spots, [x0, z0, h0] = (spot || DANCE)[i];
    // less room on a squarer screen or beside a small animal (the camera stands closer): the group moves together
    const A = this.g.camera.aspect, far = Math.min(19, 8 + (S.stage.animals[0] ? S.stage.animals[0].height * 1.35 : 5) * 1.15), fit = spot ? 1 : Math.min(1, far * (0.554 * A - 0.3 * Math.min(1.4, A / 1.8)) / 12.6), x = x0 * fit, z = z0 * fit, h = h0 * Math.pow(fit, 0.8);
    if (r.state !== 'stage') { r.state = 'stage'; r.born = (spot ? -1.05 : -0.45) - i * 0.22; r.joy = 0; a.phase = 0; a.root.visible = false; G.updateMatrixWorld(); a.root.position.copy(G.localToWorld(this.v.set(x, 0.36, z))); a.root.rotation.y = G.rotation.y - 0.12 - i * 0.06; for (const l of a.legs) l.rotation.x = 0; }
    if (r.born < 0) return;
    if (!a.root.visible) { a.root.visible = true; if (!calm) fx.puff(a.root.position.clone().setY(1.2), 5, 1.4, 0xfff0cf); }
    const e = calm ? Math.min(1, r.born / 0.5) : pop(Math.min(1, r.born / 0.45)), k = h / a.height; a.root.scale.setScalar(k * e);
    const party = !calm && (S.happyT > 0 || (S.t * 0.22) % 1 < 0.45), sway = Math.sin(S.t * (party ? 5.2 : 2.2)) * (calm ? 0.05 : party ? 0.12 : 0.06);
    a.update(S.t, party ? 'happy' : 'idle', dt); a.inner.rotation.x = 0; a.inner.rotation.z = sway;
    this.shadows();
  }
  shadows() {
    const m = this.shadow, d = this.o; let n = 0;
    for (const r of this.r) if (r.a.root.visible) { const p = r.a.root.position, y = r.a.inner.position.y * r.k, s = r.hw * (r.state === 'stage' ? 2.2 : 2.9) * Math.max(0.5, 1 - y * 0.14) * Math.min(1, Math.max(0, r.born) * 3); d.position.set(p.x, r.state === 'stage' ? 0.42 : 0.12, p.z); d.rotation.set(0, r.a.root.rotation.y, 0); d.scale.set(s, 1, s); d.updateMatrix(); m.setMatrixAt(n++, d.matrix); }
    m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true;
  }
}
