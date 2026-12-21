// Lion v3: sculpted from smooth SDF shapes (one seamless body, head, legs) and covered in shell fur.
// Faces +Z, stands on y = 0. setMode('idle' | 'happy' | 'walk'); update(t, dt, lookAt?).
import * as THREE from 'three';
import { clamp, smooth, paint, col, mix, gloss, glow, solid, add, group, ellipsoid } from './kit.js';
import { sculpt, sdEllipsoid as E, sdSphere as S, sdCapsule as C, smin, smax } from './sdf.js';
import { furMaterial, addFur } from './fur.js';

const GOLD = col(0xe08a22), GOLD_DK = col(0xb8661a), CREAM = col(0xf7dca8), FACE = col(0xeea445), PINK = col(0xe98c88);
const MANE_DK = col(0x7a2c0a), MANE = col(0xa8420f), MANE_LT = col(0xd06a1e);

let IRIS = null;
function irisTexture() {
  if (IRIS) return IRIS;
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  r.addColorStop(0, '#2a1205'); r.addColorStop(0.3, '#7a3a0c'); r.addColorStop(0.62, '#c9781f'); r.addColorStop(0.86, '#9a5212'); r.addColorStop(1, '#3a1a06');
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  g.globalAlpha = 0.25; g.strokeStyle = '#ffd27a'; g.lineWidth = 2;
  for (let i = 0; i < 70; i++) { const a = i / 70 * Math.PI * 2 + Math.sin(i) * 0.05; g.beginPath(); g.moveTo(128 + Math.cos(a) * 40, 128 + Math.sin(a) * 40); g.lineTo(128 + Math.cos(a) * (95 + (i % 3) * 8), 128 + Math.sin(a) * (95 + (i % 3) * 8)); g.stroke(); }
  g.globalAlpha = 1;
  IRIS = new THREE.CanvasTexture(c); IRIS.colorSpace = THREE.SRGBColorSpace; return IRIS;
}
function planarUV(geo, rx, ry) {
  const p = geo.attributes.position, uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / rx * 0.5 + 0.5; uv[i * 2 + 1] = p.getY(i) / ry * 0.5 + 0.5; }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return geo;
}
function eye(parent, pos, dir, r) {
  const g = group(parent, pos.x, pos.y, pos.z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
  const lid = group(g);
  add(lid, ellipsoid(r, r * 1.08, r * 0.62), gloss(0xfffaf0, 0.18));
  const look = group(lid);
  const irisM = new THREE.MeshPhysicalMaterial({ map: irisTexture(), roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03 });
  add(look, planarUV(ellipsoid(r * 0.78, r * 0.84, r * 0.3), r * 0.78, r * 0.84), irisM, 0, -r * 0.05, r * 0.33);
  add(look, ellipsoid(r * 0.36, r * 0.42, r * 0.12), gloss(0x0b0503, 0.1), 0, -r * 0.05, r * 0.6);
  add(look, ellipsoid(r * 0.2, r * 0.2, r * 0.06), glow(0xffffff), r * 0.28, r * 0.26, r * 0.66).castShadow = false;
  add(look, ellipsoid(r * 0.09, r * 0.09, r * 0.04), glow(0xffffff), -r * 0.22, -r * 0.3, r * 0.63).castShadow = false;
  return { g, lid, look };
}

export class Lion3 {
  constructor({ shells = 1 } = {}) {
    this.id = 'lion'; this.q = shells; // quality multiplier for fur shell counts
    this.root = new THREE.Group(); this.root.name = 'hd3:lion';
    this.inner = group(this.root);
    this.legs = []; this.tail = []; this.ears = []; this.eyes = []; this.brows = [];
    this.blinkT = 1.5; this.mode = 'idle'; this.modeT = 0; this.yaw = 0; this.pitch = 0; this.maneV = 0; this.maneY = 0;
    this.build(); this.height = 4.4;
  }
  fur(o) { return furMaterial({ ...o, shells: Math.max(4, Math.round(o.shells * this.q)) }); }

  build() {
    const I = this.inner;
    // ---------- body: torso, chest, belly, shoulders, haunches and neck blended into one shape ----------
    const body = p => {
      let d = E(p, [0, 1.82, -0.12], [0.9, 0.8, 1.32]);
      d = smin(d, E(p, [0, 1.88, 0.72], [0.86, 0.86, 0.78]), 0.4);
      d = smin(d, E(p, [0, 1.55, -0.1], [0.74, 0.58, 1.05]), 0.3);
      for (const s of [-1, 1]) {
        d = smin(d, E(p, [s * 0.46, 1.62, 0.86], [0.36, 0.55, 0.42]), 0.25);
        d = smin(d, E(p, [s * 0.5, 1.74, -0.95], [0.42, 0.62, 0.6]), 0.3);
      }
      d = smin(d, C(p, [0, 2.1, 0.9], [0, 2.75, 1.25], 0.56, 0.5), 0.3);
      return d;
    };
    const bodyG = sculpt(body, [0, 2.0, 0.05], 1.85, 64);
    paint(bodyG, (v, n, c) => { mix(GOLD, CREAM, smooth(-0.05, -0.75, n.y), c); if (n.y > 0.7) c.lerp(GOLD_DK, (n.y - 0.7) * 1.4); });
    this.body = group(I);
    addFur(add(this.body, bodyG, null), this.fur({ shells: 14, length: 0.075, density: 30, droop: 0.5, clump: 0.6 }));

    // ---------- legs: one smooth leg + paw + toes, pivoting at the hip ----------
    const legSdf = top => p => {
      let d = C(p, [0, 0.05, 0], [0, -1.02, 0.02], top, 0.21);
      d = smin(d, E(p, [0, -1.2, 0.1], [0.29, 0.16, 0.35]), 0.12);
      for (const tx of [-0.13, 0, 0.13]) d = smin(d, S(p, [tx, -1.24, 0.38], 0.095), 0.06);
      return d;
    };
    const legFur = this.fur({ shells: 10, length: 0.05, density: 34, droop: 0.6, clump: 0.5 });
    const legPaint = g => paint(g, (v, n, c) => mix(GOLD, CREAM, smooth(-0.72, -1.0, v.y), c));
    const frontG = legPaint(sculpt(legSdf(0.3), [0, -0.6, 0.1], 0.85, 44)), backG = legPaint(sculpt(legSdf(0.34), [0, -0.6, 0.1], 0.85, 44));
    for (const [sx, sz, back] of [[1, 0.86, 0], [-1, 0.86, 0], [1, -0.9, 1], [-1, -0.9, 1]]) {
      const L = group(I, sx * 0.48, 1.36, sz);
      addFur(add(L, back ? backG : frontG, null), legFur);
      this.legs.push(L);
    }

    // ---------- head ----------
    const H = this.head = group(I, 0, 2.95, 1.38);
    const eyeAt = s => new THREE.Vector3(s * 0.31, 0.15, 0.62);
    const head = p => {
      let d = E(p, [0, 0, 0], [0.86, 0.76, 0.74]);
      for (const s of [-1, 1]) d = smin(d, E(p, [s * 0.2, -0.25, 0.6], [0.3, 0.24, 0.27]), 0.14);
      d = smin(d, E(p, [0, -0.46, 0.52], [0.2, 0.14, 0.18]), 0.12);
      d = smin(d, E(p, [0, 0.08, 0.62], [0.17, 0.3, 0.16]), 0.18);
      for (const s of [-1, 1]) { const e = eyeAt(s); d = smin(d, E(p, [s * 0.3, 0.36, 0.56], [0.22, 0.08, 0.14]), 0.12); d = smax(d, -S(p, [e.x, e.y, e.z + 0.03], 0.19), 0.06); }
      return d;
    };
    const headG = sculpt(head, [0, -0.05, 0.05], 1.0, 64);
    paint(headG, (v, n, c) => {
      mix(GOLD, FACE, smooth(0.35, 0.9, n.z), c);
      const muzzle = smooth(0.42, 0.55, v.z) * smooth(-0.05, -0.18, v.y); c.lerp(CREAM, muzzle);
      c.lerp(CREAM, smooth(-0.35, -0.55, v.y) * smooth(0.2, 0.4, v.z));
    });
    addFur(add(H, headG, null), this.fur({ shells: 10, length: 0.04, density: 40, droop: 0.3, clump: 0.4, root: 0.6 }));
    // nose (glossy, soft triangle) and mouth
    add(H, ellipsoid(0.16, 0.11, 0.11, v => { v.x *= 1 - 0.45 * smooth(0.1, -0.11, v.y); }), gloss(0x5e2a1f, 0.3), 0, -0.07, 0.83);
    // big open smile with a tongue, bent to follow the muzzle
    const sm = new THREE.Shape(); sm.moveTo(-0.21, 0.05); sm.quadraticCurveTo(0, -0.02, 0.21, 0.05); sm.bezierCurveTo(0.17, -0.17, -0.17, -0.17, -0.21, 0.05);
    const bend = g => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) - 1.3 * p.getX(i) ** 2 - 0.5 * p.getY(i) ** 2); g.computeVertexNormals(); return g; };
    this.mouth = group(H, 0, -0.33, 0.885);
    add(this.mouth, bend(new THREE.ShapeGeometry(sm, 16)), solid(0x4a1210, 0.6)).castShadow = false;
    const tg = new THREE.Shape(); tg.absellipse(0, -0.095, 0.095, 0.045, 0, Math.PI * 2);
    add(this.mouth, bend(new THREE.ShapeGeometry(tg, 16)).translate(0, 0, 0.004), solid(0xff6f7d, 0.45)).castShadow = false;
    const lip = new THREE.CatmullRomCurve3([[-0.23, 0.07, -0.07], [-0.1, 0.02, -0.013], [0, 0.0, 0.002], [0.1, 0.02, -0.013], [0.23, 0.07, -0.07]].map(a => new THREE.Vector3(...a)));
    add(this.mouth, new THREE.TubeGeometry(lip, 20, 0.016, 6), solid(0x4a1a12, 0.5)).castShadow = false;
    // eyebrows: short furry arches, lifted for a happy look
    const browFur = this.fur({ shells: 6, length: 0.03, density: 50, droop: 0 });
    for (const s of [-1, 1]) {
      const b = group(H, s * 0.31, 0.43, 0.6); b.rotation.set(-0.3, s * 0.35, s * 0.22);
      const bg = paint(ellipsoid(0.13, 0.035, 0.05, v => { v.y += -1.2 * v.x * v.x; }), (v, n, c) => c.copy(GOLD_DK).multiplyScalar(0.8));
      addFur(add(b, bg, null), browFur); this.brows.push(b);
    }
    for (const s of [-1, 1]) for (const [dx, dy] of [[0.13, -0.2], [0.24, -0.22], [0.18, -0.3]]) add(H, ellipsoid(0.02, 0.02, 0.012, null, 8, 6), solid(0x6a3418), s * (0.2 + dx * 0.6), dy, 0.86 - dx * 0.25).castShadow = false;
    for (const s of [-1, 1]) {
      const e = eyeAt(s), ey = eye(H, e, new THREE.Vector3(s * 0.25, 0.06, 1), 0.19); this.eyes.push(ey);
    }
    // ears
    const earFur = this.fur({ shells: 8, length: 0.035, density: 40, droop: 0.2 });
    for (const s of [-1, 1]) {
      const e = group(H, s * 0.55, 0.58, -0.05); e.rotation.z = -s * 0.35;
      const eg = sculpt(p => smax(E(p, [0, 0, 0], [0.27, 0.26, 0.13]), -E(p, [0, -0.02, 0.12], [0.17, 0.16, 0.08]), 0.04), [0, 0, 0], 0.35, 32);
      paint(eg, (v, n, c) => mix(GOLD, PINK, smooth(0.0, 0.08, v.z) * (1 - smooth(0.12, 0.2, Math.hypot(v.x, v.y + 0.02))), c));
      addFur(add(e, eg, null), earFur);
      this.ears.push(e);
    }

    // ---------- mane: a big ruff of long fur framing the face and covering the neck ----------
    this.mane = group(H, 0, 0, 0);
    const mane = p => {
      let d = E(p, [0, -0.08, -0.22], [1.02, 1.0, 0.7]);
      d = smin(d, E(p, [0, -0.78, -0.05], [0.88, 0.62, 0.72]), 0.35);
      d = smax(d, -E(p, [0, -0.08, 0.5], [0.8, 0.76, 0.62]), 0.18);
      return d;
    };
    const maneG = sculpt(mane, [0, -0.3, -0.1], 1.6, 56);
    paint(maneG, (v, n, c) => { mix(MANE_DK, MANE, smooth(-1, 0.6, v.y), c); c.lerp(MANE_LT, smooth(0.0, 0.45, v.z) * 0.6); });
    addFur(add(this.mane, maneG, null), this.fur({ shells: 28, length: 0.34, density: 13, droop: 0.9, clump: 0.85, tip: 1.6, root: 0.35, wind: 1.4 }));

    // ---------- tail: whip chain + furry tuft ----------
    const segG = paint(sculpt(p => C(p, [0, 0, 0], [0, 0.2, 0], 0.075, 0.07), [0, 0.1, 0], 0.18, 20), (v, n, c) => c.copy(GOLD));
    let parent = group(I, 0, 2.0, -1.38); parent.rotation.x = -2.2; this.tailBase = parent;
    for (let i = 0; i < 9; i++) { add(parent, segG, solid(0xd8861f, 0.85)); const nx = group(parent, 0, 0.19, 0); nx.rotation.x = 0.16; this.tail.push(nx); parent = nx; }
    const tuftG = paint(sculpt(p => E(p, [0, 0.12, 0], [0.13, 0.2, 0.13]), [0, 0.12, 0], 0.3, 28), (v, n, c) => c.copy(MANE));
    addFur(add(parent, tuftG, null), this.fur({ shells: 14, length: 0.16, density: 18, droop: 0.6, clump: 0.8, tip: 1.5 }));
  }

  setMode(mode) { if (mode !== this.mode) { this.mode = mode; this.modeT = 0; } }

  update(t, dt = 1 / 60, lookAt = null) {
    const mode = this.mode; this.modeT += dt; const mt = this.modeT;
    this.blinkT -= dt;
    let lid = 1; if (this.blinkT < 0.13) lid = Math.max(0.08, Math.abs(this.blinkT - 0.065) / 0.065);
    if (this.blinkT < 0) this.blinkT = 1.8 + Math.random() * 3.2;
    for (const e of this.eyes) e.lid.scale.y = lid;
    const br = Math.sin(t * 2.1); this.body.scale.set(1 + br * 0.01, 1 + br * 0.016, 1);
    let yaw = Math.sin(t * 0.37) * 0.35 + Math.sin(t * 0.91) * 0.1, pitch = Math.sin(t * 0.6) * 0.06;
    if (lookAt) {
      const loc = this.root.worldToLocal(lookAt.clone()), h = this.head.position;
      const dx = loc.x - h.x, dz = loc.z - h.z, dy = loc.y - h.y, want = Math.atan2(dx, dz);
      if (Math.abs(want) < 1.6) { yaw = clamp(want, -0.7, 0.7) + Math.sin(t * 0.7) * 0.06; pitch = clamp(-Math.atan2(dy, Math.hypot(dx, dz)), -0.25, 0.3); }
    }
    let y = 0, sq = 1, tailAmp = 0.22, tailSpd = 2.2;
    for (const L of this.legs) L.rotation.x *= 0.85;
    if (mode === 'happy') {
      const c = (mt % 1.1) / 1.1;
      if (c < 0.16) sq = 1 - 0.14 * Math.sin(c / 0.16 * Math.PI);
      else if (c < 0.72) { const j = (c - 0.16) / 0.56; y = Math.sin(j * Math.PI) * 1.25; sq = 1 + 0.08 * Math.sin(j * Math.PI); }
      else if (c < 0.9) sq = 1 - 0.12 * Math.sin((c - 0.72) / 0.18 * Math.PI);
      yaw = Math.sin(mt * 5) * 0.2; pitch = -0.2; tailAmp = 0.5; tailSpd = 9;
      const fold = c > 0.16 && c < 0.72 ? 0.45 : 0;
      this.legs[0].rotation.x = this.legs[1].rotation.x = -fold; this.legs[2].rotation.x = this.legs[3].rotation.x = fold;
    } else if (mode === 'walk') {
      const w = t * 6.5, a = Math.sin(w) * 0.5;
      this.legs[0].rotation.x = this.legs[3].rotation.x = a; this.legs[1].rotation.x = this.legs[2].rotation.x = -a;
      y = Math.abs(Math.cos(w)) * 0.1; pitch += Math.sin(w * 2) * 0.04; tailAmp = 0.35; tailSpd = 6.5;
    }
    this.inner.position.y = y;
    this.inner.scale.set(1 + (1 - sq) * 0.6, sq, 1 + (1 - sq) * 0.6);
    const k = Math.min(1, dt * 4); this.yaw += (yaw - this.yaw) * k; this.pitch += (pitch - this.pitch) * k;
    this.head.rotation.set(this.pitch, this.yaw, Math.sin(t * 0.5) * 0.04);
    for (const e of this.eyes) { e.look.position.x = clamp(this.yaw * 0.05, -0.035, 0.035); e.look.position.y = clamp(-this.pitch * 0.05, -0.03, 0.03); }
    for (const b of this.brows) b.position.y += (0.43 + (mode === 'happy' ? 0.05 : 0) + Math.max(0, Math.sin(t * 0.8) - 0.9) * 0.3 - b.position.y) * 0.2;
    this.mouth.scale.y += ((mode === 'happy' ? 1.35 : 1) - this.mouth.scale.y) * 0.2;
    this.ears[0].rotation.x = Math.max(0, Math.sin(t * 1.3) - 0.92) * 2; this.ears[1].rotation.x = Math.max(0, Math.sin(t * 1.1 + 2) - 0.93) * 2;
    // springy mane
    const target = -(y - (this._ly ?? y)) * 4; this._ly = y;
    this.maneV += (target - this.maneY) * 0.25; this.maneV *= 0.72; this.maneY += this.maneV;
    this.mane.position.y = clamp(this.maneY, -0.12, 0.12);
    const ms = 1 + clamp(-this.maneY, -0.1, 0.1) * 0.4; this.mane.scale.set(ms, 2 - ms, ms);
    for (let i = 0; i < this.tail.length; i++) this.tail[i].rotation.z = Math.sin(t * tailSpd - i * 0.55) * tailAmp * (0.3 + i / this.tail.length);
    this.tailBase.rotation.x = mode === 'happy' ? -1.6 : -2.2 + Math.sin(t * 0.8) * 0.1;
  }
}
