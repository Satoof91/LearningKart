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
import { LOOK } from './theme.js';
import { makePlaces, Air } from './places.js';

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
  build(parent, { cast = true, cell = 0, ink = [0.02, 0.09], shade = null } = {}) {
    const cells = new Map(), out = [];
    for (const p of this.list) { const k = cell ? Math.floor(p.x / cell) + ',' + Math.floor(p.z / cell) : ''; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(p); }
    const nm = new THREE.Matrix3(), c = new THREE.Color();
    for (const ps of cells.values()) {
      ps.sort((a, b) => b.ink - a.ink);
      let n = 0, idx = 0, inkIdx = 0; for (const p of ps) { smoothNormals(p.geo); const k = p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; n += p.geo.attributes.position.count; idx += k; if (p.ink) inkIdx += k; }
      const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), sn = new Float32Array(n * 3), col = new Float32Array(n * 3), ix = new Uint32Array(idx); let o = 0, q = 0;
      for (const p of ps) {
        // plain numbers instead of vector objects: a whole world is built while a level's card is on the screen
        const A = p.geo.attributes, N = A.position.count, Pa = A.position.array, Na = A.normal.array, Sa = A.sn.array, e = p.m.elements, k = nm.getNormalMatrix(p.m).elements, { r, g: gr, b: bl } = c.set(p.color);
        const turn = (a, j, out, w) => { const x = a[j], y = a[j + 1], z = a[j + 2], X = k[0] * x + k[3] * y + k[6] * z, Y = k[1] * x + k[4] * y + k[7] * z, Z = k[2] * x + k[5] * y + k[8] * z, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); out[w] = X * l; out[w + 1] = Y * l; out[w + 2] = Z * l; };
        for (let i = 0, j = o * 3; i < N * 3; i += 3, j += 3) {
          const x = Pa[i], y = Pa[i + 1], z = Pa[i + 2]; pos[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; pos[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; pos[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
          turn(Na, i, nor, j); turn(Sa, i, sn, j); col[j] = r; col[j + 1] = gr; col[j + 2] = bl;
        }
        if (p.geo.index) { const I = p.geo.index.array; for (let i = 0; i < I.length; i++) ix[q++] = o + I[i]; } else for (let i = 0; i < N; i++) ix[q++] = o + i;
        o += N;
      }
      const g = new THREE.BufferGeometry(), set = (g, k, a) => g.setAttribute(k, a instanceof THREE.BufferAttribute ? a : new THREE.BufferAttribute(a, 3));
      set(g, 'position', pos); set(g, 'normal', nor); set(g, 'sn', sn); set(g, 'color', col); g.setIndex(new THREE.BufferAttribute(ix, 1)); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, cel(0xffffff, { vertexColors: true, shade })); m.castShadow = cast; m.userData.inked = true; parent.add(m); out.push(m);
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
let GRASS = 0x6fbd4a;      // the flat shadow's colour: the ground of the world that is being built
const shade0 = (b, x, z, r, c = GRASS) => b.dab(G.disc, c, x + r * 0.12, 0.045, z - r * 0.08, 0, 0, 0, r, 1, r * 0.86);     // flat shadow on the grass
export const PROPS = {
  // a crown of round puffs with a lighter top and painted leaf marks
  crown(b, x, y, z, s, col, puffs, hi = tint(col, 0.30), lo = tint(col, -0.22)) {
    const a0 = x * 1.7 + z;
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
  palm(b, x, z, s = 1, C = [0xb07a45, 0xc08a52, 0x62c459, 0x4db052, 0x8a5533]) {
    shade0(b, x, z, 2.2 * s);
    for (let k = 0; k < 6; k++) b.add(G.trunk, C[k % 2], x + k * k * 0.035 * s, k * 0.95 * s, z, 0, 0, -0.02 * k, 0.62 * s * (1 - k * 0.05), 1.05 * s, 0.62 * s * (1 - k * 0.05));
    const X0 = x + 0.95 * s, Y0 = 5.7 * s; for (let k = 0; k < 7; k++) b.add(G.leaf, C[2 + k % 2], X0, Y0, z, 0, k / 7 * TAU + 0.3, 0.1, 1.55 * s, 1.7 * s, 1.7 * s);
    for (let k = 0; k < 3; k++) b.add(G.ico, C[4], X0 + Math.cos(k * 2.1 + 0.6) * 0.42 * s, Y0 - 0.25 * s, z + Math.sin(k * 2.1 + 0.6) * 0.42 * s, 0, 0, 0, 0.34 * s);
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
  bush(b, x, z, s = 1, col = 0x4fb54a, hi, lo) { shade0(b, x, z, 1.9 * s); PROPS.crown(b, x, 0.75 * s, z, s, col, [[0, 0.15, 0, 1.1], [0.95, 0, 0.2, 0.8], [-0.95, 0, 0.15, 0.85], [0.1, 0, 0.75, 0.7]], hi, lo); for (let k = 0; k < 4; k++) b.add(G.ico0, 0xff6b8b, x + Math.cos(k * 1.6 + x) * 0.98 * s, (1.0 + (k % 2) * 0.35) * s, z + Math.sin(k * 1.6 + x) * 0.98 * s, 0, 0, 0, 0.14 * s); },
  snowman(b, x, z, s = 1) { b.add(G.sph, 0xffffff, x, 0.9 * s, z, 0, 0, 0, 0.9 * s); b.add(G.sph, 0xffffff, x, 2.1 * s, z, 0, 0, 0, 0.65 * s); b.add(G.cone, 0xff922b, x, 2.1 * s, z + 0.8 * s, Math.PI / 2, 0, 0, 0.12 * s, 0.5 * s, 0.12 * s); for (const e of [1, -1]) b.dab(G.ico0, 0x1c1216, x + e * 0.24 * s, 2.28 * s, z + 0.6 * s, 0, 0, 0, 0.09 * s); b.add(G.cyl, 0xf0504a, x, 1.62 * s, z, 0, 0, 0, 0.6 * s, 0.22 * s, 0.6 * s); b.add(G.cyl, 0x4a4560, x, 2.68 * s, z, 0, 0, 0, 0.7 * s, 0.1 * s, 0.7 * s); b.add(G.cyl, 0x4a4560, x, 2.95 * s, z, 0, 0, 0, 0.45 * s, 0.55 * s, 0.45 * s); },
  birdhouse(b, x, z, s = 1) { b.add(G.post, 0x9a6238, x, 0, z, 0, 0, 0, 0.16, 3 * s, 0.16); b.add(G.box, 0xffc145, x, 3.3 * s, z, 0, 0, 0, 1.1 * s, 1.1 * s, 1 * s); b.dab(G.sph, 0x4a2a1a, x, 3.35 * s, z + 0.47 * s, 0, 0, 0, 0.24 * s, 0.24 * s, 0.08 * s); b.add(G.cone, 0xf0504a, x, 4.15 * s, z, 0, Math.PI / 4, 0, 1.1 * s, 0.8 * s, 1.1 * s); },
  appleTree(b, x, z, s = 1) { PROPS.roundTree(b, x, z, s, 0x5abf4e); for (let k = 0; k < 8; k++) { const a = k * 0.82; b.add(G.ico, 0xff4a4a, x + Math.cos(a) * 2.35 * s, (3.7 + (k % 3) * 0.8) * s, z + Math.sin(a) * 2.2 * s, 0, 0, 0, 0.34 * s); } },
  lamp(b, x, z) { b.add(G.post, 0x5b5a78, x, 0, z, 0, 0, 0, 0.42, 0.7, 0.42); b.add(G.cyl6, 0x5b5a78, x, 2.6, z, 0, 0, 0, 0.17, 4.6, 0.17); b.add(G.sph, 0xfff0b0, x, 5.35, z, 0, 0, 0, 0.66); b.add(G.cone, 0x5b5a78, x, 6.05, z, 0, 0, 0, 0.62, 0.5, 0.62); },
  balloons(b, x, z, s = 1) { const cols = [0xff5a78, 0xffd23f, 0x4cc9f0, 0x7fe08a, 0xc58bff]; for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; const bx = x + Math.cos(a) * 0.8 * s, bz = z + Math.sin(a) * 0.8 * s, by = (5.5 + (k % 2) * 0.8) * s; b.dab(G.cyl6, 0xf8f9fa, (x + bx) / 2, by / 2, (z + bz) / 2, 0, 0, 0, 0.03, by, 0.03); b.add(G.sph, cols[k], bx, by + 0.7 * s, bz, 0, 0, 0, 0.75 * s, 0.9 * s, 0.75 * s); b.dab(G.sph, 0xffffff, bx - 0.28 * s, by + 1.05 * s, bz + 0.52 * s, 0, 0, 0.5, 0.12 * s, 0.2 * s, 0.1 * s); } }
};
const BIOME_PROP = {
  acacia: PROPS.acacia, rock: PROPS.rock, grass: PROPS.grass, reed: PROPS.reed, pine: PROPS.pine, log: PROPS.log, mushroom: PROPS.mushroom,
  palm: PROPS.palm, cactus: PROPS.cactus, hay: PROPS.hay, round: PROPS.roundTree, flower: PROPS.flower, snowrock: PROPS.snowRock, snowman: PROPS.snowman,
  bush: PROPS.bush, birdhouse: PROPS.birdhouse, appletree: PROPS.appleTree, snowPine: PROPS.snowPine, water: null
};
const PLACES = makePlaces({ G, PROPS, lathe, bend, shade0: (...a) => shade0(...a), tint }); Object.assign(BIOME_PROP, PLACES.penProps);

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

// flat bands along the road, all in one mesh (one draw call): [offset, offset, height, colour]
const flat = off => new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -off, polygonOffsetUnits: -off });
function bands(parent, T, list, extra) {
  const { N, pts, nor } = T, pos = [], col = [], idx = [], c = new THREE.Color();
  for (const [a, b, y, color] of list) {
    const o = pos.length / 3; c.set(color);
    for (let i = 0; i <= N; i++) { const p = pts[i % N], n = nor[i % N]; pos.push(p.x + n.x * a, y, p.z + n.z * a, p.x + n.x * b, y, p.z + n.z * b); col.push(c.r, c.g, c.b, c.r, c.g, c.b); if (i < N) { const v = o + i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); } }
  }
  if (extra) for (let i = 0, o = pos.length / 3; i < extra.pos.length / 3; i++) { pos.push(extra.pos[i * 3], extra.pos[i * 3 + 1], extra.pos[i * 3 + 2]); col.push(extra.col[i * 3], extra.col[i * 3 + 1], extra.col[i * 3 + 2]); idx.push(o + i); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, flat(1)); m.receiveShadow = true; parent.add(m); return m;
}
// rounded patches that lie along the road (sq < 1 = longer straight sides)
function blobs(T) {
  const pos = [], col = [], c = new THREE.Color();
  return { pos, col, add(u, d, len, wid, y, color, sq = 1) {
    c.set(color); const n = 16, P = []; for (let k = 0; k < n; k++) { const a = k / n * TAU, x = Math.sign(Math.cos(a)) * Math.pow(Math.abs(Math.cos(a)), sq), z = Math.sign(Math.sin(a)) * Math.pow(Math.abs(Math.sin(a)), sq); const p = T.pos(u + x * len, d + z * wid); P.push([p.x, y, p.z]); }
    const o = T.pos(u, d); for (let k = 0; k < n; k++) { pos.push(o.x, y, o.z, ...P[k], ...P[(k + 1) % n]); for (let j = 0; j < 3; j++) col.push(c.r, c.g, c.b); }
  } };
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
// Built once: the road, its kerbs, the gate, and the places of the enclosures. Everything around it belongs to a world
// (meadow, snow or sunset; theme.js), which is built when it is first asked for with use(name). The meadow is always kept,
// one other world stays beside it; a third one takes the second one's place, which is then given back completely.
// slots / trees / decor / lines / clouds always speak of the world that is showing.
export function buildZoo(scene, T) {
  const slots = roadSlots(T), kept = new Map(); let setBanner = () => {};
  const roadA = 0x747a94, edge = 0x5d6280, road = [[-HALF_W, HALF_W, 0.05, roadA]];
  // road: flat paint with worn patches, white edge lines, round-ended dashes, chunky rainbow kerbs
  for (const s of [1, -1]) road.push([s * (HALF_W - 0.5) - 0.5, s * (HALF_W - 0.5) + 0.5, 0.055, edge], [s * (HALF_W - 1.35) - 0.14, s * (HALF_W - 1.35) + 0.14, 0.065, 0xfff6e6], [s * (HALF_W + CURB / 2) - CURB / 2 - 0.13, s * (HALF_W + CURB / 2) + CURB / 2 + 0.13, 0.06, INK]);
  bands(scene, T, road);
  const rainbow = [0xff6467, 0xff9d55, 0xffd24d, 0x8fd14f, 0x4aa8e8, 0x9a74d6];
  kerb(scene, T, 1, rainbow); kerb(scene, T, -1, rainbow);
  {
    const R = rng(4242), B = blobs(T);
    for (let i = 0; i < 260; i++) B.add(R() * T.L, (R() - 0.5) * 12.5, 0.8 + R() * 2.6, 0.3 + R() * 0.8, 0.058, R() < 0.5 ? 0x7e859f : 0x6b718b);
    for (let u = 0; u < T.L - 4; u += 9.4) { B.add(u + 2.4, 0, 2.5, 0.5, 0.075, 0x5d6280, 0.45); B.add(u + 2.4, 0, 2.36, 0.37, 0.085, 0xfff6e6, 0.45); }
    const m = bands(scene, T, [], B); m.material = flat(2);
  }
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
  outlineAll(arch);

  const Z = {
    slots, arch, setBanner, world: '', kept,
    // show a world; returns true when it had to be built
    use(name) {
      if (!LOOK[name]) name = 'meadow'; if (name === Z.world) return false;
      if (kept.has(Z.world)) kept.get(Z.world).root.visible = false;
      const fresh = !kept.has(name);
      if (fresh) { for (const [k, w] of kept) if (k !== 'meadow') { dropWorld(w); kept.delete(k); } kept.set(name, buildWorld(scene, T, name, slots)); }
      const w = kept.get(name); w.root.visible = true; Z.world = name; Z.look = LOOK[name]; Z.trees = w.trees; Z.decor = w.decor; Z.lines = w.lines; Z.clouds = w.clouds; Z.air = w.air; Z.free(null); return fresh;
    },
    // the finish scene stands at c: houses, strings and their light step aside (no c: everything is back)
    free(c) { for (const g of Z.decor) g.visible = !c || g.userData.at.distanceTo(c) > 34; if (Z.air) Z.air.free(c, 34); }
  };
  Z.use('meadow'); return Z;
}
// the shaders of the other worlds, prepared while the title is on the screen (they stay: nothing of this is ever drawn)
export function warmWorlds(renderer, camera, scene) {
  const g = new THREE.Group(); for (const W of Object.values(LOOK)) if (W.cel) { const b = new Batch(); b.add(G.box, 0xffffff, 0, 0, 0); b.build(g, { cast: false, shade: W.cel }); }
  buildClouds(g, rng(1), LOOK.snow); new Air(g, 'snow', []); renderer.compile(g, camera, scene); return g;
}
// enclosure slots (filled per level with the animals the child already met)
function roadSlots(T) {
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
  return slots;
}
// everything of a world leaves the graphics card; only the sheet of clouds and the paint and ink are shared
function dropWorld(w) {
  w.root.removeFromParent();
  w.root.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); const m = o.material; if (m.userData.paint || o.userData.ink) return; if (m.map) m.map.dispose(); m.dispose(); });
}
function buildWorld(scene, T, name, slots) {
  const D = PLACES[name], W = LOOK[name], root = new THREE.Group(), R = rng(4242), glows = [], grass0 = GRASS; scene.add(root); GRASS = D.shade;
  buildSky(root, W);
  // painted ground, one tile = 36 units
  const tex = canvasTexture(1024, 1024, (g, w, h) => {
    const wrap = (x, y, R, f) => { for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) if (x + dx > -R && x + dx < w + R && y + dy > -R && y + dy < h + R) { g.save(); g.translate(x + dx, y + dy); f(); g.restore(); } };
    D.ground(g, w, h, rng(9), wrap);
  });
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(50, 50); tex.anisotropy = 8;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(1800, 1800), new THREE.MeshLambertMaterial({ map: tex })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; root.add(ground);
  // the verge between kerb and fence, with pebbles (or lumps of snow, or petals)
  for (let i = 0; i < 1300; i++) R();      // the road's patches used these before: the meadow stays as it was
  {
    const [sand, rim, p1, p2] = D.verge, B = blobs(T), list = [];
    for (const s of [1, -1]) { const a = HALF_W + CURB, b = FENCE - 0.5; list.push([Math.min(s * a, s * b), Math.max(s * a, s * b), 0.03, sand], [s * b - 0.16, s * b + 0.16, 0.035, rim]); }
    for (let i = 0; i < 420; i++) { const s = R() < 0.5 ? 1 : -1; B.add(R() * T.L, s * (HALF_W + CURB + 0.5 + R() * 2.8), 0.12 + R() * 0.3, 0.1 + R() * 0.16, 0.045, R() < 0.5 ? p1 : p2); }
    bands(root, T, list, B);
  }

  const env = new Batch(), step = 4;
  for (let u = 0; u < T.L; u += step) for (const s of [1, -1]) {
    const p = T.pos(u, s * FENCE), q = T.pos(u + step, s * FENCE);
    D.fence(env, p, (p.x + q.x) / 2, (p.z + q.z) / 2, Math.hypot(q.x - p.x, q.z - p.z), Math.atan2(q.x - p.x, q.z - p.z));
  }
  // lamps + flowers along the verge
  const trees = [];      // where trees and lamps stand, so that a finish scene never ends up behind one
  for (let u = 20, i = 0; u < T.L; u += 70, i++) { const s = ((u / 70) | 0) % 2 ? 1 : -1, p = T.pos(u, s * (FENCE + 1.6)), q = T.pos(u, 0); D.lamp(env, p, i, Math.atan2(q.x - p.x, q.z - p.z), glows); trees.push({ x: p.x, z: p.z }); }
  for (let i = 0; i < D.clumps; i++) {
    const u = R() * T.L, s = R() < 0.5 ? 1 : -1, p = T.pos(u, s * (FENCE + 1.6 + R() * 3.4));
    D.clump(env, p.x, p.z, 0.95 + R() * 0.5, (R() * 5) | 0);
  }
  const nearSlot = (x, z, r) => slots.some(s => (s.x - x) ** 2 + (s.z - z) ** 2 < r * r);

  // houses set well back, each with a small garden; strings of flags or lights along the outside of the fence
  // (each one is its own group in `decor`, so it can step aside when a level's stage is built on its spot)
  const homes = [], decor = [], decorInk = [], shade = W.cel;
  const place = (e, p) => { const g = new THREE.Group(); g.userData.at = p; decorInk.push(...e.build(g, { cast: false, ink: [0.02, 0.06], shade }).filter(m => m.userData.ink)); root.add(g); decor.push(g); };
  for (let k = 0; k < 9; k++) for (const [d, s] of [[21, 1], [21, -1], [27, 1], [27, -1]]) {
    const u = 62 + k * T.L / 9, p = T.pos(u, s * (FENCE + d)); if (T.clearance(p.x, p.z) < FENCE + d - 5 || nearSlot(p.x, p.z, 19)) continue;
    const q = T.pos(u - 22, 0), e = new Batch(); homes.push(p); D.house(e, p.x, p.z, 1.35 + (k % 3) * 0.15, Math.atan2(q.x - p.x, q.z - p.z), k, glows);
    place(e, p); break;
  }
  for (let k = 0; k < 10; k++) {
    const u0 = 36 + k * T.L / 10, s = k % 2 ? 1 : -1, H = 4.6, W = 15, n = 7, y = t => H - 4.6 * t * (1 - t), e = new Batch(), m = D.hangs;
    for (let j = 0; j < 2; j++) {
      const a = T.pos(u0 + j * W, s * (FENCE + 2.4)), b = T.pos(u0 + (j + 1) * W, s * (FENCE + 2.4)), dx = b.x - a.x, dz = b.z - a.z, L = Math.hypot(dx, dz), ry = Math.atan2(dx, dz);
      if (!j) D.pole(e, a, H, ry, 0); D.pole(e, b, H, ry, 1);
      for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, dy = y((i + 1) / n) - y(i / n); e.dab(G.plank, D.rope, a.x + dx * t, y(t), a.z + dz * t, -Math.atan2(dy, L / n), ry, 0, 0.07, 0.07, Math.hypot(L / n, dy)); }
      for (let i = 0; i < m; i++) { const t = (i + 0.5) / m; D.hang(e, i, a.x + dx * t, y(t), a.z + dz * t, ry); }
    }
    place(e, T.pos(u0 + W, s * (FENCE + 2.4)));
  }
  const nearHome = (x, z) => homes.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 64);
  // something to look at right beside the road now and then
  if (D.side) for (let u = 30, i = 0; u < T.L - 20; u += 47, i++) for (const s of i % 2 ? [1, -1] : [-1, 1]) {
    const d = FENCE + 7.5, p = T.pos(u, s * d), q = T.pos(u - 16, 0);
    if (T.clearance(p.x, p.z) < d - 1 || nearSlot(p.x, p.z, 16.5) || nearHome(p.x, p.z) || decor.some(g => g.userData.at.distanceTo(p) < 19)) continue;
    D.side(env, p.x, p.z, Math.atan2(q.x - p.x, q.z - p.z), i); trees.push({ x: p.x, z: p.z }); break;
  }

  // trees / bushes / rocks across the park (outside the road and enclosures)
  let placed = 0; const own = trees.slice();
  for (let tries = 0; tries < 9000 && placed < D.trees; tries++) {
    const x = (R() - 0.5) * 760, z = (R() - 0.5) * 760;
    const cl = T.clearance(x, z);
    if (cl < FENCE + 5 || nearSlot(x, z, 17) || nearHome(x, z)) continue;
    if (x * x + z * z > 420 * 420) continue;
    if (D.side && own.some(t => (t.x - x) ** 2 + (t.z - z) ** 2 < 42)) continue;
    const k = R(), s = 0.8 + R() * 0.7; env.far = cl > FENCE + D.far;
    if (D.tree(env, x, z, s, k, R)) trees.push({ x, z });
    placed++;
  }
  env.far = false;
  buildHills(root, rng(77), W);
  const lines = env.build(root, { cast: false, cell: 80, ink: [0.02, 0.06], shade }); // scenery doesn't cast shadows: big saving on phones
  const clouds = buildClouds(root, rng(31), W), air = D.air ? new Air(root, D.air, glows) : null;
  GRASS = grass0; return { root, trees, decor, clouds, air, lines: lines.filter(m => m.userData.ink).concat(decorInk) };
}

// ---------- habitat (enclosure with animals + sign) ----------
export function makeHabitat(biomeName, animalIds, sign, opts = {}) {
  const R = opts.radius || 10.5;
  const pen = PLACES.pens[opts.world], biome0 = BIOMES[biomeName] || BIOMES.savanna, shade = pen ? LOOK[opts.world].cel : null, grass0 = GRASS;      // in the snow and sunset worlds the enclosure belongs to its world
  const biome = pen ? { ground: pen.ground(new THREE.Color(biome0.ground)), props: biome0.props.map(p => pen.prop[p] || p) } : biome0;
  if (pen) GRASS = new THREE.Color(biome.ground).multiplyScalar(0.82).getHex();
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
    b.add(G.stone, pen ? pen.stone[k % 2] : k % 2 ? 0xcfcddd : 0xbab8cc, x, 0.28, z, 0, a, 0, 1.15, 0.55, 0.75);
    if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < 0.5) continue; // open front so the animal is easy to see
    b.add(G.post, pen ? pen.post : 0xb97a4a, x, 0, z, 0, 0, 0, 0.24, 2.1, 0.24);
    const a2 = (k + 1) / n * TAU;
    if (Math.abs(Math.atan2(Math.sin(a2), Math.cos(a2))) < 0.5) continue;
    const x2 = Math.sin(a2) * (R + 0.4), z2 = Math.cos(a2) * (R + 0.4);
    b.add(G.plank, pen ? pen.rail : 0xe0a56b, (x + x2) / 2, 1.5, (z + z2) / 2, 0, Math.atan2(x2 - x, z2 - z), 0, 0.16, 0.3, Math.hypot(x2 - x, z2 - z));
    if (pen && pen.snow) b.dab(G.plank, 0xffffff, (x + x2) / 2, 1.7, (z + z2) / 2, 0, Math.atan2(x2 - x, z2 - z), 0, 0.24, 0.14, Math.hypot(x2 - x, z2 - z));
  }
  // biome props in the back half
  const props = biome.props;
  if (props.includes('water')) {
    const wet = pen ? pen.water : [0x4dabf7, 0xa5d8ff, 0x69db7c];
    const w = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.48, R * 0.48, 0.1, 28), new THREE.MeshLambertMaterial({ color: wet[0] }));
    w.position.set(-R * 0.25, 0.4, -R * 0.3); w.receiveShadow = true; group.add(w);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R * 0.48, 0.2, 6, 28), lam(wet[1])); rim.rotation.x = Math.PI / 2; rim.position.copy(w.position); rim.position.y = 0.42; group.add(rim);
    for (let k = 0; k < 3; k++) { const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.05, 10), lam(wet[2])); pad.position.set(-R * 0.25 + Math.cos(k * 2.1) * R * 0.28, 0.47, -R * 0.3 + Math.sin(k * 2.1) * R * 0.25); group.add(pad); }
  }
  for (let k = 0; k < 9; k++) {
    const name = props[k % props.length]; const f = BIOME_PROP[name];
    if (!f) continue;
    const a = Math.PI * (0.55 + r() * 0.9), d = R * (0.45 + r() * 0.42);
    let x = Math.sin(a) * d; const z = Math.cos(a) * d;
    if (opts.clear && opts.clear(x, z)) continue; // the finish scene keeps its places free
    if (sign && opts.signBack && Math.abs(x + R * 0.45) < (/palm/i.test(name) ? 7 : 5) && z > -R * (/palm/i.test(name) ? 0.9 : 0.62)) x = -x; // keep the name sign in view
    if (!pen && name === 'pine' && biomeName === 'snow') PROPS.snowPine(b, x, z, 0.75 + r() * 0.3);
    else f(b, x, z, ['acacia', 'pine', 'palm', 'round', 'snowPine', 'snowTree', 'dusk', 'duskPalm'].includes(name) ? 0.75 + r() * 0.3 : 0.8 + r() * 0.5);
  }
  b.build(group, { cast: false, shade }); GRASS = grass0;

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
// the kart and its driver live in kart.js
export { makeKart, SKINS } from './kart.js';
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

// the halo is a flat card and the road cut its lower edge off: its depth is moved a little towards the camera
// (about 3 units at the kart's distance), so it lies over the road but still behind anything in front of the bubble
export function glowMaterial() {
  const m = new THREE.SpriteMaterial({ map: glowTex(), depthWrite: false, transparent: true, opacity: 0.9 });
  m.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace(/}\s*$/, 'gl_Position.z -= 0.0085 * gl_Position.w;\n}'); };
  m.customProgramCacheKey = () => 'halo'; return m;
}

// ---------- pick effects: white flash, ring, inked stars, grey puffs, and speed lines at the screen edges ----------
// One draw call for all of it (at most 40 sprites). Drawn before the letter bubbles and without writing depth, so a
// bubble always stays on top.
const FX_MAX = 40;
let FX_TEX = null;
function fxTex() {
  if (!FX_TEX) FX_TEX = canvasTexture(1024, 256, g => {
    const star = (cx, cy, n, R, r) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI - Math.PI / 2, q = i % 2 ? r : R; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q); } g.closePath(); };
    g.lineJoin = 'round'; g.fillStyle = '#fff';
    star(128, 128, 8, 120, 50); g.fill();                                                                                       // 0 flash
    g.strokeStyle = '#fff'; g.lineWidth = 22; g.beginPath(); g.arc(384, 128, 104, 0, TAU); g.stroke();                             // 1 ring
    star(640, 134, 5, 92, 48); g.strokeStyle = '#1c1216'; g.lineWidth = 44; g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 16; g.stroke(); g.fill();   // 2 cartoon star, tinted per sprite
    const puff = k => { g.beginPath(); for (const [x, y, r] of [[860, 146, 46], [908, 150, 44], [884, 104, 48], [928, 118, 38], [846, 116, 32]]) { g.moveTo(x + r + k, y); g.arc(x, y, r + k, 0, TAU); } g.fill(); };
    g.fillStyle = '#1c1216'; puff(11); g.fillStyle = '#fff'; puff(0);                                                              // 3 puff of dust
  });
  return FX_TEX;
}
export class PickFx {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const at = (n, c) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(FX_MAX * c), c); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.at = at('aAt', 4); this.look = at('aLook', 3); this.col = at('aCol', 3);
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: fxTex() } },
      vertexShader: 'attribute vec4 aAt; attribute vec3 aLook; attribute vec3 aCol; varying vec2 vUv; varying vec4 vC; void main(){ float c = cos(aLook.x), s = sin(aLook.x); vec2 p = mat2(c, s, -s, c) * position.xy * aAt.w; vec4 m = viewMatrix * vec4(aAt.xyz, 1.); m.xy += p; gl_Position = projectionMatrix * m; vUv = vec2((uv.x + aLook.y) * .25, uv.y); vC = vec4(aCol, aLook.z); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vC.rgb, t.a * vC.a);\n#include <colorspace_fragment>\n}' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 1; this.mesh.visible = false; scene.add(this.mesh);
    // speed lines: thin wedges that point at the middle and stop well before it (r = 1 touches the screen's sides)
    const pos = [], R = rng(5); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU + R() * 0.12, w = 0.012 + R() * 0.02, r = 0.78 + R() * 0.14, ph = R(); pos.push(a - w, 1.5, ph, a + w, 1.5, ph, a, r, ph); }
    const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    this.lines = new THREE.Mesh(lg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 } },
      vertexShader: 'uniform float t; uniform float k; void main(){ float r = position.y < 1.4 ? mix(1.5, position.y + .10 * fract(position.z + t * 3.), k) : 1.5; gl_Position = vec4(vec2(cos(position.x), sin(position.x)) * r, 0., 1.); }',
      fragmentShader: 'uniform float k; void main(){ gl_FragColor = vec4(1., 1., 1., 0.7 * k); }' }));
    this.lines.frustumCulled = false; this.lines.renderOrder = 1; this.lines.visible = false; scene.add(this.lines);
    this.halo = new THREE.Sprite(glowMaterial()); this.halo.scale.setScalar(1e-4); this.halo.frustumCulled = false; scene.add(this.halo);
    this.first = 2; this.p = []; this.boost = false; this.c = new THREE.Color();
  }
  add(q) { if (this.p.length >= FX_MAX) this.p.shift(); this.p.push({ vx: 0, vy: 0, vz: 0, g: 0, rot: 0, vr: 0, s0: 1, s1: 1, t: 0, col: 0xffffff, ...q }); }
  // h: the way the kart drives, v: its speed. The effect travels along a little, or the camera would run past it.
  right(at, h, v, calm) {
    const go = { x: at.x, y: at.y, z: at.z, vx: Math.sin(h) * v * 0.8, vz: Math.cos(h) * v * 0.8 };
    this.add({ ...go, cell: 1, life: 0.25, s0: 2.5, s1: 8, col: 0xfff3b0, fade: 1 });
    if (calm) return;
    this.add({ ...go, cell: 0, life: 0.08, s0: 4.5, s1: 6.5 });
    for (let i = 0; i < 8; i++) {
      const a = (i + Math.random() * 0.5) / 8 * TAU, p = 7 + Math.random() * 3, sx = Math.cos(a) * p;
      this.add({ ...go, vx: go.vx + Math.cos(h) * sx, vz: go.vz - Math.sin(h) * sx, vy: Math.sin(a) * p + 3, g: 16, cell: 2, life: 0.5, rot: a, vr: (Math.random() - 0.5) * 10, s0: 1.9 + Math.random() * 0.6, s1: 0.9, col: [0xffd23f, 0xff5c7a, 0x5db8ff, 0xffffff][i % 4] });
    }
  }
  puff(at, n = 4, size = 1, col = 0xc9ccd6, h = 0, v = 0) {
    for (let i = 0; i < n; i++) { const a = i / n * TAU + Math.random(), p = 1.4 * size; this.add({ x: at.x + Math.cos(a) * 0.5 * size, y: at.y + Math.random() * 0.4 * size, z: at.z + Math.sin(a) * 0.5 * size, vx: Math.cos(a) * p + Math.sin(h) * v, vy: 0.8 + Math.random(), vz: Math.sin(a) * p + Math.cos(h) * v, cell: 3, life: 0.35 + Math.random() * 0.2, s0: size * 0.7, s1: size * 1.5, rot: Math.random() * 0.6 - 0.3, col, fade: 1 }); }
  }
  clear() { this.p = []; this.boost = false; this.lines.material.uniforms.k.value = 0; }
  update(dt) {
    // drawn (empty) in the first two frames, so the first pick, boost or halo does not wait for its shader
    if (this.first > 0) { this.first--; this.mesh.visible = this.lines.visible = true; this.mesh.geometry.instanceCount = 0; return; } this.halo.visible = false;
    let n = 0; this.p = this.p.filter(q => (q.t += dt) < q.life && q.y > 0.3);
    for (const q of this.p) {
      q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; q.rot += q.vr * dt;
      const k = q.t / q.life, e = 1 - (1 - k) * (1 - k); this.c.setHex(q.col);
      this.at.setXYZW(n, q.x, q.y, q.z, q.s0 + (q.s1 - q.s0) * (q.cell === 2 ? k * k : e)); this.look.setXYZ(n, q.rot, q.cell, q.fade ? Math.min(1, 2 - 2 * k) : 1); this.col.setXYZ(n, this.c.r, this.c.g, this.c.b); n++;
    }
    this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n; if (n) this.at.needsUpdate = this.look.needsUpdate = this.col.needsUpdate = true;
    const u = this.lines.material.uniforms; u.t.value = (u.t.value + dt) % 100; u.k.value += ((this.boost ? 1 : 0) - u.k.value) * Math.min(1, dt * 9); this.lines.visible = u.k.value > 0.02; this.boost = false;
  }
}

// ---------- confetti ----------
export class Confetti {
  constructor(scene, max = 260) {
    const geo = new THREE.PlaneGeometry(0.45, 0.7);
    this.mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), max);
    this.mesh.frustumCulled = false; this.mesh.count = 0; scene.add(this.mesh);
    this.p = []; this.max = max; this.d = new THREE.Object3D(); this.c = new THREE.Color();
    this.cols = [0xff595e, 0xffca3a, 0x8ac926, 0x1982c4, 0x6a4c93, 0xff70a6, 0xffffff];
    this.fx = new PickFx(scene);
  }
  burst(pos, n = 40, power = 12, cols, size = 1) {
    for (let i = 0; i < n; i++) {
      if (this.p.length >= this.max) this.p.shift();
      const a = Math.random() * TAU, up = 0.5 + Math.random();
      this.p.push({ size, x: pos.x, y: pos.y, z: pos.z, vx: Math.cos(a) * power * (0.3 + Math.random() * 0.7), vy: up * power, vz: Math.sin(a) * power * (0.3 + Math.random() * 0.7), r: Math.random() * TAU, vr: (Math.random() - 0.5) * 14, life: 1.6 + Math.random() * 1.2, col: (cols || this.cols)[(Math.random() * (cols || this.cols).length) | 0] });
    }
  }
  update(dt) {
    this.fx.update(dt);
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
  // two rows: the back one stands on a step, so every apple can be seen and counted
  const step = rows > 1 ? 2.3 : 0; if (step) { b.add(G.box, 0xc68b59, 0, top + 0.22 + step / 2, -sp * 0.62, 0, 0, 0, W - 0.7, step, sp * 1.02); b.add(G.box, 0xfff3e0, 0, top + 0.24 + step, -sp * 0.62, 0, 0, 0, W - 0.9, 0.05, sp * 0.9); }
  b.build(g, { cast: true, receive: true });
  const apples = [];
  for (let i = 0; i < n; i++) {
    const r = Math.floor(i / cols), c = i % cols, inRow = Math.min(cols, n - r * cols);
    // count from right to left (Arabic reading order)
    const x = (ltr ? c - (inRow - 1) / 2 : (inRow - 1) / 2 - c) * sp, z = rows === 1 ? 0 : (r === 0 ? sp * 0.62 : -sp * 0.62);
    const root = new THREE.Group(); root.position.set(x, top + 0.3 + as + (r > 0 ? step : 0), z);
    const a = makeApple(); a.scale.setScalar(as); root.add(a);
    const mat = new THREE.SpriteMaterial({ map: bubbleTexture(digits(i + 1), 0xff922b) });
    const tag = new THREE.Sprite(mat); tag.scale.set(1.45 * as / 1.15 + 0.2, 1.45 * as / 1.15 + 0.2, 1); if (step) { tag.scale.set(1.15, 1.15, 1); tag.position.set(0, 0.12, as * 1.12); } else tag.position.y = 2.1 * as / 1.15 + 0.1; root.add(tag); // two rows: the number is on its apple
    root.visible = false; root.scale.setScalar(0.01);
    g.add(root);
    apples.push({ root, apple: a, baseScale: 1, ph: i * 0.7 });
  }
  outlineAll(g, 0.022, 0.07); return { group: g, apples };
}
