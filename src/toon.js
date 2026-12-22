// The look of the whole game: flat paint, one clean step of shade, and an ink outline.
// cel()    - the paint: a basic (unlit) material that adds its own two-tone shade, so colours stay as painted
// outline()- an ink shell around a mesh: the back faces pushed out along smoothed normals
import * as THREE from 'three';

export const INK = 0x1c1216;
const SUN = new THREE.Vector3(-0.35, 0.75, 0.55).normalize();       // for the world
const FACE = new THREE.Vector3(-0.12, 0.62, 0.80).normalize();      // for animals: always from the front, as in their pictures

const CELS = new Map();
export function cel(color = 0xffffff, { map = null, vertexColors = false, own = false, shade = null, side = THREE.FrontSide } = {}) {
  const key = [color, map ? map.uuid : '', vertexColors, own, shade ? shade.join() : '', side].join('|');
  let m = CELS.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial({ color, map, vertexColors, side });
  const L = own ? FACE : SUN, f = v => v.toFixed(4), v3 = a => `vec3(${a.map(f).join(',')})`;
  const code = `cel${own ? 1 : 0}${shade ? shade.join() : ''}`;
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCelN;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvCelN = ${own ? 'normal' : 'inverseTransformDirection(normalMatrix * normal, viewMatrix)'};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vCelN;')
      .replace('#include <alphatest_fragment>', `#include <alphatest_fragment>
      { vec3 c = diffuseColor.rgb; float hi = max(c.r, max(c.g, c.b)), lo = min(c.r, min(c.g, c.b)), sat = (hi - lo) / max(hi, 1e-4);
        ${shade ? `vec3 sh = mix(${v3(shade.slice(0, 3))}, ${v3(shade.slice(3))}, sat);` : `vec3 sh = mix(vec3(.62,.58,.70), vec3(.74,.48,.55), sat);
        sh = mix(sh, vec3(.44,.64,.50), clamp((c.g - max(c.r, c.b)) / max(hi, 1e-4) * 3., 0., 1.)); sh = mix(sh, vec3(.50,.56,.76), clamp((c.b - max(c.r, c.g)) / max(hi, 1e-4) * 3., 0., 1.));`}
        vec3 n = normalize(vCelN)${side === THREE.DoubleSide ? ' * (gl_FrontFacing ? 1. : -1.)' : ''}; float d = dot(n, ${v3([L.x, L.y, L.z])}), w = max(fwidth(d), .02);
        diffuseColor.rgb = c * mix(sh, vec3(1.), smoothstep(${own ? '.36' : '.10'} - w, ${own ? '.36' : '.10'} + w, d)); }`);
  };
  m.customProgramCacheKey = () => code + side;
  m.userData.paint = true; CELS.set(key, m); return m;
}

// line width grows with distance (so it stays about 1.5 px) between a thin and a thick limit, in world units
const INKS = new Map();
export function inkMaterial(min = 0.018, max = 0.09) {
  const key = min + '|' + max; let m = INKS.get(key); if (m) return m;
  m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 sn;')
      .replace('#include <project_vertex>', `#include <project_vertex>
      mvPosition.xyz += normalize(normalMatrix * sn) * clamp(-mvPosition.z * .0026, ${min.toFixed(4)}, ${max.toFixed(4)}); gl_Position = projectionMatrix * mvPosition;`);
  };
  m.customProgramCacheKey = () => 'ink' + key;
  INKS.set(key, m); return m;
}
// one normal per point in space, so that the ink shell has no gaps at hard edges and texture seams
export function smoothNormals(geo) {
  if (geo.attributes.sn) return geo;
  const p = geo.attributes.position, n = geo.attributes.normal, N = p.count, at = new Map(), id = new Int32Array(N), sum = [];
  for (let i = 0; i < N; i++) {
    const k = Math.round(p.getX(i) * 2e3) + ',' + Math.round(p.getY(i) * 2e3) + ',' + Math.round(p.getZ(i) * 2e3);
    let j = at.get(k); if (j === undefined) { j = sum.length / 3; at.set(k, j); sum.push(0, 0, 0); }
    id[i] = j; sum[j * 3] += n.getX(i); sum[j * 3 + 1] += n.getY(i); sum[j * 3 + 2] += n.getZ(i);
  }
  const out = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const j = id[i] * 3, l = Math.hypot(sum[j], sum[j + 1], sum[j + 2]) || 1; out[i * 3] = sum[j] / l; out[i * 3 + 1] = sum[j + 1] / l; out[i * 3 + 2] = sum[j + 2] / l; }
  geo.setAttribute('sn', new THREE.BufferAttribute(out, 3)); return geo;
}
export function outline(mesh, min, max) {
  const o = new THREE.Mesh(smoothNormals(mesh.geometry), inkMaterial(min, max));
  o.userData.ink = true; o.raycast = () => {}; mesh.add(o); return o;
}
// ink every painted solid under a group (kart, things, code-built animals); flat cards, sprites and see-through parts stay clean
export function outlineAll(root, min, max) {
  const list = []; root.traverse(o => { if (o.isMesh && !o.userData.ink && !o.userData.inked && !o.isInstancedMesh && (Array.isArray(o.material) || (!o.material.transparent && o.material.userData.paint)) && !/Plane/.test(o.geometry.type)) list.push(o); });
  for (const o of list) if (!o.children.some(c => c.userData.ink)) outline(o, min, max);
  return root;
}
