// HD lion: sculpted smooth shapes, painted fur colours, a layered mane of ~300 tufts,
// glossy eyes, a whip tail and secondary motion. Faces +Z, stands on y = 0.
// update(t, mode, dt, lookAt?) with mode 'idle' | 'happy' | 'walk'.
import * as THREE from 'three';
import { TAU, clamp, smooth, ellipsoid, lathe, paint, deform, col, mix, fur, gloss, solid, add, group, tuftGeometry, makeEye, onSurface } from './kit.js';

const GOLD = col(0xe58f22), GOLD_DK = col(0xbf6a16), CREAM = col(0xf9dca0), FACE = col(0xf3b452), PINK = col(0xee8f8a);
const MANE = [0x9e3a0c, 0xb24a12, 0x8a300a, 0xc65a18, 0x7a2a08].map(col);

export class HDLion {
  constructor() {
    this.id = 'lion';
    this.root = new THREE.Group(); this.root.name = 'hd:lion';
    this.inner = group(this.root);          // jump / squash
    this.legs = []; this.tail = []; this.ears = []; this.eyes = []; this.brows = [];
    this.blinkT = 1.5; this.mode = 'idle'; this.modeT = 0;
    this.maneV = 0; this.maneY = 0; this.yaw = 0; this.pitch = 0;
    this.build();
    this.height = 4.3;
  }

  build() {
    const I = this.inner;
    // ---- body: one smooth sculpted shape, golden back fading to a cream belly ----
    const bodyG = ellipsoid(0.98, 0.86, 1.45, v => {
      const front = smooth(-0.4, 1.3, v.z);
      v.x *= 1 + 0.12 * front; v.y *= 1 + 0.1 * front;          // deep chest
      if (v.y < 0) v.y *= 1.08;                                // soft belly
    });
    paint(bodyG, (v, n, c) => {
      mix(GOLD, CREAM, smooth(-0.05, -0.7, n.y), c);
      if (n.y > 0.75) c.lerp(GOLD_DK, (n.y - 0.75) * 1.6);
    });
    this.body = group(I, 0, 1.78, -0.05);
    add(this.body, bodyG, fur());

    // ---- legs (pivot at the hip so they can swing) ----
    const legG = lathe([[0, 0.1], [0.3, 0.02], [0.33, -0.25], [0.27, -0.65], [0.24, -1.0], [0.27, -1.18], [0, -1.26]], 20, 24);
    paint(legG, (v, n, c) => mix(GOLD, CREAM, smooth(-0.75, -1.05, v.y), c));
    const pawG = paint(ellipsoid(0.31, 0.17, 0.37), (v, n, c) => c.copy(CREAM));
    const toeG = paint(ellipsoid(0.1, 0.09, 0.11), (v, n, c) => c.copy(CREAM));
    const thighG = paint(ellipsoid(0.42, 0.62, 0.55), (v, n, c) => mix(GOLD, CREAM, smooth(0, -0.9, n.y), c));
    for (const [sx, sz, back] of [[1, 0.88, 0], [-1, 0.88, 0], [1, -0.88, 1], [-1, -0.88, 1]]) {
      const hipY = 1.38;
      const L = group(I, sx * 0.5, hipY, sz);
      add(L, legG, fur());
      if (back) add(L, thighG, fur(), sx * 0.08, 0.1, -0.05);
      const paw = group(L, 0, -hipY + 0.15, 0.1);
      add(paw, pawG, fur());
      for (const tx of [-0.14, 0, 0.14]) add(paw, toeG, fur(), tx, -0.03, 0.3);
      this.legs.push(L);
    }

    // ---- head ----
    const H = this.head = group(I, 0, 2.92, 1.32);
    const headR = new THREE.Vector3(0.9, 0.8, 0.78);
    const headG = ellipsoid(headR.x, headR.y, headR.z, v => { if (v.y < 0) v.x *= 1 + 0.1 * smooth(0, -0.6, v.y); });
    paint(headG, (v, n, c) => mix(GOLD, FACE, smooth(0.45, 0.95, n.z), c));
    add(H, headG, fur());
    // forehead stripe down to the nose
    add(H, paint(ellipsoid(0.2, 0.34, 0.14), (v, n, c) => c.copy(FACE)), fur(), 0, 0.12, 0.7);
    // muzzle: two puffy cheeks + chin
    const puffR = new THREE.Vector3(0.3, 0.25, 0.27);
    const puffG = paint(ellipsoid(puffR.x, puffR.y, puffR.z), (v, n, c) => c.copy(CREAM));
    const puffs = [];
    for (const s of [-1, 1]) { const p = new THREE.Vector3(s * 0.2, -0.24, 0.66); add(H, puffG, fur(), p.x, p.y, p.z); puffs.push([p, s]); }
    add(H, paint(ellipsoid(0.2, 0.15, 0.18), (v, n, c) => c.copy(CREAM)), fur(), 0, -0.45, 0.6);
    // whisker dots
    const dotG = ellipsoid(0.022, 0.022, 0.012, null, 10, 8);
    for (const [p, s] of puffs) for (const [dx, dy] of [[0.35, 0.1], [0.6, 0.0], [0.45, -0.25]])
      add(H, dotG, solid(0x8a4b22), ...onSurface(p, puffR, new THREE.Vector3(s * dx, dy, 0.85)).toArray()).castShadow = false;
    // nose: soft rounded triangle, glossy
    const noseG = ellipsoid(0.17, 0.12, 0.12, v => { v.x *= 1 - 0.45 * smooth(0.1, -0.12, v.y); });
    add(H, noseG, gloss(0x6e3326, 0.3), 0, -0.05, 0.9);
    // little mouth
    const mouth = new THREE.CatmullRomCurve3([[-0.16, -0.34, 0.9], [-0.07, -0.41, 0.855], [0, -0.335, 0.85], [0.07, -0.41, 0.855], [0.16, -0.34, 0.9]].map(a => new THREE.Vector3(...a)));
    add(H, new THREE.TubeGeometry(mouth, 24, 0.016, 6), solid(0x5a2a1c, 0.5)).castShadow = false;
    // eyes + brows
    for (const s of [-1, 1]) {
      const dir = new THREE.Vector3(s * 0.36, 0.2, 0.9);
      const pos = onSurface(new THREE.Vector3(), headR, dir).multiplyScalar(0.94);
      const e = makeEye(H, pos, new THREE.Vector3(s * 0.22, 0.05, 1), 0.21, 0x7a3e12);
      this.eyes.push(e);
      const b = group(H, pos.x - s * 0.01, pos.y + 0.27, pos.z - 0.02); b.rotation.z = s * 0.18;
      add(b, paint(ellipsoid(0.12, 0.035, 0.05), (v, n, c) => c.copy(GOLD_DK)), fur());
      this.brows.push(b);
    }
    // ears
    for (const s of [-1, 1]) {
      const e = group(H, s * 0.56, 0.6, -0.08); e.rotation.z = -s * 0.35;
      add(e, paint(ellipsoid(0.27, 0.26, 0.13), (v, n, c) => c.copy(GOLD)), fur());
      add(e, paint(ellipsoid(0.16, 0.15, 0.06), (v, n, c) => mix(PINK, GOLD, smooth(0.08, 0.16, Math.hypot(v.x, v.y)), c)), fur(), 0, -0.01, 0.08);
      this.ears.push(e);
    }

    // ---- mane: layered tufts around the face, spilling over the neck and chest ----
    this.mane = group(H, 0, -0.05, -0.12);
    const tuft = tuftGeometry(0.62, 0.21, 0.45);
    const mat = fur(0xffb070, 0.9);
    const rnd = mulberry(7);
    const N = 560, mane = new THREE.InstancedMesh(tuft, mat, N);
    mane.castShadow = true; mane.receiveShadow = true;
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
    const pos = new THREE.Vector3(), sc = new THREE.Vector3(), d = new THREE.Vector3(), c = new THREE.Color();
    let k = 0;
    const R = new THREE.Vector3(0.98, 0.98, 0.72);
    for (let i = 0; i < 900 && k < N; i++) {
      // Fibonacci directions
      const y = 1 - (i + 0.5) / 900 * 2, r = Math.sqrt(1 - y * y), th = i * 2.39996;
      d.set(Math.cos(th) * r, y, Math.sin(th) * r);
      if (d.z > 0.5) continue;                       // keep the face clear
      if (rnd() > 0.7) continue;                     // thin to ~N, randomly
      const rim = smooth(-0.2, 0.5, d.z);             // 1 = ring right around the face
      pos.set(d.x * R.x, d.y * R.y, d.z * R.z).multiplyScalar(0.88);
      const out = d.clone(); out.z -= 0.35 * (1 - rim); out.y -= 0.15; out.normalize();
      q.setFromUnitVectors(up, out);
      q2.setFromAxisAngle(up, rnd() * TAU); q.multiply(q2);
      const s = (0.85 + rnd() * 0.45) * (1.05 - 0.25 * rim) * (d.y < -0.3 ? 1.15 : 1);
      sc.set(s, s * (0.9 + rnd() * 0.3), s);
      m4.compose(pos, q, sc); mane.setMatrixAt(k, m4);
      c.copy(MANE[(rnd() * MANE.length) | 0]).lerp(col(0xd8701e), rim * 0.55);
      mane.setColorAt(k, c); k++;
    }
    mane.count = k;
    this.mane.add(mane);
    // a soft back-of-mane blob so no gaps show through
    add(this.mane, paint(ellipsoid(0.95, 0.95, 0.55), (v, n, c) => c.copy(MANE[2])), fur(0xffc080, 0.9), 0, -0.05, -0.12);

    // ---- tail: a chain of segments that waves like a whip, with a dark tuft ----
    const segG = lathe([[0, -0.02], [0.075, 0.0], [0.07, 0.2], [0, 0.22]], 10, 10);
    paint(segG, (v, n, c) => c.copy(GOLD));
    let parent = group(I, 0, 2.05, -1.42); parent.rotation.x = -2.2;
    this.tailBase = parent;
    for (let i = 0; i < 9; i++) {
      add(parent, segG, fur());
      const next = group(parent, 0, 0.19, 0); next.rotation.x = 0.16; this.tail.push(next); parent = next;
    }
    const tip = new THREE.InstancedMesh(tuftGeometry(0.4, 0.12, 0.15), fur(0xffc080, 0.9), 14);
    for (let i = 0; i < 14; i++) {
      const a = i / 14 * TAU, dd = new THREE.Vector3(Math.cos(a) * 0.6, 1, Math.sin(a) * 0.6).normalize();
      q.setFromUnitVectors(up, dd); m4.compose(new THREE.Vector3(0, 0.02, 0), q, new THREE.Vector3(1, 1, 1)); tip.setMatrixAt(i, m4);
      tip.setColorAt(i, MANE[(i * 3) % MANE.length].clone().multiplyScalar(0.8));
    }
    tip.castShadow = true; parent.add(tip);
  }

  setMode(mode) { if (mode !== this.mode) { this.mode = mode; this.modeT = 0; } }

  update(t, dt = 1 / 60, lookAt = null) {
    const mode = this.mode; this.modeT += dt; const mt = this.modeT;
    // blink (occasionally double)
    this.blinkT -= dt;
    let lid = 1; if (this.blinkT < 0.13) lid = Math.max(0.08, Math.abs(this.blinkT - 0.065) / 0.065);
    if (this.blinkT < 0) this.blinkT = 1.8 + Math.random() * 3.2;
    for (const e of this.eyes) e.lid.scale.y = lid;
    // breathing
    const br = Math.sin(t * 2.1);
    this.body.scale.set(1 + br * 0.012, 1 + br * 0.02, 1);

    // where the head wants to look
    let yaw = Math.sin(t * 0.37) * 0.35 + Math.sin(t * 0.91) * 0.1, pitch = Math.sin(t * 0.6) * 0.06;
    if (lookAt) {
      const hp = this.head.getWorldPosition(new THREE.Vector3());
      const loc = this.root.worldToLocal(lookAt.clone()), h = this.root.worldToLocal(hp.clone());
      const dx = loc.x - h.x, dz = loc.z - h.z, dy = loc.y - h.y;
      const want = Math.atan2(dx, dz);
      if (Math.abs(want) < 1.6) { yaw = clamp(want, -0.75, 0.75) + Math.sin(t * 0.7) * 0.06; pitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.25, 0.3); }
    }
    let y = 0, sqY = 1, tailAmp = 0.22, tailSpd = 2.2, earFlick = Math.max(0, Math.sin(t * 1.3) - 0.92) * 6;
    for (const L of this.legs) L.rotation.x *= 0.85;

    if (mode === 'happy') {
      // anticipation squash -> jump -> land squash, repeating
      const c = (mt % 1.1) / 1.1;
      if (c < 0.16) sqY = 1 - 0.14 * Math.sin(c / 0.16 * Math.PI);
      else if (c < 0.72) { const j = (c - 0.16) / 0.56; y = Math.sin(j * Math.PI) * 1.25; sqY = 1 + 0.08 * Math.sin(j * Math.PI); }
      else if (c < 0.9) sqY = 1 - 0.12 * Math.sin((c - 0.72) / 0.18 * Math.PI);
      yaw = Math.sin(mt * 5) * 0.2; pitch = -0.2;
      tailAmp = 0.5; tailSpd = 9; earFlick = 0.4;
      const fold = c > 0.16 && c < 0.72 ? 0.45 : 0;
      this.legs[0].rotation.x = this.legs[1].rotation.x = -fold; this.legs[2].rotation.x = this.legs[3].rotation.x = fold;
    } else if (mode === 'walk') {
      const w = t * 6.5;
      this.legs[0].rotation.x = Math.sin(w) * 0.5; this.legs[3].rotation.x = Math.sin(w) * 0.5;
      this.legs[1].rotation.x = -Math.sin(w) * 0.5; this.legs[2].rotation.x = -Math.sin(w) * 0.5;
      y = Math.abs(Math.cos(w)) * 0.1; pitch += Math.sin(w * 2) * 0.04; tailAmp = 0.35; tailSpd = 6.5;
    }
    this.inner.position.y = y;
    this.inner.scale.set(1 + (1 - sqY) * 0.6, sqY, 1 + (1 - sqY) * 0.6);
    // smooth head motion
    this.yaw += (yaw - this.yaw) * Math.min(1, dt * 4); this.pitch += (pitch - this.pitch) * Math.min(1, dt * 4);
    this.head.rotation.set(this.pitch, this.yaw, Math.sin(t * 0.5) * 0.04);
    // eyes follow a bit further than the head
    for (const e of this.eyes) { e.look.position.x = clamp(this.yaw * 0.05, -0.04, 0.04); e.look.position.y = clamp(-this.pitch * 0.05, -0.03, 0.03); }
    // brows lift when happy
    for (let i = 0; i < 2; i++) this.brows[i].position.y += ((mode === 'happy' ? 0.06 : 0) + this.eyes[i].g.position.y + 0.27 - this.brows[i].position.y) * 0.15;
    // ears
    this.ears[0].rotation.x = earFlick * 0.3; this.ears[1].rotation.x = Math.max(0, Math.sin(t * 1.1 + 2) - 0.93) * 2;
    // mane: springy secondary motion (lags behind jumps), gentle breeze otherwise
    const target = -(y - (this._lastY ?? y)) * 4;
    this._lastY = y;
    this.maneV += (target - this.maneY) * 0.25; this.maneV *= 0.72; this.maneY += this.maneV;
    this.mane.position.y = -0.05 + clamp(this.maneY, -0.12, 0.12);
    const ms = 1 + clamp(-this.maneY, -0.1, 0.1) * 0.4 + Math.sin(t * 1.7) * 0.008;
    this.mane.scale.set(ms, 2 - ms, ms);
    this.mane.rotation.z = Math.sin(t * 0.9) * 0.025;
    // tail whip: each segment follows the one before it a little later
    for (let i = 0; i < this.tail.length; i++) {
      const s = this.tail[i];
      s.rotation.z = Math.sin(t * tailSpd - i * 0.55) * tailAmp * (0.3 + i / this.tail.length);
      s.rotation.x = 0.16 + (mode === 'happy' ? 0.06 : 0);
    }
    this.tailBase.rotation.x = mode === 'happy' ? -1.6 : -2.2 + Math.sin(t * 0.8) * 0.1;
  }
}

function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
