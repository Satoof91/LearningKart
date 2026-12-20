// Blender-made animal models (glTF binary), bundled into index.html as base64 by build.js (window.LK_MODELS),
// so the game stays fully offline and works from file:// in tests. Models are parsed once at start-up; every
// animal on screen is a clone that shares geometry and materials with its template.
//
// Model conventions (checked by tools/models/check.mjs):
//   - faces +Z, stands on y = 0, units = game units (same size as the old code-built animal);
//   - named parts the animation code moves: body, head, tail, leg_*, ear_*, wing_*, arm_*, eye_* (eye_* origin at
//     the eye centre, it is squashed on y to blink); part origins sit at their pivots (hip, shoulder, neck, tail root);
//   - materials named unlit_* render without lighting (eye whites, pupils, shine); everything else gets the game's
//     3-tone cartoon shading; optional root custom property "kind" = quad | bird | upright | hopper.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Animal, toonFrom, setModelFactory } from './animals.js';

const TPL = new Map();      // id -> prepared template scene
const MATS = new Map();     // source material uuid -> converted material

function convert(m) {
  let c = MATS.get(m.uuid);
  if (c) return c;
  if (/^unlit_/i.test(m.name || '')) c = new THREE.MeshBasicMaterial({ color: m.color, map: m.map || null });
  else c = toonFrom(m.color, m.map || null, !!m.vertexColors);
  c.name = m.name;
  MATS.set(m.uuid, c);
  return c;
}

function prepare(scene) {
  scene.traverse(o => {
    if (!o.isMesh) return;
    o.geometry.userData.shared = true;        // disposeOwned() must leave template geometry alone
    o.material = Array.isArray(o.material) ? o.material.map(convert) : convert(o.material);
    o.castShadow = true; o.receiveShadow = false;
  });
  // Blender custom properties arrive as userData on the exported root object: lift them to the template
  scene.traverse(o => { for (const k of ['kind', 'height']) if (o.userData[k] != null && scene.userData[k] == null) scene.userData[k] = o.userData[k]; });
  return scene;
}

function b64ToBuffer(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return u.buffer;
}

export const modelIds = () => [...TPL.keys()];

export async function preloadModels() {
  const src = (typeof window !== 'undefined' && window.LK_MODELS) || {};
  const loader = new GLTFLoader();
  await Promise.all(Object.entries(src).map(async ([id, b64]) => {
    try {
      const gltf = await loader.parseAsync(b64ToBuffer(b64), '');
      TPL.set(id, prepare(gltf.scene));
    } catch (e) { console.warn('animal model failed, using the built-in one:', id, e); }
  }));
  setModelFactory(id => (TPL.has(id) ? build(id) : null));
  return TPL.size;
}

const bySideThenFront = (a, b) => (b.position.z - a.position.z) * 0.001 + (b.position.x - a.position.x);
function build(id) {
  const tpl = TPL.get(id);
  const a = new Animal(id);
  const s = tpl.clone(true);
  a.inner.add(s);
  const parts = { leg: [], ear: [], wing: [], arm: [], eye: [] };
  s.traverse(o => {
    const n = (o.name || '').toLowerCase();
    if (n === 'body') a.body = o;
    else if (n === 'head') a.head = o;
    else if (n === 'tail') a.tail = o;
    else { const m = n.match(/^(leg|ear|wing|arm|eye)_/); if (m) parts[m[1]].push(o); }
  });
  // same order as the code-built animals: left side (+x) first, front legs before back legs
  a.legs = parts.leg.sort((p, q) => (q.position.z - p.position.z) * 10 + (q.position.x - p.position.x));
  a.ears = parts.ear.sort(bySideThenFront); a.wings = parts.wing.sort(bySideThenFront); a.arms = parts.arm.sort(bySideThenFront);
  a.eyes = parts.eye;
  // an elephant's trunk: nested trunk_0..n segments sway at rest and lift when happy (as the code-built one did)
  const trunk = []; s.traverse(o => { const m = (o.name || '').match(/^trunk_(\d+)$/i); if (m) trunk[+m[1]] = o; });
  if (trunk.length) {
    const segs = trunk.filter(Boolean), rest = segs.map(o => o.rotation.x);
    a.extra.push({ obj: segs, fn: (p, happy, obj) => obj.forEach((g, i) => {
      g.rotation.x = rest[i] + (happy ? -0.32 - i * 0.03 + Math.sin(p * 8) * 0.08 : Math.sin(p * 1.4 - i * 0.5) * 0.06);
      g.rotation.z = Math.sin(p * 0.9 - i * 0.4) * 0.07;
    }) });
  }
  const ud = tpl.userData || {};
  a.kind = ud.kind || 'quad';
  const box = new THREE.Box3().setFromObject(s);
  a.height = ud.height || box.max.y;
  a.fromModel = true;
  return a;
}
