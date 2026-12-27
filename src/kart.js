// The child's kart: a rounded toy kart with a chibi anime child (or an animal friend) at the wheel.
// Everything is one skinned mesh with colours per point plus its ink shell, so the moving parts (wheels, head, arms,
// scarf, pigtails, flag) are bones and cost no extra draw calls: paint, ink, face and ground shadow are all there is.
import * as THREE from 'three';
import { cel, inkMaterial, smoothNormals } from './toon.js';
import { canvasTexture } from './text.js';

const TAU = Math.PI * 2, V = (x, y, z) => new THREE.Vector3(x, y, z);
const { sin, cos, abs, min, max, sign, PI } = Math;
const clamp = (v, a, b) => min(b, max(a, v)), mix = (a, b, t) => a + (b - a) * t, step = (a, b, t) => { t = clamp((t - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const PLUM = 0x3a2a42, CREAM = 0xfff6e3, SUNNY = 0xffd23f, CORAL = 0xff5c7a, STEEL = 0xc9cfe0;
export const SKINS = [0xffd6a5, 0xf1c27d, 0xc68642, 0x8d5524];
// paint tones: a little pinker than the garage dots, or a face in flat colour looks yellow
const TONES = [0xffdcbc, 0xf3c08c, 0xc98a55, 0x925a35];
const HAIR = { boy: 0x64382a, girl: 0x7d4530 };

// ---------- shapes ----------
// one closed skin over rings of points (each ring the same length), with an optional tip at both ends, or joined to a loop
function shell(rings, a, b, loop = false) {
  const n = rings[0].length, pos = [], ix = [];
  for (const r of rings) for (const p of r) pos.push(p[0], p[1], p[2]);
  const N = rings.length * n;
  for (let i = 0; i < rings.length - (loop ? 0 : 1); i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, A = i * n + j, B = i * n + k, C = (A + n) % N, D = (B + n) % N; ix.push(A, C, B, B, C, D); }
  if (a) { const o = pos.length / 3; pos.push(...a); for (let j = 0; j < n; j++) ix.push(o, j, (j + 1) % n); }
  if (b) { const o = pos.length / 3, l = (rings.length - 1) * n; pos.push(...b); for (let j = 0; j < n; j++) ix.push(o, l + (j + 1) % n, l + j); }
  // rings may be listed in either direction: turn the skin outside out
  let vol = 0; const P = i => [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
  for (let i = 0; i < ix.length; i += 3) { const [p, q, r] = [P(ix[i]), P(ix[i + 1]), P(ix[i + 2])]; vol += p[0] * (q[1] * r[2] - q[2] * r[1]) - p[1] * (q[0] * r[2] - q[2] * r[0]) + p[2] * (q[0] * r[1] - q[1] * r[0]); }
  if (vol < 0) for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; }
  // every point is there once, so the smooth normals of the ink shell are the normals themselves
  const g = finish(pos, ix); g.setAttribute('sn', g.attributes.normal); return g;
}
function finish(pos, ix) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); return g; }
// an open patch f(u, v), pushed a little off the surface it lies on; `out` = the direction its outside faces
function patch(nu, nv, f, push = 0.012, out = null) {
  const pos = [], ix = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) pos.push(...f(i / nu, j / nv));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, c = a + nv + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  let g = finish(pos, ix); const N = g.attributes.normal, p = g.attributes.position;
  if (out) { let d = 0; for (let i = 0; i < N.count; i++) { const o = out(p.getX(i), p.getY(i), p.getZ(i)); d += N.getX(i) * o[0] + N.getY(i) * o[1] + N.getZ(i) * o[2]; } if (d < 0) { for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g = finish(pos, ix); } }
  const M = g.attributes.normal, q = g.attributes.position; for (let i = 0; i < M.count; i++) q.setXYZ(i, q.getX(i) + M.getX(i) * push, q.getY(i) + M.getY(i) * push, q.getZ(i) + M.getZ(i) * push);
  return g;
}
function ball(rx, ry = rx, rz = rx, n = 14, m = Math.round(n * 0.6), f = null) {
  const rings = []; for (let i = 1; i < m; i++) { const t = i / m * PI, r = []; for (let j = 0; j < n; j++) { const a = j / n * TAU; let p = [sin(t) * sin(a), cos(t), sin(t) * cos(a)]; if (f) p = f(...p); r.push([p[0] * rx, p[1] * ry, p[2] * rz]); } rings.push(r); }
  const e = y => { const p = f ? f(0, y, 0) : [0, y, 0]; return [p[0] * rx, p[1] * ry, p[2] * rz]; };
  return shell(rings, e(1), e(-1));
}
// turned shape around the y axis: [radius, y] points; ends on the axis are closed
function turn(pts, n = 16) { const r0 = pts[0], r1 = pts[pts.length - 1]; return shell(pts.map(([r, y]) => Array.from({ length: n }, (_, j) => [r * sin(j / n * TAU), y, r * cos(j / n * TAU)])), [0, r0[1], 0], [0, r1[1], 0]); }
// a sausage along a smooth curve; r(t) = its radius, `flat` squashes it against `out` (hair lies on the head, a scarf hangs flat)
function tube(pts, r, { n = 8, m = 10, flat = 1, out = [0, 0, 1], round = 1, closed = false } = {}) {
  const c = pts.length === 3 && !closed ? new THREE.QuadraticBezierCurve3(...pts.map(p => V(...p))) : new THREE.CatmullRomCurve3(pts.map(p => V(...p)), closed), O = typeof out === 'function' ? out : () => out, R = typeof r === 'function' ? r : () => r;
  const rings = [], last = closed ? m - 1 : m;
  for (let i = 0; i <= last; i++) {
    // points crowd at the ends, so that the round tips are smooth
    const s = i / m, t = closed ? s : round ? (1 - cos(s * PI)) / 2 * 0.5 + s * 0.5 : s, p = c.getPoint(t), T = c.getTangent(t), o = V(...O(t, p)); o.addScaledVector(T, -o.dot(T)).normalize(); const B = V().crossVectors(T, o), k = R(t);
    if (!closed && (i === 0 || i === m)) continue;
    rings.push(Array.from({ length: n }, (_, j) => { const a = j / n * TAU, x = cos(a) * k, y = sin(a) * k * flat; return [p.x + B.x * x + o.x * y, p.y + B.y * x + o.y * y, p.z + B.z * x + o.z * y]; }));
  }
  if (closed) return shell(rings, null, null, true);
  const e = t => { const p = c.getPoint(t); return [p.x, p.y, p.z]; };
  return shell(rings, e(0), e(1));
}
const cap = t => Math.sqrt(max(0.02, 1 - (2 * t - 1) ** 8));        // radius of a sausage with short round ends
const lockR = (r, fat = 0.35, tip = 0.8) => t => r * (t < fat ? 0.45 + 0.55 * sin(t / fat * PI / 2) : cos((t - fat) / (1 - fat) * PI / 2) ** tip);  // a lock of hair: full, then a point
const pow = (v, e) => sign(v) * abs(v) ** e;
// a car body: rounded sections [z, half width, bottom, top] joined smoothly along z, with round ends
function hull(secs, { sq = 2.8, front = 0.5, back = 0.4 } = {}) {
  const z0 = secs[0][0], z1 = secs[secs.length - 1][0], k = c => z => {
    let i = 0; while (i < secs.length - 2 && z > secs[i + 1][0]) i++;
    const a = secs[i], b = secs[i + 1]; return mix(a[c], b[c], step(a[0], b[0], z)); }, W = k(1), Y0 = k(2), Y1 = k(3);
  const end = z => { const f = clamp((z1 - z) / front, 0, 1), b = clamp((z - z0) / back, 0, 1); return Math.sqrt(1 - (1 - f) ** 2) * Math.sqrt(1 - (1 - b) ** 2); };
  const at = (z, a) => { const e = 0.35 * (1 - (1 - end(z)) ** 2) + 0.65 * end(z), cy = (Y0(z) + Y1(z)) / 2, h = (Y1(z) - Y0(z)) / 2 * e; return [W(z) * e * pow(cos(a), 2 / sq), cy + h * pow(sin(a), 2 / sq), z]; };
  const geo = (nz = 18, na = 20) => { const r = []; for (let i = 1; i < nz; i++) { const s = i / nz, z = mix(z0, z1, (1 - cos(s * PI)) / 2 * 0.6 + s * 0.4); r.push(Array.from({ length: na }, (_, j) => at(z, (j + 0.5) / na * TAU))); } return shell(r, [0, (Y0(z0) + Y1(z0)) / 2, z0], [0, (Y0(z1) + Y1(z1)) / 2, z1]); };
  // a painted strip on the body: half width w along the top, or between two angles on the side
  const strip = (w, a, b, n = 16, x0 = 0) => patch(n, 4, (u, v) => { const z = mix(a, b, u), ww = max(0.01, W(z) * end(z)), c = clamp((x0 + (v * 2 - 1) * w) / ww, -0.93, 0.93); return at(z, Math.acos(pow(c, sq / 2))); }, 0.016, () => [0, 1, 0]);
  const side = (s, a0, a1, a, b, n = 12) => patch(n, 3, (u, v) => { const p = at(mix(a, b, u), mix(a0, a1, v)); return [p[0] * s, p[1], p[2]]; }, 0.016, x => [x, 0, 0]);
  return { geo, strip, side, top: z => at(z, PI / 2)[1], at };
}
const star2 = (r, q, n = 5) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = i / n * PI + PI / 2, R = i % 2 ? r * q : r; i ? s.lineTo(cos(a) * R, sin(a) * R) : s.moveTo(cos(a) * R, sin(a) * R); } return s; };
const star = (r, d = 0.06) => { const g = new THREE.ExtrudeGeometry(star2(r, 0.52), { depth: d, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.04, bevelSegments: 1, curveSegments: 1 }); g.deleteAttribute('uv'); return g; };

// ---------- one mesh, many bones ----------
// gloss: 0 matt, 1 paint (a crisp highlight spot), 2 hair (the bright ring of anime hair), 3 skin (lit from the front, warm shade)
class Rig {
  constructor() { this.root = new THREE.Group(); this.bones = []; this.parts = []; this.tilt = this.bone(null, 0, 0, 0); }
  bone(par, x, y, z) { const b = new THREE.Bone(); b.position.set(x, y, z); (par || this.root).add(b); b.userData.i = this.bones.length; this.bones.push(b); return b; }
  // cast: the big shapes also draw the shadow on the road; the small ones would not show there
  // bones: one bone, or a chain [b0, b1, ...] bent softly along the part's own axis (w(x, y, z) = place on the chain, 0..1)
  add(geo, color, bones, o = {}) {
    const { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, gloss = 0, ink = true, w = null, cast = false } = o, S = Array.isArray(s) ? s : [s, s, s];
    const m = new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), V(...S));
    this.parts.push({ geo, color, bones: Array.isArray(bones) ? bones : [bones], m, gloss, ink, w, cast }); return this;
  }
  build() {
    this.root.updateMatrixWorld(true);
    const ps = this.parts.sort((a, b) => b.ink * 2 + b.cast - a.ink * 2 - a.cast), v = V(), nm = new THREE.Matrix3(), M = new THREE.Matrix4(), c = new THREE.Color();
    let n = 0, q = 0, inked = 0, big = 0; for (const p of ps) { smoothNormals(p.geo); n += p.geo.attributes.position.count; const k = p.geo.index ? p.geo.index.count : p.geo.attributes.position.count; q += k; if (p.ink) inked += k; if (p.cast) big += k; }
    const F = k => new Float32Array(n * k), pos = F(3), nor = F(3), sn = F(3), col = F(3), glo = F(1), wt = F(4), si = new Uint16Array(n * 4), ix = n > 65535 ? new Uint32Array(q) : new Uint16Array(q); let o = 0; q = 0;
    for (const p of ps) {
      const A = p.geo.attributes, N = A.position.count, B = p.bones; M.multiplyMatrices(B[0].matrixWorld, p.m); nm.getNormalMatrix(M); c.set(p.color);
      const flip = M.determinant() < 0;
      for (let i = 0; i < N; i++) {
        const j = o + i; v.fromBufferAttribute(A.position, i);
        let k = 0; if (B.length > 1) { v.applyMatrix4(p.m); k = clamp(p.w(v.x, v.y, v.z), 0, 1) * (B.length - 1); v.fromBufferAttribute(A.position, i); }
        const b0 = min(B.length - 1, Math.floor(k)), f = k - b0; si[j * 4] = B[b0].userData.i; si[j * 4 + 1] = B[min(B.length - 1, b0 + 1)].userData.i; wt[j * 4] = 1 - f; wt[j * 4 + 1] = f;
        v.applyMatrix4(M).toArray(pos, j * 3); v.fromBufferAttribute(A.normal, i).applyMatrix3(nm).normalize().toArray(nor, j * 3); v.fromBufferAttribute(A.sn, i).applyMatrix3(nm).normalize().toArray(sn, j * 3);
        c.toArray(col, j * 3); glo[j] = p.gloss;
      }
      const I = p.geo.index, K = I ? I.count : N; for (let i = 0; i < K; i += 3) for (const d of flip ? [0, 2, 1] : [0, 1, 2]) ix[q++] = o + (I ? I.getX(i + d) : i + d);
      o += N;
    }
    const g = new THREE.BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new THREE.BufferAttribute(a, s));
    set('position', pos, 3); set('normal', nor, 3); set('sn', sn, 3); set('color', col, 3); set('gloss', glo, 1); set('skinIndex', si, 4); set('skinWeight', wt, 4); g.setIndex(new THREE.BufferAttribute(ix, 1));
    const h = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'sn', 'skinIndex', 'skinWeight']) h.setAttribute(k, g.attributes[k]); h.setIndex(g.index); h.setDrawRange(0, inked);
    const sk = new THREE.Skeleton(this.bones), out = [new THREE.SkinnedMesh(g, paint()), new THREE.SkinnedMesh(h, inkSkin())];
    // the kart is always near the camera or tiny: skipping the per-bone bounds is cheaper than culling it
    for (const x of out) { x.frustumCulled = false; this.root.add(x); x.bind(sk, new THREE.Matrix4()); x.raycast = () => {}; }
    out[0].castShadow = true; out[0].onBeforeShadow = () => g.setDrawRange(0, big); out[0].onAfterShadow = () => g.setDrawRange(0, Infinity); out[0].userData.inked = true; out[1].userData.ink = true;
    g.addEventListener('dispose', () => sk.dispose());                  // the bone texture goes with the geometry (disposeOwned)
    this.parts = null; return { mesh: out[0], ink: out[1], tris: q / 3 };
  }
}
// the game's two-tone paint for a skinned mesh. The light stays at the camera's upper left, so the child and the back of
// the kart are never all in shade whichever way the road turns. On top of it: one crisp highlight
let PAINT = null, INKS = null;
function paint() {
  if (PAINT) return PAINT;
  const base = cel(0xffffff, { vertexColors: true }), m = PAINT = new THREE.MeshBasicMaterial({ vertexColors: true });
  m.onBeforeCompile = s => {
    base.onBeforeCompile(s);
    s.vertexShader = s.vertexShader.replace('inverseTransformDirection(normalMatrix * normal, viewMatrix)', 'normalMatrix * objectNormal').replace('#include <common>', '#include <common>\nattribute float gloss; varying float vGloss;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGloss = gloss;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGloss;').replace('#include <specularmap_fragment>', `#include <specularmap_fragment>
      { vec3 n = normalize(vCelN); float a = dot(n, vec3(-.36, .72, .593)), e = max(fwidth(a), .004);
        if (vGloss > .5 && vGloss < 1.5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), .62 * smoothstep(.972 - e, .972 + e, a));
        if (vGloss > 1.5 && vGloss < 2.5) { float b = dot(n, vec3(-.10, .80, .59)), z = .925 + .018 * sin(n.x * 26.), f = max(fwidth(b), .006);
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 1.5 + vec3(.10, .07, .05), smoothstep(z - f, z + f, b) * (1. - smoothstep(.975 - f, .975 + f, b))); }
        if (vGloss > 2.5) { float b = dot(n, vec3(-.22, .52, .82)), f = max(fwidth(b), .01); diffuseColor.rgb = vColor.rgb * mix(vec3(.90, .60, .56), vec3(1.), smoothstep(.03 - f, .03 + f, b)); } }`);
  };
  m.customProgramCacheKey = () => 'kart' + base.customProgramCacheKey(); m.userData.paint = true; return m;
}
function inkSkin() {
  if (INKS) return INKS;
  const base = inkMaterial(0.022, 0.06), m = INKS = new THREE.MeshBasicMaterial({ color: base.color, side: THREE.BackSide });
  m.onBeforeCompile = s => { base.onBeforeCompile(s); s.vertexShader = s.vertexShader.replace('normalMatrix * sn', 'normalMatrix * (skinMatrix * vec4(sn, 0.)).xyz'); };
  m.customProgramCacheKey = () => 'kartink'; return m;
}

// ---------- face ----------
// Four faces in one picture: eyes open, half shut, shut, and the big happy smile. It is painted from the front and lies
// on the head like a curved decal.
const FS = 0.86;                       // the picture covers -FS..FS of the head
const FACES = {};
function faceTex(who) {
  if (FACES[who]) return FACES[who];
  const girl = who === 'girl', iris = girl ? ['#3d1a86', '#8a5cf6', '#dcc4ff'] : ['#5a2608', '#c96f1e', '#ffd27a'], ink = '#2a1524', brow = girl ? '#4e261b' : '#3b1c14';
  const t = canvasTexture(1024, 1024, g => {
    g.clearRect(0, 0, 1024, 1024); g.lineCap = g.lineJoin = 'round';
    for (let k = 0; k < 4; k++) {
      g.save(); g.beginPath(); g.rect((k % 2) * 512, (k >> 1) * 512, 512, 512); g.clip(); g.translate((k % 2) * 512 + 256, (k >> 1) * 512 + 256); const u = 256 / FS; g.scale(u, -u);
      const line = (w, c, f) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); f(); g.stroke(); };
      // the fringe throws a soft-edged shade on the forehead
      g.fillStyle = 'rgba(178,72,70,.30)'; g.beginPath(); g.moveTo(-0.9, 0.9); g.lineTo(-0.9, 0.16); for (let i = 0; i <= 6; i++) { const x = -0.78 + i * 0.26; g.quadraticCurveTo(x - 0.13, 0.17 - 0.0 * i, x, 0.36 - 0.18 * x * x); } g.lineTo(0.9, 0.9); g.fill();
      for (const s of [-1, 1]) {
        g.save(); g.translate(s * 0.62, -0.40); g.scale(1, 0.62); const b = g.createRadialGradient(0, 0, 0.02, 0, 0, 0.17); b.addColorStop(0, 'rgba(255,92,110,.62)'); b.addColorStop(0.55, 'rgba(255,92,110,.42)'); b.addColorStop(1, 'rgba(255,92,110,0)'); g.fillStyle = b; g.fillRect(-0.2, -0.2, 0.4, 0.4); g.restore();
        eye(s, k);
        // brows: short, soft and high: friendly
        line(0.034, brow, () => { const h = k === 3 ? 0.03 : 0; g.moveTo(s * 0.25, 0.345 + h); g.quadraticCurveTo(s * 0.37, 0.42 + h, s * 0.50, 0.355 + h); });
      }
      g.fillStyle = 'rgba(190,80,70,.55)'; g.beginPath(); g.ellipse(0, -0.31, 0.028, 0.018, 0, 0, TAU); g.fill();
      mouth(k === 3); g.restore();
    }
    function eye(s, k) {
      const X = s * 0.365, Y = -0.055, w = 0.185, h = 0.262, lash = girl ? 0.052 : 0.044;
      const line = (lw, f, c = ink) => { g.lineWidth = lw; g.strokeStyle = c; g.beginPath(); f(); g.stroke(); };
      g.save(); g.translate(X, Y); g.scale(s, 1);                                // from here +x = towards the ear
      if (k === 2) { line(lash, () => { g.moveTo(-w, -0.06); g.quadraticCurveTo(0, -0.21, w * 1.05, -0.05); }); if (girl) line(0.028, () => { g.moveTo(w * 0.8, -0.1); g.lineTo(w * 1.25, -0.14); }); g.restore(); return; }
      if (k === 3) { line(lash * 1.1, () => { g.moveTo(-w * 0.95, -0.11); g.quadraticCurveTo(0, 0.19, w, -0.10); }); if (girl) line(0.028, () => { g.moveTo(w * 0.85, -0.02); g.lineTo(w * 1.3, 0.03); }); g.restore(); return; }
      const lid = k === 1 ? -0.02 : h;                                            // where the upper lid is
      const shape = () => { g.beginPath(); g.moveTo(-w, 0.02); g.bezierCurveTo(-w * 1.02, lid * 0.95, -w * 0.5, lid, 0, lid); g.bezierCurveTo(w * 0.62, lid, w * 1.12, lid * 0.8, w * 1.04, 0.0); g.bezierCurveTo(w * 1.0, -h * 0.72, w * 0.55, -h, 0, -h); g.bezierCurveTo(-w * 0.6, -h, -w * 0.98, -h * 0.6, -w, 0.02); };
      shape(); g.fillStyle = '#fff'; g.fill(); g.save(); g.clip();
      g.fillStyle = 'rgba(150,130,200,.35)'; g.fillRect(-w * 1.2, h * 0.55, w * 2.4, h);
      // the iris: dark above, glowing below
      const ix = -0.012, iy = -0.012, iw = w * 0.80, ih = h * 0.86, G = g.createLinearGradient(0, iy + ih, 0, iy - ih); G.addColorStop(0, iris[0]); G.addColorStop(0.36, iris[0]); G.addColorStop(0.62, iris[1]); G.addColorStop(1, iris[2]);
      g.fillStyle = G; g.beginPath(); g.ellipse(ix, iy, iw, ih, 0, 0, TAU); g.fill(); g.lineWidth = 0.018; g.strokeStyle = iris[0]; g.stroke();
      g.fillStyle = '#1d0c1c'; g.beginPath(); g.ellipse(ix, iy + 0.02, iw * 0.46, ih * 0.50, 0, 0, TAU); g.fill();
      g.fillStyle = iris[2]; g.globalAlpha = 0.75; g.beginPath(); g.ellipse(ix, iy - ih * 0.66, iw * 0.56, ih * 0.17, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      g.restore();
      // the same light in both eyes: big at the upper left, small at the lower right
      if (k === 0) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(-s * 0.055 + ix, 0.105, 0.062, 0.078, s * 0.3, 0, TAU); g.fill(); g.beginPath(); g.ellipse(s * 0.066 + ix, -0.115, 0.030, 0.034, 0, 0, TAU); g.fill(); }
      // upper lash: thin at the nose, thick towards the ear, with a small flick
      g.fillStyle = ink; g.beginPath(); g.moveTo(-w * 1.04, lid * 0.18); g.bezierCurveTo(-w * 1.0, lid * 1.0, -w * 0.5, lid + 0.01, 0, lid + 0.012); g.bezierCurveTo(w * 0.66, lid + 0.012, w * 1.1, lid * 0.8, w * 1.34, lid * 0.34 + 0.02);
      g.bezierCurveTo(w * 1.18, lid * 0.42, w * 1.08, lid * 0.45, w * 1.02, lid * 0.2); g.bezierCurveTo(w * 0.9, lid - lash * 1.6, w * 0.5, lid - lash * 1.15, 0, lid - lash); g.bezierCurveTo(-w * 0.5, lid - lash, -w * 0.85, lid * 0.72, -w * 1.04, lid * 0.18); g.fill();
      if (girl) { line(0.030, () => { g.moveTo(w * 0.92, lid * 0.72); g.quadraticCurveTo(w * 1.2, lid * 0.8, w * 1.42, lid * 0.98 + 0.03); }); }
      line(0.014, () => { g.moveTo(-w * 0.45, -h * 0.93); g.quadraticCurveTo(w * 0.1, -h * 1.08, w * 0.68, -h * 0.78); }, 'rgba(70,30,45,.8)');
      g.restore();
    }
    function mouth(big) {
      const w = big ? 0.17 : 0.105, y = big ? -0.40 : -0.435, d = big ? 0.24 : 0.115;
      const m = () => { g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 0.035, w, y); g.bezierCurveTo(w * 0.95, y - d * 0.75, w * 0.45, y - d, 0, y - d); g.bezierCurveTo(-w * 0.45, y - d, -w * 0.95, y - d * 0.75, -w, y); };
      m(); g.fillStyle = '#8e2338'; g.fill(); g.save(); g.clip(); g.fillStyle = '#ff8296'; g.beginPath(); g.ellipse(0, y - d, w * 0.72, d * 0.45, 0, 0, TAU); g.fill(); if (big) { g.fillStyle = '#fff'; g.fillRect(-w, y - 0.055, w * 2, 0.08); } g.restore();
      m(); g.lineWidth = 0.022; g.strokeStyle = ink; g.stroke();
    }
  });
  t.anisotropy = 4; return FACES[who] = t;
}
// the head: wide soft cheeks, a small chin, a flat front for the big eyes
function skull(x, y, z) {
  const lo = max(0, -y), ch = Math.exp(-(((y + 0.34) / 0.38) ** 2)), k = 1 - 0.20 * lo ** 2;
  return [x * 0.93 * (1 + 0.065 * ch) * k, y * (y < 0 ? 0.86 : 0.88), z * (z > 0 ? 0.80 * (1 + 0.05 * ch) : 0.88) * (1 - 0.16 * lo ** 2.4)];
}
let FACE_GEO = null;
function faceGeo() {
  // the same patch four times, one for each face; the draw range picks one
  if (FACE_GEO) return FACE_GEO;
  const n = 18, pos = [], uv = [], ix = [];
  for (let k = 0; k < 4; k++) {
    const o = pos.length / 3;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const a = (j / n - 0.5) * 2.5, b = mix(0.62, -0.78, i / n), p = skull(cos(b) * sin(a), sin(b), cos(b) * cos(a)).map(v => v * 1.008); pos.push(...p); uv.push((clamp(p[0] / FS, -1, 1) / 2 + 0.5 + k % 2) / 2, 1 - (0.5 - clamp(p[1] / FS, -1, 1) / 2 + (k >> 1)) / 2); }
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const a = o + i * (n + 1) + j, c = a + n + 1; ix.push(a, c, a + 1, a + 1, c, c + 1); }
  }
  const g = finish(pos, ix); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.userData.shared = true; g.userData.n = n * n * 6; return FACE_GEO = g;
}
const FACE_MAT = {};
const faceMat = who => FACE_MAT[who] || (FACE_MAT[who] = new THREE.MeshBasicMaterial({ map: faceTex(who), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }));

// ---------- driver ----------
const HC = 0.82;                       // the middle of the head above the neck joint
const deg = PI / 180;
const onHead = (az, el, g = 1) => skull(cos(el * deg) * sin(az * deg), sin(el * deg), cos(el * deg) * cos(az * deg)).map(v => v * g);
const outward = (t, p) => [p.x, p.y * 0.9, p.z];
// a dome over the head down to the angle lim(az) from the top (hair, helmet, cap)
const dome = (g, lim, nu = 9, nv = 22) => shell(Array.from({ length: nu }, (_, i) => Array.from({ length: nv }, (_, j) => { const az = j / nv * TAU, t = (i + 1) / nu * lim(az); return skull(sin(t) * sin(az), cos(t), sin(t) * cos(az)).map((v, k) => v * (Array.isArray(g) ? g[k] : g)); })), [0, 0.88 * (Array.isArray(g) ? g[1] : g), 0]);
const front = az => (1 + cos(az)) / 2;      // 1 at the face, 0 at the back of the head

function addHead(R, head, who, skin, hat, paintC, trim) {
  const H = (g, c, o = {}, b = head) => R.add(g, c, b, { ...o, y: (o.y || 0) + HC });
  const girl = who === 'girl', hair = HAIR[who], under = hat === 'helmet' || hat === 'cap' || hat === 'safari';
  H(ball(1, 1, 1, 24, 14, skull), skin, { gloss: 3, cast: true });
  for (const s of [-1, 1]) if (hat !== 'helmet') H(ball(0.10, 0.17, 0.14, 8, 6), skin, { gloss: 3, x: s * 0.94, y: -0.14, z: -0.06 });
  // hair: a cap, then chunky locks; each lock keeps its own ink line
  H(dome(1.075, az => mix(116, under && hat !== 'safari' ? 65 : 56, front(az) ** 1.6) * deg, under ? 5 : 9, under ? 16 : 22), hair, { gloss: 2 });
  const lock = (pts, r, o = {}) => H(tube(pts.map(p => onHead(...p)), lockR(r, o.fat, o.tip), { n: 7, m: 8, flat: o.flat || 0.5, out: outward }), hair, { gloss: 2 }, o.bone || head);
  // under a hat the locks start at its edge; without one they start at the crown and stand off the head
  const top = hat === 'safari' ? 40 : 34, sweep = girl ? 0 : 7;
  const fringe = list => (under ? [-57, 57, -38, 38, -19, 19, 0].forEach((a, i) => lock([[a - sweep, top - abs(a) * 0.3, 0.97], [a - sweep * 0.5, (top + 14) / 2 - abs(a) * 0.12, 1.14], [a + sweep, (i % 2 ? 9 : 13) - abs(a) * 0.12, 1.10]], 0.20, { flat: 0.5, fat: 0.45, tip: 1.15 }))
    : list.forEach(([a0, a1, e, r], i) => lock([[a0, 66, 1.08], [a1 * 0.92, 46, i % 2 ? 1.23 : 1.13], [a1, e, i % 2 ? 1.15 : 1.09]], r, { flat: 0.6 })));
  const low = hat === 'helmet' ? -26 : 4;
  if (girl) {
    fringe([[-26, -54, 13, 0.25], [20, 27, 20, 0.25], [-14, -29, 20, 0.26], [30, 54, 13, 0.25], [4, -2, 23, 0.27]]);
    for (const s of [-1, 1]) lock([[s * 68, under ? 2 : 40, 1.02], [s * 84, under ? -8 : 2, 1.10], [s * 70, -40, 1.10]], 0.19);
    if (under) for (const a of [128, 154, 180, 206, 232]) lock([[a, low, 1.0], [a, low - 14, 1.07], [a + (180 - a) * 0.25, low - 36, 1.05]], 0.24);
    else for (const a of [125, 153, 180, 207, 235]) lock([[a, 30, 1.03], [a, -8, 1.10], [a + (180 - a) * 0.25, -38, 1.03]], 0.27);
    // the parting between the pigtails
    if (!under) H(tube([84, 60, 35, 10, -14, -30].map(e => onHead(180, e, e > 20 ? 1.085 : 1.16 - max(0, -e) * 0.002)), t => 0.028 * sin(PI * t) + 0.004, { n: 5, m: 10, out: outward }), 0x4a2419, { ink: false });
  } else {
    fringe([[-34, -62, 10, 0.24], [2, 12, 25, 0.24], [-22, -42, 20, 0.26], [34, 62, 12, 0.24], [-8, -17, 14, 0.29], [18, 37, 17, 0.27]]);
    for (const s of [-1, 1]) lock([[s * 74, under ? 2 : 38, 1.02], [s * 88, under ? -6 : 4, 1.10], [s * 80, -22, 1.08]], 0.20);
    if (under) for (const a of [122, 145, 168, 192, 215, 238]) lock([[a, low, 1.0], [a, low - 12, 1.08], [a + (a - 180) * 0.1, low - 30, 1.18]], 0.22);
    else {
      for (const a of [112, 135, 158, 180, 202, 225, 248]) lock([[a, 34, 1.03], [a, 0, 1.12], [a + (a - 180) * 0.12, a % 45 ? -36 : -28, 1.20]], 0.25);
      for (const a of [128, 160, 200, 232]) lock([[a, 66, 1.04], [a, 40, 1.14], [a, 14, 1.27]], 0.25);
    }
  }
  return H;
}

const HATS = {
  helmet(H, c, trim) {
    const lim = az => mix(122, 60, step(0.42, 0.80, front(az))) * deg, g = [1.17, 1.19, 1.16];
    H(dome(g, lim, 9, 28), c, { gloss: 1, cast: true });
    const rim = Array.from({ length: 30 }, (_, j) => { const az = j / 30 * TAU, t = lim(az); return skull(sin(t) * sin(az), cos(t), sin(t) * cos(az)).map((v, k) => v * g[k]); });
    H(tube(rim, 0.075, { closed: true, m: 30, n: 5, out: outward }), trim);
    // a broad stripe over the top, and a round cap over each ear
    H(patch(14, 4, (u, v) => { const t = mix(-54, 112, u) * deg, x = (v * 2 - 1) * 0.21, p = skull(x, cos(t) * Math.sqrt(1 - x * x), -sin(t) * Math.sqrt(1 - x * x)); return p.map((q, k) => q * g[k]); }, 0.018, (x, y, z) => [x, y, z]), trim, { ink: false });
    for (const s of [-1, 1]) { H(turn([[0.25, -0.02], [0.25, 0.05], [0.19, 0.10]], 14), trim, { x: s * 1.06, y: -0.12, z: -0.05, rz: -s * PI / 2 }); H(ball(0.11, 0.11, 0.05, 10, 6), CORAL, { x: s * 1.15, y: -0.12, z: -0.05, ry: PI / 2 }); }
  },
  cap(H) {
    H(dome([1.15, 1.17, 1.15], az => mix(88, 68, front(az)) * deg, 8, 24), CORAL, { gloss: 1 });
    // the peak: a broad tongue, bent down at the sides
    H(ball(0.66, 0.06, 0.52, 18, 8, (x, y, z) => [x, y - 2.6 * x * x * 0.55, z]), 0xe23d63, { y: 0.52, z: 0.92, rx: 0.02 });
    H(patch(6, 8, (u, v) => { const t = mix(20, 60, u) * deg, a = (v - 0.5) * 1.35 * (0.55 + 0.45 * u); return skull(sin(t) * sin(a), cos(t), sin(t) * cos(a)).map((q, k) => q * [1.15, 1.17, 1.15][k]); }, 0.02, (x, y, z) => [x, y, z]), CREAM, { ink: false });
    H(star(0.13, 0.02), SUNNY, { y: 0.78, z: 0.755, rx: -0.72 });
    H(ball(0.10, 0.07), SUNNY, { y: 1.04 });
  },
  safari(H) {
    // brim: a soft disc, up at the sides like a scout's hat
    const w = (x, z) => 0.16 * x * x - 0.07 * z * z;
    H(ball(1.42, 0.075, 1.36, 26, 8, (x, y, z) => [x, y + w(x, z) / 0.075, z]), 0xe0b070, { cast: true, y: 0.44, z: -0.02, rx: -0.05 });
    H(ball(0.98, 0.72, 0.94, 20, 12, (x, y, z) => [x * (1 - 0.10 * max(0, y)), y < 0 ? 0 : y > 0.75 ? y - 0.5 * (y - 0.75) * Math.exp(-x * x * 9) : y, z]), 0xf0ca8a, { y: 0.48, z: -0.04, rx: -0.05, s: [1.03, 1.06, 1.03], gloss: 1 });
    H(turn([[1.0, 0], [1.02, 0.09], [0.985, 0.18]], 22), 0x7c4a2a, { y: 0.51, z: -0.04, rx: -0.05, s: [1.04, 1, 1] });
    H(tube([[0, 0, 0], [0.10, 0.18, 0.04], [0.06, 0.42, 0]], t => 0.12 * sin(PI * t ** 0.8), { flat: 0.35, n: 6, m: 6 }), 0x62c25a, { x: 0.66, y: 0.58, z: 0.76, rz: -0.35, ry: 0.6 });
  },
  bunny(H, c, trim, ears) {
    const band = Array.from({ length: 13 }, (_, i) => onHead(90, mix(8, 172, i / 12), 1.15)).map(([x, y]) => [x, y, -0.02]);
    H(tube(band, 0.085, { n: 7, m: 18, out: (t, p) => [p.x, p.y, 0] }), 0xff8fab, { gloss: 1 });
    ears.forEach((b, i) => {
      const s = i ? 1 : -1, w = (x, y) => (y - 0.1) / 1.0, bend = i ? 0.30 : 0;               // one ear flops over
      const ear = (r, k, z) => tube([[0, 0.02, z], [s * 0.10, 0.55, z], [s * (0.16 + bend), 1.10 - bend * 0.5, z + bend * 0.3]], t => r * sin(PI * (0.14 + 0.86 * t) ** 0.9) ** 0.7 * k, { n: 10, m: 10, flat: 0.45, out: [0, 0, 1] });
      H.rig.add(ear(0.25, 1, 0), 0xffffff, b, { w, cast: true }); H.rig.add(ear(0.145, 1, 0.075), 0xffa9c0, b, { w, ink: false });
    });
  },
  crown(H) {
    const n = 40, r = 0.60, top = a => 0.36 + 0.24 * (abs(((a / TAU * 5) % 1) - 0.5) * 2) ** 1.3;
    const ring = (k, f) => Array.from({ length: n }, (_, j) => { const a = j / n * TAU; return [k * sin(a), f(a), k * cos(a)]; });
    H(shell([ring(r, () => 0), ring(r * 1.03, () => 0.12), ring(r * 1.13, a => top(a)), ring(r * 1.05, a => top(a)), ring(r * 0.92, () => 0.12), ring(r * 0.90, () => 0)], null, null, true), 0xffcf2e, { y: 0.83, z: -0.05, rz: -0.13, gloss: 1 });
    const at = (a, R, y) => { const x = R * sin(a), z = R * cos(a), c = cos(-0.13), s = sin(-0.13); return { x: x * c - y * s, y: 0.83 + x * s + y * c, z: z - 0.05 }; };
    for (let k = 0; k < 5; k++) { H(ball(0.095, 0.095, 0.095, 8, 6), CREAM, at(k / 5 * TAU, r * 1.09, 0.64)); H(ball(0.085, 0.10, 0.085, 8, 6), [CORAL, 0x5db8ff, 0x7fd35f, CORAL, 0x8a5cf6][k], at(k / 5 * TAU, r * 1.05, 0.19)); }
  }
};

// ---------- bodies ----------
const bez = (R, pts, r, c, o = {}, q = {}) => R.add(tube(pts, r, { n: 8, m: 10, ...q }), c, o.bone || R.tilt, o);
// round tail lights, a cream ring behind each: with the bumper under them the back of the kart smiles
function tailLights(R, x, y, z, r = 0.3) {
  for (const s of [-1, 1]) { R.add(turn([[r * 1.28, -0.12], [r * 1.28, 0.04], [r * 1.05, 0.10]], 18), CREAM, R.tilt, { x: s * x, y, z, rx: -PI / 2 }); R.add(ball(r, r, r * 0.55, 14, 7), 0xff4058, R.tilt, { x: s * x, y, z: z - 0.08, gloss: 1 }); }
}
function headLights(R, x, y, z, r = 0.27, c = CREAM) {
  for (const s of [-1, 1]) { R.add(ball(r * 1.2, r * 1.2, r * 1.3, 12, 7), c, R.tilt, { x: s * x, y, z: z - r * 0.55 }); R.add(ball(r, r, r * 0.6, 12, 6), 0xfff0a0, R.tilt, { x: s * x, y, z: z + r * 0.42, gloss: 1 }); }
}
const smile = (R, w, y, z, d, r = 0.13, c = CREAM) => bez(R, [[-w, y, z + 0.22], [-w * 0.62, y - d * 0.72, z], [0, y - d, z - 0.05], [w * 0.62, y - d * 0.72, z], [w, y, z + 0.22]], t => r * cap(t), c, {}, { n: 8, m: 16, out: [0, 1, 0] });
function fender(R, x, y, z, r, w, c, a0 = 18, a1 = 162) {
  const pts = Array.from({ length: 7 }, (_, i) => { const a = mix(a0, a1, i / 6) * deg; return [x, y + sin(a) * r, z + cos(a) * r]; });
  bez(R, pts, t => w * cap(t), c, { gloss: 1, cast: true }, { n: 11, m: 12, flat: 0.26, out: (t, p) => [0, p.y - y, p.z - z] });
}
function cockpit(R, y, z, rx, rz, trim) {
  R.add(ball(rx, 0.10, rz, 20, 6), PLUM, R.tilt, { y: y - 0.02, z });
  R.add(tube(Array.from({ length: 16 }, (_, i) => { const a = i / 16 * TAU; return [sin(a) * rx, y, z + cos(a) * rz]; }), 0.105, { closed: true, m: 22, n: 6, out: [0, 1, 0] }), trim, R.tilt);
}
// a padded seat back with a cream piping
function seatBack(R, y0, y1, z, w, c, trim) {
  const h = (y1 - y0) / 2, f = (x, y, z) => { const e = 2 / 3.2, L = Math.hypot(x, y) || 1, q = (abs(x / L) ** (1 / e) + abs(y / L) ** (1 / e)) ** -e; return [x * q, y * q, z]; };
  R.add(ball(w * 1.06, h * 1.05, 0.15, 20, 6, f), trim, R.tilt, { y: y0 + h, z, rx: -0.12 });
  R.add(ball(w * 0.97, h * 0.96, 0.23, 20, 7, f), c, R.tilt, { y: y0 + h, z, rx: -0.12 });
  R.add(star(0.21, 0.02), SUNNY, R.tilt, { y: y0 + h * 1.12, z: z - 0.22, ry: PI, rx: 0.12 });
}
const cushion = (R, x, y, z, c) => R.add(ball(0.56, 0.16, 0.50, 16, 8, (a, b, d) => [pow(a, 0.8), b, pow(d, 0.8)]), c, R.tilt, { x, y, z });
const exhaust = (R, x, y, z, r = 0.17) => { for (const s of [-1, 1]) { R.add(turn([[r * 0.8, 0], [r, 0.1], [r, 0.52], [r * 1.18, 0.58], [r * 1.18, 0.70], [r * 0.8, 0.72]], 12), STEEL, R.tilt, { x: s * x, y, z, rx: -PI / 2 - 0.12, gloss: 1 }); R.add(ball(r * 0.82, 0.03, r * 0.82, 10, 4), PLUM, R.tilt, { x: s * x, y: y + 0.09, z: z - 0.715, rx: -PI / 2 - 0.12, ink: false }); } };

const BODIES = {
  // a round little car
  classic(R, c, trim, deep, ride) {
    const h = hull([[-2.4, 0.92, 0.52, 1.36], [-1.2, 0.98, 0.42, 1.42], [0, 1.16, 0.40, 1.30], [1.2, 1.0, 0.42, 1.30], [2.2, 0.98, 0.45, 1.30], [2.95, 0.9, 0.5, 1.15]], { front: 1.1, back: 0.55 });
    R.add(h.geo(20, 20), c, R.tilt, { gloss: 1, cast: true });
    R.add(h.strip(0.27, 0.6, 2.88), trim, R.tilt, { ink: false });
    for (const s of [-1, 1]) { R.add(h.side(s, -0.75, 0.06, -0.95, 1.1), trim, R.tilt, { ink: false }); fender(R, s * 1.42, 0.75, -1.35, 0.90, 0.44, c); }
    bez(R, [[-1.12, 0.78, 2.35], [-0.6, 0.62, 2.95], [0, 0.58, 3.08], [0.6, 0.62, 2.95], [1.12, 0.78, 2.35]], t => 0.16 * cap(t), trim, {}, { n: 8, m: 16, out: [0, 1, 0] });
    headLights(R, 0.60, 1.18, 2.30, 0.27, c);
    cockpit(R, 1.36, -0.32, 0.80, 0.86, trim); seatBack(R, 1.25, 2.22, -1.22, 0.70, deep, trim);
    tailLights(R, 0.60, 1.06, -2.36, 0.27); smile(R, 0.98, 0.80, -2.52, 0.34); exhaust(R, 0.74, 0.50, -1.95, 0.14);
    if (ride) cushion(R, 0.74, 1.42, -1.86, deep);
    return { pilot: [0.74, 1.50, -1.86], flag: [-0.98, 1.3, -2.05], y: 0, k: 1 };
  },
  // low and long, side pods, a big rear wing
  racer(R, c, trim, deep, ride) {
    const h = hull([[-2.45, 0.70, 0.42, 1.22], [-1.0, 0.86, 0.34, 1.28], [0.3, 0.86, 0.34, 1.14], [1.5, 0.60, 0.38, 0.98], [3.3, 0.40, 0.42, 0.74]], { front: 0.6, back: 0.5 });
    R.add(h.geo(20, 18), c, R.tilt, { gloss: 1, cast: true }); R.add(h.strip(0.20, 0.75, 3.22), trim, R.tilt, { ink: false });
    for (const s of [-1, 1]) {
      const p = hull([[-1.0, 0.42, 0.34, 0.95], [0.75, 0.42, 0.34, 0.98]], { front: 0.35, back: 0.7 });
      R.add(p.geo(12, 14), trim, R.tilt, { x: s * 1.02, z: 0.05, gloss: 1 }); R.add(ball(0.30, 0.20, 0.06, 12, 6), PLUM, R.tilt, { x: s * 1.02, y: 0.67, z: 0.78, ink: false });
      R.add(ball(0.10, 0.36, 0.52, 12, 8), c, R.tilt, { x: s * 1.42, y: 0.52, z: 2.95 });
      bez(R, [[s * 0.72, 1.12, -2.0], [s * 0.78, 1.5, -2.25], [s * 0.80, 1.74, -2.35]], 0.10, PLUM);
      R.add(ball(0.10, 0.42, 0.52, 14, 9), trim, R.tilt, { x: s * 1.52, y: 1.80, z: -2.35 });
    }
    // front and rear wings: long rounded blades
    const blade = (w, d, y, z, col, r = 0) => R.add(ball(w, 0.10, d, 18, 6, (x, a, b) => [pow(x, 0.45), a, b]), col, R.tilt, { y, z, rx: r, gloss: 1, cast: true });
    blade(1.42, 0.42, 0.42, 2.95, trim); blade(1.5, 0.46, 1.80, -2.35, c, 0.18);
    cockpit(R, 1.20, -0.32, 0.70, 0.84, trim); seatBack(R, 1.05, 2.0, -1.2, 0.64, deep, trim);
    tailLights(R, 0.44, 0.98, -2.42, 0.24); smile(R, 0.78, 0.66, -2.50, 0.24, 0.11); exhaust(R, 0.95, 0.72, -1.6, 0.17);
    if (ride) cushion(R, 0.70, 1.24, -1.72, deep);
    return { pilot: [0.72, 1.32, -1.74], flag: [-1.28, 1.80, -2.35], y: -0.15, k: 1 };
  },
  // safari jeep: a tall tub, windscreen, padded hoop, spare wheel for a nose
  jeep(R, c, trim, deep, ride) {
    const o = { sq: 4.2, front: 0.35, back: 0.35 }, h = hull([[-2.0, 1.16, 0.62, 1.66], [-0.9, 1.20, 0.58, 1.72], [0.6, 1.20, 0.58, 1.70], [1.3, 1.12, 0.60, 1.52], [2.45, 1.08, 0.62, 1.42]], o);
    R.add(h.geo(18, 24), c, R.tilt, { gloss: 1, cast: true });
    for (const s of [-1, 1]) { R.add(h.side(s, -0.42, 0.02, -1.75, 2.15), trim, R.tilt, { ink: false }); fender(R, s * 1.50, 0.75, 1.6, 0.92, 0.42, c, 12, 158); fender(R, s * 1.52, 0.94, -1.35, 1.10, 0.44, c, 22, 158); }
    R.add(h.strip(0.60, 1.05, 2.2), trim, R.tilt, { ink: false });
    // grille, bumper with two hooks, big lamps
    for (const x of [-0.3, 0, 0.3]) bez(R, [[x, 0.88, 2.47], [x, 1.04, 2.49], [x, 1.18, 2.46]], 0.07, PLUM, { ink: false }, { n: 6, m: 5 });
    bez(R, [[-1.25, 0.70, 2.45], [0, 0.66, 2.72], [1.25, 0.70, 2.45]], t => 0.18 * cap(t), trim, {}, { n: 8, m: 14, out: [0, 1, 0] });
    headLights(R, 0.76, 1.14, 2.42, 0.25, c);
    // the windscreen frame, folded low so that the face stays free
    bez(R, [[-1.02, 1.62, 0.95], [-0.98, 2.02, 0.80], [-0.5, 2.13, 0.76], [0.5, 2.13, 0.76], [0.98, 2.02, 0.80], [1.02, 1.62, 0.95]], 0.085, trim, {}, { n: 7, m: 20, out: [0, 0, 1] });
    bez(R, [[-1.05, 1.6, -1.42], [-1.02, 2.36, -1.40], [-0.6, 2.62, -1.38], [0.6, 2.62, -1.38], [1.02, 2.36, -1.40], [1.05, 1.6, -1.42]], 0.12, trim, {}, { n: 8, m: 22, out: [0, 0, 1] });
    for (const s of [-1, 1]) R.add(ball(0.18, 0.18, 0.15, 10, 7), 0xfff0a0, R.tilt, { x: s * 0.52, y: 2.82, z: -1.32, gloss: 1 });
    cockpit(R, 1.70, -0.30, 0.86, 0.86, trim); seatBack(R, 1.55, 2.45, -1.18, 0.70, deep, trim);
    tire(R, R.tilt, 0.50, 0.17, { x: 0, y: 1.22, z: -2.15, ry: PI / 2 }, trim, 'flower', 1);
    tailLights(R, 0.82, 1.32, -2.02, 0.22); smile(R, 1.18, 0.84, -2.18, 0.26, 0.15);
    if (ride) cushion(R, 0.72, 1.76, -1.85, deep);
    return { pilot: [0.74, 1.84, -1.88], flag: [-1.0, 1.6, -1.85], y: 0.35, k: 1.25 };
  },
  // a rocket on wheels: nose cone, portholes, fins and a flame
  rocket(R, c, trim, deep, ride) {
    const body = turn([[0.55, -2.35], [0.86, -2.1], [1.06, -1.4], [1.14, -0.4], [1.12, 0.6], [0.99, 1.6], [0.90, 1.95]], 24), nose = turn([[0.90, 1.95], [0.74, 2.45], [0.48, 2.95], [0.20, 3.28], [0.10, 3.33]], 20);
    const lie = { y: 1.02, rx: PI / 2, s: [1, 1, 0.80] };                          // the tube, laid along z and a little flat
    R.add(body, c, R.tilt, { ...lie, gloss: 1, cast: true }); R.add(nose, trim, R.tilt, { ...lie, gloss: 1, cast: true }); R.add(ball(0.17), CORAL, R.tilt, { y: 1.02, z: 3.36, gloss: 1 });
    R.add(turn([[0.96, 1.86], [1.0, 1.92], [0.96, 2.02]], 24), CORAL, R.tilt, lie);
    for (const s of [-1, 1]) {
      R.add(turn([[0.25, -0.03], [0.25, 0.05], [0.18, 0.09]], 14), trim, R.tilt, { x: s * 1.09, y: 1.14, z: 0.62, rz: -s * (PI / 2 - 0.1) }); R.add(ball(0.17, 0.17, 0.06, 12, 7), 0x9edcff, R.tilt, { x: s * 1.17, y: 1.15, z: 0.62, ry: PI / 2, gloss: 1 });
      // side fins, swept back and up
      R.add(tube([[s * 0.75, 1.15, -0.9], [s * 1.45, 1.62, -1.75], [s * 1.72, 2.05, -2.55]], t => 0.55 * (1 - t) ** 0.6 * cap(t * 0.5) + 0.12, { n: 10, m: 10, flat: 0.20, out: [-s * 0.6, 0.8, 0] }), CORAL, R.tilt, { gloss: 1 });
    }
    // the engine bell between the lights is the round mouth
    R.add(turn([[0.42, -2.2], [0.50, -2.36], [0.60, -2.62], [0.56, -2.70], [0.40, -2.66]], 20), STEEL, R.tilt, { y: 0.88, rx: PI / 2, gloss: 1 }); R.add(ball(0.44, 0.44, 0.05, 16, 5), PLUM, R.tilt, { y: 0.88, z: -2.68, ink: false });
    const fl = R.flame = R.bone(R.tilt, 0, 0.88, -2.66);
    R.add(tube([[0, 0, 0.05], [0, 0.02, -0.5], [0, 0.06, -1.15]], t => 0.36 * (1 - t) ** 0.7 + 0.02, { n: 12, m: 8 }), 0xff9a2e, fl); R.add(tube([[0, 0.03, 0.05], [0, 0.10, -0.35], [0, 0.14, -0.72]], t => 0.25 * (1 - t) ** 0.7 + 0.02, { n: 10, m: 6 }), 0xffe66b, fl, { ink: false, z: -0.02 });
    tailLights(R, 0.74, 1.36, -2.12, 0.24);
    cockpit(R, 1.84, -0.32, 0.72, 0.84, trim); seatBack(R, 1.62, 2.38, -1.18, 0.62, deep, trim);
    if (ride) cushion(R, 0.62, 1.68, -1.75, deep);
    return { pilot: [0.66, 1.76, -1.80], flag: [-0.72, 1.6, -1.75], y: 0.35, k: 1 };
  }
};
// a fat round tyre around the x axis with a cream rim and a star or flower on the outside (s: which side is out)
function tire(R, bone, r, w, o, rim, cap_, s) {
  R.add(turn([[r * 0.84, -w], [r * 0.97, -w * 0.72], [r, 0], [r * 0.97, w * 0.72], [r * 0.84, w]], 22), 0x443a56, bone, { ...o, rz: PI / 2, cast: true });
  const q = new THREE.Object3D(); q.rotation.set(o.rx || 0, o.ry || 0, o.rz || 0); q.position.set(o.x || 0, o.y || 0, o.z || 0); q.updateMatrix();
  const on = (g, c, d, y = 0, z = 0, ink = false) => { g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(q.matrix, new THREE.Matrix4().compose(V(s * d, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, s * PI / 2, 0)), V(1, 1, 1)))); R.add(g, c, bone, { ink }); };
  const disc = (k, d) => turn([[k, 0], [k * 0.86, d]], k > 0.2 ? 20 : 9).rotateX(PI / 2);
  on(disc(r * 0.64, 0.05), rim, w);
  if (cap_ === 'star') on(star(r * 0.40, 0.04), SUNNY, w + 0.03, 0, 0, true);
  else { for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; on(disc(r * 0.19, 0.05), CORAL, w + 0.04, cos(a) * r * 0.27, sin(a) * r * 0.27); } on(disc(r * 0.17, 0.05), SUNNY, w + 0.08); }
}

// ---------- the kart ----------
let SHADOW = null;
// look: { body: 'classic' | 'racer' | 'jeep' | 'rocket', hat: 'helmet' | 'cap' | 'safari' | 'bunny' | 'crown', skin: 0-3,
//         driver: 'boy' | 'girl' | <animal id>, pilot: <animal id> | '' }
// The returned `pilot` group is the co-pilot seat (an animal friend rides there); `driver` is the driver's
// seat, filled by the caller with the animal when the driver is an animal (the child figure is not built then).
export function makeKart(colorHex, look = {}) {
  const R = new Rig(), { root, tilt } = R, c = new THREE.Color(colorHex), hsl = c.getHSL({}), col = c.getHex();
  const pale = hsl.l > 0.85, trim = pale ? CORAL : CREAM, deep = c.clone().multiplyScalar(hsl.l < 0.25 ? 1.9 : 0.55).getHex();
  const who = look.driver || 'boy', human = who === 'boy' || who === 'girl', body = BODIES[look.body] ? look.body : 'classic', hat = HATS[look.hat] ? look.hat : 'helmet';
  const at = BODIES[body](R, col, trim, pale ? 0x8a5cf6 : deep, !!look.pilot);
  const pilot = new THREE.Group(); pilot.position.set(...at.pilot); tilt.add(pilot);
  const drv = R.bone(tilt, 0, at.y, 0), seat = new THREE.Group(); seat.position.set(0, 1.3, -0.45); drv.add(seat);

  // wheels: the same places and sizes as ever
  const wheels = [];
  for (const [x, z, r0, isFront] of [[-1.4, 1.6, 0.6, true], [1.4, 1.6, 0.6, true], [-1.45, -1.35, 0.75, false], [1.45, -1.35, 0.75, false]]) {
    const r = r0 * at.k, steer = R.bone(tilt, x * (at.k > 1 ? 1.06 : 1), r, z), spin = R.bone(steer, 0, 0, 0);
    tire(R, spin, r, isFront ? 0.32 : 0.38, {}, trim, body === 'classic' || body === 'jeep' ? 'flower' : 'star', sign(x)); wheels.push({ steer, spin, r, front: isFront });
  }
  // steering wheel
  const wheel = R.bone(drv, 0, 1.86, 0.55); wheel.rotation.x = -0.7;
  R.add(tube(Array.from({ length: 12 }, (_, i) => [cos(i / 12 * TAU) * 0.36, sin(i / 12 * TAU) * 0.36, 0]), 0.062, { closed: true, m: 18, n: 5, out: [0, 0, 1] }), PLUM, wheel); R.add(ball(0.13, 0.13, 0.07, 10, 6), SUNNY, wheel); R.add(ball(0.34, 0.05, 0.04, 8, 5), PLUM, wheel, { ink: false });
  bez(R, [[0, 1.82, 0.62], [0, 1.6, 0.84], [0, 1.30, 1.1]], 0.055, PLUM, { bone: drv }, { n: 6, m: 6 });

  // the flag: a pennant on a whippy pole
  const flag = R.bone(tilt, ...at.flag), f1 = R.bone(flag, 0, 2.35, 0), f2 = R.bone(f1, -0.45, 0, 0), f3 = R.bone(f2, -0.45, 0, 0); f1.rotation.y = -0.5; f1.rotation.order = 'YXZ';
  R.add(turn([[0.05, 0], [0.04, 2.65]], 6), STEEL, flag); R.add(ball(0.11), SUNNY, flag, { y: 2.70 });
  R.add(tube([[-0.02, 0, 0], [-0.55, 0, 0], [-1.15, 0.02, 0]], t => 0.34 * (1 - t) ** 0.8 + 0.03, { n: 8, m: 9, flat: 0.10, out: [0, 0, 1], round: 0 }), CORAL, [f1, f2, f3], { w: x => -x / 1.0 });
  R.add(star(0.11, 0.01), CREAM, f1, { x: -0.30, z: 0.03, ink: false }); R.add(star(0.11, 0.01), CREAM, f1, { x: -0.30, z: -0.03, ry: PI, ink: false });

  let P = null;
  if (human) P = addChild(R, drv, who, look.skin | 0, hat, col, trim);
  const { mesh, ink, tris } = R.build();
  if (P) { const f = new THREE.Mesh(faceGeo(), faceMat(who)); f.position.y = HC; f.userData.inked = true; f.raycast = () => {}; P.head.add(f); P.face = f; }
  if (!SHADOW) { SHADOW = [new THREE.PlaneGeometry(5.2, 7.4), new THREE.MeshBasicMaterial({ map: canvasTexture(64, 64, g => { const r = g.createRadialGradient(32, 32, 6, 32, 32, 31); r.addColorStop(0, 'rgba(40,20,60,.42)'); r.addColorStop(0.55, 'rgba(40,20,60,.30)'); r.addColorStop(1, 'rgba(40,20,60,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); }), transparent: true, depthWrite: false })]; }
  const shadow = new THREE.Mesh(SHADOW[0], SHADOW[1]); shadow.rotation.x = -PI / 2; shadow.position.y = 0.12; root.add(shadow);

  const kart = { root, tilt, wheels, wheel, flag: f1, pilot, driver: seat, driverId: human ? '' : who, tris, mesh, ink, shadow };
  return Object.assign(kart, motion(kart, { R, P, flag, f2, f3 }));
}

function addChild(R, drv, who, skin, hat, col, trim) {
  const torso = R.bone(drv, 0, 1.25, -0.45), head = R.bone(torso, 0, 0.93, 0.03);
  const suit = trim === CREAM ? CREAM : 0xffe9f0;
  R.add(turn([[0.40, -0.06], [0.56, 0.08], [0.55, 0.35], [0.47, 0.62], [0.38, 0.84], [0.20, 0.98]], 18), suit, torso, { s: [1, 1, 0.80], cast: true });
  // the stripe down the suit, back and front, and the belt
  for (const s of [-1, 1]) R.add(patch(8, 3, (u, v) => { const y = mix(0.05, 0.86, u), r = y < 0.35 ? 0.555 : mix(0.555, 0.38, (y - 0.35) / 0.49), a = (v - 0.5) * 0.5; return [r * sin(a), y, s * r * cos(a) * 0.80]; }, 0.02, (x, y, z) => [0, 0, z]), col, torso, { ink: false });
  // scarf: a fat ring, a knot and two tails that stream behind
  R.add(tube(Array.from({ length: 12 }, (_, i) => { const a = i / 12 * TAU; return [sin(a) * 0.36, 0.86 + 0.03 * cos(a), cos(a) * 0.32]; }), 0.16, { closed: true, m: 14, n: 7, flat: 0.95, out: [0, 1, 0] }), SUNNY, torso);
  const tails = [];
  R.add(ball(0.17, 0.15, 0.15, 10, 7), SUNNY, torso, { x: -0.14, y: 0.88, z: -0.36 });
  for (const [x, l, a] of [[-0.10, 1.25, -0.05], [-0.22, 1.05, -0.45]]) {
    const b0 = R.bone(torso, x, 0.90, -0.40), b1 = R.bone(b0, 0, 0, -l * 0.34), b2 = R.bone(b1, 0, 0, -l * 0.33); b0.rotation.y = -a;
    R.add(tube([[0, 0, 0.05], [0, 0.03, -l * 0.5], [0, 0, -l]], t => 0.13 + 0.10 * t, { n: 8, m: 9, flat: 0.28, out: [0.25, 1, 0] }), SUNNY, [b0, b1, b2], { w: (x, y, z) => -z / (l * 0.75) });
    R.add(tube([[0, 0.02, -l * 0.80], [0, 0.02, -l * 0.84], [0, 0.02, -l * 0.88]], 0.235, { n: 8, m: 3, flat: 0.32, out: [0.25, 1, 0], round: 0 }), CORAL, b2, { z: l * 0.67, ink: false }); tails.push([b0, b1, b2]);
  }
  // arms: straight soft sleeves that point at the hand; the hand target moves, the arm follows (see pose)
  const arms = [-1, 1].map(s => {
    const b = R.bone(torso, s * 0.40, 0.66, 0.02); b.userData.s = s;
    R.add(tube([[0, 0, -0.04], [s * 0.16, -0.04, 0.38], [0, 0, 0.80]], t => 0.165, { n: 10, m: 8, round: 0 }), suit, b); R.add(turn([[0.19, 0], [0.225, 0.04], [0.225, 0.12], [0.19, 0.16]], 12), CREAM, b, { z: 0.70, rx: PI / 2 });
    // mitten: a round palm and a thumb
    R.add(ball(0.20, 0.19, 0.22, 12, 8), CORAL, b, { z: 1.0, gloss: 1 }); R.add(ball(0.075, 0.12, 0.09, 8, 6), CORAL, b, { x: -s * 0.15, y: 0.10, z: 0.98, rz: s * 0.6 });
    return b;
  });
  const H = addHead(R, head, who, TONES[skin] ?? TONES[0], hat, col, trim); H.rig = R;
  const ears = hat === 'bunny' ? [-1, 1].map(s => { const b0 = R.bone(head, s * 0.40, HC + 0.90, -0.02), b1 = R.bone(b0, s * 0.10, 0.55, 0); b0.rotation.z = -s * 0.10; return [b0, b1]; }) : [];
  HATS[hat](H, col, trim, ears);
  let pig = [], tuft = null;
  if (who === 'girl') pig = [-1, 1].map(s => {
    const b0 = R.bone(head, s * 1.03, HC - 0.20, -0.30), b1 = R.bone(b0, s * 0.30, -0.42, -0.04), w = (x, y) => (-y - 0.05) / 0.75;
    R.add(tube([[0, 0.02, 0], [s * 0.36, 0.02, -0.05], [s * 0.54, -0.42, -0.06], [s * 0.40, -0.88, -0.02], [s * 0.62, -1.20, 0.02]], t => 0.36 * (t < 0.4 ? 0.42 + 0.58 * sin(t / 0.4 * PI / 2) : cos((t - 0.4) / 0.6 * PI / 2) ** 0.9 + 0.01), { n: 14, m: 18, out: [0, 0, 1], flat: 0.9 }), HAIR.girl, [b0, b1], { w, gloss: 2, cast: true });
    R.add(tube([[s * 0.20, 0.02, 0.10], [s * 0.62, -0.30, 0.20], [s * 0.36, -1.0, 0.10]], lockR(0.20, 0.45), { n: 9, m: 10, out: [0, 0, 1] }), HAIR.girl, [b0, b1], { w, gloss: 2, cast: true });
    R.add(ball(0.17, 0.17, 0.17, 10, 7), CORAL, b0, { gloss: 1 }); return [b0, b1];
  });
  else if (hat === 'bunny' || hat === 'crown') {
    tuft = R.bone(head, 0, HC + 0.84, hat === 'crown' ? -0.42 : -0.12);
    const k = hat === 'crown' ? 0.55 : 1;
    for (const [x, y, z, r] of [[0.05, 0.42, 0.10, 0.20], [-0.34, 0.34, -0.10, 0.19], [0.36, 0.30, -0.16, 0.19], [0.0, 0.34, -0.42, 0.20]]) R.add(tube([[x * 0.3, -0.12, z * 0.3], [x * 0.35, y * 0.6 * k, z * 0.4], [x * 1.3, y * k, z * 1.5]], lockR(r), { n: 7, m: 8 }), HAIR.boy, tuft, { gloss: 2 });
  }
  return { torso, head, arms, tails, pig, tuft, ears };
}

// ---------- motion ----------
const CHEER = 0.7, Q = new THREE.Quaternion(), Zp = V(0, 0, 1);
function motion(kart, { R, P, flag, f2, f3 }) {
  let t = Math.random() * 20, blink = 1.5 + Math.random() * 2, cheerT = 0, waveT = 1.2, lean = 0, lag = 0, up = 0, look = 0, near = 1, face = -1, happyT = 0;
  const setFace = k => { if (P && k !== face) { face = k; P.face.geometry = P.faces[k]; } };
  if (P) { P.faces = [0, 1, 2, 3].map(faceOf); P.head.rotation.order = 'YXZ'; }
  const aim = (b, x, y, z) => { const d = V(x, y, z).sub(b.position), l = d.length(); b.quaternion.copy(Q.setFromUnitVectors(Zp, d.divideScalar(l))); b.scale.z = l / 0.98; };
  // state: { turn: -1..1 (+ = left), speed, steer, wave: true on the title and in the garage, look: where to look (angle), calm }
  function animate(dt, { turn: tn = 0, speed = 0, steer = 0, wave = false, look: lk = null, calm = false } = {}) {
    t += dt; const go = min(1, speed / 20);
    lean = damp(lean, calm ? 0 : tn, 8, dt); lag = damp(lag, tn, 3.5, dt);
    // squash into the turn; the wheels and the shadow stay on the road
    const sq = abs(lean); kart.tilt.scale.set(1 + sq * 0.03, 1 - sq * 0.05, 1);
    const sw = calm ? 0.35 : 1, sp = calm ? 1.3 : 2 + go * 7;
    // flag and scarf stream back when driving and swing behind a turn
    flag.rotation.x = -go * 0.10 * sw; flag.rotation.z = lag * 0.10 * sw;
    kart.flag.rotation.set(0, mix(-0.35, -0.75, go) + sin(t * sp) * 0.16 * sw, 0); f2.rotation.y = sin(t * sp - 1.1) * 0.34 * sw; f3.rotation.y = sin(t * sp - 2.2) * 0.42 * sw;
    if (R.flame) { const k = calm ? 1 : 0.92 + 0.12 * sin(t * 31) + 0.08 * sin(t * 47); R.flame.scale.set(1, 1, (0.55 + go * 0.6) * k); }
    if (!P) return;
    P.tails.forEach((b, i) => {
      const d = mix(-1.05, -0.12, go);                                              // hangs at rest, flies at speed
      b[0].rotation.x = d + sin(t * sp + i) * 0.10 * sw; b[0].rotation.y = 0.05 + i * 0.4 - lag * 0.6;
      b[1].rotation.x = sin(t * sp - 1.2 + i) * 0.26 * sw * (0.4 + go * 0.6); b[2].rotation.x = sin(t * sp - 2.4 + i) * 0.34 * sw * (0.4 + go * 0.6); b[1].rotation.y = b[2].rotation.y = -lag * 0.25;
    });
    P.pig.forEach(([a, b], i) => { const s = i ? 1 : -1, w = sin(t * (calm ? 1.2 : 1.8 + go * 6) + i * 0.6) * (calm ? 0.04 : 0.05 + go * 0.07); a.rotation.z = -lag * 0.35 + s * (0.04 + go * 0.18) + w; a.rotation.x = go * 0.22 * sw; b.rotation.z = -lag * 0.45 + w * 1.6; });
    P.ears.forEach(([a, b], i) => { const s = i ? 1 : -1; a.rotation.z = -s * 0.10 + lag * 0.16; b.rotation.z = lag * 0.30 + sin(t * (1.7 + go * 5) + i) * 0.06 * sw; b.rotation.x = -go * 0.25 * sw; });
    if (P.tuft) { P.tuft.rotation.z = lag * 0.25 + sin(t * sp * 0.8) * 0.05 * sw; P.tuft.rotation.x = -go * 0.18 * sw; }

    // cheer: a quick look back over the shoulder with one arm up
    let ch = 0; if (cheerT > 0) { cheerT -= dt; const q = CHEER - cheerT; ch = calm ? 0 : step(0, 0.14, q) * (1 - step(CHEER - 0.16, CHEER, q)); } if (happyT > 0) happyT -= dt;
    // wave: about two seconds, then a rest
    if (wave && !calm) { waveT -= dt; if (waveT < -2.2) waveT = 2.2 + Math.random() * 2; } else waveT = 1.2;
    const wv = wave && !calm && waveT < 0 ? step(0, 0.3, -waveT) * (1 - step(1.9, 2.2, -waveT)) : 0;
    const back = lk === null ? 1 : 0;                                             // the child is in front (finish scene): no look back, both arms up instead
    up = max(ch, wv); if (wv === 0) near = ch > 0 || look >= 0 ? 1 : -1; look = damp(look, lk === null ? 0 : clamp(lk, -1.15, 1.15), 4, dt);
    const br = sin(t * 2.2) * sw;
    P.torso.rotation.set(-go * 0.03, ch * 0.75 * back + look * 0.18, -lean * 0.16 - wv * 0.05); P.torso.scale.set(1 - br * 0.006, 1 + br * 0.012, 1);
    P.head.rotation.set(sin(t * 1.3) * 0.025 * sw - ch * 0.20 - wv * 0.04, lean * 0.42 + look * 0.8 + ch * 1.75 * back, -lean * 0.12 + sin(t * 0.9) * 0.03 * sw + wv * 0.13 - ch * 0.10);
    // hands: both on the wheel, which turns under them; the right one goes up to wave
    const a = steer * 0.55, hy = 0.62, hz = 0.90;
    for (const b of P.arms) {
      const s = b.userData.s, x = s * 0.35 * cos(a), y = hy + s * 0.27 * sin(a); let T = [x, y, hz];
      if ((s === near || ch > wv && !back) && up > 0) { const T2 = ch > wv ? back ? [1.25, 1.5, 0.7] : [s * (0.98 + sin(t * 16) * 0.10), 1.72, 0.35] : [s * (1.34 + sin(t * 9) * 0.16), 1.28, 0.15]; T = T.map((v, i) => mix(v, T2[i], up)); }
      aim(b, ...T);
    }
    blink -= dt; if (blink < 0) blink = 2 + Math.random() * 3;
    setFace(happyT > 0 || wv > 0.5 ? 3 : blink < 0.05 || blink > 0 && blink < 0.17 && blink > 0.12 ? 1 : blink < 0.12 ? 2 : 0);
  }
  return { animate, cheer() { cheerT = CHEER; happyT = CHEER + 0.25; }, setFace, bones: P };
}
const FACE_K = [];
function faceOf(k) { if (FACE_K[k]) return FACE_K[k]; const a = faceGeo(), g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'uv']) g.setAttribute(n, a.attributes[n]); g.setIndex(a.index); g.setDrawRange(k * a.userData.n, a.userData.n); g.boundingSphere = new THREE.Sphere(V(0, 0, 0), 1.3); g.userData.shared = true; return FACE_K[k] = g; }
