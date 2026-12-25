// The zoo: looping road, scenery, enclosures (habitats), kart, gate arch, pickups and confetti.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toon } from './animals.js';
import { INK, cel, inkMaterial, smoothNormals, outlineAll } from './toon.js';
import { makeFriend } from './friends.js';
import { BIOMES } from './data.js';
import { canvasTexture, signTexture, bubbleTexture, FONT } from './text.js';
import { arDigits } from './data.js';
import { buildSky, buildHills, buildClouds } from './sky.js';

const TAU = Math.PI * 2;
const V3 = THREE.Vector3;
export function rng(seed) { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- materials ----------
export const lam = c => cel(c);

// Merge many painted pieces into one mesh with colours per point plus its ink outline: two draw calls however many colours.
// `cell` splits a big batch into squares of the ground, so what is behind the camera is not drawn.
export class Batch {
  constructor() { this.list = []; this.far = false; }      // far = true: what is added next is only seen from a distance, so it gets simpler shapes
  add(geo, color, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) { if (this.far && FAR.has(geo)) geo = FAR.get(geo); this.list.push({ geo, color, m: new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz)), x, z, ink: true }); }
  // a painted mark: part of the surface, so it has no outline of its own
  dab(...a) { if (this.far && a[0] === G.ico0) return; this.add(...a); this.list[this.list.length - 1].ink = false; }
  build(parent, { cast = true, cell = 0, ink = [0.02, 0.09] } = {}) {
    const cells = new Map(), out = [];
    for (const p of this.list) { const k = cell ? Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell) : ''; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
    const v = new V3(), nm = new THREE.Matrix3(), c = new THREE.Color();
    for (const ps of cells.values()) {
      ps.sort((a, b) => b.ink - a.ink);
      let n = 0, idx = 0, inkIdx = 0; for (const p of ps) { smoothNormals(p.geo); const k = p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; n += p.geo.attributes.position.count; idx += k; if (p.ink) inkIdx += k; }
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), sn = new Float32Array(n * 3), col = new Float32Array(n * 3), ix = new Uint32Array(idx); let o = 0, q = 0;
      for (const p of ps) {
        const A = p.geo.attributes, N = A.position.count; nm.getNormalMatrix(p.m); c.set(p.color);
        for (let i = 0; i < N; i++) {
          const j = (o + i) * 3;
          v.fromBufferAttribute(A.position, i).applyMatrix4(p.m); pos[j] = v.x; pos[j + 1] = v.y; pos[j + 2] = v.z;
          v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize(); nor[j] = v.x; nor[j + 1] = v.y; nor[j + 2] = v.z;
          v.fromBufferAttribute(A.sn, i).applyMatrix3(nm).normalize(); sn[j] = v.x; sn[j + 1] = v.y; sn[j + 2] = v.z;
          col[j] = c.r; col[j + 1] = c.g; col[j + 2] = c.b;
        }
        if (p.geo.index) for (let i = 0; i < p.geo.index.count; i++) ix[q++] = o + p.geo.index.getX(i); else for (let i = 0; i < N; i++) ix[q++] = o + i;
        o += N;
      }
      const g = new THREE.BufferGeometry(), set = (g, k, a) => g.setAttribute(k, a instanceof THREE.BufferAttribute ? a : new THREE.BufferAttribute(a, 3));
      set(g, 'position', pos); set(g, 'normal', nor); set(g, 'sn', sn); set(g, 'color', col); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, cel(0xffffff, { vertexColors: true })); m.castShadow = cast; m.userData.inked = true; parent.add(m); out.push(m);
      if (inkIdx) {
        const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'sn']) set(h, k, g.attributes[k]); h.setIndex(g.index); h.setDrawRange(0, inkIdx); h.boundingSphere = g.boundingSphere;
        const l = new THREE.Mesh(h, inkMaterial(...ink)); l.userData.ink = true; parent.add(l); out.push(l);
      }
    }
    this.list = []; return out;
  }
}

// shared shapes: soft and round, like the animals
const lathe = (pts, seg = 9) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), seg);
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = f(p.getX(i), p.getY(i), p.getZ(i)); p.setXYZ(i, ...q); } g.computeVertexNormals(); return g; };
const G = {
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  cyl6: new THREE.CylinderGeometry(1, 1, 1, 7),
  cone: new THREE.ConeGeometry(1, 1, 9),
  ico: new THREE.SphereGeometry(1, 11, 8), ico0: new THREE.IcosahedronGeometry(1, 0),
  dodec: new THREE.DodecahedronGeometry(1, 0),
  box: new RoundedBoxGeometry(1, 1, 1, 1, 0.12), plank: new THREE.BoxGeometry(1, 1, 1), stone: new THREE.SphereGeometry(1, 8, 5),
  sph: new THREE.SphereGeometry(1, 14, 10),
  disc: new THREE.CircleGeometry(1, 14).rotateX(-Math.PI / 2),
  trunk: lathe([[0.95, 0], [0.62, 0.12], [0.46, 0.35], [0.42, 0.7], [0.52, 1]]),                              // flared at the foot
  post: lathe([[1, 0], [1, 0.86], [0.72, 0.97], [0, 1]], 7),
  // one tier of a pine: a bell with a wavy hem
  tier: bend(lathe([[0, 0.02], [0.55, 0.0], [1, -0.02], [0.92, 0.16], [0.6, 0.48], [0.3, 0.8], [0.09, 0.98], [0, 1]], 20), (x, y, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), k = Math.max(0, r - 0.5) * 2; const f = 1 + 0.09 * k * Math.cos(a * 5); return [x * f, y - 0.09 * k * Math.cos(a * 5), z * f]; }),
  leaf: bend(new THREE.SphereGeometry(1, 10, 6), (x, y, z) => { const u = (x + 1) / 2, w = Math.sin(Math.PI * Math.pow(u, 0.7)); return [x + 1, y * 0.17 + 0.30 * Math.sin(u * 2.2) - 1.15 * u * u, z * 0.42 * (0.35 + 0.65 * w)]; }),
  // cheap shapes for the flowers and the flag strings
  blade: new THREE.ConeGeometry(1, 1, 4, 1, true).translate(0, 0.5, 0), stem: new THREE.CylinderGeometry(1, 1, 1, 3, 1, true).translate(0, 0.5, 0),
  daisy: bend(new THREE.ConeGeometry(1, 0.3, 15, 1, true), (x, y, z) => { const k = Math.round(Math.atan2(x, z) / Math.PI * 7.5 + 15) % 3 ? 1 : 0.55; return [x * k, y, z * k]; }),
  flag: new THREE.CylinderGeometry(1, 0.02, 1, 3).rotateY(Math.PI / 2).scale(1, 1, 0.12).translate(0, -0.5, 0),
  hill: lathe([[1, 0], [0.93, 0.16], [0.78, 0.42], [0.56, 0.72], [0.3, 0.93], [0.1, 0.995], [0, 1]], 22)
};
const FAR = new Map([[G.ico, new THREE.SphereGeometry(1, 7, 5)], [G.sph, new THREE.SphereGeometry(1, 7, 5)], [G.trunk, lathe([[0.95, 0], [0.46, 0.3], [0.52, 1]], 5)],
  [G.tier, lathe([[0, 0], [1, -0.02], [0.6, 0.48], [0, 1]], 9)], [G.leaf, bend(new THREE.SphereGeometry(1, 5, 3), (x, y, z) => { const u = (x + 1) / 2; return [x + 1, y * 0.17 + 0.30 * Math.sin(u * 2.2) - 1.15 * u * u, z * 0.42]; })]]);

// ---------- props (added into a Batch) ----------
const tint = (c, k) => { const q = new THREE.Color(c); return q.lerp(new THREE.Color(k > 0 ? 0xf6f7a0 : 0x14523a), Math.abs(k)).getHex(); };
const shade0 = (b, x, z, r, c = 0x6fbd4a) => b.dab(G.disc, c, x + r * 0.12, 0.045, z - r * 0.08, 0, 0, 0, r, 1, r * 0.86);     // flat shadow on the grass
export const PROPS = {
  // a crown of round puffs with a lighter top and painted leaf marks
  crown(b, x, y, z, s, col, puffs) {
    const hi = tint(col, 0.30), lo = tint(col, -0.22), a0 = x * 1.7 + z;
    for (const [px, py, pz, r] of puffs) b.add(G.ico, col, x + px * s, y + py * s, z + pz * s, 0, a0, 0, r * s, r * s * 0.94, r * s);
    for (const [px, py, pz, r] of puffs) if (py >= 0) b.dab(G.ico, hi, x + (px - r * 0.17) * s, y + (py + r * 0.24) * s, z + (pz + r * 0.17) * s, 0, a0, 0, r * s * 0.77, r * s * 0.735, r * s * 0.77);
    for (let k = 0; k < 9; k++) { const p = puffs[k % puffs.length], a = a0 + k * 2.4, e = (k % 3) * 0.35 - 0.25, c = Math.cos(e); b.dab(G.ico0, k % 2 ? lo : hi, x + (p[0] + Math.cos(a) * c * p[3] * 0.96) * s, y + (p[1] + Math.sin(e) * p[3] * 0.92) * s, z + (p[2] + Math.sin(a) * c * p[3] * 0.96) * s, 0, -a, 0.5, 0.07 * s, 0.20 * s, 0.13 * s); }
  },
  roundTree(b, x, z, s = 1, col = 0x5fc24a) {
    const f = Math.sin(x * 12.9 + z * 78.2) > 0 ? 1 : -1; shade0(b, x, z, 2.5 * s);
    b.add(G.trunk, 0x9a6238, x, 0, z, 0, x, 0, 0.95 * s, 3.4 * s, 0.95 * s); b.dab(G.ico, 0x7a4a2a, x + 0.12 * s, 1.5 * s, z + 0.36 * s, 0, 0, 0, 0.14 * s, 0.22 * s, 0.1 * s);
    PROPS.crown(b, x, 4.4 * s, z, s, col, [[0, 0.5, 0, 1.95], [1.35 * f, -0.25, 0.35, 1.3], [-1.35 * f, -0.1, 0.2, 1.42], [0.2 * f, -0.35, 1.05, 1.3], [-0.1 * f, -0.3, -1.05, 1.35], [0.45 * f, 1.45, 0.1, 1.25]]);
  },
  pine(b, x, z, s = 1, col = 0x3fa35c, snow = false) {
    const a = x + z; shade0(b, x, z, 2.3 * s, snow ? 0xc9d6ea : undefined); b.add(G.trunk, 0x8a5533, x, 0, z, 0, 0, 0, 0.75 * s, 2 * s, 0.75 * s);
    [[1.35, 2.45, 2.7], [2.95, 1.95, 2.5], [4.5, 1.4, 2.3]].forEach(([y, r, h], i) => {
      b.add(G.tier, i === 1 ? tint(col, 0.08) : col, x, y * s, z, 0, a + i, 0, r * s, h * s, r * s);
      if (snow) b.dab(G.tier, 0xffffff, x, (y + h * 0.36) * s, z, 0, a + i, 0, r * 0.70 * s, h * 0.68 * s, r * 0.70 * s);
      else for (let k = 0; k < 5; k++) { const t = a + k * 1.26 + i, q = r * 0.66; b.dab(G.ico0, tint(col, k % 2 ? 0.28 : -0.2), x + Math.cos(t) * q * s, (y + h * 0.38) * s, z + Math.sin(t) * q * s, 0, -t, 0.5, 0.07 * s, 0.24 * s, 0.13 * s); }
    });
  },
  snowPine(b, x, z, s = 1) { PROPS.pine(b, x, z, s, 0x3a9468, true); },
  acacia(b, x, z, s = 1) {
    shade0(b, x, z, 2.6 * s, 0xd3a950); b.add(G.trunk, 0x9a6238, x, 0, z, 0, 0, 0.06, 0.8 * s, 4.6 * s, 0.8 * s); b.add(G.cyl6, 0x9a6238, x + 0.8 * s, 3.4 * s, z, 0, 0, -0.9, 0.16 * s, 2 * s, 0.16 * s);
    const c = 0x8cc24a, hi = tint(c, 0.32); for (const [px, py, pz, r] of [[0, 5, 0, 2.3], [1.9, 4.6, 0.3, 1.6], [-1.9, 4.7, 0.2, 1.7], [0.4, 5.55, -0.2, 1.5]]) { b.add(G.ico, c, x + px * s, py * s, z + pz * s, 0, 0, 0, r * s, r * 0.42 * s, r * 0.85 * s); b.dab(G.ico, hi, x + (px - r * 0.12) * s, (py + r * 0.115) * s, z + (pz + r * 0.1) * s, 0, 0, 0, r * 0.77 * s, r * 0.325 * s, r * 0.65 * s); }
  },
  palm(b, x, z, s = 1) {
    shade0(b, x, z, 2.2 * s);
    for (let k = 0; k < 6; k++) b.add(G.trunk, k % 2 ? 0xc08a52 : 0xb07a45, x + k * k * 0.035 * s, k * 0.95 * s, z, 0, 0, -0.02 * k, 0.62 * s * (1 - k * 0.05), 1.05 * s, 0.62 * s * (1 - k * 0.05));
    const X0 = x + 0.95 * s, Y0 = 5.7 * s; for (let k = 0; k < 7; k++) b.add(G.leaf, k % 2 ? 0x4db052 : 0x62c459, X0, Y0, z, 0, k / 7 * TAU + 0.3, 0.1, 1.55 * s, 1.7 * s, 1.7 * s);
    for (let k = 0; k < 3; k++) b.add(G.ico, 0x8a5533, X0 + Math.cos(k * 2.1 + 0.6) * 0.42 * s, Y0 - 0.25 * s, z + Math.sin(k * 2.1 + 0.6) * 0.42 * s, 0, 0, 0, 0.34 * s);
  },
  cactus(b, x, z, s = 1) {
    const c = 0x5cbf86, hi = 0x9be0ae; shade0(b, x, z, 1.1 * s, 0xd8a95e);
    const arm = (X, Y, r, h) => { b.add(G.cyl, c, x + X * s, (Y + h / 2) * s, z, 0, 0, 0, r * s, h * s, r * s); b.add(G.sph, c, x + X * s, (Y + h) * s, z, 0, 0, 0, r * s); for (const t of [-0.5, 0.5]) for (let y = 0.25; y < h; y += 0.5) b.dab(G.ico0, hi, x + (X + Math.sin(t) * r) * s, (Y + y) * s, z + Math.cos(t) * r * s, 0, t, 0, 0.05 * s, 0.14 * s, 0.03 * s); };
    arm(0, 0, 0.58, 3.2); arm(1.05, 1.5, 0.32, 1.1); arm(-1.0, 1.1, 0.30, 1.0);
    b.add(G.cyl6, c, x + 0.7 * s, 1.5 * s, z, 0, 0, Math.PI / 2, 0.3 * s, 0.75 * s, 0.3 * s); b.add(G.cyl6, c, x - 0.65 * s, 1.1 * s, z, 0, 0, Math.PI / 2, 0.28 * s, 0.75 * s, 0.28 * s);
    for (let k = 0; k < 5; k++) b.add(G.ico0, 0xff7fa5, x + Math.cos(k * 1.26) * 0.22 * s, 3.8 * s, z + Math.sin(k * 1.26) * 0.22 * s, 0, 0, 0, 0.2 * s); b.dab(G.ico0, 0xffe066, x, 3.95 * s, z, 0, 0, 0, 0.14 * s);
  },
  rock(b, x, z, s = 1, col = 0xb4b2c2, top = 0) {
    shade0(b, x, z, 1.5 * s, top ? 0xc9d6ea : undefined); b.add(G.dodec, col, x, 0.5 * s, z, x, z, 0, 1.3 * s, 0.95 * s, 1.1 * s); b.add(G.dodec, tint(col, 0.10), x + 1.15 * s, 0.3 * s, z + 0.35 * s, z, x, 0, 0.6 * s, 0.5 * s, 0.6 * s);
    if (top) b.add(G.ico, top, x, 1.05 * s, z, 0, 1, 0, 0.98 * s, 0.4 * s, 0.85 * s);
  },
  snowRock(b, x, z, s = 1) { PROPS.rock(b, x, z, s, 0xb9c0d6, 0xffffff); },
  grass(b, x, z, s = 1, col = 0xdcb43c) { for (let k = 0; k < 5; k++) b.add(G.cone, k % 2 ? col : tint(col, 0.2), x + (k - 2) * 0.24 * s, (k % 2 ? 0.45 : 0.62) * s, z + (k % 2) * 0.2 * s, 0, 0, -(k - 2) * 0.22, 0.17 * s, (k % 2 ? 0.95 : 1.3) * s, 0.12 * s); },
  reed(b, x, z, s = 1) { for (let k = 0; k < 4; k++) { const X = x + k * 0.32 * s, Z = z + (k % 2) * 0.3, h = (2.2 + (k % 3) * 0.35) * s; b.add(G.cyl6, 0x67a845, X, h / 2, Z, 0, 0, 0, 0.07, h, 0.07); b.add(G.sph, 0x94592f, X, h, Z, 0, 0, 0, 0.17, 0.42 * s, 0.17); } b.add(G.leaf, 0x7cc258, x + 0.3, 0.1, z, 0, 0.6, 1.1, 0.7 * s, 0.6 * s, 0.6 * s); },
  log(b, x, z, s = 1) { b.add(G.cyl, 0xa06a3c, x, 0.5 * s, z, 0, 0.6, Math.PI / 2, 0.5 * s, 3 * s, 0.5 * s); for (const e of [1, -1]) b.add(G.cyl, 0xf0cf94, x + e * Math.cos(0.6) * 1.5 * s, 0.5 * s, z - e * Math.sin(0.6) * 1.5 * s, 0, 0.6, Math.PI / 2, 0.4 * s, 0.06 * s, 0.4 * s); },
  mushroom(b, x, z, s = 1) { b.add(G.post, 0xfff3e0, x, 0, z, 0, 0, 0, 0.24 * s, 0.9 * s, 0.24 * s); b.add(G.sph, 0xf0504a, x, 0.85 * s, z, 0, 0, 0, 0.66 * s, 0.42 * s, 0.66 * s); for (let k = 0; k < 5; k++) b.dab(G.ico0, 0xfffaf2, x + Math.cos(k * 1.26 + 0.5) * 0.44 * s, 1.08 * s, z + Math.sin(k * 1.26 + 0.5) * 0.44 * s, 0, 0, 0, 0.13 * s, 0.1 * s, 0.13 * s); },
  hay(b, x, z, s = 1) { b.add(G.cyl, 0xf6ca58, x, 0.8 * s, z, 0, 0.4, Math.PI / 2, 0.8 * s, 1.6 * s, 0.8 * s); for (const e of [0.45, -0.45]) b.add(G.cyl, 0xd99a3a, x + e * Math.cos(0.4) * s, 0.8 * s, z - e * Math.sin(0.4) * s, 0, 0.4, Math.PI / 2, 0.83 * s, 0.12 * s, 0.83 * s); },
  flower(b, x, z, s = 1, col = 0xff6b9e) { b.dab(G.cyl6, 0x55a83a, x, 0.42 * s, z, 0, 0, 0, 0.055, 0.84 * s, 0.055); for (let k = 0; k < 5; k++) { const a = k * 1.2566 + x; b.add(G.ico0, col, x + Math.cos(a) * 0.23 * s, 0.9 * s, z + Math.sin(a) * 0.23 * s, 0, 0, 0, 0.2 * s, 0.13 * s, 0.2 * s); } b.dab(G.ico0, 0xffd43b, x, 0.98 * s, z, 0, 0, 0, 0.16 * s); },
  // a clump of daisies in a tuft of leaves; few triangles, because there are hundreds along the road
  clump(b, x, z, s = 1, col = 0xff6b9e) {
    for (let k = 0; k < 3; k++) { const a = x + k * 2.1; b.dab(G.blade, k % 2 ? 0x4fa83c : 0x66bf48, x + Math.cos(a) * 0.3 * s, 0, z + Math.sin(a) * 0.3 * s, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45, 0.3 * s, 0.85 * s, 0.3 * s); }
    for (let k = 0; k < 4; k++) { const a = x * 3 + k * 1.9, d = k ? 0.68 * s : 0, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = (k ? 0.72 + (k % 2) * 0.22 : 1.12) * s, r = (k ? 0.36 : 0.46) * s; b.dab(G.stem, 0x4fa83c, X, 0, Z, 0, 0, 0, 0.06, h, 0.06); b.add(G.daisy, col, X, h, Z, 0.45, a, 0, r, r, r); b.dab(G.blade, col === 0xffd23f ? 0xff8a3d : 0xffd23f, X, h + 0.1 * r, Z + 0.1 * r, 0.45, a, 0, r * 0.42, r * 0.42, r * 0.42); }
  },
  // a little house in a mushroom; it faces the direction `ry`
  house(b, x, z, s = 1, ry = 0, cap = 0xff5c7a) {
    const put = (f, g, c, X, Y, Z, rx, sx, sy, sz, r2 = 0) => b[f](g, c, x + (X * Math.cos(ry) + Z * Math.sin(ry)) * s, Y * s, z + (Z * Math.cos(ry) - X * Math.sin(ry)) * s, rx, ry + r2, 0, sx * s, sy * s, sz * s);
    shade0(b, x, z, 2.7 * s); put('add', G.trunk, 0xfff0d2, 0, 0, 0, 0, 2.3, 2.5, 2.3); put('add', G.sph, 0xffe0b0, 0, 2.25, 0, 0, 2.1, 0.35, 2.1); put('add', G.hill, cap, 0, 2.2, 0, 0, 2.75, 2.1, 2.75);
    for (let k = 0; k < 9; k++) { const q = k * 2.4, e = [0.25, 0.62, 0.86][k % 3], n = 0.40 - (k % 3) * 0.04; put('dab', G.sph, 0xfff6e3, Math.sin(q) * e * 2.68, 2.2 + 2.1 * Math.pow(1 - e * e, 0.6), Math.cos(q) * e * 2.68, 0, n, n * 0.8, n); }
    put('add', G.post, 0x9a6238, 0, 0, 1.12, 0, 0.55, 1.45, 0.24); put('dab', G.sph, 0xffd23f, 0.26, 0.72, 1.4, 0, 0.09, 0.09, 0.09); put('add', G.cyl, 0xe58a5a, -1.05, 3.8, -0.5, 0, 0.27, 1.3, 0.27);
  },
  bush(b, x, z, s = 1, col = 0x4fb54a) { shade0(b, x, z, 1.9 * s); PROPS.crown(b, x, 0.75 * s, z, s, col, [[0, 0.15, 0, 1.1], [0.95, 0, 0.2, 0.8], [-0.95, 0, 0.15, 0.85], [0.1, 0, 0.75, 0.7]]); for (let k = 0; k < 4; k++) b.add(G.ico0, 0xff6b8b, x + Math.cos(k * 1.6 + x) * 0.98 * s, (1.0 + (k % 2) * 0.35) * s, z + Math.sin(k * 1.6 + x) * 0.98 * s, 0, 0, 0, 0.14 * s); },
  snowman(b, x, z, s = 1) { b.add(G.sph, 0xffffff, x, 0.9 * s, z, 0, 0, 0, 0.9 * s); b.add(G.sph, 0xffffff, x, 2.1 * s, z, 0, 0, 0, 0.65 * s); b.add(G.cone, 0xff922b, x, 2.1 * s, z + 0.8 * s, Math.PI / 2, 0, 0, 0.12 * s, 0.5 * s, 0.12 * s); for (const e of [1, -1]) b.dab(G.ico0, 0x1c1216, x + e * 0.24 * s, 2.28 * s, z + 0.6 * s, 0, 0, 0, 0.09 * s); b.add(G.cyl, 0xf0504a, x, 1.62 * s, z, 0, 0, 0, 0.6 * s, 0.22 * s, 0.6 * s); b.add(G.cyl, 0x4a4560, x, 2.68 * s, z, 0, 0, 0, 0.7 * s, 0.1 * s, 0.7 * s); b.add(G.cyl, 0x4a4560, x, 2.95 * s, z, 0, 0, 0, 0.45 * s, 0.55 * s, 0.45 * s); },
  birdhouse(b, x, z, s = 1) { b.add(G.post, 0x9a6238, x, 0, z, 0, 0, 0, 0.16, 3 * s, 0.16); b.add(G.box, 0xffc145, x, 3.3 * s, z, 0, 0, 0, 1.1 * s, 1.1 * s, 1 * s); b.dab(G.sph, 0x4a2a1a, x, 3.35 * s, z + 0.47 * s, 0, 0, 0, 0.24 * s, 0.24 * s, 0.08 * s); b.add(G.cone, 0xf0504a, x, 4.15 * s, z, 0, Math.PI / 4, 0, 1.1 * s, 0.8 * s, 1.1 * s); },
  appleTree(b, x, z, s = 1) { PROPS.roundTree(b, x, z, s, 0x5abf4e); for (let k = 0; k < 8; k++) { const a = k * 0.82; b.add(G.ico, 0xff4a4a, x + Math.cos(a) * 2.35 * s, (3.7 + (k % 3) * 0.8) * s, z + Math.sin(a) * 2.2 * s, 0, 0, 0, 0.34 * s); } },
  lamp(b, x, z) { b.add(G.post, 0x5b5a78, x, 0, z, 0, 0, 0, 0.42, 0.7, 0.42); b.add(G.cyl6, 0x5b5a78, x, 2.6, z, 0, 0, 0, 0.17, 4.6, 0.17); b.add(G.sph, 0xfff0b0, x, 5.35, z, 0, 0, 0, 0.66); b.add(G.cone, 0x5b5a78, x, 6.05, z, 0, 0, 0, 0.62, 0.5, 0.62); },
  balloons(b, x, z, s = 1) { const cols = [0xff5a78, 0xffd23f, 0x4cc9f0, 0x7fe08a, 0xc58bff]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; const bx = x + Math.cos(a) * 0.8 * s, bz = z + Math.sin(a) * 0.8 * s, by = (5.5 + (k % 2) * 0.8) * s; b.dab(G.cyl6, 0xf8f9fa, (x + bx) / 2, by / 2, (z + bz) / 2, 0, 0, 0, 0.03, by, 0.03); b.add(G.sph, cols[k], bx, by + 0.7 * s, bz, 0, 0, 0, 0.75 * s, 0.9 * s, 0.75 * s); b.dab(G.sph, 0xffffff, bx - 0.28 * s, by + 1.05 * s, bz + 0.52 * s, 0, 0, 0.5, 0.12 * s, 0.2 * s, 0.1 * s); } }
};
const BIOME_PROP = {
  acacia: PROPS.acacia, rock: PROPS.rock, grass: PROPS.grass, reed: PROPS.reed, pine: PROPS.pine, log: PROPS.log, mushroom: PROPS.mushroom,
  palm: PROPS.palm, cactus: PROPS.cactus, hay: PROPS.hay, round: PROPS.roundTree, flower: PROPS.flower, snowrock: PROPS.snowRock, snowman: PROPS.snowman,
  bush: PROPS.bush, birdhouse: PROPS.birdhouse, appletree: PROPS.appleTree, water: null
};

// ---------- track ----------
export const HALF_W = 8.5, CURB = 1.3, FENCE = 14, LANE = 6.4, GATE_U = 8;      // GATE_U = where the entrance gate stands
const CP = [[0, -160], [95, -150], [165, -95], [175, -15], [125, 40], [160, 110], [100, 170], [10, 150], [-60, 185], [-150, 150], [-180, 65], [-125, 5], [-175, -70], [-115, -145]];

export function buildTrack() {
  const curve = new THREE.CatmullRomCurve3(CP.map(([x, z]) => new V3(x, 0, z)), true, 'centripetal');
  const N = 1400;
  const pts = [], nor = [], hd = [];
  for (let i = 0; i < N; i++) {
    const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u).setY(0).normalize();
    pts.push(p); nor.push(new V3(t.z, 0, -t.x)); hd.push(Math.atan2(t.x, t.z));
  }
  const L = curve.getLength(), SP = L / N;
  const wrapU = u => ((u % L) + L) % L;
  const tmp = new V3(), tmpN = new V3();
  return {
    pts, nor, hd, N, L, SP, wrapU,
    // position at distance u along the road, lateral offset d (positive = left)
    pos(u, d = 0, out = new V3()) {
      const s = wrapU(u) / SP, i = Math.floor(s) % N, j = (i + 1) % N, f = s - Math.floor(s);
      out.lerpVectors(pts[i], pts[j], f);
      tmpN.lerpVectors(nor[i], nor[j], f).normalize();
      return out.addScaledVector(tmpN, d);
    },
    normal(u, out = new V3()) { const s = wrapU(u) / SP, i = Math.floor(s) % N, j = (i + 1) % N, f = s - Math.floor(s); return out.lerpVectors(nor[i], nor[j], f).normalize(); },
    heading(u) {
      const s = wrapU(u) / SP, i = Math.floor(s) % N, j = (i + 1) % N, f = s - Math.floor(s);
      let d = hd[j] - hd[i]; d = Math.atan2(Math.sin(d), Math.cos(d)); return hd[i] + d * f;
    },
    // signed shortest distance from a to b along the loop
    delta(a, b) { let d = wrapU(b) - wrapU(a); if (d > L / 2) d -= L; if (d < -L / 2) d += L; return d; },
    clearance(x, z, skipU, skipR) { // min distance from point to road centre line (optionally ignoring part of the loop)
      let m = 1e9;
      for (let i = 0; i < N; i += 2) {
        if (skipU != null && Math.abs(this.delta(skipU, i * SP)) < skipR) continue;
        const dx = x - pts[i].x, dz = z - pts[i].z, dd = dx * dx + dz * dz; if (dd < m) m = dd;
      }
      return Math.sqrt(m);
    }
  };
}

function ribbon(scene, T, offA, offB, y, colorFn, skip, mat) {
  const { N, pts, nor } = T;
  const pos = [], col = [], idx = [], nrm = [];
  for (let i = 0; i <= N; i++) {
    const j = i % N;
    const a = pts[j].clone().addScaledVector(nor[j], offA), b = pts[j].clone().addScaledVector(nor[j], offB);
    pos.push(a.x, y, a.z, b.x, y, b.z); nrm.push(0, 1, 0, 0, 1, 0);
    const c = colorFn(i); col.push(c.r, c.g, c.b, c.r, c.g, c.b);
  }
  for (let i = 0; i < N; i++) { if (skip && skip(i)) continue; const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.Mesh(g, mat || new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
  m.receiveShadow = true; scene.add(m); return m;
}

// a rounded kerb along the road: painted blocks with an ink joint between them and ink along both edges
function kerb(scene, T, side, blocks, step = 8) {
  const { N, pts, nor } = T, prof = [[0, 0.04], [0.10, 0.34], [0.38, 0.5], [0.92, 0.5], [1.2, 0.34], [CURB, 0.04]], pos = [], nrm = [], col = [], idx = [], c = new THREE.Color(), ink = new THREE.Color(INK);
  for (let i = 0; i < N; i += 2) {
    const b = Math.floor(i / step), joint = i % step === 0; c.set(blocks[b % blocks.length]);
    for (let k = 0; k < prof.length - 1; k++) {
      const v = pos.length / 3, up = [0.35, 0.8, 1, 0.8, 0.35][k], out = [-0.94, -0.6, 0, 0.6, 0.94][k];
      for (const e of [0, 1]) { const j = (i + e * (joint ? 0.5 : 2) + (joint ? 0 : 0)) % N, j0 = Math.floor(j), f = j - j0, p = pts[j0].clone().lerp(pts[(j0 + 1) % N], f), n = nor[j0]; for (const q of [k, k + 1]) { const d = side * (HALF_W + prof[q][0]); pos.push(p.x + n.x * d, prof[q][1], p.z + n.z * d); nrm.push(n.x * side * out, up, n.z * side * out); const u = joint ? ink : c; col.push(u.r, u.g, u.b); } }
      if (joint) { const j0 = i % N, p = pts[j0].clone().lerp(pts[(j0 + 1) % N], 0.5), n = nor[j0], p2 = pts[(i + 2) % N], n2 = nor[(i + 2) % N]; for (const [P, M] of [[p, n], [p2, n2]]) for (const q of [k, k + 1]) { const d = side * (HALF_W + prof[q][0]); pos.push(P.x + M.x * d, prof[q][1], P.z + M.z * d); nrm.push(M.x * side * out, up, M.z * side * out); col.push(c.r, c.g, c.b); } idx.push(v + 4, v + 6, v + 5, v + 5, v + 6, v + 7); }
      idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3);
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, cel(0xffffff, { vertexColors: true, side: THREE.DoubleSide })); scene.add(m); return m;
}

// ---------- the static zoo ----------
export function buildZoo(scene, T) {
  let setBanner = () => {};
  const R = rng(4242);
  const C = h => new THREE.Color(h);
  buildSky(scene);
  // ground
  // painted grass: flat patches of two greens with little tufts, one tile = 36 units
  const grassTex = canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#92da66'; g.fillRect(0, 0, w, h); g.fillStyle = '#8ad65f'; for (let k = 0; k < 2; k++) g.fillRect(k * w / 2, 0, w / 4, h);      // mown in two tones
    const r = rng(9), wrap = (x, y, R, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -R && x + dx < w + R && y + dy > -R && y + dy < h + R) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
    for (let i = 0; i < 16; i++) { const R = 60 + r() * 90, n = 9, a = Array.from({ length: n }, () => R * (0.75 + r() * 0.3)), c = i % 2 ? '#88d15c' : '#9de373'; wrap(r() * w, r() * h, R * 1.2, () => { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= n; k++) { const q = k / n * TAU, q0 = (k - 0.5) / n * TAU, R1 = a[k % n]; k ? g.quadraticCurveTo(Math.cos(q0) * R1 * 1.12, Math.sin(q0) * R1 * 0.8, Math.cos(q) * R1, Math.sin(q) * R1 * 0.72) : g.moveTo(R1, 0); } g.fill(); }); }
    for (let i = 0; i < 70; i++) { const s = 9 + r() * 8, c = i % 3 ? '#6fbd4a' : '#b5ee8b'; wrap(r() * w, r() * h, 40, () => { g.fillStyle = c; for (const t of [-0.6, 0, 0.6]) { g.save(); g.rotate(t); g.beginPath(); g.moveTo(-s * 0.2, 0); g.quadraticCurveTo(-s * 0.12, -s, s * 0.12, -s * 1.35); g.quadraticCurveTo(s * 0.26, -s * 0.6, s * 0.2, 0); g.fill(); g.restore(); } }); }
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping; grassTex.repeat.set(50, 50); grassTex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshLambertMaterial({ map: grassTex }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  // road: flat paint with worn patches, white edge lines, round-ended dashes, chunky rainbow kerbs, sand verge
  const roadA = C(0x747a94), inkC = C(INK), edge = C(0x5d6280);
  ribbon(scene, T, -HALF_W, HALF_W, 0.05, () => roadA);
  for (const s of [1, -1]) { ribbon(scene, T, s * (HALF_W - 0.5) - 0.5, s * (HALF_W - 0.5) + 0.5, 0.055, () => edge); ribbon(scene, T, s * (HALF_W - 1.35) - 0.14, s * (HALF_W - 1.35) + 0.14, 0.065, () => C(0xfff6e6)); ribbon(scene, T, s * (HALF_W + CURB / 2) - CURB / 2 - 0.13, s * (HALF_W + CURB / 2) + CURB / 2 + 0.13, 0.06, () => inkC); }
  const rainbow = [0xff6467, 0xff9d55, 0xffd24d, 0x8fd14f, 0x4aa8e8, 0x9a74d6];
  kerb(scene, T, 1, rainbow); kerb(scene, T, -1, rainbow);
  const sand = C(0xf8e3b0), sandE = C(0xe2bf80);
  for (const s of [1, -1]) { const a = HALF_W + CURB, b = FENCE - 0.5, lo = Math.min(s * a, s * b), hi = Math.max(s * a, s * b); ribbon(scene, T, lo, hi, 0.03, () => sand); ribbon(scene, T, s * b - 0.16, s * b + 0.16, 0.035, () => sandE); }
  // flat marks: dashes, worn patches and pebbles, all in one mesh that lies on the road and takes shadows
  {
    const pos = [], col = [], c = new THREE.Color();
    const blob = (u, d, len, wid, y, color, sq = 1) => {        // a rounded patch along the road (sq < 1 = longer straight sides)
      c.set(color); const n = 16, P = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), sq), z = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), sq); const p = T.pos(u + x * len, d + z * wid); P.push([p.x, y, p.z]); }
      const o = T.pos(u, d); for (let k = 0; k < n; k++) { pos.push(o.x, y, o.z, ...P[k], ...P[(k + 1) % n]); for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b); }
    };
    for (let i = 0; i < 260; i++) blob(R() * T.L, (R() - 0.5) * 12.5, 0.8 + R() * 2.6, 0.3 + R() * 0.8, 0.058, R() < 0.5 ? 0x7e859f : 0x6b718b);
    for (let i = 0; i < 420; i++) { const s = R() < 0.5 ? 1 : -1; blob(R() * T.L, s * (HALF_W + CURB + 0.5 + R() * 2.8), 0.12 + R() * 0.3, 0.1 + R() * 0.16, 0.045, R() < 0.5 ? 0xe9cd92 : 0xfff3cf); }
    for (let u = 0; u < T.L - 4; u += 9.4) { blob(u + 2.4, 0, 2.5, 0.5, 0.075, 0x5d6280, 0.45); blob(u + 2.4, 0, 2.36, 0.37, 0.085, 0xfff6e6, 0.45); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m);
  }

  const env = new Batch();
  // wooden fence along both sides: round-topped posts and soft planks
  const step = 4;
  for (let u = 0; u < T.L; u += step) {
    for (const s of [1, -1]) {
      const p = T.pos(u, s * FENCE), q = T.pos(u + step, s * FENCE);
      env.add(G.post, 0xb97a4a, p.x, 0, p.z, 0, 0, 0, 0.3, 1.85, 0.3);
      const mx = (p.x + q.x) / 2, mz = (p.z + q.z) / 2, len = Math.hypot(q.x - p.x, q.z - p.z), ang = Math.atan2(q.x - p.x, q.z - p.z);
      env.add(G.plank, 0xe0a56b, mx, 1.3, mz, 0, ang, 0, 0.18, 0.32, len);
      env.add(G.plank, 0xe0a56b, mx, 0.65, mz, 0, ang, 0, 0.18, 0.32, len);
    }
  }
  // lamps + flowers along the verge
  for (let u = 20; u < T.L; u += 70) { const s = ((u / 70) | 0) % 2 ? 1 : -1; const p = T.pos(u, s * (FENCE + 1.6)); PROPS.lamp(env, p.x, p.z); }
  for (let i = 0; i < 170; i++) {
    const u = R() * T.L, s = R() < 0.5 ? 1 : -1, p = T.pos(u, s * (FENCE + 1.6 + R() * 3.4));
    PROPS.clump(env, p.x, p.z, 0.95 + R() * 0.5, [0xff6b9e, 0xffd23f, 0xffffff, 0xc77dff, 0xff924c][(R() * 5) | 0]);
  }

  // enclosure slots (filled per level with the animals the child already met)
  const slots = [];
  const SLOT_N = 14;
  for (let k = 0; k < SLOT_N; k++) {
    const u = (k + 0.5) / SLOT_N * T.L;
    if (u < 45 || u > T.L - 30) continue;
    for (const s of k % 2 ? [1, -1] : [-1, 1]) {
      const c = T.pos(u, s * (FENCE + 14.5));
      if (T.clearance(c.x, c.z) < FENCE + 12.5) continue;
      const roadP = T.pos(u, 0);
      slots.push({ u, side: s, x: c.x, z: c.z, face: Math.atan2(roadP.x - c.x, roadP.z - c.z) });
      break;
    }
  }
  const nearSlot = (x, z, r) => slots.some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < r * r);

  // mushroom houses set well back, each with a small garden; flag strings along the outside of the fence
  // (each one is its own group in `decor`, so it can step aside when a level's stage is built on its spot)
  const homes = [], decor = [], decorInk = [];
  const place = (e, p) => { const g = new THREE.Group(); g.userData.at = p; decorInk.push(...e.build(g, { cast: false, ink: [0.02, 0.06] }).filter(m => m.userData.ink)); scene.add(g); decor.push(g); };
  for (let k = 0; k < 9; k++) for (const [d, s] of [[21, 1], [21, -1], [27, 1], [27, -1]]) {
    const u = 62 + k * T.L / 9, p = T.pos(u, s * (FENCE + d)); if (T.clearance(p.x, p.z) < FENCE + d - 5 || nearSlot(p.x, p.z, 19)) continue;
    const q = T.pos(u - 22, 0), e = new Batch(); homes.push(p); PROPS.house(e, p.x, p.z, 1.35 + (k % 3) * 0.15, Math.atan2(q.x - p.x, q.z - p.z), [0xff5c7a, 0x8a5cf6, 0xffa53d][k % 3]);
    for (let j = 0; j < 4; j++) { const a = j * 1.7 + k; PROPS.clump(e, p.x + Math.cos(a) * 4.6, p.z + Math.sin(a) * 4.6, 1.3, [0xffd23f, 0xff6b9e, 0xffffff][j % 3]); }
    place(e, p); break;
  }
  for (let k = 0; k < 10; k++) {
    const u0 = 36 + k * T.L / 10, s = k % 2 ? 1 : -1, H = 4.6, W = 15, n = 7, y = t => H - 4.6 * t * (1 - t), e = new Batch();
    const pole = p => { e.add(G.post, 0xfff0d2, p.x, 0, p.z, 0, 0, 0, 0.17, H + 0.25, 0.17); e.add(G.stone, 0xffd23f, p.x, H + 0.4, p.z, 0, 0, 0, 0.3); };
    for (let j = 0; j < 2; j++) {
      const a = T.pos(u0 + j * W, s * (FENCE + 2.4)), b = T.pos(u0 + (j + 1) * W, s * (FENCE + 2.4)), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      if (!j) pole(a); pole(b);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, dy = y((i + 1) / n) - y(i / n); e.dab(G.plank, 0xfff0d2, a.x + dx * t, y(t), a.z + dz * t, -Math.atan2(dy, L / n), ry, 0, 0.07, 0.07, Math.hypot(L / n, dy)); e.add(G.flag, [0xff5c7a, 0xffd23f, 0x5db8ff, 0x7fd35f, 0x8a5cf6][i % 5], a.x + dx * t, y(t), a.z + dz * t, 0, ry + Math.PI / 2, 0, 0.62, 1.15, 0.62); }
    }
    place(e, T.pos(u0 + W, s * (FENCE + 2.4)));
  }
  const nearHome = (x, z) => homes.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 64);

  // trees / bushes / rocks across the park (outside the road and enclosures)
  let placed = 0;
  for (let tries = 0; tries < 9000 && placed < 340; tries++) {
    const x = (R() - 0.5) * 760, z = (R() - 0.5) * 760;
    const cl = T.clearance(x, z);
    if (cl < FENCE + 5 || nearSlot(x, z, 17) || nearHome(x, z)) continue;
    if (x * x + z * z > 420 * 420) continue;
    const k = R(), s = 0.8 + R() * 0.7; env.far = cl > FENCE + 22;
    if (k < 0.45) PROPS.roundTree(env, x, z, s, [0x5fc24a, 0x4fb54a, 0x7acb55, 0x45ad5e][(R() * 4) | 0]);
    else if (k < 0.7) PROPS.pine(env, x, z, s);
    else if (k < 0.85) PROPS.bush(env, x, z, s);
    else if (k < 0.93) PROPS.rock(env, x, z, s);
    else PROPS.palm(env, x, z, s);
    placed++;
  }
  env.far = false;
  // entrance arch at the start
  const arch = new THREE.Group();
  {
    // candy-striped posts and a curved banner, high enough that it leaves the screen before it reaches the HUD
    const b = new Batch(), X = FENCE - 0.6, W = X * 2 - 1.6, HB = 4.1, arc = x => 11.4 + 2 * (1 - (x / (W / 2)) ** 2);
    for (const s of [1, -1]) {
      b.add(G.cyl, 0x8a5cf6, s * X, 0.45, 0, 0, 0, 0, 1.75, 0.9, 1.75); b.add(G.cyl, 0xff5c7a, s * X, 6.6, 0, 0, 0, 0, 1.14, 11.6, 1.14);
      for (let k = 0; k < 4; k++) b.dab(G.cyl, 0xfff6e3, s * X, 2.1 + k * 2.9, 0, 0, 0, 0, 1.16, 1.4, 1.16);
      b.add(G.cyl, 0xffd23f, s * X, 12.6, 0, 0, 0, 0, 1.5, 0.6, 1.5); b.add(G.sph, 0xffd23f, s * X, 13.9, 0, 0, 0, 0, 1.25); for (const e of [1, -1]) b.dab(G.sph, 0xfff6e3, s * X - 0.4, 14.35, e * 0.92, 0, 0, 0, 0.3, 0.38, 0.2);
      PROPS.balloons(b, s * (FENCE + 3), 1.5, 1.2);
    }
    const bow = g => bend(g, (x, y, z) => [x, y + arc(x), z]);
    b.add(bow(new THREE.BoxGeometry(W + 0.8, HB + 0.8, 0.5, 24)), 0xfff6e3, 0, 0, 0);
    b.build(arch);
    // the banner text follows the interface language (redrawn by setBanner)
    const drawBanner = (g, w, h, text) => {
      ['#ff5c7a', '#ff9d45', '#ffc93f', '#7fd35f', '#5db8ff', '#8a5cf6'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); const q = w / 6, l = i ? 25 : -9; g.moveTo(i * q + l, 0); g.lineTo(w, 0); g.lineTo(w, h); g.lineTo(i * q - (i ? 25 : 0), h); g.fill(); });
      const ar = /[؀-ۿ]/.test(text), y = h / 2 + (ar ? 12 : 8);
      g.direction = ar ? 'rtl' : 'ltr'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 ${ar ? 136 : 124}px ${FONT}, sans-serif`;
      g.lineJoin = 'round'; g.lineWidth = 32; g.strokeStyle = '#1c1216'; g.strokeText(text, w / 2, y + 4);
      g.fillStyle = '#fff'; g.fillText(text, w / 2, y);
    };
    const tex = canvasTexture(1024, 176, (g, w, h) => drawBanner(g, w, h, 'حديقة الحروف'));
    setBanner = text => { const c = tex.image; drawBanner(c.getContext('2d'), c.width, c.height, text); tex.needsUpdate = true; };
    const cloth = new THREE.MeshBasicMaterial({ map: tex }), sheet = bow(new THREE.PlaneGeometry(W, HB, 24, 1));
    for (const s of [1, -1]) { const m = new THREE.Mesh(sheet, cloth); if (s < 0) m.rotation.y = Math.PI; m.position.z = s * 0.27; arch.add(m); }
    const p = T.pos(GATE_U, 0); arch.position.set(p.x, 0, p.z); arch.rotation.y = T.heading(GATE_U) + Math.PI;
    scene.add(arch);
  }
  buildHills(scene, rng(77));
  const lines = env.build(scene, { cast: false, cell: 80, ink: [0.02, 0.06] }); // scenery doesn't cast shadows: big saving on phones
  outlineAll(arch);

  const clouds = buildClouds(scene, rng(31));
  return { slots, clouds, arch, setBanner, decor, lines: lines.filter(m => m.userData.ink).concat(decorInk) };
}

// ---------- habitat (enclosure with animals + sign) ----------
export function makeHabitat(biomeName, animalIds, sign, opts = {}) {
  const R = opts.radius || 10.5;
  const biome = BIOMES[biomeName] || BIOMES.savanna;
  const group = new THREE.Group();
  const b = new Batch();
  const r = rng(opts.seed || 7);
  b.add(G.cyl, biome.ground, 0, 0.17, 0, 0, 0, 0, R, 0.34, R);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(R, 40), new THREE.MeshLambertMaterial({ color: biome.ground })); floor.rotation.x = -Math.PI / 2; floor.position.y = 0.35; floor.receiveShadow = true; group.add(floor);
  for (let k = 0; k < 14; k++) { const a = r() * TAU, d = Math.sqrt(r()) * R * 0.86; b.dab(G.disc, new THREE.Color(biome.ground).multiplyScalar(k % 2 ? 0.86 : 1.12).getHex(), Math.sin(a) * d, 0.36, Math.cos(a) * d, 0, a, 0, 0.3 + r() * 0.9, 1, 0.2 + r() * 0.4); }
  // stone border + low fence
  const n = 26;
  for (let k = 0; k < n; k++) {
    const a = k / n * TAU, x = Math.sin(a) * (R + 0.4), z = Math.cos(a) * (R + 0.4);
    b.add(G.stone, k % 2 ? 0xcfcddd : 0xbab8cc, x, 0.28, z, 0, a, 0, 1.15, 0.55, 0.75);
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; // open front so the animal is easy to see
    b.add(G.post, 0xb97a4a, x, 0, z, 0, 0, 0, 0.24, 2.1, 0.24);
    const a2 = (k + 1) / n * TAU;
    if (Math.abs(Math.atan2(Math.sin(a2), Math.cos(a2))) < 0.5) continue;
    const x2 = Math.sin(a2) * (R + 0.4), z2 = Math.cos(a2) * (R + 0.4);
    b.add(G.plank, 0xe0a56b, (x + x2) / 2, 1.5, (z + z2) / 2, 0, Math.atan2(x2 - x, z2 - z), 0, 0.16, 0.3, Math.hypot(x2 - x, z2 - z));
  }
  // biome props in the back half
  const props = biome.props;
  if (props.includes('water')) {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.48, R * 0.48, 0.1, 28), new THREE.MeshLambertMaterial({ color: 0x4dabf7 }));
    w.position.set(-R * 0.25, 0.4, -R * 0.3); w.receiveShadow = true; group.add(w);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.48, 0.2, 6, 28), lam(0xa5d8ff)); rim.rotation.x = Math.PI / 2; rim.position.copy(w.position); rim.position.y = 0.42; group.add(rim);
    for (let k = 0; k < 3; k++) { const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 10), lam(0x69db7c)); pad.position.set(-R * 0.25 + Math.cos(k * 2.1) * R * 0.28, 0.47, -R * 0.3 + Math.sin(k * 2.1) * R * 0.25); group.add(pad); }
  }
  for (let k = 0; k < 9; k++) {
    const name = props[k % props.length]; const f = BIOME_PROP[name];
    if (!f) continue;
    const a = Math.PI * (0.55 + r() * 0.9), d = R * (0.45 + r() * 0.42);
    let x = Math.sin(a) * d; const z = Math.cos(a) * d;
    if (sign && opts.signBack && Math.abs(x + R * 0.45) < (name === 'palm' ? 7 : 5) && z > -R * (name === 'palm' ? 0.9 : 0.62)) x = -x; // keep the name sign in view
    if (name === 'pine' && biomeName === 'snow') PROPS.snowPine(b, x, z, 0.75 + r() * 0.3);
    else f(b, x, z, ['acacia', 'pine', 'palm', 'round'].includes(name) ? 0.75 + r() * 0.3 : 0.8 + r() * 0.5);
  }
  b.build(group, { cast: false });

  // sign at the front facing the road
  let signMesh = null;
  if (sign) {
    const sb = new Batch();
    sb.add(G.cyl6, 0x8a5a33, -1.4, 1.7, 0, 0, 0, 0, 0.15, 3.4, 0.15);
    sb.add(G.cyl6, 0x8a5a33, 1.4, 1.7, 0, 0, 0, 0, 0.15, 3.4, 0.15);
    const sg = new THREE.Group(); sb.build(sg);
    signMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 3.3), new THREE.MeshBasicMaterial({ map: signTexture(sign.big, sign.word), transparent: true }));
    signMesh.position.set(0, 4.3, 0.12); signMesh.userData.ownTex = true; sg.add(signMesh);
    if (opts.signBack) { sg.position.set(-R * 0.5, 0, -R * 0.55); sg.rotation.y = 0.35; sg.scale.setScalar(1.25); }
    else { sg.position.set(R * 0.62, 0, R + 1.4); sg.rotation.y = -0.25; }
    group.add(sg);
  }

  // animals
  const animals = [];
  const cnt = animalIds.length;
  const sc = opts.animalScale || 1;
  animalIds.forEach((id, i) => {
    const a = makeFriend(id);
    let x = 0, z = 0;
    if (cnt > 1) {
      const cols = Math.min(cnt, 5), row = Math.floor(i / cols), col = i % cols, inRow = Math.min(cols, cnt - row * cols);
      x = (col - (inRow - 1) / 2) * (R * 1.5 / Math.max(cols, 2)); z = row ? -R * 0.35 : R * 0.15;
    }
    a.root.position.set(x, 0.36, z);
    a.root.scale.multiplyScalar(sc);
    a.baseScale = a.root.scale.x;
    group.add(a.root); animals.push(a);
  });
  return { group, animals, signMesh, radius: R };
}

// ---------- kart ----------
// look: { body: 'classic' | 'racer' | 'jeep' | 'rocket', hat: 'helmet' | 'cap' | 'safari' | 'bunny' | 'crown', skin: 0-3,
//         driver: 'boy' | 'girl' | <animal id> }
// The returned `pilot` group is the co-pilot seat (an animal friend rides there); `driver` is the driver's
// seat, filled by the caller with the animal when the driver is an animal (the child figure is not built then).
export const SKINS = [0xffd6a5, 0xf1c27d, 0xc68642, 0x8d5524];
export function makeKart(colorHex, look = {}) {
  const body = look.body || 'classic', hat = look.hat || 'helmet', skin = SKINS[look.skin | 0] ?? SKINS[0];
  const root = new THREE.Group();
  const tilt = new THREE.Group(); root.add(tilt);
  const add = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, par = tilt) => { const m = new THREE.Mesh(geo, toon(c)); m.position.set(x, y, z); m.rotation.set(rx, ry, rz); m.castShadow = true; par.add(m); return m; };
  const col = new THREE.Color(colorHex).getHex();
  const dark = 0x2b2d42;
  const pilot = new THREE.Group(); tilt.add(pilot);
  let wheelScale = 1, flagAt = [-0.9, 2.2, -2.2], driverY = 0;
  if (body === 'racer') {
    // low and long, pointed nose, big rear wing
    add(new THREE.BoxGeometry(2.2, 0.55, 4.0), col, 0, 0.75, -0.1);
    add(new THREE.ConeGeometry(1.0, 1.6, 4), col, 0, 0.75, 2.6, Math.PI / 2, Math.PI / 4).scale.set(1.05, 1, 0.5);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.12, 0.12, 3.6), 0xffffff, s * 0.7, 1.04, 0);
    add(new THREE.BoxGeometry(3.0, 0.15, 0.8), dark, 0, 1.95, -2.15);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.15, 0.9, 0.3), dark, s * 0.8, 1.45, -2.1);
    add(new THREE.BoxGeometry(1.8, 0.7, 1.0), dark, 0, 1.25, -0.8);
    pilot.position.set(1.2, 1.1, -0.95); driverY = -0.15; flagAt = [-1.2, 1.9, -2.3];
  } else if (body === 'jeep') {
    // safari jeep: tall box, roll bar, spare wheel, big wheels
    add(new THREE.BoxGeometry(2.6, 1.0, 3.4), col, 0, 1.15, -0.1);
    add(new THREE.BoxGeometry(2.6, 0.5, 1.0), col, 0, 1.4, 1.8);
    add(new THREE.BoxGeometry(2.7, 0.3, 0.4), 0xffffff, 0, 0.85, 2.35);
    for (const s of [-1, 1]) { add(new THREE.BoxGeometry(0.16, 1.6, 0.16), dark, s * 1.15, 2.4, -1.3); add(new THREE.BoxGeometry(0.16, 1.6, 0.16), dark, s * 1.15, 2.4, 0.3); }
    add(new THREE.BoxGeometry(2.46, 0.16, 1.76), dark, 0, 3.2, -0.5);
    const spare = add(new THREE.TorusGeometry(0.5, 0.22, 8, 14), 0x222222, 0, 1.4, -1.95); spare.rotation.y = 0;
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.28, 10, 8), 0xfff3bf, s * 0.85, 1.45, 2.32);
    add(new THREE.BoxGeometry(2.0, 1.0, 1.1), dark, 0, 1.75, -0.8);
    wheelScale = 1.25; pilot.position.set(0, 1.65, -1.45); driverY = 0.3; flagAt = [-1.15, 3.2, -1.3];
  } else if (body === 'rocket') {
    // rocket kart: a tube with a nose cone, fins and a flame
    const tube = add(new THREE.CylinderGeometry(1.05, 1.15, 4.2, 16), col, 0, 1.1, -0.2, Math.PI / 2);
    tube.scale.set(1, 1, 0.78);
    add(new THREE.ConeGeometry(1.05, 1.5, 16), 0xffffff, 0, 1.1, 2.65, Math.PI / 2).scale.set(1, 1, 0.78);
    for (const [s, r] of [[1, 0], [-1, 0], [0, 1]]) add(new THREE.BoxGeometry(r ? 0.12 : 1.1, r ? 1.1 : 0.12, 1.0), 0xff4d6d, s * 0.95, 1.1 + r * 0.95, -2.1);
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.6, 1.4, 12), new THREE.MeshBasicMaterial({ color: 0xffb703 })); flame.rotation.x = -Math.PI / 2; flame.position.set(0, 1.1, -3.0); tilt.add(flame);
    const core = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.9, 10), new THREE.MeshBasicMaterial({ color: 0xfff3bf })); core.rotation.x = -Math.PI / 2; core.position.set(0, 1.1, -2.8); tilt.add(core);
    for (let k = 0; k < 4; k++) add(new THREE.SphereGeometry(0.14, 8, 6), 0x9edcff, Math.cos(k) * 0.2 + (k - 1.5) * 0.45, 1.95, 1.2 - k * 0.05);
    add(new THREE.BoxGeometry(1.8, 0.8, 1.1), dark, 0, 1.7, -0.8);
    pilot.position.set(0, 1.95, -1.75); driverY = 0.15; flagAt = [-0.95, 2.0, -2.3];
  } else {
    add(new THREE.BoxGeometry(2.4, 0.75, 3.5), col, 0, 0.9, -0.1);
    add(new THREE.SphereGeometry(1, 14, 10), col, 0, 0.95, 1.7).scale.set(1.0, 0.45, 1.0);
    add(new THREE.BoxGeometry(2.7, 0.35, 0.5), 0xffffff, 0, 0.75, 2.85);
    add(new THREE.BoxGeometry(2.0, 1.0, 1.1), dark, 0, 1.4, -0.8);
    add(new THREE.BoxGeometry(2.9, 0.28, 0.9), col, 0, 2.05, -2.05);
    for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.28, 0.9, 0.28), dark, s * 0.9, 1.5, -1.95);
    for (const s of [-1, 1]) add(new THREE.SphereGeometry(0.28, 10, 8), 0xfff3bf, s * 0.75, 1.0, 2.6);
    pilot.position.set(0, 2.2, -2.05);
  }
  // child driver (skin tone + hat), or an empty seat for an animal driver
  const drv = new THREE.Group(); drv.position.y = driverY; tilt.add(drv);
  const who = look.driver || 'boy', human = who === 'boy' || who === 'girl';
  const seat = new THREE.Group(); seat.position.set(0, 1.3, -0.45); drv.add(seat);
  const wheelOnly = () => add(new THREE.TorusGeometry(0.38, 0.08, 6, 14), dark, 0, 1.95, 0.55, -0.7, 0, 0, drv);
  if (!human) return finishKart(wheelOnly());
  add(new THREE.CylinderGeometry(0.6, 0.7, 1.1, 12), 0xffffff, 0, 1.85, -0.5, 0, 0, 0, drv);
  add(new THREE.SphereGeometry(0.78, 16, 12), skin, 0, 2.85, -0.35, 0, 0, 0, drv);
  if (who === 'girl') {
    // hair at the back, two pigtails with pink ties, longer lashes: shows under every hat
    const hair = 0x5a3825;
    add(new THREE.SphereGeometry(0.84, 16, 12, 0, TAU, 0, Math.PI * 0.62), hair, 0, 2.9, -0.47, -0.55, 0, 0, drv);
    for (const s of [-1, 1]) {
      add(new THREE.SphereGeometry(0.3, 10, 8), hair, s * 0.86, 2.55, -0.55, 0, 0, 0, drv).scale.set(0.9, 1.35, 0.9);
      add(new THREE.SphereGeometry(0.13, 8, 6), 0xff5c8a, s * 0.8, 2.92, -0.55, 0, 0, 0, drv);
    }
  }
  if (hat === 'helmet') {
    add(new THREE.SphereGeometry(0.86, 16, 12, 0, TAU, 0, Math.PI * 0.55), col, 0, 2.95, -0.42, -0.2, 0, 0, drv);
    add(new THREE.BoxGeometry(1.2, 0.18, 0.5), 0xffffff, 0, 3.25, 0.15, -0.3, 0, 0, drv);
  } else if (hat === 'cap') {
    add(new THREE.SphereGeometry(0.82, 16, 10, 0, TAU, 0, Math.PI * 0.5), 0x3da5ff, 0, 3.05, -0.4, -0.1, 0, 0, drv);
    add(new THREE.CylinderGeometry(0.55, 0.55, 0.08, 16, 1, false, -Math.PI / 2, Math.PI), 0x1c7ed6, 0, 3.08, 0.25, 0, 0, 0, drv).scale.set(1, 1, 1.3);
    add(new THREE.SphereGeometry(0.12, 8, 6), 0xffffff, 0, 3.86, -0.4, 0, 0, 0, drv);
  } else if (hat === 'safari') {
    add(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 20), 0xd4a373, 0, 3.25, -0.38, -0.12, 0, 0, drv);
    add(new THREE.SphereGeometry(0.75, 16, 10, 0, TAU, 0, Math.PI * 0.5), 0xe9c46a, 0, 3.2, -0.4, -0.12, 0, 0, drv);
    add(new THREE.CylinderGeometry(0.76, 0.76, 0.14, 16), 0x6f4518, 0, 3.27, -0.4, -0.12, 0, 0, drv);
  } else if (hat === 'bunny') {
    for (const s of [-1, 1]) {
      const e = add(new THREE.SphereGeometry(0.22, 10, 8), 0xffffff, s * 0.35, 4.0, -0.45, 0, 0, -s * 0.18, drv); e.scale.set(1, 3.0, 0.6);
      const i = add(new THREE.SphereGeometry(0.12, 8, 6), 0xffafcc, s * 0.35, 4.0, -0.33, 0, 0, -s * 0.18, drv); i.scale.set(1, 3.4, 0.4);
    }
    add(new THREE.CylinderGeometry(0.82, 0.82, 0.12, 16), 0xff8fab, 0, 3.3, -0.38, -0.15, 0, 0, drv);
  } else if (hat === 'crown') {
    add(new THREE.CylinderGeometry(0.62, 0.62, 0.42, 14, 1, true), 0xffd60a, 0, 3.55, -0.38, 0, 0, 0, drv).material.side = THREE.DoubleSide;
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; add(new THREE.ConeGeometry(0.13, 0.4, 6), 0xffd60a, Math.cos(a) * 0.6, 3.92, -0.38 + Math.sin(a) * 0.6, 0, 0, 0, drv); add(new THREE.SphereGeometry(0.07, 6, 6), [0xff4d6d, 0x3da5ff, 0x4cd964][k % 3], Math.cos(a) * 0.62, 3.55, -0.38 + Math.sin(a) * 0.62, 0, 0, 0, drv); }
  }
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x1b1b1b });
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), eyeM); e.position.set(s * 0.28, 2.85, 0.38); e.scale.y = 1.3; drv.add(e); }
  for (const s of [-1, 1]) { const c = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 6), new THREE.MeshBasicMaterial({ color: 0xff9eb5 })); c.position.set(s * 0.48, 2.65, 0.3); c.scale.set(1, 0.6, 0.4); drv.add(c); }
  const smileM = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.04, 6, 12, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7a2e2e })); smileM.rotation.z = Math.PI; smileM.position.set(0, 2.62, 0.42); drv.add(smileM);
  if (who === 'girl') for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.02), eyeM); l.position.set(s * 0.36, 3.0, 0.42); l.rotation.z = s * 0.5; drv.add(l); }
  const wheel = wheelOnly();
  for (const s of [-1, 1]) { const arm = add(new THREE.CylinderGeometry(0.14, 0.14, 0.9, 6), 0xffffff, s * 0.45, 2.05, 0.15, 1.1, 0, -s * 0.3, drv); arm.castShadow = false; }
  return finishKart(wheel);
  function finishKart(wheel) {
  const flag = new THREE.Group(); flag.position.set(...flagAt); tilt.add(flag);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 5), toon(0xdee2e6)); pole.position.y = 1.3; flag.add(pole);
  const fl = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.1, 3), toon(0xffd60a)); fl.rotation.z = -Math.PI / 2; fl.position.set(0.55, 2.3, 0); flag.add(fl);
  const wheels = [];
  for (const [x, z, r0, front] of [[-1.4, 1.6, 0.6, true], [1.4, 1.6, 0.6, true], [-1.45, -1.35, 0.75, false], [1.45, -1.35, 0.75, false]]) {
    const r = r0 * wheelScale;
    const steer = new THREE.Group(); steer.position.set(x * (wheelScale > 1 ? 1.06 : 1), r, z);
    const spin = new THREE.Group(); steer.add(spin);
    const tg = new THREE.CylinderGeometry(r, r, 0.65, 14); tg.rotateZ(Math.PI / 2);
    const t = new THREE.Mesh(tg, toon(0x222222)); t.castShadow = true; spin.add(t);
    const hg = new THREE.CylinderGeometry(r * 0.5, r * 0.5, 0.68, 8); hg.rotateZ(Math.PI / 2);
    spin.add(new THREE.Mesh(hg, toon(0xffd60a)));
    tilt.add(steer); wheels.push({ steer, spin, r, front });
  }
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5, 6.2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.12; root.add(shadow);
  outlineAll(root, 0.022, 0.06);
  return { root, tilt, wheels, wheel, flag: fl, pilot, driver: seat, driverId: human ? '' : who };
  }
}
let BLOB = null;
export function blobTex() { if (!BLOB) BLOB = canvasTexture(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 4, 32, 32, 30); r.addColorStop(0, 'rgba(0,0,0,.35)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }); return BLOB; }

// ---------- rainbow gate arch ----------
export function makeArch(big, word) {
  const g = new THREE.Group();
  const cols = [0xff595e, 0xff924c, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93];
  cols.forEach((c, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(FENCE - 2.5 - i * 0.55, 0.32, 8, 40, Math.PI), toon(c));
    t.castShadow = true; g.add(t);
  });
  const b = new Batch();
  for (const s of [1, -1]) { b.add(G.cyl, 0xffffff, s * (FENCE - 4), 0.4, 0, 0, 0, 0, 2.2, 0.8, 2.2); PROPS.balloons(b, s * (FENCE + 1), 0, 1.2); }
  b.build(g);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 4.8), new THREE.MeshBasicMaterial({ map: signTexture(big, word, '#fffdf0'), side: THREE.DoubleSide, transparent: true }));
  sign.position.set(0, FENCE - 4.2, 0.2); sign.userData.ownTex = true; g.add(sign);
  outlineAll(g); return { group: g, sign };
}

// ---------- pickups ----------
export function makeApple() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), toon(0xff3b3b)); body.scale.set(1, 0.92, 1); body.castShadow = true; g.add(body);
  const hi = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 })); hi.position.set(-0.45, 0.4, 0.62); g.add(hi);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.6, 5), toon(0x6b3e1a)); stem.position.y = 1.0; stem.rotation.z = 0.2; g.add(stem);
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.35, 8, 6), toon(0x51cf66)); leaf.scale.set(1, 0.25, 0.55); leaf.position.set(0.35, 1.1, 0); leaf.rotation.z = 0.5; g.add(leaf);
  return outlineAll(g, 0.022, 0.07);
}
let STAR_GEO = null;
export function makeStar() {
  if (!STAR_GEO) {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.45 : 1, a = i / 10 * TAU + Math.PI / 2; const x = Math.cos(a) * r, y = Math.sin(a) * r; i ? s.lineTo(x, y) : s.moveTo(x, y); }
    STAR_GEO = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1 });
    STAR_GEO.center();
    // paint and ink in one mesh (one draw call per coin): the shell is the same star, a little bigger and turned inside out
    const g = smoothNormals(STAR_GEO), n = g.attributes.position.count, out = {}, A = k => g.attributes[k].array, gold = new THREE.Color(0xffd60a).toArray(), ink = new THREE.Color(INK).toArray();
    for (const k of ['position', 'normal', 'color']) out[k] = new Float32Array(n * 6);
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      const p = i * 3 + k, q = (n + i - i % 3 + 2 - i % 3) * 3 + k;
      out.position[p] = A('position')[p]; out.normal[p] = out.normal[q] = A('normal')[p]; out.color[p] = gold[k]; out.position[q] = A('position')[p] + A('sn')[p] * 0.07; out.color[q] = ink[k];
    }
    STAR_GEO = new THREE.BufferGeometry(); for (const k in out) STAR_GEO.setAttribute(k, new THREE.BufferAttribute(out[k], 3));
  }
  const m = new THREE.Mesh(STAR_GEO, cel(0xffffff, { vertexColors: true })); m.castShadow = true; m.userData.inked = true;
  return m;
}
let PAD_TEX = null;
export function makeBoostPad() {
  if (!PAD_TEX) PAD_TEX = canvasTexture(128, 192, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, 0); ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93'].forEach((c, i) => grd.addColorStop(i / 4, c));
    g.fillStyle = grd; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.95)';
    for (let k = 0; k < 3; k++) { const y = 18 + k * 56; g.beginPath(); g.moveTo(w / 2, y); g.lineTo(w - 14, y + 40); g.lineTo(w - 40, y + 40); g.lineTo(w / 2, y + 14); g.lineTo(40, y + 40); g.lineTo(14, y + 40); g.closePath(); g.fill(); }
  });
  const geo = new THREE.PlaneGeometry(5, 7.5); geo.rotateX(-Math.PI / 2);
  return new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: PAD_TEX, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
}
let GLOW = null;
// help halo: a ring with a hollow centre, drawn behind the bubble, so it never washes out the letter
export function glowTex() { if (!GLOW) GLOW = canvasTexture(128, 128, (g) => { const r = g.createRadialGradient(64, 64, 30, 64, 64, 63); r.addColorStop(0, 'rgba(255,214,10,0)'); r.addColorStop(0.35, 'rgba(255,214,10,.95)'); r.addColorStop(0.6, 'rgba(255,190,0,.5)'); r.addColorStop(1, 'rgba(255,170,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); }); return GLOW; }

// ---------- confetti ----------
export class Confetti {
  constructor(scene, max = 260) {
    const geo = new THREE.PlaneGeometry(0.45, 0.7);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.p = []; this.max = max; this.d = new THREE.Object3D(); this.c = new THREE.Color();
    this.cols = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff70a6, 0xffffff];
  }
  burst(pos, n = 40, power = 12, cols, size = 1) {
    for (let i = 0; i < n; i++) {
      if (this.p.length >= this.max) this.p.shift();
      const a = Math.random() * TAU, up = 0.5 + Math.random();
      this.p.push({ size, x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * power * (0.3 + Math.random() * 0.7), vy: up * power, vz: Math.sin(a) * power * (0.3 + Math.random() * 0.7), r: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, life: 1.6 + Math.random() * 1.2, col: (cols || this.cols)[(Math.random() * (cols || this.cols).length) | 0] });
    }
  }
  update(dt) {
    const d = this.d; let n = 0;
    this.p = this.p.filter(q => (q.life -= dt) > 0 && q.y > -0.5);
    for (const q of this.p) {
      q.vy -= 14 * dt; q.vx *= 0.98; q.vz *= 0.98; if (q.vy < -5) q.vy = -5;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.r += q.vr * dt;
      d.position.set(q.x, q.y, q.z); d.rotation.set(q.r, q.r * 0.7, q.r * 1.3); const s = Math.min(1, q.life * 2) * q.size; d.scale.set(s, s, s); d.updateMatrix();
      this.mesh.setMatrixAt(n, d.matrix); this.mesh.setColorAt(n, this.c.setHex(q.col)); n++;
    }
    this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = true; if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }
}

// ---------- apple table for the number levels: n apples, each with its count bubble ----------
// digits: how numbers are written on the tags; ltr: count left-to-right (English) instead of right-to-left (Arabic)
export function makeAppleTable(n, digits = arDigits, ltr = false) {
  const g = new THREE.Group();
  // more than 6 apples: two rows, so the whole count stays in view next to the card
  const rows = n > 6 ? 2 : 1, cols = Math.max(1, Math.ceil(n / rows)), sp = n > 5 ? 1.9 : 2.3, as = n > 5 ? 0.9 : 1.15;
  const W = Math.max(cols * sp + 1.8, 6), D = rows * sp * 1.25 + 1.8, top = 1.9;
  const b = new Batch();
  b.add(G.box, 0xc68b59, 0, top, 0, 0, 0, 0, W, 0.45, D);
  b.add(G.box, 0xfff3e0, 0, top + 0.24, 0, 0, 0, 0, W - 0.5, 0.05, D - 0.5);
  for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) b.add(G.cyl6, 0x8a5a33, x * (W / 2 - 0.5), top / 2, z * (D / 2 - 0.5), 0, 0, 0, 0.22, top, 0.22);
  if (n === 0) {
    // an empty basket: zero = nothing inside
    b.add(G.cyl, 0xd4a373, 0, top + 0.9, 0, 0, 0, 0, 1.8, 1.4, 1.8);
    b.add(G.cyl, 0x7f5539, 0, top + 1.62, 0, 0, 0, 0, 1.55, 0.06, 1.55);
    const h = new THREE.Mesh(new THREE.TorusGeometry(1.6, 0.14, 8, 24, Math.PI), toon(0xb08968)); h.position.set(0, top + 1.6, 0); h.castShadow = true; g.add(h);
  }
  b.build(g, { cast: true, receive: true });
  const apples = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
    // count from right to left (Arabic reading order)
    const x = (ltr ? c - (inRow - 1) / 2 : (inRow - 1) / 2 - c) * sp, z = rows === 1 ? 0 : (r === 0 ? sp * 0.62 : -sp * 0.62);
    const root = new THREE.Group(); root.position.set(x, top + 0.3 + as, z);
    const a = makeApple(); a.scale.setScalar(as); root.add(a);
    const mat = new THREE.SpriteMaterial({ map: bubbleTexture(digits(i + 1), 0xff922b) });
    const tag = new THREE.Sprite(mat); tag.scale.set(1.45 * as / 1.15 + 0.2, 1.45 * as / 1.15 + 0.2, 1); tag.position.y = 2.1 * as / 1.15 + 0.1 + (r > 0 ? 1.5 : 0); root.add(tag); // back-row tags float higher so no number hides another
    root.visible = false; root.scale.setScalar(0.01);
    g.add(root);
    apples.push({ root, apple: a, baseScale: 1, ph: i * 0.7 });
  }
  outlineAll(g, 0.022, 0.07); return { group: g, apples };
}
