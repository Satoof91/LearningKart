// «حديقتي» / My zoo: a calm play place. The animals the child has met live here in eight small places; tap one and it
// says hello, give it a treat, throw the ball, blow bubbles, dance. No score, no clock, nothing can go wrong.
//  - its own scene with its own camera that only slides sideways, drawn by the game's renderer; all of it is thrown
//    away on leaving
//  - at most ten animals are in the scene (eight or six on weak phones): the ones who live where the child looks. Where
//    fewer than four live, the newest friends come along, so that the first friend is never out of sight
//  - animals of this language's road that are not met yet: a sleeping bush with a paw sign, which shows the way there
//  - a call and a name never sound together, and a second tap on the same animal only makes it hop again
import * as THREE from 'three';
import { makeRunner } from './models.js';
import { Batch, PROPS, Confetti, blobTex, rng } from './world.js';
import { buildSky, buildHills, buildClouds } from './sky.js';
import { LOOK } from './theme.js';
import { cel } from './toon.js';
import { canvasTexture, FONT } from './text.js';
import { medalURL } from './show.js';
import { KIT, MAPICON } from './mapart.js';
import { calmOn, STARTERS } from './parade.js';

const DAY = LOOK.meadow, HAZE = DAY.fog[0];                 // the zoo always stands in the meadow's light

const { P, F, L, O, I, at, INK } = KIT, $ = id => document.getElementById(id), TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const nap = ms => new Promise(r => setTimeout(r, ms)), pop = k => (k >= 1 ? 1 : 1 + 2.4 * Math.pow(k - 1, 3) + 1.4 * Math.pow(k - 1, 2));

// ---------- the places, in reading direction, and who lives there ----------
const W = 34;                                                     // width of one place
const PLACES = [
  { id: 'snow', who: ['reindeer', 'llama', 'goat', 'yak'] },
  { id: 'forest', who: ['fox', 'bear', 'wolf', 'deer', 'owl'] },
  { id: 'farm', who: ['horse', 'hen', 'sheep', 'dog', 'ox', 'cat', 'pig'] },
  { id: 'garden', who: ['peacock', 'sparrow', 'unicorn', 'dove', 'hoopoe', 'quail'] },
  { id: 'pond', who: ['duck', 'crocodile', 'turtle', 'frog', 'newt'] },
  { id: 'jungle', who: ['chimp', 'tiger', 'monkey', 'jaguar'] },
  { id: 'savanna', who: ['lion', 'giraffe', 'gazelle', 'elephant', 'rhino', 'zebra'] },
  { id: 'desert', who: ['camel', 'falcon', 'kangaroo', 'vulture', 'iguana'] }
];
const POND = PLACES.findIndex(p => p.id === 'pond'), LAKE = [0, -3.4, 11.5, 5.2];         // the water: x, z in its place, half width, half depth
const Z0 = -8, Z1 = 3.6;                                          // the animals' meadow: far and near edge
const PAL = [-1, 6.6, -8, 11.5, -13];                             // where friends who came along stand, from the middle of the picture
const BUBBLES = ['#ff4d6d', '#8a5cf6', '#f0701a', '#2f8fd6', '#1fa97c'];

// ---------- shapes of our own (world.js keeps its shapes to itself) ----------
const lathe = (pts, n) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
let GEO = null;
const geo = () => GEO || (GEO = {
  knoll: lathe([[1, 0], [0.93, 0.2], [0.76, 0.5], [0.5, 0.8], [0.22, 0.97], [0, 1]], 26), ball: new THREE.SphereGeometry(1, 16, 11), half: new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, Math.PI / 2),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14), cone: new THREE.ConeGeometry(1, 1, 12), box: new THREE.BoxGeometry(1, 1, 1), disc: new THREE.CircleGeometry(1, 18).rotateX(-Math.PI / 2),
  peak: lathe([[1, 0], [0.62, 0.4], [0.4, 0.66], [0.16, 0.93], [0, 1]], 9), mesa: lathe([[1, 0], [0.9, 0.14], [0.76, 0.3], [0.8, 0.5], [0.66, 0.62], [0.68, 0.94], [0.6, 1], [0, 1]], 13),
  leaf: (() => { const g = new THREE.SphereGeometry(1, 10, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setXYZ(i, x, p.getY(i) * 0.16 - x * x * 0.22, p.getZ(i) * 0.5 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, x), 2)), 0.3)); } g.computeVertexNormals(); return g; })(),
  barn: (() => { const s = new THREE.Shape(); [[-3.6, 0], [3.6, 0], [3.6, 3.9], [2.5, 6], [0, 7.3], [-2.5, 6], [-3.6, 3.9]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); return new THREE.ExtrudeGeometry(s, { depth: 5, bevelEnabled: false }).translate(0, 0, -2.5); })()
});
// the props' flat shadows are painted for grass: each place gives them the shade of its own ground
class Props extends Batch {
  constructor(shade) { super(); this.shade = shade; }
  dab(g, c, ...a) { super.dab(g, this.shade && (c === 0x6fbd4a || c === 0xd3a950 || c === 0xd8a95e || c === 0xc9d6ea) ? this.shade : c, ...a); }
}

// ---------- what stands in each place: x from its middle, z behind the meadow ----------
const row = (list, f) => list.forEach(a => f(...a));
const knoll = (b, x, z, w, h, c, rim) => { b.add(geo().knoll, c, x, -0.2, z, 0, x, 0, w, h, w * 0.55); if (rim) for (const [q, u, r] of [[-0.42, 0.62, 0.10], [0.1, 0.84, 0.12], [0.45, 0.5, 0.08]]) b.dab(geo().ball, rim, x + q * w, h * u, z + w * 0.55 * Math.sqrt(Math.max(0, 1 - q * q)) * (1 - u) * 0.95, -0.9, 0, 0, r * w, r * w * 0.36, 0.1); };
const FILL = {
  snow(b) {
    b.add(geo().peak, 0x93a9d6, -7, 0, -44, 0, 0.3, 0, 15, 17, 11); b.dab(geo().peak, 0xffffff, -7, 10.4, -43.8, 0, 0.3, 0, 6.6, 6.9, 5); b.add(geo().peak, 0xa9bce2, 9, 0, -48, 0, 1, 0, 14, 12.5, 10); b.dab(geo().peak, 0xffffff, 9, 7.6, -47.8, 0, 1, 0, 6.3, 5.2, 4.7);
    knoll(b, 0, -30, 13, 3.6, 0xe6f1ff); knoll(b, 13, -26, 9, 2.8, 0xf6fbff); b.far = true; row([[-13, -25, 1.25], [4, -27, 1.35], [15, -21, 1.15]], (x, z, s) => PROPS.snowPine(b, x, z, s)); b.far = false;
    row([[-12.5, -13, 1.1], [2.5, -16.5, 1.15]], (x, z, s) => PROPS.snowPine(b, x, z, s)); PROPS.snowRock(b, -6.5, -12.5, 0.95); PROPS.snowman(b, 12, -11.4, 1.35);
    const g = geo(), X = 6.4, Z = -14.5; b.add(g.half, 0xc9dffa, X, 0, Z, 0, 0, 0, 3.3, 3.2, 3); b.add(g.cyl, 0xe6f1ff, X - 0.8, 0.3, Z + 2.9, Math.PI / 2, 0, 0, 1.6, 1.9, 1.6); b.dab(g.cyl, 0x4a65a0, X - 0.8, 0.3, Z + 3.88, Math.PI / 2, 0, 0, 1.12, 0.06, 1.12);
    row([[-0.2, 2.35, 1.9, 1.3], [1.5, 1.4, 2.45, 0.9], [1.3, 2.5, 1.25, 0.8]], (x, y, z, w) => b.dab(g.box, 0x9dbbe4, X + x, y, Z + z, -0.6, x * 0.35, 0, w, 0.1, 0.12));
  },
  forest(b) {
    knoll(b, -6, -36, 17, 6, 0x4fae52, 0x6cc863); knoll(b, 11, -40, 15, 7.5, 0x45a352, 0x62bf5f); b.far = true; row([[-14, -27, 1.5], [-8, -29, 1.7], [-1, -26, 1.45], [5, -30, 1.8], [11, -26, 1.5], [15.5, -29, 1.7]], (x, z, s) => PROPS.pine(b, x, z, s, z % 2 ? 0x3fa35c : 0x4bb067)); b.far = false;
    row([[-12, -15, 1.25], [3.6, -17, 1.4], [13.5, -14, 1.2]], (x, z, s) => PROPS.pine(b, x, z, s)); PROPS.roundTree(b, -4.5, -16, 1.25, 0x4fb54a); PROPS.log(b, 8.2, -11.5, 1.25); row([[-8, -11.4, 1.35], [-6.8, -10.8, 0.9], [11.6, -10.6, 1.2]], (x, z, s) => PROPS.mushroom(b, x, z, s));
  },
  farm(b) {
    const g = geo(), X = -7.5, Z = -19; knoll(b, 6, -38, 18, 5.5, 0x9ddf6d, 0xb7ee86); knoll(b, -13, -42, 14, 6.5, 0x8ad466, 0xa6e57c);
    b.add(g.barn, 0xf0504a, X, 0, Z); for (const s of [1, -1]) { b.add(g.box, 0x8a4a5e, X + s * 3.25, 5.0, Z, 0, 0, s * -1.09, 2.75, 0.34, 5.9); b.add(g.box, 0x8a4a5e, X + s * 1.3, 6.78, Z, 0, 0, s * -0.48, 3.0, 0.34, 5.9); }
    b.dab(g.box, 0xfff6e3, X, 1.75, Z + 2.52, 0, 0, 0, 3.5, 3.5, 0.12); b.dab(g.box, 0xc93a42, X, 1.7, Z + 2.58, 0, 0, 0, 3.0, 3.1, 0.12); for (const s of [1, -1]) b.dab(g.box, 0xfff6e3, X, 1.7, Z + 2.66, 0, 0, s * 0.8, 0.32, 4.15, 0.1); b.dab(g.box, 0xfff6e3, X, 5.1, Z + 2.52, 0, 0, 0, 1.7, 1.5, 0.12); b.dab(g.box, 0x5a2c3c, X, 5.1, Z + 2.6, 0, 0, 0, 1.2, 1.0, 0.12);
    PROPS.hay(b, -1.8, -15.5, 1.25); PROPS.hay(b, 0.6, -14, 1.05); PROPS.appleTree(b, 7, -18, 1.3); PROPS.roundTree(b, 14, -21, 1.25, 0x7acb55); fence(b, -15, 15, -11.2);
  },
  garden(b) {
    knoll(b, -8, -38, 16, 6, 0x8fd968, 0xa9e87f); knoll(b, 10, -42, 17, 7.5, 0x7fce62, 0x9adf78); PROPS.house(b, 2.5, -20, 1.55, -0.15, 0x8a5cf6); PROPS.roundTree(b, -7, -17.5, 1.3, 0xff94bd); PROPS.roundTree(b, 12.6, -17, 1.2, 0xffa9cb); PROPS.birdhouse(b, -1.9, -12.5, 1.35); PROPS.bush(b, -12.8, -13, 1.25, 0x5fc24a); PROPS.bush(b, 8, -13.2, 1.1, 0x4fb54a);
    for (let k = 0; k < 12; k++) PROPS.clump(b, -14.2 + k * 2.6, -10.4 - (k % 3) * 0.7, 1.35, [0xff6b9e, 0xffd23f, 0xffffff, 0xc77dff, 0xff924c][k % 5]);
  },
  pond(b) {
    const [lx, lz, rx, rz] = LAKE, g = geo(); knoll(b, 2, -38, 19, 6, 0x86d567, 0xa3e57f); knoll(b, -14, -40, 12, 5, 0x7acd63); PROPS.roundTree(b, -11.5, -17, 1.35, 0x5fc24a); PROPS.roundTree(b, 9.5, -19, 1.45, 0x45ad5e); PROPS.bush(b, 3.5, -14.5, 1.3); PROPS.rock(b, 13.8, -9.5, 1.15); PROPS.rock(b, -13.4, -6, 0.8);
    row([[-9.8, -9.2, 1.25], [-7.4, -9.9, 1.05], [6.6, -9.8, 1.2], [11.4, -7.6, 1.1], [-12.6, -2.4, 0.95]], (x, z, s) => PROPS.reed(b, x, z, s));
    // the jetty
    for (let k = 0; k < 6; k++) b.add(g.box, k % 2 ? 0xe0a56b : 0xd29457, -2.2, 0.62, -11.4 + k * 0.82, 0, 0, 0, 3.2, 0.22, 0.76); for (const x of [-3.7, -0.7]) for (const z of [-7.4, -10.6]) b.add(g.cyl, 0xb97a4a, x, 0.7, z, 0, 0, 0, 0.2, 1.7, 0.2);
    // lily pads float at the edge, out of the swimmers' way
    row([[-8.4, -5.6, 0.95], [-6.6, -6.9, 0.7], [8.2, -5.4, 1], [6.4, -0.1, 0.75]], (x, z, s) => { b.add(g.cyl, 0x4fb85a, x, 0.08, z, 0, 0, 0, s, 0.1, s); b.dab(g.disc, 0x7ed67a, x - 0.1, 0.14, z - 0.06, 0, 0, 0, s * 0.72, 1, s * 0.6); });
    for (let k = 0; k < 5; k++) b.add(g.ball, 0xff94bd, 8.2 + Math.cos(k * 1.257) * 0.3, 0.36, -5.4 + Math.sin(k * 1.257) * 0.3, 0, 0, 0, 0.26, 0.3, 0.26); b.dab(g.ball, 0xffd23f, 8.2, 0.62, -5.3, 0, 0, 0, 0.2);
  },
  jungle(b) {
    knoll(b, -7, -34, 16, 8, 0x3fa84f, 0x5cc35f); knoll(b, 10, -37, 16, 9.5, 0x379c4d, 0x52b659); b.far = true; row([[-13, -25, 1.6, 0x3d9e4b], [0, -27, 1.8, 0x45ad5e], [13, -25, 1.6, 0x3d9e4b]], (x, z, s, c) => PROPS.roundTree(b, x, z, s, c)); b.far = false;
    row([[-10, -15.5, 1.5], [3, -17.5, 1.7], [11.8, -14.5, 1.35]], (x, z, s) => PROPS.palm(b, x, z, s)); PROPS.bush(b, -4.8, -13, 1.45, 0x3fa653); PROPS.bush(b, 7.4, -12.4, 1.2, 0x55b84f); PROPS.bush(b, -14.4, -12, 1.1, 0x4bb04c);
    const g = geo(); for (const [x, z, s] of [[-1.4, -11.8, 1.3], [14.2, -10.8, 1.15], [-8.2, -11, 1]]) for (let k = 0; k < 5; k++) b.add(g.leaf, k % 2 ? 0x3f9f4a : 0x62c458, x + Math.cos(k * 1.26 + 0.3) * 1.1 * s, 0.75 * s, z + Math.sin(k * 1.26 + 0.3) * 0.8 * s, 0, -(k * 1.26 + 0.3), 0.55, 1.35 * s, 1.5 * s, 1.1 * s);
  },
  savanna(b) {
    knoll(b, -9, -38, 17, 5, 0xe9bb5e, 0xf6d281); knoll(b, 11, -42, 18, 7, 0xe2ae52, 0xf0c873); b.far = true; PROPS.acacia(b, 0, -29, 1.5); b.far = false; PROPS.acacia(b, -9, -17, 1.6); PROPS.acacia(b, 10.5, -19, 1.75); PROPS.rock(b, 2.8, -13, 1.5, 0xc9a58c); PROPS.rock(b, -14, -11.5, 0.9, 0xc9a58c);
    row([[-5, -11, 1.5], [-2.6, -12.4, 1.15], [6.6, -11.2, 1.4], [13.6, -11, 1.3], [-11, -10.4, 1.1]], (x, z, s) => PROPS.grass(b, x, z, s, 0xd9a52f));
  },
  desert(b) {
    const g = geo(); knoll(b, -5, -36, 19, 5.5, 0xf3c777, 0xffdc97); b.add(g.mesa, 0xe88a5a, 9, 0, -34, 0, 0.4, 0, 7.5, 11, 6); b.dab(g.cyl, 0xf6a873, 9, 7.6, -34, 0, 0.4, 0, 5.6, 0.7, 4.5); b.add(g.mesa, 0xdd7a50, 17, 0, -38, 0, 1, 0, 6, 8, 5);
    PROPS.cactus(b, -8.6, -14, 1.45); PROPS.cactus(b, 6.4, -12.6, 1.1); PROPS.palm(b, 13.2, -17, 1.6); PROPS.palm(b, -13.5, -19, 1.4); PROPS.rock(b, 0.6, -14, 1.35, 0xe39a6c); PROPS.rock(b, 10, -11.2, 0.8, 0xe39a6c); PROPS.grass(b, -3.6, -11.4, 1.1, 0xc9b04a);
  }
};
const fence = (b, x0, x1, z) => { const g = geo(), n = Math.round((x1 - x0) / 2.5); for (let k = 0; k <= n; k++) b.add(g.cyl, 0xb97a4a, x0 + k * 2.5, 0.8, z, 0, 0, 0, 0.24, 1.7, 0.24); for (const y of [0.6, 1.2]) b.add(g.box, 0xe0a56b, (x0 + x1) / 2, y, z + 0.1, 0, 0, 0, x1 - x0 + 0.6, 0.28, 0.14); };

// ---------- the ground: flat paint, layer over layer in one mesh ----------
class Paint {
  constructor() { this.pos = []; this.col = []; this.c = new THREE.Color(); }
  tri(a, b, c, y = 0) { this.pos.push(a[0], y, a[1], b[0], y, b[1], c[0], y, c[1]); for (let i = 0; i < 3; i++) this.col.push(this.c.r, this.c.g, this.c.b); }
  // a soft-edged patch; sq < 1: straighter sides; w: how wavy
  blob(x, z, rx, rz, color, { n = 40, sq = 1, w = 0.03, ph = x, y = 0 } = {}) {
    this.c.set(color); const s = v => Math.sign(v) * Math.pow(Math.abs(v), sq), p = Array.from({ length: n }, (_, k) => { const a = k / n * TAU, r = 1 + w * (Math.sin(a * 5 + ph) + 0.6 * Math.sin(a * 9 + ph * 2)); return [x + s(Math.cos(a)) * rx * r, z + s(Math.sin(a)) * rz * r]; });
    for (let k = 0; k < n; k++) this.tri([x, z], p[(k + 1) % n], p[k], y);
  }
  // the ground of a whole place: straight on the whole, wavy at both sides, round at the far end
  field(x, w, z0, z1, color, ph) {
    this.c.set(color); const half = z => { const k = clamp((z - z0) / 16, 0, 1); return w * Math.sqrt(1 - (1 - k) ** 2); }, wave = (z, p) => Math.sin(z * 0.42 + p) * 1.15 + Math.sin(z * 0.95 + p * 2) * 0.5, L = z => [x - half(z) + wave(z, ph), z], R = z => [x + half(z) + wave(z, ph + 2), z];
    for (let z = z0; z < z1; z += 0.8) { this.tri(L(z), L(z + 0.8), R(z + 0.8)); this.tri(L(z), R(z + 0.8), R(z)); }
  }
  // little marks that look like blades: long in depth, because the camera sees them from low down
  tuft(x, z, s, color) { this.c.set(color); for (const q of [-0.55, 0, 0.55]) this.tri([x + q * s - 0.13 * s, z], [x + q * s + 0.13 * s, z], [x + q * s * 1.9, z - (q ? 2 : 2.8) * s]); }
  mesh(depth) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, depthTest: depth, depthWrite: depth })); m.frustumCulled = false; return m;
  }
}
const SOIL = { snow: [0xf3f8ff, 0xcfe0f5, 0xdbe8f8, 0xffffff, 0xc2d3ea], forest: [0x79c957, 0, 0x5fb34a, 0x96de6c, 0x5aa945], farm: [0x9be06a, 0, 0x7ccb52, 0xb8f088, 0x6fbd4a], garden: [0xa3e577, 0, 0x82d05c, 0xc2f497, 0x74c251], pond: [0x92da66, 0, 0x74c451, 0xb5ee8b, 0x6fbd4a], jungle: [0x66c25a, 0, 0x4dab49, 0x86d96f, 0x479f45], savanna: [0xf2d078, 0xdcb95a, 0xdfb653, 0xfde59b, 0xd8ae55], desert: [0xfde3a2, 0xeec27a, 0xf0cd84, 0xfff1c6, 0xe3b970] };

// ---------- hearts, notes, bubbles and drops: one draw call ----------
const CMAX = 90;
let CARD = null;
const cardTex = () => CARD || (CARD = canvasTexture(1024, 256, g => {
  const ink = '#1c1216'; g.lineJoin = g.lineCap = 'round';
  g.save(); g.translate(128, 134); const heart = () => { g.beginPath(); g.moveTo(0, 78); g.bezierCurveTo(-120, 4, -92, -86, -38, -82); g.bezierCurveTo(-14, -80, 0, -62, 0, -48); g.bezierCurveTo(0, -62, 14, -80, 38, -82); g.bezierCurveTo(92, -86, 120, 4, 0, 78); g.closePath(); };
  heart(); g.lineWidth = 26; g.strokeStyle = ink; g.stroke(); g.fillStyle = '#fff'; g.fill(); g.clip(); g.fillStyle = 'rgba(60,20,60,.2)'; g.beginPath(); g.moveTo(0, 90); g.bezierCurveTo(70, 30, 96, -30, 60, -90); g.lineTo(130, -60); g.lineTo(100, 90); g.fill(); g.restore(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(88, 88, 12, 20, 0.6, 0, TAU); g.fill();
  g.save(); g.translate(384, 128); for (const [c, w] of [[ink, 24], ['#fff', 0]]) { g.fillStyle = g.strokeStyle = c; for (const [x, y] of [[-46, 62], [50, 44]]) { g.beginPath(); g.ellipse(x, y, 34, 26, -0.3, 0, TAU); g.fill(); if (w) { g.lineWidth = w; g.stroke(); } } g.beginPath(); g.moveTo(-28, 60); g.lineTo(-28, -56); g.lineTo(68, -76); g.lineTo(68, 40); g.lineWidth = 16 + w; g.stroke(); g.beginPath(); g.moveTo(-28, -40); g.lineTo(68, -60); g.lineWidth = 24 + w; g.stroke(); } g.restore();
  const b = g.createRadialGradient(640, 128, 50, 640, 128, 108); b.addColorStop(0, 'rgba(255,255,255,.06)'); b.addColorStop(0.72, 'rgba(255,255,255,.24)'); b.addColorStop(1, 'rgba(255,255,255,.7)'); g.fillStyle = b; g.beginPath(); g.arc(640, 128, 106, 0, TAU); g.fill();
  g.lineWidth = 7; g.strokeStyle = 'rgba(38,52,112,.85)'; g.beginPath(); g.arc(640, 128, 108, 0, TAU); g.stroke(); g.lineWidth = 15; g.strokeStyle = '#fff'; g.beginPath(); g.arc(640, 128, 78, 3.5, 4.5); g.stroke(); g.beginPath(); g.arc(640, 128, 78, 0.5, 0.85); g.stroke(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(612, 66, 1, 1, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(896, 40); g.bezierCurveTo(920, 96, 952, 128, 952, 160); g.arc(896, 160, 56, 0, Math.PI); g.bezierCurveTo(840, 128, 872, 96, 896, 40); g.closePath(); g.lineWidth = 22; g.strokeStyle = '#2a6fb5'; g.stroke(); g.fillStyle = '#d8f4ff'; g.fill();
}));
class Cards {
  constructor(scene) {
    const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const A = (n, c) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(CMAX * c), c); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.at = A('aAt', 4); this.look = A('aLook', 3); this.col = A('aCol', 3); this.c = new THREE.Color(); this.p = [];
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { map: { value: cardTex() } },
      vertexShader: 'attribute vec4 aAt; attribute vec3 aLook; attribute vec3 aCol; varying vec2 vUv; varying vec4 vC; void main(){ float c = cos(aLook.x), s = sin(aLook.x); vec4 m = viewMatrix * vec4(aAt.xyz, 1.); m.xy += mat2(c, s, -s, c) * position.xy * aAt.w; gl_Position = projectionMatrix * m; vUv = vec2((uv.x + aLook.y) * .25, uv.y); vC = vec4(aCol, aLook.z); }',
      fragmentShader: 'uniform sampler2D map; varying vec2 vUv; varying vec4 vC; void main(){ vec4 t = texture2D(map, vUv); gl_FragColor = vec4(t.rgb * vC.rgb, t.a * vC.a);\n#include <colorspace_fragment>\n}' }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh);
  }
  add(q) { if (this.p.length > 50) this.p.shift(); this.p.push({ t: 0, vx: 0, vy: 0, vz: 0, g: 0, rot: 0, life: 1.4, s: 1, col: 0xffffff, ...q }); }
  // bubbles: the ones the child can pop, drawn along with the rest
  draw(dt, bubbles) {
    let n = 0; const put = (x, y, z, s, rot, cell, a, col) => { if (n >= CMAX) return; this.c.setHex(col); this.at.setXYZW(n, x, y, z, s); this.look.setXYZ(n, rot, cell, a); this.col.setXYZ(n++, this.c.r, this.c.g, this.c.b); };
    this.p = this.p.filter(q => (q.t += dt) < q.life && q.y > -0.2);
    for (const q of this.p) { const k = q.t / q.life; if (k < 0) continue; q.vy -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; put(q.x + (q.g ? 0 : Math.sin(q.t * 5 + q.rot * 9) * 0.22), q.y, q.z, q.s * pop(Math.min(1, k * 5)), q.rot + (q.g ? 0 : Math.sin(q.t * 4) * 0.15), q.cell, Math.min(1, 3 - 3 * k), q.col); }
    for (const b of bubbles) put(b.x, b.y, b.z, b.s * (1 + Math.sin(b.t * 5) * 0.03), Math.sin(b.t) * 0.2, 2, 1, b.col);
    this.mesh.visible = n > 0; this.mesh.geometry.instanceCount = n; if (n) this.at.needsUpdate = this.look.needsUpdate = this.col.needsUpdate = true;
  }
}

// ---------- the tray ----------
const carrot = I(P('M15 14Q24 9 31 17Q30 27 9 43Q5 45 5 41Q8 23 15 14z', '#ff9a3d') + F('M28.6 17.500Q28 26 9 41.400Q20 27 24.500 13Q27.500 14.500 28.600 17.500z', '#e0741c') + L('M14 21l4.500 2.500M11 28l4 2.500M22 22l3 3', '#b85512', 2.2) + P('M24 14Q21 5 27 3Q29 7 28 11Q32 3 38 6Q37 11 32 14Q40 11 43 16Q38 20 29 18z', '#5fc24a', 2.6));
const fish = I(P('M33 25L45 15Q43 25 45 35z', '#ff9a3d') + P('M4 25Q12 10 24 11Q34 13 37 25Q34 37 24 39Q12 40 4 25z', '#5db8ff') + F('M35 25Q32 35.500 23 37.500Q13 38 7 29Q22 34 35 25z', '#2f8fd6') + P('M17 12Q22 4 30 7L28 13z', '#ff9a3d', 2.6) + L('M22 19Q26 25 22 31', '#d9f2ff', 2.8) + O(13, 22, 2.6, INK) + O(12.200, 21, 0.9, '#fff'));
const leaf = I(P('M8 41Q2 14 40 5Q46 38 14 38z', '#6fcf57') + F('M39 7Q43.500 35 16 36.500Q28 26 39 7z', '#46a83f') + L('M7 43Q16 26 30 16M17 29L16 20M22 24L32 26', INK, 2.6));
const ballI = I(O(24, 24, 19, '#fff', 3) + F('M24 6.500A17.500 17.500 0 0 1 40 17Q31 15 24 24zM24 41.500A17.500 17.500 0 0 1 8 31Q17 33 24 24z', '#ff5c7a') + F('M8 17A17.500 17.500 0 0 1 24 6.500Q19 15 24 24Q17 16 8 17zM40 31A17.500 17.500 0 0 1 24 41.500Q29 33 24 24Q31 32 40 31z', '#5db8ff') + O(24, 24, 4.500, '#ffd23f', 2.4) + O(15, 13, 3, '#fff', 0, 2.200));
const bubI = I(O(18, 27, 13.500, '#bfeaff', 3) + O(35, 14, 9, '#ffd6ea', 2.8) + O(37, 35, 6.500, '#e4d8ff', 2.6) + L('M10 24Q11 18 16 17M30 13Q31 9 34 9M34 33.500q.8 -1.600 2.400 -2', '#fff', 3));
const TREATS = [['apple', MAPICON.number], ['carrot', carrot], ['fish', fish], ['leaf', leaf]], TOYS = [['ball', ballI], ['bubbles', bubI], ['dance', MAPICON.sound]];
// the places' small signs along the top
const PIC = {
  snow: P('M24 4L40 34H8z', '#93b4e0') + F('M24 6L31.500 20L27 17.500L24 22L20 17.500L16.500 20z', '#fff') + P('M4 40Q14 30 24 34Q36 28 44 40z', '#fff'), forest: P('M20 34H28V44H20z', '#a86a3c') + P('M24 4L36 20H31L41 36H7L17 20H12z', '#3fa35c') + F('M25 8L33.500 18.500H28.500L38 34.500H29z', '#2c8a5b'),
  farm: P('M7 42V20L14 10L24 5L34 10L41 20V42z', '#f0504a') + P('M16 42V26H32V42z', '#fff6e3') + L('M17 27L31 41M31 27L17 41', '#f0504a', 3), garden: Array.from({ length: 5 }, (_, i) => O(24 + Math.sin(i * TAU / 5) * 11, 24 - Math.cos(i * TAU / 5) * 11, 8.500, '#ff94bd', 3)).join('') + O(24, 24, 7, '#ffd23f', 3),
  pond: P('M4 28Q6 16 24 16Q42 16 44 28Q43 41 24 41Q5 41 4 28z', '#5ccdf5') + L('M11 28q4 -3 8 0t8 0M22 34q4 -3 8 0', '#fff', 3) + P('M30 22A7 4 0 1 0 37 20L32 21z', '#4fb85a', 2.4), jungle: P('M20 44Q24 30 22 18L27 18Q29 32 28 44z', '#c98b52') + [[-1, 0], [1, 0]].map(([s]) => P(`M24 18Q${24 + s * 10} 4 ${24 + s * 20} 14Q${24 + s * 13} 14 24 18zM24 18Q${24 + s * 14} 14 ${24 + s * 19} 28Q${24 + s * 10} 22 24 18z`, '#4cc274')).join(''),
  savanna: P('M21 44Q24 32 22 22H27Q26 32 29 44z', '#a86a3c') + P('M4 20Q4 12 14 12Q18 5 27 7Q36 6 37 12Q45 13 44 20Q34 25 24 23Q12 25 4 20z', '#8cc24a'), desert: P('M19 44V12Q19 5 24.500 5Q30 5 30 12V44z', '#5cbf86') + P('M20 32H11Q7 31 7 27V20Q7 17 10 17Q13 17 13 20V26H20zM29 28H36V18Q36 15 39 15Q42 15 42 18V29Q42 34 37 34H29z', '#5cbf86') + O(24.500, 6, 3.500, '#ff7fa5', 2.400)
};

let TREAT = null;
function treatGeo() {
  if (TREAT) return TREAT; const g = geo(), t = {}, make = (k, f) => { const b = new Batch(), G = new THREE.Group(); f(b); b.build(G, { cast: false, ink: [0.03, 0.07] }); t[k] = G; };
  make('apple', b => { b.add(g.ball, 0xff4a5e, 0, 0.75, 0, 0, 0, 0, 0.82, 0.76, 0.82); b.dab(g.ball, 0xffd0d4, -0.36, 1.08, 0.58, 0, 0, 0.5, 0.12, 0.2, 0.08); b.add(g.cyl, 0x7a4a2a, 0.02, 1.62, 0, 0, 0, -0.2, 0.07, 0.5, 0.07); b.add(g.leaf, 0x6fcf57, 0.42, 1.68, 0, 0, 0, 0.35, 0.42, 0.5, 0.4); });
  make('carrot', b => { b.add(g.cone, 0xff9a3d, 0, 0.55, 0, 0, 0, Math.PI / 2 + 0.12, 0.52, 2.1, 0.52); for (const x of [-0.05, 0.45]) b.dab(g.box, 0xd96a1a, x, 0.72 - x * 0.1 + (x > 0 ? 0.12 : 0), 0.4 + (x > 0 ? 0.02 : -0.08), 0, 0, 0.1, 0.08, 0.34, 0.06); for (const a of [-0.5, 0, 0.5]) b.add(g.leaf, 0x5fc24a, 1.45, 0.62 + a * 0.6, a * 0.3, 0, 0, a, 0.55, 0.7, 0.45); });
  make('fish', b => { b.add(g.ball, 0x5db8ff, 0, 0.7, 0, 0, 0, 0, 1.15, 0.68, 0.45); b.add(g.cone, 0xff9a3d, 1.3, 0.7, 0, 0, 0, Math.PI / 2, 0.62, 0.8, 0.22); b.add(g.leaf, 0xff9a3d, 0.1, 1.38, 0, 0, 0, 0.1, 0.5, 0.7, 0.3); b.dab(g.ball, 0xd9f2ff, 0.15, 0.62, 0.42, 0, 0, 0.3, 0.07, 0.34, 0.05); b.dab(g.ball, 0x1c1216, -0.68, 0.86, 0.34, 0, 0, 0, 0.12, 0.13, 0.06); });
  make('leaf', b => { for (const [a, x, s] of [[0.5, 0, 1.1], [1.2, 0.05, 0.95], [2, -0.05, 0.95], [2.65, 0, 1.05]]) b.add(g.leaf, a > 1 && a < 2.2 ? 0x7ed65f : 0x5fc24a, x + Math.cos(a) * 0.72 * s, 0.3 + Math.sin(a) * 0.72 * s, a > 1.5 ? 0.1 : 0, 0, 0, a, s * 0.82, s * 1.1, s * 0.95); });
  return TREAT = t;
}
let BALL = null;
function ballGeo() {
  if (!BALL) { const g = new THREE.SphereGeometry(1, 24, 14).toNonIndexed(), n = g.attributes.position.count, col = new Float32Array(n * 3), c = new THREE.Color(), p = g.attributes.position;
    for (let i = 0; i < n; i += 3) { const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3; c.set(Math.abs(y) > 0.9 ? 0xffd23f : [0xff5c7a, 0xffffff, 0x5db8ff, 0xffffff, 0xffd23f, 0xffffff][Math.floor((Math.atan2(z, x) / TAU + 1) * 6) % 6]); for (let k = 0; k < 9; k += 3) col.set([c.r, c.g, c.b], i * 3 + k); }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); BALL = g; }
  return BALL;
}

// a round tune for the dance, played beat by beat (so that it ends at once when the child leaves)
const BEAT = 0.46, TUNE = [[72, 76], [79, 76], [77, 74], [71, 74], [72, 76], [79, 84], [83, 79], [84, 0], [81, 77], [81, 84], [79, 76], [72, 76], [74, 77], [79, 74], [72, 76], [84, 0]];

export class Zoo {
  // g: { renderer, Sound, Voice, haptic, met(), info(id), wanted(), next(), max(), rtl(), ui() }
  constructor(g) { this.g = g; this.on = false; this.run = 0; this.wire(); }

  // ---------- open and close ----------
  open() {
    const scene = this.scene = new THREE.Scene(); scene.fog = new THREE.Fog(HAZE, 190, 640); this.on = true; this.t = 0; this.run++; this.acts = []; this.treats = []; this.bubbles = []; this.blow = 0; this.ball = null; this.danceT = -1; this.slow = 0; this.less = 0; this.dir = this.g.rtl() ? -1 : 1; this.saying = null; this.queue = 0;
    this.cam = new THREE.PerspectiveCamera(36, 1, 1, 2000); this.v = new THREE.Vector3(); this.o = new THREE.Object3D(); this.ptr = new Map(); this.openAt = performance.now();
    buildSky(scene, DAY); const sky = scene.children[0]; sky.rotation.y = 2.5; this.sky = new THREE.Group(); scene.add(this.sky); this.sky.add(sky);      // the sun looks in at the edge of the picture
    const hills = buildHills(scene, rng(77), DAY), clouds = this.clouds = buildClouds(scene, rng(31), DAY); hills.renderOrder = -4; hills.rotation.y = 0.35; this.sky.add(hills, clouds);
    this.places = PLACES.map((p, i) => ({ ...p, x: this.dir * (i - (PLACES.length - 1) / 2) * W }));
    scene.add(this.ground()); this.water = this.pond(); scene.add(this.water);
    for (const p of this.places) { const b = new Props(SOIL[p.id][4]), G = new THREE.Group(); FILL[p.id](b); this.front(b, p); b.build(G, { cast: false, ink: [0.02, 0.07] }); G.position.x = p.x; scene.add(G); }
    this.fx = new Confetti(scene, 120); this.cards = new Cards(scene);
    const flat = (map, n) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }), n); m.frustumCulled = false; m.count = 0; scene.add(m); return m; };
    this.shade = flat(blobTex(), 26); this.rings = flat(ringTex(), 12); this.rings.material.color.set(0xffffff);
    // homes: a fixed spot for everybody who can live here, met or not
    const met = this.met = this.g.met(); if (!met.length) met.push(STARTERS[0]);      // nobody met yet: one guest shows the place
    const wanted = this.g.wanted(); this.home = new Map(); this.bushes = [];
    const known = new Set(PLACES.flatMap(p => p.who)); this.places.forEach((p, i) => { const who = i === 2 ? [...p.who, ...met.filter(id => !known.has(id))] : p.who; let gone = 0; who.forEach((id, k) => { const h = this.spot(p, k, who.length); if (met.includes(id)) this.home.set(id, h); else if (wanted.includes(id) && gone++ < 3) this.bush(id, h); }); });
    this.cx = this.want = this.start(); if (!calmOn()) this.cx -= this.dir * 9; this.vx = 0; this.size(); this.cast(true);
    this.nav(); this.tray(); $('zomedal').classList.remove('on'); $('zoroad').classList.add('hidden');
  }
  // the newest friend's home; nobody yet: the garden, between the pond and the farm
  start() { const h = this.met.map(id => this.home.get(id)).find(Boolean); return this.lim(!h ? this.places[3].x : this.met.length < 4 ? h.p.x : h.x * 0.5 + h.p.x * 0.5); }
  close() {
    if (!this.on) return; this.on = false; this.run++; const { Sound, Voice } = this.g; Voice.stop(); Sound.stopCall(); Sound.hush(false);
    for (const r of this.acts) this.gone(r); this.acts = [];
    // shared shapes and paints (toon.js, the treats, the ball, the bush) stay for the next visit; the rest is given back
    const keep = new Set([BALL, ...(TREAT ? Object.values(TREAT).flatMap(t => t.children.map(m => m.geometry)) : []), ...(BUSH ? BUSH.children.map(m => m.geometry) : [])]);
    this.scene.traverse(o => { if (o.geometry && !keep.has(o.geometry) && !o.isSprite) o.geometry.dispose(); const m = o.material; if (m && !m.userData.paint && !m.userData.shared && !o.userData.ink) m.dispose(); if (o.isInstancedMesh) o.dispose(); });
    this.clouds.children[0].material.map.dispose(); this.scene.clear(); this.scene = this.cam = this.fx = this.cards = this.water = this.clouds = this.sky = this.shade = this.rings = null; this.bushes = []; this.treats = []; this.bubbles = []; this.ball = null; this.home = null; this.ptr.clear();
    document.querySelectorAll('.zoghost').forEach(e => e.remove()); $('zonav').innerHTML = ''; $('zotray').innerHTML = '';
  }
  // homes: two rows, more air in front
  spot(p, k, n) {
    const x = (n > 1 ? (k + 0.5) / n - 0.5 : 0) * (W - 4) * this.dir, back = k % 2; let z = back ? -6.4 : -0.6 + (k % 4 ? 0.9 : 0);
    if (p.id === 'pond') return { p, x: p.x + LAKE[0] + (k - (n - 1) / 2) * 4.5 * this.dir, z: [-2.6, -5.4, -0.6, -5.2, -2.2][k % 5] };
    return { p, x: p.x + x, z };
  }

  // ---------- building ----------
  ground() {
    const q = new Paint(), R = rng(12), X = PLACES.length * W / 2 + 60, far = new THREE.Color(0x6ccb5f).lerp(new THREE.Color(HAZE), 0.8), near = new THREE.Color(0x92da66), zs = [[60, 0], [-40, 0.1], [-90, 0.35], [-180, 0.7], [-320, 1], [-640, 1]];
    for (let i = 1; i < zs.length; i++) for (const [a, b, c] of [[[-900, zs[i - 1]], [900, zs[i - 1]], [900, zs[i]]], [[-900, zs[i - 1]], [900, zs[i]], [-900, zs[i]]]]) for (const [x, [z, k]] of [a, b, c]) { q.pos.push(x, 0, z); const m = near.clone().lerp(far, k); q.col.push(m.r, m.g, m.b); }
    const order = [1, 5, 2, 4, 3, 0, 7, 6];                           // sand and snow lie over the grass beside them
    for (const i of order) { const p = this.places[i], [c, rim] = SOIL[p.id], end = i === 0 || i === 7 ? 40 : 0, x = p.x + (i === 0 ? -1 : 1) * this.dir * end / 2, w = W * 0.52 + end / 2; if (rim) { q.field(x, w + 0.55, -121, 26, rim, i * 2.1); q.field(x, w, -120, 26, c, i * 2.1); } else q.field(x, w, -52, 26, c, i * 2.1); }
    // a cream path in front ties the places together
    const line = (z, w, c) => { q.c.set(c); const y = x => z + Math.sin(x * 0.11) * 0.9 + Math.sin(x * 0.037 + 1) * 0.8; for (let x = -X; x < X; x += 2) { const a = [x, y(x) - w], b = [x + 2, y(x + 2) - w], d = [x + 2, y(x + 2) + w], e = [x, y(x) + w]; q.tri(a, d, b); q.tri(a, e, d); } };
    line(7.4, 1.75, 0xd9b36c); line(7.3, 1.5, 0xfbe7b8);
    for (const p of this.places) {
      const [base, , dark, hi] = SOIL[p.id], lo = new THREE.Color(dark).lerp(new THREE.Color(base), 0.55), sand = p.id === 'desert' || p.id === 'snow';
      for (let k = 0; k < 16; k++) { const x = p.x + (R() - 0.5) * W, z = -34 + R() * 42; if (z > 4.2) continue; q.blob(x, z, 0.9 + R() * 2.6, 0.5 + R() * 1.1, k % 2 ? hi : lo, { n: 12, w: 0.05 }); }
      for (let k = 0; k < 34; k++) { const x = p.x + (R() - 0.5) * W, z = -16 + R() * 28; if (Math.abs(z - 7.3) < 3) continue; if (sand) q.blob(x, z, 0.3 + R() * 0.25, 0.16, k % 2 ? hi : lo, { n: 8, w: 0 }); else q.tuft(x, z, 0.32 + R() * 0.2, k % 3 ? SOIL[p.id][4] : hi); }
      for (let k = 0; k < 9; k++) q.blob(p.x + (R() - 0.5) * W, 7.2 + (R() - 0.5) * 2.2 + Math.sin(p.x * 0.11) * 0.6, 0.2 + R() * 0.22, 0.14, k % 2 ? 0xe9cd92 : 0xfff5d8, { n: 8, w: 0 });
    }
    const [lx, lz, rx, rz] = LAKE, X0 = this.places[POND].x + lx; q.blob(X0, lz + 0.1, rx + 1.5, rz + 1.25, 0xe0c07a, { ph: 1 }); q.blob(X0, lz, rx + 1.2, rz + 1, 0xfbe7b8, { ph: 1 }); q.blob(X0, lz - 0.02, rx + 0.16, rz + 0.14, 0x1c1216, { ph: 1 });
    const m = q.mesh(false), lid = new THREE.Mesh(new THREE.PlaneGeometry(700, 400).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ colorWrite: false })); m.renderOrder = -3;
    lid.position.y = -0.02; lid.renderOrder = -1; m.add(lid); return m;      // the paint has no depth: an unseen lid hides what is under the ground
  }
  // the water covers what is under it: swimmers sink in up to the belly
  pond() {
    const q = new Paint(), [lx, lz, rx, rz] = LAKE; q.blob(lx, lz, rx, rz, 0x3aa9ea, { ph: 1, y: 0.01 }); q.blob(lx + 0.1, lz + 0.35, rx * 0.965, rz * 0.91, 0x62c8f7, { ph: 1, y: 0.02 }); q.blob(lx - 1, lz + 0.6, rx * 0.6, rz * 0.5, 0x7ed6fb, { ph: 2, y: 0.03 });
    q.c.set(0xe4f8ff); for (const [x, z, w] of [[-7, -2, 1.5], [-3.6, 0.6, 1.8], [3, -6.6, 1.5], [5.6, -2.9, 1.6], [0.6, -3.6, 1.2], [8.4, -1.4, 1]]) for (let k = 0; k < 8; k++) { const a = k / 8, b = (k + 1) / 8, y = t => z - Math.abs(Math.sin(t * TAU)) * 0.34, X = t => x + (t - 0.5) * 2 * w; q.tri([X(a), y(a)], [X(b), y(b)], [X(b), y(b) - 0.14], 0.04); q.tri([X(a), y(a)], [X(b), y(b) - 0.14], [X(a), y(a) - 0.14], 0.04); }
    const m = q.mesh(true); m.position.x = this.places[POND].x; m.renderOrder = -2; return m;
  }
  // low plants in front of the path, at the lower edge of the picture
  front(b, p) {
    const r = rng(p.x * 7 + 91), c = [0xff6b9e, 0xffd23f, 0xffffff, 0xc77dff, 0xff924c];
    for (let k = 0; k < 5; k++) { const x = (k - 2) * 6 + (r() - 0.5) * 3, z = 10.4 + r() * 1.2; if (p.id === 'snow') { b.add(geo().ball, 0xffffff, x, 0, z, 0, 0, 0, 1.1, 0.5, 0.7); } else if (p.id === 'desert') { if (k % 2) b.add(geo().ball, 0xe39a6c, x, 0.1, z, 0, 0, 0, 0.55, 0.4, 0.45); } else if (p.id === 'savanna') PROPS.grass(b, x, z, 0.85, 0xd9a52f); else PROPS.clump(b, x, z, 0.95 + r() * 0.3, c[(r() * 5) | 0]); }
  }
  bush(id, h) {
    const t = bushMesh(), G = new THREE.Group(), leafs = new THREE.Group(); for (const m of t.children) { const c = new THREE.Mesh(m.geometry, m.material); c.userData.ink = m.userData.ink; (m.userData.sign ? G : leafs).add(c); } G.add(leafs); G.position.set(h.x, 0, h.z + (h.p.id === 'pond' ? 0 : 0.2)); if (h.p.id === 'pond') { const [x, z] = [[-14.6, -1.5], [14.6, -2], [2.2, -10.2]][this.bushes.filter(b => b.pond).length % 3]; G.position.set(h.p.x + x, 0, z); } this.scene.add(G);
    this.bushes.push({ id, pond: h.p.id === 'pond', G, leafs, x: G.position.x, z: G.position.z, shake: 0, ph: h.x });
  }

  // ---------- who is here ----------
  max() { return Math.max(4, this.g.max() - this.less); }
  half(z = -3) { return Math.tan(this.cam.fov * Math.PI / 360) * this.cam.aspect * (this.cam.position.z - z); }
  lim(x) { const e = (PLACES.length - 1) / 2 * W + 2; return clamp(x, -e, e); }
  size() { const A = innerWidth / innerHeight, c = this.cam; if (c.aspect === A && this.sized) return; this.sized = true; c.aspect = A; c.fov = A < 1.6 ? 40 : 36; c.updateProjectionMatrix(); }
  cast(all) {
    const H = this.half() + 3.4, here = (this.met.length < 4 ? [] : this.met).filter(id => this.home.has(id)).map(id => ({ id, d: Math.abs(this.home.get(id).x - this.want0()) })).filter(q => q.d < H).sort((a, b) => a.d - b.d).slice(0, this.max()).map(q => q.id);
    const pals = [], few = Math.min(4, this.met.length) - here.length;
    if (few > 0) { const rest = this.met.filter(id => !here.includes(id)); rest.sort((a, b) => !!this.act(b) - !!this.act(a)); pals.push(...rest.slice(0, few)); }
    // friends who came along stand where there is most room
    const homes = here.map(id => this.home.get(id).x), X = s => this.want0() + PAL[s] * Math.min(1, this.half() / 17) * this.dir, room = s => Math.min(99, ...homes.map(x => Math.abs(x - X(s))), ...this.bushes.map(b => Math.abs(b.x - X(s)) + 1));
    this.slots = [0, 1, 2, 3, 4].sort((a, b) => Math.min(room(b), 5) - Math.min(room(a), 5));
    for (const r of this.acts) { const i = pals.indexOf(r.id); r.pal = i >= 0 || !here.includes(r.id) ? r.pal || i >= 0 : false; if (i >= 0 && !(r.slot >= 0 && this.want0() === this.lastX)) r.slot = this.slots[i]; r.stay = i >= 0 || here.includes(r.id); }
    // whoever is not needed goes as soon as nobody sees it, or at once when there is no room
    const seen = r => Math.abs(r.x - this.cx) < this.half(r.z) + 3; this.acts = this.acts.filter(r => { if (r.stay || (seen(r) && this.acts.length <= this.max())) return true; this.gone(r); return false; });
    this.lastX = this.want0(); for (const id of [...here, ...pals]) if (!this.act(id) && this.acts.length < this.max()) { { const i = pals.indexOf(id); this.join(id, i < 0 ? -1 : this.slots.find(s => !this.acts.some(r => r.pal && r.slot === s)) ?? 0, all); } if (!all) return; }
  }
  // an animal goes home; its picture leaves the graphics memory too (it comes back by itself where it is needed)
  gone(r) { this.scene.remove(r.a.root); r.a.free(); r.a.root.traverse(o => { if (o.material && o.material.map) o.material.map.dispose(); }); }
  want0() { return this.glide != null ? this.glide : this.cx; }
  act(id) { return this.acts.find(r => r.id === id); }
  palX(r) { return this.want0() + PAL[Math.max(0, r.slot)] * Math.min(1, this.half() / 17) * this.dir; }
  join(id, slot, all) {
    const a = makeRunner(id), h = this.home.get(id), tall = 2.7 + a.height * 0.6; a.root.traverse(o => { o.castShadow = false; }); let hw = tall * 0.4; const m = a.meshes && a.meshes[1];
    if (m) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; hw = tall / (b.max.y - b.min.y) * Math.max(b.max.x, -b.min.x) * 0.95; }
    const r = { id, a, k: tall / a.height, h: tall, hw, pal: slot >= 0, slot: Math.max(0, slot), stay: true, x: 0, z: 0, ry: (Math.random() - 0.5) * 0.8, v: 0, c: Math.random(), state: 'idle', st: 0, wait: 0.6 + Math.random() * 3, joy: 0, born: all ? -0.12 * this.acts.length : 0, wet: 0, y: 0 };
    r.z = r.pal ? [1.4, 0.2, -0.4, -3.6, -4.2][r.slot] : h.z; r.x = r.pal ? this.palX(r) : h.x; if (r.pal) r.z = this.dry(r.x, r.z);
    // not at the start: it comes running from outside the picture
    if (!all && Math.abs(r.x - this.cx) < this.half(r.z) + 2) { const s = Math.sign(r.x - this.cx) || 1; r.x = this.cx + s * (this.half(r.z) + 2.6); r.born = 9; this.goTo(r, r.pal ? this.palX(r) : h.x, r.z, 8); }
    a.root.scale.setScalar(0.001); this.scene.add(a.root); this.acts.push(r); return r;
  }
  speaking(r) { return this.saying === r.id; }
  goTo(r, x, z, sp = 3, state = 'walk') { r.state = state; r.st = 0; r.tx = x; r.tz = clamp(z, Z0, Z1); r.sp = sp; }
  free(r) { return r.state === 'idle' || r.state === 'walk' || r.state === 'chase'; }

  // ---------- what an animal does ----------
  step(r, dt, calm) {
    const a = r.a, t = this.t; r.born += dt; r.st += dt; if (r.joy > 0) r.joy -= dt; if (r.born < 0) { a.root.visible = false; return; } a.root.visible = true;
    let go = 0, face = null, dip = 0;
    const move = (x, z, sp, near = 0.25) => { const dx = x - r.x, dz = z - r.z, d = Math.hypot(dx, dz); if (d <= near) return true; go = Math.min(sp * (calm ? 0.8 : 1), 1.2 + (d - near) * 3); face = Math.atan2(dx, dz); return false; };
    const toMe = Math.atan2(this.cam.position.x - r.x, this.cam.position.z - r.z);
    if (r.pal && this.free(r) && Math.abs(this.palX(r) - r.x) > 7) this.goTo(r, this.palX(r), this.dry(this.palX(r), r.z), clamp(Math.abs(this.palX(r) - r.x), 8, 26));       // friends come along
    if (r.state === 'idle') { if ((r.wait -= dt) < 0) { r.wait = 2.5 + Math.random() * 4; if (Math.random() < 0.55) this.stroll(r); else r.look = Math.random() < 0.7 ? toMe : (Math.random() - 0.5) * 1.8; } if (r.look != null) face = r.look; if (this.danceT >= 0) face = toMe; }
    else if (r.state === 'walk') { if (move(r.tx, r.tz, r.sp) || r.st > 12) { r.state = 'idle'; r.look = toMe * 0.8; r.wait = 1.5 + Math.random() * 4; } }
    else if (r.state === 'greet') { face = toMe; if (r.st > 2) r.state = 'idle'; }
    else if (r.state === 'eat') { const q = r.food; if (!q || q.gone) { r.state = 'idle'; r.food = null; }
      else if (!q.held) { const s = r.x < q.x ? -1 : 1; if (move(q.x + s * (r.hw * 0.6 + 0.7), q.z - 0.2, 10, 0.5) || r.st > 9) { q.held = true; r.st = 0; r.ry0 = -s * 0.75; } }
      else { face = r.ry0; const b = r.st / 0.42; dip = Math.max(0, Math.sin(b * TAU)) ; if (b >= q.bites + 1 && q.bites < 4) { q.bites++; this.bite(r, q, calm); } } }
    else if (r.state === 'chase') { const b = this.ball; if (!b || b.fun < 0) r.state = 'idle'; else if (move(b.x + r.off, b.z - 0.1, calm ? 4 : 8.5, r.hw + 1)) { face = Math.atan2(b.x - r.x, b.z - r.z); } }
    // walk
    r.v = damp(r.v, go, go ? 7 : 12, dt); if (face != null) { const d = ((face - r.ry + Math.PI) % TAU + TAU) % TAU - Math.PI; r.ry += d * (1 - Math.exp(-(go ? 9 : 5) * dt)); }
    if (go) { const f = Math.atan2(face == null ? 0 : Math.sin(face), Math.cos(face)); r.x += Math.sin(f) * r.v * dt; r.z += Math.cos(f) * r.v * dt; }
    // nobody stands in front of a friend
    if (r.state !== 'eat') for (const q of this.acts) if (q !== r) { const dx = r.x - q.x, m = (r.hw + q.hw) * 0.92, dz = Math.abs(r.z - q.z); if (Math.abs(dx) < m && dz < 4.6 && r.id > q.id) { const s = (dx || 0.1) > 0 ? 1 : -1; r.x += s * dt * Math.min(3, (m - Math.abs(dx)) * 1.6 + 0.4); if (r.state === 'idle' && !this.speaking(r)) r.wait -= dt * 2; } }
    if (r.state !== 'eat') for (const b of this.bushes) { const dx = r.x - b.x, m = r.hw + 2.3; if (Math.abs(dx) < m && Math.abs(r.z - b.z) < 4) r.x += (dx < 0 ? -1 : 1) * dt * Math.min(4, (m - Math.abs(dx)) * 2 + 0.4); }
    // in the water: down to the belly, with a ring around it
    const wet = this.wetAt(r.x, r.z); if (wet && !r.in) { r.in = true; if (r.born > 1) this.splash(r.x, r.z, calm ? 3 : 7); } else if (!wet) r.in = false; r.wet = damp(r.wet, wet ? 1 : 0, 6, dt);
    const dance = this.danceT >= 0 && this.free(r), happy = r.joy > 0 || r.state === 'greet' && r.st < 1.35, q0 = r.c % 1, m = Math.min(1, r.v / 2.4);
    a.update(t, happy && !calm && !dance ? 'happy' : 'idle', dt); a.inner.rotation.x = 0; a.inner.rotation.z = 0; r.c += dt * (0.4 + r.v * (a.gait === 'legs' ? 0.24 : 0.3)); const c = r.c * TAU, q = r.c % 1;
    if (m > 0.05) {
      let y = 0, sq = 0, pitch = 0, roll = 0; const k = calm ? 0 : m * (1 - r.wet * 0.8);
      if (a.gait === 'legs') { y = Math.max(0, Math.sin(c)) * 0.3 * k; pitch = Math.cos(c) * 0.07 * k; sq = (Math.max(0, Math.sin(c)) - 0.4) * 0.05 * k; a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + [0, 3.1, 3.8, 0.7][i]) * 0.7 * m; }); }
      else if (a.gait === 'bird') { y = Math.abs(Math.sin(c)) * 0.22 * k; roll = Math.sin(c) * 0.12 * m; a.legs.forEach((l, i) => { l.rotation.x = Math.sin(c + i * Math.PI) * 0.9 * m; }); if (r.v > 5 && !calm) a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.5 + Math.sin(c * 2) * 0.4); }); }
      else { y = Math.sin(Math.PI * q) * (0.35 + Math.min(0.5, r.v * 0.06)) * k; sq = ((Math.sin(Math.PI * q) - 0.25) * 0.1 - Math.max(0, 1 - Math.min(q, 1 - q) * 8) * 0.12) * k; pitch = -Math.cos(Math.PI * q) * 0.1 * k; if (calm) roll = Math.sin(c) * 0.05 * m; }
      if (k > 0.7 && r.v > 5 && q < q0 && !r.in) this.fx.fx.puff({ x: r.x, y: 0.4, z: r.z }, 1, 0.7, 0xffeecb);
      a.inner.position.y = y / r.k; a.inner.rotation.set(pitch, 0, roll); a.inner.scale.set(1 - sq * 0.7, 1 + sq, 1 - sq * 0.7);
    } else for (const l of a.legs) l.rotation.x = damp(l.rotation.x, 0, 10, dt);
    if (dance) this.dance(r, calm);
    if (a.head) {
      // the big eyes look at the child, also from the side
      if (!dance && !dip) { const d = ((toMe - r.ry + Math.PI) % TAU + TAU) % TAU - Math.PI; r.nod = damp(r.nod || 0, clamp(d, -0.75, 0.75) * (happy ? 0.3 : 0.85), 4, dt); a.head.rotation.y = a.head.rotation.y * 0.35 + r.nod; const b = this.bubbles.find(b => Math.abs(b.x - r.x) < 5); if (b && !happy) a.head.rotation.x -= 0.22; }
      if (dip) a.head.rotation.x += dip * 0.34; if (r.state === 'greet' && calm) a.head.rotation.x += Math.sin(Math.min(1, r.st / 1.2) * TAU) * 0.16;
    }
    const e = r.born < 0.5 ? (calm ? r.born * 2 : pop(r.born * 2)) : 1; a.root.scale.setScalar(Math.max(0.001, r.k * e)); a.root.position.set(r.x, -r.wet * r.h * 0.2 + (r.wet > 0.5 ? Math.sin(t * 2 + r.c) * 0.05 : 0), r.z); a.root.rotation.y = r.ry; r.y = a.inner.position.y * r.k;
  }
  stroll(r) {
    const h = this.home.get(r.id), X = r.pal ? this.palX(r) : h.x; let best = null, m = -99;
    for (let i = 0; i < 6; i++) { const x = X + (Math.random() - 0.5) * 6, z = clamp((r.pal ? this.dry(X, r.z) : h.z) + (Math.random() - 0.5) * 4, Z0, Z1); let d = 9; for (const q of [...this.acts, ...this.bushes]) if (q !== r) d = Math.min(d, Math.abs((q.tx != null && q.state === 'walk' ? q.tx : q.x) - x) + Math.abs(q.z - z) * 0.35); if (h.p.id === 'pond' && !r.pal && !this.wetAt(x, z) && Math.random() < 0.7) d -= 4; if (h.p.id !== 'pond' && this.wetAt(x, z, 0.8)) d -= 20; if (d > m) { m = d; best = [x, z]; } }
    this.goTo(r, best[0], best[1], 2.4 + Math.random() * 1.2);
  }
  dry(x, z) { return this.wetAt(x, z, 1.6) ? 2.6 + (Math.abs(z) % 1) : z; }      // visitors wait on the front bank, only the pond's own animals swim
  wetAt(x, z, more = 0) { const [lx, lz, rx, rz] = LAKE, X = x - this.places[POND].x - lx; return (X / (rx - 0.7 + more)) ** 2 + ((z - lz) / (rz - 0.5 + more * 0.6)) ** 2 < 1; }
  dance(r, calm) {
    const a = r.a, b = this.danceT / BEAT, u = b % 1, s = Math.sin(b * Math.PI), bar = b % 8;
    if (calm) { a.inner.rotation.z = s * 0.07; if (a.head) a.head.rotation.z += s * 0.1; return; }
    const y = Math.sin(Math.PI * u), turn = bar > 6 ? (k => k * k * (3 - 2 * k) * TAU)((bar - 6) / 2) : 0, sq = (y - 0.4) * 0.1; a.inner.position.y = y * 0.65 * (1 - r.wet * 0.6) / r.k; a.inner.scale.set(1 - sq * 0.7, 1 + sq, 1 - sq * 0.7); a.inner.rotation.set(0, turn, s * 0.17);
    a.legs.forEach((l, i) => { l.rotation.x = a.gait === 'legs' ? (i < 2 ? -0.55 * Math.max(0, i ? s : -s) : 0) : Math.sin(b * Math.PI + i * Math.PI) * 0.5; }); a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.7 + s * 0.45); }); if (a.head) { a.head.rotation.y = 0; a.head.rotation.z = -s * 0.2; }
  }
  bite(r, q, calm) {
    const { Sound } = this.g; q.obj.scale.setScalar(Math.max(0.001, [1, 0.72, 0.46, 0.001][Math.min(3, q.bites)])); Sound.noiseHit(0.09, { vol: 0.16, freq: 1900 + q.bites * 300, q: 1.2 }); Sound.tone(300 + q.bites * 60, 0.07, { type: 'triangle', vol: 0.06, slide: 0.7 }); this.fx.fx.puff({ x: q.obj.position.x, y: q.obj.position.y + 0.3, z: q.obj.position.z + 0.3 }, 2, 0.5, 0xffe6b0);
    if (q.bites < 3) return; q.gone = true; r.food = null; r.state = 'greet'; r.st = 0; r.joy = calm ? 0 : 1.3; Sound.star(); this.hearts(r, 5, calm); if (!calm) this.fx.burst(this.v.set(r.x, r.h, r.z + 0.5), 14, 7, [0xffd23f, 0xff5c7a, 0xffffff]);
  }
  hearts(r, n, calm) { for (let i = 0; i < n; i++) this.cards.add({ cell: 0, t: -i * 0.14, x: r.x + (i - (n - 1) / 2) * 0.75, y: r.h * 0.9, z: r.z + 1, vy: calm ? 1.1 : 1.9, life: 1.7, s: 0.95 + (i % 2) * 0.35, rot: (i - 2) * 0.12, col: [0xff5c7a, 0xff94bd, 0xffd23f][i % 3] }); }
  splash(x, z, n) { this.g.Sound.noiseHit(0.28, { vol: 0.12, freq: 1500, q: 0.6 }); for (let i = 0; i < n; i++) { const a = i / n * TAU; this.cards.add({ cell: 3, x: x + Math.cos(a) * 0.6, y: 0.3, z: z + 0.3, vx: Math.cos(a) * 2.6, vz: Math.sin(a), vy: 4.5 + Math.random() * 2, g: 13, life: 0.75, s: 0.5 + Math.random() * 0.3, rot: -Math.cos(a) * 0.4 }); } }

  // ---------- hello: the call, then the name, one voice at a time ----------
  hello(r) {
    const calm = calmOn(); this.g.haptic('tick'); r.state = 'greet'; r.st = 0; if (r.food) { r.food.gone = true; r.food = null; }
    if (!calm) this.fx.fx.puff({ x: r.x, y: 0.5, z: r.z + 0.4 }, 4, 1, 0xfff0cf); const i = this.g.info(r.id);
    if (i && i.ch) { const m = $('zomedal'); m.src = medalURL(i.ch, BUBBLES[i.n % BUBBLES.length]); m.classList.remove('on'); void m.offsetWidth; m.classList.add('on'); this.medal = { r, t: 0 }; } else { this.medal = null; $('zomedal').classList.remove('on'); }
    if (this.saying === r.id) return this.g.Sound.pop();      // tapped again: it only hops again, its name is on the way
    return this.speak(r.id, i);
  }
  async speak(id, i) {
    const { Sound, Voice } = this.g, run = ++this.run, live = () => this.on && run === this.run, busy = Voice.busy || Sound.calling; this.saying = id; Voice.stop(); Sound.stopCall(); Sound.hush(false);
    if (busy) await nap(190); if (!live()) return; let d = 0;                                                                      // the cut-off call fades out first
    if (Sound.hasCall(id)) { d = await Sound.animalCall(id, 0.85, () => live() && !Voice.busy); if (!live()) return; }
    if (d) { Sound.hush(true); await nap(Math.min(d, 1.7) * 1000); if (!live()) return; if (Sound.calling) { Sound.stopCall(); await nap(180); if (!live()) return; } else await nap(80); Sound.hush(false); if (!live()) return; }
    if (i && Voice.hasClip(i.say)) await Voice.say(i.say); if (live()) this.saying = null;
  }

  // ---------- treats, ball, bubbles, dance ----------
  give(kind, x, z, who) {
    const { Sound, haptic } = this.g; this.treats = this.treats.filter(q => !q.gone || (this.scene.remove(q.obj), false)); if (this.treats.length >= 4) return Sound.click(); haptic('tick');
    const toss = x == null; if (toss) { x = this.cx + (Math.random() - 0.5) * 9; z = 1.6 + Math.random() * 1.4; } x = clamp(x, this.cx - this.half(z) + 2, this.cx + this.half(z) - 2); z = clamp(z, Z0 + 1, Z1 - 0.4);
    const obj = treatGeo()[kind].clone(); obj.children.forEach((m, i) => { m.userData.ink = treatGeo()[kind].children[i].userData.ink; }); this.scene.add(obj); const q = { kind, obj, x, z, y: toss ? 7 : 3.2, x0: toss ? this.cx : x, z0: toss ? 9 : z, t: 0, dur: toss ? 0.6 : 0.3, bites: 0, held: false }; this.treats.push(q); Sound.tone(520, 0.14, { type: 'sine', vol: 0.12, slide: 1.6 });
    const near = r => Math.hypot(r.x - x, (r.z - z) * 0.7) + (r.state === 'chase' ? 3 : 0), r = who && this.free(who) ? who : this.acts.filter(r => this.free(r) && Math.abs(r.x - this.cx) < this.half(r.z) + 1).sort((a, b) => near(a) - near(b))[0]; if (r) this.feed(r, q);
    return q;
  }
  feed(r, q) { q.r = r; r.food = q; r.state = 'eat'; r.st = 0; }
  treatStep(dt) {
    for (const q of this.treats) {
      q.t += dt; const p = q.obj.position, k = Math.min(1, q.t / q.dur);
      if (q.held && q.r) { const r = q.r, s = r.hw * 0.55 + 0.75; p.set(damp(p.x, r.x + Math.sin(r.ry) * s, 14, dt), damp(p.y, r.h * 0.2 - r.wet * r.h * 0.12, 14, dt), damp(p.z, r.z + Math.cos(r.ry) * s, 14, dt)); }
      else { const e = 1 - k; p.set(q.x0 + (q.x - q.x0) * k, (q.t > q.dur ? Math.abs(Math.sin(Math.min(1, (q.t - q.dur) / 0.3) * Math.PI)) * 0.5 : q.y * e * (1 - e * 0.35) + Math.sin(k * Math.PI) * 2) + (this.wetAt(q.x, q.z) ? 0.04 : 0), q.z0 + (q.z - q.z0) * k); q.obj.rotation.y = q.t < q.dur ? q.t * 7 : damp(q.obj.rotation.y % TAU, 0.3, 8, dt); }
      // nobody was free: the next one who is comes for it
      if (!q.gone && (!q.r || q.r.food !== q || !this.acts.includes(q.r))) { q.held = false; const r = this.acts.filter(r => this.free(r) && r.born > 0.4).sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0]; if (r) this.feed(r, q); }
      if (q.gone) this.scene.remove(q.obj);
    }
    this.treats = this.treats.filter(q => !q.gone);
  }
  throwBall(x) {
    const { Sound, haptic } = this.g; haptic('tick'); Sound.whoosh();
    if (!this.ball) { const G = new THREE.Group(), b = new Batch(); const m = new THREE.Mesh(ballGeo(), cel(0xffffff, { vertexColors: true })); G.add(m); const ink = treatInk(); G.add(ink); G.scale.setScalar(1); this.scene.add(G); this.ball = { G, m, r: 1 }; }
    const b = this.ball; Object.assign(b, { x: this.cx + (Math.random() - 0.5) * 6, y: 9, z: -0.5, vx: (Math.random() - 0.5) * 6, vy: 1, vz: -1, fun: 24, cool: 0 }); this.chase();
  }
  chase() { const b = this.ball; [...this.acts].filter(r => this.free(r) && Math.abs(r.x - this.cx) < this.half(r.z)).sort((a, c) => Math.abs(a.x - b.x) - Math.abs(c.x - b.x)).slice(0, 3).forEach((r, i) => { r.state = 'chase'; r.st = 0; r.off = [0, 1.4, -1.4][i]; }); }
  kick(dx, dz, up, soft) { const b = this.ball, calm = calmOn(), n = Math.hypot(dx, dz) || 1, p = calm ? 4 : 7.5; b.vx = dx / n * p; b.vz = dz / n * p * 0.5; b.vy = calm ? 3 : up; b.cool = 0.55; this.g.Sound.tone(210, 0.12, { type: 'sine', vol: soft ? 0.1 : 0.16, slide: 1.7 }); }
  ballStep(dt, calm) {
    const b = this.ball; if (!b) return; b.fun -= dt; b.cool -= dt; b.vy -= 20 * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; const wet = this.wetAt(b.x, b.z), fl = wet ? b.r * 0.55 : b.r;
    if (b.y < fl) { b.y = fl; if (b.vy < -3.5) { if (wet) this.splash(b.x, b.z, 5); else this.g.Sound.tone(150, 0.1, { type: 'sine', vol: Math.min(0.1, -b.vy * 0.012), slide: 0.7 }); } b.vy = b.vy < -1.6 ? -b.vy * (calm ? 0.35 : wet ? 0.3 : 0.62) : 0; const f = Math.exp(-(wet ? 2.4 : 0.9) * dt); b.vx *= f; b.vz *= f; }
    const e = this.half(b.z) - 2.2; if (b.x > this.cx + e) { b.x = Math.max(this.cx + e, b.x - 30 * dt); b.vx = -Math.abs(b.vx) * 0.7; } if (b.x < this.cx - e) { b.x = Math.min(this.cx - e, b.x + 30 * dt); b.vx = Math.abs(b.vx) * 0.7; } if (b.z > 3) { b.z = 3; b.vz = -Math.abs(b.vz); } if (b.z < -7) { b.z = -7; b.vz = Math.abs(b.vz); }
    b.m.rotation.z -= b.vx * dt / b.r; b.m.rotation.x += b.vz * dt / b.r; b.G.position.set(b.x, b.y, b.z);
    if (b.fun > 0 && b.cool < 0) for (const r of this.acts) if (r.state === 'chase' && b.y < r.h * 0.8 && Math.hypot(r.x - b.x, r.z - b.z) < r.hw + 1.7) { const side = Math.abs(b.x - this.cx) > e * 0.6 ? Math.sign(this.cx - b.x) : Math.sign(b.x - r.x) || 1; this.kick(side + (Math.random() - 0.5) * 0.5, (Math.random() - 0.5) * 1.4, 7 + Math.random() * 3, true); if (!calm) { r.joy = 0.7; r.st = 0; } break; }
    if (b.fun > 0 && Math.random() < dt * 0.5 && !this.acts.some(r => r.state === 'chase')) this.chase();
  }
  bubbleStep(dt, calm) {
    if (this.blow > 0 && (this.blowT -= dt) < 0 && this.bubbles.length < 18) { this.blow--; this.blowT = 0.13; const c = [0xffffff, 0xffd9ee, 0xd6f2ff, 0xe9deff, 0xfff3c4]; this.bubbles.push({ x: this.cx + (Math.random() - 0.5) * 7, y: 0.8, z: 4.4, s: 1.5 + Math.random() * 1.3, t: Math.random() * 6, vx: (Math.random() - 0.5) * (this.half() * 0.34), vy: 1.5 + Math.random() * 0.8, col: c[(Math.random() * 5) | 0] }); }
    const top = 11.5; for (const b of this.bubbles) { b.t += dt; b.vx *= Math.exp(-0.25 * dt); b.x += (b.vx + Math.sin(b.t * 1.3) * 0.5) * dt; b.y += b.vy * (calm ? 0.7 : 1) * (b.y > 5 ? 0.55 : 1) * dt; b.z = damp(b.z, 1, 0.5, dt); if (b.y > top || Math.abs(b.x - this.cx) > this.half() + 5) b.gone = true;
      if (!b.gone && b.t > 7 && !calm && Math.random() < dt * 0.35) { const r = this.acts.find(r => this.free(r) && Math.abs(r.x - b.x) < 1.4 && b.y < r.h + 2.6); if (r) { r.joy = 0.9; this.burst(b); } } }
    this.bubbles = this.bubbles.filter(b => !b.gone);
  }
  burst(b) { b.gone = true; const { Sound } = this.g; Sound.tone(700 + Math.random() * 500, 0.1, { type: 'sine', vol: 0.16, slide: 1.8 }); Sound.noiseHit(0.05, { vol: 0.08, freq: 4200 }); this.fx.fx.add({ x: b.x, y: b.y, z: b.z, cell: 1, life: 0.28, s0: b.s, s1: b.s * 1.8, col: 0xffffff, fade: 1 }); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + 0.3; this.fx.fx.add({ x: b.x, y: b.y, z: b.z, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4 + 1, g: 7, cell: 2, life: 0.45, s0: 0.8, s1: 0.4, rot: a, col: [0xffd23f, 0xff94bd, 0x5db8ff][i % 3] }); } }
  startDance() { const { Sound, haptic } = this.g; haptic('tick'); if (this.danceT >= 0) { this.danceT = this.danceT % (BEAT * 16); return; } this.danceT = 0; this.beat = -1; if (this.ball) this.ball.fun = 0; this.wasMusic = Sound.musicPlaying; Sound.stopMusic(); for (const r of this.acts) if (r.state === 'walk' || r.state === 'chase') r.state = 'idle'; }
  danceStep(dt, calm) {
    if (this.danceT < 0) return; const { Sound } = this.g; this.danceT += dt; const b = Math.floor(this.danceT / BEAT * 2);
    if (b !== this.beat) { this.beat = b; const n = TUNE[(b >> 1) % 16], m = n[b & 1], hz = q => 440 * Math.pow(2, (q - 69) / 12); if (b >= 32) { this.danceT = -1; if (this.wasMusic) Sound.startMusic(); for (const r of this.acts) if (this.free(r)) { r.joy = calm ? 0 : 1; r.wait = 2 + Math.random() * 3; } return; }
      if (m) { Sound.tone(hz(m), 0.24, { type: 'triangle', vol: 0.15 }); Sound.tone(hz(m + 12), 0.12, { type: 'sine', vol: 0.04 }); } if (!(b & 1)) { Sound.tone(hz([48, 43, 53, 43][(b >> 2) % 4]), 0.22, { type: 'triangle', vol: 0.16 }); Sound.noiseHit(0.05, { vol: (b >> 1) & 1 ? 0.12 : 0.05, freq: (b >> 1) & 1 ? 2400 : 6500 }); }
      const who = this.acts.filter(r => this.free(r)); if (who.length) { const r = who[b % who.length]; this.cards.add({ cell: 1, x: r.x + (b & 1 ? 1 : -1) * r.hw * 0.8, y: r.h * 0.95, z: r.z + 0.6, vx: (b & 1 ? 0.6 : -0.6), vy: 2, life: 1.5, s: 1.35, rot: (Math.random() - 0.5) * 0.5, col: [0xff5c7a, 0xffd23f, 0x5db8ff, 0xa98bff, 0x7fd35f][b % 5] }); } }
  }
  shakeBush(b) {
    const { Sound, haptic } = this.g, n = this.g.next(); haptic('tick'); Sound.rustle(); b.shake = 1; this.fx.burst(this.v.set(b.x, 2.4, b.z + 1), calmOn() ? 4 : 12, 5, [0x6fcf57, 0x46a83f, 0xff6b8b], 0.8);
    if (!n) return; const el = $('zoroad'); el.querySelector('.md').src = medalURL(n.ch, n.color); el.classList.remove('hidden', 'on'); void el.offsetWidth; el.classList.add('on'); el.classList.toggle('l', this.dir < 0); this.road = { b, t: 0 };
  }

  // ---------- every frame ----------
  frame(dt) {
    if (!this.on) return; const calm = calmOn(), cam = this.cam; this.t += dt; this.size();
    // slide: the finger, its swing, or on the way to a place
    if (this.glide != null) { const d = this.glide - this.cx; this.cx += Math.sign(d) * Math.min(Math.abs(d), Math.max(3, Math.min(120, Math.abs(d) * 3.2)) * dt); if (Math.abs(d) < 0.15) this.glide = null; }
    else if (this.want != null) { this.cx = damp(this.cx, this.want, 2.2, dt); if (Math.abs(this.cx - this.want) < 0.1) this.want = null; }
    else if (![...this.ptr.values()].some(p => p.drag)) { this.cx += this.vx * dt; this.vx *= Math.exp(-3.2 * dt); }
    this.cx = this.lim(this.cx); cam.position.set(this.cx, 8.2, 26); cam.lookAt(this.cx, 2.75, -3); cam.updateMatrixWorld(); this.sky.position.x = this.cx * 0.8; this.clouds.rotation.y += calm ? 0 : dt * 0.004;
    if ((this.queue -= dt) < 0) { this.queue = 0.12; this.cast(false); this.mark(); }
    for (const r of this.acts) this.step(r, dt, calm); this.treatStep(dt); this.ballStep(dt, calm); this.bubbleStep(dt, calm); this.danceStep(dt, calm);
    for (const b of this.bushes) { if (b.shake > 0) b.shake -= dt * 1.1; const s = Math.max(0, b.shake), br = Math.sin(this.t * 1.7 + b.ph) * 0.025; b.G.visible = Math.abs(b.x - this.cx) < this.half() + 5; b.leafs.rotation.z = Math.sin(s * 30) * s * (calm ? 0.04 : 0.13); b.leafs.scale.set(1 - br, 1 + br, 1 - br); }
    this.spots(); this.cards.draw(dt, this.bubbles); this.fx.update(dt); this.overlay(dt); this.g.renderer.render(this.scene, cam); this.health(dt);
  }
  // soft spots under everybody; in the water a ring instead
  spots() {
    const d = this.o, S = this.shade, R = this.rings; let n = 0, m = 0; const put = (M, i, x, z, w, h) => { d.position.set(x, 0.06, z); d.rotation.set(0, 0, 0); d.scale.set(w, 1, h); d.updateMatrix(); M.setMatrixAt(i, d.matrix); };
    for (const r of this.acts) { if (r.born < 0) continue; const k = Math.min(1, r.born * 2); if (r.wet < 0.5) { const s = r.hw * 2.9 * Math.max(0.55, 1 - r.y * 0.12) * k; put(S, n++, r.x, r.z, s, s * 0.8); } else if (m < 12) { const s = r.hw * (2.9 + Math.sin(this.t * 2.4 + r.c) * 0.22); put(R, m++, r.x, r.z + 0.1, s, s * 0.85); } }
    for (const b of this.bushes) if (b.G.visible && n < 24) put(S, n++, b.x, b.z, 6, 4); if (this.ball && !this.wetAt(this.ball.x, this.ball.z)) { const s = 3.2 * Math.max(0.4, 1 - this.ball.y * 0.07); put(S, n++, this.ball.x, this.ball.z, s, s * 0.8); }
    S.count = n; R.count = m; S.visible = n > 0; R.visible = m > 0; S.instanceMatrix.needsUpdate = R.instanceMatrix.needsUpdate = true;
  }
  // a weak phone gets fewer animals
  health(dt) { if (this.t < 3 || dt >= 0.05 * 1.01) return; this.slow = damp(this.slow || 0.016, dt, 0.5, dt); if (this.slow > 0.034 && this.less < 4) { this.less += 2; this.slow = 0.016; } }
  scr(x, y, z) { const v = this.v.set(x, y, z).project(this.cam); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }
  unit(z) { return innerHeight / (2 * Math.tan(this.cam.fov * Math.PI / 360) * (this.cam.position.z - z)); }     // pixels per unit there
  overlay(dt) {
    const m = $('zomedal'), M = this.medal; if (M) { M.t += dt; if (M.t > 3.4 || !this.acts.includes(M.r)) { m.classList.remove('on'); this.medal = null; } else { const r = M.r, s = m.offsetWidth, [x, y] = this.scr(r.x + r.hw * 1.15 * -this.dir, r.h * 0.98 + 0.5, r.z); m.style.transform = `translate(${clamp(x - s / 2, 6, innerWidth - s - 6)}px,${Math.max(innerHeight * 0.15, y - s * 0.72)}px)`; } }
    const e = $('zoroad'), Q = this.road; if (Q) { Q.t += dt; if (Q.t > 7 || !Q.b.G.visible) { e.classList.add('hidden'); this.road = null; } else { const [x, y] = this.scr(Q.b.x, 4.2, Q.b.z), w = e.offsetWidth, h = e.offsetHeight; e.style.transform = `translate(${clamp(x - w / 2, 8, innerWidth - w - 8)}px,${clamp(y - h, innerHeight * 0.15, innerHeight * 0.6)}px)`; } }
  }

  // ---------- fingers ----------
  wire() {
    const pad = $('zopad'); if (!pad) return; const end = (e, cancel) => { const p = this.ptr && this.ptr.get(e.pointerId); if (!p) return; this.ptr.delete(e.pointerId); if (p.drag) { this.vx = clamp(p.v, -46, 46); if (performance.now() - p.at > 90) this.vx = 0; } else if (!cancel && this.on) this.tap(e.clientX, e.clientY); };
    pad.addEventListener('pointerdown', e => { if (!this.on || performance.now() - this.openAt < 420) return; e.preventDefault(); this.vx = 0; try { pad.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } this.ptr.set(e.pointerId, { x: e.clientX, x0: e.clientX, y0: e.clientY, at: performance.now(), v: 0, drag: false }); });
    pad.addEventListener('pointermove', e => { const p = this.ptr && this.ptr.get(e.pointerId); if (!p || !this.on) return; if (!p.drag && Math.abs(e.clientX - p.x0) > 14 && ![...this.ptr.values()].some(q => q.drag)) { p.drag = true; p.x = e.clientX; this.want = this.glide = null; } if (!p.drag) return; const u = 1 / this.unit(0), dx = -(e.clientX - p.x) * u, now = performance.now(), dt = Math.max(4, now - p.at) / 1000; this.cx = this.lim(this.cx + dx); p.v = p.v * 0.5 + dx / dt * 0.5; p.x = e.clientX; p.at = now; });
    pad.addEventListener('pointerup', e => end(e)); pad.addEventListener('pointercancel', e => end(e, true));
    $('zoroad').addEventListener('click', () => { const n = this.g.next(); if (n) { this.g.Sound.click(); n.go(); } });
  }
  tap(x, y) {
    for (const b of this.bubbles) { const [X, Y] = this.scr(b.x, b.y, b.z), R = b.s * 0.5 * this.unit(b.z) + 14; if (!b.gone && Math.hypot(X - x, Y - y) < R) { this.g.haptic('tick'); this.burst(b); return 'bubble'; } }
    if (this.ball) { const b = this.ball, [X, Y] = this.scr(b.x, b.y, b.z); if (Math.hypot(X - x, Y - y) < b.r * this.unit(b.z) + 12) { this.g.haptic('tick'); this.kick(x < X ? 1 : -1, -0.4, 11); b.fun = 24; this.chase(); return 'ball'; } }
    const r = this.hit(x, y); if (r) { this.hello(r); return r.id; }
    const b = this.bushes.filter(b => b.G.visible).find(b => { const [X, Y] = this.scr(b.x, 1.8, b.z), u = this.unit(b.z); return Math.abs(X - x) < 3 * u && Math.abs(Y - y) < 2.4 * u; }); if (b) { this.shakeBush(b); return 'bush'; }
    // the grass: a friend trots over to see; the water: a splash
    const g = this.floor(x, y); if (!g) return null; if (this.wetAt(g.x, g.z)) this.splash(g.x, g.z, 7); else this.fx.fx.puff({ x: g.x, y: 0.4, z: g.z }, 4, 0.9, 0xfff0cf); if (g.z < Z0 - 2 || g.z > Z1 + 3) return null;
    const q = this.acts.filter(r => r.state === 'idle' || r.state === 'walk').sort((a, b) => Math.abs(a.x - g.x) - Math.abs(b.x - g.x))[0]; if (q) this.goTo(q, g.x, g.z, 5.5); return 'grass';
  }
  hit(x, y) { let best = null, m = 1; for (const r of this.acts) if (r.born > 0.2) { const u = this.unit(r.z), [X, Y] = this.scr(r.x, r.h * 0.5 - r.wet * r.h * 0.2 + r.y, r.z), q = Math.hypot((X - x) / (r.hw * u + 12), (Y - y) / (r.h * 0.5 * u + 12)) - r.z * 0.01; if (q < m) { m = q; best = r; } } return best; }
  floor(x, y) { const v = this.v.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.5).unproject(this.cam).sub(this.cam.position); if (v.y > -0.02) return null; const k = -this.cam.position.y / v.y; return { x: this.cam.position.x + v.x * k, z: this.cam.position.z + v.z * k }; }

  // ---------- the buttons ----------
  nav() {
    const box = $('zonav'); box.innerHTML = PLACES.map((p, i) => `<button data-p="${i}" aria-label="${this.g.ui().zooPlaces[i]}">${I(PIC[p.id])}</button>`).join('');
    box.querySelectorAll('button').forEach(b => b.addEventListener('click', () => { this.g.Sound.click(); this.g.haptic('tick'); this.want = null; this.vx = 0; this.glide = this.lim(this.places[+b.dataset.p].x); this.mark(); })); this.at = -1; this.mark();
  }
  mark() { const x = this.want0(), i = this.places.reduce((m, p, k) => (Math.abs(p.x - x) < Math.abs(this.places[m].x - x) ? k : m), 0); if (i === this.at) return; this.at = i; [...$('zonav').children].forEach((b, k) => b.classList.toggle('on', k === i)); }
  tray() {
    const box = $('zotray'), names = this.g.ui().zooTray, cell = ([k, svg], i, cls) => `<button class="${cls}" data-k="${k}" aria-label="${names[k]}">${svg}</button>`; box.innerHTML = '<div class="tr">' + TREATS.map((t, i) => cell(t, i, 'tt')).join('') + '</div>' + '<div class="ty">' + TOYS.map((t, i) => cell(t, i, 'tb')).join('') + '</div>';
    for (const b of box.querySelectorAll('.tb')) b.addEventListener('click', () => { const k = b.dataset.k; this.press(b); if (k === 'ball') this.throwBall(); else if (k === 'bubbles') { this.g.haptic('tick'); this.g.Sound.tone(420, 0.3, { type: 'sine', vol: 0.1, slide: 2 }); this.blow = Math.min(12, this.blow + 9); this.blowT = 0; } else this.startDance(); });
    // a treat: pull it into the park, or just tap it
    for (const b of box.querySelectorAll('.tt')) {
      let p = null; const over = (x, y) => y < box.getBoundingClientRect().top - 4, drop = () => { if (!p) return; p.el.remove(); p = null; b.classList.remove('out'); };
      b.addEventListener('pointerdown', e => { if (p || performance.now() - this.openAt < 420) return; e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } const el = document.createElement('div'); el.className = 'zoghost'; el.innerHTML = b.innerHTML; document.body.appendChild(el); p = { id: e.pointerId, x: e.clientX, y: e.clientY, el }; b.classList.add('out'); el.style.transform = `translate(${p.x}px,${p.y}px)`; });
      b.addEventListener('pointermove', e => { if (p && e.pointerId === p.id) { p.moved = p.moved || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 16; p.el.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; } });
      b.addEventListener('pointerup', e => { if (!p || e.pointerId !== p.id) return; const m = p.moved, { clientX: x, clientY: y } = e; drop(); if (!this.on) return; this.press(b); if (m && over(x, y)) { const r = this.hit(x, y), g = this.floor(x, y); if (r) this.give(b.dataset.k, r.x + 1.6, r.z + 1, r); else if (g) this.give(b.dataset.k, g.x, g.z); else this.give(b.dataset.k); } else this.give(b.dataset.k); });
      b.addEventListener('pointercancel', drop); b.addEventListener('click', e => { if (e.detail === 0) this.give(b.dataset.k); });       // keyboard and tests; a finger was handled above
    }
  }
  press(b) { b.classList.remove('hit'); void b.offsetWidth; b.classList.add('hit'); }
}

// ---------- small shared things ----------
let RING = null; const ringTex = () => RING || (RING = canvasTexture(128, 128, g => { g.lineWidth = 6; g.strokeStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.arc(64, 64, 58, 0, TAU); g.stroke(); g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(64, 64, 46, 0.4, 2.4); g.stroke(); g.beginPath(); g.arc(64, 64, 46, 3.6, 5.4); g.stroke(); }));
let BUSH = null;
// the bush somebody sleeps in, and its wooden sign with a paw and a question mark
function bushMesh() {
  if (BUSH) return BUSH; BUSH = new THREE.Group(); const g = geo(), b = new Batch(); PROPS.bush(b, 0, 0, 1.62, 0x58bd4c); b.list = b.list.filter(p => p.m.elements[13] > 0.06); b.build(BUSH, { cast: false, ink: [0.02, 0.07] });
  b.add(g.cyl, 0xb97a4a, 0, 0.6, 2.1, 0, 0, 0, 0.16, 1.4, 0.16); b.add(g.box, 0xe8ad6c, 0, 1.5, 2.2, -0.08, 0, 0.03, 1.95, 1.6, 0.2); const G = new THREE.Group(); b.build(G, { cast: false, ink: [0.02, 0.07] });
  const tex = canvasTexture(256, 208, c => { c.fillStyle = '#8a5232'; const o = (x, y, r, q = r, a = 0) => { c.beginPath(); c.ellipse(x, y, r, q, a, 0, TAU); c.fill(); }; o(92, 132, 44, 36); o(40, 92, 15, 21, -0.4); o(74, 62, 16, 24, -0.1); o(112, 62, 16, 24, 0.1); o(146, 92, 15, 21, 0.4); c.font = `800 150px ${FONT}, sans-serif`; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = 20; c.strokeStyle = '#1c1216'; c.strokeText('?', 200, 156); c.fillStyle = '#ff5c7a'; c.fillText('?', 200, 156); });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.46), new THREE.MeshBasicMaterial({ map: tex, transparent: true })); s.material.userData.shared = true; s.position.set(0, 1.5, 2.33); s.geometry.rotateZ(0.03).rotateX(-0.08).translate(0, 1.5, 2.33); s.position.set(0, 0, 0); G.add(s);
  for (const m of [...G.children]) { m.userData.sign = true; BUSH.add(m); } return BUSH;
}
const treatInk = () => { const b = new Batch(), G = new THREE.Group(); b.add(geo().ball, 0xffffff, 0, 0, 0); b.build(G, { cast: false, ink: [0.03, 0.08] }); return G.children.find(m => m.userData.ink); };

// ---------- the zoo's gate on top of the sticker book ----------
export function gateArt(label) {
  const pr = KIT.PROP, pal = KIT.PAL.letter, r = () => 0.1, post = x => P(`M${x - 13} 128V34H${x + 13}V128z`, '#c98b52') + F(`M${x + 4} 126V36H${x + 11.500}V126z`, '#a86a3c') + L(`M${x - 8} 60h9M${x - 6} 86h11M${x - 8} 108h8`, '#8a5232', 2.4) + P(`M${x - 18} 36V26H${x + 18}V36z`, '#ffd23f') + O(x, 17, 10, '#ff5c7a', 3) + O(x - 3, 13, 2.6, '#ffffffcc');
  return `<svg class="gart" viewBox="0 0 520 130" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><linearGradient id="zg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5fb6f5"/><stop offset=".7" stop-color="#c9efff"/></linearGradient></defs>`
    + F('M-300 -200H820V130H-300z', 'url(#zg)') + F('M-300 84Q-120 40 60 74T330 60T560 74T820 60V130H-300z', '#8adba0') + F('M-300 100Q-60 70 140 94T420 84T820 92V130H-300z', '#86d862') + L('M-300 100Q-60 70 140 94T420 84T820 92', '#b2ec83', 4)
    + [[-150, 118, 1, 'pine'], [-90, 112, 0.9, 'oak'], [28, 112, 0.94, 'oak'], [80, 116, 0.86, 'pine'], [444, 114, 0.9, 'pine'], [492, 112, 0.98, 'oak'], [600, 112, 0.9, 'oak'], [660, 118, 1, 'pine']].map(([x, y, s, k]) => at(x, y, s, pr[k].f(r, pal))).join('')
    + P('M196 130Q232 106 240 90H280Q288 106 324 130z', '#f3dba0', 0) + [-240, -148, -56, 36, 128].map(x => at(x, 128, 1, pr.fence.f())).join('') + [392, 484, 576, 668, 760].map(x => at(x, 128, 1, pr.fence.f())).join('')
    + P('M186 128V74Q200 62 222 60V128zM334 128V74Q320 62 298 60V128z', '#e8ad6c') + L('M198 126V70M210 126V65M322 126V70M310 126V65M187 98H221M299 98H333', '#a86a3c', 2.6) + post(176) + post(344)
    + P('M150 66Q148 20 160 18Q260 -8 360 18Q372 20 370 66Q260 40 150 66z', '#8a5cf6', 3.4) + F('M153 62Q260 36 367 62L367.600 54Q260 28 152.600 54z', '#6a3fd0') + L('M164 27Q200 17 232 13.500', '#c8b2ff', 4)
    + `<text x="260" y="41" text-anchor="middle" font-size="31" font-weight="800" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round" paint-order="stroke">${label}</text>` + at(142, 126, 0.9, pr.flowers.f(() => 0.1)) + at(380, 126, 0.9, pr.flowers.f(() => 0.5)) + '</svg>';
}
// a die-cut sticker from an animal's picture: white (or golden) paper round it, one ink line outside
const CUT = new Map();
export function sticker(src, gold) {
  const key = (gold ? 'g' : 'w') + src.length + src.slice(-60); if (CUT.has(key)) return Promise.resolve(CUT.get(key));
  return new Promise(ok => { const im = new Image(); im.onload = () => { const S = 200, m = 15, c = document.createElement('canvas'), q = document.createElement('canvas'); c.width = c.height = q.width = q.height = S; const g = c.getContext('2d'), h = q.getContext('2d'), w = S - 2 * m;
    const tint = f => { h.globalCompositeOperation = 'source-over'; h.clearRect(0, 0, S, S); h.drawImage(im, m, m, w, w); h.globalCompositeOperation = 'source-in'; h.fillStyle = f; h.fillRect(0, 0, S, S); }, ring = R => { for (let i = 0; i < 28; i++) g.drawImage(q, Math.cos(i / 28 * TAU) * R, Math.sin(i / 28 * TAU) * R); };
    tint(INK); ring(11.500); tint(gold ? '#ffd23f' : '#ffffff'); ring(9); if (gold) { tint('#fff3b8'); ring(4.500); } g.drawImage(im, m, m, w, w); const u = c.toDataURL('image/png'); CUT.set(key, u); ok(u); }; im.onerror = () => ok(src); im.src = src; });
}
