// Cartoon objects for the themed word packs (home, market, sea, sky & garden), in the same look as the animals:
// soft rounded shapes, flat paint, ink outline. Living things and sky friends get the animals' big shiny eyes; plain
// objects stay plain, so that the word is easy to read from the picture.
// They face +Z, stand on y = 0, update(t, mode) with 'idle' | 'happy'.
// Ids are shared between the Arabic and English words (كوب / CUP -> 'cup').
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { toon } from './animals.js';
import { cel, outlineAll } from './toon.js';

const TAU = Math.PI * 2, PI = Math.PI, { sin, cos, sqrt, max, abs } = Math, V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const css = c => '#' + c.toString(16).padStart(6, '0');

// every builder always asks for the same shapes in the same order, so each shape is made once and shared
const MEMO = new Map(); let cur = '', nth = 0;
const memo = f => { const k = cur + '#' + nth++; if (!MEMO.has(k)) { const g = f(); g.userData.shared = true; MEMO.set(k, g); } return MEMO.get(k); };
const S = {};
const shared = (k, f) => S[k] || (S[k] = Object.assign(f(), { userData: { shared: true } }));
const SPH = () => shared('sph', () => new THREE.SphereGeometry(1, 24, 18)), MID = () => shared('mid', () => new THREE.SphereGeometry(1, 16, 12)), DOT = () => shared('dot', () => new THREE.SphereGeometry(1, 12, 8)), HEMI = () => shared('hemi', () => new THREE.LatheGeometry([...Array(13)].map((_, i) => new THREE.Vector2(max(1e-4, sin(PI / 2 + i / 12 * PI / 2) * 1), sin(i / 12 * PI / 2))).concat().reverse().concat([new THREE.Vector2(0.95, -0.06), new THREE.Vector2(1e-4, -0.06)]).reverse(), 28));

// a mesh: geometry, colour, position, rotation, scale
function m(par, geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  const o = new THREE.Mesh(geo, typeof c === 'number' ? toon(c) : c); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.set(sx, sy, sz); par.add(o); return o;
}
const group = (par, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(rx, ry, rz); par.add(g); return g; };
const ball = (par, c, x, y, z, sx, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => m(par, max(sx, sy, sz) < 0.2 ? DOT() : max(sx, sy, sz) < 0.5 ? MID() : SPH(), c, x, y, z, rx, ry, rz, sx, sy, sz);
const box = (par, c, x, y, z, w, h, d, r = 0.12, rx = 0, ry = 0, rz = 0) => m(par, memo(() => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01))), c, x, y, z, rx, ry, rz);
// a turned shape from [radius, height] points; soft = one smooth curve, else every corner is slightly rounded
function lathe(par, c, pts, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, soft = false) {
  return m(par, memo(() => {
    let P = pts.map(p => new THREE.Vector2(max(p[0], 1e-4), p[1]));
    if (soft) P = new THREE.SplineCurve(P).getPoints(pts.length * 4).map(p => new THREE.Vector2(max(p.x, 1e-4), p.y));
    else { const Q = [P[0]]; for (let i = 1; i < P.length - 1; i++) { const a = P[i - 1], b = P[i], d = P[i + 1], r = Math.min(0.09, a.distanceTo(b) * 0.45, b.distanceTo(d) * 0.45), u = a.clone().sub(b).setLength(r).add(b), v = d.clone().sub(b).setLength(r).add(b); for (const t of [0, 0.35, 0.65, 1]) Q.push(u.clone().multiplyScalar((1 - t) * (1 - t)).addScaledVector(b, 2 * t * (1 - t)).addScaledVector(v, t * t)); } Q.push(P[P.length - 1]); P = Q; }
    return new THREE.LatheGeometry(P, 32);
  }), c, x, y, z, rx, ry, rz);
}
// a bendy tube through points, with a radius for each point; flat squashes it across
function tube(par, c, pts, radii, { seg = 5, rg = 12, flat = 1 } = {}) {
  return m(par, memo(() => {
    const cv = new THREE.CatmullRomCurve3(pts.map(p => V3(...p))), n = (pts.length - 1) * seg, F = cv.computeFrenetFrames(n), pos = [], idx = [], rad = t => { const f = t * (radii.length - 1), i = Math.min(radii.length - 2, f | 0); return radii[i] + (radii[i + 1] - radii[i]) * (f - i); };
    const rows = [];
    for (let k = 4; k > 0; k--) { const a = k / 4 * PI / 2; rows.push([cv.getPoint(0).addScaledVector(F.tangents[0], -sin(a) * rad(0)), 0, max(cos(a), 0.01) * rad(0)]); }
    for (let i = 0; i <= n; i++) rows.push([cv.getPoint(i / n), i, rad(i / n)]);
    for (let k = 1; k <= 4; k++) { const a = k / 4 * PI / 2; rows.push([cv.getPoint(1).addScaledVector(F.tangents[n], sin(a) * rad(1)), n, max(cos(a), 0.01) * rad(1)]); }
    rows.forEach(([p, i, r], j) => { for (let k = 0; k < rg; k++) { const a = k / rg * TAU, q = p.clone().addScaledVector(F.normals[i], cos(a) * r).addScaledVector(F.binormals[i], sin(a) * r * flat); pos.push(q.x, q.y, q.z); if (j) { const A = (j - 1) * rg + k, B = (j - 1) * rg + (k + 1) % rg; idx.push(A, B, A + rg, B, B + rg, A + rg); } } });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }), c);
}
const ring = (par, c, r, w, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, arc = TAU) => m(par, memo(() => new THREE.TorusGeometry(r, w, 10, 32, arc)), c, x, y, z, rx, ry, rz, sx, sy, sz);
// a flat outline given thickness and a soft edge; smooth = curve through the points
function slab(par, c, pts, depth, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, { bevel = 0.09, smooth = true } = {}) {
  return m(par, memo(() => { const P = pts.map(p => new THREE.Vector2(p[0], p[1])), s = new THREE.Shape(smooth ? new THREE.SplineCurve([...P, P[0]]).getPoints(P.length * 6).slice(0, -1) : P); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 20 }).translate(0, 0, -depth / 2); }), c, x, y, z, rx, ry, rz);
}
const leaf = (par, c, x, y, z, L, W, rx = 0, ry = 0, rz = 0) => slab(par, c, [[0, 0], [W * 0.42, L * 0.3], [W * 0.4, L * 0.62], [0, L], [-W * 0.4, L * 0.62], [-W * 0.42, L * 0.3]], 0.03, x, y, z, rx, ry, rz, { bevel: 0.04 });

// ---- painted patches that follow the surface: faces, labels, shine
const TEX = new Map();
function patch(par, key, draw, x, y, w, h, surf, eps = 0.02) {
  const g = memo(() => { const n = 14, g = new THREE.PlaneGeometry(w, h, n, n), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + x, p.getY(i) + y, surf(p.getX(i) + x, p.getY(i) + y) + eps); g.computeBoundingSphere(); return g; });
  if (!TEX.has(key)) {
    const c = document.createElement('canvas'), k = 256 / max(w, h); c.width = Math.max(8, Math.round(w * k)); c.height = Math.max(8, Math.round(h * k)); const q = c.getContext('2d'); q.setTransform(k, 0, 0, -k, c.width / 2, c.height / 2); q.lineCap = q.lineJoin = 'round'; draw(q);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    TEX.set(key, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
  }
  const o = new THREE.Mesh(g, TEX.get(key)); par.add(o); return o;
}
const oval = (cx, cy, cz, rx, ry, rz) => (x, y) => cz + rz * sqrt(max(0.02, 1 - ((x - cx) / rx) ** 2 - ((y - cy) / ry) ** 2));
const drum = (r, z = 0) => x => z + sqrt(max(0.01, r * r - x * x));
const flat = z => () => z;
const dot = (q, x, y, rx, ry, c, a = 1, rot = 0) => { q.globalAlpha = a; q.fillStyle = c; q.beginPath(); q.ellipse(x, y, rx, ry, rot, 0, TAU); q.fill(); q.globalAlpha = 1; };
const line = (q, pts, w, c) => { q.strokeStyle = c; q.lineWidth = w; q.beginPath(); pts.forEach((p, i) => (p.length > 2 ? q.quadraticCurveTo(...p) : i ? q.lineTo(...p) : q.moveTo(...p))); q.stroke(); };
const IRIS = { brown: ['#2a1210', '#4a241a', '#9a6440', '#e2b488'], blue: ['#0c1c38', '#1e4478', '#4e8cc8', '#c2e4fa'], green: ['#0c2a14', '#1e6434', '#5cb860', '#d2f6a8'], violet: ['#1e1040', '#4a2c8c', '#9a6ed8', '#e6d0ff'] };
// the animals' eye: dark lid with lashes, white, shaded iris, two lights. side = -1 left, 1 right, 0 no lashes
function paintEye(q, x, y, r, iris, side) {
  const K = '#120e10', o = side || 1;
  if (side) for (const [a, l] of [[0.75, 1.42], [0.45, 1.5], [0.15, 1.42]]) line(q, [[x + o * cos(a) * r * 0.9, y + sin(a) * r * 0.9], [x + o * cos(a + 0.1) * r * l, y + sin(a + 0.12) * r * l]], r * 0.14, K);
  dot(q, x, y, r, r * 1.06, K); dot(q, x - o * r * 0.05, y - r * 0.06, r * 0.86, r * 0.92, '#fffdfb');
  const ix = x - o * r * 0.08, iy = y - r * 0.05, g = q.createLinearGradient(0, iy + r * 0.72, 0, iy - r * 0.72); IRIS[iris].forEach((c, i) => g.addColorStop([0, 0.4, 0.66, 1][i], c));
  dot(q, ix, iy, r * 0.69, r * 0.76, K); dot(q, ix, iy, r * 0.63, r * 0.70, g); dot(q, ix, iy - r * 0.06, r * 0.27, r * 0.29, K);
  dot(q, ix - r * 0.26, iy + r * 0.28, r * 0.25, r * 0.17, '#fff', 1, 0.6); dot(q, ix + r * 0.27, iy - r * 0.36, r * 0.08, r * 0.07, '#fff');
}
// a whole face: e = eye radius, gap = half the distance between the eyes
function face(par, key, surf, x, y, { e = 0.26, gap = 0.42, iris = 'brown', mouth = 0.2, drop = 0.34, cheek = '#f0705a', brow = 0, open = false } = {}) {
  const w = (gap + e * 2.1) * 2, h = (e * 2.2 + drop + 0.2) * 1.25;
  return patch(par, 'face-' + key, q => {
    if (cheek) for (const s of [1, -1]) dot(q, s * (gap + e * 0.75), -e * 1.15, e * 0.55, e * 0.3, cheek, 0.45);
    for (const s of [1, -1]) { paintEye(q, s * gap, 0, e, iris, s); if (brow) line(q, [[s * (gap - e * 0.5), e * 1.42], [s * gap, e * 1.8, s * (gap + e * 0.6), e * 1.4]], e * 0.15, css(brow)); }
    const my = -drop - e * 0.35;
    if (open) { q.fillStyle = '#8c2f39'; q.beginPath(); q.moveTo(-mouth, my + mouth * 0.3); q.quadraticCurveTo(0, my + mouth * 0.1, mouth, my + mouth * 0.3); q.quadraticCurveTo(0, my - mouth * 1.5, -mouth, my + mouth * 0.3); q.fill(); dot(q, 0, my - mouth * 0.42, mouth * 0.38, mouth * 0.2, '#ff8f9c'); }
    line(q, [[-mouth, my + mouth * 0.3], [0, my + (open ? mouth * 0.1 : -mouth * 0.75), mouth, my + mouth * 0.3]], 0.045, '#1c1216');
  }, x, y, w, h, surf);
}
// one eye on a side: put the group so that its +Z looks out of the body
const sideEye = (par, key, surf, x, y, r, iris) => patch(par, 'eye-' + key, q => paintEye(q, 0, 0, r, iris, 1), x, y, r * 3.3, r * 2.8, surf);
const shine = (par, x, y, w, h, surf, a = 0.75, rot = 0.5) => patch(par, 'shine-' + a + '-' + rot + '-' + (w / h).toFixed(2), q => { dot(q, -w * 0.05, h * 0.08, w * 0.3, h * 0.24, '#fff', a, rot); dot(q, w * 0.24, -h * 0.3, w * 0.09, h * 0.07, '#fff', a); }, x, y, w, h, surf);

// all painted solids of one object become one mesh with its colours per point (parts that move by themselves stay apart)
const SOLID = new Map();
function fuse(root, id) {
  const list = []; root.updateMatrixWorld(true); (function walk(o) { if (o.userData.flap) return; if (o.isMesh && !o.material.transparent) list.push(o); o.children.forEach(walk); })(root);
  if (!SOLID.has(id)) {
    const G = list.map(o => {
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); g.clearGroups(); g.applyMatrix4(o.matrixWorld);
      const n = g.attributes.position.count, c = o.material.color, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g;
    });
    const g = mergeGeometries(G); g.userData.shared = true; SOLID.set(id, g);
  }
  for (const o of list) o.parent.remove(o);
  root.add(new THREE.Mesh(SOLID.get(id), cel(0xffffff, { vertexColors: true, own: true })));
}

// mode-driven motion: 'float' things hover and turn a little, always showing their face, the rest wobble; 'happy' makes everything hop
function wrap(id, build, opts = {}) {
  return () => {
    const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    cur = id; nth = 0; const h = build(body) || 2.4; fuse(body, id);
    const ph = id.length * 0.7, wings = []; body.traverse(o => { if (o.userData.flap) wings.push(o); });
    return {
      id, root, height: h,
      update(t, mode) {
        const happy = mode === 'happy';
        const hop = happy ? abs(sin(t * 7 + ph)) * 0.9 : 0;
        const sq = happy ? cos(t * 14 + ph * 2) * 0.05 : sin(t * 2.4 + ph) * 0.012; body.scale.set(1 + sq, 1 - sq, 1 + sq); // squash and stretch, like the animals
        if (opts.float) { body.position.y = (opts.float || 0) + sin(t * 1.6 + ph) * 0.25 + hop; body.rotation.y = sin(t * (happy ? 3 : 0.6) + ph) * (happy ? 0.3 : 0.4); }
        else { body.position.y = hop; body.rotation.z = sin(t * 2 + ph) * (happy ? 0.12 : 0.04); }
        for (const w of wings) w.rotation.z = w.userData.flap * (0.35 + sin(t * 26) * 0.35);
      }
    };
  };
}

const WOOD = 0xb9773f, WOOD2 = 0x8f5a30, STEM = 0x7a4a26, LEAF = 0x5fbf4a;
const B = {
  // ---------- home ----------
  house: b => {
    box(b, 0xfff0c9, 0, 1.05, 0, 2.5, 2.1, 2.0, 0.14); box(b, 0xc9a27a, 0, 0.14, 0, 2.7, 0.28, 2.2, 0.1);
    slab(b, 0xfff0c9, [[-1.15, 0], [1.15, 0], [0, 1.15]], 1.7, 0, 2.05, 0, 0, 0, 0, { smooth: false, bevel: 0.08 });
    for (const s of [1, -1]) box(b, 0xee5a4a, s * 0.82, 2.68, 0, 2.15, 0.26, 2.5, 0.12, 0, 0, -s * 0.76);
    box(b, 0xc98a6a, 0.85, 3.05, -0.35, 0.42, 0.95, 0.42, 0.06); box(b, 0xf6e4d0, 0.85, 3.52, -0.35, 0.56, 0.18, 0.56, 0.07);
    slab(b, 0xa9683a, [[-0.34, 0], [0.34, 0], [0.34, 0.85], [0.2, 1.12], [0, 1.2], [-0.2, 1.12], [-0.34, 0.85]], 0.08, 0, 0.3, 1.02, 0, 0, 0, { smooth: false, bevel: 0.05 }); ball(b, 0xffd75e, 0.2, 0.85, 1.14, 0.065);
    for (const s of [1, -1]) { box(b, 0xffffff, s * 0.76, 1.35, 1.02, 0.62, 0.66, 0.24, 0.08); patch(b, 'window', q => { q.fillStyle = '#8fd3f7'; q.fillRect(-0.23, -0.25, 0.46, 0.5); line(q, [[-0.16, -0.02], [0.02, 0.18]], 0.05, '#fff'); line(q, [[0, -0.25], [0, 0.25]], 0.05, '#fff'); line(q, [[-0.23, 0], [0.23, 0]], 0.05, '#fff'); }, s * 0.76, 1.35, 0.46, 0.5, flat(1.145)); ball(b, LEAF, s * 1.05, 0.38, 1.12, 0.32, 0.26, 0.26); }
    ring(b, 0x8fd3f7, 0.2, 0.07, 0, 2.55, 0.95); return 3.7;
  },
  cup: b => {
    lathe(b, 0x57b4f2, [[0, 0], [0.62, 0], [0.78, 0.25], [0.92, 1.75], [0.92, 1.86], [0.8, 1.86], [0.76, 1.6], [0, 1.6]]);
    lathe(b, 0x8a5230, [[0, 1.62], [0.77, 1.62], [0, 1.66]]); tube(b, 0x57b4f2, [[0.82, 1.45, 0], [1.28, 1.5, 0], [1.42, 1.05, 0], [1.2, 0.62, 0], [0.76, 0.55, 0]], [0.13, 0.13]);
    patch(b, 'cupdots', q => { for (const [x, y, r] of [[0, 0, 0.17], [-0.42, 0.28, 0.12], [0.42, 0.28, 0.12], [-0.42, -0.3, 0.11], [0.42, -0.3, 0.11]]) dot(q, x, y, r, r, '#fff'); }, 0, 0.95, 1.2, 1.0, drum(0.87));
    for (const s of [-0.28, 0.24]) tube(b, 0xffffff, [[s, 2.05, 0], [s + 0.12, 2.28, 0], [s - 0.06, 2.5, 0], [s + 0.06, 2.75, 0]], [0.03, 0.075, 0.03]); return 2.8;
  },
  bed: b => {
    b = group(b, 0, 0, 0, 0, -0.55, 0);
    for (const x of [1, -1]) for (const z of [1.35, -1.4]) lathe(b, WOOD2, [[0, 0], [0.13, 0], [0.16, 0.5], [0, 0.5]], x * 0.88, 0, z);
    box(b, WOOD, 0, 0.55, 0, 2.05, 0.42, 3.1, 0.12); box(b, 0xffffff, 0, 0.9, 0, 1.9, 0.42, 2.95, 0.2);
    slab(b, WOOD, [[-1.02, 0], [1.02, 0], [1.02, 0.95], [0.6, 1.3], [0, 1.42], [-0.6, 1.3], [-1.02, 0.95]], 0.12, 0, 0.5, -1.55, 0, 0, 0, { smooth: false, bevel: 0.08 }); slab(b, WOOD, [[-1.02, 0], [1.02, 0], [1.02, 0.45], [0, 0.65], [-1.02, 0.45]], 0.1, 0, 0.45, 1.55, 0, 0, 0, { smooth: false, bevel: 0.08 });
    box(b, 0x7a9cf5, 0, 1.0, 0.45, 2.06, 0.42, 2.0, 0.19); box(b, 0xdbe6ff, 0, 1.06, -0.55, 2.08, 0.38, 0.4, 0.17); box(b, 0xfff0f6, 0, 1.22, -1.05, 1.35, 0.36, 0.62, 0.18, -0.2);
    for (const [x, z] of [[-0.55, 0.0], [0.5, 0.25], [-0.3, 0.75], [0.62, 1.0], [-0.65, 1.2]]) ball(b, 0xffe08a, x, 1.2, z, 0.13, 0.03, 0.13); return 2.1;
  },
  pen: b => {
    const g = group(b, 0.3, 0.32, 0, 0, 0, -0.32); // a pencil, point down
    lathe(g, 0x3a3034, [[0, -0.18], [0.11, 0.06], [0, 0.06]]); lathe(g, 0xf6d3a4, [[0, 0.02], [0.1, 0.04], [0.38, 0.72], [0, 0.72]]);
    lathe(g, 0xffcf3f, [[0, 0.68], [0.38, 0.68], [0.38, 2.45], [0, 2.45]]); patch(g, 'penline', q => { for (const x of [-0.13, 0.13]) line(q, [[x, -0.8], [x, 0.8]], 0.035, '#e09a1c'); }, 0, 1.56, 0.5, 1.68, drum(0.38));
    lathe(g, 0xc3cad6, [[0, 2.42], [0.4, 2.42], [0.4, 2.52], [0.37, 2.57], [0.4, 2.62], [0.4, 2.74], [0, 2.74]]); lathe(g, 0xff93ac, [[0, 2.7], [0.37, 2.7], [0.36, 3.0], [0.24, 3.12], [0, 3.15]]); return 3.3;
  },
  comb: b => {
    const g = group(b, 0, 1.15, 0, 0, 0, 0.28);
    slab(g, 0xf783ac, [[-1.6, 0.3], [-1.55, 0.72], [-1.0, 0.92], [0, 0.98], [1.0, 0.92], [1.55, 0.72], [1.6, 0.3], [0, 0.32]], 0.16, 0, 0.1, 0, 0, 0, 0, { bevel: 0.09 });
    for (let k = 0; k < 13; k++) { const x = -1.5 + k * 0.25, L = k === 0 || k === 12 ? 1.0 : 0.88; tube(g, 0xf783ac, [[x, 0.45, 0], [x, 0.45 - L * 0.5, 0], [x, 0.45 - L, 0]], [0.085, 0.08, 0.045], { seg: 2, rg: 8 }); }
    patch(g, 'combflower', q => { for (const x of [-0.75, 0, 0.75]) { for (let i = 0; i < 5; i++) dot(q, x + cos(i * TAU / 5) * 0.1, sin(i * TAU / 5) * 0.1, 0.08, 0.08, '#fff'); dot(q, x, 0, 0.06, 0.06, '#ffd75e'); } }, 0, 0.74, 2.0, 0.42, flat(0.175)); return 2.5;
  },
  plate: b => {
    const g = group(b, 0, 0.55, 0, 0.55, 0, 0);
    lathe(g, 0xffffff, [[0, -0.1], [0.9, -0.1], [1.7, 0.16], [1.72, 0.26], [1.6, 0.26], [1.05, 0.06], [0, 0.06]]); ring(g, 0x6fc0f5, 1.4, 0.045, 0, 0.19, 0, PI / 2, 0, 0, 1, 1, 0.8);
    ball(g, 0xf0584a, -0.42, 0.42, 0.1, 0.42); leaf(g, LEAF, -0.42, 0.78, 0.1, 0.4, 0.3, 0.3, 0, -0.7); tube(g, 0xffa03c, [[0.05, 0.22, 0.62], [0.45, 0.24, 0.55], [0.85, 0.22, 0.4]], [0.2, 0.17, 0.05]);
    for (const [x, y, z, r] of [[0.42, 0.3, -0.35, 0.24], [0.7, 0.28, -0.08, 0.2], [0.28, 0.34, -0.7, 0.2], [0.5, 0.56, -0.38, 0.2]]) ball(g, 0x6cc956, x, y, z, r); shine(g, -0.5, 0.55, 0.4, 0.34, oval(-0.42, 0.42, 0.1, 0.42, 0.42, 0.42)); return 1.6;
  },
  box: b => {
    b = group(b, 0, 0, 0, 0, 0.4, 0); box(b, 0xe0a86c, 0, 0.9, 0, 2.1, 1.8, 1.9, 0.08); box(b, 0x9c6434, 0, 1.76, 0, 1.9, 0.1, 1.7, 0.04);
    for (const s of [1, -1]) box(b, 0xd2955a, s * 1.36, 2.08, 0, 0.98, 0.1, 1.9, 0.05, 0, 0, s * 0.65); box(b, 0xd2955a, 0, 2.14, -1.1, 2.0, 0.85, 0.1, 0.05, -0.35);
    box(b, 0xf3d29a, 0, 0.9, 0.0, 0.42, 1.84, 1.94, 0.05); patch(b, 'boxmark', q => { for (const s of [-0.13, 0.13]) { line(q, [[s, -0.2], [s, 0.18]], 0.05, '#8a5628'); line(q, [[s - 0.09, 0.08], [s, 0.2], [s + 0.09, 0.08]], 0.05, '#8a5628'); } line(q, [[-0.24, -0.24], [0.24, -0.24]], 0.05, '#8a5628'); }, 0.62, 0.5, 0.6, 0.6, flat(0.95)); return 2.6;
  },
  pot: b => {
    lathe(b, 0xf0685c, [[0, 0], [1.0, 0], [1.2, 0.22], [1.24, 1.35], [1.32, 1.42], [1.32, 1.52], [0, 1.52]]); lathe(b, 0xd94f48, [[0, 1.5], [1.26, 1.5], [1.2, 1.66], [0.7, 1.92], [0, 2.0]]); ball(b, 0x4a3a40, 0, 2.12, 0, 0.2, 0.18, 0.2);
    for (const s of [1, -1]) tube(b, 0x4a3a40, [[s * 1.18, 1.22, 0.32], [s * 1.6, 1.2, 0.22], [s * 1.6, 1.2, -0.22], [s * 1.18, 1.22, -0.32]], [0.1, 0.1]);
    shine(b, -0.62, 0.95, 0.5, 0.8, drum(1.23), 0.6, 0.1); for (const [x, y, r] of [[-0.35, 2.62, 0.2], [0.05, 2.95, 0.26], [0.42, 2.66, 0.17]]) ball(b, 0xffffff, x, y, 0, r); return 3.1;
  },
  rug: b => {
    const g = group(b, 0, 1.3, -0.1, 0.42 - PI / 2 + PI / 2, 0, 0); g.rotation.x = -0.28; // stood up, like a rug on show
    box(g, 0xe8623c, 0, 0, 0, 3.2, 2.1, 0.16, 0.08); patch(g, 'rug', q => { q.fillStyle = '#ffd75e'; q.fillRect(-1.42, -0.9, 2.84, 1.8); q.fillStyle = '#e8623c'; q.fillRect(-1.3, -0.78, 2.6, 1.56); for (let k = 0; k < 9; k++) for (const s of [1, -1]) dot(q, -1.2 + k * 0.3, s * 0.65, 0.06, 0.06, '#fff0c9'); const di = (x, w, h, c) => { q.fillStyle = c; q.beginPath(); q.moveTo(x - w, 0); q.lineTo(x, h); q.lineTo(x + w, 0); q.lineTo(x, -h); q.fill(); }; di(0, 0.62, 0.5, '#2f86d6'); di(0, 0.4, 0.32, '#fff0c9'); di(0, 0.2, 0.16, '#e8623c'); for (const s of [1, -1]) { di(s * 0.9, 0.28, 0.36, '#4fb58a'); di(s * 0.9, 0.13, 0.17, '#ffd75e'); } }, 0, 0, 2.9, 1.86, flat(0.085));
    for (const s of [1, -1]) for (let k = 0; k < 8; k++) tube(g, 0xfff0c9, [[s * 1.58, -0.88 + k * 0.25, 0], [s * 1.74, -0.9 + k * 0.25, 0], [s * 1.9, -0.95 + k * 0.25, 0]], [0.05, 0.055, 0.04], { seg: 2, rg: 7 }); return 2.5;
  },
  lamp: b => {
    lathe(b, 0x5a8fd6, [[0, 0], [0.75, 0], [0.78, 0.12], [0.35, 0.3], [0.14, 0.55], [0.3, 0.95], [0.32, 1.15], [0.12, 1.45], [0.09, 1.95], [0, 1.95]], 0, 0, 0, 0, 0, 0, true);
    ball(b, 0xfffbe6, 0, 1.98, 0, 0.3); lathe(b, 0xffd45c, [[0, 1.78], [1.08, 1.78], [1.12, 1.86], [0.62, 2.95], [0.54, 2.98], [0, 2.98]]); lathe(b, 0xf59f3a, [[0, 1.74], [1.14, 1.74], [1.16, 1.88], [0, 1.88]]); lathe(b, 0xf59f3a, [[0, 2.9], [0.66, 2.9], [0.62, 3.02], [0, 3.02]]);
    tube(b, 0xf7f0e6, [[0.62, 1.8, 0.62], [0.62, 1.5, 0.64], [0.62, 1.25, 0.64]], [0.025, 0.025], { seg: 2, rg: 6 }); ball(b, 0xee5a4a, 0.62, 1.18, 0.64, 0.09); return 3.2;
  },
  // ---------- market ----------
  banana: b => {
    const g = group(b, 0.1, 0.25, 0, 0, 0, 0);
    for (let k = 0; k < 3; k++) { const f = group(g, 0.55, 2.2, 0, 0, (k - 1) * 0.42, 0); tube(f, k === 1 ? 0xffd84a : 0xf9c936, [[0, 0, 0], [0.12, -0.45, 0], [-0.1, -1.15, 0], [-0.72, -1.72, 0], [-1.45, -1.85, 0]], [0.14, 0.27, 0.35, 0.3, 0.12], { rg: 14 }); ball(f, 0x5a3a20, -1.58, -1.86, 0, 0.11); }
    tube(g, 0x9a7a2c, [[0.5, 2.55, 0], [0.55, 2.3, 0], [0.58, 2.05, 0]], [0.13, 0.17, 0.2]); return 2.9;
  },
  bread: b => {
    b = group(b, 0, 0, 0, 0, -0.45, 0);
    slab(b, 0xc57f3c, [[-0.75, 0], [0.75, 0], [0.78, 0.75], [1.0, 1.05], [0.92, 1.42], [0.45, 1.62], [0, 1.66], [-0.45, 1.62], [-0.92, 1.42], [-1.0, 1.05], [-0.78, 0.75]], 2.0, 0, 0.12, -0.25, 0, 0, 0, { smooth: false, bevel: 0.12 });
    slab(b, 0xfbe3b4, [[-0.66, 0.08], [0.66, 0.08], [0.68, 0.78], [0.88, 1.08], [0.8, 1.36], [0.4, 1.52], [0, 1.56], [-0.4, 1.52], [-0.8, 1.36], [-0.88, 1.08], [-0.68, 0.78]], 0.06, 0, 0.12, 0.88, 0, 0, 0, { smooth: false, bevel: 0.03 });
    patch(b, 'crumb', q => { for (const [x, y] of [[-0.35, 0.35], [0.3, 0.45], [0.05, 0.05], [-0.4, -0.3], [0.38, -0.25], [0, -0.45]]) dot(q, x, y, 0.06, 0.04, '#e9c383'); }, 0, 0.95, 1.2, 1.2, flat(0.96));
    for (let k = 0; k < 3; k++) ball(b, 0xf0b96c, 0, 1.88, 0.2 - k * 0.6, 0.62, 0.05, 0.13, 0, 0.35, 0); return 2.0;
  },
  grapes: b => {
    let y = 2.35; [[4, 0], [3, 1], [4, 0], [3, 1], [2, 0], [1, 0]].forEach(([n, r], i) => { for (let k = 0; k < n; k++) { const x = (k - (n - 1) / 2) * 0.54, z = (r ? 0.28 : 0.05) - (n > 1 ? abs(x) * 0.2 : 0); ball(b, (k + i) % 2 ? 0x9a4fc4 : 0x8640b4, x, y, z, 0.33); shine(b, x - 0.08, y + 0.1, 0.24, 0.2, oval(x, y, z, 0.33, 0.33, 0.33)); } y -= 0.4; });
    for (const x of [-0.5, 0, 0.5]) ball(b, 0x763aa2, x, 2.0, -0.3, 0.34); tube(b, STEM, [[0, 2.5, 0], [0.02, 2.85, 0], [0.18, 3.15, 0]], [0.08, 0.07, 0.09]);
    leaf(b, LEAF, 0.1, 2.68, 0.12, 0.95, 0.95, 0.2, 0, -1.25); leaf(b, 0x4aa83c, -0.05, 2.68, 0.1, 0.75, 0.75, 0.2, 0, 1.2); return 3.3;
  },
  dates: b => {
    const g = group(b, 0, 0.35, 0, 0.35, 0, 0); lathe(g, 0x6fc0f5, [[0, -0.12], [0.9, -0.12], [1.55, 0.3], [1.58, 0.42], [1.45, 0.42], [0.95, 0.1], [0, 0.1]]);
    [[0, 0.1, 0.42], [0.62, 0.45, 0.4], [-0.62, 0.4, 0.4], [0.5, -0.5, 0.42], [-0.5, -0.5, 0.42], [0.02, 0.82, 0.4], [0.3, 0.12, 0.82], [-0.32, 0.0, 0.84]].forEach(([x, z, y], k) => { const d = group(g, x, y, z, 0, k * 1.1, 0.12); ball(d, k % 2 ? 0x8a4a1e : 0xa35c26, 0, 0, 0, 0.46, 0.27, 0.27); ball(d, 0xe8b974, 0.45, 0.02, 0, 0.09, 0.1, 0.1); shine(d, -0.08, 0.1, 0.4, 0.2, oval(0, 0, 0, 0.46, 0.27, 0.27), 0.55, 0.1); }); return 1.7;
  },
  milk: b => {
    b = group(b, 0, 0, 0, 0, -0.35, 0); box(b, 0xffffff, 0, 1.1, 0, 1.5, 2.2, 1.5, 0.07); box(b, 0x57b4f2, 0, 0.62, 0, 1.54, 0.95, 1.54, 0.07);
    slab(b, 0xf2f6ff, [[-0.72, 0], [0.72, 0], [0.06, 0.72], [-0.06, 0.72]], 1.36, 0, 2.18, 0, 0, PI / 2, 0, { smooth: false, bevel: 0.05 }); box(b, 0xffffff, 0, 3.02, 0, 1.46, 0.42, 0.16, 0.05);
    patch(b, 'milk', q => { q.fillStyle = '#57b4f2'; q.beginPath(); q.moveTo(-0.7, -0.5); q.lineTo(-0.7, -0.2); q.quadraticCurveTo(-0.45, 0.05, -0.2, -0.18); q.quadraticCurveTo(0.1, -0.4, 0.35, -0.15); q.quadraticCurveTo(0.55, 0, 0.7, -0.2); q.lineTo(0.7, -0.5); q.fill(); for (const [x, y, r, s] of [[-0.62, 0.5, 0.26, 0.2], [-0.42, 0.4, 0.17, 0.14], [0.6, 0.12, 0.2, 0.17], [0.44, 0.2, 0.13, 0.1], [0.3, 0.68, 0.2, 0.12]]) dot(q, x, y, r, s, '#4a424e'); }, 0, 1.42, 1.42, 1.4, flat(0.75));
    slab(b, 0xffffff, [[0, 0.34], [0.2, 0.02], [0.2, -0.16], [0, -0.3], [-0.2, -0.16], [-0.2, 0.02]], 0.03, 0, 0.6, 0.8, 0, 0, 0, { bevel: 0.03 }); lathe(b, 0xf0584a, [[0, 0], [0.22, 0], [0.22, 0.16], [0, 0.18]], 0, 2.52, 0.42, 0.8); return 3.3;
  },
  carrot: b => {
    const g = group(b, 0, 0.05, 0, 0, 0, 0.12); lathe(g, 0xff8a2e, [[0, 0], [0.09, 0.05], [0.3, 0.75], [0.52, 1.5], [0.6, 1.95], [0.45, 2.2], [0, 2.22]], 0, 0, 0, 0, 0, 0, true);
    patch(g, 'carrot', q => { for (const [x, y, w] of [[-0.18, 0.5, 0.18], [0.16, 0.22, 0.16], [-0.1, -0.1, 0.13], [0.08, -0.42, 0.09]]) line(q, [[x - w, y], [x, y - 0.06, x + w, y]], 0.05, '#d9611a'); }, 0, 1.3, 0.9, 1.5, (x, y) => { const r = 0.16 + (y - 0.4) * 0.29; return sqrt(max(0.004, r * r - x * x)); }, 0.03);
    for (const [a, L, c] of [[-0.75, 0.95, 0x4aa83c], [0.75, 0.95, 0x4aa83c], [-0.35, 1.2, LEAF], [0.38, 1.2, LEAF], [0, 1.35, 0x74d05c]]) leaf(g, c, a * 0.1, 2.08, a === 0 ? 0.1 : 0, L, 0.5, 0, 0, -a); return 3.4;
  },
  jam: b => {
    lathe(b, 0xe23c4c, [[0, 0], [0.85, 0], [0.96, 0.16], [0.96, 1.35], [0.78, 1.6], [0, 1.6]]); lathe(b, 0xfff3e2, [[0, 1.55], [0.86, 1.55], [0.86, 1.72], [0, 1.72]]);
    lathe(b, 0xff8fa0, [[0, 2.02], [0.8, 1.98], [0.92, 1.82], [1.12, 1.58], [1.06, 1.54], [0.84, 1.68], [0, 1.68]].reverse()); ring(b, 0xfff3e2, 0.92, 0.055, 0, 1.8, 0, PI / 2);
    patch(b, 'jam', q => { q.fillStyle = '#fff6e2'; q.beginPath(); q.roundRect(-0.56, -0.4, 1.12, 0.8, 0.14); q.fill(); q.fillStyle = '#ee4a4a'; q.beginPath(); q.moveTo(0, -0.3); q.quadraticCurveTo(-0.34, 0, -0.24, 0.16); q.quadraticCurveTo(0, 0.26, 0.24, 0.16); q.quadraticCurveTo(0.34, 0, 0, -0.3); q.fill(); for (const [x, y] of [[-0.11, 0.06], [0.1, 0.08], [0, -0.06], [-0.05, -0.18]]) dot(q, x, y, 0.02, 0.03, '#ffe08a'); for (const s of [-1, 0, 1]) line(q, [[0, 0.18], [s * 0.15, 0.28]], 0.06, '#4aa83c'); }, 0, 0.75, 1.2, 0.86, drum(0.96));
    shine(b, -0.72, 0.98, 0.26, 0.6, drum(0.96), 0.7, 0); return 2.2;
  },
  fig: b => {
    lathe(b, 0x7a4bb8, [[0, 0], [0.55, 0.03], [0.98, 0.5], [0.95, 1.05], [0.55, 1.6], [0.22, 2.05], [0.14, 2.3], [0, 2.32]], -0.35, 0, -0.2, 0, 0, 0, true); tube(b, LEAF, [[-0.35, 2.25, -0.2], [-0.33, 2.5, -0.2], [-0.2, 2.65, -0.2]], [0.09, 0.07, 0.07]);
    patch(b, 'figline', q => { for (const s of [-0.42, 0, 0.42]) line(q, [[s, -0.55], [s * 1.25, 0, s * 0.5, 0.6]], 0.04, '#5a3292'); }, -0.35, 1.0, 1.4, 1.5, (x, y) => { const r = y < 1.05 ? 0.95 : 0.95 - (y - 1.05) * 0.8; return -0.2 + sqrt(max(0.01, r * r - (x + 0.35) ** 2)); }, 0.03);
    const h = group(b, 0.72, 0.72, 0.62, -0.35, 0.1, -0.15); lathe(h, 0x7a4bb8, [[0, -0.42], [0.4, -0.36], [0.68, -0.08], [0.7, 0], [0, 0.02]], 0, 0, 0, PI / 2, 0, 0); patch(h, 'fighalf', q => { dot(q, 0, 0, 0.66, 0.66, '#fbe6d0'); dot(q, 0, 0, 0.54, 0.54, '#ee6a7c'); dot(q, 0, 0, 0.2, 0.24, '#c93e58'); for (let i = 0; i < 26; i++) { const a = i * 2.4, r = 0.24 + (i % 5) * 0.06; dot(q, cos(a) * r, sin(a) * r, 0.028, 0.028, '#ffe6a6'); } }, 0, 0, 1.4, 1.4, flat(0.03)); return 2.7;
  },
  nut: b => {
    const g = group(b, 0, 0.05, 0, 0, 0, 0.12); lathe(g, 0xc98a4e, [[0, 0], [0.12, 0.05], [0.55, 0.3], [0.9, 0.85], [0.95, 1.35], [0.8, 1.6], [0, 1.6]], 0, 0, 0, 0, 0, 0, true); shine(g, -0.38, 0.95, 0.4, 0.6, drum(0.93), 0.6, 0.1);
    lathe(g, 0x8a5a34, [[0, 1.35], [0.95, 1.3], [1.12, 1.42], [1.05, 1.75], [0.6, 2.1], [0, 2.2]], 0, 0, 0, 0, 0, 0, true); patch(g, 'nutcap', q => { for (let r = 0; r < 3; r++) for (let k = -3; k <= 3; k++) line(q, [[k * 0.26 + (r % 2) * 0.13 - 0.1, r * 0.16 - 0.12], [k * 0.26 + (r % 2) * 0.13, r * 0.16 - 0.22, k * 0.26 + (r % 2) * 0.13 + 0.1, r * 0.16 - 0.12]], 0.035, '#5e3a1e'); }, 0, 1.62, 1.6, 0.56, (x, y) => { const r = 1.12 - max(0, y - 1.5) * 0.75; return sqrt(max(0.01, r * r - x * x)); }, 0.04);
    tube(g, STEM, [[0, 2.1, 0], [0.03, 2.35, 0], [0.18, 2.58, 0]], [0.1, 0.09, 0.11]); leaf(g, LEAF, 0.05, 2.2, 0.05, 0.8, 0.5, 0, 0, -1.2); return 2.7;
  },
  bun: b => {
    lathe(b, 0xc57f3c, [[0, 0], [1.25, 0], [1.4, 0.2], [1.35, 0.42], [0, 0.42]]); ball(b, 0xeda857, 0, 0.42, 0, 1.45, 1.05, 1.45); shine(b, -0.55, 1.0, 0.8, 0.5, oval(0, 0.42, 0, 1.45, 1.05, 1.45), 0.45, 0.4);
    for (let k = 0; k < 26; k++) { const a = k * 2.4, r = 0.12 + sqrt(k / 26) * 1.12, y = 0.42 + 1.05 * sqrt(1 - (r / 1.45) ** 2); ball(b, 0xfff3d0, cos(a) * r, y, sin(a) * r, 0.1, 0.05, 0.06, sin(a) * r * 0.55, a, -cos(a) * r * 0.55); } return 1.6;
  },
  plum: b => {
    ball(b, 0x9440ae, 0, 1.05, 0, 1.1, 1.05, 1.05); patch(b, 'plum', q => { line(q, [[0.1, 0.8], [0.42, 0, 0.12, -0.75]], 0.06, '#6c2a86'); }, 0.1, 1.05, 1.0, 1.7, oval(0, 1.05, 0, 1.1, 1.05, 1.05)); shine(b, -0.45, 1.45, 0.6, 0.5, oval(0, 1.05, 0, 1.1, 1.05, 1.05), 0.7);
    tube(b, STEM, [[0, 2.0, 0], [0.04, 2.3, 0], [0.2, 2.55, 0]], [0.08, 0.07, 0.09]); leaf(b, LEAF, 0.05, 2.15, 0.05, 1.0, 0.6, 0.1, 0, -1.15); return 2.6;
  },
  // ---------- sea ----------
  fish: b => {
    const g = group(b, -0.1, 1.45, 0, 0, 0, 0), sf = oval(0.1, 0, 0, 1.3, 0.98, 0.62); // side-on, swimming to the right
    ball(g, 0xff9436, 0.1, 0, 0, 1.3, 0.98, 0.62); slab(g, 0xffb347, [[0, 0.12], [-0.45, 0.72], [-0.95, 0.95], [-0.82, 0.3], [-0.72, 0], [-0.82, -0.3], [-0.95, -0.95], [-0.45, -0.72], [0, -0.12]], 0.1, -0.98, 0, 0); slab(g, 0xffb347, [[-0.7, 0], [-0.75, 0.45], [-0.3, 0.72], [0.2, 0.58], [0.6, 0.1]], 0.08, -0.05, 0.75, 0); slab(g, 0xffb347, [[-0.35, 0], [-0.55, -0.42], [-0.1, -0.35], [0.2, 0]], 0.08, 0.0, -0.82, 0);
    for (const s of [1, -1]) { const h = group(g, 0, 0, 0, 0, s > 0 ? 0 : PI, 0), q0 = s > 0 ? x => x : x => -x; patch(h, 'fishband' + s, q => { for (const [x, w] of [[-0.02, 0.26], [-0.66, 0.2]]) { line(q, [[s * x, 0.95], [s * (x + 0.16), 0, s * x, -0.95]], w + 0.09, '#1c1216'); line(q, [[s * x, 0.95], [s * (x + 0.16), 0, s * x, -0.95]], w, '#fff8ee'); } }, s * -0.25, 0, 1.5, 1.62, oval(s * 0.1, 0, 0, 1.3, 0.98, 0.62)); patch(h, 'fishface' + s, q => { paintEye(q, 0, 0.1, 0.27, 'brown', s); line(q, [[s * 0.2, -0.36], [s * 0.36, -0.5, s * 0.5, -0.34]], 0.05, '#1c1216'); dot(q, s * -0.05, -0.33, 0.14, 0.08, '#ee5a3a', 0.5); }, s * 0.68, 0.12, 1.1, 1.1, oval(s * 0.1, 0, 0, 1.3, 0.98, 0.62), 0.03); slab(h, 0xffb347, [[0, 0.14], [-0.42, 0.24], [-0.5, -0.1], [-0.28, -0.3], [0, -0.12]].map(p => [s * p[0], p[1]]), 0.05, s * 0.28, -0.3, 0.62, 0, s * -0.4, 0); }
    return 2.7;
  },
  whale: b => {
    const g = group(b, 0, 1.25, 0, 0, 0.5, 0), sf = oval(0, 0, 0, 1.45, 1.2, 1.75); ball(g, 0x4aa3ec, 0, 0, 0, 1.45, 1.2, 1.75);
    tube(g, 0x4aa3ec, [[0, 0.1, -1.1], [0, 0.35, -1.9], [0, 0.95, -2.35], [0, 1.4, -2.45]], [0.75, 0.42, 0.2, 0.14]); for (const s of [1, -1]) { slab(g, 0x3a8fd8, [[0, 0], [0.5, 0.32], [0.95, 0.28], [0.75, -0.1], [0.3, -0.2]].map(p => [p[0] * s, p[1]]), 0.12, 0, 1.45, -2.45, -0.5); slab(g, 0x3a8fd8, [[0, 0.22], [0.55, 0.05], [0.95, -0.45], [0.4, -0.35], [0, -0.2]].map(p => [p[0] * s, p[1]]), 0.12, s * 1.28, -0.35, 0.35, 0, s * -0.5, 0); }
    patch(g, 'whalebelly', q => { q.save(); q.beginPath(); q.ellipse(0, -0.42, 1.12, 0.62, 0, 0, TAU); q.clip(); q.fillStyle = '#e6f5ff'; q.fillRect(-1.2, -1.2, 2.4, 1.4); for (const x of [-0.72, -0.36, 0, 0.36, 0.72]) line(q, [[x * 0.75, 0.1], [x * 1.1, -1.1]], 0.04, '#9fcdee'); q.restore(); }, 0, -0.42, 2.3, 1.3, sf); face(g, 'whale', sf, 0, 0.42, { e: 0.27, gap: 0.62, iris: 'blue', mouth: 0.3, drop: 0.2, cheek: '#f58aa0' });
    for (const s of [1, 0, -1]) tube(g, 0xbfe6ff, [[0, 1.15, -0.1], [s * 0.12, 1.6, -0.1], [s * 0.5, 1.85 - abs(s) * 0.05, -0.1], [s * 0.72, 1.62 + (s ? 0 : 0.5), -0.1]], [0.07, 0.1, 0.13, 0.12]); return 3.3;
  },
  shark: b => {
    const g = group(b, 0, 1.15, 0, 0, 0.6, 0), sf = oval(0, 0, 0, 1.05, 0.98, 1.75); ball(g, 0x8296ac, 0, 0, 0, 1.05, 0.98, 1.75);
    tube(g, 0x8296ac, [[0, 0, -1.0], [0, 0.08, -1.8], [0, 0.2, -2.5]], [0.66, 0.36, 0.14]); slab(g, 0x6c8098, [[0.1, 0], [-0.5, 0.95], [-0.75, 1.05], [-0.42, 0.3], [-0.5, 0], [-0.62, -0.55], [-0.3, -0.42]], 0.1, 0, 0.2, -2.45, 0, -PI / 2, 0); slab(g, 0x6c8098, [[0.55, 0], [0.25, 0.6], [-0.35, 1.05], [-0.42, 0.55], [-0.45, 0]], 0.12, 0, 0.82, -0.1, 0, -PI / 2, 0);
    for (const s of [1, -1]) slab(g, 0x6c8098, [[0, 0.25], [0.7, -0.1], [1.05, -0.55], [0.4, -0.42], [0, -0.25]].map(p => [p[0] * s, p[1]]), 0.1, s * 0.92, -0.3, 0.2, 0, s * -0.45, 0);
    patch(g, 'sharkbelly', q => { dot(q, 0, 0.05, 0.86, 0.6, '#f4f7fb'); q.fillStyle = '#8c2f39'; q.beginPath(); q.moveTo(-0.5, 0.18); q.quadraticCurveTo(0, 0.02, 0.5, 0.18); q.quadraticCurveTo(0, -0.62, -0.5, 0.18); q.fill(); q.fillStyle = '#fff'; for (let k = -3; k <= 3; k++) { const x = k * 0.125, y = 0.1 + (k * k) * 0.007; q.beginPath(); q.moveTo(x - 0.06, y + 0.01); q.lineTo(x + 0.06, y + 0.01); q.lineTo(x, y - 0.12); q.fill(); } line(q, [[-0.5, 0.18], [0, 0.02, 0.5, 0.18]], 0.04, '#1c1216'); line(q, [[-0.5, 0.18], [0, -0.62, 0.5, 0.18]], 0.04, '#1c1216'); }, 0, -0.35, 1.8, 1.24, sf); face(g, 'shark', sf, 0, 0.32, { e: 0.25, gap: 0.46, iris: 'blue', mouth: 0.0, drop: 0.1, cheek: 0, brow: 0x4a5c70 }); return 2.8;
  },
  shell: b => {
    const g = group(b, 0, 0.3, 0, -0.18, 0, 0); // a scallop with a pearl in front
    for (let k = -4; k <= 4; k++) { const a = k * 0.29, L = 2.0 - abs(k) * 0.07; tube(g, k % 2 ? 0xffc2cc : 0xff9db0, [[sin(a) * 0.15, 0.1, 0], [sin(a) * L * 0.55, cos(a) * L * 0.55, 0.16 - abs(k) * 0.02], [sin(a) * L, cos(a) * L, 0]], [0.12, 0.24, 0.32], { flat: 0.8 }); }
    slab(g, 0xf57f98, [[-0.55, 0.22], [0.55, 0.22], [0.42, -0.12], [-0.42, -0.12]], 0.22, 0, 0, 0.05); ball(b, 0xfffaf4, 0.75, 0.34, 0.7, 0.34); shine(b, 0.68, 0.44, 0.3, 0.26, oval(0.75, 0.34, 0.7, 0.34, 0.34, 0.34), 1); return 2.6;
  },
  sand: b => { // a sand castle
    const C = 0xf4d488, D = 0xe6bd66; lathe(b, D, [[0, 0], [1.75, 0], [1.6, 0.35], [0, 0.42]]); box(b, C, 0, 0.95, 0, 1.9, 1.3, 1.7, 0.1); for (const x of [-0.55, 0, 0.55]) box(b, C, x, 1.72, 0.68, 0.32, 0.34, 0.32, 0.07);
    for (const [x, z] of [[1, 0.8], [-1, 0.8], [1, -0.8], [-1, -0.8]]) { lathe(b, C, [[0, 0.3], [0.52, 0.3], [0.44, 1.7], [0.56, 1.78], [0.56, 2.0], [0, 2.0]], x, 0, z); lathe(b, D, [[0, 1.95], [0.58, 1.95], [0.1, 2.75], [0, 2.8]], x, 0, z); }
    lathe(b, C, [[0, 1.5], [0.6, 1.5], [0.54, 2.35], [0.66, 2.42], [0.66, 2.6], [0, 2.6]], 0, 0, -0.1); slab(b, 0x9c6b34, [[-0.27, 0], [0.27, 0], [0.27, 0.5], [0, 0.78], [-0.27, 0.5]], 0.05, 0, 0.38, 0.86, 0, 0, 0, { smooth: false, bevel: 0.04 });
    tube(b, WOOD2, [[0, 2.55, -0.1], [0, 3.1, -0.1], [0, 3.6, -0.1]], [0.05, 0.05], { seg: 2, rg: 8 }); slab(b, 0xee5a4a, [[0, 0], [0.75, -0.24], [0, -0.5]], 0.03, 0.06, 3.58, -0.1, 0, 0, 0, { smooth: false, bevel: 0.04 }); slab(b, 0xff93ac, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.13 : 0.27; return [cos(a) * r, sin(a) * r]; }), 0.06, 1.25, 0.4, 1.15, -0.5, 0.2, 0.2, { bevel: 0.05 }); return 3.7;
  },
  boat: b => {
    slab(b, 0xe5483f, [[-1.5, 0.85], [1.75, 0.95], [1.2, 0.15], [0.9, 0], [-1.0, 0], [-1.3, 0.2]], 0.95, 0, 0.08, 0, 0, 0, 0, { smooth: false, bevel: 0.16 }); slab(b, 0xfff8ee, [[-1.6, 0], [1.88, 0.12], [1.84, 0.28], [-1.62, 0.18]], 1.12, 0, 0.92, 0, 0, 0, 0, { smooth: false, bevel: 0.08 });
    tube(b, WOOD2, [[0.05, 1.0, 0], [0.05, 2.5, 0], [0.05, 3.9, 0]], [0.085, 0.07], { seg: 2 }); slab(b, 0xffffff, [[0, 0], [0, 2.4], [0.55, 1.5], [1.4, 0.15], [0.7, 0]], 0.05, 0.22, 1.35, 0); slab(b, 0xffcf4a, [[0, 0], [0, 2.0], [-0.5, 1.2], [-1.1, 0.15], [-0.55, 0]], 0.05, -0.12, 1.4, 0);
    for (const x of [-0.6, 0.15, 0.9]) ring(b, 0xfff8ee, 0.15, 0.05, x, 0.6, 0.64); slab(b, 0x57b4f2, [[0, 0], [-0.6, -0.17], [0, -0.36]], 0.03, 0.0, 3.92, 0, 0, 0, 0, { smooth: false, bevel: 0.03 }); return 4.0;
  },
  crab: b => {
    const R = 0xf2584a, D = 0xdd4438, sf = oval(0, 0.95, 0, 1.3, 0.8, 0.95); ball(b, R, 0, 0.95, 0, 1.3, 0.8, 0.95); face(b, 'crab', sf, 0, 1.1, { e: 0.27, gap: 0.42, iris: 'brown', mouth: 0.22, drop: 0.2, cheek: '#ffb09a', open: true });
    for (const s of [1, -1]) {
      tube(b, D, [[s * 1.1, 1.0, 0.2], [s * 1.6, 1.15, 0.35], [s * 1.75, 1.6, 0.4]], [0.15, 0.15]); const c = group(b, s * 1.75, 1.95, 0.4, 0, 0, s * -0.2); slab(c, R, [[0, -0.32], [0.34, -0.12], [0.42, 0.3], [0.2, 0.7], [0.12, 0.25], [-0.02, 0.12], [-0.14, 0.3], [-0.26, 0.62], [-0.4, 0.25], [-0.3, -0.15]].map(p => [p[0] * s, p[1]]), 0.26, 0, 0, 0, 0, 0, 0, { bevel: 0.12 });
      for (let k = 0; k < 3; k++) tube(b, D, [[s * 1.0, 0.65, 0.35 - k * 0.38], [s * 1.5, 0.62, 0.45 - k * 0.42], [s * 1.72, 0.06, 0.5 - k * 0.45]], [0.12, 0.11, 0.05]);
    }
    return 2.5;
  },
  net: b => {
    const g = group(b, 0, 0, 0, 0, 0, -0.3); tube(g, WOOD, [[0, 0.1, 0], [0, 0.9, 0], [0, 1.75, 0]], [0.11, 0.09], { seg: 2 }); lathe(g, 0x57b4f2, [[0, 0], [0.13, 0], [0.13, 0.5], [0, 0.5]]); ring(g, 0x57b4f2, 0.85, 0.075, 0, 2.6, 0, 0.35);
    const bag = memo(() => { const G = new THREE.SphereGeometry(0.84, 20, 10, 0, PI * 2, 0, PI / 2); return G; }), k = 'netbag'; if (!TEX.has(k)) { const c = document.createElement('canvas'); c.width = c.height = 256; const q = c.getContext('2d'); q.strokeStyle = '#fff'; q.lineWidth = 7; for (let i = -8; i < 24; i++) { q.beginPath(); q.moveTo(i * 21.33, 0); q.lineTo(i * 21.33 + 128, 256); q.moveTo(i * 21.33, 0); q.lineTo(i * 21.33 - 128, 256); q.stroke(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; TEX.set(k, new THREE.MeshBasicMaterial({ map: t, transparent: true, side: THREE.DoubleSide, depthWrite: false })); }
    m(g, bag, TEX.get(k), 0, 2.6, 0, 0.35 - PI / 2, 0, 0, 1, 1.25, 1); const f = group(g, -0.05, 2.55, -0.4, 0, 0, 0.3); ball(f, 0xff9436, 0, 0, 0, 0.42, 0.3, 0.2); slab(f, 0xffb347, [[0, 0], [-0.3, 0.26], [-0.22, 0], [-0.3, -0.26]], 0.04, -0.34, 0, 0, 0, 0, 0, { bevel: 0.03 }); patch(f, 'netfish', q => paintEye(q, 0, 0, 0.11, 'brown', 0), 0.18, 0.05, 0.3, 0.3, oval(0, 0, 0, 0.42, 0.3, 0.2)); return 3.5;
  },
  raft: b => {
    b = group(b, 0, 0, 0, 0, -0.45, 0); for (let k = 0; k < 6; k++) { const x = -1.3 + k * 0.52, L = 1.45 + (k % 2) * 0.12; lathe(b, k % 2 ? 0xc98a4e : 0xb9773f, [[0, -L], [0.27, -L], [0.27, L], [0, L]], x, 0.3, 0, PI / 2); patch(b, 'logend', q => { dot(q, 0, 0, 0.21, 0.21, '#f3d29a'); q.strokeStyle = '#c98a4e'; q.lineWidth = 0.03; for (const r of [0.07, 0.14]) { q.beginPath(); q.arc(0, 0, r, 0, TAU); q.stroke(); } }, x, 0.3, 0.44, 0.44, flat(L), 0.015); }
    for (const z of [-0.95, 0.95]) tube(b, 0xf3d29a, [[-1.55, 0.6, z], [0, 0.62, z], [1.55, 0.6, z]], [0.085, 0.085]); tube(b, WOOD2, [[0, 0.5, -0.2], [0, 2.0, -0.2], [0, 3.45, -0.2]], [0.09, 0.07], { seg: 2 });
    slab(b, 0xfff3da, [[-0.95, 0], [0, 0.1], [0.95, 0], [0.85, 0.75], [0.95, 1.5], [0, 1.42], [-0.95, 1.5], [-0.85, 0.75]], 0.05, 0, 1.4, -0.05); patch(b, 'raftstar', q => { q.fillStyle = '#ffb52e'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.17 : 0.38; q.lineTo(cos(a) * r, sin(a) * r); } q.fill(); }, 0, 2.12, 0.9, 0.9, flat(0.07)); return 3.5;
  },
  // ---------- sky & garden ----------
  sun: b => {
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, L = k % 2 ? 0.62 : 0.85; slab(b, k % 2 ? 0xffb53c : 0xff9a34, [[-0.24, 0], [0.24, 0], [0.1, L * 0.7], [0, L], [-0.1, L * 0.7]], 0.12, -sin(a) * 1.18, cos(a) * 1.18, -0.05, 0, 0, a, { bevel: 0.07 }); }
    ball(b, 0xffd84a, 0, 0, 0, 1.2, 1.2, 0.75); face(b, 'sun', oval(0, 0, 0, 1.2, 1.2, 0.75), 0, 0.12, { e: 0.27, gap: 0.42, mouth: 0.26, drop: 0.24, cheek: '#ff7a3c', brow: 0xc9741a, open: true }); return 4.2;
  },
  moon: b => {
    const P = []; for (let i = 0; i <= 16; i++) { const a = 0.95 + i / 16 * (TAU - 1.9); P.push([cos(a) * 1.4, sin(a) * 1.4]); } for (let i = 1; i < 12; i++) { const a = -0.95 - 0.42 + (i / 12) * 0; const t = i / 12, y = -1.139 * (1 - 2 * t), x = 0.81 - 0.9 * sqrt(max(0, 1 - (y / 1.139) ** 2)); P.push([x, y]); }
    const g = group(b, 0.25, 0, 0, 0, 0, -0.2); slab(g, 0xffeeb0, P, 0.42, 0, 0, 0, 0, 0, 0, { smooth: false, bevel: 0.14 }); patch(g, 'moonface', q => { for (const [x, y, r] of [[-0.05, 0.92, 0.12], [-0.42, -0.62, 0.13], [0.02, -0.95, 0.1], [-0.28, 0.66, 0.07]]) dot(q, x, y, r, r * 0.85, '#f0cf7c'); dot(q, 0.2, -0.32, 0.13, 0.08, '#ff9a7a', 0.6); paintEye(q, 0.0, 0.1, 0.25, 'violet', -1); line(q, [[0.02, -0.4], [0.16, -0.54, 0.3, -0.42]], 0.05, '#1c1216'); }, -0.72, 0, 1.2, 2.3, flat(0.35), 0.01);
    for (const [x, y, r] of [[0.75, 0.35, 0.24], [1.05, -0.3, 0.16]]) slab(b, 0xffd84a, [...Array(10)].map((_, i) => { const a = i * PI / 5 + PI / 2, q = i % 2 ? r * 0.5 : r; return [cos(a) * q, sin(a) * q]; }), 0.06, x, y, 0.1, 0, 0, 0, { bevel: 0.05 }); return 4.0;
  },
  star: b => {
    const P = []; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + PI / 2; for (const [d, r] of [[-0.13, 1.28], [0, 1.4], [0.13, 1.28], [PI / 5, 0.8]]) P.push([cos(a + d) * r, sin(a + d) * r]); }
    slab(b, 0xffd23e, P, 0.45, 0, 0, 0, 0, 0, 0, { bevel: 0.2 }); face(b, 'star', flat(0.43), 0, 0.08, { e: 0.24, gap: 0.36, mouth: 0.19, drop: 0.2, cheek: '#ff8a3c', open: true }); return 4.0;
  },
  cloud: b => {
    for (const [x, y, z, r] of [[0, 0.1, 0, 1.05], [-1.05, -0.22, -0.05, 0.75], [1.05, -0.2, -0.05, 0.8], [0.62, 0.55, -0.2, 0.72], [-0.58, 0.5, -0.2, 0.68], [0, -0.42, 0.1, 0.7]]) ball(b, 0xffffff, x, y, z, r, r, r * 0.75);
    face(b, 'cloud', oval(0, 0.1, 0, 1.05, 1.05, 0.79), 0, 0.12, { e: 0.26, gap: 0.4, iris: 'blue', mouth: 0.17, drop: 0.22, cheek: '#ff9ab0' }); return 4.0;
  },
  rose: b => {
    tube(b, 0x3f9a3c, [[0.05, 0, 0], [-0.08, 0.8, 0], [0.04, 1.6, 0], [0, 2.2, 0]], [0.09, 0.08]); leaf(b, LEAF, 0, 0.75, 0.02, 1.0, 0.55, 0, 0, -1.0); leaf(b, 0x4aa83c, -0.04, 1.15, 0.02, 0.9, 0.5, 0, 0, 1.0);
    for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + 0.3; if (cos(a) > 0.2) continue; leaf(b, 0x3f9a3c, 0, 2.12, 0, 0.75, 0.35, cos(a) * 1.0, 0, -sin(a) * 1.0); }
    const g = group(b, 0, 2.75, 0.05, -0.42, 0, 0), R = [0xe8406a, 0xf25c80, 0xfa7c98], petal = (c, L, W, z, a, t) => { const p = group(g, 0, 0, z, 0, 0, a); slab(p, c, [[-W * 0.22, 0], [-W * 0.5, L * 0.5], [-W * 0.42, L * 0.88], [0, L], [W * 0.42, L * 0.88], [W * 0.5, L * 0.5], [W * 0.22, 0]], 0.07, 0, 0, 0, t, 0, 0, { bevel: 0.06 }); };
    ball(g, 0xc92c56, 0, 0, -0.12, 0.62, 0.62, 0.42); for (let k = 0; k < 5; k++) petal(R[0], 0.92, 0.95, 0.0, k / 5 * TAU, 0.12); for (let k = 0; k < 5; k++) petal(R[1], 0.66, 0.72, 0.17, (k + 0.5) / 5 * TAU, 0.3); for (let k = 0; k < 3; k++) petal(R[2], 0.42, 0.55, 0.32, (k + 0.2) / 3 * TAU, 0.45);
    ball(g, R[1], 0, 0, 0.42, 0.24, 0.24, 0.16); patch(g, 'rosecurl', q => { q.strokeStyle = '#a81f48'; q.lineWidth = 0.035; q.beginPath(); for (let i = 0; i < 36; i++) { const a = i * 0.32, r = 0.015 + i * 0.0045; q.lineTo(cos(a) * r, sin(a) * r); } q.stroke(); }, 0, 0, 0.42, 0.42, oval(0, 0, 0.42, 0.24, 0.24, 0.16), 0.02); return 3.5;
  },
  bee: b => {
    const g = group(b, 0, 0, 0, 0, 0.35, 0), Y = 0xffd23e, K = 0x3a2c34; ball(g, Y, 0, -0.1, -0.55, 0.78, 0.74, 0.95); for (const [z, r] of [[-0.42, 0.79], [-0.95, 0.72]]) ring(g, K, r - 0.09, 0.13, 0, -0.1, z, 0, 0, 0, 1, 0.95, 0.75); lathe(g, K, [[0, 0], [0.13, 0], [0.04, 0.3], [0, 0.32]], 0, -0.1, -1.45, -PI / 2);
    ball(g, Y, 0, 0.12, 0.5, 0.86, 0.82, 0.74); face(g, 'bee', oval(0, 0.12, 0.5, 0.86, 0.82, 0.74), 0, 0.2, { e: 0.24, gap: 0.33, mouth: 0.15, drop: 0.18, cheek: '#ff8a3c' });
    for (const s of [1, -1]) { tube(g, K, [[s * 0.25, 0.85, 0.55], [s * 0.35, 1.2, 0.65], [s * 0.55, 1.35, 0.75]], [0.045, 0.045]); ball(g, K, s * 0.58, 1.38, 0.77, 0.11); const w = group(g, s * 0.35, 0.5, -0.35); w.userData.flap = s; slab(w, 0xe4f4ff, [[0, 0], [0.45, -0.12], [1.0, 0.1], [1.12, 0.45], [0.75, 0.62], [0.3, 0.4]].map(p => [p[0] * s, p[1]]), 0.04, 0, 0, 0, -0.5, 0, 0, { bevel: 0.05 }); } return 3.0;
  },
  ant: b => {
    b = group(b, 0, 0, 0, 0, 0.55, 0); const C = 0x9c4a34, D = 0x7a3526; ball(b, C, 0, 0.95, -1.15, 0.72, 0.66, 0.85); ball(b, C, 0, 0.8, -0.15, 0.45, 0.42, 0.5); ball(b, C, 0, 1.3, 0.65, 0.82, 0.76, 0.7); shine(b, -0.2, 1.72, 0.5, 0.2, oval(0, 1.3, 0.65, 0.82, 0.76, 0.7), 0.4, 0.2);
    face(b, 'ant', oval(0, 1.3, 0.65, 0.82, 0.76, 0.7), 0, 1.36, { e: 0.24, gap: 0.33, mouth: 0.17, drop: 0.18, cheek: '#ff9a7a', open: true });
    for (const s of [1, -1]) { tube(b, D, [[s * 0.28, 1.95, 0.7], [s * 0.42, 2.35, 0.8], [s * 0.75, 2.45, 1.0]], [0.05, 0.045]); ball(b, D, s * 0.78, 2.46, 1.02, 0.1); for (let k = 0; k < 3; k++) tube(b, D, [[s * 0.3, 0.72, 0.1 - k * 0.28], [s * 0.85, 0.85, 0.3 - k * 0.5], [s * 1.05, 0.05, 0.42 - k * 0.6]], [0.08, 0.075, 0.06]); } return 2.6;
  },
  bug: b => { // a ladybird
    b = group(b, 0, 0, 0, 0, 0.4, 0); const K = 0x3a2c34; ball(b, K, 0, 0.72, -0.25, 1.16, 0.6, 1.25); m(b, HEMI(), 0xee4438, 0, 0.62, -0.3, 0, 0, 0, 1.28, 1.15, 1.35); const Y = (x, z) => 0.62 + 1.15 * sqrt(max(0, 1 - (x / 1.28) ** 2 - ((z + 0.3) / 1.35) ** 2));
    tube(b, K, [0.75, 0.35, -0.3, -0.9, -1.4].map(z => [0, Y(0, z) - 0.02, z]), [0.045, 0.045], { rg: 8 }); for (const s of [1, -1]) for (const [x, z, r] of [[0.52, 0.25, 0.24], [0.72, -0.5, 0.26], [0.34, -1.0, 0.19]]) ball(b, K, s * x, Y(x, z) - 0.03, z, r, 0.07, r, (z + 0.3) * 0.6, 0, -s * x * 0.95);
    const sf = oval(0, 0.85, 0.95, 0.74, 0.66, 0.55); ball(b, K, 0, 0.85, 0.95, 0.74, 0.66, 0.55); patch(b, 'bugmask', q => dot(q, 0, 0, 0.58, 0.46, '#ffdcc0'), 0, 0.82, 1.2, 1.0, sf, 0.012); face(b, 'bug', sf, 0, 0.92, { e: 0.22, gap: 0.28, mouth: 0.14, drop: 0.16 }).renderOrder = 1;
    for (const s of [1, -1]) { tube(b, K, [[s * 0.25, 1.42, 1.0], [s * 0.34, 1.75, 1.1], [s * 0.55, 1.88, 1.2]], [0.045, 0.045]); ball(b, K, s * 0.57, 1.9, 1.21, 0.1); for (let k = 0; k < 3; k++) tube(b, K, [[s * 0.8, 0.5, 0.45 - k * 0.62], [s * 1.25, 0.42, 0.52 - k * 0.7], [s * 1.42, 0.08, 0.58 - k * 0.75]], [0.13, 0.12, 0.1]); } return 2.1;
  },
  nest: b => {
    lathe(b, 0x9c6b34, [[0, 0], [0.9, 0], [1.5, 0.45], [1.6, 0.9], [1.42, 1.0], [1.15, 0.75], [0, 0.6]]); for (let k = 0; k < 26; k++) { const a = k * 2.4, y = 0.28 + (k % 4) * 0.22, r = 1.22 + y * 0.42 - (y > 0.85 ? 0.12 : 0), t = 0.42, w = (k % 3 - 1) * 0.12; tube(b, [0xc98f4c, 0xb07a3c, 0xddab66][k % 3], [[sin(a - t) * r, y - w, cos(a - t) * r], [sin(a) * (r + 0.06), y, cos(a) * (r + 0.06)], [sin(a + t) * r, y + w, cos(a + t) * r]], [0.06, 0.085, 0.05], { seg: 3, rg: 7 }); }
    [[-0.58, 0.05, 0.12], [0.55, 0.1, -0.15], [0, 0.42, 0.0]].forEach(([x, z, t]) => { ball(b, 0x9fe0ee, x, 1.12, z, 0.42, 0.55, 0.42, 0, 0, t); patch(b, 'egg', q => { for (const [u, v, r] of [[-0.12, 0.1, 0.04], [0.1, 0.18, 0.03], [0.14, -0.02, 0.045], [-0.04, -0.08, 0.03], [0.0, 0.3, 0.03]]) dot(q, u, v, r, r, '#5fb3c8'); }, x, 1.2, 0.5, 0.7, oval(x, 1.12, z, 0.42, 0.55, 0.42), 0.03); }); return 1.8;
  },
  web: b => {
    const g = group(b, 0, 1.95, 0), W = 0xf4f7ff; for (const s of [1, -1]) { tube(b, WOOD, [[s * 1.85, 0, 0], [s * 1.78, 1.9, 0], [s * 1.88, 3.75, 0]], [0.16, 0.12]); leaf(b, LEAF, s * 1.85, 3.1, 0.08, 0.7, 0.42, 0, 0, s * 0.9); }
    for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU, R = 1.72; tube(g, W, [[0, 0, 0], [cos(a) * R / 2, sin(a) * R / 2, 0], [cos(a) * R, sin(a) * R, 0]], [0.03, 0.03], { seg: 1, rg: 6 }); for (const r of [0.55, 1.0, 1.45]) { const a2 = a + TAU / 8, am = a + TAU / 16; tube(g, W, [[cos(a) * r, sin(a) * r, 0], [cos(am) * r * 0.82, sin(am) * r * 0.82, 0], [cos(a2) * r, sin(a2) * r, 0]], [0.028, 0.028], { seg: 3, rg: 6 }); } }
    const s_ = group(g, 0.12, -0.1, 0.35), C = 0x7a5ad6; ball(s_, C, 0, 0, 0, 0.62, 0.58, 0.45); face(s_, 'spider', oval(0, 0, 0, 0.62, 0.58, 0.45), 0, 0.08, { e: 0.19, gap: 0.24, iris: 'violet', mouth: 0.13, drop: 0.14, cheek: '#ff9ac0' });
    for (const s of [1, -1]) for (let k = 0; k < 4; k++) { const y = 0.3 - k * 0.2; tube(s_, 0x5e42b0, [[s * 0.5, y * 0.8, -0.05], [s * 0.85, y * 1.3 + 0.18, 0.05], [s * 1.05, y * 1.7 - 0.12, -0.1]], [0.06, 0.055, 0.04], { seg: 3, rg: 8 }); } return 3.8;
  },
  // vowel games (English): pictures for cap / bag / pan / pin, so cup -> cap, bug -> bag, pen -> pan -> pin can morph
  cap: b => {
    b = group(b, 0, 0.1, -0.2, 0, -0.5, 0); m(b, HEMI(), 0xee4a42, 0, 0.35, 0, 0, 0, 0, 1.3, 1.3, 1.35); m(b, HEMI(), 0x4a8fe0, 0, 0.22, 0.95, 0.12, 0, 0, 1.08, 0.16, 1.3); lathe(b, 0xd23a36, [[0, 0.22], [1.34, 0.22], [1.36, 0.44], [0, 0.46]]); ball(b, 0x4a8fe0, 0, 1.68, 0, 0.17, 0.12, 0.17);
    const sf = oval(0, 0.35, 0, 1.3, 1.3, 1.35); patch(b, 'cap', q => { line(q, [[-0.62, -0.55], [-0.5, 0.2, -0.05, 0.62]], 0.035, '#b92c2c'); line(q, [[0.62, -0.55], [0.5, 0.2, 0.05, 0.62]], 0.035, '#b92c2c'); dot(q, 0, -0.18, 0.36, 0.34, '#fff'); q.fillStyle = '#ffc23a'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.11 : 0.26; q.lineTo(cos(a) * r, sin(a) * r - 0.18); } q.fill(); }, 0, 1.02, 1.5, 1.3, sf, 0.03); return 2.0;
  },
  bag: b => {
    box(b, 0xf7a63a, 0, 1.15, 0, 2.1, 2.2, 1.05, 0.42); box(b, 0xe8743a, 0, 1.6, 0.12, 2.16, 1.3, 1.02, 0.4); box(b, 0xffc766, 0, 0.72, 0.52, 1.4, 0.85, 0.42, 0.2); tube(b, 0xe8743a, [[-0.35, 2.15, 0], [-0.32, 2.6, 0], [0, 2.75, 0], [0.32, 2.6, 0], [0.35, 2.15, 0]], [0.09, 0.09]); // a school bag
    for (const s of [1, -1]) { box(b, 0x8f5a30, s * 0.55, 1.25, 0.66, 0.2, 0.85, 0.2, 0.05); box(b, 0xffe08a, s * 0.55, 0.98, 0.72, 0.32, 0.24, 0.24, 0.07); box(b, 0xe8743a, s * 1.12, 0.75, 0, 0.3, 0.9, 0.7, 0.14); } patch(b, 'bagline', q => { line(q, [[-0.55, 0.12], [0.55, 0.12]], 0.035, '#c9761c'); q.fillStyle = '#fff6e2'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = i * PI / 5 + PI / 2, r = i % 2 ? 0.08 : 0.18; q.lineTo(cos(a) * r, sin(a) * r - 0.14); } q.fill(); }, 0, 0.72, 1.3, 0.7, flat(0.735), 0.01); return 2.8;
  },
  pan: b => {
    const g = group(b, -0.5, 0.65, 0, 0.5, 0, 0); lathe(g, 0x4a4450, [[0, -0.2], [1.15, -0.2], [1.45, 0.25], [1.38, 0.3], [1.12, -0.05], [0, -0.05]]); tube(g, 0x4a4450, [[1.35, 0.12, 0], [1.6, 0.2, 0], [1.85, 0.26, 0]], [0.13, 0.11]); tube(g, 0xe8623c, [[1.8, 0.25, 0], [2.3, 0.36, 0], [2.8, 0.44, 0]], [0.17, 0.2, 0.17]);
    slab(g, 0xffffff, [[-0.85, 0.05], [-0.6, 0.55], [0, 0.68], [0.35, 0.45], [0.8, 0.4], [0.75, -0.2], [0.35, -0.6], [-0.2, -0.5], [-0.65, -0.55]], 0.05, 0, 0.02, 0, -PI / 2, 0, 0, { bevel: 0.05 }); ball(g, 0xffc02e, -0.05, 0.1, -0.02, 0.36, 0.24, 0.36); ball(g, 0xfff3c4, -0.16, 0.31, 0.06, 0.09, 0.03, 0.06); return 1.8;
  },
  pin: b => {
    const g = group(b, 0, 0.05, 0, 0, 0, -0.25); lathe(g, 0xc3cad6, [[0, 0], [0.03, 0.05], [0.1, 0.9], [0, 0.95]]); lathe(g, 0xee4a42, [[0, 0.85], [0.62, 0.85], [0.66, 1.0], [0.36, 1.2], [0.28, 1.5], [0.34, 1.85], [0.62, 2.02], [0.68, 2.2], [0.55, 2.36], [0, 2.4]], 0, 0, 0, 0, 0, 0, true); shine(g, -0.25, 2.16, 0.4, 0.22, drum(0.67), 0.8, 0.1); shine(g, -0.12, 1.5, 0.16, 0.4, drum(0.3), 0.6, 0); return 2.6;
  },
  log: b => {
    b = group(b, 0, 0, 0, 0, -0.5, 0); lathe(b, 0xa06a3a, [[0, -1.5], [0.72, -1.5], [0.78, -1.35], [0.74, 0], [0.8, 1.35], [0.74, 1.5], [0, 1.5]], 0, 0.76, 0, 0, 0, PI / 2); const e = group(b, 1.5, 0.76, 0, 0, PI / 2, 0); patch(e, 'logring', q => { dot(q, 0, 0, 0.66, 0.66, '#f3d29a'); q.strokeStyle = '#c98a4e'; q.lineWidth = 0.05; for (const r of [0.14, 0.3, 0.47]) { q.beginPath(); q.ellipse(0.02, 0, r, r * 0.94, 0, 0, TAU); q.stroke(); } }, 0, 0, 1.36, 1.36, flat(0.02));
    patch(b, 'bark', q => { for (const [x, y, w] of [[-0.7, 0.25, 0.4], [0.3, 0.32, 0.5], [-0.2, -0.05, 0.6], [0.8, -0.1, 0.3], [-0.9, -0.32, 0.3], [0.35, -0.35, 0.45]]) line(q, [[x - w, y], [x, y + 0.05, x + w, y - 0.02]], 0.05, '#74461f'); }, -0.05, 0.72, 2.7, 1.1, (x, y) => sqrt(max(0.01, 0.76 ** 2 - (y - 0.76) ** 2)), 0.03);
    tube(b, 0xa06a3a, [[-0.7, 1.3, 0], [-0.85, 1.65, 0.05], [-1.05, 1.9, 0.1]], [0.2, 0.16, 0.13]); leaf(b, LEAF, -1.05, 1.95, 0.1, 0.7, 0.45, 0, 0, -0.6);
    for (const [x, z, s] of [[0.35, 0.15, 1], [0.85, -0.1, 0.7]]) { lathe(b, 0xfff3da, [[0, 0], [0.16 * s, 0], [0.12 * s, 0.42 * s], [0, 0.42 * s]], x, 1.42, z); m(b, HEMI(), 0xee4438, x, 1.42 + 0.36 * s, z, 0, 0, 0, 0.42 * s, 0.34 * s, 0.42 * s); for (const [u, v] of [[0, 0.3], [-0.2, 0.12], [0.2, 0.14]]) ball(b, 0xffffff, x + u * s, 1.42 + (0.38 + v) * s, z + 0.33 * s - v * 0.6 * s, 0.075 * s, 0.075 * s, 0.05 * s); } return 2.4;
  }
};

const FLOAT = { sun: 2.8, moon: 2.4, star: 2.4, cloud: 2.6, bee: 1.8 };
export const THING_IDS = Object.keys(B);
const BUILT = Object.fromEntries(THING_IDS.map(id => [id, wrap(id, B[id], FLOAT[id] ? { float: FLOAT[id] } : {})]));
export function makeThing(id) {
  const f = BUILT[id]; if (!f) throw new Error('unknown thing ' + id);
  const a = f(); outlineAll(a.root, 0.024, 0.07);
  a.root.traverse(o => { if (o.isMesh) { o.castShadow = !o.userData.ink && !o.material.transparent; o.receiveShadow = false; } });
  // floating things report the height of their top so cameras frame them
  if (FLOAT[id]) a.height += FLOAT[id] - 1;
  return a;
}
