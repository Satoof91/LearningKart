// every Blender-made friend on one sheet: idle (default) or #happy, at time ?t
import * as THREE from 'three';
import { preloadModels, modelIds } from '../src/models.js';
import { makeAnimal } from '../src/animals.js';
(async () => {
  await preloadModels(); const ids = modelIds(), cols = 7, tw = 300, th = 300, rows = Math.ceil(ids.length / cols), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
  r.setSize(cols * tw, rows * th); document.body.style.margin = 0; document.body.appendChild(r.domElement); r.setScissorTest(true);
  window.draw = (t, mode, yaw = 0) => ids.forEach((id, i) => {
    const s = new THREE.Scene(); s.background = new THREE.Color(0xdfe9e2); const a = makeAnimal(id); a.phase = 0; a.root.rotation.y = yaw; for (let k = 0; k < 40; k++) a.update(t - (40 - k) / 60, mode, 1 / 60); s.add(a.root);
    const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 100); cam.position.set(0, a.height * 0.7, a.height * 3); cam.lookAt(0, a.height * 0.6, 0);
    const x = i % cols * tw, y = (rows - 1 - (i / cols | 0)) * th; r.setViewport(x, y, tw, th); r.setScissor(x, y, tw, th); r.render(s, cam);
  }); window.done = ids.length;
})();
