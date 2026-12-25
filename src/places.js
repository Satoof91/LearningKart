// What stands in the three worlds of the race: the ground's paint, fence, lamps, flowers, trees, houses and the things that
// float in the air. world.js puts them on the same spots along the same road; the colours of sky and light are in theme.js.
import * as THREE from 'three';

const TAU = Math.PI * 2;

// kit: the shapes and helpers of world.js (handed over, so that the two files do not import each other)
export function makePlaces({ G, PROPS, lathe, bend, shade0, tint }) {
  // ---------- a few more shapes ----------
  const extrude = (pts, depth, bevel = 0) => { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 }); return g.translate(0, 0, -depth / 2); };
  // a candy cane with a twisted stripe, cut into its red and its white part
  const cane = odd => {
    const H = 3.6, r = 0.72, len = H + Math.PI * r, N = 13, M = 6, R = 0.21, pos = [], nor = [], idx = [];
    const ring = t => { for (let j = 0; j <= M; j++) { const a = j / M * TAU, s = Math.max(0, Math.min(len, (t + 0.5 * Math.cos(a)) / N * len)), b = Math.max(0, (s - H) / r), n = [Math.cos(a) * Math.cos(b), Math.cos(a) * Math.sin(b), Math.sin(a)], k = s >= len ? 0.6 : 1; pos.push(r - Math.cos(b) * r + (-n[0]) * R * k, Math.min(s, H) + Math.sin(b) * r + n[1] * R * k, n[2] * R * k); nor.push(-n[0], n[1], n[2]); } };
    for (let i = -1; i <= N; i++) { if ((i & 1) !== odd) continue; const o = pos.length / 3; ring(i); ring(i + 1); for (let j = 0; j < M; j++) { const a = o + j, b = a + M + 1; idx.push(a, a + 1, b, a + 1, b + 1, b); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g;
  };
  const X = {
    caneR: cane(0), caneW: cane(1),
    // a thick blanket of snow over a gable, with a soft wavy edge: half as wide as it is long from 0 to 1
    snowRoof: extrude([[-1.04, 0.02], [-0.98, 0.17], [-0.12, 1.0], [0, 1.06], [0.12, 1.0], [0.98, 0.17], [1.04, 0.02], [0.93, -0.06], [0.80, 0.04], [0, 0.80], [-0.80, 0.04], [-0.93, -0.06]], 1, 0.035),
    gable: extrude([[-1, 0], [1, 0], [0, 1]], 1), door: extrude([[-0.5, 0], [0.5, 0], [0.5, 1], [0.35, 1.36], [0, 1.52], [-0.35, 1.36], [-0.5, 1]], 0.2),
    dome: lathe([[1, 0], [1.07, 0.16], [1.02, 0.4], [0.82, 0.66], [0.5, 0.88], [0.2, 1.04], [0.05, 1.2], [0, 1.22]], 16),
    lantern: lathe([[0.3, -0.5], [0.82, -0.28], [1, 0], [0.82, 0.28], [0.3, 0.5]], 7),
    feather: lathe([[0.1, 0], [0.75, 0.12], [1, 0.34], [0.62, 0.7], [0, 1]], 6),
    drift: lathe([[1, 0], [0.8, 0.45], [0.42, 0.86], [0, 1]], 9)
  };
  // put things on a house that faces the direction ry
  const housePut = (b, x, z, s, ry) => (f, g, c, px, py, pz, sx, sy = sx, sz = sx, r2 = 0, rx = 0) => b[f](g, c, x + (px * Math.cos(ry) + pz * Math.sin(ry)) * s, py * s, z + (pz * Math.cos(ry) - px * Math.sin(ry)) * s, rx, ry + r2, 0, sx * s, sy * s, sz * s);
  const spot = (x, z, s, ry, px, py, pz) => [x + (px * Math.cos(ry) + pz * Math.sin(ry)) * s, py * s, z + (pz * Math.cos(ry) - px * Math.sin(ry)) * s];
  // painted ground: patches with a wavy edge, and small marks strewn over them (r: random, wrap: draws across the tile's edges)
  const patches = (g, w, h, r, wrap, n, cols, r0 = 60) => { for (let i = 0; i < n; i++) { const R = r0 + r() * 90, m = 9, a = Array.from({ length: m }, () => R * (0.75 + r() * 0.3)), c = cols[i % cols.length]; wrap(r() * w, r() * h, R * 1.2, () => { g.fillStyle = c; g.beginPath(); for (let k = 0; k <= m; k++) { const q = k / m * TAU, q0 = (k - 0.5) / m * TAU, R1 = a[k % m]; k ? g.quadraticCurveTo(Math.cos(q0) * R1 * 1.12, Math.sin(q0) * R1 * 0.8, Math.cos(q) * R1, Math.sin(q) * R1 * 0.72) : g.moveTo(R1, 0); } g.fill(); }); } };
  const tufts = (g, w, h, r, wrap, n, cols) => { for (let i = 0; i < n; i++) { const s = 9 + r() * 8, c = cols[i % cols.length]; wrap(r() * w, r() * h, 40, () => { g.fillStyle = c; for (const t of [-0.6, 0, 0.6]) { g.save(); g.rotate(t); g.beginPath(); g.moveTo(-s * 0.2, 0); g.quadraticCurveTo(-s * 0.12, -s, s * 0.12, -s * 1.35); g.quadraticCurveTo(s * 0.26, -s * 0.6, s * 0.2, 0); g.fill(); g.restore(); } }); } };

  // ---------- snow ----------
  const FROST = [0x4fa98f, 0x5fb79a, 0x4b9fa0, 0x6cc0a8];
  const S = {
    // a round tree with a heavy white cap on every puff
    tree(b, x, z, s, col) {
      const f = Math.sin(x * 12.9 + z * 78.2) > 0 ? 1 : -1, P = [[0, 0.5, 0, 1.95], [1.4 * f, -0.25, 0.35, 1.3], [-1.35 * f, -0.1, 0.2, 1.42], [0.2 * f, -0.35, 1.05, 1.3], [0.45 * f, 1.45, 0.1, 1.25]], Y = 4.4 * s, a = x * 1.7 + z;
      shade0(b, x, z, 2.5 * s); b.add(G.trunk, 0x8d5f4a, x, 0, z, 0, x, 0, 0.95 * s, 3.4 * s, 0.95 * s);
      for (const [px, py, pz, r] of P) { b.add(G.ico, col, x + px * s, Y + py * s, z + pz * s, 0, a, 0, r * s, r * s * 0.94, r * s); b.dab(G.ico, 0xffffff, x + px * s, Y + (py + r * 0.36) * s, z + pz * s, 0, a, 0, r * s * 0.86, r * s * 0.68, r * s * 0.86); }
    },
    bush(b, x, z, s) {
      shade0(b, x, z, 1.9 * s); for (const [px, py, pz, r] of [[0, 0.15, 0, 1.1], [0.95, 0, 0.2, 0.8], [-0.95, 0, 0.15, 0.85]]) { b.add(G.ico, 0x58ac93, x + px * s, (0.7 + py) * s, z + pz * s, 0, x, 0, r * s, r * s * 0.94, r * s); b.dab(G.ico, 0xffffff, x + px * s, (0.7 + py + r * 0.34) * s, z + pz * s, 0, x, 0, r * s * 0.87, r * s * 0.7, r * s * 0.87); }
      for (let k = 0; k < 4; k++) b.dab(G.ico0, 0xff5c7a, x + Math.cos(k * 1.6 + x) * 1.0 * s, (0.55 + (k % 2) * 0.2) * s, z + Math.sin(k * 1.6 + x) * 0.98 * s, 0, 0, 0, 0.17 * s);
    },
    // a holly tuft, a cluster of ice, or winter flowers beside the fence
    clump(b, x, z, s, k) {
      if (k === 1) { for (const [dx, dz, h, l] of [[0, 0, 1.7, 0.1], [0.42, 0.2, 1.1, -0.35], [-0.4, 0.15, 1.2, 0.4]]) b.add(G.blade, h > 1.5 ? 0xa9e0fb : 0x86c9f2, x + dx * s, 0, z + dz * s, 0, x, l, 0.27 * s, h * s, 0.27 * s); b.dab(X.drift, 0xffffff, x, -0.02, z, 0, 0, 0, 0.95 * s, 0.26 * s, 0.8 * s); return; }
      if (k >= 3) { for (let j = 0; j < 4; j++) { const a = x * 3 + j * 1.9, d = j ? 0.6 * s : 0, X0 = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = (j ? 0.62 + (j % 2) * 0.2 : 1.0) * s, r = (j ? 0.34 : 0.44) * s; b.dab(G.stem, 0x3f9a7c, X0, 0, Z, 0, 0, 0, 0.06, h, 0.06); b.add(G.daisy, k === 3 ? 0x7fb4ff : 0xb79bff, X0, h, Z, 0.45, a, 0, r, r, r); b.dab(G.blade, 0xfff3a8, X0, h + 0.1 * r, Z + 0.1 * r, 0.45, a, 0, r * 0.42, r * 0.42, r * 0.42); } b.dab(X.drift, 0xffffff, x, -0.02, z, 0, 0, 0, 1.0 * s, 0.2 * s, 0.9 * s); return; }
      for (let j = 0; j < 5; j++) { const a = x + j * 1.257; b.add(G.blade, j % 2 ? 0x2f8f6a : 0x46a97e, x + Math.cos(a) * 0.32 * s, 0.05, z + Math.sin(a) * 0.32 * s, Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7, 0.3 * s, 0.95 * s, 0.3 * s); }
      for (let j = 0; j < 3; j++) b.dab(G.ico0, 0xff4d5e, x + Math.cos(j * 2.1 + x) * 0.24 * s, 0.5 * s, z + Math.sin(j * 2.1 + x) * 0.24 * s, 0, 0, 0, 0.19 * s); b.dab(X.drift, 0xffffff, x, -0.02, z, 0, 0, 0, 0.8 * s, 0.22 * s, 0.7 * s);
    },
    // a snowman that looks the way ry, with a scarf and a hat or a bucket
    man(b, x, z, s, ry, k) {
      const put = housePut(b, x, z, s, ry), col = [0xff5c7a, 0x5db8ff, 0xffb52e, 0x8a5cf6][k % 4]; shade0(b, x, z, 1.7 * s);
      put('add', G.ico, 0xffffff, 0, 1.0, 0, 1.35, 1.2, 1.3); put('add', G.ico, 0xffffff, 0, 2.85, 0, 1.0, 0.95, 0.98);
      put('add', G.cyl, col, 0, 2.08, 0, 0.86, 0.36, 0.84); put('add', G.box, col, 0.46, 1.62, 0.92, 0.34, 0.95, 0.2);
      put('add', G.blade, 0xff922b, 0, 2.8, 0.9, 0.15, 0.75, 0.15, 0, Math.PI / 2);
      for (const e of [1, -1]) { put('dab', G.stone, 0x1c1216, e * 0.36, 3.08, 0.86, 0.13, 0.17, 0.1); put('dab', G.ico0, 0xff9db0, e * 0.58, 2.74, 0.78, 0.14, 0.09, 0.08); b.add(G.stem, 0x7a4a34, x + e * Math.cos(ry) * 1.1 * s, 1.35 * s, z - e * Math.sin(ry) * 1.1 * s, 0, ry, -e * 0.9, 0.1 * s, 1.3 * s, 0.1 * s); }
      for (let j = 0; j < 3; j++) put('dab', G.ico0, 0x1c1216, (j - 1) * 0.2, 2.5 - (j % 2) * 0.06, 0.92, 0.06);
      for (const y of [1.45, 0.95]) put('dab', G.stone, 0x4a4560, -0.05, y, y > 1.2 ? 1.2 : 1.3, 0.12);
      if (k % 2) { put('add', G.cyl, 0x4a4560, 0, 3.66, 0, 1.0, 0.12, 1.0); put('add', G.cyl, 0x4a4560, 0, 4.1, 0, 0.64, 0.8, 0.64); put('dab', G.cyl, col, 0, 3.84, 0, 0.67, 0.2, 0.67); }
      else { put('add', G.hill, col, 0, 3.4, -0.05, 0.92, 0.85, 0.92); put('add', G.cyl, 0xffffff, 0, 3.46, -0.05, 0.98, 0.28, 0.98); put('add', G.stone, 0xffffff, 0, 4.36, -0.05, 0.3); }
    },
    // a frozen pond: a snow bank around flat ice with skate marks
    pond(b, x, z, s, ry) {
      const put = housePut(b, x, z, s, ry); put('add', G.disc, 0xffffff, 0, 0.05, 0, 5.0, 1, 3.5); put('dab', G.disc, 0x7cbfe8, 0, 0.07, 0, 4.4, 1, 3.0); put('dab', G.disc, 0xa9e0f8, 0.15, 0.09, 0.15, 4.1, 1, 2.72);
      for (const [px, pz, l, r] of [[-1.2, -0.6, 1.5, 0.5], [-0.7, -0.2, 0.9, 0.5], [1.5, 0.7, 1.2, 0.5], [1.9, 1.05, 0.6, 0.5]]) put('dab', G.disc, 0xe9fbff, px, 0.11, pz, l, 1, 0.13, r);
      for (let k = 0; k < 9; k++) { const a = k / 9 * TAU + 0.2, m = 0.55 + (k * 37 % 10) * 0.045; put('add', X.drift, 0xffffff, Math.sin(a) * 4.7, 0, Math.cos(a) * 3.25, m * 1.5, m, m * 1.2, a); }
    },
    cane(b, x, z, s, ry) { shade0(b, x, z, 0.9 * s); b.add(X.caneR, 0xff4d66, x, 0, z, 0, ry, 0, s); b.add(X.caneW, 0xffffff, x, 0, z, 0, ry, 0, s); b.add(X.drift, 0xffffff, x, 0, z, 0, 0, 0, 0.75 * s, 0.36 * s, 0.7 * s); },
    lamp(b, x, z, glow) {
      b.add(G.post, 0x4d5b8f, x, 0, z, 0, 0, 0, 0.42, 0.7, 0.42); b.add(G.cyl6, 0x4d5b8f, x, 2.4, z, 0, 0, 0, 0.16, 4.2, 0.16); b.add(G.cyl6, 0x4d5b8f, x, 4.55, z, 0, 0, 0, 0.66, 0.2, 0.66); b.add(G.cyl6, 0xffd86b, x, 5.15, z, 0, 0, 0, 0.55, 1.0, 0.55); b.dab(G.stone, 0xfff6cf, x, 5.1, z, 0, 0, 0, 0.6, 0.34, 0.6);
      b.add(G.cone, 0x4d5b8f, x, 5.95, z, 0, 0, 0, 0.85, 0.6, 0.85); b.dab(X.drift, 0xffffff, x, 5.78, z, 0, 0, 0, 0.86, 0.62, 0.86); b.add(X.drift, 0xffffff, x, 0, z, 0, 0, 0, 0.9, 0.4, 0.8); glow.push([x, 5.1, z, 5.4, 0xffc64a]);
    },
    // a log cabin under a thick blanket of snow, with light in its windows
    cabin(b, x, z, s, ry, k, glow) {
      const put = housePut(b, x, z, s, ry), wood = [0xb8743f, 0xa9663c, 0xc07f48][k % 3], dark = tint(wood, -0.35); shade0(b, x, z, 3.4 * s);
      put('add', G.plank, wood, 0, 1.15, 0, 4.2, 2.3, 3.4); put('add', X.gable, tint(wood, 0.14), 0, 2.28, 0, 2.1, 1.9, 3.36);
      for (const y of [0.5, 0.98, 1.46, 1.94]) { put('dab', G.plank, dark, 0, y, 0, 4.24, 0.07, 3.44); } for (const y of [2.55, 3.0]) put('dab', G.plank, dark, 0, y, 1.67, (4.2 - y) * 2.0, 0.07, 0.06);
      for (const e of [1, -1]) put('add', G.post, tint(wood, -0.12), e * 2.1, 0, 1.7, 0.27, 2.4, 0.27);
      put('add', X.snowRoof, 0x7a4632, 0, 1.92, 0, 2.62, 2.35, 4.0); put('add', X.snowRoof, 0xffffff, 0, 2.18, 0, 2.86, 2.55, 4.3);
      put('add', X.door, 0xff5c7a, 0, 0.1, 1.76, 1.05, 1.15, 1); put('dab', G.stone, 0xffd23f, 0.32, 0.85, 1.92, 0.09); put('add', G.plank, 0xffffff, 0, 0.08, 2.25, 1.5, 0.2, 0.8);
      for (const e of [1, -1]) { put('add', G.plank, 0xfff3dc, e * 1.33, 1.25, 1.74, 1.0, 1.05, 0.14); put('dab', G.plank, 0xffd95e, e * 1.33, 1.25, 1.8, 0.78, 0.83, 0.1); put('dab', G.plank, 0xfff3dc, e * 1.33, 1.25, 1.84, 0.1, 0.83, 0.08); put('dab', G.plank, 0xfff3dc, e * 1.33, 1.25, 1.84, 0.78, 0.1, 0.08); put('add', X.drift, 0xffffff, e * 1.33, 0.66, 1.86, 0.62, 0.2, 0.26); }
      put('add', G.stone, 0xfff3dc, 0, 2.86, 1.66, 0.5, 0.5, 0.12); put('dab', G.stone, 0xffd95e, 0, 2.86, 1.74, 0.38, 0.38, 0.1);
      put('add', G.plank, 0xd0605a, -1.25, 4.0, -0.5, 0.75, 1.7, 0.75); put('add', X.drift, 0xffffff, -1.25, 4.8, -0.5, 0.6, 0.36, 0.6); for (const [px, py, r] of [[-1.05, 5.65, 0.34], [-0.7, 6.35, 0.5], [-0.15, 7.2, 0.68]]) put('add', G.stone, 0xe6eefb, px, py, -0.5, r);
      for (const [px, pz, w] of [[2.5, 0.9, 1.2], [-2.6, 0.3, 1.3], [1.9, 2.2, 0.8], [-1.9, 2.25, 0.85]]) put('add', X.drift, 0xffffff, px, 0, pz, w, w * 0.5, w * 0.8);
      glow.push([...spot(x, z, s, ry, 0, 1.5, 2.5), 7.5 * s, 0xffc04a]);
    }
  };

  // ---------- sunset ----------
  const PALM = [0x7a4a86, 0x6a3f7c, 0x55398f, 0x6b48a8, 0x4a2f72];       // trunk, trunk, leaf, leaf, nuts: almost a silhouette
  const BLOOM = [[0xff8fbe, 0xffc6dc, 0xe4649c], [0xffa3a0, 0xffd3c0, 0xe87a86], [0xf57ab4, 0xffb7d4, 0xc9559c], [0xffb27a, 0xffdca0, 0xe88a5c]];
  const U = {
    blossom(b, x, z, s, k) {
      const f = Math.sin(x * 12.9 + z * 78.2) > 0 ? 1 : -1, [c, hi, lo] = BLOOM[k % 4]; shade0(b, x, z, 2.7 * s);
      b.add(G.trunk, 0x7a4560, x, 0, z, 0, x, 0.05 * f, 0.9 * s, 3.5 * s, 0.9 * s); b.add(G.cyl6, 0x7a4560, x + 0.75 * f * s, 2.6 * s, z, 0, 0, -0.85 * f, 0.18 * s, 2.0 * s, 0.18 * s);
      PROPS.crown(b, x, 4.5 * s, z, s, c, [[0, 0.75, 0, 1.75], [1.75 * f, -0.1, 0.3, 1.3], [-1.6 * f, 0.05, 0.2, 1.4], [0.1 * f, -0.2, 1.05, 1.25], [0.55 * f, 1.6, 0.1, 1.1]], hi, lo);
      for (let j = 0; j < 5; j++) b.dab(G.disc, j % 2 ? hi : c, x + Math.cos(j * 2.4 + x) * (1.2 + j * 0.42) * s, 0.06, z + Math.sin(j * 2.4 + x) * (1.2 + j * 0.42) * s, 0, j, 0, 0.24 * s, 1, 0.14 * s);
    },
    // tall feathery grass
    plume(b, x, z, s) { shade0(b, x, z, 1.2 * s); for (let k = 0; k < 7; k++) { const a = k * 1.047 + x, l = k ? 0.20 + (k % 3) * 0.12 : 0.02, h = (k ? 1.5 + (k % 2) * 0.45 : 2.3) * s, dx = Math.cos(a) * l, dz = Math.sin(a) * l; b.dab(G.stem, 0xd08c42, x, 0, z, dz, 0, -dx, 0.06 * s, h, 0.06 * s); b.add(X.feather, [0xfff0cc, 0xffd3a0, 0xffc0b0][k % 3], x + dx * h * 0.72, h * 0.72, z + dz * h * 0.72, dz * 1.5, 0, -dx * 1.5, 0.21 * s, 1.45 * s, 0.21 * s); }
      for (let k = 0; k < 6; k++) { const a = k * 1.047 + x + 0.5; b.dab(G.blade, k % 2 ? 0xe0a04a : 0xc98338, x + Math.cos(a) * 0.2 * s, 0, z + Math.sin(a) * 0.2 * s, Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75, 0.16 * s, 1.2 * s, 0.16 * s); } },
    clump(b, x, z, s, k) {
      if (k === 0) { for (let j = 0; j < 6; j++) { const a = x + j * 1.05, l = j ? 0.5 : 0; b.add(G.blade, j % 2 ? 0xffd876 : 0xe79a3c, x + Math.cos(a) * 0.25 * s, 0, z + Math.sin(a) * 0.25 * s, Math.sin(a) * l, 0, -Math.cos(a) * l, 0.2 * s, (j ? 1.25 : 1.7) * s, 0.2 * s); } return; }
      const col = [0, 0xff6fa8, 0xffffff, 0xb07cf0, 0xff7a4d][k]; for (let j = 0; j < 3; j++) { const a = x + j * 2.1; b.dab(G.blade, j % 2 ? 0xd98c38 : 0xb9743c, x + Math.cos(a) * 0.3 * s, 0, z + Math.sin(a) * 0.3 * s, Math.sin(a) * 0.45, 0, -Math.cos(a) * 0.45, 0.3 * s, 0.85 * s, 0.3 * s); }
      for (let j = 0; j < 4; j++) { const a = x * 3 + j * 1.9, d = j ? 0.68 * s : 0, X0 = x + Math.cos(a) * d, Z = z + Math.sin(a) * d, h = (j ? 0.72 + (j % 2) * 0.22 : 1.12) * s, r = (j ? 0.36 : 0.46) * s; b.dab(G.stem, 0xa8683a, X0, 0, Z, 0, 0, 0, 0.06, h, 0.06); b.add(G.daisy, col, X0, h, Z, 0.45, a, 0, r, r, r); b.dab(G.blade, 0xffd23f, X0, h + 0.1 * r, Z + 0.1 * r, 0.45, a, 0, r * 0.42, r * 0.42, r * 0.42); }
    },
    lantern(b, x, y, z, s, col = 0xff9a3a) { b.add(X.lantern, col, x, y, z, 0, 0, 0, s, s * 1.15, s); b.dab(X.lantern, 0xffe39a, x, y, z, 0, 0.2, 0, s * 1.03, s * 0.5, s * 1.03); b.add(G.cyl6, 0x5d3a72, x, y + 0.62 * s, z, 0, 0, 0, 0.42 * s, 0.2 * s, 0.42 * s); b.dab(G.cyl6, 0x5d3a72, x, y - 0.6 * s, z, 0, 0, 0, 0.36 * s, 0.14 * s, 0.36 * s); },
    // a post with an arm, and a paper lantern hanging from it over the grass
    lamp(b, x, z, glow, ry) {
      const dx = Math.sin(ry), dz = Math.cos(ry); shade0(b, x, z, 1.2); b.add(G.post, 0x6a4080, x, 0, z, 0, 0, 0, 0.42, 0.7, 0.42); b.add(G.cyl6, 0x6a4080, x, 2.9, z, 0, 0, 0, 0.16, 5.4, 0.16); b.add(G.stone, 0xffd23f, x, 5.75, z, 0, 0, 0, 0.3);
      b.add(G.plank, 0x6a4080, x + dx * 0.75, 5.35, z + dz * 0.75, 0, ry, 0, 0.16, 0.16, 1.7); b.dab(G.plank, 0x5d3a72, x + dx * 1.4, 5.1, z + dz * 1.4, 0, 0, 0, 0.05, 0.5, 0.05); U.lantern(b, x + dx * 1.4, 4.1, z + dz * 1.4, 0.8); glow.push([x + dx * 1.4, 4.1, z + dz * 1.4, 6.2, 0xffb03a]);
    },
    // a round house under a dome, with light in its arched windows
    domeHouse(b, x, z, s, ry, k, glow) {
      const put = housePut(b, x, z, s, ry), cap = [0x8a5cf6, 0x2fb3b0, 0xff5c8a][k % 3], hi = tint(cap, 0.34), wall = 0xffdcb0; shade0(b, x, z, 3.0 * s);
      put('add', G.cyl, 0xe39a86, 0, 0.18, 0, 2.5, 0.36, 2.5); put('add', G.cyl, wall, 0, 1.4, 0, 2.2, 2.5, 2.2); put('add', G.cyl, 0xffb08a, 0, 2.62, 0, 2.36, 0.34, 2.36); put('add', X.dome, cap, 0, 2.76, 0, 2.2, 2.2, 2.2);
      put('add', G.stone, 0xffd23f, 0, 5.55, 0, 0.36);
      for (const [a, y, w] of [[-0.55, 3.9, 0.62], [-0.8, 3.25, 0.3]]) put('dab', G.stone, hi, Math.sin(a) * 2.02, y, Math.cos(a) * 1.95, w * 0.5, w, 0.24, a, -0.5);
      put('add', X.door, 0x6a3f9a, 0, 0.3, 2.14, 1.2, 1.2, 1); put('dab', X.door, 0x8a5cc4, 0, 0.3, 2.2, 0.86, 1.04, 1); put('dab', G.stone, 0xffd23f, 0.26, 1.05, 2.33, 0.09); put('add', G.cyl, 0xe39a86, 0, 0.1, 2.5, 1.0, 0.2, 0.7);
      for (const e of [1, -1]) { const a = e * 0.82; put('add', X.door, 0xfff1d6, Math.sin(a) * 2.14, 0.95, Math.cos(a) * 2.14, 0.86, 0.78, 0.9, a); put('dab', X.door, 0xffd95e, Math.sin(a) * 2.2, 1.04, Math.cos(a) * 2.2, 0.62, 0.62, 0.9, a); put('dab', G.plank, 0xfff1d6, Math.sin(a) * 2.32, 1.5, Math.cos(a) * 2.32, 0.08, 0.92, 0.05, a); }
      // a striped awning over the door, and flower tubs beside it
      for (let j = 0; j < 5; j++) put('add', G.plank, j % 2 ? 0xffffff : 0xff6f91, (j - 2) * 0.36, 2.28, 2.62, 0.36, 0.1, 1.05, 0, 0.42);
      for (const e of [1, -1]) { put('add', G.cyl, 0xc9707f, e * 1.1, 0.3, 2.6, 0.34, 0.6, 0.34); put('add', G.stone, 0xff8fbe, e * 1.1, 0.78, 2.6, 0.44, 0.36, 0.44); }
      glow.push([...spot(x, z, s, ry, 0, 1.6, 2.9), 7 * s, 0xffb03a]);
    }
  };

  // ---------- the three worlds ----------
  const pole = (e, p, H, post, ball) => { e.add(G.post, post, p.x, 0, p.z, 0, 0, 0, 0.17, H + 0.25, 0.17); e.add(G.stone, ball, p.x, H + 0.4, p.z, 0, 0, 0, 0.3); };
  return {
    meadow: {
      shade: 0x6fbd4a, verge: [0xf8e3b0, 0xe2bf80, 0xe9cd92, 0xfff3cf], trees: 340, clumps: 170, far: 22,
      ground(g, w, h, r, wrap) { g.fillStyle = '#92da66'; g.fillRect(0, 0, w, h); g.fillStyle = '#8ad65f'; for (let k = 0; k < 2; k++) g.fillRect(k * w / 2, 0, w / 4, h); patches(g, w, h, r, wrap, 16, ['#9de373', '#88d15c']); tufts(g, w, h, r, wrap, 70, ['#b5ee8b', '#6fbd4a', '#6fbd4a']); },      // mown in two tones
      // wooden fence: round-topped posts and soft planks
      fence(b, p, mx, mz, len, ang) { b.add(G.post, 0xb97a4a, p.x, 0, p.z, 0, 0, 0, 0.3, 1.85, 0.3); b.add(G.plank, 0xe0a56b, mx, 1.3, mz, 0, ang, 0, 0.18, 0.32, len); b.add(G.plank, 0xe0a56b, mx, 0.65, mz, 0, ang, 0, 0.18, 0.32, len); },
      lamp(b, p) { PROPS.lamp(b, p.x, p.z); },
      clump(b, x, z, s, k) { PROPS.clump(b, x, z, s, [0xff6b9e, 0xffd23f, 0xffffff, 0xc77dff, 0xff924c][k]); },
      tree(b, x, z, s, k, R) {
        if (k < 0.45) PROPS.roundTree(b, x, z, s, [0x5fc24a, 0x4fb54a, 0x7acb55, 0x45ad5e][(R() * 4) | 0]); else if (k < 0.7) PROPS.pine(b, x, z, s); else if (k < 0.85) PROPS.bush(b, x, z, s); else if (k < 0.93) PROPS.rock(b, x, z, s); else PROPS.palm(b, x, z, s);
        return k < 0.7 || k >= 0.93;
      },
      house(e, x, z, s, ry, k) { PROPS.house(e, x, z, s, ry, [0xff5c7a, 0x8a5cf6, 0xffa53d][k % 3]); for (let j = 0; j < 4; j++) { const a = j * 1.7 + k; PROPS.clump(e, x + Math.cos(a) * 4.6, z + Math.sin(a) * 4.6, 1.3, [0xffd23f, 0xff6b9e, 0xffffff][j % 3]); } },
      pole(e, p, H) { pole(e, p, H, 0xfff0d2, 0xffd23f); }, rope: 0xfff0d2, hangs: 7,
      hang(e, i, x, y, z, ry) { e.add(G.flag, [0xff5c7a, 0xffd23f, 0x5db8ff, 0x7fd35f, 0x8a5cf6][i % 5], x, y, z, 0, ry + Math.PI / 2, 0, 0.62, 1.15, 0.62); }
    },
    snow: {
      shade: 0xc4d6ee, verge: [0xcfe2f6, 0x9fbfe2, 0xffffff, 0xb6d0ec], trees: 265, clumps: 130, far: 12, air: 'snow',
      ground(g, w, h, r, wrap) {
        g.fillStyle = '#edf4fd'; g.fillRect(0, 0, w, h); patches(g, w, h, r, wrap, 18, ['#e0ebf9', '#f9fcff', '#e6effb'], 70);
        for (let i = 0; i < 26; i++) { const s = 26 + r() * 44, c = i % 2 ? '#d2e1f5' : '#ffffff'; wrap(r() * w, r() * h, 90, () => { g.strokeStyle = c; g.lineWidth = 5; g.lineCap = 'round'; g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(-s * 0.4, -s * 0.34, 0, 0); g.quadraticCurveTo(s * 0.4, s * 0.3, s, 0); g.stroke(); }); }      // wind lines
        for (let i = 0; i < 46; i++) { const s = 6 + r() * 7, c = i % 3 ? '#ffffff' : '#bcd3f0'; wrap(r() * w, r() * h, 20, () => { g.fillStyle = c; g.beginPath(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, q = k % 2 ? s * 0.28 : s; g.lineTo(Math.cos(a) * q, Math.sin(a) * q); } g.fill(); }); }   // glitter
        for (let i = 0; i < 2; i++) { let x = r() * w, y = r() * h, a = r() * TAU; for (let k = 0; k < 13; k++) { a += (r() - 0.5) * 0.5; x += Math.cos(a) * 34; y += Math.sin(a) * 34; const e = k % 2 ? 9 : -9, q = a; wrap(x - Math.sin(a) * e, y + Math.cos(a) * e, 14, () => { g.rotate(q); g.fillStyle = '#c3d6ef'; g.beginPath(); g.ellipse(0, 0, 9, 5.4, 0, 0, TAU); g.fill(); }); } }      // little footprints
      },
      // the same fence in dark wood, with snow lying on it
      fence(b, p, mx, mz, len, ang) { b.add(G.post, 0x8f5f5a, p.x, 0, p.z, 0, 0, 0, 0.3, 1.8, 0.3); b.dab(G.blade, 0xffffff, p.x, 1.62, p.z, 0, ang + 0.785, 0, 0.46, 0.55, 0.46); b.add(G.plank, 0xb98272, mx, 1.05, mz, 0, ang, 0, 0.18, 0.34, len); b.dab(G.plank, 0xffffff, mx, 1.28, mz, 0, ang, 0, 0.27, 0.17, len); },
      lamp(b, p, i, ry, glow) { if (i % 2) S.cane(b, p.x, p.z, 1.45, ry - Math.PI / 2); else S.lamp(b, p.x, p.z, glow); },
      clump: S.clump,
      tree(b, x, z, s, k, R) {
        if (k < 0.52) PROPS.pine(b, x, z, s * 1.08, [0x3a9468, 0x2f8a78, 0x4aa07a, 0x8fc3dd][(R() * 4) | 0], true); else if (k < 0.72) S.tree(b, x, z, s, FROST[(R() * 4) | 0]); else if (k < 0.84) S.bush(b, x, z, s); else if (k < 0.92) PROPS.snowRock(b, x, z, s); else if (k < 0.96) S.pond(b, x, z, s * 1.3, x); else S.man(b, x, z, s, z, (R() * 4) | 0);
        return k < 0.72;
      },
      house(e, x, z, s, ry, k, glow) { S.cabin(e, x, z, s * 0.98, ry, k, glow); const a = ry + 0.95; e.far = true; PROPS.snowPine(e, x + Math.sin(ry + 2.0) * 5.4, z + Math.cos(ry + 2.0) * 5.4, 0.8); S.man(e, x + Math.sin(a) * 5.6, z + Math.cos(a) * 5.6, 0.72, ry, k); e.far = false; },
      // beside the road: a snowman who watches the race, or a pond
      side(b, x, z, ry, i) { if (i % 3 === 1) S.pond(b, x, z, 1.05, ry + 0.3); else S.man(b, x, z, 1.12, ry, i); },
      pole(e, p, H, ry, j) { e.add(X.caneR, 0xff4d66, p.x, 0, p.z, 0, ry + (j ? -1 : 1) * Math.PI / 2, 0, 1.08); e.add(X.caneW, 0xffffff, p.x, 0, p.z, 0, ry + (j ? -1 : 1) * Math.PI / 2, 0, 1.08); }, rope: 0x4d5b8f, hangs: 7,
      hang(e, i, x, y, z) { e.add(G.ico0, [0xffd23f, 0xff5c7a, 0x5db8ff, 0x7fe08a, 0xffa53d][i % 5], x, y - 0.42, z, 0, i, 0, 0.32, 0.42, 0.32); }
    },
    sunset: {
      shade: 0xdc9c62, verge: [0xffb9a6, 0xd87a80, 0xff9ec0, 0xffe4c4], trees: 260, clumps: 120, far: 11, air: 'sunset',
      ground(g, w, h, r, wrap) {
        g.fillStyle = '#f9d07c'; g.fillRect(0, 0, w, h); g.fillStyle = '#f5c56c'; for (let k = 0; k < 2; k++) g.fillRect(k * w / 2, 0, w / 4, h); patches(g, w, h, r, wrap, 16, ['#fddd97', '#f1b965', '#f8c385']); tufts(g, w, h, r, wrap, 84, ['#fff0ba', '#e2a04a', '#e9ac58']);
        for (let i = 0; i < 40; i++) { const c = i % 2 ? '#ff9dbd' : '#ffc4d2', a = r() * TAU; wrap(r() * w, r() * h, 12, () => { g.rotate(a); g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 8, 4.6, 0, 0, TAU); g.fill(); }); }      // fallen petals
      },
      // low posts with golden tops and two cream rails
      fence(b, p, mx, mz, len, ang) { b.add(G.post, 0x7d4a7e, p.x, 0, p.z, 0, 0, 0, 0.29, 1.65, 0.29); b.dab(G.blade, 0xffd23f, p.x, 1.48, p.z, 0, ang + 0.785, 0, 0.42, 0.62, 0.42); b.add(G.plank, 0xffc894, mx, 1.25, mz, 0, ang, 0, 0.15, 0.24, len); b.add(G.plank, 0xf2a57e, mx, 0.68, mz, 0, ang, 0, 0.15, 0.24, len); },
      lamp(b, p, i, ry, glow) { U.lamp(b, p.x, p.z, glow, ry + Math.PI); },
      clump: U.clump,
      tree(b, x, z, s, k, R) {
        if (k < 0.42) U.blossom(b, x, z, s, (R() * 4) | 0); else if (k < 0.72) PROPS.palm(b, x, z, s * 1.22, PALM); else if (k < 0.82) PROPS.bush(b, x, z, s, 0xf0699c, 0xffb0c4, 0xc44d8e); else if (k < 0.89) PROPS.rock(b, x, z, s, 0xb48ac8); else U.plume(b, x, z, s * 1.15);
        return k < 0.72;
      },
      house(e, x, z, s, ry, k, glow) { U.domeHouse(e, x, z, s * 1.02, ry, k, glow); e.far = true; PROPS.palm(e, x + Math.sin(ry + 2.2) * 5.2, z + Math.cos(ry + 2.2) * 5.2, 1.15, PALM); for (let j = 0; j < 3; j++) { const a = ry - 1.1 + j * 1.1; U.clump(e, x + Math.sin(a) * 4.8, z + Math.cos(a) * 4.8, 1.3, 1 + j); } e.far = false; },
      side(b, x, z, ry, i) { if (i % 2) { U.plume(b, x, z, 1.5); U.plume(b, x + 1.9, z + 0.8, 1.15); } else PROPS.palm(b, x, z, 1.25, PALM); },
      pole(e, p, H) { pole(e, p, H + 0.2, 0x6a4080, 0xffd23f); }, rope: 0x6a4080, hangs: 3,
      hang(e, i, x, y, z) { U.lantern(e, x, y - 0.86, z, 0.68, [0xff9a3a, 0xff6f91, 0xa678f0, 0xffc23a][i % 4]); }
    },
    // an enclosure in another world: its floor, stones and fence, and what grows there instead
    pens: {
      snow: { ground: c => new THREE.Color(0xeaf3fd).lerp(c, 0.10).getHex(), stone: [0xdfeaf8, 0xc6d6ee], post: 0x8f5f5a, rail: 0xb98272, snow: true, water: [0xa9e0f8, 0xffffff, 0xffffff],
        prop: { acacia: 'snowTree', round: 'snowTree', appletree: 'snowTree', palm: 'snowPine', pine: 'snowPine', cactus: 'snowman', rock: 'snowrock', grass: 'winter', flower: 'winter', reed: 'winter', mushroom: 'winter', bush: 'snowBush', hay: 'snowBush', birdhouse: 'snowman', log: 'snowrock' } },
      sunset: { ground: c => new THREE.Color(0xf8c274).lerp(c, 0.22).getHex(), stone: [0xc9a0d4, 0xab84c2], post: 0x7d4a7e, rail: 0xffc894, water: [0xff9fc0, 0xffe0b8, 0xffb7d4],
        prop: { acacia: 'dusk', round: 'dusk', appletree: 'dusk', pine: 'dusk', palm: 'duskPalm', cactus: 'duskPalm', grass: 'plume', reed: 'plume', hay: 'plume', flower: 'gold', mushroom: 'gold', bush: 'duskBush', log: 'gold', snowrock: 'rock', snowman: 'plume' } }
    },
    penProps: {
      snowTree: (b, x, z, s) => S.tree(b, x, z, s, FROST[(Math.abs(x * 7) | 0) % 4]), snowBush: S.bush, winter: (b, x, z, s) => S.clump(b, x, z, s * 1.1, (Math.abs(x * 5) | 0) % 5),
      dusk: (b, x, z, s) => U.blossom(b, x, z, s, (Math.abs(x * 7) | 0) % 4), duskPalm: (b, x, z, s) => PROPS.palm(b, x, z, s, PALM), duskBush: (b, x, z, s) => PROPS.bush(b, x, z, s, 0xf0699c, 0xffb0c4, 0xc44d8e), plume: U.plume, gold: (b, x, z, s) => U.clump(b, x, z, s * 1.1, 1 + (Math.abs(x * 5) | 0) % 4)
    }
  };
}

// ---------- what floats in the air ----------
// One draw call per world: the soft light around lamps and windows (always), and flakes, petals and fireflies that fill a
// box around the camera (not in calm mode, not on a slow phone). Drawn before the letter bubbles, which paint over them.
const AIR = { snow: [[1, 340]], sunset: [[2, 60], [3, 40]] };
export class Air {
  constructor(parent, kind, glows) {
    const P = [], K = [], C = [], c = new THREE.Color(), R = (() => { let s = 77; return () => (s = (s * 16807) % 2147483647) / 2147483647; })(), add = (x, y, z, size, k, ph, col) => { P.push(x, y, z, size); K.push(k, ph); c.set(col); C.push(c.r, c.g, c.b); };
    for (const [x, y, z, size, col] of glows) add(x, y, z, size, 0, 0, col);
    this.still = glows.length;
    for (const [k, n] of AIR[kind] || []) for (let i = 0; i < n; i++) add(R(), R(), R(), k === 1 ? 0.10 + R() * 0.13 : k === 2 ? 0.2 + R() * 0.1 : 0.62, k, R() * TAU, k === 1 ? 0xffffff : k === 2 ? [0xff9ec0, 0xffc9d8, 0xffffff][i % 3] : 0xffe36a);
    this.all = P.length / 4;
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(2, 2); g.index = q.index; g.setAttribute('position', q.attributes.position);
    g.setAttribute('aP', new THREE.InstancedBufferAttribute(new Float32Array(P), 4)); g.setAttribute('aK', new THREE.InstancedBufferAttribute(new Float32Array(K), 2)); g.setAttribute('aC', new THREE.InstancedBufferAttribute(new Float32Array(C), 3));
    this.u = { t: { value: 0 } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u,
      vertexShader: `attribute vec4 aP; attribute vec2 aK; attribute vec3 aC; uniform float t; varying vec2 p; varying vec4 vC; varying float k, up;
      void main(){ k = aK.x; p = position.xy; vec3 c = aP.xyz; float a = 1., s = aP.w, ph = aK.y;
        if (k > .5) { vec3 B = k < 2.5 ? vec3(54., 26., 54.) : vec3(60., 5., 60.), q = c * B;
          if (k < 2.5) q += vec3(t * .8 + sin(t * .7 + ph) * 1.3, -t * (1.7 + ph * .16) * (k < 1.5 ? 1. : .6), cos(t * .6 + ph) * 1.3); else q += vec3(sin(t * .5 + ph) * 2.4, sin(t * .9 + ph * 3.) * .6, cos(t * .4 + ph * 2.) * 2.4);
          vec3 o = vec3(cameraPosition.x, k < 2.5 ? 10. : 3.4, cameraPosition.z), r = mod(q - o, B) - B * .5; c = o + r;
          a = (1. - smoothstep(.36, .5, max(abs(r.x) / B.x, abs(r.z) / B.z))) * smoothstep(5., 9., distance(c, cameraPosition)); if (k > 2.5) a *= .35 + .65 * smoothstep(-.3, .7, sin(t * 1.7 + ph * 5.)); }
        vec4 m = viewMatrix * vec4(c, 1.); float w = k > 1.5 && k < 2.5 ? t * 1.6 + ph : 0.; vec2 e = k > 1.5 && k < 2.5 ? vec2(1., .35 + .5 * abs(sin(t * 1.9 + ph))) : vec2(1.); mat2 M = mat2(cos(w), sin(w), -sin(w), cos(w));
        if (k < .5) m.xyz += normalize(-m.xyz) * 1.2;
        m.xy += M * (position.xy * e) * s; up = c.y + position.y * s; gl_Position = projectionMatrix * m; vC = vec4(aC, a); }`,
      fragmentShader: `varying vec2 p; varying vec4 vC; varying float k, up; void main(){ float r = length(p), a; vec3 c = vC.rgb;
        if (k < .5) { a = 1. - r; a = a * a * .55 * smoothstep(0., 2.6, up); if (r > 1.) a = 0.; }
        else if (k < 1.5) { float w = fwidth(r); a = 1. - smoothstep(.96 - w, 1., r); c = mix(c, vec3(.50, .68, .93), smoothstep(.62 - w, .62 + w, r) * .75); }
        else if (k < 2.5) { float w = fwidth(r); a = 1. - smoothstep(1. - w * 1.5, 1., r); }
        else { a = smoothstep(1., 0., r); a = a * a * .75; c = mix(c, vec3(1., .98, .82), 1. - smoothstep(.16, .24, r)); a = max(a, 1. - smoothstep(.18, .26, r)); }
        gl_FragColor = vec4(c, a * vC.a); if (gl_FragColor.a < .004) discard;\n#include <colorspace_fragment>\n}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = -1; parent.add(this.mesh);      // before every other see-through thing: number tags and bubbles paint over a flake
  }
  // lights within r of c go out (no c: all on)
  free(c, r) { const a = this.mesh.geometry.attributes.aP; if (!this.size) this.size = a.array.slice(); for (let i = 0; i < this.still; i++) a.setW(i, c && Math.hypot(a.getX(i) - c.x, a.getZ(i) - c.z) < r ? 0 : this.size[i * 4 + 3]); a.needsUpdate = true; }
  frame(dt, on) { this.u.t.value = (this.u.t.value + dt) % 3000; const n = on ? this.all : this.still; this.mesh.geometry.instanceCount = n; this.mesh.visible = n > 0; }
}
