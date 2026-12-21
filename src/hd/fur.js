// Shell fur: the mesh is drawn again as N thin "shells" pushed out along its normals. Each shell keeps only
// the pixels that belong to a hair strand at that height, so together they read as real, soft fur.
// Strands are placed with 3D cell noise in object space, so no UVs are needed (works on sculpted meshes).
import * as THREE from 'three';

export const FUR_TIME = { value: 0 };

export function furMaterial({ shells = 16, length = 0.08, density = 26, droop = 0.4, clump = 0.5, tip = 1.25, root = 0.45, rough = 0.85, wind = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough, metalness: 0 });
  m.userData.fur = true; m.userData.shells = shells;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { uLen: { value: length }, uDen: { value: density }, uDroop: { value: droop }, uShells: { value: shells }, uTime: FUR_TIME, uClump: { value: clump }, uTip: { value: tip }, uRoot: { value: root }, uWind: { value: wind } });
    m.userData.shader = s;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
        uniform float uLen, uDroop, uShells, uTime, uWind; varying float vK; varying vec3 vOP; varying vec3 vON;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        #ifdef USE_INSTANCING
          vK = float(gl_InstanceID + 1) / uShells;
        #else
          vK = 0.0;
        #endif
        vOP = position; vON = normalize(normal);
        vec3 dir = normalize(normal + vec3(0.0, -uDroop * vK, 0.0));
        float sway = sin(uTime * 2.3 + position.x * 3.0 + position.y * 2.0) * 0.12 * uWind;
        transformed += (dir + vec3(sway, 0.0, sway * 0.6)) * uLen * vK;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        uniform float uDen, uClump, uTip, uRoot; varying float vK; varying vec3 vOP; varying vec3 vON;
        float h31(vec3 p){ p = fract(p * vec3(.1031,.1030,.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        if (vK > 0.0) {
          // strands: nearest of the neighbouring jittered cell centres, measured across the surface
          vec3 q = vOP * uDen; vec3 c = floor(q); float best = 9.0; float len = 0.0;
          for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) for (int k = -1; k <= 1; k++) {
            vec3 cc = c + vec3(float(i), float(j), float(k));
            vec3 o = cc + vec3(h31(cc), h31(cc + 17.1), h31(cc + 41.7)) - q;
            o -= dot(o, vON) * vON;
            float d = length(o);
            if (d < best) { best = d; len = 0.55 + 0.45 * h31(cc + 7.3); }
          }
          // clumps: a coarser noise makes neighbouring hairs share length, like real fur
          float cl = h31(floor(vOP * uDen * 0.25));
          len = mix(len, len * (0.7 + 0.6 * cl), uClump);
          if (vK > len) discard;
          if (best > 0.62 * (1.0 - vK / len)) discard;
        }
        diffuseColor.rgb *= mix(uRoot, uTip, vK);`);
  };
  m.customProgramCacheKey = () => 'fur' + [shells, length, density, droop, clump, tip, root, wind].join(',');
  return m;
}

// Wrap a mesh with fur shells. Returns the shell object (added as a child of the mesh).
export function addFur(mesh, mat) {
  const shells = mat.userData.shells;
  mesh.material = mat; // shell 0: the skin itself, darkened at the roots by the same material
  const sh = new THREE.InstancedMesh(mesh.geometry, mat, shells);
  const I = new THREE.Matrix4();
  for (let i = 0; i < shells; i++) sh.setMatrixAt(i, I);
  sh.castShadow = false; sh.receiveShadow = true; sh.frustumCulled = false;
  mesh.add(sh);
  return sh;
}
