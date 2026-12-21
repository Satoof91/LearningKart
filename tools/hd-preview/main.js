// Preview page for the HD animals + scenery (published as a claude.ai artifact so it can be checked on a phone).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { HDLion } from '../../src/hd/lion.js';
import { setupLights, buildScenery } from '../../src/hd/scenery.js';
import { makeAnimal } from '../../src/animals.js';
import { makeKart } from '../../src/world.js';

{
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  const scene = new THREE.Scene();
  setupLights(scene, renderer);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;

  const world = buildScenery(scene, { clear: 3 });
  const lion = new HDLion(); lion.root.position.set(0, 0, 1.2); scene.add(lion.root);
  lion.root.traverse(o => { if (o.isMesh) o.castShadow = true; });

  const old = makeAnimal('lion'); old.root.position.set(-6.5, 0, 1.2); old.root.visible = false; scene.add(old.root);

  const kart = makeKart(0xff4d6d, { body: 'classic', hat: 'helmet' }); kart.root.scale.setScalar(0.85); scene.add(kart.root);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 900);
  const home = () => innerWidth / innerHeight < 0.8 ? new THREE.Vector3(6, 4.2, 17) : new THREE.Vector3(5.5, 3.6, 12.5);
  camera.position.copy(home());
  const controls = new OrbitControls(camera, canvas);
  controls.target.set(0, 2.3, 1.2); controls.enableDamping = true; controls.enablePan = false;
  controls.minDistance = 6; controls.maxDistance = 34; controls.maxPolarAngle = 1.5; controls.minPolarAngle = 0.35;
  controls.autoRotate = true; controls.autoRotateSpeed = 0.5;
  controls.addEventListener('start', () => { controls.autoRotate = false; });

  const btns = [...document.querySelectorAll('[data-mode]')];
  const setMode = m => { lion.setMode(m); btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.mode === m)); };
  btns.forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));
  const cmp = document.getElementById('cmp'), labels = document.getElementById('labels');
  let compare = false, camGoal = null;
  cmp.addEventListener('click', () => {
    compare = !compare; old.root.visible = compare; cmp.setAttribute('aria-pressed', compare); labels.hidden = !compare;
    controls.autoRotate = false;
    const tall = innerWidth / innerHeight < 0.8;
    camGoal = compare ? { t: new THREE.Vector3(-3.25, 2.4, 1.2), p: new THREE.Vector3(-3.25, tall ? 5 : 3.8, tall ? 30 : 17) } : { t: new THREE.Vector3(0, 2.3, 1.2), p: home() };
  });
  // tap the lion to make it jump for joy
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2(); let down = null;
  canvas.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 8) return;
    ptr.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1); ray.setFromCamera(ptr, camera);
    if (ray.intersectObject(lion.root, true).length) { setMode('happy'); clearTimeout(setMode.t); setMode.t = setTimeout(() => setMode('idle'), 3300); }
  });

  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 50 : 34; camera.updateProjectionMatrix(); };
  addEventListener('resize', resize); resize();

  const clock = new THREE.Timer(), lk = new THREE.Vector3(), kp = new THREE.Vector3(), kt = new THREE.Vector3(), V = new THREE.Vector3();
  const tagNew = document.getElementById('tag-new'), tagOld = document.getElementById('tag-old');
  const place = (el, obj, h) => { V.copy(obj.position).setY(h).project(camera); el.style.transform = `translate(${(V.x * 0.5 + 0.5) * innerWidth}px,${(-V.y * 0.5 + 0.5) * innerHeight}px) translate(-50%,-100%)`; };
  let frames = 0;
  renderer.setAnimationLoop(() => {
    clock.update(); const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
    world.update(t, dt);
    lion.update(t, dt, camera.position);
    old.update(t, lion.mode === 'walk' ? 'idle' : lion.mode, dt);
    // kart laps the track
    const u = (t * 0.035) % 1; world.curve.getPointAt(u, kp); world.curve.getTangentAt(u, kt);
    kart.root.position.copy(kp); kart.root.rotation.y = Math.atan2(kt.x, kt.z);
    for (const w of kart.wheels) w.spin.rotation.x += dt * 12;
    if (camGoal) { controls.target.lerp(camGoal.t, 0.06); camera.position.lerp(camGoal.p, 0.06); if (camera.position.distanceTo(camGoal.p) < 0.05) camGoal = null; }
    controls.update();
    renderer.render(scene, camera);
    if (compare) { place(tagNew, lion.root, 5.1); place(tagOld, old.root, 5.4); }
    if (++frames === 2) document.body.classList.add('ready');
  });
  window.__lk = { lion, setMode, camera, controls, renderer };
}
