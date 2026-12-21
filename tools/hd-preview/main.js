// Preview page for the HD animals + scenery (published as a claude.ai artifact so it can be checked on a phone).
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Lion3 } from '../../src/hd/lion2.js';
import { FUR_TIME } from '../../src/hd/fur.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { setupLights, buildScenery } from '../../src/hd/scenery.js';
import { makeAnimal } from '../../src/animals.js';
import { makeKart } from '../../src/world.js';

{
  const canvas = document.getElementById('c');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  setupLights(scene, renderer);
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.45;

  const world = buildScenery(scene, { clear: 3 });
  const mobile = matchMedia('(pointer: coarse)').matches;
  const lion = new Lion3({ shells: mobile ? 0.7 : 1 }); lion.root.position.set(0, 0, 1.2); scene.add(lion.root);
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

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const ao = new GTAOPass(scene, camera, innerWidth, innerHeight); ao.updateGtaoMaterial({ radius: 0.6, distanceExponent: 1.5, thickness: 1, scale: 1.2 }); ao.blendIntensity = 0.9; composer.addPass(ao);
  composer.addPass(new UnrealBloomPass(new THREE.Vector2(innerWidth, innerHeight), 0.14, 0.5, 1.05));
  // colour grade: a touch of warmth and vibrance, soft vignette and a gentle "toy diorama" blur at the top edge
  const grade = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, res: { value: new THREE.Vector2(innerWidth, innerHeight) }, near: { value: 0.1 }, far: { value: 900 }, focus: { value: 12 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: `uniform sampler2D tDiffuse, tDepth; uniform vec2 res; uniform float near, far, focus; varying vec2 vUv;
      float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).x; float z = d * 2.0 - 1.0; return 2.0 * near * far / (far + near - z * (far - near)); }
      void main(){
        // depth of field: things far behind (or very close to) the focused animal get soft, like a film camera
        float z = viewZ(vUv);
        float coc = clamp(abs(z - focus) / z * 1.6 - 0.12, 0.0, 1.0) * 7.0;
        vec3 acc = texture2D(tDiffuse, vUv).rgb; float w = 1.0;
        if (coc > 0.4) {
          for (int i = 0; i < 16; i++) {
            float a = float(i) * 2.39996; float r = sqrt(float(i) + 0.5) / 4.0;
            vec2 o = vec2(cos(a), sin(a)) * r * coc / res;
            float zs = viewZ(vUv + o);
            float ws = zs < focus * 0.85 && z > focus ? 0.0 : 1.0; // don't smear the sharp animal over the blur
            acc += texture2D(tDiffuse, vUv + o).rgb * ws; w += ws;
          }
        }
        vec3 col = acc / w;
        float l = dot(col, vec3(0.299, 0.587, 0.114));
        float sat = max(col.r, max(col.g, col.b)) - min(col.r, min(col.g, col.b));
        col = mix(vec3(l), col, 1.0 + 0.35 * (1.0 - sat));
        col *= vec3(1.04, 1.0, 0.95);
        vec2 d = vUv - 0.5; col *= 1.0 - dot(d, d) * 0.6;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  grade.uniforms.tDepth.value = ao.depthTexture;
  composer.addPass(grade); composer.addPass(new OutputPass());
  const resize = () => { renderer.setSize(innerWidth, innerHeight, false); composer.setSize(innerWidth, innerHeight); grade.uniforms.res.value.set(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.fov = camera.aspect < 0.8 ? 50 : 34; camera.updateProjectionMatrix(); };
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
    FUR_TIME.value = t; grade.uniforms.focus.value = camera.position.distanceTo(lion.head.getWorldPosition(kp)); grade.uniforms.near.value = camera.near; grade.uniforms.far.value = camera.far;
    composer.render(dt);
    if (compare) { place(tagNew, lion.root, 5.1); place(tagOld, old.root, 5.4); }
    if (++frames === 2) document.body.classList.add('ready');
  });
  window.__lk = { info: renderer.info, lion, setMode, camera, controls, renderer };
}
