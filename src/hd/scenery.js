// HD scenery for LearningKart: painted sky with sun glow, rolling meadow with colour patches,
// wind-blown instanced grass, flowers, butterflies, acacia trees, rocks, drifting clouds and a race track.
// Built entirely in code. Call scenery.update(t, dt) every frame.
import * as THREE from 'three';
import { TAU, smooth, clamp, clean, deform, paint, ellipsoid, lathe, col, mix, add, group, solid } from './kit.js';
import { sculpt, sdEllipsoid, sdBox, smin } from './sdf.js';
import { furMaterial, addFur } from './fur.js';

const rng = seed => { let a = seed | 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const noise = (x, z) => Math.sin(x * 0.11 + Math.sin(z * 0.07) * 2) * 0.5 + Math.sin(z * 0.13 + x * 0.05) * 0.35 + Math.sin((x + z) * 0.31) * 0.15;

export const SUN_DIR = new THREE.Vector3(0.6, 0.42, 0.55).normalize();
const HORIZON = col(0xd8ecf5);

export function setupLights(scene, renderer) {
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  scene.fog = new THREE.Fog(HORIZON, 70, 220);
  scene.add(new THREE.HemisphereLight(0xb5dcff, 0x8a7a3a, 0.8));
  const sun = new THREE.DirectionalLight(0xffd49a, 3.4);
  sun.position.copy(SUN_DIR).multiplyScalar(30);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: 1, far: 80 });
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4;
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0xffe2b0, 1.6); rim.position.set(-10, 7, -14); scene.add(rim);
  return { sun, rim };
}

function sky(scene) {
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: col(0x1f78d6) }, mid: { value: col(0x5fb0ee) }, hor: { value: HORIZON }, sun: { value: SUN_DIR } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position.z = gl_Position.w; }',
    fragmentShader: `uniform vec3 top, mid, hor, sun; varying vec3 vD;
      void main(){ float h = vD.y; vec3 c = mix(hor, mid, smoothstep(0.0, 0.25, h)); c = mix(c, top, smoothstep(0.25, 0.9, h));
        float s = max(dot(normalize(vD), sun), 0.0); c += vec3(1.0,0.93,0.75) * (pow(s, 400.0) * 2.0 + pow(s, 12.0) * 0.35);
        gl_FragColor = vec4(c, 1.0); }`,
  });
  const m = new THREE.Mesh(new THREE.SphereGeometry(400, 32, 16), mat); m.renderOrder = -1; m.frustumCulled = false; scene.add(m);
}

// The race track: a smooth asphalt ribbon with red/white kerbs and a dashed centre line.
function track(scene, curve) {
  const N = 220, W = 3.6, K = 0.7, root = group(scene);
  const strip = (a, b, y, colorAt) => {
    const pos = [], cols = [], idx = [], c = new THREE.Color();
    for (let i = 0; i <= N; i++) {
      const u = i / N, p = curve.getPointAt(u), t = curve.getTangentAt(u), s = new THREE.Vector3(-t.z, 0, t.x).normalize();
      for (const o of [a, b]) { pos.push(p.x + s.x * o, y, p.z + s.z * o); colorAt(i, o, c); cols.push(c.r, c.g, c.b); }
      if (i < N) { const k = i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; root.add(m); return m;
  };
  const asphalt = col(0x5b6170), asphalt2 = col(0x6a7080);
  strip(-W, W, 0.03, (i, o, c) => c.copy(asphalt).lerp(asphalt2, (Math.sin(i * 1.7) * 0.5 + 0.5) * 0.15));
  for (const sgn of [-1, 1]) strip(sgn * W, sgn * (W + K), 0.05, (i, o, c) => c.set(((i / 6) | 0) % 2 ? 0xffffff : 0xe63946));
  // dashed centre line
  const dash = new THREE.InstancedMesh(new THREE.BoxGeometry(0.18, 0.02, 1.1), solid(0xfff7d6, 0.6), 60);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion();
  for (let i = 0; i < 60; i++) {
    const u = (i + 0.5) / 60, p = curve.getPointAt(u), t = curve.getTangentAt(u);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.atan2(t.x, t.z)); m4.compose(p.setY(0.05), q, new THREE.Vector3(1, 1, 1)); dash.setMatrixAt(i, m4);
  }
  dash.receiveShadow = true; root.add(dash);
  return root;
}

function distToCurve(pts, x, z) { let d = 1e9; for (const p of pts) d = Math.min(d, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(d); }

function ground(scene) {
  const g = new THREE.PlaneGeometry(320, 320, 160, 160); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), r = Math.hypot(x, z); p.setY(i, smooth(30, 90, r) * (noise(x, z) * 4 + 3)); }
  g.computeVertexNormals();
  const a = col(0x3f8f2a), b = col(0x7cbf3c), dry = col(0xb9a84a);
  paint(g, (v, n, c) => { const k = noise(v.x * 1.7, v.z * 1.7); mix(a, b, k * 0.5 + 0.5, c); c.lerp(dry, smooth(0.45, 0.9, noise(v.z * 0.8 + 40, v.x * 0.8)) * 0.5); });
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 })); m.receiveShadow = true; scene.add(m);
}

function grass(scene, U, avoid, count = 7000) {
  // a curved blade with 4 rows, dark at the root and sunlit at the tip
  const pos = [], cols = [], idx = [], H = 1, rows = 4;
  for (let r = 0; r <= rows; r++) {
    const t = r / rows, w = 0.055 * (1 - t * 0.9), z = t * t * 0.15;
    pos.push(-w, t * H, z, w, t * H, z);
    const c = mix(col(0x2f7a2a), col(0xc8e870), t); cols.push(c.r, c.g, c.b, c.r, c.g, c.b);
    if (r < rows) { const k = r * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); g.setIndex(idx); g.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uTime = U.time;
    s.vertexShader = 'uniform float uTime;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec4 ip = instanceMatrix[3];
      float gust = sin(uTime * 0.9 + ip.x * 0.08) * 0.5 + 0.5;
      float w = sin(uTime * 2.1 + ip.x * 0.45 + ip.z * 0.3) * (0.18 + gust * 0.25) + gust * 0.25;
      transformed.x += w * position.y * position.y;
      transformed.z += sin(uTime * 1.6 + ip.z * 0.5) * 0.07 * position.y * position.y;`);
    // fake soft normal so blades shade like a lawn, not like paper
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n objectNormal = normalize(vec3(0.0, 1.0, 0.3));');
  };
  const im = new THREE.InstancedMesh(g, mat, count); im.receiveShadow = true;
  const r = rng(11), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3(), c = new THREE.Color();
  let k = 0;
  for (let i = 0; i < count * 3 && k < count; i++) {
    const a = r() * TAU, d = 2.2 + Math.pow(r(), 0.7) * 38, x = Math.cos(a) * d, z = Math.sin(a) * d;
    if (avoid(x, z)) continue;
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * TAU);
    const h = (0.3 + r() * 0.45 + (noise(x * 2, z * 2) * 0.5 + 0.5) * 0.35) * (0.6 + 0.4 * smooth(2, 9, Math.hypot(x, z)));
    s.set(1 + r() * 0.6, h, 1); m4.compose(p.set(x, 0, z), q, s); im.setMatrixAt(k, m4);
    im.setColorAt(k, c.setHSL(0.22 + r() * 0.06, 0.55, 0.45 + r() * 0.15).multiplyScalar(1.6)); k++;
  }
  im.count = k; scene.add(im);
}

function flowers(scene, avoid, count = 420) {
  const r = rng(5), head = new THREE.InstancedMesh(clean(new THREE.IcosahedronGeometry(0.13, 1)), new THREE.MeshStandardMaterial({ roughness: 0.6 }), count);
  const stem = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.015, 0.02, 1, 4), solid(0x3f8a32, 0.8), count);
  const COLS = [0xff6fa8, 0xffd23f, 0xffffff, 0xb983ff, 0xff8c42].map(col);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let k = 0;
  for (let i = 0; i < count * 4 && k < count; i++) {
    // flowers grow in little clumps
    const ca = (i >> 3) * 2.4, cd = 3 + ((i >> 3) * 1.37 % 22), x = Math.cos(ca) * cd + (r() - 0.5) * 2.2, z = Math.sin(ca) * cd + (r() - 0.5) * 2.2;
    if (avoid(x, z)) continue;
    const h = 0.35 + r() * 0.35;
    m4.compose(p.set(x, h, z), q.identity(), s.set(1, 0.55, 1)); head.setMatrixAt(k, m4); head.setColorAt(k, COLS[(i >> 3) % COLS.length]);
    m4.compose(p.set(x, h / 2, z), q, s.set(1, h, 1)); stem.setMatrixAt(k, m4); k++;
  }
  head.count = stem.count = k; head.castShadow = true; scene.add(head, stem);
}

function acacia(parent, x, z, s, r) {
  const g = group(parent, x, 0, z); g.scale.setScalar(s); g.rotation.y = r() * TAU;
  const trunkCurve = new THREE.CatmullRomCurve3([[0, 0, 0], [0.3, 2, 0.1], [-0.2, 4, 0], [0.4, 5.6, 0.2]].map(a => new THREE.Vector3(...a)));
  const bark = new THREE.MeshStandardMaterial({ color: 0x7a5234, roughness: 1 });
  const trunk = add(g, new THREE.TubeGeometry(trunkCurve, 20, 0.28, 8), bark);
  for (const [dx, dz] of [[1.8, 0.6], [-1.6, -0.4]]) add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.1, 3.8, 0], [dx * 0.5, 4.8, dz * 0.5], [dx, 5.7, dz]].map(a => new THREE.Vector3(...a))), 10, 0.14, 6), bark);
  const leafA = col(0x3e8f3a), leafB = col(0x8cc84b);
  for (const [cx, cy, cz, rx] of [[0.3, 6.1, 0.2, 3.2], [1.9, 5.9, 0.7, 1.9], [-1.6, 5.9, -0.4, 1.9], [0.2, 6.7, 0, 2.2]]) {
    const geo = ellipsoid(rx, 0.75, rx * 0.85, v => { v.y += Math.sin(v.x * 3) * 0.08 + Math.cos(v.z * 2.5) * 0.08; if (v.y < 0) v.y *= 0.5; }, 24, 14);
    paint(geo, (v, n, c) => mix(leafA, leafB, smooth(-0.4, 0.9, n.y), c));
    add(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), cx, cy, cz);
  }
  return g;
}
// Round storybook tree: curvy trunk and a lumpy canopy covered in leaf "fur".
let LEAF = null, CANOPY = null, HEDGE = null;
function leafMat() { return LEAF || (LEAF = furMaterial({ shells: 9, length: 0.42, density: 4.2, droop: 0.15, clump: 0.9, tip: 1.45, root: 0.45, rough: 0.8, wind: 0.6 })); }
function roundTree(parent, x, z, s, r) {
  const g = group(parent, x, 0, z); g.scale.setScalar(s); g.rotation.y = r() * TAU;
  const bark = new THREE.MeshStandardMaterial({ color: 0x6b4a2e, roughness: 1 });
  add(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0, 0], [0.25, 1.6, 0.1], [-0.1, 3.2, 0]].map(a => new THREE.Vector3(...a))), 16, 0.3, 8), bark);
  if (!CANOPY) {
    CANOPY = sculpt(p => { let d = sdEllipsoid(p, [0, 0, 0], [2.2, 1.9, 2.2]); for (const [cx, cy, cz, rr] of [[1.4, 0.5, 0.3, 1.2], [-1.3, 0.3, -0.5, 1.3], [0.2, 1.2, -1.1, 1.1], [-0.3, -0.7, 1.4, 1.1], [0.6, 1.5, 0.9, 0.9]]) d = smin(d, sdEllipsoid(p, [cx, cy, cz], [rr, rr, rr]), 0.6); return d; }, [0, 0.3, 0], 3.4, 30);
    paint(CANOPY, (v, n, c) => mix(col(0x2e7a2c), col(0x9ed04c), smooth(-0.6, 0.9, n.y * 0.7 + n.x * 0.3), c));
  }
  addFur(add(g, CANOPY, null, 0, 4.6, 0), leafMat());
  return g;
}
function hedges(scene, curve) {
  if (!HEDGE) { HEDGE = sculpt(p => sdBox(p, [0, 0.75, 0], [0.75, 0.75, 1.6], 0.45), [0, 0.75, 0], 1.9, 30); paint(HEDGE, (v, n, c) => mix(col(0x2f7a2e), col(0x8cc84a), smooth(-0.5, 1, n.y * 0.8 + 0.2), c)); }
  const m = leafMat(), root = group(scene);
  for (let i = 0; i < 46; i++) {
    const u = i / 46, p = curve.getPointAt(u), t = curve.getTangentAt(u), sd = new THREE.Vector3(-t.z, 0, t.x).normalize();
    const h = add(root, HEDGE, null, p.x - sd.x * 6.3, 0, p.z - sd.z * 6.3); h.rotation.y = Math.atan2(t.x, t.z); h.scale.set(1, 1, 1.05);
    addFur(h, m);
  }
}
function bush(parent, x, z, s, r) {
  const g = group(parent, x, 0, z); g.scale.setScalar(s);
  const a = col(0x3d8b37), b = col(0x9bd35a);
  for (let i = 0; i < 4; i++) {
    const geo = paint(ellipsoid(0.9, 0.75, 0.9, null, 20, 12), (v, n, c) => mix(a, b, smooth(-0.5, 1, n.y), c));
    add(g, geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95 }), (r() - 0.5) * 1.3, 0.55 + r() * 0.3, (r() - 0.5) * 1.3).scale.setScalar(0.7 + r() * 0.5);
  }
}
function rock(parent, x, z, s, r) {
  const geo = deform(clean(new THREE.IcosahedronGeometry(1, 2)), v => { v.multiplyScalar(1 + (r() - 0.5) * 0.25); v.y *= 0.6; });
  const m = add(parent, paint(geo, (v, n, c) => mix(col(0x9c8f80), col(0xd8cdb8), smooth(-0.3, 1, n.y), c)), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: true }), x, 0.2 * s, z);
  m.scale.setScalar(s); m.rotation.y = r() * TAU;
}

function clouds(scene, r) {
  const list = [], mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, emissive: 0xdfefff, emissiveIntensity: 0.35, fog: false });
  for (let i = 0; i < 9; i++) {
    const g = group(scene, (r() - 0.5) * 220, 30 + r() * 25, -60 - r() * 80);
    for (let j = 0; j < 6; j++) {
      const m = new THREE.Mesh(ellipsoid(1, 0.8, 1, null, 16, 10), mat);
      m.position.set((j - 2.5) * 3 + (r() - 0.5) * 2, Math.sin(j / 5 * Math.PI) * 2.2, (r() - 0.5) * 3);
      m.scale.setScalar(3 + Math.sin(j / 5 * Math.PI) * 2.5 + r()); g.add(m);
    }
    g.scale.setScalar(0.8 + r() * 0.8); list.push(g);
  }
  return list;
}

function butterflies(scene, count = 7) {
  const r = rng(3), list = [];
  const wingShape = new THREE.Shape(); wingShape.moveTo(0, 0); wingShape.bezierCurveTo(0.25, 0.35, 0.5, 0.2, 0.42, -0.02); wingShape.bezierCurveTo(0.4, -0.25, 0.15, -0.3, 0, 0);
  const wg = new THREE.ShapeGeometry(wingShape, 8); wg.rotateX(-Math.PI / 2);
  const COLS = [0xff9f1c, 0x4cc9f0, 0xf72585, 0xffd60a, 0x9b5de5];
  for (let i = 0; i < count; i++) {
    const g = group(scene), mat = new THREE.MeshStandardMaterial({ color: COLS[i % COLS.length], side: THREE.DoubleSide, roughness: 0.5, emissive: COLS[i % COLS.length], emissiveIntensity: 0.15 });
    const L = new THREE.Mesh(wg, mat), R = new THREE.Mesh(wg, mat); R.scale.x = -1; L.castShadow = R.castShadow = true;
    const wl = group(g), wr = group(g); wl.add(L); wr.add(R);
    add(g, ellipsoid(0.03, 0.03, 0.16, null, 8, 6), solid(0x2b2118));
    g.scale.setScalar(0.9);
    list.push({ g, wl, wr, a: r() * TAU, rad: 2.5 + r() * 5, h: 0.8 + r() * 1.2, sp: 0.25 + r() * 0.25, cx: (r() - 0.5) * 10, cz: 2 + r() * 6 });
  }
  return list;
}

export function buildScenery(scene, opts = {}) {
  const U = { time: { value: 0 } };
  sky(scene); ground(scene);
  const curve = new THREE.CatmullRomCurve3([[-70, 0, -2], [-30, 0, -9], [-8, 0, -8.5], [12, 0, -7], [35, 0, -14], [70, 0, -10]].map(a => new THREE.Vector3(...a)));
  track(scene, curve);
  const pts = curve.getSpacedPoints(200);
  const clear = opts.clear ?? 2.3;
  const avoid = (x, z) => distToCurve(pts, x, z) < 5 || Math.hypot(x, z) < clear;
  grass(scene, U, avoid); flowers(scene, avoid);
  const r = rng(21), props = group(scene);
  for (const [x, z, s] of [[-46, -34, 1.3], [44, -40, 1.1]]) acacia(props, x, z, s, r);
  for (const [x, z, s] of [[-17, -19, 1.1], [-6, -22, 1.3], [9, -21, 1.15], [22, -26, 1.3], [-30, -18, 1.2], [36, -24, 1.0], [-16, 16, 0.9], [18, 14, 1.0]]) roundTree(props, x, z, s, r);
  hedges(scene, curve);
  for (const [x, z, s] of [[-9, 4, 1], [8.5, 3, 0.9], [-15, 12, 1.3], [16, 10, 1.1], [-6, -18, 1.2], [5, -17, 1], [24, -4, 1.2], [-26, 2, 1.4]]) bush(props, x, z, s, r);
  for (const [x, z, s] of [[-5.5, 2.2, 0.7], [6, 5.5, 0.55], [-12, 7, 1.2], [11, -2.5, 0.8], [-3, -15, 1.1]]) rock(props, x, z, s, r);
  const cl = clouds(scene, r), bf = butterflies(scene);
  return {
    curve, uniforms: U,
    update(t, dt) {
      U.time.value = t;
      for (const c of cl) { c.position.x += dt * 1.2; if (c.position.x > 130) c.position.x = -130; }
      for (const b of bf) {
        const a = b.a + t * b.sp;
        b.g.position.set(b.cx + Math.cos(a) * b.rad, b.h + Math.sin(t * 2.3 + b.a) * 0.35, b.cz + Math.sin(a * 1.3) * b.rad * 0.6);
        b.g.rotation.y = -a + Math.PI;
        const f = Math.sin(t * 22 + b.a) * 0.9; b.wl.rotation.z = f; b.wr.rotation.z = -f;
      }
    },
  };
}
