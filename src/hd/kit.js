// Shared helpers for the "HD" animals: smooth sculpted shapes, painted vertex colours and soft fur materials.
// Everything is built in code (no model files), so it stays fully offline like the rest of the game.
import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Seamless geometry: merge the UV seam so normals are smooth everywhere after we deform it.
export function clean(geo) {
  geo.deleteAttribute('uv'); geo.deleteAttribute('normal');
  const g = mergeVertices(geo, 1e-4); g.computeVertexNormals(); return g;
}
export function ball(w = 40, h = 28) { return clean(new THREE.SphereGeometry(1, w, h)); }

// Move every vertex with fn(v) then recompute smooth normals.
export function deform(geo, fn) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); fn(v); p.setXYZ(i, v.x, v.y, v.z); }
  p.needsUpdate = true; geo.computeVertexNormals(); return geo;
}
// Paint per-vertex colours with fn(position, normal, outColor).
export function paint(geo, fn) {
  const p = geo.attributes.position, n = geo.attributes.normal, out = new Float32Array(p.count * 3);
  const v = new THREE.Vector3(), nn = new THREE.Vector3(), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); nn.fromBufferAttribute(n, i); fn(v, nn, c); c.toArray(out, i * 3); }
  geo.setAttribute('color', new THREE.BufferAttribute(out, 3)); return geo;
}
// A smooth body of revolution around Y from control points [[radius, y], ...] (bottom to top).
export function lathe(ctrl, seg = 24, steps = 28) {
  const pts = new THREE.SplineCurve(ctrl.map(([r, y]) => new THREE.Vector2(r, y))).getPoints(steps);
  pts.forEach(p => { p.x = Math.max(0, p.x); });
  return clean(new THREE.LatheGeometry(pts, seg));
}
// Ellipsoid with radii (rx, ry, rz), optionally deformed; a fresh geometry each call.
export function ellipsoid(rx, ry, rz, fn, w = 40, h = 28) {
  return deform(ball(w, h), v => { v.x *= rx; v.y *= ry; v.z *= rz; if (fn) fn(v); });
}
// Point on an ellipsoid's surface in direction d (used to stick eyes, dots, tufts onto shapes).
export function onSurface(center, radii, dir) {
  const d = dir.clone().normalize();
  return new THREE.Vector3(center.x + d.x * radii.x, center.y + d.y * radii.y, center.z + d.z * radii.z);
}

export const col = c => new THREE.Color(c);
export const mix = (a, b, t, out = new THREE.Color()) => out.copy(a).lerp(b, clamp(t, 0, 1));

// ---- materials ----
const CACHE = new Map();
function cached(key, make) { let m = CACHE.get(key); if (!m) { m = make(); CACHE.set(key, m); } return m; }
// Soft fur: vertex coloured, rough, with a velvety sheen at grazing angles.
export function fur(sheen = 0xfff0cc, rough = 0.82) {
  return cached('fur' + sheen + rough, () => new THREE.MeshPhysicalMaterial({
    vertexColors: true, roughness: rough, metalness: 0, sheen: 0.45, sheenRoughness: 0.55, sheenColor: col(sheen).multiplyScalar(0.6), envMapIntensity: 0.5,
  }));
}
export function solid(color, rough = 0.7) {
  return cached('solid' + color + rough, () => new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0 }));
}
// Wet / glossy bits: eyes, nose.
export function gloss(color, rough = 0.25) {
  return cached('gloss' + color + rough, () => new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.2 }));
}
export function glow(color) { return cached('glow' + color, () => new THREE.MeshBasicMaterial({ color, toneMapped: false })); }

export function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}
export function group(parent, x = 0, y = 0, z = 0) { const g = new THREE.Group(); g.position.set(x, y, z); if (parent) parent.add(g); return g; }

// A tapered, bent tuft of fur (for manes, tail tips, cheeks). Base at y = 0, tip at y = len.
export function tuftGeometry(len = 0.8, width = 0.17, bend = 0.3) {
  const g = lathe([[0, 0], [width * 0.85, len * 0.08], [width, len * 0.3], [width * 0.8, len * 0.62], [width * 0.4, len * 0.88], [0, len]], 12, 16);
  deform(g, v => { const t = v.y / len; v.x += bend * t * t * len; v.z *= 0.7; });
  return paint(g, (v, n, c) => { const t = v.y / len; c.setScalar(0.6 + 0.75 * smooth(0, 1, t)); });
}

// Big cartoon eye that can blink (scale.y) and look around (pupil group).
export function makeEye(parent, pos, dir, r = 0.2, iris = 0xc77a1c) {
  const g = group(parent, pos.x, pos.y, pos.z);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), dir.clone().normalize());
  const lid = group(g); // blink scales this
  add(lid, ellipsoid(r, r * 1.12, r * 0.6), gloss(0xfffdf6, 0.2));
  const look = group(lid);
  add(look, ellipsoid(r * 0.8, r * 0.88, r * 0.34), gloss(iris, 0.3), 0, -r * 0.06, r * 0.27);
  add(look, ellipsoid(r * 0.55, r * 0.64, r * 0.25), gloss(0x120a06, 0.2), 0, -r * 0.06, r * 0.39);
  add(look, ellipsoid(r * 0.2, r * 0.2, r * 0.08), glow(0xffffff), r * 0.26, r * 0.24, r * 0.6).castShadow = false;
  add(look, ellipsoid(r * 0.08, r * 0.08, r * 0.05), glow(0xffffff), -r * 0.2, -r * 0.24, r * 0.52).castShadow = false;
  return { g, lid, look };
}
