// Sculpt smooth organic shapes from signed distance functions (SDFs) and turn them into meshes.
// Blending parts with a smooth-min gives one seamless surface (no visible "ball joins").
import * as THREE from 'three';
import { MarchingCubes } from 'three/examples/jsm/objects/MarchingCubes.js';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

// --- primitives (p is a THREE.Vector3-like {x,y,z}) ---
export function sdEllipsoid(p, c, r) {
  const x = (p.x - c[0]), y = (p.y - c[1]), z = (p.z - c[2]);
  const k0 = Math.hypot(x / r[0], y / r[1], z / r[2]);
  const k1 = Math.hypot(x / (r[0] * r[0]), y / (r[1] * r[1]), z / (r[2] * r[2]));
  return k1 === 0 ? -Math.min(...r) : k0 * (k0 - 1) / k1;
}
export function sdSphere(p, c, r) { return Math.hypot(p.x - c[0], p.y - c[1], p.z - c[2]) - r; }
// Capsule from a to b whose radius goes from ra to rb (a "round cone").
export function sdCapsule(p, a, b, ra, rb = ra) {
  const px = p.x - a[0], py = p.y - a[1], pz = p.z - a[2];
  const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2];
  const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
  return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - (ra + (rb - ra) * h);
}
export function smin(a, b, k) { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; }
export function smax(a, b, k) { return -smin(-a, -b, k); }

const MC = new Map();
// Polygonise sdf(p) inside the box center ± half (a cube), at the given grid resolution.
export function sculpt(sdf, center, half, res = 64) {
  let mc = MC.get(res);
  if (!mc) { mc = new MarchingCubes(res, new THREE.MeshBasicMaterial(), false, false, 120000); MC.set(res, mc); }
  mc.reset(); mc.isolation = 0;
  const p = new THREE.Vector3(), hs = res / 2, f = mc.field;
  for (let z = 0; z < res; z++) for (let y = 0; y < res; y++) for (let x = 0; x < res; x++) {
    p.set(center[0] + (x - hs) / hs * half, center[1] + (y - hs) / hs * half, center[2] + (z - hs) / hs * half);
    f[z * res * res + y * res + x] = -sdf(p);
  }
  mc.update();
  const n = mc.count, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = center[0] + mc.positionArray[i * 3] * half;
    pos[i * 3 + 1] = center[1] + mc.positionArray[i * 3 + 1] * half;
    pos[i * 3 + 2] = center[2] + mc.positionArray[i * 3 + 2] * half;
  }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g = mergeVertices(g, half / res * 0.05);
  // smooth normals from the SDF gradient (nicer than face normals)
  const P = g.attributes.position, N = new Float32Array(P.count * 3), e = half / res * 0.5, q = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
    const nx = sdf(q.set(x + e, y, z)) - sdf(q.set(x - e, y, z));
    const ny = sdf(q.set(x, y + e, z)) - sdf(q.set(x, y - e, z));
    const nz = sdf(q.set(x, y, z + e)) - sdf(q.set(x, y, z - e));
    const l = Math.hypot(nx, ny, nz) || 1; N[i * 3] = nx / l; N[i * 3 + 1] = ny / l; N[i * 3 + 2] = nz / l;
  }
  g.setAttribute('normal', new THREE.BufferAttribute(N, 3));
  return g;
}
export function sdBox(p, c, b, r = 0) {
  const qx = Math.abs(p.x - c[0]) - b[0] + r, qy = Math.abs(p.y - c[1]) - b[1] + r, qz = Math.abs(p.z - c[2]) - b[2] + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, Math.max(qy, qz)), 0) - r;
}
