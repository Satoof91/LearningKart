// The painted backdrop: anime sky with a soft sun, storybook clouds and three bands of paper-cut hills.
// Everything here is flat colour on very few triangles: the hills are one mesh, the clouds are one mesh.
import * as THREE from 'three';
import { canvasTexture } from './text.js';

const TAU = Math.PI * 2, C = h => new THREE.Color(h);
// W: the world's look (theme.js). W.sky.sun = where the sun hangs: direction (atan2(x, z)) and height, in radians
export function buildSky(scene, W) {
  const K = W.sky, [a, e] = K.sun, V = q => ({ value: new THREE.Vector3(...q) }), V4 = q => ({ value: new THREE.Vector4(...q) }), s = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const r = new THREE.Vector3(0, 1, 0).cross(s).normalize(), u = new THREE.Vector3().crossVectors(s, r);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(900, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: C(K.top) }, mid: { value: C(K.mid) }, bot: { value: C(K.bot) }, B: V4(K.stops), D: V4(K.disc), ray: V(K.ray), glow: V(K.glow), core: V(K.core), side: { value: K.side }, S: { value: s }, R: { value: r }, U: { value: u } },
    vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform vec3 top, mid, bot, S, R, U, ray, glow, core; uniform vec4 B, D; uniform float side; varying vec3 p;
      void main(){ vec3 d = normalize(p); float h = d.y, k = dot(d, S);
        vec3 c = mix(mix(bot, mid, smoothstep(B.x, B.y, h)), top, smoothstep(B.z, B.w, h));
        c = mix(c, glow, side * smoothstep(.2, 1., k) * (1. - smoothstep(.0, .42, h)));
        float q = atan(dot(d, U), dot(d, R)), beam = smoothstep(.1, .5, sin(q * 9.) + .35 * sin(q * 4. + 1.));
        c = mix(c, ray, beam * .20 * smoothstep(.80, .985, k) * step(0., k));
        c = mix(c, glow, .55 * smoothstep(D.x, D.y, k)); c = mix(c, core, .45 * smoothstep(D.w, D.w + .0009, k));
        c = mix(c, core, smoothstep(D.z, D.z + .0006, k));
        gl_FragColor = vec4(c, 1.); #include <colorspace_fragment>
      }`.replace('#include', '\n#include')
  }));
  sky.renderOrder = -10; scene.add(sky);
}

// hills: overlapping paper-cut domes on three rings; each has a lit rim, painted patches and little trees
export function buildHills(scene, R, W) {
  const pos = [], col = [], idx = [], c = new THREE.Color();
  const v = (r, a, y, k) => { pos.push(Math.sin(a) * r, y, Math.cos(a) * r); col.push(k.r, k.g, k.b); return pos.length / 3 - 1; };
  const blob = (r, a, y, w, h, k, n = 8, lean = 0) => { const o = v(r, a, y, k), f = o + 1; for (let i = 0; i < n; i++) { const q = i / n * TAU, X = Math.cos(q) * w, Y = Math.sin(q) * h; v(r, a + X / r, y + Y + X * lean, k); } for (let i = 0; i < n; i++) idx.push(o, f + (i + 1) % n, f + i); };
  const mix = (a, b, t) => C(a).lerp(C(b), t);
  const round = x => Math.pow(Math.max(0, 1 - x * x), 0.62);
  const sharp = x => { const q = 1 - Math.abs(x); return q * (0.72 + 0.28 * q); };                // a mountain, with a zigzag edge under its snow
  for (const [r0, n, w0, h0, h1, body, rim, dark, trees, style = 'mix', line] of W.hills) {
    const foot = mix(body, W.fog[0], 0.8), peak = line === 'peak', dome = peak ? sharp : round;
    for (let i = 0; i < n; i++) {
      const a = (i + (R() - 0.5) * 0.5) / n * TAU, w = w0 * (0.85 + R() * 0.4), h = h0 + R() * (h1 - h0), r = r0 - (i * 7 % n) * 1.6, N = 22;
      const B = mix(body, dark, R() * 0.35), rm = C(rim);
      const at = (x, y, q, k) => v(r - q, a + x * w / r, y, k);
      for (let k = 0; k <= N; k++) {
        const x = -Math.cos(k / N * Math.PI), y = dome(x) * h, t = Math.min(y, peak ? Math.max(h * 0.02, y - h * (k % 2 ? 0.60 : 0.44)) : h * (0.05 + 0.10 * Math.max(0, 0.5 - x)));  // the rim is thicker towards the sun
        const o = at(x, y, 0, rm); at(x, y - t, 0, rm); at(x, y - t, 0, B); c.copy(B).lerp(foot, 1 - Math.min(1, (y - t) * 0.3 / (h * 0.55))); at(x, (y - t) * 0.3, 0, c); at(x, -6, 0, foot);
        if (k) for (const [p, q] of [[0, 1], [2, 3], [3, 4]]) idx.push(o + p, o - 5 + p, o + q, o + q, o - 5 + p, o - 5 + q);
      }
      const dk = mix(body, dark, 0.8);
      for (let k = 0; k < (peak ? 0 : 3); k++) { const x = -0.45 + k * 0.42 + (R() - 0.5) * 0.2, y = dome(x) * h * (0.52 + (k % 2) * 0.16); blob(r - 0.4, a + x * w / r, y, w * (0.10 + R() * 0.06), h * 0.055, k % 2 ? rm : dk, 10, -x * h / w * 0.9); }
      for (let k = 0; k < trees; k++) {
        const x = (R() - 0.5) * 1.3, y = dome(x) * h * (R() < 0.4 ? 0.99 : 0.55 + R() * 0.3), s = (trees > 2 ? 4.6 : 5.2) * (0.8 + R() * 0.5), A = a + x * w / r, q = r - 0.8 - k * 0.3, bloom = style === 'bloom', g = bloom ? mix(dark, 0xb04a8c, 0.6) : mix(dark, 0x2f8f5a, trees > 2 ? 0.45 : 0.25), l = bloom ? C(0xff9dbc) : mix(rim, body, 0.5);
        if (style === 'pine') {
          const up = (Y, w, H, j, z) => { const o = v(q - z, A - w / q, y + Y, j); v(q - z, A + w / q, y + Y, j); v(q - z, A, y + Y + H, j); idx.push(o, o + 2, o + 1); };
          const d = mix(0x3f8f86, body, 0.25), sn = C(0xffffff); up(0, s * 0.72, s * 1.7, d, 0.1); up(s * 0.75, s * 0.36, s * 0.98, sn, 0.2); up(s * 0.75, s * 0.56, s * 1.5, d, 0.15); up(s * 1.45, s * 0.3, s * 0.85, sn, 0.25); continue;
        }
        if (style === 'palm') {
          const d = mix(dark, 0x5a2f86, 0.6), H = s * 2.3; blob(q, A, y + H * 0.5, s * 0.10, H * 0.5, d, 4);
          for (const e of [-0.35, 0.3, 0.95, 2.19, 2.84, 3.49]) { const o = v(q - 0.1, A, y + H + s * 0.12, d); v(q - 0.1, A + Math.cos(e) * s * 0.55 / q, y + H + Math.sin(e) * s * 0.55 + s * 0.28, d); v(q - 0.1, A + Math.cos(e) * s * 1.15 / q, y + H + Math.sin(e) * s * 0.8 - s * 0.12, d); v(q - 0.1, A + Math.cos(e) * s * 0.5 / q, y + H + Math.sin(e) * s * 0.45 - s * 0.02, d); idx.push(o, o + 1, o + 3, o + 1, o + 2, o + 3); } continue;
        }
        blob(q, A, y + s * 0.25, s * 0.13, s * 0.5, mix(0x8a5a3c, body, 0.3), 4);
        if (k % 3 === 2 && !bloom) { const o = v(q - 0.1, A - s * 0.62 / q, y + s * 0.45, g); v(q - 0.1, A + s * 0.62 / q, y + s * 0.45, g); v(q - 0.1, A, y + s * 2.5, g); idx.push(o, o + 2, o + 1); }
        else { blob(q - 0.1, A, y + s * 1.2, s * 0.85, s * 0.9, g, 9); blob(q - 0.2, A - s * 0.18 / q, y + s * 1.38, s * 0.52, s * 0.52, l, 7); }
      }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(idx);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })); m.frustumCulled = false; scene.add(m); return m;
}

// four cumulus painted on one sheet: puffs from back to front, each with a crisp lilac underside
function cloudSheet() {
  const kinds = [
    [[330, 300, 120], [690, 300, 125], [430, 190, 120], [600, 170, 135], [510, 110, 95], [215, 355, 85], [810, 360, 90], [390, 335, 115], [640, 330, 120], [520, 300, 130], [120, 400, 52], [905, 402, 50]],
    [[250, 330, 100], [420, 260, 120], [560, 300, 110], [720, 330, 105], [350, 350, 95], [500, 355, 105], [640, 365, 95], [150, 390, 62], [840, 385, 70], [925, 415, 38]],
    [[560, 200, 125], [440, 270, 115], [680, 290, 115], [560, 320, 125], [330, 360, 85], [780, 375, 75], [450, 375, 85], [670, 380, 80], [250, 410, 45]],
    [[400, 340, 90], [520, 290, 110], [640, 350, 90], [480, 380, 80], [580, 385, 80], [310, 405, 48], [730, 405, 50]]
  ];
  const t = canvasTexture(2048, 1024, (g) => {
    kinds.forEach((P, k) => {
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 512; const q = cv.getContext('2d'), disc = (x, y, r, f) => { q.fillStyle = f; q.beginPath(); q.arc(x, y, r, 0, TAU); q.fill(); };
      for (const [x, y, r] of P) {
        disc(x, y, r, '#d3dcf9'); q.save(); q.beginPath(); q.arc(x, y, r, 0, TAU); q.clip();
        disc(x - r * 0.10, y - r * 0.17, r * 0.99, '#edf1ff'); disc(x - r * 0.17, y - r * 0.30, r * 0.95, '#ffffff'); q.restore();
      }
      // flat foot, and the shade that gathers under the whole cloud
      q.globalCompositeOperation = 'destination-out'; q.fillRect(0, 452, 1024, 60);
      q.globalCompositeOperation = 'source-atop'; const s = q.createLinearGradient(0, 270, 0, 452); s.addColorStop(0, 'rgba(201,212,247,0)'); s.addColorStop(1, 'rgba(190,203,246,.95)'); q.fillStyle = s; q.fillRect(0, 0, 1024, 512);
      g.drawImage(cv, (k % 2) * 1024, (k >> 1) * 512);
    });
  });
  t.premultiplyAlpha = true; return t;
}
// one sheet for all worlds; W.cloud paints its white and its lilac in other colours
let SHEET = null;
export function buildClouds(scene, R, W) {
  const pos = [], uv = [], idx = [], group = new THREE.Group();
  const card = (a, r, y, w, k, flip) => {
    const o = pos.length / 3, x = Math.sin(a) * r, z = Math.cos(a) * r, tx = Math.cos(a) * w / 2, tz = -Math.sin(a) * w / 2, h = w / 2, U = (k % 2) / 2, V = k >> 1 ? 0 : 0.5;
    for (const [s, e] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(x + tx * s, y - h * 0.12 + e * h, z + tz * s); uv.push(U + ((s * flip + 1) / 2) * 0.5, V + e * 0.5); }
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  // big ones stand behind the hills, small ones float higher
  for (let i = 0; i < 11; i++) card((i + R() * 0.45) / 11 * TAU, 820 - i, 48 + R() * 50, 330 + R() * 190, [0, 1, 2][i % 3], i % 2 ? 1 : -1);
  for (let i = 0; i < 9; i++) card((i + 0.4 + R() * 0.5) / 9 * TAU, 700 - i, 215 + R() * 130, 130 + R() * 90, i % 2 ? 3 : 1, i % 2 ? 1 : -1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  if (!SHEET) SHEET = cloudSheet();
  const o = { map: SHEET, transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, fog: false }, [lit, dim] = W.cloud || [];
  const m = new THREE.Mesh(g, !W.cloud ? new THREE.MeshBasicMaterial(o) : new THREE.ShaderMaterial({ transparent: true, premultipliedAlpha: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { map: { value: SHEET }, lit: { value: C(lit) }, dim: { value: C(dim) } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec3 lit, dim; varying vec2 vUv; void main(){ vec4 t = texture2D(map, vUv); float k = smoothstep(.76, 1., pow(t.r, .4545) / max(t.a, .004)); gl_FragColor = vec4(mix(dim, lit, k), 1.);\n#include <colorspace_fragment>\ngl_FragColor = vec4(gl_FragColor.rgb * t.a, t.a); }' }));
  m.frustumCulled = false; m.renderOrder = -5; group.add(m); scene.add(group); return group;
}
