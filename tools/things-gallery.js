// every word object on one sheet: idle, turned, from behind
import * as THREE from 'three';
import { makeThing, THING_IDS } from '../src/things.js';
const cols = 9, tw = 230, th = 230, rows = Math.ceil(THING_IDS.length / cols), r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
r.setSize(cols * tw, rows * th); document.body.style.margin = 0; document.body.appendChild(r.domElement); r.setScissorTest(true); let bad = 0, tris = [];
const all = THING_IDS.map(id => { try { return makeThing(id); } catch (e) { bad++; console.log('BAD', id, e.message); return null; } });
window.draw = (t, mode, yaw = 0) => all.forEach((a, i) => {
  if (!a) return; const s = new THREE.Scene(); s.background = new THREE.Color(0xa9d98a); a.root.rotation.y = yaw; a.update(t, mode); s.add(a.root); const bb = new THREE.Box3().setFromObject(a.root), c = bb.getCenter(new THREE.Vector3()), R = Math.max(bb.max.y - bb.min.y, bb.max.x - bb.min.x, 1);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 100); cam.position.set(0, c.y + R * 0.55, R * 2.6); cam.lookAt(0, c.y, 0); const x = i % cols * tw, y = (rows - 1 - (i / cols | 0)) * th; r.setViewport(x, y, tw, th); r.setScissor(x, y, tw, th); r.render(s, cam); tris[i] = THING_IDS[i] + ' ' + r.info.render.triangles + '/' + r.info.render.calls;
});
draw(1, 'idle'); console.log(tris.join(', ')); window.done = 1;
