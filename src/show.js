// The finish scene: the new friend leaps onto a little round stage in front of turning sun rays, the kart hops in and
// parks beside it, and the parade friends get their places. Also the drawing on the storybook signs (letter medal,
// ribbon, stars) that the finish card, the letter card and the board games' end card share.
import * as THREE from 'three';
import { FONT, drawSyllable } from './text.js';
import { cel, outline, smoothNormals, inkMaterial, INK } from './toon.js';
import { calmOn } from './parade.js';

const TAU = Math.PI * 2, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), step = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
const LINE = '#' + INK.toString(16);

// ---------- the scene ----------
const LEAP = 0.12, LAND = 0.52, POSE = 2.1, HOP = 0.8, PARK = 1.3;                 // seconds after the start: jump, landing, end of the pose, the kart's hop
const TAN = Math.tan(29 * Math.PI / 180);                                          // half the camera's field of view
const SIGN = 0.385;                                                                // the part of the screen's width the sign takes

let RAYS = null, STEP_GEO = null;
function rays() {
  if (!RAYS) {
    const g = new THREE.PlaneGeometry(2, 2); g.userData.shared = true;
    RAYS = [g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: 0 }, k: { value: 1 } },
      vertexShader: 'varying vec2 p; void main(){ p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
      fragmentShader: `varying vec2 p; uniform float t; uniform float k; void main(){ float r = length(p), a = atan(p.y, p.x) + t, s = cos(a * 11.), w = fwidth(s) + .02;
        float ray = smoothstep(-w, w, s), fade = 1. - smoothstep(.5 * k, .98 * k, r), core = 1. - smoothstep(.1, .62, r);
        vec3 c = mix(vec3(1., .93, .66), vec3(1., .7, .13), ray); c = mix(c, vec3(1., .97, .82), core * .75);
        gl_FragColor = vec4(c, fade * mix(.62, .96, max(ray, core)));\n#include <colorspace_fragment>\n}` })];
    RAYS[1].userData.shared = true;
  }
  return new THREE.Mesh(...RAYS);
}
// a round circus step: red and cream panels, a golden rim, a cream top (radius 1, height 1)
function stepGeo() {
  if (STEP_GEO) return STEP_GEO;
  const pos = [], col = [], c = new THREE.Color(), N = 48, prof = [[1, 0, 0xff5c7a], [0.97, 0.74, 0xff5c7a], [1.05, 0.74, 0xffc93a], [1.05, 0.96, 0xffc93a], [1.0, 1, 0xffc93a], [0.9, 1, 0xfff3d6], [0, 1, 0xfff3d6]];
  for (let i = 0; i < N; i++) for (let k = 0; k < prof.length - 1; k++) {
    const [r0, y0, h0] = prof[k], [r1, y1] = prof[k + 1], a = i / N * TAU, b = (i + 1) / N * TAU, P = (r, y, q) => [Math.sin(q) * r, y, Math.cos(q) * r];
    c.set(k === 0 && (i >> 2) % 2 ? 0xfff3d6 : k === 4 ? 0xffc93a : k >= 5 ? 0xfff3d6 : k === 1 ? 0xffc93a : h0);
    for (const v of [P(r0, y0, a), P(r0, y0, b), P(r1, y1, b), P(r0, y0, a), P(r1, y1, b), P(r1, y1, a)]) { pos.push(...v); col.push(c.r, c.g, c.b); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.computeVertexNormals(); g.userData.shared = true; return STEP_GEO = g;
}

// the apples on the table: each one drawn as one painted mesh and one ink line instead of seven meshes
let APPLE = null;
export function oneMesh(g) {
  if (!APPLE) {
    g.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(g.matrixWorld).invert(), M = new THREE.Matrix4(), v = new THREE.Vector3();
    const geo = all => {
      const pos = [], nor = [], col = [], idx = [];
      g.traverse(o => {
        if (!o.isMesh || o.userData.ink || (!all && o.material.transparent)) return;
        const at = pos.length / 3, q = o.geometry, c = o.material.transparent ? new THREE.Color(0xffc4c0) : o.material.color, N = new THREE.Matrix3().getNormalMatrix(M.multiplyMatrices(inv, o.matrixWorld));
        for (let i = 0; i < q.attributes.position.count; i++) { v.fromBufferAttribute(q.attributes.position, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(q.attributes.normal, i).applyMatrix3(N).normalize(); nor.push(v.x, v.y, v.z); col.push(c.r, c.g, c.b); }
        for (let i = 0; i < q.index.count; i++) idx.push(q.index.getX(i) + at);
      });
      const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); G.setIndex(idx); G.userData.shared = true; return G;
    };
    APPLE = [geo(true), smoothNormals(geo(false))];
  }
  const m = new THREE.Mesh(APPLE[0], cel(0xffffff, { vertexColors: true })), o = new THREE.Mesh(APPLE[1], inkMaterial(0.022, 0.07)); m.castShadow = true; o.userData.ink = true; o.raycast = () => {}; g.clear(); g.add(m, o);
}

export class Finish {
  // g: { S, camera, Sound, kart(), fx (confetti) }
  constructor(g) { this.g = g; this.on = false; }
  // how the picture is cut: the camera's distance, and where on the screen (0..1 of the width) things stand
  frame(number, wide = 0) {
    const A = this.g.camera.aspect, tall = A < 1.6;
    if (number) {
      if (!tall) wide *= 1.16;                                                      // its front edge is nearer to the camera
      const D = clamp((wide + (tall ? 6.8 : 7.8)) / ((0.985 - SIGN) * 2 * TAN * A), 13, 21);
      return { D, a: 0.03, hero: SIGN + 0.012 + (wide / 2 + 0.3) / (2 * TAN * A * D), tall };
    }
    return { D: 10.6 * Math.pow(Math.max(1, 2.16 / A), 0.8), a: 0.12, hero: tall ? 0.615 : 0.6, tall };
  }
  // a place in the enclosure from a place on the screen: f across, z towards the camera
  at(f, z, y = 0.36) {
    const F = this.f, w = TAN * this.g.camera.aspect, x = (2 * f - 1) * w * (F.D - z) - (2 * F.hero - 1) * w * F.D, s = Math.sin(F.a), c = Math.cos(F.a);
    return new THREE.Vector3(c * x + s * z, y, -s * x + c * z);
  }
  // called before the enclosure is planted: nothing may grow where the stage, the kart or the friends will stand
  plan(number, wide) { this.f = this.frame(number, wide); const k = this.kartSpot(number), w = number ? wide / 2 + 2.6 : 4.6; return (x, z) => Math.abs(x) < w || Math.hypot(x - k.x, z - k.z) < 4.4; }
  // how many trees would stand between the camera and a stage at c (dir: from the stage to the road), or on the stage
  hidden(c, dir, F, trees) {
    const w = TAN * this.g.camera.aspect, mid = -(2 * F.hero - 1) * w * F.D; let n = 0;
    for (const t of trees) {
      const x = t.x - c.x, z = t.z - c.z, far = x * dir.x + z * dir.z, side = x * dir.z - z * dir.x;
      if (x * x + z * z < 100 || (far > 0 && far < F.D + 2 && Math.abs(side - mid) < w * Math.max(0, F.D - far) + 3.5)) n++;
    }
    return n;
  }
  kartSpot(number) { const t = this.f.tall; return number ? this.at(0.905, -0.8) : this.at(t ? 0.865 : 0.868, t ? -0.6 : -2.9); }

  // hero: the friend or thing of the level (null on number levels)
  build(stage, hero, number) {
    const calm = calmOn(), G = stage.group; this.stage = stage; this.hero = hero; this.number = number; this.on = false; this.landed = calm; this.parked = calm; this.cheers = 0;
    const r = this.rays = rays(), size = number ? 13 : 12.5; r.position.copy(this.at(this.f.hero, number ? -6 : -5.6)); r.position.y = number ? 4 : 5.1; r.rotation.y = this.f.a; r.userData.size = size; r.scale.setScalar(calm ? size : 0.001); G.add(r);
    stage.spots = (this.f.tall ? [[0.445, 3.0, 2.5], [0.775, 3.6, 2.4], [0.945, 3.0, 2.3]] : [[0.448, 1.7, 2.35], [0.735, 2.3, 2.15], [0.925, 3.0, 1.75]]).map(([f, z, h]) => { const p = this.at(f, z); return [p.x, p.z, h]; });
    this.park = this.kartSpot(number);
    if (!hero) return;
    // every friend is about equally large in the picture, whatever its size in the zoo
    const m = hero.meshes && hero.meshes[1]; let w, h = hero.height;
    if (m) { m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; w = Math.max(b.max.x - b.min.x, (b.max.z - b.min.z) * 0.8) * h / (b.max.y - b.min.y); m.castShadow = true; }
    else { const b = new THREE.Box3().setFromObject(hero.root), s = b.getSize(new THREE.Vector3()); w = Math.max(s.x, s.z * 0.8); h = Math.max(b.max.y, 0.5); }
    const k = Math.min((hero.meshes ? 6.1 + (hero.height - 3.3) * 0.32 : 5.9) / h, 6.6 / w), R = clamp(w * k * 0.5, 2.3, 3.5);
    hero.root.scale.multiplyScalar(k); this.k = hero.baseScale = hero.root.scale.x; this.h = h * k;
    this.step = new THREE.Mesh(stepGeo(), cel(0xffffff, { vertexColors: true })); this.step.scale.set(R, 0.85, R); this.step.position.y = 0.34; this.step.castShadow = true; outline(this.step, 0.02, 0.05); G.add(this.step);
    this.y0 = 1.19; hero.root.position.set(0, this.y0, 0); hero.root.rotation.y = this.f.a - (hero.meshes ? 0.1 : -0.25); hero.root.visible = calm;
    if (hero.phase != null) hero.phase = 0;
    const move = hero.update; hero.update = (t, mode, dt) => this.act(hero, move, t, mode, dt || 0);
  }
  start() { this.on = true; const { S } = this.g; if (calmOn()) S.happyT = 0; this.g.kart().cheerT = 0; }

  // the hero: leap, squash, a held happy pose, then the usual hops
  act(a, move, t, mode, dt) {
    const { S, fx, Sound } = this.g, calm = calmOn(), q = S.modeT, r = a.root;
    if (!this.on) { move.call(a, t, 'idle', dt); return; }
    const posing = !calm && q < POSE, again = !calm && !this.number && q > 6 && (S.t * 0.2) % 1 < 0.3;
    move.call(a, t, posing ? 'idle' : mode === 'happy' || again ? 'happy' : 'idle', dt);
    if (calm) return;
    r.visible = q >= LEAP; let sy = 1, k = this.k, p = r.position;
    if (q < LAND) {
      const u = clamp((q - LEAP) / (LAND - LEAP), 0, 1), v = 1 - u;                           // up in an arc from behind the step, long and thin in the air
      p.set(3.4 * v, this.y0 - 1.6 * v + Math.sin(Math.PI * u) * 3.2 * (0.45 + 0.55 * v), -3.2 * v); k *= 0.45 + 0.55 * Math.min(1, u * 1.5);
      sy = 1 + 0.26 * Math.sin(Math.PI * Math.min(1, u * 1.15)); r.rotation.z = -0.35 * v * (1 - v) * 4;
    } else {
      p.set(0, this.y0, 0); r.rotation.z = 0; const e = q - LAND; sy = 1 - 0.34 * Math.exp(-5.2 * e) * Math.cos(15 * e);
      if (!this.landed) { this.landed = true; Sound.bump(); Sound.pop(); const w = r.getWorldPosition(new THREE.Vector3()); fx.fx.puff(w, 9, 1.35, 0xfff0cf); fx.burst(w.setY(5), 40, 13); }
      this.step.scale.y = 0.85 * (1 - 0.35 * Math.exp(-9 * e) * Math.cos(20 * e));
      p.y = 0.34 + this.step.scale.y;
    }
    r.scale.set(k * (1 - (sy - 1) * 0.75), k * sy, k * (1 - (sy - 1) * 0.75));
    if (a.meshes) this.pose(a, step(LAND + 0.1, LAND + 0.34, q) * (1 - step(POSE - 0.25, POSE, q)), q);
  }
  // "ta-daa": on the hind legs, wings wide or chest out, whatever this animal can do
  pose(a, k, q) {
    const legs = a.gait === 'legs', w = Math.sin(q * 11) * 0.05 * k;
    if (a.legs) a.legs.forEach((l, i) => { l.rotation.x = legs ? (i < 2 ? -(1.05 + (i ? 0.35 : 0) + w * 3) * k : 0.3 * k) : 0; });
    a.inner.rotation.x = (legs ? -0.3 : -0.1) * k; a.inner.rotation.z = (legs ? 0.04 : 0.13) * k + w * 0.6;
    if (legs) a.inner.position.y += 0.05 * a.height * k;
    if (!k || !a.head) return;
    a.head.rotation.x += (legs ? 0.16 : -0.08) * k; a.head.rotation.z += (0.16 + w) * k;
    if (a.wings) a.wings.forEach((x, i) => { x.rotation.z = (i ? -1 : 1) * (1.05 + w * 4) * k + x.rotation.z * (1 - k); });
    if (a.trunk) a.trunk.rotation.x = -0.75 * k + a.trunk.rotation.x * (1 - k);
  }
  // rays, kart; also runs while the camera is still on its way (q = 0)
  update(dt) {
    if (!this.on) return; const { S, fx, Sound } = this.g, calm = calmOn(), q = S.modeT, u = RAYS[1].uniforms;
    if (!calm) { u.t.value = (u.t.value + dt * 0.16) % TAU; const e = clamp((q - (this.hero ? LAND - 0.04 : 0.1)) / 0.45, 0, 1); this.rays.scale.setScalar(this.rays.userData.size * Math.max(0.001, 1 + 2.2 * Math.pow(e - 1, 3) + 1.2 * Math.pow(e - 1, 2))); this.rays.visible = e > 0; }
    const K = this.g.kart(); if (!this.parked && q >= PARK) { this.parked = true; Sound.bump(); fx.fx.puff(K.root.position, 6, 1.6, 0xe9dcc4); K.cheerT = 1.4; }
    // the driver cheers when the kart is in place and again now and then, and waves in between
    if (!calm && this.parked && q > PARK + 2.6 * (this.cheers + 1) && this.cheers < 4) { this.cheers++; K.cheerT = 1.4; }
  }
  // where the kart is now: it hops over the fence from the right and drops into its place
  kartAt(pos, m) {
    const q = this.g.S.modeT, G = this.stage.group, u = calmOn() ? 1 : clamp((q - HOP) / (PARK - HOP), 0, 1), v = 1 - u, e = q - PARK;
    pos.copy(this.park); if (v) { const s = Math.sin(this.f.a), c = Math.cos(this.f.a); pos.x += 11 * v * c; pos.z -= 11 * v * s; }
    G.localToWorld(pos); const y = v && u ? Math.sin(Math.PI * u) * 4.2 : 0; pos.y += y; m.root.visible = u > 0;
    const sy = calmOn() ? 1 : v ? 1 + 0.12 * Math.sin(Math.PI * u) : 1 - 0.24 * Math.exp(-6 * e) * Math.cos(17 * e); m.root.scale.set(1 - (sy - 1) * 0.6, sy, 1 - (sy - 1) * 0.6);
    m.shadow.position.y = (m.shadowY == null ? (m.shadowY = m.shadow.position.y) : m.shadowY) - y;
    return G.rotation.y + this.f.a - 0.72 - v * 0.5;
  }
  // the kart goes back to the road
  free(m) { m.root.visible = true; m.root.scale.setScalar(1); if (m.shadowY != null) m.shadow.position.y = m.shadowY; this.on = false; }
}

// ---------- drawing on the signs ----------
// one letter, digit or short text centred by its ink (not by the font's line), so that nothing is cut off (the hamza of أ)
export function drawGlyph(g, text, cx, cy, box, fill, stroke, lw = 0.07) {
  let px = box; g.save(); g.direction = /^[ -~]+$/.test(text) ? 'ltr' : 'rtl'; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; let m;
  for (let k = 0; k < 14; k++) { g.font = `800 ${px}px ${FONT}, sans-serif`; m = g.measureText(text); if (Math.max(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, (m.actualBoundingBoxLeft + m.actualBoundingBoxRight) * 0.95) <= box * 0.8) break; px *= 0.94; }
  const x = cx - (m.actualBoundingBoxRight - m.actualBoundingBoxLeft) / 2, y = cy + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2;
  if (stroke) { g.lineJoin = 'round'; g.lineWidth = px * lw * 2; g.strokeStyle = stroke; g.strokeText(text, x, y); }
  g.fillStyle = fill; g.fillText(text, x, y); g.restore();
}
const URLS = new Map();
function url(key, w, h, draw) {
  if (!URLS.has(key)) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); URLS.set(key, c.toDataURL('image/png')); if (URLS.size > 120) URLS.delete(URLS.keys().next().value); }
  return URLS.get(key);
}
export const glyphURL = (text, fill = '#ffffff', stroke = '') => url('g' + text + fill + stroke, 200, 200, g => drawGlyph(g, text, 100, 100, stroke ? 190 : 176, fill, stroke));
export const medalURL = (text, color) => url('m' + text + color, 440, 440, g => medal(g, 220, 216, 200, color, text));
// a word in one colour with an ink-tight box, as an image: { src, r: width / height }
export function wordURL(text, fill) {
  const c = document.createElement('canvas').getContext('2d'); c.font = `800 200px ${FONT}, sans-serif`; const m = c.measureText(text), w = Math.ceil(m.actualBoundingBoxLeft + m.actualBoundingBoxRight) + 24, h = Math.ceil(m.actualBoundingBoxAscent + m.actualBoundingBoxDescent) + 24;
  return { r: w / h, src: url('w' + text + fill, w, h, g => { g.font = `800 200px ${FONT}, sans-serif`; g.direction = /^[ -~]+$/.test(text) ? 'ltr' : 'rtl'; g.textAlign = 'left'; const q = g.measureText(text); g.fillStyle = fill; g.fillText(text, 12 + q.actualBoundingBoxLeft, 12 + q.actualBoundingBoxAscent); }) };
}
const mixHex = (h, k) => { const n = parseInt(h.slice(1), 16); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => Math.round(v * k).toString(16).padStart(2, '0')).join(''); };
// a round badge: ink line, flat colour, one step of shade below, one highlight above
export function medal(g, x, y, r, color, text, mark) {
  const disc = (R, f, dy = 0) => { g.fillStyle = f; g.beginPath(); g.arc(x, y + dy, R, 0, TAU); g.fill(); };
  disc(r + r * 0.02, LINE, r * 0.05); disc(r, LINE); disc(r * 0.93, '#ffffff'); disc(r * 0.84, mixHex(color, 0.78));
  g.save(); g.beginPath(); g.arc(x, y, r * 0.84, 0, TAU); g.clip(); disc(r * 0.88, color, -r * 0.13); g.restore();
  g.fillStyle = 'rgba(255,255,255,.6)'; g.save(); g.translate(x - r * 0.52, y - r * 0.5); g.rotate(-0.78); g.beginPath(); g.ellipse(0, 0, r * 0.2, r * 0.085, 0, 0, TAU); g.fill(); g.restore();
  if (mark) drawSyllable(g, text, x, y, r * 1.5, '#ffffff', mixHex(color, 0.42), '#ffffff'); else drawGlyph(g, text, x, y, r * 1.5, '#ffffff', mixHex(color, 0.5), 0.05);
}
// a cream ribbon with folded coral ends; the middle is slightly bowed
export function ribbon(g, x, y, w, h, end = '#ff5c7a') {
  const L = x - w / 2, R = x + w / 2, t = h * 0.62, d = h * 0.2, b = h * 0.12; g.save(); g.lineJoin = 'round'; g.lineWidth = 9; g.strokeStyle = LINE;
  for (const s of [-1, 1]) {
    const e = s < 0 ? L : R, i = e - s * t * 0.75, o = e + s * t * 0.55;
    g.fillStyle = end; g.beginPath(); g.moveTo(i, y - h / 2 + d); g.lineTo(o, y - h / 2 + d); g.lineTo(o - s * t * 0.42, y + d); g.lineTo(o, y + h / 2 + d); g.lineTo(i, y + h / 2 + d); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = mixHex(end, 0.55); g.beginPath(); g.moveTo(i, y + h / 2 + d); g.lineTo(e, y + h / 2); g.lineTo(i, y + h / 2 - b); g.closePath(); g.stroke(); g.fill();
  }
  const band = (k0, k1) => { g.beginPath(); g.moveTo(L, y - h / 2 + h * k0); g.quadraticCurveTo(x, y - h / 2 - b + h * k0, R, y - h / 2 + h * k0); g.lineTo(R, y - h / 2 + h * k1); g.quadraticCurveTo(x, y - h / 2 - b + h * k1, L, y - h / 2 + h * k1); g.closePath(); };
  band(0, 1); g.stroke(); g.fillStyle = '#fffaf0'; g.fill(); band(0.86, 1); g.fillStyle = '#f3dfc0'; g.fill(); g.restore();
}

// the size and the line for a word on a ribbon, centred by its ink: [px, y]
export function onRibbon(g, word, px, w, h, y) {
  let m; g.save(); g.textBaseline = 'middle'; g.direction = /^[ -~]+$/.test(word) ? 'ltr' : 'rtl';
  for (;;) { g.font = `800 ${px}px ${FONT}, sans-serif`; m = g.measureText(word); if (px < 40 || (m.width <= w && m.actualBoundingBoxAscent + m.actualBoundingBoxDescent <= h)) break; px *= 0.95; }
  g.restore(); return [px, y + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2];
}

// ---------- our own small pictures (no emoji) ----------
const ink = (w = 2) => `stroke="${LINE}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const STAR_D = 'M20 3.6c1 0 1.8.6 2.3 1.6l3.5 7.2 7.9 1.1c2.3.4 3.2 3 1.5 4.7l-5.7 5.5 1.4 7.8c.4 2.3-2 4-4 2.9L20 30.7l-6.9 3.7c-2 1.1-4.4-.6-4-2.9l1.4-7.8-5.7-5.5c-1.7-1.7-.8-4.3 1.5-4.7l7.9-1.1 3.5-7.2c.5-1 1.3-1.6 2.3-1.6z';
// a star of the end cards: its empty place, and the star that flies in with a ring of sparks
export const STAR_SLOT = `<span class="sts"><svg class="hole" viewBox="0 0 40 40"><path d="${STAR_D}" fill="rgba(90,45,10,.28)" stroke="${LINE}" stroke-opacity=".45" stroke-width="1.6" stroke-dasharray="3.4 2.6"/></svg>`
  + `<svg class="spk" viewBox="-30 -30 60 60">${[0, 1, 2, 3, 4, 5, 6, 7].map(i => `<path transform="rotate(${i * 45 + 22})" d="M0 -20 2.3 -26 0 -29.5 -2.3 -26z" fill="${i % 2 ? '#ffffff' : '#ff5c7a'}" ${ink(1)}/>`).join('')}</svg>`
  + `<svg class="st1" viewBox="0 0 40 40"><path d="${STAR_D}" fill="#ffd23f" ${ink(2.4)}/><path d="M9.8 31.2c-.3 1.7 1.5 2.9 3 2.1L20 29.5l7.2 3.8c1.5.8 3.3-.4 3-2.1l-1.3-7.3c-4 3.3-14 4.6-18.2-.2z" fill="#ff9f2e"/><path d="M13.5 15.5l3.2-.5 2-4" fill="none" stroke="#fffbe0" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
export const GIFT = `<svg class="gsvg" viewBox="0 0 40 40"><path d="M6 18h28v15a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3z" fill="#8a5cf6" ${ink(2.4)}/><rect x="3.5" y="12" width="33" height="8" rx="2.5" fill="#a98bff" ${ink(2.4)}/><path d="M17 12h6v24h-6z" fill="#ffd23f" ${ink(2)}/><path d="M20 12C14 12 9 9 11 5.5S18 5 20 12c2-7 7-10 9-6.5S26 12 20 12z" fill="#ffd23f" ${ink(2.4)}/></svg>`;
const S40 = s => `<svg viewBox="0 0 40 40">${s}</svg>`;
export const TAB_SVG = {
  body: S40(`<path d="M4 25c0-4 3-5 7-5l4-6h9l4 6h4c3 0 5 2 5 5v3H4z" fill="#ff5c7a" ${ink(2.4)}/><path d="M17 16.5h5.5l2.5 4H14.5z" fill="#d9f1ff" ${ink(1.8)}/><g fill="#4a4058" ${ink(2.4)}><circle cx="12" cy="29" r="5.5"/><circle cx="29" cy="29" r="5.5"/></g><circle cx="12" cy="29" r="1.9" fill="#ffd23f"/><circle cx="29" cy="29" r="1.9" fill="#ffd23f"/>`),
  color: S40(`<path d="M20 5C10 5 4 12 4 20s6 15 14 15c3 0 4-2 3-4.5s0-4.5 3-4.5h5c4 0 7-3 7-7C36 11 29 5 20 5z" fill="#ffe9c4" ${ink(2.4)}/><g ${ink(1.6)}><circle cx="12" cy="18" r="3.2" fill="#ff5c7a"/><circle cx="18" cy="11.5" r="3.2" fill="#ffd23f"/><circle cx="26.5" cy="12.5" r="3.2" fill="#5db8ff"/><circle cx="13" cy="26.5" r="3.2" fill="#7fd35f"/></g>`),
  hat: S40(`<path d="M6 25C6 14 12 8 20 8s13 6 13 15z" fill="#5db8ff" ${ink(2.4)}/><path d="M20 8c-5 3-6.5 9-6.5 16.5M20 8c5 3 6 9 6 15.5" fill="none" ${ink(1.7)}/><path d="M5 24.5c9-3 20-3.5 28-2.5 4 .6 5 4 3 6-6 1.5-10-1-17-.5-6 .4-9 2-13 1.5-2.5-.4-3-3.5-1-4.5z" fill="#2f86d8" ${ink(2.4)}/><circle cx="20" cy="7.5" r="2.2" fill="#ffd23f" ${ink(1.8)}/>`),
  trail: S40(`<g fill="none" stroke-linecap="round"><path d="M4 31C14 32 20 25 22 17" stroke="${LINE}" stroke-width="13"/><path d="M4 27.5c8 .5 13-4.5 15-11.5" stroke="#ff5c7a" stroke-width="3.4"/><path d="M4 31c10 1 16-6 18-14" stroke="#ffd23f" stroke-width="3.4"/><path d="M4 34.5c12 1 19-7 21-16.5" stroke="#5db8ff" stroke-width="3.4"/></g><g transform="translate(14.5 1) scale(.62)"><path d="${STAR_D}" fill="#ffd23f" ${ink(3.6)}/></g>`),
  skin: S40(`<circle cx="20" cy="22" r="13" fill="#ffd6a5" ${ink(2.4)}/><path d="M7 21C6 11 13 6 20 6s14 5 13 15c-3-1-5-3-6-6-4 4-12 5-16 3-1 2-2 3-4 3z" fill="#6b4028" ${ink(2.4)}/><ellipse cx="15" cy="24" rx="1.9" ry="2.7" fill="${LINE}"/><ellipse cx="25" cy="24" rx="1.9" ry="2.7" fill="${LINE}"/><circle cx="15.6" cy="23" r=".8" fill="#fff"/><circle cx="25.6" cy="23" r=".8" fill="#fff"/><path d="M17 29c1.8 2 4.2 2 6 0" fill="none" ${ink(1.9)}/>`),
  pilot: S40(`<g fill="#b97a4a" ${ink(2.4)}><path d="M20 19c6 0 11 6 11 11 0 4-4 5-7 4-2.5-.8-5.5-.8-8 0-3 1-7 0-7-4 0-5 5-11 11-11z"/><ellipse cx="8" cy="18" rx="3.6" ry="4.8" transform="rotate(-24 8 18)"/><ellipse cx="32" cy="18" rx="3.6" ry="4.8" transform="rotate(24 32 18)"/><ellipse cx="15" cy="9.5" rx="3.8" ry="5.2" transform="rotate(-8 15 9.5)"/><ellipse cx="25" cy="9.5" rx="3.8" ry="5.2" transform="rotate(8 25 9.5)"/></g>`)
};
// the kart with its trail streaming away behind it; pic: the child's own kart
export function trailCell(it, pic) {
  const hex = c => '#' + c.toString(16).padStart(6, '0'), cols = it.cols ? it.cols.map(hex) : [], kart = `<image href="${pic}" x="-3" y="30" width="72" height="72"/>`;
  const way = (o, w, c, x = '') => `<path d="M34 ${72 + o}C58 ${68 + o} 74 ${52 + o} ${98 - Math.abs(o) * 0.2} ${16 + o}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" ${x}/>`;
  const star = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s}) translate(-20 -20)"><path d="${STAR_D}" fill="${c}" ${ink(2.2 / Math.sqrt(s))}/></g>`; let t = '';
  if (it.id === 'none') t = way(0, 3.5, '#b9aedb', 'stroke-dasharray="1 9"');
  else if (it.id === 'rainbow') t = way(0, 35, LINE) + cols.map((c, i) => way((i - (cols.length - 1) / 2) * 5, 5.6, c)).join('');
  else if (it.id === 'fire') t = `<path d="M30 80C48 82 60 76 68 66c-1 7 0 9 0 9 10-8 12-16 13-24 2 3 3 7 3 7 7-14 8-28 6-44-5 8-10 10-14 12 0-4 0-6-1-8-6 14-18 24-41 34z" fill="${cols[0]}" ${ink(3)}/><path d="M34 75c16 0 26-7 32-17 1 3 1 5 1 5 9-9 13-18 16-31-5 7-10 9-14 10-5 9-16 17-33 22z" fill="${cols[1]}"/><path d="M38 71c12-2 21-8 28-19-6 4-20 12-28 13z" fill="${cols[2]}"/>`;
  else { const gold = it.id === 'gold'; t = (gold ? way(0, 21, LINE) + way(0, 16, cols[1]) + way(-3, 6, cols[2]) : way(0, 10, '#ffffff', 'opacity=".8"')) + [[52, 64, 0.42], [68, 52, 0.56], [82, 35, 0.68], [90, 14, 0.5], [60, 40, 0.3], [94, 52, 0.32]].map(([x, y, s], i) => star(x, y, s, gold ? '#ffd23f' : cols[(i + 2) % cols.length])).join(''); }
  return `<svg class="trl" viewBox="0 0 100 100">${t}${kart}</svg>`;
}
