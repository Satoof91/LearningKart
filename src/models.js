// The cartoon animals made in Blender (tools/models/toon), bundled into index.html as base64 by build.js:
// window.LK_MODELS[id] = packed parts (see pack.mjs), window.LK_MODEL_TEX[id] = painted texture (webp).
// Parts: body, head, tail, ear_l/r, wing_l/r, trunk, eye_l/r; each one turns around its own origin. They face +Z and
// stand on y = 0. Everything on screen shares one geometry and one texture per animal.
import * as THREE from 'three';
import { Animal, setModelFactory } from './animals.js';
import { cel, outline } from './toon.js';

const TPL = new Map();
// how tall each friend is in the game (the models are all drawn at the same size)
const TALL = { giraffe: 6, elephant: 5.4, camel: 5.2, horse: 5, llama: 5, reindeer: 5, deer: 4.9, kangaroo: 4.9, rhino: 4.8, bear: 4.8, lion: 4.7, gazelle: 4.6, tiger: 4.5, wolf: 4.4, peacock: 4.4, goat: 4.2, chimp: 4.2, crocodile: 4.2, fox: 4.1, monkey: 4.1, sheep: 4, turtle: 3.7, falcon: 3.6, hoopoe: 3.8, duck: 3.3, frog: 3.3, dove: 3.2, sparrow: 3.1, unicorn: 5.3, zebra: 5, ox: 4.9, yak: 4.9, jaguar: 4.4, vulture: 4.1, dog: 4, pig: 4, iguana: 3.9, cat: 3.8, owl: 3.7, hen: 3.6, quail: 3.5, newt: 3.4 };
const KIND = { duck: 'bird', sparrow: 'bird', dove: 'bird', falcon: 'bird', hoopoe: 'bird', peacock: 'bird', owl: 'bird', quail: 'bird', vulture: 'bird', hen: 'bird', frog: 'hopper', kangaroo: 'hopper' };

function bytes(b64) { const s = atob(b64), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }
function parse(buf) {
  const n = new DataView(buf).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))); let o = 4 + n;
  const take = (T, c) => { const a = new T(buf, o, c); o += Math.ceil(a.byteLength / 4) * 4; return a; };
  for (const p of h.parts) {
    const P = take(Int16Array, p.v * 3), N = take(Int8Array, p.v * 3), U = take(Uint16Array, p.v * 2), I = take(Uint16Array, p.i), pos = new Float32Array(P.length), k = p.s / 32767;
    for (let i = 0; i < P.length; i++) pos[i] = P[i] * k;
    const nor = new Float32Array(N.length); for (let i = 0; i < N.length; i++) nor[i] = N[i] / 127;
    const g = p.geo = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingSphere(); g.userData.shared = true;
  }
  return h;
}
export const modelIds = () => [...TPL.keys()];

export async function preloadModels() {
  const src = (typeof window !== 'undefined' && window.LK_MODELS) || {}, tex = (typeof window !== 'undefined' && window.LK_MODEL_TEX) || {};
  const small = navigator.deviceMemory && navigator.deviceMemory <= 2;       // weak phones: half-size paint
  await Promise.all(Object.keys(src).map(async id => {
    try {
      let img = new Image(); img.src = 'data:image/webp;base64,' + tex[id];
      await new Promise((ok, no) => { img.onload = ok; img.onerror = no; });
      if (small) { const c = document.createElement('canvas'); c.width = c.height = 512; c.getContext('2d').drawImage(img, 0, 0, 512, 512); img = c; }
      const t = new THREE.Texture(img); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
      TPL.set(id, { b64: src[id], t });
    } catch (e) { console.warn('animal model failed, using the built-in one:', id, e); }
  }));
  setModelFactory(id => (TPL.has(id) ? build(id) : null));
  return TPL.size;
}

function build(id) {
  const e = TPL.get(id);
  if (!e.h) { e.h = parse(bytes(e.b64)); e.b64 = null; }                       // unpacked when first needed
  const h = e.h, a = new Animal(id), k = (TALL[id] || 4.3) / h.height, s = new THREE.Group(), at = { '': s };
  const paint = cel(0xffffff, { map: e.t, own: true, shade: h.shade });
  s.scale.setScalar(k); a.inner.add(s);
  for (const p of h.parts) {
    const m = new THREE.Mesh(p.geo, /^eye/.test(p.name) ? e.eye || (e.eye = new THREE.MeshBasicMaterial({ map: e.t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 })) : paint); m.name = p.name; m.position.fromArray(p.pos); m.castShadow = !/^eye/.test(p.name);
    if (/^eye/.test(p.name)) m.position.z += 0.05;
    if (!/^eye/.test(p.name)) outline(m, 0.02, 0.06);
    (at[p.parent] || s).add(m); at[p.name] = m;
  }
  a.body = at.body; a.head = at.head; a.tail = at.tail || null; a.trunk = at.trunk || null;
  a.ears = [at.ear_l, at.ear_r].filter(Boolean); a.wings = [at.wing_l, at.wing_r].filter(Boolean); a.eyes = [at.eye_l, at.eye_r].filter(Boolean);
  a.kind = KIND[id] || 'quad'; a.height = TALL[id] || 4.3; a.headY = a.head.position.y; a.fromModel = true; a.update = move;
  return a;
}

// Cartoon motion: breathing, looking around, blinking, ear flicks and tail wags at rest; bouncy squash-and-stretch hops when happy.
function move(t, mode = 'idle', dt = 0.016) {
  const p = t + this.phase, sin = Math.sin, id = this.id;
  const m = this.mix = (this.mix || 0) + ((mode === 'happy' ? 1 : 0) - (this.mix || 0)) * Math.min(1, dt * 7), r = 1 - m;   // glide between the two moods
  this.blinkT -= dt; if (this.blinkT < 0) this.blinkT = 1.8 + Math.random() * 3.2;
  const blink = this.blinkT < 0.14 ? 0.1 + 0.9 * Math.abs(this.blinkT - 0.07) / 0.07 : 1;
  for (const e of this.eyes) e.scale.y = blink;
  const br = sin(p * 2.3);
  this.body.scale.set(1 - br * 0.008, 1 + br * 0.016, 1 - br * 0.008);
  this.head.position.y = this.headY + br * 0.03;
  this.head.rotation.set(r * sin(p * 1.1) * 0.05 + m * (-0.06 + sin(p * 9) * 0.07), r * sin(p * 0.6) * 0.32 + m * sin(p * 4.5) * 0.18, r * sin(p * 0.8 + 1) * 0.06 + m * sin(p * 4.5 + 0.8) * 0.13);
  if (this.tail) {
    if (id === 'peacock') { this.tail.rotation.z = sin(p * 1.2) * 0.03 + m * sin(p * 12) * 0.05; const f = 1 + m * 0.08 + sin(p * 1.2) * 0.01; this.tail.scale.set(f, f, 1); }
    else { this.tail.rotation.y = sin(p * (3 + 0 * m)) * 0.16 * r + m * sin(p * 13) * 0.32; this.tail.rotation.x = sin(p * 1.9) * 0.05; }
  }
  for (let i = 0; i < this.ears.length; i++) {
    const s = i ? -1 : 1, e = this.ears[i];
    if (id === 'elephant') e.rotation.y = s * (0.10 + sin(p * 1.6) * 0.14 * r + m * sin(p * 9) * 0.30);                                       // big slow fans
    else e.rotation.z = s * (Math.max(0, sin(p * 1.7 + i * 1.3) - 0.86) * sin(p * 26) * 1.4 * r + m * sin(p * 11 + i) * 0.10);
  }
  for (let i = 0; i < this.wings.length; i++) this.wings[i].rotation.z = (i ? -1 : 1) * (0.03 + Math.max(0, sin(p * 0.9) - 0.82) * Math.abs(sin(p * 16)) * 2.2 * r + m * (0.55 + sin(p * 20) * 0.5));
  if (this.trunk) this.trunk.rotation.set(r * sin(p * 1.3) * 0.06 - m * (0.35 + sin(p * 7) * 0.1), 0, sin(p * 0.9) * 0.07);
  // hops: up in an arc, long in the air, squashed on landing
  let q = (p * 1.65) % 1, y = Math.sin(Math.PI * q), land = Math.max(0, 1 - Math.min(q, 1 - q) * 7), hop = m;
  if (this.kind === 'hopper' && r > 0.5) { const w = (p * 0.42) % 1 * 3.2; if (w < 1) { q = w; y = Math.sin(Math.PI * q) * 0.6; land = Math.max(0, 1 - Math.min(q, 1 - q) * 7); hop = 1; } }
  const st = hop * (y * 0.05 - land * 0.10);
  this.inner.position.y = hop * y * this.height * 0.2; this.inner.scale.set(1 - st * 0.7, 1 + st, 1 - st * 0.7);
  this.inner.rotation.y = m * sin(p * 2.1) * 0.22;
  for (const x of this.extra) x.fn(p, mode === 'happy', x.obj);
}
