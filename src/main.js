// LearningKart — Arabic letters & numbers zoo kart game for ages 3-6.
import * as THREE from 'three';
import { mapPlan, mapScene, mapSky, roadAt, PARK, MAPICON, HUBART, hubApples, hubBlocks, svgUrl } from './mapart.js';
import { initPlatform, haptic, Tilt, setHaptics, exitApp, isNative as isNativeApp } from './platform.js';
import { MENU_SAY, TRACKS, WORD_PACKS, SYLLABLES, HLINES, HARAKA_ENABLED, MADD_ENABLED, MUL_ENABLED, MATH_SIGNS_SPOKEN, MATH_WORDS, MATH_LESSON, mathQuestion } from './data.js';
import { VOWEL_KINDS, VOWEL_LANG, VOWEL_LEVELS, levelSign } from './vowels.js';
import { MUL_LEVELS } from './mult.js';
import { Bridge } from './bridge.js';
import { BRIDGE_LEVELS, bridgeSign } from './bridgedata.js';
import { TenTrain } from './tentrain.js';
import { HOME_ART, homeOf } from './homework.js';
import { DIV_LEVELS } from './divide.js';
import { WHY, LETTER_CLUE, plain, whySum } from './why.js';
import { TRAIN_LEVELS, trainStep } from './ntraindata.js';
import { initMulGames, startMul, startDiv, mulState, mulAnswer } from './mgames.js';
import { initVowelGames, startVowel, vowelState, vowelAnswer, introState } from './vgames.js';
import { paintBg, PLACE_OF } from './boardbg.js';
import { BOARD_ICON, MAIL_COLORS, mailbox, PARCEL, balloon, POP, helpHtml } from './boardart.js';
import { mailLevel, mailPlayable } from './mailbox.js';
import { mathLevel, mathLevels } from './addition.js';
import { CallRace, callLevels, CALL_ROUNDS, EAR, BUSH } from './calls.js';
import { UI } from './i18n.js';
// current language track (Arabic or English): letters, numbers, spoken lines, praise, digits
let TR = TRACKS.ar;
// How a letter level teaches (ages 3-6):
//  - every pair: the right letter on one side, a different letter on the other; the first pairs use a
//    clearly different shape, later pairs a look-alike that differs only by its dots
//  - correct pick: the letter's name («بَاء»), praise on every other one, then «أَيْنَ حَرْفُ …» for the next one
//    (the sound with its word «بَ، بَ، بَطَّة» is only in the intro and the chip tap)
//  - wrong pick: name the letter that was picked, then ask again for the right one («أَيْنَ حَرْفُ بَاء؟»)
//  - from the 3rd letter on, the HUD hides the glyph: the child hears the name and has to find the shape (recall)
//  - help (glow, then the letter straight ahead) only appears after mistakes; stars count every miss
import { makeAnimal, ANIMAL_IDS } from './animals.js';
import { preloadModels, makeRunner } from './models.js';
import { makeFriend, isAnimal } from './friends.js';
import { Purchase, FREE_WORDS } from './purchase.js';
import { buildTrack, buildZoo, warmWorlds, makeHabitat, makeAppleTable, makeKart, makeArch, makeApple, makeStar, makeBoostPad, glowMaterial, blobTex, Confetti, FENCE, LANE, GATE_U } from './world.js';
import { LOOK, worldTheme } from './theme.js';
import { loadFonts, bubblesKept, bubbleTexture, drawWord, drawWordProgress, drawSyllable, syllableURL, FONT, roundRect } from './text.js';
import { Voice } from './voice.js';
import { Sound } from './audio.js';
import { Store } from './store.js';
import { Parade, STARTERS, calmOn } from './parade.js';
import { Finish, oneMesh, medal, ribbon, glyphURL, medalURL, wordURL, onRibbon, STAR_SLOT, GIFT, TAB_SVG, trailCell } from './show.js';
import { Zoo, gateArt, sticker } from './zoo.js';
import { GARAGE, GARAGE_TABS, KART_COLORS, DRIVERS, newlyOpened, nextGift, isOwned } from './garage.js';

const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
const pick = a => a[(Math.random() * a.length) | 0];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const BUBBLE_COLORS = [0x3da5ff, 0xff4d6d, 0x8a5cf6, 0xff922b, 0x20c997, 0xf06595];

// ---------- icons ----------
const ICON = {
  star: '<svg viewBox="0 0 24 24"><path fill="#ffd60a" stroke="#e8a200" stroke-width="1.5" stroke-linejoin="round" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>',
  starOff: '<svg viewBox="0 0 24 24"><path fill="#d9d2f5" d="M12 2.6l2.9 6 6.5.8-4.8 4.5 1.2 6.5L12 17.2l-5.8 3.2 1.2-6.5L2.6 9.4l6.5-.8z"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M15.5 4 6.5 12l9 8z"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M8.5 4l9 8-9 8z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><rect x="5" y="4" width="5" height="16" rx="2" fill="#fff"/><rect x="14" y="4" width="5" height="16" rx="2" fill="#fff"/></svg>',
  play: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M7 4.5v15l12-7.5z"/></svg>',
  home: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 3 2 11.5h3V21h5v-6h4v6h5v-9.5h3z"/></svg>',
  replay: '<svg viewBox="0 0 24 24"><path fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" d="M19 12a7 7 0 1 1-2.1-5"/><path fill="#fff" d="M19.5 2.5v6.5H13z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M15 4.5v15L4 12z"/><rect x="16.5" y="5" width="3.5" height="14" rx="1.5" fill="#fff"/></svg>',
  speaker: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M3 9h4l5-4.5v15L7 15H3z"/><path fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>',
  close: '<svg viewBox="0 0 24 24"><path stroke="#fff" stroke-width="3.5" stroke-linecap="round" d="M6 6l12 12M18 6 6 18"/></svg>',
  gear: '<svg class="g" viewBox="0 0 24 24"><path fill="#fff" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7 7 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7 7 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7 7 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7 7 0 0 0 1.7-1l2.5 1 2-3.5zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"/></svg>',
  lock: '<svg viewBox="0 0 24 24"><rect x="5" y="10" width="14" height="11" rx="2.5" fill="#fff"/><path fill="none" stroke="#fff" stroke-width="2.6" d="M8 10V7.5a4 4 0 0 1 8 0V10"/></svg>',
  apple: '<svg viewBox="0 0 24 24"><path fill="#fff" d="M12 7c-2-1.6-6.5-1.4-7 3.4-.4 4.3 2.6 9.6 5 9.6 1 0 1.3-.6 2-.6s1 .6 2 .6c2.4 0 5.4-5.3 5-9.6C18.5 5.6 14 5.4 12 7z"/><path fill="#fff" d="M12.4 6.6c.2-2 1.4-3.3 3.2-3.6-.1 1.9-1.4 3.3-3.2 3.6z"/></svg>'
};
function kartSvg(color) {
  // the child's own kart, drawn by the 3D kart itself (kartPic); a plain drawing if that picture fails
  let pic = ''; try { pic = kartPic('kart'); } catch (e) { /* no second WebGL context */ }
  if (pic) return `<svg viewBox="0 0 64 48"><image href="${pic}" x="0" y="-8" width="64" height="64"/></svg>`;
  return `<svg viewBox="0 0 64 48"><rect x="6" y="24" width="52" height="14" rx="7" fill="${color}" stroke="#1c1216"/><circle cx="31" cy="15" r="11" fill="#ffdcbc" stroke="#1c1216"/><path d="M20 14a11 11 0 0 1 22 0z" fill="${color}" stroke="#1c1216"/><circle cx="16" cy="38" r="8" fill="#443a56"/><circle cx="48" cy="38" r="8" fill="#443a56"/><circle cx="16" cy="38" r="4" fill="#ffd23f"/><circle cx="48" cy="38" r="4" fill="#ffd23f"/></svg>`;
}
// the logo: every letter hops on its own; an ink copy lies behind, so no outline covers its neighbour
document.querySelectorAll('.logo').forEach(el => { const w = [...el.children].map((l, r) => '<div>' + [...l.textContent].map((c, i) => `<i style="--i:${i + r * 4};--r:${[-5, 4, -3, 5, -4, 3, -5, 4][(i + r) % 8]}deg;--y:${[0, -0.05, 0.03, -0.03][(i + r) % 4]}em">${c}</i>`).join('') + '</div>').join(''); el.innerHTML = `<div class="lk ink" aria-hidden="true">${w}</div><div class="lk" aria-hidden="true">${w}</div>`; });
Object.assign(ICON, BOARD_ICON);
document.querySelectorAll('[data-icon]').forEach(el => { el.insertAdjacentHTML('afterbegin', ICON[el.dataset.icon]); });
$('gear').insertAdjacentHTML('afterbegin', ICON.gear);

// ---------- renderer / scene ----------
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
scene.fog = new THREE.Fog(...LOOK.meadow.fog);
const camera = new THREE.PerspectiveCamera(58, 1, 0.5, 2000);
const hemi = new THREE.HemisphereLight(0xffffff, 0x7fb860, 1.35); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d0, 1.9);
sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024);
Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 260 });
sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.3;
scene.add(sun, sun.target);
// the meadow, the snow or the sunset around the road, with its light: true when it had to be built (theme.js, world.js)
function setWorld(name) {
  const was = ZOO.world, built = ZOO.use(name), W = ZOO.look; if (ZOO.world === was) return built;
  document.body.dataset.world = ZOO.world;      // for the arrows and the praise on the white snow (style sheet)
  scene.fog.color.set(W.fog[0]); scene.fog.near = W.fog[1]; scene.fog.far = W.fog[2];
  if (!W.lit) { hemi.color.set(0xffffff); hemi.intensity = 1.35; sun.color.set(0xfff0d0); sun.intensity = 1.9; }
  else {
    // white paper is W.lit in the sun and W.dim in a shadow: what the two lights must give for that
    const [x, y, z] = W.sunAt, up = y / Math.hypot(x, y, z), k = W.dim.map(v => v * Math.PI), s = W.lit.map((v, i) => (v - W.dim[i]) * Math.PI / up);
    hemi.color.setRGB(...k); hemi.intensity = 1; sun.color.setRGB(...s); sun.intensity = 1;
  }
  return built;
}
let pauseDrawn = false; // while paused the picture is drawn once, not every frame
function resize() { pauseDrawn = false; const w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); }
addEventListener('resize', resize); resize();

let T, ZOO, confetti, kart;
const S = {
  mode: 'boot', kind: 'letter', index: 0, paused: false, t: 0,
  u: 0, d: 0, vd: 0, speed: 0, boostT: 0, steer: 0, camH: 0, wobble: 0,
  pickups: [], nextU: 0, collected: 0, need: 5, wrong: 0, coins: 0, spawned: 0,
  arch: null, archU: 0, stage: null, stageU: 0, stageC: new THREE.Vector3(), modeT: 0, slotHabs: [], happyT: 0, countQ: []
};

// ---------- input ----------
const keys = {};
const touch = { left: false, right: false };
addEventListener('keydown', e => {
  const k = e.key.toLowerCase(); keys[k] = true;
  if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' '].includes(k)) e.preventDefault();
  if (k === 'escape' && ['drive', 'intro', 'arrive'].includes(S.mode)) setPaused(!S.paused);
});
addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
const zonePtrs = [];
function releaseTouch() {
  // forget every finger: a lost pointerup (app switch with a finger down) must not leave a side "held"
  for (const z of zonePtrs) z.clear();
  touch.left = touch.right = false;
  document.querySelectorAll('.zone.down').forEach(e => e.classList.remove('down'));
  for (const k in keys) keys[k] = false;
}
addEventListener('blur', releaseTouch);
for (const [id, side] of [['zl', 'left'], ['zr', 'right']]) {
  const el = $(id); const ptrs = new Set(); zonePtrs.push(ptrs);
  const upd = () => { touch[side] = ptrs.size > 0; el.classList.toggle('down', touch[side]); };
  el.addEventListener('pointerdown', e => { e.preventDefault(); ptrs.add(e.pointerId); try { el.setPointerCapture(e.pointerId); } catch (_) { /* ignore */ } upd(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, e => { ptrs.delete(e.pointerId); upd(); });
  el.addEventListener('contextmenu', e => e.preventDefault());
}
addEventListener('pointerdown', () => Sound.init(), { capture: true });
function steerInput() {
  const l = keys.arrowleft || keys.a || touch.left, r = keys.arrowright || keys.d || touch.right;
  let s = (l ? 1 : 0) - (r ? 1 : 0);
  if (!s && Tilt.enabled) s = Tilt.steer();
  return s;
}

// ---------- settings ----------
const set = () => Store.data.settings;
// interface language (menus, settings, instructions); the learning track (which letters, words and numbers the
// worlds teach) follows it: the title's EN/ع button and the hub's أ ب ت | ABC switch change both (setLang)
const ui = () => UI[set().uiLang === 'en' ? 'en' : 'ar'];
const trackLang = () => (set().track === 'en' ? 'en' : 'ar');
const unlockText = () => (Store.data.unlockAll ? ui().lock : ui().unlock);
function applyUiLang() {
  const u = ui(), L = set().uiLang === 'en' ? 'en' : 'ar';
  document.documentElement.lang = L; document.documentElement.dir = u.dir;
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = u[el.dataset.i18n]; });
  document.querySelectorAll('[data-aria]').forEach(el => el.setAttribute('aria-label', u.aria[el.dataset.aria] || el.dataset.aria));
  document.querySelectorAll('[data-lang]').forEach(b => { b.textContent = u.switchTo; b.setAttribute('aria-label', u.switchLabel); });
  if (ZOO) ZOO.setBanner(u.banner);
}
function toggleUiLang() {
  Sound.init(); Sound.click();
  setLang(set().uiLang === 'en' ? 'ar' : 'en');
}
// one language for everything: menus, instructions and the letters, words and numbers taught (owner, 19 Nov 2026:
// the hub switch changing only the letters while the menus stayed Arabic was confusing)
function setLang(lang) {
  set().uiLang = lang; set().track = lang; Store.save(); applyUiLang();
  if (S.mode === 'hub') renderHub();
}
document.querySelectorAll('[data-lang]').forEach(b => b.addEventListener('click', toggleUiLang));
function applySettings() {
  const s = set();
  Sound.setSfx(s.sfx); Sound.setMusic(s.music); Voice.enabled = s.voice; setHaptics(s.haptics);
  Voice.rate = s.voiceRate === 'slow' ? 0.75 : 0.9;
  if (s.flip !== (Tilt.sign < 0)) Tilt.flip();
  $('hud').classList.toggle('tilting', Tilt.enabled);
  // calm mode also follows the device's "reduce motion" setting
  document.body.classList.toggle('calm', !!s.calm || reduceMotion.matches);
  document.body.classList.toggle('big', !!s.bigText);
  if (!s.captions) $('cap').classList.add('hidden');
}
const reduceMotion = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
if (reduceMotion.addEventListener) reduceMotion.addEventListener('change', () => applySettings());
// captions: the line being spoken, written at the bottom of the screen
Voice.onText = t => {
  const c = $('cap');
  if (!t || !set().captions) { c.classList.add('hidden'); return; }
  c.textContent = t; c.dir = /[\u0600-\u06ff]/.test(t) ? 'rtl' : 'ltr'; c.classList.remove('hidden');
};
// ---------- play time (parents' setting): after the minutes of the day are used, the kart sleeps ----------
// A level is never cut off: the check runs when a level would start and on the way back to the map or the hub.
// A parent can give more time behind the gate; the count starts again the next day.
const today = () => new Date().toDateString();
function playState() { const p = Store.data.play; if (!p || p.day !== today()) Store.data.play = { day: today(), used: 0 }; return Store.data.play; }
let playSaveT = 0;
function playTick(dt) {
  if (!set().timer || document.hidden || S.paused || S.mode === 'boot' || S.mode === 'title' || !$('sleep').classList.contains('hidden') || !$('settings').classList.contains('hidden')) return;
  playState().used += dt; playSaveT += dt;
  if (playSaveT > 20) { playSaveT = 0; Store.save(); }
}
const timeUp = () => set().timer > 0 && playState().used >= set().timer * 60;
function sleepCheck() {
  if (!timeUp()) return false;
  const u = ui(), el = $('sleep');
  el.dir = u.dir; $('slkart').innerHTML = kartSvg(KART_COLORS[Store.data.kart]);
  $('sltitle').textContent = u.sleepTitle; $('slsub').textContent = u.sleepSub; $('slpar').textContent = u.sleepParent;
  el.classList.remove('hidden'); Voice.stop(); Sound.stopMusic(); Store.save();
  return true;
}
function wakeUp() { playState().used = 0; Store.save(); $('sleep').classList.add('hidden'); Sound.startMusic(); }
Voice.onStart = () => Sound.setDuck(true);
Voice.onEnd = () => Sound.setDuck(false);

// ---------- zoo population ----------
function slotPlan(excludeIdx) {
  // animals already met go into the enclosures (most recent first), the rest show a mystery "؟"
  const met = [];
  Store.prog('letter', TR.lang).forEach((st, i) => { if (st > 0 && i !== excludeIdx) met.push(i); });
  met.reverse();
  const plan = [];
  const upcoming = [];
  for (let i = 0; i < TR.letters.length; i++) if (!Store.prog('letter', TR.lang)[i] && i !== excludeIdx) upcoming.push(i);
  for (let k = 0; k < ZOO.slots.length; k++) {
    if (k < met.length) plan.push({ i: met[k], known: true });
    else { const i = upcoming[(k - met.length) % Math.max(1, upcoming.length)]; plan.push(i == null ? null : { i, known: false }); }
  }
  return plan;
}
const FAR_HAB = 190;      // how far away an enclosure is still drawn
function populateZoo(excludeIdx = -1, showcase = false) {
  setWorld(S.world);
  let plan = slotPlan(excludeIdx);
  if (showcase && plan.filter(p => p && p.known).length < 3) {
    // title screen: show a few friends so the zoo looks alive
    plan = plan.map((p, k) => (k < 4 ? { i: [0, 10, 19, 21][k], known: true } : p));
  }
  ZOO.slots.forEach((slot, k) => {
    const p = plan[k];
    const key = p ? ZOO.world + TR.lang + (p.known ? 'A' + p.i : 'M' + p.i) : 'none';
    let h = S.slotHabs[k];
    if (h && h.key === key) { h.group.visible = true; return; }
    if (h) { scene.remove(h.group); disposeOwned(h.group); }
    if (!p) { S.slotHabs[k] = null; return; }
    const L = TR.letters[p.i];
    const hab = makeHabitat(L.biome, p.known ? [L.animal] : [], p.known ? { big: L.ch, word: L.word } : { big: '؟', word: '' }, { seed: k * 13 + 1, world: ZOO.world });
    hab.group.position.set(slot.x, 0, slot.z); hab.group.rotation.y = slot.face;
    hab.key = key; scene.add(hab.group); S.slotHabs[k] = hab;
  });
}
function disposeOwned(obj) {
  // only geometry merged for this object and its own sign textures; shared caches stay alive
  obj.traverse(o => {
    if (!o.isMesh) return;
    // (the arch's hoops, floors and signs are made anew each time too: they stayed on the graphics card, about 13 per level)
    if (o.geometry && /^(Buffer|Torus|Circle|Plane)Geometry$/.test(o.geometry.type) && !o.geometry.userData.shared) o.geometry.dispose();
    if (o.userData.ownTex && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); }
  });
}

// ---------- level setup ----------
const isCall = () => S.kind === 'call';
const cur = () => (isCall() ? callLevels(TR.lang)[S.index] : S.kind === 'review' ? TR.letters[0] : S.kind === 'letter' || S.kind === 'haraka' || S.kind === 'mailbox' ? TR.letters[S.index] : S.kind === 'word' ? TR.words[S.index] : TR.numbers[S.index]);
// harakat mode: 6 syllables of one letter (fatha, kasra, damma, then the three again in a shuffled order)
const isHaraka = () => S.kind === 'haraka';
const sylAt = (k = 0) => SYLLABLES[S.index][S.seq[Math.min(S.seq.length - 1, S.collected + k)]];
const sylRow = i => SYLLABLES[i].map(x => x.ch).join(' ');
// the three syllables as images in their mark colours (map nodes, intro card)
const sylImgs = i => `<span class="sylrow">${SYLLABLES[i].map(x => `<img class="syl" alt="${x.ch}" src="${syllableURL(x.ch, x.color, '#2b1b6b', '#ffffff')}">`).join('')}</span>`;
// the question line for a letter or a syllable
const findLine = x => (x && x.mark ? HLINES.find(x) : TR.lines.find(x));
// marks are coloured while the child learns them (first 3) and again after a mistake; white in recall
const markColorFor = x => (x && x.mark && (!S.recall || S.missStreak > 0 || S.recentWrong) ? x.color : null);
function addMissNow() { if (isCall()) return; /* a sound mixed up is not a letter mixed up */ if (isHaraka()) Store.addHMiss(S.index); else Store.addMiss(missIdx(), TR.lang); }
// word mode: the word is built letter by letter; these give the letter objects it is made of
const isWord = () => S.kind === 'word';
const letterOf = ch => TR.letters.find(x => x.ch === ch);
const nextLetter = (k = 0) => { const W = cur(); return letterOf(W.parts[Math.min(W.parts.length - 1, S.collected + k)]); };
// which letter a miss / wrong pick is about (saved per letter, for the parents' progress view)
const missIdx = () => (isWord() ? TR.letters.indexOf(nextLetter()) : S.index);
function drawWordHud() {
  const cv = $('wordhud'), g = cv.getContext('2d'), W = cur();
  g.clearRect(0, 0, cv.width, cv.height);
  drawWordProgress(g, W.word, S.collected, cv.width / 2, cv.height / 2 + 6, W.word.length > 3 ? 96 : 112, '#e4ddfb', '#ff4d6d');
}
// the stars of an end card light up one by one; leaving the card stops the ones still to come
let starTs = [];
function starPops(row, stars, t0) {
  starTs.forEach(clearTimeout);
  // each one flies in (.26 s in the style sheet) and is stamped down with its sound and sparks
  starTs = [...row.children].slice(0, stars).flatMap((el, i) => [setTimeout(() => el.classList.add('on'), t0 + i * 300), setTimeout(() => { Sound.star(); haptic('tick'); }, t0 + i * 300 + (calmOn() ? 0 : 240))]);
}
function clearLevel() { if (S.tut) { S.tut = null; $('hud').classList.remove('tut-l', 'tut-r'); }
  starTs.forEach(clearTimeout); starTs = []; clearTimeout(M && M.idleT);
  for (const p of S.pickups) removePickup(p);
  S.pickups = [];
  if (S.arch) { scene.remove(S.arch.group); disposeOwned(S.arch.group); S.arch = null; }
  if (S.stage) { scene.remove(S.stage.group); disposeOwned(S.stage.group); S.stage = null; ZOO.free(null); }
  parade.clear(); race.clear(); confetti.fx.clear();
  Voice.stop(); S.world = 'meadow';      // only a race asks for another world (startLevel)
}
// menu words are spoken only from recorded clips (none yet: see MENU_SAY in data.js)
const menuLine = k => MENU_SAY[set().uiLang === 'en' ? 'en' : 'ar'][k];
function sayMenu(k, opts) { const t = menuLine(k); if (t && Voice.hasClip(t)) Voice.say(t, opts); }
// the first race ever: a hand shows the left side, then the right side, until the child has steered both ways
const tutSeen = () => Store.data.seen.includes('tut');
function tutEnd() {
  if (!S.tut) return;
  S.tut = null; $('hud').classList.remove('tut-l', 'tut-r');
  if (!tutSeen()) { Store.data.seen.push('tut'); Store.save(); }
}
function tutStep(dt) {
  const t = S.tut; if (!t) return;
  if (Tilt.enabled) return tutEnd();
  t.t += dt;
  if (!t.l && S.steer > 0.35) t.l = true;
  else if (t.l && !t.r && S.steer < -0.35) t.r = true;
  $('hud').classList.toggle('tut-l', !t.l); $('hud').classList.toggle('tut-r', t.l && !t.r);
  if (t.said !== (t.l ? 2 : 1) && t.t > 0.6) { t.said = t.l ? 2 : 1; if (t.said === 1) sayMenu('steer', { interrupt: false }); }
  if ((t.l && t.r) || t.t > 25) tutEnd();
}
function startLevel(kind, index, lang) {
  if (kind === 'haraka' && !HARAKA_ENABLED) return toMap('letter');
  if ((kind === 'madd' || kind === 'train') && !MADD_ENABLED) return toMap('letter');
  if ((kind === 'mul' || kind === 'div') && !MUL_ENABLED) return toMap('number');
  // paid words lead to the parents' unlock screen instead (never straight into a store dialog)
  if (!Purchase.canPlay(kind, index)) { if (S.mode !== 'map') toMap(); askGrownup(); return; }
  if (sleepCheck()) { if (!['hub', 'map'].includes(S.mode)) toHub(); return; }
  clearLevel();
  S.tut = kind === 'letter' && index === 0 && !tutSeen() ? { l: false, r: false, t: 0, said: 0 } : null;
  if (lang) TR = TRACKS[lang];
  if (kind === 'haraka') TR = TRACKS.ar; // the harakat are an Arabic-only mode
  S.lang = TR.lang;
  if (kind === 'review') return startReview(index);
  if (kind === 'mailbox') return mailPlayable(TR.lang, index) ? startMail(index) : toMap((TR.lang === 'en' ? 'en' : '') + 'mailbox');
  if (kind === 'add' || kind === 'sub') return startAdd(kind, index);
  if (kind === 'mul') return startMul(index);
  if (kind === 'div') return startDiv(index);
  if (kind === 'bridge') return startBridge(index);
  if (kind === 'ntrain') return startTrain(index);
  if (isVowel(kind)) { TR = TRACKS[VOWEL_LANG[kind]]; S.lang = TR.lang; return startVowel(kind, index); }
  S.kind = kind; S.index = index; S.paused = false;
  const C = cur();
  S.world = S.forceWorld || worldTheme(kind, index, TR.lang);      // forceWorld: only for tests
  populateZoo(kind === 'letter' ? index : -1);
  S.u = GATE_U + 32; S.d = 0; S.vd = 0; S.speed = 0; S.boostT = 0; S.camH = T.heading(S.u);
  S.collected = 0; S.wrong = 0; S.coins = 0; S.spawned = 0; S.need = kind === 'letter' ? 5 : kind === 'word' ? C.parts.length : kind === 'haraka' ? 6 : kind === 'call' ? CALL_ROUNDS : C.n;
  S.seq = [0, 1, 2].concat([0, 1, 2].sort(() => Math.random() - 0.5));
  S.nextU = S.u + 85; S.missStreak = 0; S.countQ = null;
  S.misses = 0; S.assisted = 0; S.recentWrong = false; S.recall = false; S.lastPraise = -1;
  S.chipBusy = false; clearTimeout(S.chipT);
  S.quiz = null; S.quizWrong = 0; S.quizRows = 0;
  S.lvl = (S.lvl || 0) + 1;
  // HUD
  const glyph = kind === 'call' ? '' : kind === 'letter' ? C.ch : kind === 'word' ? C.word : kind === 'haraka' ? sylRow(index) : C.digit;
  if (kind === 'haraka' || kind === 'call') chipShowsTarget();
  else setChip(kind === 'word' ? letterOf(C.parts[0]).ch : glyph, kind === 'number' ? 'var(--org)' : 'var(--pink)');
  const slots = $('slots'); slots.innerHTML = '';
  for (let i = 0; i < S.need; i++) { const d = document.createElement('div'); d.className = 'slot' + (kind === 'number' ? ' apple' : ''); slots.appendChild(d); }
  slots.style.display = S.need && kind !== 'word' ? 'flex' : 'none';
  // word mode: the word itself is the progress bar (pale outline, fills in colour)
  $('wordhud').classList.toggle('hidden', kind !== 'word');
  if (kind === 'word') drawWordHud();
  $('hstars').textContent = '0';
  showScreen('hud');
  $('celebrate').classList.add('hidden'); $('pause').classList.add('hidden');
  // intro card
  const big = kind === 'letter' && C.card ? C.card : glyph, wd = kind === 'word' && wordURL(big, '#2b1b6b');
  $('introglyph').innerHTML = kind === 'call' ? `<span class="plate">${EAR}</span>` : kind === 'haraka' ? `<span class="plate">${sylImgs(index)}</span>` : wd ? `<span class="plate"><img class="wd" alt="${big}" style="--r:${wd.r}" src="${wd.src}"></span>` : `<img class="md" alt="${big}" src="${medalURL(big, kind === 'number' ? '#ff922b' : '#ff4d6d')}">`;
  $('introtext').textContent = kind === 'call' ? ui().modes.call : kind === 'letter' ? ui().collect(C) : kind === 'word' ? ui().buildWord(C) : kind === 'haraka' ? ui().harakaCollect(C) : (C.n ? ui().apples(glyph, C.n) : ui().zero);
  $('introtext').dir = ui().dir;
  // show the animal from the start: letter -> sound -> animal is the memory hook
  const img = $('introimg');
  if (kind !== 'number') { img.src = kind === 'call' ? BUSH : thumb(C.animal); img.classList.remove('hidden'); } else img.classList.add('hidden');
  $('intro').classList.remove('hidden', 'out');
  S.mode = 'intro'; S.modeT = 0; S.introDone = false;
  Sound.whoosh();
  if (kind === 'call') race.start(C);
  sayIntro();
  syncKart(0);
}
function sayIntro() {
  if (isCall()) { S.introDone = true; return; } // nothing to say: the ear and the bush show what to do
  const C = cur(), lvl = S.lvl;
  // letter intro: the sound once with its animal («جَ، جَمَل») and the name once, inside the call to play;
  // the race itself repeats the name and the chant, so the card does not say the letter three times
  const snd = TR.lines.sound(C);
  const lines = S.kind === 'letter' ? [Array.isArray(snd) ? [snd[0], snd[snd.length - 1]] : snd, TR.lines.letterIntro(C)]
    : S.kind === 'word' ? [C.say, TR.lines.wordIntro(C), TR.lines.find(letterOf(C.parts[0]))]
    : S.kind === 'haraka' ? [HLINES.intro(C), HLINES.chant(S.index)].concat(S.index === 0 ? [HLINES.howto] : []).concat([HLINES.find(sylAt(0))])
    : [C.say, TR.lines.numberIntro(C)];
  // only this level's intro may end the intro (a stopped older promise must not skip the new one)
  Voice.say(lines, { gap: 350 }).then(() => { if (S.lvl === lvl && !S.paused) S.introDone = true; });
}
// HUD target chip: the letter to find (or "؟" in recall rounds, where the child listens and finds the shape)
function setChip(text, bg) {
  // a letter with a haraka is drawn as an image: font marks are too small to read in the chip
  if (/[َ-ِ]/.test(text)) $('tglyph').innerHTML = `<img class="syl" alt="${text}" src="${syllableURL(text)}">`;
  else $('tglyph').innerHTML = `<img class="gl" alt="${text}" src="${glyphURL(text)}">`; // drawn by its ink: the font's line box cut the hamza of أ
  if (bg) $('tglyph').style.background = bg;
}
function chipShowsTarget() {
  const C = cur();
  if (isCall()) { $('tglyph').innerHTML = EAR; $('tglyph').style.background = 'var(--purple)'; return; }
  if (S.kind === 'word') return setChip(nextLetter().ch, 'var(--pink)');
  if (isHaraka()) { const x = sylAt(0); return S.recall ? setChip('؟', 'var(--purple)') : setChip(x.ch, x.color); }
  if (S.kind !== 'letter') return setChip(C.digit, 'var(--org)');
  setChip(S.recall ? (TR.lang === 'en' ? '?' : '؟') : C.ch, S.recall ? 'var(--purple)' : 'var(--pink)');
}
function pingChip() { $('target').classList.remove('ping'); void $('target').offsetWidth; $('target').classList.add('ping'); }

// ---------- pickups ----------
function addPickup(p) { scene.add(p.obj); S.pickups.push(p); return p; }
function removePickup(p) { scene.remove(p.obj); if (p.mat) p.mat.dispose(); if (p.glowMat) p.glowMat.dispose(); if (p.kind === 'boost') p.obj.geometry.dispose(); }
// one shared shadow for every bubble (was a new geometry + material per bubble, never freed)
let SHADOW_GEO = null, SHADOW_MAT = null;
function bubble(u, d, L, isTarget, color) {
  const g = new THREE.Group();
  const pos = T.pos(u, d); g.position.copy(pos);
  const mc = markColorFor(L);
  const mat = new THREE.SpriteMaterial({ map: L.map || bubbleTexture(L.ch, color, mc) });
  const spr = new THREE.Sprite(mat); spr.scale.set(4.6, 4.6, 1); spr.position.y = 3; spr.renderOrder = 2; g.add(spr);
  let glow = null, glowMat = null;
  if (isTarget) {
    // help halo, hidden until the child has made a mistake; drawn behind the bubble with normal blending
    glowMat = glowMaterial();
    glow = new THREE.Sprite(glowMat); glow.scale.set(7, 7, 1); glow.position.y = 3; glow.renderOrder = 1; glow.visible = false; g.add(glow);
  }
  if (!SHADOW_GEO) { SHADOW_GEO = new THREE.PlaneGeometry(3.4, 3.4); SHADOW_MAT = new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }); }
  const sh = new THREE.Mesh(SHADOW_GEO, SHADOW_MAT);
  sh.rotation.x = -Math.PI / 2; sh.position.y = 0.13; g.add(sh);
  return { mc, drawn: L, obj: g, spr, glow, mat, glowMat, col: color, u, d, kind: isTarget ? 'target' : 'wrong', letter: L, ph: Math.random() * 6, alive: true, r: 2.9, base: 4.6 };
}
function spawnAhead() {
  const C = cur();
  if (S.kind !== 'number') {
    const side = Math.random() < 0.5 ? 1 : -1;
    const colA = pick(BUBBLE_COLORS); let colB = pick(BUBBLE_COLORS); if (colB === colA) colB = BUBBLE_COLORS[(BUBBLE_COLORS.indexOf(colA) + 2) % BUBBLE_COLORS.length];
    const pending = S.pickups.filter(q => q.kind === 'target' && q.alive && !q.missed).length;
    // word mode: the letter after the ones already waiting on the road
    const target = isWord() ? nextLetter(pending) : isHaraka() ? sylAt(pending) : C;
    // difficulty ladder: a clearly different shape first; a dotted look-alike only once the child is doing well
    const hard = !isWord() && S.collected >= 2 && S.missStreak === 0 && !S.recentWrong;
    const ok = L => L !== C && L !== target && !(isWord() && C.parts.includes(L.ch)); // never a letter of the word itself
    let pool = [];
    if (!isHaraka()) {
      pool = TR.distractors(TR.letters.indexOf(target), hard).filter(ok);
      if (!pool.length) pool = TR.distractors(TR.letters.indexOf(target), false).filter(ok);
      if (!pool.length) pool = TR.letters.filter(ok);
    }
    // harakat: the other bubble is the same letter with another mark (بَ against بِ / بُ)
    const W = isHaraka() ? pick(SYLLABLES[S.index].filter(x => x.h !== target.h)) : pick(pool);
    const tp = addPickup(bubble(S.nextU, side * 4.4, target, true, colA));
    const wp = addPickup(bubble(S.nextU, -side * 4.4, W, false, colB));
    tp.pair = wp; wp.pair = tp;
    if ((isWord() || isHaraka()) && S.spawned === 0) tp.asked = true; // the intro already asked for the first one
    S.spawned++;
    if (S.spawned % 3 === 0 && !isWord() && !isHaraka()) { const pad = makeBoostPad(); const at = S.nextU + 34; pad.position.copy(T.pos(at, 0)); pad.position.y = 0.1; pad.rotation.y = T.heading(at); addPickup({ obj: pad, u: at, d: 0, kind: 'boost', alive: true, r: 2.6 }); }
    for (let k = 1; k <= 3; k++) spawnCoin(S.nextU + 14 + k * 9, (S.spawned % 2 ? 1 : -1) * (k - 2) * 2.4);
    // word / harakat mode: more road between pairs so the feedback and the next question finish first
    // (harakat: a wrong pick spells the syllable and asks again, up to ~6.3 s of voice; 170 u is 6.8 s at normal speed)
    S.nextU += isWord() || isHaraka() ? 170 : 78;
  } else {
    const d = pick([-4.4, 0, 4.4]);
    const g = makeApple(); g.scale.setScalar(1.35);
    g.position.copy(T.pos(S.nextU, d)); g.position.y = 2;
    addPickup({ obj: g, u: S.nextU, d, kind: 'apple', alive: true, r: 3.3, ph: Math.random() * 6 });
    S.spawned++;
    if (S.spawned % 2 === 0) for (let k = 0; k < 2; k++) spawnCoin(S.nextU + 18 + k * 9, -d * 0.5);
    S.nextU += 46;
  }
}
// number levels end with a choice: three digits across the road, one is the number of apples just counted.
// (Before, a number level had nothing to choose and always gave 3 stars.)
// After a wrong pick the row comes again with the right digit glowing; after three, only two digits are left.
const digitAsk = () => { const C = cur(); return TR.lang === 'ar' && Voice.hasClip('أَيْنَ') ? ['أَيْنَ', C.say] : C.say; };
function spawnDigitRow() {
  const C = cur(), max = TR.numbers.length - 1;
  const others = shuffle([C.n - 1, C.n + 1, C.n + 2, C.n - 2].filter(n => n >= 1 && n <= max)).slice(0, S.quizWrong >= 3 ? 1 : 2);
  const lanes = shuffle(others.length === 2 ? [-4.6, 0, 4.6] : [-4.4, 4.4]);
  const u = T.wrapU(S.u + (S.quizRows ? 62 : 80)), cols = shuffle([...BUBBLE_COLORS]);
  [C.n, ...others].forEach((n, i) => {
    const b = bubble(u, lanes[i], { ch: TR.numbers[n].digit }, n === C.n, cols[i]);
    Object.assign(b, { kind: 'digit', right: n === C.n, n, r: 2.2 });
    if (b.glow && S.quizWrong > 0 && set().hint) b.glow.visible = true;
    if (b.right && S.quizWrong >= 3) { b.assist = true; }
    addPickup(b);
  });
  if (S.quizRows > 0 && S.quizRows > S.quizWrong) Voice.say(digitAsk(), { interrupt: false }); // the row was passed without a pick
  S.quizRows++;
}
function spawnCoin(u, d) { const s = makeStar(); s.position.copy(T.pos(u, d)); s.position.y = 1.8; addPickup({ obj: s, u, d, kind: 'coin', alive: true, r: 2.4, ph: Math.random() * 6 }); }

const tmpV = new THREE.Vector3();
function screenPos(v) { tmpV.copy(v).project(camera); return { x: (tmpV.x + 1) / 2 * innerWidth, y: (1 - tmpV.y) / 2 * innerHeight }; }
function flyToSlot(worldPos, html, slotIdx, cls) {
  const slot = $('slots').children[slotIdx]; if (!slot) return;
  const a = screenPos(worldPos), r = slot.getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'flyer'; f.innerHTML = html;
  if (cls) f.style.background = cls;
  f.style.left = a.x + 'px'; f.style.top = a.y + 'px'; document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top + r.height / 2) + 'px'; f.style.transform = 'scale(.55)'; }));
  setTimeout(() => { f.remove(); slot.classList.add('on'); slot.innerHTML = html; if (cls) slot.style.background = cls; }, 720);
}
// shows a praise word and returns the SAME word for the voice (never the same one twice in a row)
function praise() {
  let i = (Math.random() * TR.praiseShow.length) | 0;
  if (i === S.lastPraise) i = (i + 1) % TR.praiseShow.length;
  S.lastPraise = i;
  const el = $('praise'); el.textContent = TR.praiseShow[i]; el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  return TR.praise[i];
}
// a big red ✕ for a wrong pick, in every mode (the voice still names what was picked)
function showX() { $('praise').classList.remove('show'); const el = $('xmark'); el.classList.remove('show'); void el.offsetWidth; el.classList.add('show'); }
// a right pick: ring, flash and inked stars that travel along with the kart (calm mode: the ring only)
function pickFx(at) { confetti.fx.right(at, T.heading(S.u), S.speed, calmOn()); if (kart.cheer) kart.cheer(); }
function wrongFx(at) { S.wobble = calmOn() ? 0 : 0.6; if (!calmOn()) confetti.fx.puff(at, 4, 1.3, 0xc2c6d2, T.heading(S.u), S.speed * 0.8); }
function hitPickup(p) {
  p.alive = false;
  const wp = p.obj.position.clone(); wp.y += 2.5;
  const C = cur();
  if (isCall() && p.letter) return race.hit(p, wp);
  if (p.kind === 'target') {
    const n = S.collected++; S.missStreak = 0; S.recentWrong = false; kart.cheerT = 1.4;
    Sound.collect(n); haptic('tick'); pickFx(wp);
    if (S.kind === 'letter') parade.right();
    if (isWord()) {
      // the letter flies into the word, which fills in; the bubbles ahead switch to the next letter
      flyToWord(wp, p.letter.ch); retarget(); chipShowsTarget(); pingChip();
      if (S.collected >= S.need) { praise(); Voice.say([TR.lines.wordBlend(C), TR.lines.gate], { gap: 500 }); }
      else Voice.say([p.letter.name, askNext(p)], { gap: 350 });
      p.pop = 0;
      return;
    }
    if (isHaraka()) {
      // the syllable fills its slot on its mark's colour; the bubbles ahead switch to the next one
      const x = p.letter;
      flyToSlot(wp, `<img class="syl" alt="${x.ch}" src="${syllableURL(x.ch)}">`, n, x.color);
      if (S.collected === 3) S.recall = true; // second half: white marks, the voice asks, the chip shows ؟
      retarget(); chipShowsTarget(); pingChip();
      if (S.collected >= S.need) { praise(); Voice.say([HLINES.chant(S.index), TR.lines.gate], { gap: 450 }); }
      // the syllable once («بَ»), then the next question: the spelling is kept for wrong picks and the chip tap
      else Voice.say([x.tts, askNext(p)], { gap: 350 });
      p.pop = 0;
      return;
    }
    flyToSlot(wp, C.ch, n);
    pingChip();
    // after 2 letters: recall rounds, the chip hides the glyph and the voice asks for it
    if (S.kind === 'letter' && S.collected === 2 && S.need > 3) { S.recall = true; setTimeout(() => { if (S.mode === 'drive' && S.recall && !S.chipBusy) chipShowsTarget(); }, 900); }
    if (S.collected >= S.need) Voice.say([praise(), TR.lines.gate], { gap: 350 });
    // the letter's NAME only (the owner: no «أَ، أَسَد» after a pick), praise on every other one, then the next question
    else if (S.collected % 2 === 1) Voice.say([C.name, askNext(p)], { gap: 350 });
    else Voice.say([C.name, praise(), askNext(p)], { gap: 300 });
    p.pop = 0;
  } else if (p.kind === 'wrong') {
    S.wrong++; wrongFx(wp); parade.wrong(); S.recentWrong = true; S.missStreak++; // wrong picks lead to help too, not only missed letters
    if (p.pair) p.pair.handled = true; // its target will pass behind the kart: already counted as this mistake
    const T0 = p.pair && p.pair.letter ? p.pair.letter : C;
    addMissNow();
    Sound.wrong(); haptic('bump'); showX();
    p.mat.color.setHex(0x9aa5b1);
    // name what was picked, then ask again for the right one, and show it on the chip for a moment
    const nx = nextTarget(p.pair) || p.pair;
    // word mode: the letter still missing (this pair's target is about to be passed, not yet counted as missed)
    const want = isWord() ? nextLetter() : isHaraka() ? sylAt(0) : nx && nx.letter ? nx.letter : T0;
    if (nx) nx.asked = true;
    if (S.missStreak >= 3 && nx !== p.pair) assistPair(nx);
    S.askedCh = want.ch; S.askedT = S.t;
    if (isHaraka()) retarget(); // the marks on the road get their colours back straight away
    // harakat: spell what was picked («بَاءْ، كَسْرَة، بِ»), then ask for the wanted one
    const clue = isHaraka() ? WHY.ar['h' + want.h] : TR.lang === 'ar' ? LETTER_CLUE[want.ch] : '', more = clue || (want.say ? TR.lines.sound(want) : '');
    Voice.say([isHaraka() ? HLINES.spell(p.letter) : TR.lines.wrong(p.letter), recorded(more), findLine(want)].filter(Boolean), { gap: 260 });
    whyCard(p.letter.ch, want.ch, clue ? plain(clue) : '');
    setChip(want.ch, isHaraka() ? want.color : 'var(--pink)'); pingChip(); S.chipBusy = true;
    clearTimeout(S.chipT); S.chipT = setTimeout(() => { S.chipBusy = false; if (S.mode === 'drive') chipShowsTarget(); }, 2600);
    p.pop = 0;
  } else if (p.kind === 'apple') {
    const n = S.collected++;
    Sound.collect(n); haptic('tick'); pickFx(wp);
    flyToSlot(wp, `<span style="font-size:.8em">${TR.digits(n + 1)}</span>`, n, '#ff4d4d');
    const num = TR.numbers[n + 1] ? TR.numbers[n + 1].say : '';
    if (S.collected >= S.need) {
      // apples still on the road go away: one more pick would count past the number being taught
      for (const q of S.pickups) if (q.kind === 'apple' && q !== p && q.alive) { q.alive = false; q.pop = 0; }
      S.quiz = 'ask'; setChip(TR.lang === 'ar' ? '؟' : '?', 'var(--org)'); pingChip(); Voice.say([num, digitAsk()], { gap: 600 }); }
    else Voice.say(num);
    p.pop = 0;
  } else if (p.kind === 'digit') {
    // the question after the apples: which of the digits on the road is the number just counted?
    for (const q of S.pickups) if (q.kind === 'digit' && q !== p && q.alive) { q.alive = false; q.pop = 0; }
    if (p.right) {
      S.quiz = 'done'; kart.cheerT = 1.4;
      Sound.collect(S.need); haptic('tick'); pickFx(wp);
      setChip(C.digit, 'var(--org)'); pingChip();
      Voice.say([praise(), TR.lines.gate], { gap: 350 });
    } else {
      S.wrong++; S.quizWrong++; wrongFx(wp);
      Sound.wrong(); haptic('bump'); showX();
      p.mat.color.setHex(0x9aa5b1);
      // name the digit that was picked, then ask again
      Voice.say([TR.numbers[p.n].say, recorded(WHY[TR.lang].raceNum), recorded(C.say), digitAsk()].filter(Boolean), { gap: 350 });
      whyCard(TR.digits(p.n), `<span class="apx">${'<i></i>'.repeat(S.need)}</span>`, plain(WHY[ui().dir === 'rtl' ? 'ar' : 'en'].raceNum).replace(/:$/, ''));
    }
    p.pop = 0;
  } else if (p.kind === 'coin') {
    S.coins++; $('hstars').textContent = S.coins; Sound.star(); if (!calmOn()) confetti.burst(wp, 6, 4, [0xffd60a, 0xfff3bf], 0.35);
    p.pop = 0;
  } else if (p.kind === 'boost') {
    S.boostT = 1.6; Sound.boost(); haptic('boost'); p.alive = true; p.used = true;
  }
}
// the animal parade: friends already met run along (not the one being earned, nor those riding in the kart),
// then the starter friends; a weaker phone gets fewer
const parade = new Parade({ bushes: () => race.bushes, scene, camera, S, Sound, Voice, get T() { return T; }, get fx() { return confetti.fx; }, max: () => [3, 2, 1][Q.level],
  friends: () => {
    const no = cur().animal, L = Store.data.look, met = shuffle(metAnimals().filter(id => id !== no && id !== L.pilot && id !== L.driver)), spare = [...STARTERS, 'sheep', 'horse'];
    return [...new Set([...met, ...spare])].filter(id => id !== no && isAnimal(id));
  } });
// the listening race «من ينادي؟» (src/calls.js): its rules live there; these are the game's own effects it uses
const race = new CallRace({ S, scene, Sound, Voice, parade, thumb: id => thumb(id), bubble, addPickup, spawnCoin, assist: p => assistPair(p), get T() { return T; }, get fx() { return confetti.fx; }, get confetti() { return confetti; },
  calm: calmOn, hintOn: () => set().hint, track: () => TR, praise, seen: () => Store.data.seen.includes('guide:call'), guideDone: () => guideDone('call'), hand: id => handTo(id && $(id)),
  side: d => { if (S.tut) return; const on = S.mode === 'drive' && !Tilt.enabled; $('hud').classList.toggle('tut-l', on && d > 0); $('hud').classList.toggle('tut-r', on && d < 0); },
  room: p => S.slotHabs.reduce((m, h) => (h ? Math.min(m, h.group.position.distanceTo(p)) : m), 99),
  right: (at, n, html) => { kart.cheerT = 1.4; Sound.collect(n); haptic('tick'); pickFx(at); flyToSlot(at, html, n, '#fff3cf'); pingChip(); },
  wrong: (p, at) => { wrongFx(at); parade.wrong(); Sound.wrong(); haptic('bump'); showX(); p.mat.color.setHex(0x9aa5b1); } });
// the next target bubble still ahead of the kart (skipping `not`)
function nextTarget(not) {
  let best = null, bd = 1e9;
  for (const q of S.pickups) { if (q.kind !== 'target' || !q.alive || q === not) continue; const du = T.delta(S.u, q.u); if (du > 1 && du < bd) { bd = du; best = q; } }
  return best;
}
// the question for the next pair, said right after the feedback for this one (never cut off by it):
// in recall rounds and after a mistake
function askNext(cur0) {
  const nx = nextTarget(cur0);
  if (!nx || nx.asked) return null;
  if (!(isWord() || isHaraka() || S.recall || S.missStreak >= 1 || S.recentWrong)) return null;
  nx.asked = true;
  return findLine(nx.letter);
}
// the child is not steering at all: bring the letter straight ahead (counted as helped)
function assistPair(p) {
  if (!p || p.assist) return;
  p.d = 0; p.obj.position.copy(T.pos(p.u, 0)); p.assist = true;
  if (p.pair) { p.pair.used = true; p.pair.mat.color.setHex(0x9aa5b1); p.pair.mat.opacity = 0.5; p.pair.mat.transparent = true; }
}
// a pair comes into view: help after mistakes; speaks only if nothing asked yet
function announcePair(p) {
  p.announced = true;
  if (S.missStreak >= 3) assistPair(p);
  if (p.glow && set().hint && (S.missStreak >= 1 || S.recentWrong)) p.glow.visible = true;
  // fallback only for the nearest pair: a pair further back would be cut off by the feedback of the one in front
  if (!p.asked && !Voice.busy && nextTarget(null) === p && (isWord() || isHaraka() || S.recall || S.missStreak >= 1 || S.recentWrong)) { p.asked = true; Voice.say(findLine(p.letter)); }
}
// word mode: bubbles already on the road ask for the letters still missing, in order
function retarget() {
  if (isHaraka()) return retargetHaraka();
  if (!isWord()) return;
  const W = cur();
  const ts = S.pickups.filter(q => q.kind === 'target' && q.alive && !q.missed).sort((a, b) => T.delta(S.u, a.u) - T.delta(S.u, b.u));
  ts.forEach((q, i) => {
    const L = nextLetter(i);
    if (q.letter === L) return;
    // keep `asked` when this letter was just asked for after a wrong pick (no double question)
    q.letter = L; q.asked = L.ch === S.askedCh && S.t - (S.askedT || -99) < 4;
    q.mat.map = bubbleTexture(L.ch, q.col); q.mat.needsUpdate = true;
    if (q.pair && (q.pair.letter === L || W.parts.includes(q.pair.letter.ch))) {
      const pool = TR.distractors(TR.letters.indexOf(L), false).filter(x => !W.parts.includes(x.ch));
      if (pool.length) { q.pair.letter = pick(pool); q.pair.mat.map = bubbleTexture(q.pair.letter.ch, q.pair.col); q.pair.mat.needsUpdate = true; }
    }
  });
}
// harakat: bubbles ahead ask for the syllables still missing, in order; the other bubble never shows the same mark
function retargetHaraka() {
  const ts = S.pickups.filter(q => q.kind === 'target' && q.alive && !q.missed).sort((a, b) => T.delta(S.u, a.u) - T.delta(S.u, b.u));
  ts.forEach((q, i) => {
    const x = sylAt(i);
    if (q.letter !== x) { q.letter = x; q.asked = x.ch === S.askedCh && S.t - (S.askedT || -99) < 4; }
    if (q.pair && q.pair.letter.h === x.h) q.pair.letter = pick(SYLLABLES[S.index].filter(y => y.h !== x.h));
    // redraw when the letter OR the colour rule changed (recall starts, a mistake brings colours back)
    for (const b of q.pair ? [q, q.pair] : [q]) {
      const mc = markColorFor(b.letter);
      if (b.drawn !== b.letter || b.mc !== mc) { b.mc = mc; b.drawn = b.letter; b.mat.map = bubbleTexture(b.letter.ch, b.col, mc); b.mat.needsUpdate = true; }
    }
  });
}
function flyToWord(worldPos, ch) {
  const hud = $('wordhud'), a = screenPos(worldPos), r = hud.getBoundingClientRect();
  const f = document.createElement('div'); f.className = 'flyer'; f.textContent = ch;
  f.style.left = a.x + 'px'; f.style.top = a.y + 'px'; document.body.appendChild(f);
  requestAnimationFrame(() => requestAnimationFrame(() => { f.style.left = (r.left + r.width / 2) + 'px'; f.style.top = (r.top + r.height / 2) + 'px'; f.style.transform = 'scale(.5)'; }));
  setTimeout(() => { f.remove(); drawWordHud(); $('wordhud').classList.remove('pop'); void $('wordhud').offsetWidth; $('wordhud').classList.add('pop'); }, 720);
}
function updatePickups(dt) {
  const t = S.t; confetti.fx.boost = S.boostT > 0 && !calmOn();
  for (const p of S.pickups) {
    if (p.spr) {
      // bubbles far away are drawn bigger, so the letter is readable early enough to choose a side
      const du0 = T.delta(S.u, p.u);
      p.obj.children[p.obj.children.length - 1].visible = du0 < 80;      // its shadow is a line of a pixel far away
      if (p.alive) { const n = p.near || 4.6; p.base = clamp(n + (du0 - 22) * 0.04, n, p.far || 8); if (p.born < 0.4) { p.born += dt; const k = Math.min(1, p.born / 0.4) - 1; p.base *= Math.max(0.02, 1 + 2.4 * k * k * k + 1.4 * k * k); } }
      const bob = Math.sin(t * 3 + p.ph) * 0.35;
      p.spr.position.y = 3 + bob + (p.base - 4.6) * 0.3;
      if (p.glow) { p.glow.position.y = p.spr.position.y; const s = p.base * 1.55 + Math.sin(t * 6 + p.ph) * 0.4; p.glow.scale.set(s, s, 1); }
      if (p.alive) { const s = p.base + (p.kind === 'target' ? Math.sin(t * 5 + p.ph) * 0.2 : 0); p.spr.scale.set(s, s, 1); }
    } else if (p.kind === 'apple' || p.kind === 'coin') {
      // far coins are a few pixels: no ink line, and further on not drawn (pays for the parade's draw calls)
      if (p.kind === 'coin') { const du = T.delta(S.u, p.u); p.obj.visible = du < 115; if (p.obj.children[0]) p.obj.children[0].visible = du < 50; }
      p.obj.rotation.y += dt * 2.5; if (p.alive) p.obj.position.y = (p.kind === 'apple' ? 2 : 1.8) + Math.sin(t * 3 + p.ph) * 0.3;
    }
    if (p.pop != null) {
      p.pop += dt;
      const k = p.pop / 0.35;
      if (p.spr) { const s = p.base * (1 - k * 0.7); p.spr.scale.set(s, s, 1); p.spr.position.y += k * 3; p.mat.opacity = 1 - k; p.mat.transparent = true; if (p.glow) p.glow.visible = false; }
      else { p.obj.scale.setScalar((p.kind === 'apple' ? 1.35 : 1) * Math.max(0.05, 1 - k)); p.obj.position.y += dt * 10; }
      if (k >= 1) { p.dead = true; }
    }
  }
  // collisions + cleanup
  for (const p of S.pickups) {
    const du = T.delta(S.u, p.u);
    if (p.kind === 'target' && p.alive && !p.announced && du < 95) announcePair(p);
    if (p.alive && !p.used && du < 1.8 && du > -1.8 - S.speed * dt && Math.abs(S.d - p.d) < p.r) { if (p.assist) S.assisted++; hitPickup(p); }
    if (p.kind === 'target' && p.alive && !p.missed && du < -3) {
      p.missed = true;
      if (!p.handled) { S.missStreak++; S.misses++; addMissNow(); }
      if (isWord() || isHaraka()) retarget();
      const nx = nextTarget(p);
      if (nx) {
        if (S.missStreak >= 3) assistPair(nx);
        if (nx.glow && set().hint) nx.glow.visible = true;
      }
      const q = askNext(p);
      if (q) Voice.say(q, { interrupt: false });
    }
    if (du < -4.5 && p.pop == null) p.dead = true;
    else if (du < -10) p.dead = true;
  }
  const keep = [];
  for (const p of S.pickups) { if (p.dead) removePickup(p); else keep.push(p); }
  S.pickups = keep;
}

// ---------- kart ----------
function syncKart(dt) {
  const m = kart;
  const pos = T.pos(S.u, S.d);
  let h = T.heading(S.u) + Math.atan2(S.vd, Math.max(6, S.speed));
  const fin = S.mode === 'celebrate' && finish.on;
  if (fin) h = finish.kartAt(pos, m); else if (finish.on) finish.free(m);          // parked beside the new friend
  m.root.position.copy(pos);
  m.root.rotation.y = h;
  const calm = document.body.classList.contains('calm'), show = S.mode === 'garage' || fin;
  const wob = S.wobble > 0 && !calm ? Math.sin(S.wobble * 40) * S.wobble * 0.25 : 0;
  m.tilt.rotation.z = damp(m.tilt.rotation.z, -S.vd * 0.018 + wob, 10, dt || 0.016);
  m.tilt.position.y = calm ? 0 : Math.sin(S.t * 18) * 0.03 * Math.min(1, S.speed / 10);
  for (const w of m.wheels) { w.spin.rotation.x += S.speed * (dt || 0) / w.r; if (w.front) w.steer.rotation.y = S.steer * 0.4; }
  m.wheel.rotation.z = S.steer * 0.8;
  // a right answer: the driver looks back at the child and cheers (cheerT is set where the answer is counted)
  if (m.cheerT > (m.cheered || 0)) m.cheer();
  m.cheered = m.cheerT || 0; if (m.cheerT > 0 && !m.pilotAnimal && !m.driverAnimal) m.cheerT -= dt || 0;
  // in the garage the driver turns to the camera
  let look = null; if (show) { look = Math.atan2(camera.position.x - pos.x, camera.position.z - pos.z) - h; look = Math.atan2(Math.sin(look), Math.cos(look)); }
  m.animate(dt || 0, { turn: clamp(S.vd / 14, -1, 1), speed: S.speed, steer: S.steer, wave: show || S.mode === 'title', look, calm });
}
function driveKart(dt, allowSteer, targetSpeed) {
  const s = allowSteer ? steerInput() : 0;
  S.steer = damp(S.steer, s, 12, dt);
  if (S.boostT > 0) S.boostT -= dt;
  const tgt = targetSpeed + (S.boostT > 0 ? 12 : 0);
  S.speed = damp(S.speed, tgt, S.speed < tgt ? 1.6 : 2.4, dt);
  S.vd = damp(S.vd, S.steer * 14, 9, dt);
  S.d += S.vd * dt;
  if (Math.abs(S.d) > LANE) { S.d = Math.sign(S.d) * LANE; if (Math.abs(S.vd) > 6) { Sound.bump(); haptic('tick'); } S.vd = 0; }
  if (S.wobble > 0) S.wobble -= dt;
  S.u = T.wrapU(S.u + S.speed * dt);
}
const baseSpeed = () => (set().speed === 'slow' ? 19 : 25);

// ---------- camera ----------
const camPos = new THREE.Vector3(), camLook = new THREE.Vector3();
function chaseTargets(outPos, outLook) {
  const p = T.pos(S.u, S.d);
  const fx = Math.sin(S.camH), fz = Math.cos(S.camH);
  outPos.set(p.x - fx * 13.5, 6.4, p.z - fz * 13.5);
  outLook.set(p.x + fx * 9, 1.8, p.z + fz * 9);
}
function updateChase(dt, k = 5) {
  S.camH = S.camH + Math.atan2(Math.sin(T.heading(S.u + 6) - S.camH), Math.cos(T.heading(S.u + 6) - S.camH)) * (1 - Math.exp(-4 * dt));
  const tp = new THREE.Vector3(), tl = new THREE.Vector3();
  chaseTargets(tp, tl);
  camPos.x = damp(camPos.x, tp.x, k, dt); camPos.y = damp(camPos.y, tp.y, k, dt); camPos.z = damp(camPos.z, tp.z, k, dt);
  camLook.x = damp(camLook.x, tl.x, k * 1.5, dt); camLook.y = damp(camLook.y, tl.y, k * 1.5, dt); camLook.z = damp(camLook.z, tl.z, k * 1.5, dt);
  camera.position.copy(camPos); camera.lookAt(camLook);
}
function followSun(target) {
  const [x, y, z] = ZOO.look.sunAt; sun.position.set(target.x + x, target.y + y, target.z + z); sun.target.position.copy(target); sun.target.updateMatrixWorld();
}

// ---------- gate + stage ----------
function spawnGate() {
  const C = cur();
  // remove anything still waiting ahead
  for (const p of S.pickups) if (T.delta(S.u, p.u) > 6 && p.kind !== 'coin') { p.dead = true; }
  S.archU = T.wrapU(S.u + (S.need === 0 ? 75 : 105));
  const arch = isCall() ? makeArch('', '') : S.kind === 'word' ? makeArch(C.word, '') : isHaraka() ? makeArch(sylRow(S.index), '') : makeArch(S.kind === 'letter' ? C.ch : C.digit, C.word);
  arch.group.position.copy(T.pos(S.archU, 0)); arch.group.rotation.y = T.heading(S.archU);
  if (isCall()) { arch.sign.material.map.dispose(); arch.sign.material.map = race.signTexture(); arch.sign.position.set(0, FENCE - 3.3, -0.8); arch.sign.scale.setScalar(1.25); parade.leave(C.animal); } // the star animal waits on the stage
  scene.add(arch.group); S.arch = arch;
  Sound.gateOpen();
  // coins leading to the gate
  for (let k = 1; k <= 5; k++) spawnCoin(S.archU - 16 * k, Math.sin(k) * 3);
}
function buildStage() {
  const C = cur();
  const number = S.kind === 'number', wide = number ? Math.max(6, (C.n > 6 ? Math.ceil(C.n / 2) : C.n) * (C.n > 5 ? 1.9 : 2.3) + 1.8) : 0;       // the table's width (makeAppleTable)
  // the place with a free view: away from other parts of the road, no tree in front of the camera, close to the gate
  let best = null; const F = finish.frame(number, wide);
  for (const du of [32, 38, 26, 44, 50]) for (const side of [1, -1]) {
    const u = T.wrapU(S.archU + du), at = T.pos(u, 0), c = at.clone().addScaledVector(T.normal(u), side * (FENCE + 18));
    const cost = finish.hidden(c, at.clone().sub(c).setY(0).normalize(), F, ZOO.trees) * 10 - Math.min(T.clearance(c.x, c.z, u, 45), 40) + Math.abs(du - 32) * 0.2;
    if (!best || cost < best.cost) best = { c, cost, side, u, at };
  }
  S.stageU = best.u; const road = best.at;
  S.stageC.copy(best.c);
  // hide nearby enclosures, mushroom houses and flag strings so the stage is clear
  ZOO.free(best.c);
  for (const h of S.slotHabs) if (h) h.group.visible = h.group.position.distanceTo(best.c) > 34;
  const hab = makeHabitat(C.biome, [], null, { radius: 12, seed: 99 + S.index, world: ZOO.world, clear: finish.plan(number, wide) });
  hab.group.position.copy(best.c); hab.group.rotation.y = Math.atan2(road.x - best.c.x, road.z - best.c.z);
  // the new friend is one skinned mesh, like the parade's: 3 draw calls instead of about 17, and legs for its pose
  let hero = null; if (!number) { hero = isAnimal(C.animal) ? makeRunner(C.animal) : makeFriend(C.animal); if (hero.meshes) hero.meshes[0].geometry.addEventListener('dispose', () => hero.meshes[0].skeleton.dispose()); hab.animals.push(hero); hab.group.add(hero.root); }
  finish.build(hab, hero, number);
  hab.items = hab.animals.map(a => ({ root: a.root, baseScale: a.baseScale, animal: a }));
  if (number) {
    // numbers: exactly n apples on a table, they appear one by one while counting
    const table = makeAppleTable(C.n, TR.digits, TR.lang === 'en');
    table.group.position.set(0, 0.36, 1.5); hab.group.add(table.group);
    hab.items = table.apples; for (const a of table.apples) oneMesh(a.apple);
  }
  scene.add(hab.group); S.stage = hab;
}

// ---------- celebration ----------
function drawCard() {
  // everything stands on a wooden sign (style sheet): a round badge for the letter, a ribbon for the word
  const C = cur(), cv = $('wordcv'), g = cv.getContext('2d'), k = 1.6, W = cv.width / k, cx = W / 2, en = TR.lang === 'en', INKED = '#2b1b6b';
  g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, W, cv.height / k);
  if (isHaraka()) {
    // three badges, one per mark, with the mark's name under each (right to left: fatha first)
    SYLLABLES[S.index].forEach((x, i) => {
      const X = cx + (1 - i) * 208; medal(g, X, 140, 100, x.color, x.ch, true);
      g.direction = ui().dir; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `800 50px ${FONT}, sans-serif`; g.lineJoin = 'round'; g.lineWidth = 12; g.strokeStyle = '#fffaf0'; g.strokeText(ui().hnames[i], X, 300); g.fillStyle = x.color; g.fillText(ui().hnames[i], X, 300);
    });
  } else if (S.kind === 'word') {
    // the letters one by one, then the word they make (Arabic: joined)
    const n = C.parts.length, r = n > 4 ? 52 : 62, sp = Math.min(r * 2 + 44, (W - 110 - r * 2) / Math.max(1, n - 1));
    C.parts.forEach((ch, i) => {
      const X = cx + (en ? i - (n - 1) / 2 : (n - 1) / 2 - i) * sp; medal(g, X, 92, r, '#ff4d6d', ch);
      if (i) { const x = X - (en ? 1 : -1) * sp / 2; g.strokeStyle = INKED; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(x - 10, 92); g.lineTo(x + 10, 92); g.moveTo(x, 82); g.lineTo(x, 102); g.stroke(); }
    });
    g.fillStyle = INKED; g.beginPath(); g.moveTo(cx - 20, 172); g.lineTo(cx + 20, 172); g.lineTo(cx, 194); g.closePath(); g.fill();
    ribbon(g, cx, 296, W - 100, 150); const [px, y] = onRibbon(g, C.word, 180, W - 170, 118, 281); drawWordProgress(g, C.word, n, cx, y, px, INKED, INKED);
  } else if (S.kind === 'number') {
    medal(g, cx - 62, 132, 126, '#ff922b', String(C.digit));
    medal(g, cx + 122, 176, 58, '#ffb84d', en ? String(C.alt) : String(C.n));   // the same number in the other script
    ribbon(g, cx, 326, W - 100, 122); const [px, y] = onRibbon(g, C.word, 140, W - 170, 104, 313); drawWord(g, C.word, cx, y, px, INKED, null);
  } else {
    // the letter (English: capital + small, «Aa»), the word with its letter highlighted
    if (C.ch) medal(g, cx, 132, 126, '#ff4d6d', !en ? C.ch : isCall() ? C.ch + C.ch.toLowerCase() : C.card || C.ch); else if (isCall()) race.card(g, cx, 132, 118);
    ribbon(g, cx, 326, W - 100, 122); const [px, y] = onRibbon(g, C.word, 160, W - 170, 104, 313); drawWord(g, C.word, cx, y, px, INKED, '#ff4d6d', null, C.hi || 0);
  }
}
function celebrate() {
  const C = cur();
  S.mode = 'celebrate'; S.modeT = 0; S.countQ = null;
  // honest stars: wrong picks AND missed letters count; a level the game had to steer for is at most 2 stars
  const errs = S.wrong + S.misses;
  // a number level has one question (the digit): one wrong pick is 2 stars, more is 1
  let stars = S.kind === 'number' ? (errs <= 0 ? 3 : errs <= 1 ? 2 : 1) : errs <= 1 ? 3 : errs <= 3 ? 2 : 1;
  if (S.assisted > 0) stars = Math.min(stars, S.assisted > 2 ? 1 : 2);
  // the garage opens with learning stars (the level's 1-3 stars), not with the road stars: say so when a new item opened
  const learnBefore = Store.learnStars();
  const first = Store.complete(S.kind, S.index, stars, TR.lang);
  const gifts = newlyOpened(learnBefore, Store.learnStars(), Store.data.owned);
  drawCard();
  const cs = $('cstars'); cs.innerHTML = STAR_SLOT.repeat(3);
  starPops(cs, stars, 1050);
  $('cnext').classList.remove('go');
  $('friend').textContent = isCall() ? ui().callDone : S.kind === 'word' ? ui().wordDone : isHaraka() ? ui().harakaDone : first && S.kind === 'letter' ? ui().friend : '';
  if (gifts.length) { giftFlag(true); setTimeout(() => sayMenu('gift', { interrupt: false }), 1500); $('friend').insertAdjacentHTML('beforeend', giftNews(gifts)); }
  $('friend').dir = ui().dir;
  $('celebrate').classList.remove('hidden');
  $('hud').classList.add('hidden');
  Sound.fanfare(); haptic('win');
  confetti.burst(S.stageC.clone().setY(6), 90, 16);
  S.happyT = 3.5; finish.start();
  sayCelebration(first);
  $('praise').classList.remove('show'); // the word of praise is on its way as a voice: written across the picture it would cover the new friend
}
function sayCelebration(first) {
  const C = cur();
  if (isCall()) { const my = S.stageT = (S.stageT || 0) + 1; setTimeout(() => { if (S.stageT === my && S.mode === 'celebrate') { race.tell(praise()); $('praise').classList.remove('show'); } }, 1300); return; } // after the fanfare
  if (isHaraka()) {
    Voice.say([HLINES.chant(S.index), praise()], { gap: 500 });
  } else if (S.kind === 'word') {
    Voice.say([C.say, TR.lines.wordBlend(C), praise()], { gap: 500 });
  } else if (S.kind === 'letter') {
    Voice.say([C.name, TR.lines.sound(C), praise()].concat(first ? [TR.lines.newFriend] : []), { gap: 450 });
  } else if (C.n === 0) {
    Voice.say([C.say, TR.lines.numberIntro(C), pick(TR.praise)]);
  } else {
    // animals appear one by one while counting
    S.countQ = []; let t = 0.6;
    S.stage.items.forEach((a, i) => { S.countQ.push({ t, i }); t += 1.05; });
    S.countEnd = t;
    S.countSaid = false;
  }
}
// the news of an opened garage item, with its picture
function giftNews(gifts) {
  const pic = it => { const k = Object.keys(GARAGE).find(k => GARAGE[k].includes(it)); try { return k === 'color' ? `<i class="dot" style="--c:${it.color}"></i>` : k === 'trail' ? trailCell(it, kartPic('kart')) : `<img alt="" src="${kartPic(k + ':' + it.id)}">`; } catch (e) { return ''; } };
  return `<span class="gnews">${GIFT}<b>${ui().garageNew}</b>${gifts.map(pic).join('')}</span>`;
}
function updateCounting(dt) {
  finish.update(dt);
  // the way on lights up when everything has been said
  if (!Voice.busy && S.modeT > 3 && (S.kind !== 'number' || !S.countQ || S.countSaid)) $('cnext').classList.add('go');
  if (S.kind !== 'number' || !S.countQ) return;
  for (const q of S.countQ) {
    if (!q.done && S.modeT >= q.t) {
      q.done = true;
      const a = S.stage.items[q.i]; a.root.visible = true; a.popT = 0;
      Sound.count(q.i); confetti.burst(a.root.getWorldPosition(new THREE.Vector3()).setY(4), 14, 7);
      Voice.say(TR.numbers[q.i + 1].say);
    }
  }
  for (const a of S.stage.items) if (a.popT != null && a.popT < 1) { a.popT = Math.min(1, a.popT + dt * 3.5); const k = a.popT; const e = 1 + Math.sin(k * Math.PI) * 0.35; a.root.scale.setScalar(a.baseScale * k * e); }
  if (!S.countSaid && S.modeT > S.countEnd + 0.4) { S.countSaid = true; const C = cur(); Voice.say([C.say, pick(TR.praise)], { gap: 400 }); S.happyT = 3; }
}
const finish = new Finish({ S, camera, Sound, kart: () => kart, get fx() { return confetti; } });
function celebrateCamera(dt) {
  // the new friend (or the table of apples) stands in the free part beside the sign, the kart further out: see Finish.frame
  const F = finish.f, c = S.stageC, number = S.kind === 'number', many = number && cur().n > 5, sway = calmOn() ? 0 : Math.sin(S.t * 0.25) * 0.05;
  const toRoad = T.pos(S.stageU, 0).sub(c).setY(0).normalize(), dir = toRoad.applyAxisAngle(new THREE.Vector3(0, 1, 0), F.a + sway);
  const tp = c.clone().addScaledVector(dir, F.D), look = c.clone(); tp.y = number ? (many ? 7.4 : 6) : F.tall ? 5.4 : 4.7; look.y = number ? (F.tall ? 4 : 3) : F.tall ? 4.9 : 4.15;
  const right = new THREE.Vector3(dir.z, 0, -dir.x), shift = (2 * F.hero - 1) * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * F.D;
  look.addScaledVector(right, -shift); tp.addScaledVector(right, -shift);
  camPos.x = damp(camPos.x, tp.x, 2.6, dt); camPos.y = damp(camPos.y, tp.y, 2.6, dt); camPos.z = damp(camPos.z, tp.z, 2.6, dt);
  camLook.x = damp(camLook.x, look.x, 3.4, dt); camLook.y = damp(camLook.y, look.y, 3.4, dt); camLook.z = damp(camLook.z, look.z, 3.4, dt);
  camera.position.copy(camPos); camera.lookAt(camLook);
}
// tap the animal to hear it again
const ray = new THREE.Raycaster();
canvas.addEventListener('pointerdown', e => {
  if (S.mode !== 'celebrate' || !S.stage) return;
  ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), camera);
  const hits = ray.intersectObjects(S.stage.items.map(a => a.root), true);
  if (hits.length) {
    S.happyT = 2.5; haptic('tick');
    const C = cur(), line = S.kind === 'letter' ? C.say : [C.say];
    // the tapped item: an animal with a real call makes its sound first, then the voice says its name
    let hit = null;
    for (let o = hits[0].object; o && !hit; o = o.parent) hit = S.stage.items.find(a => a.root === o) || null;
    const callId = hit && hit.animal ? hit.animal.id : null;
    if (callId && Sound.hasCall(callId)) {
      const tapT = S.stageT = (S.stageT || 0) + 1;
      Voice.stop();
      Sound.animalCall(callId).then(d => setTimeout(() => { if (S.stageT === tapT && S.mode === 'celebrate') Voice.say(line); }, d * 1000 + 120));
    } else { Sound.pop(); Voice.say(line); }
    confetti.burst(hits[0].point, 16, 7);
  }
});

// ---------- screens ----------
// a second quick tap must not land on whatever the new screen shows under the finger (a child taps twice)
let screenAt = -1e9;
document.addEventListener('click', e => { if (e.isTrusted && performance.now() - screenAt < 420) { e.stopPropagation(); e.preventDefault(); } }, true);
function showScreen(name) { whyOff();
  screenAt = performance.now(); if (name !== 'zoo') zoo.close(); if (name !== 'br') bridge.close(); if (name !== 'nt') ntrain.close();
  showPoster(name === 'title');
  for (const id of ['title', 'hub', 'map', 'hud', 'mail', 'add', 'vg', 'mg', 'rv', 'stk', 'zoo', 'br', 'nt']) $(id).classList.toggle('hidden', id !== name);
  document.body.classList.toggle('sums', name === 'add' || name === 'mg' || name === 'br' || name === 'nt'); document.body.classList.toggle('board', ['mail', 'add', 'vg', 'mg', 'rv'].includes(name)); document.querySelectorAll('.bcheer.show').forEach(e => e.classList.remove('show'));   // or the last praise would come again
  $('bend').classList.add('hidden'); $('mpick').classList.add('hidden'); guideOff();
  if (name !== 'none') $('garage').classList.add('hidden');
  if (name !== 'hud') { $('intro').classList.add('hidden'); $('celebrate').classList.add('hidden'); }
}
// ---------- title poster ----------
// The kart stands in front of the gate with a few friends who look at the child; the menu column takes the side the
// language starts on (right in Arabic), so the whole picture is mirrored with it. A squarer screen (tablet) has the
// logo above and the buttons below instead, with the picture in the middle.
const POSTER = [['lion', 3.9, 0.5, 1.0], ['elephant', -3.9, -2.2, 1.0], ['monkey', -2.9, 1.6, 0.72]];      // who, to the side of the kart, ahead of it, size
let poster = null;
const menuSide = () => (document.documentElement.dir === 'rtl' ? 1 : -1);
function showPoster(on) {
  if (on && !poster) {
    poster = { group: new THREE.Group(), pals: [] }; scene.add(poster.group);
    for (const [id, x, z, k] of POSTER) { const a = makeFriend(id); a.root.scale.multiplyScalar(k); a.root.traverse(o => { o.castShadow = false; }); poster.group.add(a.root);
      const b = new THREE.Mesh(new THREE.PlaneGeometry(5.4 * k, 4.6 * k).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false })); poster.group.add(b);      // a soft spot instead of a real shadow: a third fewer triangles
      poster.pals.push({ a, b, x, z }); }
  }
  if (poster) poster.group.visible = on;
}
function menuCamera(dt) {
  const title = S.mode === 'title', side = menuSide(), wide = camera.aspect > 1.5, still = document.body.classList.contains('calm') ? 0 : 1, sway = Math.sin(S.t * 0.35) * still;
  const c = T.pos(S.u, 0), h = T.heading(S.u), ahead = (a, d, y) => new THREE.Vector3(c.x + Math.sin(h + a) * d, y, c.z + Math.cos(h + a) * d);
  if (title) {
    const back = wide ? 9.8 * Math.pow(Math.max(1, 2.16 / camera.aspect), 0.7) : 15, a = side * -0.08 + sway * 0.05;
    camPos.copy(ahead(a, back, 2.5 + sway * 0.12)); camLook.set(c.x, wide ? 2.95 : 4.4, c.z);
    // slide the picture into the part of the screen the menu leaves free
    const r = new THREE.Vector3(-Math.cos(h + a), 0, Math.sin(h + a)).multiplyScalar(side * (wide ? back * Math.tan(camera.fov * Math.PI / 360) * camera.aspect * 0.42 : 0));
    camPos.sub(r); camLook.sub(r);
  } else {
    // behind the hub cards: open road, hills and clouds, nothing cut off by a card
    camPos.copy(ahead(0.25 + sway * 0.03, 34, 9)); camLook.copy(ahead(0.25 + sway * 0.03, 90, 12));
  }
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (title && poster) poster.pals.forEach(({ a, b, x, z }, i) => {
    const X = x * side, s = Math.sin(h), k = Math.cos(h);
    a.root.position.set(c.x + k * X + s * z, 0.05, c.z - s * X + k * z);
    b.position.copy(a.root.position).setY(0.13);
    a.root.rotation.y = Math.atan2(camPos.x - a.root.position.x, camPos.z - a.root.position.z);
    a.update(S.t, still && (S.t * 0.22 + i / 3) % 1 < 0.22 ? 'happy' : 'idle', dt);      // they jump for joy one after the other
  });
}
function toTitle() {
  clearLevel(); populateZoo(-1, true);
  S.mode = 'title'; S.modeT = 0; S.u = GATE_U + 15; S.d = 0; S.speed = 0; syncKart(0);
  showScreen('title');
}
let mapTab = 'letter', wordPack = 'zoo';
// map tab -> track: 'letter' | 'haraka' | 'number' | 'word' (Arabic), 'enletter' | 'ennumber' | 'enword' (English)
const tabInfo = t => ({ kind: t.replace(/^en/, ''), lang: t.startsWith('en') ? 'en' : 'ar' });
// worlds on the hub and the modes (chips) inside each one; a new game mode is one more entry here
const WORLDS = ['letter', 'word', 'number'];
const worldOf = kind => (kind === 'review' || kind === 'haraka' || kind === 'mailbox' || kind === 'call' || VOWEL_KINDS.includes(kind) ? 'letter' : kind === 'add' || kind === 'sub' || kind === 'mul' || kind === 'div' || kind === 'bridge' || kind === 'ntrain' ? 'number' : kind);
// the 2D board screens (no 3D drawn behind them): mailbox, math, and the vowel games
const BOARD_SCREENS = ['mail', 'add', 'vg', 'mg', 'rv'];
// board modes with a fixed road of numbered levels
const isVowel = kind => VOWEL_KINDS.includes(kind);
const isNumbered = kind => isMath(kind) || isVowel(kind) || kind === 'mul' || kind === 'div' || kind === 'bridge' || kind === 'ntrain';
const isMath = kind => kind === 'add' || kind === 'sub';
const lastMode = { letter: 'letter', number: 'number' }, lastSound = {};
// modes added after the first release: a NEW tag (hub card) and a dot (chip) until the child opens them once.
// Only for children who already played: on a first start everything is new anyway.
const NEW_MODES = ['ntrain', 'bridge', 'call', 'mailbox', 'add', 'sub', 'mul', 'div', ...VOWEL_KINDS];
const isNewMode = m => NEW_MODES.includes(m) && !Store.data.seen.includes(m) && Store.learnStars() > 0;
function worldModes(world, lang) {
  // the vowel games: English short vowels; Arabic madd (the caterpillar and train use the stretched clips, behind MADD_ENABLED)
  if (world === 'letter') return lang === 'en' ? ['letter', 'mailbox', 'call', 'houses', 'swap', 'choir'] : ['letter', ...(HARAKA_ENABLED ? ['haraka'] : []), 'mailbox', 'call', 'shapes', ...(MADD_ENABLED ? ['madd', 'train'] : []), 'baskets'];
  if (world === 'number') return ['ntrain', 'number', 'bridge', 'add', 'sub', ...(MUL_ENABLED ? ['mul', 'div'] : [])];
  return ['word'];
}
// the letters world shows few chips: the sound games (harakat, vowels, madd) sit behind one 🎵 chip
const soundGroup = lang => worldModes('letter', lang).filter(m => m === 'haraka' || (isVowel(m) && m !== 'shapes'));
function toMap(tab) {
  const fromLevel = ['intro', 'drive', 'arrive', 'celebrate', 'br', 'nt', ...BOARD_SCREENS].includes(S.mode);
  if (!tab && fromLevel && S.lang) { mapTab = (S.lang === 'en' ? 'en' : '') + (S.kind === 'review' ? 'letter' : S.kind); if (S.kind === 'word') wordPack = cur().pack || 'zoo'; }
  clearLevel(); Voice.stop(); Sound.engineHum(0, false);
  if (tab) mapTab = tab;
  // the hub shows the track of the last road the child was on
  const { kind, lang } = tabInfo(mapTab);
  if (set().track !== lang) { set().track = lang; Store.save(); }
  if (lastMode[worldOf(kind)]) lastMode[worldOf(kind)] = kind;
  S.mode = 'map'; S.paused = false;
  $('pause').classList.add('hidden');
  showScreen('map');
  renderMap(fromLevel);
  sleepCheck();
  Sound.startMusic();
}
// home: the worlds as big picture cards over the live zoo (same 3D scene as the title)
// a new garage prize is remembered until the garage is opened (the hub card bounces with a 🎁)
function giftFlag(on) {
  const s = Store.data.seen, i = s.indexOf('gift!');
  if (on === (i >= 0)) return;
  if (on) s.push('gift!'); else s.splice(i, 1);
  Store.save();
}
// ---------- sticker book: a sticker for every finished letter and word of the track, gold with 3 stars ----------
function stickerItems(lang) {
  const tr = TRACKS[lang], out = [];
  const add = (x, stars) => { const o = out.find(y => y.id === x.animal); if (o) o.stars = Math.max(o.stars, stars); else out.push({ id: x.animal, say: x.say, stars }); };
  tr.letters.forEach((x, i) => add(x, Store.prog('letter', lang)[i] || 0));
  tr.words.forEach((x, i) => add(x, Store.prog('word', lang)[i] || 0));
  return out;
}
let stkRun = 0;
function openStickers() {
  const lang = trackLang(), items = stickerItems(lang), got = items.filter(x => x.stars > 0), run = ++stkRun;
  S.mode = 'stickers';
  showScreen('stk');
  $('stkn').textContent = `${got.length} / ${items.length}`;
  // the zoo's gate, with the newest friends looking over the fence
  $('stkzoo').innerHTML = gateArt(ui().zoo) + zooMet().slice(0, 2).map((id, i) => `<img class="zp${i}" alt="" data-pal="${id}">`).join(''); $('stkzoo').setAttribute('aria-label', ui().zoo);
  requestAnimationFrame(() => $('stkzoo').querySelectorAll('img').forEach(im => { im.src = thumb(im.dataset.pal); }));
  const grid = $('stkgrid'); grid.scrollTop = 0;
  // a home mission that was done has a sticker too
  const home = TRAIN_LEVELS.map((l, i) => (l.home && Store.data.home[i] ? `<button class="stk gold hw" data-h="${i}">${HOME_ART[l.home]}<i>${ICON.star}</i></button>` : '')).join('');
  grid.innerHTML = home + items.map((x, i) => x.stars > 0
    ? `<button class="stk${x.stars >= 3 ? ' gold' : ''}" data-i="${i}"><img alt="" data-thumb="${x.id}">${x.stars >= 3 ? `<i>${ICON.star}</i>` : ''}</button>`
    : '<div class="stk empty"><b>?</b></div>').join('');
  grid.onclick = e => {
    const b = e.target.closest('button.stk'); if (!b) return;
    Sound.init(); haptic('tick'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (b.dataset.h) { const t = homeOf(TRAIN_LEVELS[+b.dataset.h].home, lang).say; if (Voice.hasClip(t)) Voice.say(t); return; }
    Voice.say(items[+b.dataset.i].say);
  };
  // the pictures are drawn a few per frame, so a full book does not freeze the page
  const imgs = [...grid.querySelectorAll('img[data-thumb]')];
  const step = () => { if (run !== stkRun || S.mode !== 'stickers') return; imgs.splice(0, 4).forEach(img => { const u = img.src = thumb(img.dataset.thumb); sticker(u, img.parentNode.classList.contains('gold')).then(v => { img.src = v; img.classList.add('cut'); }); }); if (imgs.length) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function toHub() {
  clearLevel(); Voice.stop(); Sound.engineHum(0, false); populateZoo(-1, true);
  S.mode = 'hub'; S.paused = false; S.modeT = 0; S.u = 4; S.d = 0; S.speed = 0; syncKart(0);
  $('pause').classList.add('hidden');
  showScreen('hub');
  renderHub(true);
  Sound.startMusic();
  sleepCheck();
}
function openWorld(world) {
  const lang = trackLang();
  let kind = world === 'word' ? 'word' : lastMode[world] || world;
  if (!worldModes(world, lang).includes(kind)) kind = world;
  toMap((lang === 'en' ? 'en' : '') + kind);
}
function renderHub(enter) {
  const u = ui(), lang = trackLang(), tr = TRACKS[lang];
  $('hubstars').textContent = Store.learnStars();
  document.querySelectorAll('#trackpill button').forEach(b => b.classList.toggle('on', b.dataset.track === lang));
  const stars = world => worldModes(world, lang).reduce((n, k) => n + Store.prog(k, lang).reduce((a, b) => a + (b || 0), 0), 0);
  // every card is a window on a small scene (src/mapart.js) with its hero standing in front of the frame
  const hero = (id, x = '') => `<img class="hero ${x}" alt="" data-thumb="${id}">`;
  const art = {
    letter: () => { return [`<div class="bubs">${tr.letters.slice(0, 3).map(x => `<span>${x.ch}</span>`).join('')}</div>`, hero(tr.letters[0].animal)]; },
    word: () => { const w = tr.words.find(x => isAnimal(x.animal) && x.parts.length <= 3) || tr.words[0]; return ['', hero(w.animal) + hubBlocks(lang === 'en' ? w.parts : [...w.parts].reverse())]; },
    number: () => ['', hubApples(lang === 'en' ? tr.numbers.slice(1, 4).map(n => n.digit) : tr.numbers.slice(1, 4).map(n => n.digit).reverse())],
    garage: () => { let pic = ''; try { pic = kartPic('kart'); } catch (e) { /* no second WebGL context */ } return ['', pic ? `<img class="hero" alt="" src="${pic}">` : `<div class="hero">${kartSvg(KART_COLORS[Store.data.kart])}</div>`]; },
    stickers: () => { const it = stickerItems(lang), got = it.filter(x => x.stars > 0); return [`<div class="cnt">${got.length}/${it.length}</div>`, got.length ? hero(got[got.length - 1].id) : `<div class="hero star">${ICON.star}</div>`]; }
  };
  const side = w => w === 'garage' || w === 'stickers';
  const cards = $('cards'); cards.innerHTML = '';
  cards.classList.toggle('pop', !!enter);
  for (const w of [...WORLDS, 'stickers', 'garage']) {
    const [inside, front] = art[w]();
    const b = document.createElement('button'); b.className = 'wcard w-' + w; b.dataset.world = w; b.style.setProperty('--i', cards.children.length);
    b.innerHTML = `<div class="win">${HUBART[w]()}${inside}</div><div class="name"><span>${u.worlds[w]}</span></div>${front}` + (!side(w) ? `<div class="stb">${ICON.star}${stars(w)}</div>` : '')
      + (!side(w) && worldModes(w, lang).some(isNewMode) ? `<div class="newtag">${u.isNew}</div>` : '')
      + (w === 'garage' && Store.data.seen.includes('gift!') ? `<div class="giftb">${MAPICON.gift}</div>` : '');
    if (w === 'garage' && Store.data.seen.includes('gift!')) b.classList.add('gift');
    b.setAttribute('aria-label', u.worlds[w]);
    b.addEventListener('click', () => { Sound.init(); haptic('tick'); if (w === 'garage') openGarage('hub'); else if (w === 'stickers') { Sound.click(); openStickers(); } else { Sound.click(); openWorld(w); } sayMenu(w); });
    cards.appendChild(b);
  }
  // animal pictures are rendered once and cached; draw them after the cards are on screen
  requestAnimationFrame(() => cards.querySelectorAll('img[data-thumb]').forEach(img => { img.src = thumb(img.dataset.thumb); }));
}
document.querySelectorAll('#trackpill button').forEach(b => b.addEventListener('click', () => {
  Sound.init(); Sound.click(); haptic('tick');
  setLang(b.dataset.track);
}));
$('mhome').addEventListener('click', () => { Sound.click(); toHub(); });
$('stkback').addEventListener('click', () => { Sound.click(); Voice.stop(); toHub(); });
$('stkzoo').addEventListener('click', () => { Sound.click(); openZoo(); });
$('zoback').addEventListener('click', () => { Sound.click(); openStickers(); });

// animal thumbnails for the map (rendered once with a small second renderer)
let thumbR = null, thumbT = 0; const thumbs = new Map();
// the small renderer is a second WebGL context: it is given back a few seconds after the last picture
function thumbFree() { if (thumbR) { thumbR.dispose(); thumbR.forceContextLoss(); thumbR = null; } }
function thumb(id) {
  if (thumbs.has(id)) return thumbs.get(id);
  if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(300, 300); thumbR.setClearColor(0x000000, 0); }
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xffffff, 0x99aa77, 1.6)); const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(4, 8, 7); s.add(d);
  const a = makeFriend(id); a.update(0.4, 'idle'); a.root.rotation.y = 0.5; s.add(a.root);
  const box = new THREE.Box3().setFromObject(a.root), c = box.getCenter(new THREE.Vector3()), sz = box.getSize(new THREE.Vector3());
  const R = Math.max(sz.x * 0.9, sz.y, sz.z * 0.8) * 0.7;
  const cam = new THREE.PerspectiveCamera(32, 1, 0.1, 100); cam.position.set(c.x + R * 0.8, c.y + R * 0.35, c.z + R * 2.9); cam.lookAt(c);
  thumbR.render(s, cam);
  const url = thumbR.domElement.toDataURL('image/png');
  clearTimeout(thumbT); thumbT = setTimeout(thumbFree, 5000);
  thumbs.set(id, url); return url;
}
// the last place of the kart on each road, so that it can drive on from there after a level
const kartWas = {}, mapArt = new Map(); let mapRun = 0, mapPar = null;
// the drawn world of a road, kept for the last few roads (the pictures are blobs, given back when dropped)
function mapPicture(world, key, n, minW, rtl, worlds) {
  const id = [world, key, n, Math.round(minW), rtl, worlds.map(w => w[1]).join('')].join(); let a = mapArt.get(id);
  if (!a) {
    const plan = mapPlan(world, key, n, minW, worlds); a = { plan, tiles: mapScene(plan, rtl).map(t => ({ x: t.x, w: t.w, url: svgUrl(t.svg) })) };
    if (mapArt.size >= 4) { const [k, old] = mapArt.entries().next().value; old.tiles.forEach(t => URL.revokeObjectURL(t.url)); mapArt.delete(k); }
    mapArt.set(id, a);
  }
  return a;
}
const mapSkies = {};
// sky, clouds and hills: strips that only slide (transform), a little slower than the road
function mapBackdrop(world, u) {
  const sky = mapSkies[world] || (mapSkies[world] = (() => { const k = mapSky(world); k.layers.forEach(l => { l.url = svgUrl(l.svg); }); return k; })()), box = $('mapart');
  if (box.dataset.w !== world) { box.dataset.w = world; box.style.background = sky.css; box.innerHTML = '<div>' + sky.layers.map(l => `<i style="background-image:url(${l.url})"></i>`).join('') + '</div>'; }
  const tw = sky.W * u, els = [...box.firstChild.children];
  els.forEach((e, i) => { const l = sky.layers[i]; e.style.cssText += `;top:${l.y * u}px;height:${l.h * u}px;width:calc(100% + ${tw}px);background-size:${tw}px 100%`; });
  mapPar = x => els.forEach((e, i) => { const d = x * sky.layers[i].k % tw; e.style.transform = `translate3d(${-(d < 0 ? d + tw : d)}px,0,0)`; });
}
let parQ = 0;
$('path').addEventListener('scroll', () => { if (!parQ) parQ = requestAnimationFrame(() => { parQ = 0; if (mapPar) mapPar($('path').scrollLeft); }); }, { passive: true });
addEventListener('resize', () => { if (S.mode === 'map') { clearTimeout(kartWas.t); kartWas.t = setTimeout(() => { if (S.mode === 'map') renderMap(); }, 150); } });
function renderMap(back) {
  $('totstars').textContent = Store.learnStars();
  const { kind: tKind, lang: tLang } = tabInfo(mapTab), track = TRACKS[tLang];
  const list = isVowel(tKind) ? Array.from({ length: VOWEL_LEVELS }, () => ({})) : tKind === 'call' ? callLevels(tLang) : tKind === 'mul' ? MUL_LEVELS : tKind === 'div' ? DIV_LEVELS : tKind === 'bridge' ? BRIDGE_LEVELS : tKind === 'ntrain' ? TRAIN_LEVELS : isMath(tKind) ? mathLevels(tKind) : tKind === 'letter' || tKind === 'haraka' || tKind === 'mailbox' ? track.letters : tKind === 'word' ? track.words : track.numbers;
  const arr = Store.prog(tKind, tLang);
  { const l = tKind === 'ntrain' ? homeOpen() : []; $('mhomew').classList.toggle('hidden', !l.length); if (l.length) $('mhomew').innerHTML = `<span class="mi">${ICON.home}</span>${ui().home.title}${l.some(i => !Store.data.home[i]) ? '' : ' ✓'}`; }
  $('mprac').classList.toggle('hidden', tKind !== 'mul'); $('mprac').innerHTML = `<span class="mi">${MAPICON.target}</span>${ui().practice}` + (Purchase.isFull() ? '' : ' <b>★</b>');
  // the world's chips: its game modes, or the themed packs (zoo, home, market, sea, nature) in the words world
  const chips = $('chips'), world = worldOf(tKind); chips.innerHTML = '';
  if (isNewMode(tKind)) { Store.data.seen.push(tKind); Store.save(); }
  const chip = (icon, label, on, onTap, glyph, dot) => {
    const b = document.createElement('button'); b.className = `chip w-${world}` + (on ? ' on' : '');
    b.innerHTML = `<span class="ci${glyph ? ' gl' : ''}">${icon}</span><span class="cl">${label}</span>` + (dot ? '<i class="dot"></i>' : '');
    b.addEventListener('click', () => { Sound.click(); haptic('tick'); onTap(); });
    chips.appendChild(b); return b;
  };
  if (tKind === 'word') for (const pk of WORD_PACKS) {
    const ids = list.map((w, i) => (w.pack === pk ? i : -1)).filter(i => i >= 0);
    const paid = !ids.some(i => Purchase.canPlay('word', i));
    const got = ids.filter(i => arr[i] > 0).length;
    chip(MAPICON[pk], `${ui().packs[pk]}<small>${paid ? MAPICON.lock : `${got}/${ids.length}`}</small>`, pk === wordPack, () => { wordPack = pk; renderMap(); });
  } else {
    const group = world === 'letter' ? soundGroup(tLang) : [], inGroup = group.includes(tKind), pre = tLang === 'en' ? 'en' : '';
    if (inGroup) chip(MAPICON.back, ui().worlds.letter, false, () => { lastMode.letter = 'letter'; mapTab = pre + 'letter'; renderMap(); });
    for (const m of worldModes(world, tLang).filter(m => group.includes(m) === inGroup)) {
    const icon = m === 'letter' ? track.letters[0].ch : m === 'haraka' ? 'بَ' : m === 'call' ? EAR : MAPICON[m] || MAPICON.number;
    chip(icon, ui().modes[m], m === tKind, () => { lastMode[world] = m; mapTab = (tLang === 'en' ? 'en' : '') + m; renderMap(); }, m === 'letter' || m === 'haraka', isNewMode(m));
    }
    if (group.length && !inGroup) { const m0 = group.includes(lastSound[tLang]) ? lastSound[tLang] : group[0]; chip(MAPICON.sound, ui().soundGames, false, () => { lastMode.letter = m0; mapTab = pre + m0; renderMap(); }, false, group.some(isNewMode)).dataset.group = 'sound'; }
    if (inGroup) lastSound[tLang] = tKind;
  }
  requestAnimationFrame(() => { const on = chips.querySelector('.on'); if (on && chips.scrollWidth > chips.clientWidth) on.scrollIntoView({ inline: 'center', block: 'nearest' }); });
  const idx = list.map((_, i) => i).filter(i => (tKind !== 'word' || list[i].pack === wordPack) && (tKind !== 'mailbox' || mailPlayable(tLang, i)));
  // the letters road has a review stop after every 4 letters: entry -(k+1) is stop k
  const rev = Store.prog('review', tLang), isRev = e => e < 0, revK = e => -e - 1;
  if (tKind === 'letter') for (let k = reviewCount(tLang) - 1; k >= 0; k--) idx.splice((k + 1) * REVIEW_EVERY, 0, -(k + 1));

  const wEl = $('world'), path = $('path'), run = ++mapRun;
  // Arabic path runs right-to-left, English left-to-right (reading direction)
  const H = path.clientHeight || innerHeight * 0.83, u = H / 400, rtl = tLang !== 'en', view = path.clientWidth || innerWidth;
  const { plan, tiles } = mapPicture(world, tKind === 'word' ? wordPack : tKind, idx.length, view / u, rtl, idx.map((i, j) => worldTheme(tKind, isRev(i) ? idx[j - 1] : i, tLang))), X = x => (rtl ? plan.W - x : x) * u;
  mapBackdrop(world, u);
  wEl.className = 'w-' + world; wEl.style.width = plan.W * u + 'px'; wEl.style.setProperty('--u', u + 'px');
  wEl.innerHTML = tiles.map(t => `<img class="tile" alt="" draggable="false" decoding="async" src="${t.url}" style="left:${Math.round(t.x * u)}px;width:${Math.round((t.x + t.w) * u) - Math.round(t.x * u)}px">`).join('');
  const pts = plan.nodes.map(p => ({ x: X(p.x), y: p.y * u }));
  const firstOpen = idx.findIndex(i => !isRev(i) && !arr[i]);
  const doneUntil = firstOpen < 0 ? pts.length - 1 : firstOpen;
  // the kart stands on the road just before its level
  const park = j => plan.stop[j] - PARK, spot = s => { const p = roadAt(plan, s); return { x: X(p.x), y: p.y * u }; };
  const pin = (el, j, go = true) => { const p = spot(park(j)); el.insertAdjacentHTML('beforeend', `<div class="pin" style="transform:translate(${p.x - pts[j].x}px,${p.y - pts[j].y}px)"><div class="pk${rtl ? '' : ' flip'}" ></div></div>` + (go ? `<div class="go${rtl ? ' l' : ''}"><svg viewBox="0 0 24 24"><path fill="#fff" stroke="#2a1a1e" stroke-width="2" stroke-linejoin="round" d="M8 5v14l11-7z"/></svg></div>` : '')); };
  // pictures come one by one, the ones on screen first
  const pics = [], pic = (el, id, cls, j) => { const img = document.createElement('img'); img.alt = ''; img.className = cls; el.appendChild(img); pics.push({ img, id, j }); };
  let nextJ = -1;
  // nodes
  let currentEl = null;
  idx.forEach((i, j) => {
    if (isRev(i)) {
      const k = revK(i), open = reviewOpen(tLang, k), st = rev[k], el = document.createElement('div');
      el.className = 'node review ' + (st > 0 ? 'done' : open ? 'current' : 'locked');
      el.style.left = pts[j].x + 'px'; el.style.top = pts[j].y + 'px';
      el.innerHTML = `<div class="disc"><span class="glyph">${MAPICON.review}</span></div>` + (st > 0 ? `<div class="stars">${[0, 1, 2].map(q => (q < st ? ICON.star : ICON.starOff)).join('')}</div>` : open ? '' : `<div class="lock">${MAPICON.lock}</div>`);
      if (open && !st && !currentEl && !(arr[idx[j + 1]] > 0)) {   // a stop the child has driven past stays open, but the kart goes on
        currentEl = el; nextJ = j; el.classList.add('next'); pin(el, j); }
      el.setAttribute('aria-label', ui().review);
      el.addEventListener('click', () => {
        Sound.init();
        if (!open) { Sound.lock(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
        Sound.click(); haptic('tick'); startLevel('review', k, tLang);
      });
      wEl.appendChild(el);
      return;
    }
    const item = list[i], prev = j > 0 ? idx.slice(0, j).reverse().find(e => !isRev(e)) ?? -1 : -1;
    const el = document.createElement('div');
    // a word opens like any level (the first of each pack is free, then after the one before), or early once all its letters are learned
    const lp = Store.prog('letter', tLang);
    const unlocked = tKind === 'mailbox' ? (Store.data.unlockAll || prev < 0 || arr[i] > 0 || arr[prev] > 0) : tKind === 'word' ? (Store.data.unlockAll || prev < 0 || arr[i] > 0 || arr[prev] > 0 || item.parts.every(ch => lp[track.letters.findIndex(x => x.ch === ch)] > 0)) : Store.unlocked(tKind, i, tLang);
    const paid = !Purchase.canPlay(tKind, i);
    const done = arr[i] > 0 && !paid;
    // in the letters world every level shows its letters; math levels show their number: each level asks different sums, so a sample sum on the circle looked wrong (owner)
    const glyph = isVowel(tKind) ? levelSign(tKind, i) : isNumbered(tKind) ? track.digits(i + 1) : tKind === 'letter' || tKind === 'mailbox' || tKind === 'call' ? item.ch : tKind === 'word' ? item.word : tKind === 'haraka' ? sylImgs(i) : item.digit;
    el.className = 'node ' + (done ? 'done' : unlocked && !paid ? 'current' : 'locked') + (paid ? ' paid' : '');
    if (tKind === 'ntrain') el.insertAdjacentHTML('beforeend', `<span class="opb">${track.digits(trainStep(i) + 1)}</span>`);
    if (tKind === 'bridge') el.insertAdjacentHTML('beforeend', `<span class="opb">${bridgeSign(i)}</span>`);
    if (tKind === 'word' || tKind === 'haraka') el.classList.add('wordnode');
    el.style.left = pts[j].x + 'px'; el.style.top = pts[j].y + 'px';
    const cls = tKind === 'word' || tKind === 'haraka' ? ' word' + (tKind === 'haraka' ? ' syls' : '') + (tKind === 'word' && item.word.length > (rtl ? 5 : 3) ? ' long' : '') : /^[A-Z]{2,}$/.test(glyph) ? ' cap' + glyph.length : '', big = `<span class="glyph${cls}">${glyph}</span>`, disc = document.createElement('div');
    disc.className = 'disc'; el.appendChild(disc);
    if (done) {
      // numbers have no animal: show the glyph (thumb(undefined) used to throw and leave the tile blank)
      if (tKind !== 'number' && !isNumbered(tKind)) { pic(disc, item.animal, '', j); el.insertAdjacentHTML('beforeend', `<span class="badge${cls}">${tKind === 'haraka' ? item.ch : glyph}</span>`); }
      else disc.innerHTML = big;
      el.insertAdjacentHTML('beforeend', `<div class="stars">${[0, 1, 2].map(k => (k < arr[i] ? ICON.star : ICON.starOff)).join('')}</div>`);
    } else if (unlocked && !paid) {
      disc.innerHTML = big;
      // one kart only, on the next level: «this is me, this is where I go» (every open level had one: a swarm)
      if (!currentEl) { currentEl = el; nextJ = j; el.classList.add('next'); pin(el, j); }
    } else {
      // who is it? the animal's shadow, with the letter beside it
      if (tKind === 'letter' || tKind === 'word') { pic(disc, item.animal, 'sil', j); el.insertAdjacentHTML('beforeend', `<span class="badge${cls}">${glyph}</span>`); } else disc.innerHTML = big;
      el.insertAdjacentHTML('beforeend', paid ? `<div class="lock gold">${ICON.star}</div>` : `<div class="lock">${MAPICON.lock}</div>`);
    }
    el.addEventListener('click', () => {
      Sound.init();
      if (paid) { Sound.click(); askGrownup(); return; }
      if (!unlocked && !done) { Sound.lock(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
      Sound.click(); haptic('tick');
      startLevel(tKind, i, tLang);
    });
    wEl.appendChild(el);
  });
  const key = mapTab + (tKind === 'word' ? wordPack : ''), was = kartWas[key], fJ = nextJ >= 0 ? nextJ : Math.min(doneUntil, idx.length - 1), left = x => Math.max(0, Math.min(plan.W * u - view, x - view / 2));
  if (nextJ >= 0) kartWas[key] = nextJ; else if (wEl.children.length) pin(wEl.querySelectorAll('.node')[fJ], fJ, false);     // all done, or the next one is not free: the kart waits there
  const calm = document.body.classList.contains('calm'), go = back && was != null && nextJ > was && !calm;
  // back from a finished level: the kart drives along the road to the new one while the picture follows
  if (go) {
    const from = Math.max(was, nextJ - 3), a = park(from), b = park(nextJ), el = currentEl.querySelector('.pin'), o = pts[nextJ], N = 24;
    currentEl.classList.add('coming');
    el.animate(Array.from({ length: N + 1 }, (_, i) => { const p = spot(a + (b - a) * i / N); return { transform: `translate(${p.x - o.x}px,${p.y - o.y}px)` }; }), { duration: 900, delay: 250, easing: 'cubic-bezier(.45,.05,.4,1)', fill: 'backwards' }).onfinish = () => { currentEl.classList.remove('coming'); };
    const x0 = left(pts[from].x), x1 = left(o.x), t0 = performance.now() + 250;
    path.scrollLeft = x0;
    const follow = t => { if (run !== mapRun || S.mode !== 'map') return; const q = Math.max(0, Math.min(1, (t - t0) / 900)); path.scrollLeft = x0 + (x1 - x0) * q * q * (3 - 2 * q); if (q < 1) requestAnimationFrame(follow); };
    path.addEventListener('pointerdown', () => { if (run === mapRun) mapRun += 0.5; }, { once: true });     // the child's finger takes over
    requestAnimationFrame(follow);
  } else { path.scrollLeft = left(pts[fJ].x); requestAnimationFrame(() => { if (run === mapRun) path.scrollLeft = left(pts[fJ].x); }); }
  mapPar(path.scrollLeft);
  // the kart's picture is drawn after the map is on screen (its first drawing takes a moment)
  setTimeout(() => wEl.querySelectorAll('.pk:empty').forEach(k => { k.innerHTML = mapKart(); }), 0);
  for (const q of pics.splice(0)) if (thumbs.has(q.id)) q.img.src = thumbs.get(q.id); else pics.push(q);
  pics.sort((a, b) => Math.abs(a.j - fJ) - Math.abs(b.j - fJ));
  const world0 = wEl.firstChild, draw = () => { if (wEl.firstChild !== world0 || S.mode !== 'map') return; const q = pics.shift(); if (!q) return; q.img.src = thumb(q.id); setTimeout(draw, 40); };
  setTimeout(draw, go ? 1300 : 30);
}
const mapKart = () => { try { return `<img alt="" src="${kartPic('kart')}">`; } catch (e) { return kartSvg(KART_COLORS[Store.data.kart]); } };

// multiplication practice: the 🎯 button on the multiplication road opens the tables (×1 to ×10, and 🔀 all tables),
// with a switch: in order (the default, for beginners) or mixed. The choice is remembered.
const practiceMix = () => !!set().practiceMix;
function practiceOrder() {
  const u = ui(), mix = practiceMix(), D = TRACKS[$('mpick').dataset.lang].digits;
  $('mporder').innerHTML = `<button data-o="0" class="${mix ? '' : 'on'}">${[1, 2, 3].map(D).join(' ')} <span>${u.practiceOrdered}</span></button><button data-o="1" class="${mix ? 'on' : ''}">${MAPICON.swap} <span>${u.practiceMixed}</span></button>`;
}
function openPractice() {
  const { lang } = tabInfo(mapTab), tr = TRACKS[lang], pick = $('mpick');
  $('mptitle').textContent = ui().practicePick; $('mptitle').dir = ui().dir; pick.dataset.lang = lang;
  $('mpgrid').dir = lang === 'en' ? 'ltr' : 'rtl'; $('mporder').dir = ui().dir;
  practiceOrder();
  $('mpgrid').innerHTML = Array.from({ length: 10 }, (_, i) => `<button data-t="${i + 1}"><i>×</i>${tr.digits(i + 1)}</button>`).join('') + `<button data-t="0" class="mix" aria-label="${ui().practiceMix}">${MAPICON.swap}</button>`
    // 💪 the facts this child got wrong (only once there are some)
    + (Store.trickyFacts().length ? `<button data-t="-1" class="mix tricky" aria-label="${ui().tricky}">${MAPICON.target}</button>` : '');
  pick.classList.remove('hidden');
}
$('mprac').addEventListener('click', () => { Sound.init(); Sound.click(); haptic('tick'); openPractice(); }); // practice is free for every child: no purchase, no parent check
$('mporder').addEventListener('click', e => {
  const b = e.target.closest('[data-o]'); if (!b) return;
  Sound.click(); haptic('tick'); set().practiceMix = b.dataset.o === '1'; Store.save(); practiceOrder();
});
$('mpclose').addEventListener('click', () => { Sound.click(); $('mpick').classList.add('hidden'); });
$('mpgrid').addEventListener('click', e => {
  const b = e.target.closest('[data-t]'); if (!b) return;
  Sound.click(); haptic('tick'); $('mpick').classList.add('hidden');
  TR = TRACKS[$('mpick').dataset.lang]; S.lang = TR.lang; S.practice = +b.dataset.t; S.practiceMix = practiceMix();
  startMul(-1, S.practice, S.practiceMix);
});

// ---------- mailbox mode («أول حرف»): hear a word, post its parcel in the box of its first letter ----------
// A calm 2D board over the circling zoo. Every spoken line is an existing clip: the word itself, the
// first-sound chain («بَ، بَ، بَطَّة» / «B is for bear.») and «هَذَا حَرْفُ …» / «That is the letter …».
let M = null;
function startMail(index) {
  clearLevel(); Sound.engineHum(0, false); populateZoo(-1, true);
  paintBg($('mail'), PLACE_OF.mailbox);
  S.kind = 'mailbox'; S.index = index; S.paused = false;
  S.mode = 'mail'; S.modeT = 0; S.u = 4; S.d = 0; S.speed = 0; syncKart(0);
  M = { ...mailLevel(TR.lang, index), round: 0, errs: 0, assisted: 0, wrongNow: 0, busy: false, done: false, guide: !Store.data.seen.includes('guide:mailbox'), run: (M ? M.run : 0) + 1 };
  setHelp('mlhelp', ui().mailHint, false); $('mlhelp').dir = ui().dir;
  const boxes = $('mlboxes'); boxes.innerHTML = '';
  M.boxes.forEach((L, k) => {
    const b = document.createElement('button'); b.className = 'mbox m' + k; b.dataset.k = k;
    b.innerHTML = mailbox(MAIL_COLORS[k]) + `<img class="pl" alt="" src="${glyphURL(L.ch, '#2b1b6b')}">`;
    b.setAttribute('aria-label', L.ch);
    b.addEventListener('click', () => mailTap(k));
    boxes.appendChild(b);
  });
  showScreen('mail');
  Sound.startMusic();
  mailRound();
}
function mailRound() {
  const P = M.parcels[M.round];
  $('mlprog').innerHTML = M.parcels.map((_, i) => `<i class="${i < M.round ? 'on' : i === M.round ? 'now' : ''}"></i>`).join('');
  const pc = $('mlparcel'); pc.style.transition = 'none'; pc.style.transform = ''; pc.classList.remove('fly', 'enter');
  pc.querySelector('img').src = thumb(P.animal); void pc.offsetWidth; pc.style.transition = ''; pc.classList.add('enter');
  document.querySelectorAll('.mbox').forEach(b => b.classList.remove('hint', 'ok', 'got'));
  M.wrongNow = 0; M.busy = false;
  Voice.say(P.say);
  clearTimeout(M.idleT);
  if (M.guide) mailGuide();
  // a child who does not know what to do yet: show the right box after a while (first parcel of the first level)
  else if (S.index === 0 && M.round === 0) { const run = M.run; M.idleT = setTimeout(() => { if (S.mode === 'mail' && M.run === run && !M.busy && !M.done) mailHint(); }, 7000); }
}
// the guide: the hand taps the parcel (the word plays), then moves to the right box and keeps tapping it
async function mailGuide() {
  const my = guideStart('mlhelp', ui().guide.mail1);
  handTo($('mlparcel'));
  await sleep(2400);
  if (my !== guideRun || !M || M.done) return;
  setHelp('mlhelp', ui().guide.mail2, true);
  handTo(document.querySelector(`.mbox[data-k="${M.parcels[M.round].box}"]`));
}
function mailHint() { const b = document.querySelector(`.mbox[data-k="${M.parcels[M.round].box}"]`); if (b) b.classList.add('hint'); }
async function mailTap(k) {
  if (!M || M.busy || M.done || S.mode !== 'mail') return;
  Sound.init(); clearTimeout(M.idleT);
  const P = M.parcels[M.round], box = document.querySelector(`.mbox[data-k="${k}"]`), run = M.run;
  if (k !== P.box && M.guide) { Sound.wrong(); box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); return; } // the guided round costs nothing
  if (k !== P.box) {
    M.errs++; M.wrongNow++; Sound.wrong(); haptic('tick');
    Store.addMiss(TR.letters.indexOf(M.boxes[P.box]), TR.lang); Store.save();
    box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake');
    // name the letter that was picked, then the word again
    setHelp('mlhelp', whyText('start'), true); clearTimeout(M.helpT); M.helpT = setTimeout(() => setHelp('mlhelp', ui().mailHint, false), 5000);
    Voice.say([TR.lines.wrong(M.boxes[k]), recorded(WHY[TR.lang].start), M.wrongNow > 1 ? P.sound : P.say].filter(Boolean), { gap: 350 });
    if (M.wrongNow >= 2) { if (M.wrongNow === 2) M.assisted++; mailHint(); }
    return;
  }
  if (M.guide) { M.guide = false; guideDone('mailbox'); setHelp('mlhelp', ui().mailHint, false); }
  M.busy = true; Sound.collect(M.round); haptic('tick');
  // the parcel flies into the slot, the flag goes up
  const pc = $('mlparcel'), a = pc.getBoundingClientRect(), r = box.querySelector('.sl').getBoundingClientRect();
  pc.style.transform = `translate(${r.left + r.width / 2 - (a.left + a.width / 2)}px, ${r.top + r.height / 2 - (a.top + a.height / 2)}px) scale(.18)`;
  pc.classList.add('fly'); box.classList.add('ok', 'got'); box.classList.remove('hint');
  const said = Voice.say(P.sound, { gap: 350 });
  await Promise.all([said, new Promise(res => setTimeout(res, 1300))]);
  if (S.mode !== 'mail' || run !== M.run) return; // the level was left or started again meanwhile
  M.round++;
  if (M.round < M.parcels.length) mailRound(); else mailEnd();
}
function mailEnd() {
  M.done = true;
  $('mlprog').innerHTML = M.parcels.map(() => '<i class="on"></i>').join('');
  boardEnd(M.errs, M.assisted);
}
// end of a board level (mailbox, addition): stars from the mistakes, into the garage wallet, praise
function boardEnd(errs, assisted) {
  let stars = errs <= 0 ? 3 : errs <= 2 ? 2 : 1;
  if (assisted > 0) stars = Math.min(stars, assisted > 1 ? 1 : 2);
  // practice (index -1) is no level of the road: its stars are shown but not kept
  const before = Store.learnStars();
  if (S.index >= 0) Store.complete(S.kind, S.index, stars, TR.lang); else Store.save();
  $('bnext').classList.toggle('hidden', S.index < 0);
  const gifts = newlyOpened(before, Store.learnStars(), Store.data.owned);
  const card = $('bend');
  const st = card.querySelector('.st'); st.innerHTML = STAR_SLOT.repeat(3);
  starPops(st, stars, 650);
  // a friend dances beside the sign: the letter's animal in the mailbox, else one the child has met
  const met = metAnimals(), who = S.kind === 'mailbox' ? cur().animal : pick(met.length ? met : STARTERS);
  try { card.querySelector('.pal').innerHTML = dancePics(who).map(u => `<img alt="" src="${u}">`).join(''); } catch (e) { /* no second WebGL context: the sign alone */ }
  const pi = (Math.random() * TR.praise.length) | 0;
  card.querySelector('.pr').textContent = TR.praiseShow[pi];
  if (gifts.length) { giftFlag(true); setTimeout(() => sayMenu('gift', { interrupt: false }), 1200); }
  card.querySelector('.gift').innerHTML = gifts.length ? giftNews(gifts) : '';
  card.querySelector('.card').dir = ui().dir; $('bnext').classList.remove('go');
  card.classList.remove('hidden');
  Sound.fanfare(); haptic('win');
  const lvl = S.lvl; Voice.say(TR.praise[pi]).then(() => { if (S.lvl === lvl) $('bnext').classList.add('go'); });
}
// two poses of a dancing friend, shown in turn (drawn with the thumbnails' renderer, but larger)
function dancePics(id) {
  if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setClearColor(0x000000, 0); }
  thumbR.setSize(600, 600);
  const s = new THREE.Scene(), a = makeRunner(id); a.phase = 0; s.add(a.root); const h = a.height;
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100), out = []; cam.position.set(h * 0.5, h * 0.72, h * 3.1); cam.lookAt(0, h * 0.53, 0);
  for (const d of [1, -1]) {
    a.update(0.4, 'idle', 0); a.blinkT = 9; for (const e of a.eyes) e.scale.y = 1;
    a.inner.rotation.set(-0.06, 0.16 + d * 0.16, d * 0.13); a.inner.position.y = h * 0.03; a.head.rotation.set(-0.05, -d * 0.12, d * 0.15);
    a.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (0.85 + (i ? -d : d) * 0.3); });
    if (a.gait === 'legs') a.legs.forEach((l, i) => { l.rotation.x = i < 2 ? ((i ? 1 : -1) * d > 0 ? -0.85 : 0) : 0; });
    thumbR.render(s, cam); out.push(thumbR.domElement.toDataURL('image/png'));
  }
  a.free(); thumbR.setSize(300, 300); clearTimeout(thumbT); thumbT = setTimeout(thumbFree, 5000);
  return out;
}
// the next level of a board mode (the mailbox skips letters with no level, e.g. English X)
function boardNext() {
  if (S.kind === 'review') return -1;
  if (isMath(S.kind)) return S.index + 1 < mathLevels(S.kind).length ? S.index + 1 : -1;
  if (isVowel(S.kind)) return S.index + 1 < VOWEL_LEVELS ? S.index + 1 : -1;
  if (S.kind === 'ntrain') return S.index + 1 < TRAIN_LEVELS.length ? S.index + 1 : -1;
  if (S.kind === 'bridge') return S.index + 1 < BRIDGE_LEVELS.length ? S.index + 1 : -1;
  if (S.kind === 'div') return S.index + 1 < DIV_LEVELS.length ? S.index + 1 : -1;
  if (S.kind === 'mul') return S.index + 1 < MUL_LEVELS.length ? S.index + 1 : -1;
  for (let i = S.index + 1; i < TR.letters.length; i++) if (mailPlayable(TR.lang, i)) return i;
  return -1;
}
$('mlparcel').insertAdjacentHTML('afterbegin', PARCEL);
$('mlguide').addEventListener('click', () => { if (!M || M.busy || M.done) return; Sound.init(); Sound.click(); M.guide = true; clearTimeout(M.idleT); Voice.say(M.parcels[M.round].say); mailGuide(); });
$('mlparcel').addEventListener('click', () => { if (M && !M.done && !M.busy) { Sound.init(); Voice.say(M.parcels[M.round].say); } });
$('mlback').addEventListener('click', () => { Sound.click(); toMap(); });
$('bhome').addEventListener('click', () => { Sound.click(); toMap(); });
$('bagain').addEventListener('click', () => { Sound.click(); if (S.index < 0) startMul(-1, S.practice, S.practiceMix); else startLevel(S.kind, S.index, TR.lang); });
$('bnext').addEventListener('click', () => { Sound.click();
  // after a review stop the road goes on with the next letter
  if (S.kind === 'review') { const n = (S.index + 1) * REVIEW_EVERY; return n < TR.letters.length ? startLevel('letter', n, TR.lang) : toMap(); }
  const n = boardNext(); if (n >= 0) startLevel(S.kind, n, TR.lang); else toMap(); });

// ---------- review stop: a balloon board on the letters road after every 4 letters ----------
// The voice asks for a letter («أَيْنَ الْحَرْفُ بَاء؟»), four balloons show letters the child has already learned.
// Six questions: the letters with the most mistakes first, then the newest four. It is its own stop on the road,
// not mixed into a letter level, and it never blocks the next letter.
const REVIEW_EVERY = 4;
const reviewCount = lang => Math.floor(TRACKS[lang].letters.length / REVIEW_EVERY);
const reviewOpen = (lang, k) => Store.data.unlockAll || Store.prog('review', lang)[k] > 0 || Store.prog('letter', lang)[(k + 1) * REVIEW_EVERY - 1] > 0;
let RV = null;
function reviewRounds(lang, k) {
  const n = (k + 1) * REVIEW_EVERY, miss = Store.missArr(lang), pool = Array.from({ length: n }, (_, i) => i);
  const weak = pool.filter(i => miss[i] > 0).sort((a, b) => miss[b] - miss[a]).slice(0, 4);
  const ts = [];
  for (const i of [...weak, ...shuffle(pool.slice(-REVIEW_EVERY)), ...shuffle(pool.slice())]) { if (ts.length >= 6) break; if (!ts.includes(i)) ts.push(i); }
  shuffle(ts);
  // fewer than six letters so far: ask some again (a weak one if it was not just asked), never the same letter twice in a row
  while (ts.length < 6) { const last = ts[ts.length - 1], from = (weak.some(i => i !== last) ? weak : pool).filter(i => i !== last); ts.push(from[(Math.random() * from.length) | 0]); }
  return ts.map(t => {
    // look-alikes first (ب ت ث), then any other learned letter
    const alike = TR.distractors(t, true).map(x => TR.letters.indexOf(x)).filter(i => i >= 0 && i < n && i !== t);
    const opts = [t]; for (const i of [...shuffle(alike), ...shuffle(pool.slice())]) { if (opts.length >= 4) break; if (!opts.includes(i)) opts.push(i); }
    return { t, opts: shuffle(opts) };
  });
}
function startReview(k) {
  if (!reviewOpen(TR.lang, k)) return toMap((TR.lang === 'en' ? 'en' : '') + 'letter');
  prepBoard('review', k, 'rv');
  RV = { rounds: reviewRounds(TR.lang, k), round: 0, errs: 0, assisted: 0, wrongNow: 0, busy: false, done: false, run: (RV ? RV.run : 0) + 1 };
  $('rv').classList.toggle('en', TR.lang === 'en');
  showScreen('rv'); Sound.startMusic();
  reviewRound();
}
const rvAsk = () => { const R = RV.rounds[RV.round]; return Voice.say(TR.lines.find(TR.letters[R.t])); };
function reviewRound() {
  const R = RV.rounds[RV.round], cols = shuffle(['#3da5ff', '#ff4d6d', '#8a5cf6', '#ff922b', '#20c997', '#f06595']);
  $('rvprog').innerHTML = RV.rounds.map((_, i) => `<i class="${i < RV.round ? 'on' : i === RV.round ? 'now' : ''}"></i>`).join('');
  const box = $('rvopts'); box.innerHTML = '';
  R.opts.forEach((i, k) => {
    const b = document.createElement('button'); b.className = 'rvb enter'; b.dataset.k = k; b.style.setProperty('--c', cols[k]); b.style.animationDelay = k * 0.08 + 's';
    b.innerHTML = `<div class="fly">${balloon(cols[k])}${POP}<img class="gl" alt="" src="${glyphURL(TR.letters[i].ch, '#ffffff', '#2a1a1e')}"><img class="gl dk" alt="" src="${glyphURL(TR.letters[i].ch, '#2b1b6b')}"></div>`; b.setAttribute('aria-label', TR.letters[i].ch);
    b.addEventListener('click', () => reviewTap(k));
    box.appendChild(b);
  });
  RV.wrongNow = 0; RV.busy = false;
  rvAsk();
}
async function reviewTap(k) {
  if (!RV || RV.busy || RV.done || S.mode !== 'rv') return;
  Sound.init();
  const R = RV.rounds[RV.round], btn = document.querySelector(`.rvb[data-k="${k}"]`), run = RV.run, i = R.opts[k];
  if (btn.classList.contains('gone')) return;
  if (i !== R.t) {
    RV.errs++; RV.wrongNow++; Sound.wrong(); haptic('tick');
    Store.addMiss(R.t, TR.lang); Store.save();
    btn.classList.remove('enter', 'shake'); void btn.offsetWidth; btn.classList.add('shake', 'gone');
    // name the letter that was picked, then the question again
    const L = TR.letters[R.t], clue = TR.lang === 'ar' ? LETTER_CLUE[L.ch] : ''; whyCard(TR.letters[i].ch, L.ch, plain(clue));
    Voice.say([TR.lines.wrong(TR.letters[i]), recorded(clue || TR.lines.sound(L)), TR.lines.find(L)].filter(Boolean));
    if (RV.wrongNow >= 2) { if (RV.wrongNow === 2) RV.assisted++; document.querySelector(`.rvb[data-k="${R.opts.indexOf(R.t)}"]`).classList.add('hint'); }
    return;
  }
  RV.busy = true; Sound.collect(RV.round); haptic('tick');
  if (!RV.wrongNow) Store.lessMiss(R.t, TR.lang);
  btn.classList.remove('hint', 'enter'); btn.classList.add('ok');
  await Promise.all([boardCheer(btn, 'rvcheer', RV), sleep(1100)]);
  if (S.mode !== 'rv' || run !== RV.run) return;
  RV.round++;
  if (RV.round < RV.rounds.length) return reviewRound();
  RV.done = true;
  $('rvprog').innerHTML = RV.rounds.map(() => '<i class="on"></i>').join('');
  boardEnd(RV.errs, RV.assisted);
}
$('rvback').addEventListener('click', () => { Sound.click(); toMap(); });
$('rvask').addEventListener('click', () => { if (RV && !RV.done && !RV.busy) { Sound.init(); rvAsk(); } });

// ---------- math modes: addition «٢ + ١ = ؟» and subtraction «٥ − ٢ = ؟» with apples ----------
// Spoken: the two numbers, then the apples counted («وَاحِد، اثْنَان، ثَلَاثَة»): all recorded number clips.
// Addition counts every apple; subtraction lets the taken apples fade and counts the ones that are left.
let A = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
function startAdd(op, index) {
  clearLevel(); Sound.engineHum(0, false); populateZoo(-1, true);
  paintBg($('add'), PLACE_OF[op]);
  S.kind = op; S.index = index; S.paused = false;
  S.mode = 'add'; S.modeT = 0; S.u = 4; S.d = 0; S.speed = 0; syncKart(0);
  A = { op, guide: !Store.data.seen.includes('guide:' + op), list: mathLevel(op, index), round: 0, errs: 0, assisted: 0, wrongNow: 0, busy: false, done: false, run: (A ? A.run : 0) + 1 };
  $('add').classList.remove('lesson'); // left in the middle of a lesson last time
  setHelp('adhelp', op === 'sub' ? ui().subHint : ui().addHint, false); $('adhelp').dir = ui().dir;
  showScreen('add');
  Sound.startMusic();
  // the first time: the lesson of what the sign means, then the game (📖 plays it again)
  if (!Store.data.seen.includes(lessonSeen(op))) mathLesson().then(on => { if (on) addRound(); });
  else addRound();
}
const appleCols = n => (n <= 3 ? Math.max(1, n) : n === 4 ? 2 : n <= 6 ? 3 : n <= 8 ? 4 : 5);
const apples = (n, from, cls = '') => {
  const cols = appleCols(n);
  return `<div class="ap" style="--cols:${cols}">${Array.from({ length: n }, (_, i) => `<span data-i="${from + i}"${cls ? ` class="${cls}"` : ''}></span>`).join('')}</div>`;
};
// the sum on the board: the apples of each number, the sign, «=» and the empty answer box
function drawEq(P, op) {
  const en = TR.lang === 'en' ? ' en' : '', D = n => TR.digits(n), sub = op === 'sub', eq = $('adeq');
  eq.dir = TR.lang === 'ar' ? 'rtl' : 'ltr';
  // subtraction: the second group shows the apples taken away, crossed out (they are not counted)
  eq.innerHTML = `<div class="grp" id="adA">${apples(P.a, 0)}<div class="dg${en}">${D(P.a)}</div></div><div class="op">${sub ? '−' : '+'}</div>`
    + `<div class="grp" id="adB">${sub ? apples(P.b, 100, 'x') : apples(P.b, P.a)}<div class="dg${en}">${D(P.b)}</div></div><div class="op">=</div><div class="q${en}" id="adQ">?</div>`;
  if (TR.lang === 'ar') $('adQ').textContent = '؟';
  // the apples as large as the room allows: both crates, the signs and the answer side by side
  const vh = innerHeight / 100, rows = n => Math.ceil(n / appleCols(n)) || 1, r = Math.max(rows(P.a), rows(P.b));
  eq.style.setProperty('--s', '0px');
  const w = e => e.offsetWidth, crate = [...eq.querySelectorAll('.ap')], room = eq.clientHeight - 2 * vh - Math.max(...[...eq.querySelectorAll('.grp')].map(e => e.offsetHeight));
  const wide = eq.clientWidth * 0.95 - 4 * parseFloat(getComputedStyle(eq).columnGap) - [...eq.querySelectorAll(':scope > .op, :scope > .q'), ...crate].reduce((a, e) => a + w(e), 0);
  eq.style.setProperty('--s', Math.max(18, Math.min((A.inLesson ? 24 : 19) * vh, room / r / 1.06, wide / (appleCols(P.a) + appleCols(P.b)) / 1.06)) + 'px');
}
// the parts of the lesson's sum come in one by one; what is there already slides to its new place
function reveal(els) {
  const was = [...$('adeq').children].filter(e => !e.classList.contains('ghost')).map(e => [e, e.getBoundingClientRect().left]);
  els.forEach(e => e.classList.remove('ghost')); if (calmOn()) return;
  for (const [e, x] of was) e.animate([{ transform: `translateX(${x - e.getBoundingClientRect().left}px)` }, { transform: 'none' }], { duration: 450, easing: 'cubic-bezier(.3,1.3,.6,1)' });
  for (const e of els) e.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 450, easing: 'cubic-bezier(.3,1.5,.6,1)' });
}
// the friend beside the lesson's board: one the child has met, else a starter
function lessonPal(id) { const met = metAnimals(); try { $(id).src = thumb(pick(met.length ? met : STARTERS)); } catch (e) { /* no second WebGL context: the board alone */ } }
// the question, each part lighting up while it is said; false when the board was left meanwhile
async function sayQuestion(P, op, live) {
  const eq = $('adeq'), sub = op === 'sub', ops = eq.querySelectorAll('.op'), q = TR.lang === 'ar' ? mathQuestion(op, P.a, P.b) : '';
  if (MATH_SIGNS_SPOKEN && q && Voice.hasClip(q)) {
    // Arabic: one natural sentence «اثْنَان، زَائِدْ، وَاحِد، يُسَاوِي؟»; the parts light up along with it
    const said = Voice.say(q);
    for (const el of [$('adA'), ops[0], $('adB'), ops[1]]) {
      if (!live()) return false;
      el.classList.add('say'); await sleep(el.classList.contains('op') ? 520 : 680); el.classList.remove('say');
    }
    await said;
  } else {
    // English: "two plus one equals" from single clips (Arabic without its sentence clip: the two numbers only)
    const W = MATH_WORDS.en, signs = MATH_SIGNS_SPOKEN && TR.lang === 'en';
    const parts = [[$('adA'), TR.numbers[P.a].say], ...(signs ? [[ops[0], sub ? W.minus : W.plus]] : []), [$('adB'), TR.numbers[P.b].say], ...(signs ? [[ops[1], W.equals]] : [])];
    for (const [el, line] of parts) {
      if (!live()) return false;
      el.classList.add('say');
      await Promise.all([Voice.say(line), sleep(el.classList.contains('op') ? 200 : 380)]);
      el.classList.remove('say');
    }
  }
  return live();
}
// ---------- the lesson before the first addition / subtraction level ----------
// Addition: two apples, one more comes, put together and counted: «٢ + ١ = ٣». Subtraction: five apples, two are
// taken (they fly off), the ones left are counted: «٥ − ٢ = ٣». Then the sign is named. The naming lines are written
// on the board and spoken only from recorded clips (never the device voice); the counting and the question are clips.
// each language has its own lesson: a child who learned «الجمع» in Arabic still hears "adding" explained in English
const lessonSeen = op => 'lesson:' + op + '-' + (TR.lang === 'en' ? 'en' : 'ar');
const LESSON_SUM = { add: { a: 2, b: 1, ans: 3 }, sub: { a: 5, b: 2, ans: 3 } };
async function mathLesson() {
  const op = A.op, sub = op === 'sub', P = LESSON_SUM[op], L = MATH_LESSON[TR.lang === 'en' ? 'en' : 'ar'][op];
  const run = A.run, my = A.les = (A.les || 0) + 1, live = () => run === A.run && my === A.les && S.mode === 'add';
  A.busy = true; A.inLesson = true; guideOff(); $('add').classList.add('lesson'); lessonPal('adpal');
  $('adprog').innerHTML = ''; $('adans').innerHTML = '';
  A.hands = false; $('adeq').classList.remove('hands'); $('adans').className = ''; drawEq(P, op);
  const eq = $('adeq'), ops = eq.querySelectorAll('.op'), help = $('adhelp');
  help.dir = TR.lang === 'en' ? 'ltr' : 'rtl';
  [ops[0], $('adB'), ops[1], $('adQ')].forEach(e => e.classList.add('ghost'));
  const show = (...els) => reveal(els);
  const line = async t => { setHelp('adhelp', t, true); await (Voice.hasClip(t) ? Voice.say(t) : sleep(1300 + t.length * 40)); return live(); };
  const count = async idx => {
    for (let k = 0; k < idx.length; k++) {
      if (!live()) return false;
      const ap = eq.querySelector(`[data-i="${idx[k]}"]`); if (ap) ap.classList.add('lit');
      Sound.count(k);
      await Promise.all([Voice.say(TR.numbers[k + 1].say), sleep(480)]);
    }
    await sleep(350); eq.querySelectorAll('.lit').forEach(e => e.classList.remove('lit'));
    return live();
  };
  const seq = (from, n) => Array.from({ length: n }, (_, i) => from + i);
  steps: {
    if (!await line(L[0])) break steps;
    if (!await line(L[1]) || !await count(seq(0, P.a))) break steps;
    // the second number comes in: more apples (addition), or the apples taken away (subtraction)
    show(ops[0], $('adB')); Sound.whoosh();
    if (!await line(L[2])) break steps;
    if (sub) {
      if (!await count(seq(100, P.b))) break steps;
      for (let k = P.a - P.b; k < P.a; k++) { const ap = eq.querySelector(`[data-i="${k}"]`); if (ap) ap.classList.add('out'); }
      Sound.whoosh(); await sleep(800);
    } else if (!await count(seq(P.a, P.b))) break steps;
    if (!await line(L[3]) || !await count(seq(0, P.ans))) break steps;
    // the whole sum, said, with its answer
    show(ops[1], $('adQ'));
    if (!await sayQuestion(P, op, live)) break steps;
    const q = $('adQ'); q.textContent = TR.digits(P.ans); q.classList.add('done', 'win'); Sound.star();
    await Promise.all([Voice.say(TR.numbers[P.ans].say), sleep(700)]); if (!live()) break steps;
    // the sign is named while it is lit
    ops[0].classList.add('say');
    const named = await line(L[4]);
    ops[0].classList.remove('say');
    if (!named) break steps;
    await sleep(900);
  }
  if (run !== A.run || S.mode !== 'add') return false;
  Voice.stop();
  A.inLesson = false; $('add').classList.remove('lesson');
  setHelp('adhelp', op === 'sub' ? ui().subHint : ui().addHint, false); help.dir = ui().dir;
  if (!Store.data.seen.includes(lessonSeen(op))) { Store.data.seen.push(lessonSeen(op)); Store.save(); }
  return true;
}
// ⏭ ends the lesson, 📖 plays it again (then the round starts over)
$('adskip').addEventListener('click', () => { if (!A || !A.inLesson) return; Sound.click(); A.les++; Voice.stop(); });
$('adbook').addEventListener('click', () => {
  if (!A || (A.busy && !A.hands) || A.done || A.inLesson) return;
  Sound.init(); Sound.click(); guideOff(); Voice.stop();
  mathLesson().then(on => { if (on) addRound(); });
});
async function addRound() {
  const P = A.list[A.round], run = A.run, en = TR.lang === 'en' ? ' en' : '', D = n => TR.digits(n);
  $('adprog').innerHTML = A.list.map((_, i) => `<i class="${i < A.round ? 'on' : i === A.round ? 'now' : ''}"></i>`).join('');
  drawEq(P, A.op); // the apples
  const ans = $('adans'); ans.innerHTML = ''; ans.className = ''; A.hands = false; $('adeq').classList.remove('hands');
  P.choices.forEach(n => {
    const b = document.createElement('button'); b.className = en.trim(); b.textContent = D(n); b.dataset.n = n;
    b.addEventListener('click', () => addTap(n)); ans.appendChild(b);
  });
  A.wrongNow = 0; A.busy = true; A.taken = 0; ans.classList.toggle('wait', !!P.hands);
  const live = () => run === A.run && S.mode === 'add';
  if (!await sayQuestion(P, A.op, live)) return;
  if (P.hands) { startHands(P); return; }
  A.busy = false;
  if (A.guide) mathGuide();
}
// ---------- hands first: the child gathers the apples (or takes them away), and only then picks the number ----------
function startHands(P) {
  const sub = A.op === 'sub', k = sub ? 'subTap' : 'addTap'; A.hands = true; $('adeq').classList.add('hands');
  setHelp('adhelp', whyText(k), true); if (!A.guide) guideOff(); else handTo(nextApple());
  if (Voice.hasClip(WHY[TR.lang][k]) && (A.guide || A.round === 0)) Voice.say(WHY[TR.lang][k]);
}
// the next apple to tap: in subtraction only the first group, and only as many as are taken
const nextApple = (box = $('adeq')) => box.querySelector(A.op === 'sub' ? '#adA span:not(.out)' : '.grp span:not(.cnt)');
async function handsTap(e) {
  if (!A || !A.hands || S.mode !== 'add') return;
  const grp = e.target.closest('.grp'); if (!grp || (A.op === 'sub' && grp.id !== 'adA')) return;
  const P = A.list[A.round], run = A.run, live = () => run === A.run && S.mode === 'add', sub = A.op === 'sub', hit = e.target.closest('span');
  const ap = hit && !hit.matches('.cnt,.out') ? hit : nextApple(grp.querySelector('span:not(.cnt):not(.out)') ? grp : $('adeq')); if (!ap) return;
  Sound.init(); haptic('tick'); const n = ++A.taken, all = sub ? P.b : P.a + P.b;
  ap.dataset.c = TR.digits(n); ap.classList.add(sub ? 'out' : 'cnt'); Sound.count(n - 1); Voice.say(TR.numbers[n].say);
  if (sub) { const x = $('adB').querySelector('span:not(.lit)'); if (x) x.classList.add('lit'); }
  if (n < all) { if (A.guide) handTo(nextApple()); return; }
  // all of them: now the question, and the numbers to choose from
  // the child may take any apple: the ones left are numbered first and the taken ones last, as the counting and explanations expect
  if (sub) { const sp = [...$('adA').querySelectorAll('[data-i]')], gone = x => x.classList.contains('out'); [...sp.filter(x => !gone(x)), ...sp.filter(gone)].forEach((x, i) => { x.dataset.i = i; }); }
  A.hands = false; guideOff(); $('adeq').classList.remove('hands'); await sleep(750); if (!live()) return;
  $('adeq').querySelectorAll('.lit').forEach(x => x.classList.remove('lit'));
  setHelp('adhelp', sub ? ui().subHint : ui().addHint, false);
  const ask = MATH_LESSON[TR.lang === 'en' ? 'en' : 'ar'][A.op][3]; if (sub && Voice.hasClip(ask)) await Voice.say(ask); if (!live()) return;
  $('adans').classList.remove('wait'); A.busy = false;
  if (A.guide) { guideStart('adhelp', ui().guide.math2); handTo($('adans').querySelector(`[data-n="${P.ans}"]`)); }
}
$('adeq').addEventListener('click', handsTap);

// only from a clip, never the device's voice
const recorded = t => ([].concat(t || []).every(x => Voice.hasClip(x)) ? t : null);
// while driving: the picked thing beside the wanted one, for three seconds
let whyT = 0;
function whyCard(bad, good, text) {
  const el = $('whyc'); el.dir = TR.lang === 'ar' ? 'rtl' : 'ltr'; el.innerHTML = `<div class="rw"><span class="tl bad">${bad}</span><span class="tl">${good}</span></div><div class="tx" dir="${ui().dir}">${text || ''}</div>`;
  el.classList.add('on'); clearTimeout(whyT); whyT = setTimeout(whyOff, 3000);
}
function whyOff() { clearTimeout(whyT); $('whyc').classList.remove('on'); }
// ---------- why an answer is wrong (src/why.js): the sign and the voice say it, the picture shows it ----------
function whyText(k) { const l = ui().dir === 'rtl' ? 'ar' : 'en'; return plain(WHY[l][k] || WHY[TR.lang][k]); }
// `pre` and `post` are recorded lines before and after it (the number that was picked, the number that is wanted)
async function explain(id, k, { pre = [], post = [] } = {}) {
  const line = WHY[TR.lang][k], text = whyText(k), list = [...pre, line, ...post].filter(t => t && Voice.hasClip(t)); setHelp(id, text, true);
  await Promise.all([list.length ? Voice.say(list, { gap: 220 }) : null, sleep(Voice.enabled && Voice.hasClip(line) ? 1200 : 1300 + text.length * 45)]);
}
async function explainSum(P, n, run) {
  const live = () => run === A.run && S.mode === 'add', eq = $('adeq'), at = i => eq.querySelector(`[data-i="${i}"]`), key = whySum(A.op, P, n), sub = A.op === 'sub', off = c => eq.querySelectorAll('.' + c).forEach(e => e.classList.remove(c));
  const light = async (from, k) => { for (let i = 0; i < k; i++) { const a = at(from + i); if (a) a.classList.add('lit'); Sound.count(i); await sleep(210); if (!live()) return false; } return true; };
  off('cnt'); await Promise.all([Voice.say(TR.numbers[n].say), sleep(650)]); if (!live()) return false;
  const leave = () => { for (let k = P.a - P.b; k < P.a; k++) { const a = at(k); if (a) a.classList.add('out'); } if (P.b) Sound.whoosh(); };
  if (key === 'addOne') {
    const first = n === P.a; if (!await light(first ? 0 : P.a, n)) return false;
    $(first ? 'adB' : 'adA').querySelectorAll('span').forEach(e => e.classList.add('left'));
  } else if (key === 'subTook') { if (!await light(100, P.b)) return false; leave(); }
  else if (key === 'subAll' || key === 'subMany') leave();
  else {                                                                // too few or too many: count that far, and see
    if (sub) { leave(); await sleep(450); if (!live()) return false; }
    if (!await light(0, Math.min(n, P.ans))) return false;
    for (let i = n; i < P.ans; i++) at(i).classList.add('left');
    if (n > P.ans && !sub) $('adB').querySelector('.ap').insertAdjacentHTML('beforeend', '<span class="none"></span>'.repeat(n - P.ans));
  }
  await explain('adhelp', key); if (!live()) return false;
  eq.querySelectorAll('.none').forEach(e => e.remove()); off('lit'); off('left');
  // the second mistake: everything is counted aloud together
  if (A.wrongNow === 2) { for (let k = 1; k <= P.ans; k++) { const a = at(k - 1); if (a) a.classList.add('lit'); Sound.count(k - 1); await Promise.all([Voice.say(TR.numbers[k].say), sleep(480)]); if (!live()) return false; } await sleep(300); off('lit'); }
  setHelp('adhelp', sub ? ui().subHint : ui().addHint, false); return live();
}
// the guide: the hand points at the apples (count them), then at the right answer and keeps tapping it
async function mathGuide() {
  const P = A.list[A.round], my = guideStart('adhelp', A.op === 'sub' ? ui().guide.sub1 : ui().guide.add1);
  handTo($('adA')); await sleep(1500);
  if (my !== guideRun) return;
  handTo($('adB')); await sleep(1500);
  if (my !== guideRun) return;
  setHelp('adhelp', ui().guide.math2, true);
  handTo($('adans').querySelector(`[data-n="${P.ans}"]`));
}
async function addTap(n) {
  if (!A || A.busy || A.done || S.mode !== 'add') return;
  Sound.init();
  const P = A.list[A.round], run = A.run, btn = $('adans').querySelector(`[data-n="${n}"]`);
  if (n !== P.ans && A.guide) { Sound.wrong(); btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake'); return; } // the guided round costs nothing
  if (n !== P.ans) {
    A.errs++; A.wrongNow++; Sound.wrong(); haptic('tick');
    btn.classList.remove('shake'); void btn.offsetWidth; btn.classList.add('shake');
    A.busy = true; $('adans').classList.add('off'); const on = await explainSum(P, n, run); $('adans').classList.remove('off'); if (!on) return;
    btn.classList.remove('shake'); btn.classList.add('no'); A.busy = false;
    if (A.wrongNow >= 2) { if (A.wrongNow === 2) A.assisted++; $('adans').querySelector(`[data-n="${P.ans}"]`).classList.add('hint'); }
    return;
  }
  if (A.guide) { A.guide = false; guideDone(A.op); setHelp('adhelp', A.op === 'sub' ? ui().subHint : ui().addHint, false); }
  A.busy = true; btn.classList.add('ok'); btn.classList.remove('hint'); Sound.collect(A.round); haptic('tick');
  // subtraction: the last apples of the first group leave
  if (A.op === 'sub' && P.b) {
    for (let k = P.a - P.b; k < P.a; k++) { const ap = $('adeq').querySelector(`[data-i="${k}"]`); if (ap) ap.classList.add('out'); }
    Sound.whoosh(); await sleep(700);
  }
  // count the apples (all of them, or those left): the answer is where the counting ends
  if (P.ans === 0 && run === A.run) await Promise.all([Voice.say(TR.numbers[0].say), sleep(600)]);
  for (let k = 1; k <= P.ans; k++) {
    if (run !== A.run || S.mode !== 'add') return;
    const ap = $('adeq').querySelector(`[data-i="${k - 1}"]`); if (ap) ap.classList.add('lit');
    Sound.count(k - 1);
    await Promise.all([Voice.say(TR.numbers[k].say), sleep(480)]);
  }
  const q = $('adQ'); q.textContent = TR.digits(P.ans); q.classList.add('done');
  // celebrate the answer and leave it on screen for 2 s before the next question (owner)
  const said = addCheer(q);
  await Promise.all([said, sleep(2000)]);
  if (run !== A.run || S.mode !== 'add') return;
  A.round++;
  if (A.round < A.list.length) addRound();
  else { A.done = true; $('adprog').innerHTML = A.list.map(() => '<i class="on"></i>').join(''); boardEnd(A.errs, A.assisted); }
}
$('adback').addEventListener('click', () => { Sound.click(); toMap(); });
// a right answer: praise word + star burst around the answer box, and a recorded praise line (never twice in a row)
function addCheer(box) { return boardCheer(box, 'adcheer', A); }
// shared by the board games: `st` keeps the last praise so the same one never comes twice in a row
function boardCheer(box, cheerId, st) {
  let i = (Math.random() * TR.praise.length) | 0;
  if (i === st.lastPraise) i = (i + 1) % TR.praise.length;
  st.lastPraise = i;
  const el = $(cheerId); el.textContent = TR.praiseShow[i]; el.dir = TR.lang === 'ar' ? 'rtl' : 'ltr';
  el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  const r = box.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  if (!calmOn()) for (let k = 0; k < 14; k++) {
    const s = document.createElement('i'); s.className = 'burst b' + (k % 2 ? 0 : 1 + (k / 2) % 3); s.style.setProperty('--rt', (Math.random() * 500 - 250 | 0) + 'deg');
    const a = (k / 14) * Math.PI * 2, d = innerHeight * (0.2 + Math.random() * 0.2);
    s.style.left = cx + 'px'; s.style.top = cy + 'px'; s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d + 'px');
    document.body.appendChild(s); setTimeout(() => s.remove(), 1100);
  }
  box.classList.remove('win'); void box.offsetWidth; box.classList.add('win');
  Sound.star(); haptic('win');
  return Voice.say(TR.praise[i]);
}
$('adguide').addEventListener('click', () => { if (A && A.hands) { Sound.click(); A.guide = true; startHands(A.list[A.round]); return; } if (!A || A.busy || A.done || A.inLesson) return; Sound.init(); Sound.click(); A.guide = true; mathGuide(); });
// ---------- first-round guide (board games): a hand that taps what to do, and a yellow help line ----------
let guideRun = 0;
function handTo(el) {
  const h = $('ghand');
  if (!el) { h.classList.add('hidden'); return; }
  const r = el.getBoundingClientRect();
  h.style.left = (r.left + r.width / 2) + 'px'; h.style.top = (r.top + r.height * 0.55) + 'px';
  h.classList.remove('hidden');
}
function setHelp(id, text, on) { const el = $(id); el.innerHTML = helpHtml(text); el.classList.toggle('guide', !!on); }
function guideStart(id, text) { setHelp(id, text, true); return ++guideRun; }
function guideOff() { guideRun++; $('ghand').classList.add('hidden'); }
// the guide shows once per game; the ? button brings it back
function guideDone(mode) { guideOff(); const k = 'guide:' + mode; if (!Store.data.seen.includes(k)) { Store.data.seen.push(k); Store.save(); } }
// the vowel games (src/vgames.js) get the board helpers from here
function prepBoard(kind, index, mode) {
  clearLevel(); Sound.engineHum(0, false); populateZoo(-1, true);
  S.kind = kind; S.index = index; S.paused = false;
  paintBg($(mode), PLACE_OF[kind]);
  S.mode = mode; S.modeT = 0; S.u = 4; S.d = 0; S.speed = 0; syncKart(0);
}
initVowelGames({
  S, TR: () => TR, ui, thumb, explain, haptic, sleep, showScreen, boardEnd, boardCheer, prepBoard, toMap,
  guide: { handTo, setHelp, start: guideStart, run: () => guideRun, done: guideDone, off: guideOff }
});
// multiplication (src/mgames.js): the same helpers, and the child's own kart for the jumps
initMulGames({
  S, TR: () => TR, ui, haptic, sleep, showScreen, boardEnd, boardCheer, prepBoard, toMap, thumb, explain, kart: mapKart, pal: () => lessonPal('mgpal'),
  guide: { handTo, setHelp, start: guideStart, run: () => guideRun, done: guideDone, off: guideOff }
});

// ---------- title + garage ----------
// the kart as the child customised it (body, colour, hat, skin tone, animal co-pilot)
function setKart() {
  if (kart) { scene.remove(kart.root); disposeOwned(kart.root); }
  kart = dressKart(Store.data.look);
  scene.add(kart.root); syncKart(0);
}
function dressKart(look) {
  const rides = !!look.pilot && metAnimals().includes(look.pilot), k = makeKart(KART_COLORS[Store.data.kart] || KART_COLORS[1], { ...look, pilot: rides ? look.pilot : '' });
  k.pilotAnimal = null; k.driverAnimal = null;
  // an animal at the wheel (the garage's driver tab): same scaling as the co-pilot, a little bigger
  if (k.driverId) {
    try {
      const a = makeAnimal(k.driverId);
      a.root.scale.multiplyScalar(2.1 / Math.max(0.5, a.height)); a.root.rotation.y = 0;
      k.driver.add(a.root); k.driverAnimal = a;
    } catch (e) { disposeOwned(k.root); look.driver = 'boy'; return dressKart(look); } // unknown id in an old save: back to the child
  }
  if (rides) {
    try {
      const a = makeAnimal(look.pilot);
      a.root.scale.multiplyScalar(1.85 / Math.max(0.5, a.height)); a.root.rotation.y = 0;
      // wide ears, a fan or a long nose must not push into the driver's helmet: a little smaller, then out to the side and back
      let q = new THREE.Box3().setFromObject(a.root); a.root.scale.multiplyScalar(clamp(1.7 / (q.max.x - q.min.x), 0.74, 1)); q = new THREE.Box3().setFromObject(a.root);
      a.root.position.x += clamp(-0.6 - q.min.x, 0, 0.28); a.root.position.z -= clamp(q.max.z - 0.5, 0, 0.22);
      a.root.rotation.y = q.max.x - q.min.x > 1.5 ? 0.22 : 0; // and turned a little outwards
      k.pilot.add(a.root); k.pilotAnimal = a;
    } catch (e) { /* unknown animal: ride alone */ }
  }
  return k;
}
// pictures of the kart for the garage cells, the hub card and the map pin: 'kart' (as it is now), 'body:<id>' or
// 'hat:<id>' / 'driver:<id>' (the driver's head). Kept until the look changes; drawn with the thumbnails' renderer
const kartPics = new Map();
function kartPic(what) {
  const [kind, id] = what.split(':'), look = { ...Store.data.look };
  if (id) look[kind] = id;
  if (kind === 'body') look.pilot = '';
  if (kind === 'hat' && !DRIVERS.includes(look.driver)) look.driver = 'boy';
  const key = [kind, Store.data.kart, look.body, look.hat, look.skin, look.driver, look.pilot].join();
  if (kartPics.has(key)) return kartPics.get(key);
  if (!thumbR) { thumbR = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); thumbR.setSize(300, 300); thumbR.setClearColor(0x000000, 0); }
  const s = new THREE.Scene(), k = dressKart(look), head = kind === 'hat' || kind === 'driver';
  k.shadow.visible = false; k.flag.parent.scale.setScalar(0.001); // no flag: the kart itself fills the picture
  k.animate(0, { steer: 0, speed: head ? 0 : 12 }); k.setFace(0); s.add(k.root);
  for (const a of [k.pilotAnimal, k.driverAnimal]) if (a) a.update(0.4, 'idle');
  const cam = new THREE.PerspectiveCamera(head ? 23 : 20.5, 1, 0.1, 60), y = (look.body === 'jeep' || look.body === 'rocket' ? 0.35 : look.body === 'racer' ? -0.15 : 0) + 3.2 + (look.hat === 'bunny' ? 0.32 : 0);
  if (head) { cam.position.set(2.2, y + 0.6, 8.2); cam.lookAt(0, y, -0.4); } else { cam.position.set(9.2, 6, 11.4); cam.lookAt(0, 1.75 + (look.hat === 'bunny' ? 0.3 : 0), 0.1); }
  thumbR.render(s, cam);
  const url = thumbR.domElement.toDataURL('image/png');
  disposeOwned(k.root); clearTimeout(thumbT); thumbT = setTimeout(thumbFree, 5000);
  if (kartPics.size > 40) kartPics.delete(kartPics.keys().next().value);
  kartPics.set(key, url); return url;
}
// animals the child has befriended (finished letters and words, both languages), most recent first
function metAnimals() {
  const ids = [];
  for (const lang of ['ar', 'en']) {
    const tr = TRACKS[lang];
    Store.prog('letter', lang).forEach((st, i) => { if (st > 0) ids.push(tr.letters[i].animal); });
    Store.prog('word', lang).forEach((st, i) => { if (st > 0) ids.push(tr.words[i].animal); });
  }
  return [...new Set(ids)].filter(isAnimal); // objects (cup, sun...) do not ride the kart
}
// ---------- my zoo (src/zoo.js): the friends live in a park; it opens from the sticker book ----------
const firstOf = (lang, id) => TRACKS[lang].letters.findIndex(x => x.animal === id), other = l => (l === 'en' ? 'ar' : 'en');
// newest first: the last letter of this track's road, then everybody else
function zooMet() { const l = trackLang(); return metAnimals().map(id => { const i = firstOf(l, id); return { id, n: i >= 0 && Store.prog('letter', l)[i] > 0 ? i : -1 }; }).sort((a, b) => b.n - a.n).map(q => q.id); }
const zoo = new Zoo({
  renderer, Sound, Voice, haptic, ui, met: zooMet, rtl: () => document.documentElement.dir === 'rtl', max: () => [9, 8, 6][Q.level],
  info: id => { for (const l of [trackLang(), other(trackLang())]) { const T = TRACKS[l], n = firstOf(l, id), x = n >= 0 ? T.letters[n] : T.words.find(w => w.animal === id); if (x) return { say: x.say, ch: n >= 0 ? x.ch : '', n }; } return null; },
  // the animals on this language's roads that are still to be met, and where the next level is
  wanted: () => { const met = metAnimals(), t = TRACKS[trackLang()]; return [...new Set([...t.letters, ...t.words].map(x => x.animal))].filter(id => isAnimal(id) && !met.includes(id)); },
  next: () => { const l = trackLang(), t = TRACKS[l], pre = l === 'en' ? 'en' : '', i = Store.prog('letter', l).findIndex(s => !s); if (i >= 0) return { ch: t.letters[i].ch, color: '#ff4d6d', go: () => toMap(pre + 'letter') }; const w = t.words.findIndex((x, k) => isAnimal(x.animal) && !Store.prog('word', l)[k]); return w < 0 ? null : { ch: t.words[w].parts[0], color: '#8a5cf6', go: () => { wordPack = 'zoo'; toMap(pre + 'word'); } }; }
});
// ---------- build the bridge (src/bridge.js): the maths of all levels, on the road ----------
const bridge = new Bridge({
  renderer, S, TR: () => TR, ui, Sound, Voice, haptic, boardEnd, boardCheer, toMap, seen: k => Store.data.seen.includes(k),
  makeKart: () => dressKart(Store.data.look), dropKart: k => disposeOwned(k.root),
  guide: { handTo, setHelp, start: guideStart, done: guideDone, off: guideOff }
});
function startBridge(index) {
  clearLevel(); Sound.engineHum(0, false); populateZoo(-1, true);
  S.kind = 'bridge'; S.index = index; S.paused = false; S.mode = 'br'; S.modeT = 0; S.pilot = Store.data.look.pilot; showScreen('br');
  Sound.startMusic(); bridge.open(index);
}
// ---------- the number train (src/ntrain.js): what a number means, before any sum ----------
const ntrain = new TenTrain({
  renderer, S, TR: () => TR, ui, Sound, Voice, haptic, boardEnd: (e, a) => { boardEnd(e, a); homeSoon(); }, boardCheer, toMap, seen: k => Store.data.seen.includes(k), ear: EAR,
  makeKart: () => dressKart(Store.data.look), dropKart: k => disposeOwned(k.root),
  guide: { handTo, setHelp, start: guideStart, done: guideDone, off: guideOff }
});
function startTrain(index) {
  clearLevel(); Sound.engineHum(0, false); populateZoo(-1, true);
  S.kind = 'ntrain'; S.index = index; S.paused = false; S.mode = 'nt'; S.modeT = 0; S.pilot = Store.data.look.pilot; showScreen('nt');
  Sound.startMusic(); ntrain.open(index);
}
// ---------- home missions (src/homework.js): after a «make ten» level, the same idea with real things at home ----------
const homeOpen = () => TRAIN_LEVELS.map((l, i) => i).filter(i => TRAIN_LEVELS[i].home && (Store.prog('ntrain', TR.lang)[i] > 0 || Store.data.home[i]));
let homeAt = -1;
// it opens by itself the first time a level is finished; later the 🏠 button of the map brings it back
function homeSoon() { const i = S.index, lvl = S.lvl; if (!TRAIN_LEVELS[i] || !TRAIN_LEVELS[i].home || Store.data.home[i]) return; setTimeout(() => { if (S.mode === 'nt' && S.lvl === lvl && S.index === i && !$('bend').classList.contains('hidden')) openHome(i); }, 3200); }
function openHome(i) {
  const u = ui().home, list = homeOpen(); homeAt = i; const M = homeOf(TRAIN_LEVELS[i].home, ui().dir === 'rtl' ? 'ar' : 'en'), done = !!Store.data.home[i];
  $('hmbox').dir = ui().dir; $('hmtitle').textContent = u.title; $('hmpic').innerHTML = M.pic; $('hmtext').textContent = M.text; $('hmhear').innerHTML = EAR; $('hmdone').textContent = done ? u.did : u.done; $('hmbox').classList.toggle('did', done);
  $('hmtabs').innerHTML = list.length > 1 ? list.map(k => `<button data-i="${k}" class="${k === i ? 'on' : ''}">${ui().dir === 'rtl' ? TRACKS.ar.digits(k + 1) : k + 1}${Store.data.home[k] ? ' ✓' : ''}</button>`).join('') : '';
  $('homew').classList.remove('hidden'); sayHome();
}
const sayHome = () => { const t = homeOf(TRAIN_LEVELS[homeAt].home, TR.lang).say; Voice.stop(); if (Voice.hasClip(t)) Voice.say(t); };
function closeHome() { Voice.stop(); $('homew').classList.add('hidden'); if (S.mode === 'map') renderMap(); }
$('hmclose').addEventListener('click', () => { Sound.click(); closeHome(); });
$('hmhear').addEventListener('click', () => { Sound.init(); Sound.click(); sayHome(); });
$('hmtabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { Sound.click(); openHome(+b.dataset.i); } });
$('hmdone').addEventListener('click', () => {
  if (Store.data.home[homeAt]) return closeHome(); Store.data.home[homeAt] = 1; Store.save(); Voice.stop(); Sound.fanfare(); haptic('win');
  $('hmbox').classList.add('did'); $('hmdone').textContent = ui().home.did; Voice.say(pick(TR.praise));
});
$('mhomew').addEventListener('click', () => { Sound.init(); Sound.click(); haptic('tick'); const l = homeOpen(); openHome(l.find(i => !Store.data.home[i]) ?? l[l.length - 1]); });
function openZoo() {
  if (sleepCheck()) return;
  Voice.stop(); S.mode = 'zoo'; S.modeT = 0; showScreen('zoo'); zoo.open(); Sound.startMusic();
}
let gTab = 'body', gFrom = 'title';
function openGarage(from) {
  Sound.init(); Sound.click(); haptic('tick');
  gFrom = from || 'title'; giftFlag(false);
  clearLevel(); Voice.stop(); populateZoo(-1, true);
  showScreen('none');
  S.mode = 'garage'; S.modeT = 0; S.u = 4; S.d = 0; S.speed = 0; syncKart(0);
  renderGarage();
  $('garage').classList.remove('hidden');
  Sound.startMusic();
}
function closeGarage() {
  Sound.click();
  $('garage').classList.add('hidden');
  if (gFrom === 'map') toMap(); else if (gFrom === 'hub') toHub(); else toTitle();
}
function renderGarage() {
  const u = ui(), have = Store.learnStars(), look = Store.data.look, next = nextGift(have, Store.data.owned);
  $('garage').classList.remove('hidden'); // shown first: the tiles are sized to the panel below
  $('gstars').textContent = have;
  $('gnext').innerHTML = next ? `${GIFT}<span>${u.gNext(TRACKS[u.dir === 'rtl' ? 'ar' : 'en'].digits(next))}</span>` : u.gAll; $('gnext').dir = u.dir;
  const tabs = $('gtabs'); tabs.innerHTML = '';
  for (const t of GARAGE_TABS) {
    const b = document.createElement('button'); b.className = 'gtab' + (t === gTab ? ' on' : ''); b.innerHTML = `<i>${TAB_SVG[t]}</i><span>${u.gTabs[t]}</span>`; b.setAttribute('aria-label', u.gTabs[t]);
    b.addEventListener('click', () => { Sound.click(); gTab = t; renderGarage(); });
    tabs.appendChild(b);
  }
  const box = $('gitems'); box.innerHTML = '';
  // an item that is not open yet shows the stars it opens at; nothing is spent
  const cell = (inner, selected, cost, onPick, kind, it) => {
    const el = document.createElement('button');
    const locked = !!kind && !isOwned(Store.data.owned, kind, it, have);
    el.className = 'gitem' + (selected ? ' sel' : '') + (locked ? ' locked' : '') + (locked && cost === next ? ' nextup' : '');
    el.innerHTML = inner + (locked ? `<span class="need">★ ${cost}</span>` : '');
    el.addEventListener('click', () => {
      if (locked) { Sound.lock(); el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); return; }
      Sound.pop(); haptic('tick');
      onPick(); Store.save(); setKart(); renderGarage();
    });
    box.appendChild(el);
  };
  // the real thing instead of an emoji: this child's kart and hats
  const pic = (what, icon) => { try { return `<img alt="" src="${kartPic(what)}">`; } catch (e) { return icon; } };
  if (gTab === 'body') for (const it of GARAGE.body) cell(pic('body:' + it.id, it.icon), look.body === it.id, it.cost, () => { look.body = it.id; }, 'body', it);
  if (gTab === 'trail') for (const it of GARAGE.trail) cell(trailCell(it, kartPic('kart')), (look.trail || 'none') === it.id, it.cost, () => { look.trail = it.id; }, 'trail', it);
  if (gTab === 'hat') for (const it of GARAGE.hat) cell(pic('hat:' + it.id, it.icon), look.hat === it.id, it.cost, () => { look.hat = it.id; }, 'hat', it);
  if (gTab === 'color') for (const it of GARAGE.color) cell(`<span class="dot" style="--c:${it.color}"></span>`, Store.data.kart === it.id, it.cost, () => { Store.data.kart = it.id; }, 'color', it);
  if (gTab === 'skin') {
    // who drives: a boy or a girl (with a skin tone), or any animal of the game
    const human = DRIVERS.includes(look.driver);
    cell(pic('driver:boy', '👦'), look.driver === 'boy', 0, () => { look.driver = 'boy'; });
    cell(pic('driver:girl', '👧'), look.driver === 'girl', 0, () => { look.driver = 'girl'; });
    if (human) for (const it of GARAGE.skin) cell(`<span class="dot" style="--c:${it.color}"></span>`, look.skin === it.id, it.cost, () => { look.skin = it.id; });
    for (const id of ANIMAL_IDS) cell(`<img alt="" src="${thumb(id)}">`, look.driver === id, 0, () => { look.driver = id; });
  }
  if (gTab === 'pilot') {
    const met = metAnimals();
    cell(`<span class="none">${u.pilotNone}</span>`, !look.pilot, 0, () => { look.pilot = ''; });
    if (!met.length) { const e = document.createElement('div'); e.className = 'gempty'; e.textContent = u.pilotEmpty; box.appendChild(e); }
    for (const id of met) cell(`<img alt="" src="${thumb(id)}">`, look.pilot === id, 0, () => { look.pilot = id; });
  }
  // tiles as large as the panel allows; a long list scrolls at a comfortable size
  const n = box.children.length, W = box.clientWidth - 12, H = box.clientHeight - 14, gap = 10; let best = 0;
  for (let c = 1; c <= n; c++) best = Math.max(best, Math.min((W - gap * (c - 1)) / c, (H - gap * (Math.ceil(n / c) - 1)) / Math.ceil(n / c), 170));
  if (best < 68) best = Math.min(104, (W - 2 * gap) / 3);
  box.style.setProperty('--cell', Math.floor(best) + 'px');
}
$('garagebtn').addEventListener('click', () => openGarage('title'));
$('gclose').addEventListener('click', closeGarage);
// garage camera: circle slowly around the kart, which stays in the free half of the screen next to the panel
// the trail picked in the garage: a few sparks behind the kart while it moves (and slowly in the garage, as a preview)
let trailT = 0;
function kartTrail(dt, moving) {
  const tr = GARAGE.trail.find(x => x.id === Store.data.look.trail);
  if (!tr || !tr.cols) return;
  trailT += dt;
  const every = moving ? 0.06 : 0.22;
  if (trailT < every) return;
  trailT = 0;
  const h = T.heading(S.u), p = kart.root.position;
  tmpV.set(p.x - Math.sin(h) * 1.7 + (Math.random() - 0.5) * 0.8, p.y + 0.5, p.z - Math.cos(h) * 1.7 + (Math.random() - 0.5) * 0.8);
  confetti.burst(tmpV, 1, 1.6, tr.cols, 0.3);
}
function garageCamera(dt) {
  const c = kart.root.position, a = 0.9 + Math.sin(S.modeT * 0.35) * 0.9, far = camera.aspect < 1.6 ? 12.2 : 10.5; // tablets: further away, so the whole kart fits beside the panel
  const tp = new THREE.Vector3(c.x + Math.sin(T.heading(S.u) + a) * far, 4.6, c.z + Math.cos(T.heading(S.u) + a) * far);
  const look = new THREE.Vector3(c.x, 1.8, c.z);
  const fwd = new THREE.Vector3().subVectors(look, tp).normalize(), right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
  const shift = far > 11 ? far * 0.554 * camera.aspect * 0.5 : 3.6 * Math.min(1.3, camera.aspect / 1.8);
  look.addScaledVector(right, -shift); tp.addScaledVector(right, -shift);
  camPos.x = damp(camPos.x, tp.x, 3, dt); camPos.y = damp(camPos.y, tp.y, 3, dt); camPos.z = damp(camPos.z, tp.z, 3, dt);
  camLook.x = damp(camLook.x, look.x, 4, dt); camLook.y = damp(camLook.y, look.y, 4, dt); camLook.z = damp(camLook.z, look.z, 4, dt);
  camera.position.copy(camPos); camera.lookAt(camLook);
}
$('play').addEventListener('click', async () => {
  Sound.init(); Sound.click(); haptic('tick');
  if (set().tilt && !Tilt.enabled) { await Tilt.enable(); applySettings(); }
  // nothing played yet: straight into the first letter (a child who cannot read gets no menu to solve first)
  if (Store.learnStars() === 0 && !tutSeen()) { mapTab = (trackLang() === 'en' ? 'en' : '') + 'letter'; return startLevel('letter', 0, trackLang()); }
  toHub();
});

// ---------- HUD buttons ----------
$('target').addEventListener('pointerdown', e => {
  e.stopPropagation(); const C = cur();
  if (isCall()) { race.again(); return pingChip(); }
  // letter race: the letter's name only (the owner: no animal word during the race; intro and celebration keep it)
  Voice.say(S.kind === 'letter' ? C.name : S.kind === 'word' ? [C.say, nextLetter().name] : isHaraka() ? HLINES.spell(sylAt(0)) : C.say);
  if (isHaraka() && S.recall && !S.chipBusy) { const x = sylAt(0); setChip(x.ch, x.color); clearTimeout(S.chipT); S.chipT = setTimeout(() => { if (S.mode === 'drive') chipShowsTarget(); }, 2200); }
  // in recall rounds a tap shows the letter again for a moment
  if (S.kind === 'letter' && S.recall && !S.chipBusy) { setChip(C.ch, 'var(--pink)'); clearTimeout(S.chipT); S.chipT = setTimeout(() => { if (S.mode === 'drive') chipShowsTarget(); }, 2200); }
  pingChip();
});
$('pausebtn').addEventListener('click', () => setPaused(true));
$('presume').addEventListener('click', () => { Sound.click(); setPaused(false); });
$('prestart').addEventListener('click', () => { Sound.click(); S.paused = false; $('pause').classList.add('hidden'); Sound.resume(); startLevel(S.kind, S.index); });
$('pmap').addEventListener('click', () => { Sound.click(); S.paused = false; Sound.resume(); toMap(); });
$('chome').addEventListener('click', () => { Sound.click(); toMap(); });
$('chear').addEventListener('click', () => { Sound.click(); S.happyT = 2.5; if (isCall()) return race.tell(); const C = cur(); Voice.say(S.kind === 'letter' ? [C.name, TR.lines.sound(C)] : S.kind === 'word' ? [TR.lines.wordBlend(C)] : isHaraka() ? [HLINES.chant(S.index)] : [C.say]); });
$('cagain').addEventListener('click', () => { Sound.click(); startLevel(S.kind, S.index); });
$('cnext').addEventListener('click', () => {
  Sound.click();
  const list = isCall() ? callLevels(TR.lang) : S.kind === 'letter' || isHaraka() ? TR.letters : S.kind === 'word' ? TR.words : TR.numbers;
  // a harakat level only opens after its plain letter: otherwise back to the map
  if (isHaraka() && !Store.unlocked('haraka', S.index + 1)) return toMap();
  if (S.index + 1 < list.length) startLevel(S.kind, S.index + 1); else toMap();
});
function setPaused(p) {
  if (!['drive', 'intro', 'arrive'].includes(S.mode)) return;
  if (p === S.paused) return;
  S.paused = p;
  $('pause').classList.toggle('hidden', !p);
  if (isCall()) { if (p) race.pause(); else race.resume(); }
  if (p) { Voice.stop(); releaseTouch(); Sound.engineHum(0, false); }
  else {
    Sound.resume(); if (Tilt.enabled) Tilt.calibrate(); last = performance.now();
    // the intro was cut by the pause: say it again so the child hears which letter to find
    if (S.mode === 'intro' && !S.introDone) sayIntro();
    // recall rounds and words hide the letter: ask again so the child knows what to find
    else if (S.mode === 'drive' && (S.recall || isWord()) && S.collected < S.need) Voice.say(findLine(isWord() ? nextLetter() : isHaraka() ? sylAt(0) : cur()));
  }
}
// Android back button: pause a level instead of closing the app; step back from other screens
function onBack() {
  if (!$('pgate').classList.contains('hidden')) { clearInterval(Gate.timer); $('pgate').classList.add('hidden'); return; }
  if (!$('sleep').classList.contains('hidden')) return;
  if (!$('pgate').classList.contains('hidden')) { clearInterval(Gate.timer); $('pgate').classList.add('hidden'); return; }
  if (!$('askgu').classList.contains('hidden')) { $('askgu').classList.add('hidden'); return; }
  if (!$('settings').classList.contains('hidden')) { $('settings').classList.add('hidden'); if (S.mode === 'hub') renderHub(); else if (S.mode === 'map') renderMap(); return; }
  if (['drive', 'intro', 'arrive'].includes(S.mode)) { if (!S.paused) setPaused(true); return; }
  if (!$('paywall').classList.contains('hidden')) { closePaywall(); return; }
  if (S.mode === 'celebrate' || S.mode === 'br' || S.mode === 'nt' || BOARD_SCREENS.includes(S.mode)) { toMap(); return; }
  if (S.mode === 'garage') { closeGarage(); return; }
  if (S.mode === 'zoo') { openStickers(); return; }
  if (S.mode === 'map' || S.mode === 'stickers') { toHub(); return; }
  if (S.mode === 'hub') { toTitle(); return; }
  if (S.mode === 'title') exitApp();
}

// ---------- parent settings (long-press the gear) ----------
{
  const gear = $('gear'); let timer = null;
  const cancel = () => { clearTimeout(timer); timer = null; gear.classList.remove('holding'); };
  gear.addEventListener('pointerdown', e => {
    e.preventDefault(); Sound.init(); gear.classList.add('holding', 'hint');
    timer = setTimeout(() => { cancel(); gear.classList.remove('hint'); openGate(); }, 1200);
    setTimeout(() => gear.classList.remove('hint'), 2200);
  });
  for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) gear.addEventListener(ev, cancel);
}
// parent gate: a sum for an adult («١٣ × ٧»: beyond the tables this game teaches), typed on a number pad.
// Three wrong answers lock the gate for 30 seconds, so it cannot be guessed.
const Gate = { fails: 0, until: 0, timer: null, ans: 0 };
function openGate(onPass = openSettings) {
  Sound.click();
  const u = ui(), D = u.gateDigit, pad = $('pgpad'), inp = $('pgin'); let typed = '';
  const close = () => { clearInterval(Gate.timer); $('pgate').classList.add('hidden'); };
  const ask = () => {
    const a = 12 + ((Math.random() * 8) | 0), b = 3 + ((Math.random() * 7) | 0);
    Gate.ans = a * b; typed = ''; inp.textContent = '';
    $('pgq').textContent = u.gate(D(a), D(b)); pad.classList.remove('off');
  };
  const wait = () => {
    clearInterval(Gate.timer); pad.classList.add('off'); inp.textContent = '';
    const tick = () => { const s = Math.ceil((Gate.until - Date.now()) / 1000); if (s <= 0) { clearInterval(Gate.timer); Gate.fails = 0; ask(); } else $('pgq').textContent = u.gateWait(D(s)); };
    Gate.timer = setInterval(tick, 500); tick();
  };
  pad.innerHTML = '';
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓']) {
    const k = document.createElement('button'); k.className = 'cbtn pgk ' + (n === '✓' ? 'green' : n === '⌫' ? 'pink' : 'blue'); k.textContent = typeof n === 'number' ? D(n) : n === '⌫' ? '←' : n; k.dataset.k = n;
    k.addEventListener('click', () => {
      if (Date.now() < Gate.until) return;
      Sound.click();
      if (n === '⌫') typed = typed.slice(0, -1);
      else if (n !== '✓') { if (typed.length < 3) typed += n; }
      else if (typed && +typed === Gate.ans) { Gate.fails = 0; close(); onPass(); return; }
      else { Sound.lock(); if (++Gate.fails >= 3) { Gate.until = Date.now() + 30000; wait(); return; } ask(); }
      inp.textContent = [...typed].map(c => D(+c)).join('');
    });
    pad.appendChild(k);
  }
  if (Date.now() < Gate.until) wait(); else ask();
  $('pgate').classList.remove('hidden');
}
// a locked level: the child sees «ask a grown-up» with no price; the offer comes after the gate
function askGrownup() {
  const u = ui();
  $('agtitle').textContent = u.askGrown; $('agbtn').textContent = '🔒 ' + u.askBtn; $('askgu').dir = u.dir;
  $('askgu').classList.remove('hidden');
}
$('agclose').addEventListener('click', () => { Sound.click(); $('askgu').classList.add('hidden'); });
$('agbtn').addEventListener('click', () => { $('askgu').classList.add('hidden'); openGate(() => openPaywall(true)); });
// ---------- full-game unlock (parents) ----------
function openPaywall(fromSettings) {
  const u = ui(), full = Purchase.isFull();
  $('pwtitle').textContent = full ? u.pwOwned : u.pwTitle;
  const mailPaid = ['ar', 'en'].reduce((n, l) => n + TRACKS[l].letters.filter((_, i) => i >= FREE_WORDS && mailPlayable(l, i)).length + mathLevels('add').length + mathLevels('sub').length + callLevels(l).length - 3 * FREE_WORDS, 0)
    + VOWEL_KINDS.filter(k => MADD_ENABLED || (k !== 'madd' && k !== 'train')).length * (VOWEL_LEVELS - FREE_WORDS) + (MUL_ENABLED ? 2 * (MUL_LEVELS.length - FREE_WORDS) : 0);
  $('pwbody').textContent = u.pwBody(TRACKS.ar.words.length + TRACKS.en.words.length - 2 * FREE_WORDS, HARAKA_ENABLED ? TRACKS.ar.letters.length - FREE_WORDS : 0, mailPaid);
  $('pwfree').textContent = u.pwFree; $('pwparents').textContent = '🔒 ' + u.pwParents;
  $('pwbuy').textContent = u.pwBuy(Purchase.price); $('pwbuy').classList.toggle('hidden', full);
  $('pwrestore').textContent = u.pwRestore; $('pwrestore').classList.toggle('hidden', full);
  $('pwmsg').textContent = '';
  $('paywall').dataset.gated = fromSettings ? '1' : '';
  $('paywall').dir = u.dir;
  $('paywall').classList.remove('hidden');
}
function closePaywall() { $('paywall').classList.add('hidden'); if (S.mode === 'map') renderMap(); }
// every store action passes the parent gate first (unless the parent already passed it to reach settings)
const gated = fn => () => { Sound.click(); if ($('paywall').dataset.gated) fn(); else openGate(fn); };
async function storeAction(kind) {
  const u = ui(), msg = $('pwmsg');
  msg.textContent = '…';
  const r = kind === 'buy' ? await Purchase.buy() : await Purchase.restore();
  if (r === 'busy') return; // a second tap while the store is still answering
  msg.textContent = { ok: u.pwOk, pending: u.pwPending, cancel: u.pwCancel, none: u.pwNone, unavailable: u.pwWeb, error: u.pwFail }[r] || u.pwFail;
  if (r === 'ok') { Sound.fanfare(); $('pwbuy').classList.add('hidden'); $('pwrestore').classList.add('hidden'); $('pwtitle').textContent = u.pwOwned; }
}
$('pwbuy').addEventListener('click', gated(() => storeAction('buy')));
$('pwrestore').addEventListener('click', gated(() => storeAction('restore')));
$('pwclose').addEventListener('click', () => { Sound.click(); closePaywall(); });
$('spw').addEventListener('click', () => { Sound.click(); $('settings').classList.add('hidden'); openPaywall(true); });
$('pgclose').addEventListener('click', () => { Sound.click(); clearInterval(Gate.timer); $('pgate').classList.add('hidden'); });
// a test build (everything open) says so on every screen, so it cannot be mistaken for a store build
if (window.LK_TEST_UNLOCK) { const t = document.createElement('div'); t.id = 'testbadge'; t.textContent = 'TEST'; document.body.appendChild(t); }
const OPTS = ['sfx', 'music', 'voice', 'haptics', 'hint', 'tilt', 'flip', 'speed', 'voiceRate', 'voiceName', 'calm', 'bigText', 'captions', 'timer'];
$('slpar').addEventListener('click', () => openGate(wakeUp));
// a short sample in the track the child is learning
const voiceSample = () => (TR.lang === 'en' ? ['Letter A', TR.lines.sound(TR.letters[0])] : [TR.letters[0].name, TR.letters[0].say]);
function openSettings() {
  Sound.click();
  const grid = $('sgrid'); grid.innerHTML = '';
  for (const k of OPTS) {
    const label = ui().opts[k];
    if ((k === 'tilt' || k === 'flip') && !Tilt.supported) continue;
    const row = document.createElement('div'); row.className = 'opt';
    row.innerHTML = `<span>${label}</span>`;
    if (k === 'speed' || k === 'voiceRate' || k === 'timer') {
      const seg = document.createElement('div'); seg.className = 'seg';
      if (k === 'timer') row.classList.add('wide');
      for (const [v, t] of k === 'timer' ? [[0, ui().timerOff], [10, ui().gateDigit(10)], [20, ui().gateDigit(20)], [30, ui().gateDigit(30)]] : [['slow', ui().slow], ['normal', ui().normal]]) { const b = document.createElement('button'); b.textContent = t; b.classList.toggle('on', set()[k] === v); b.addEventListener('click', () => { set()[k] = v; Store.save(); applySettings(); [...seg.children].forEach(x => x.classList.toggle('on', x === b)); Sound.click(); if (k === 'voiceRate') Voice.say(voiceSample()); }); seg.appendChild(b); }
      row.appendChild(seg);
    } else if (k === 'voiceName') {
      const names = Voice.voices();
      if (Voice.clipCount > 0 || names.length < 2) continue;
      const sel = document.createElement('select'); sel.className = 'vsel';
      for (const n of names) { const o = document.createElement('option'); o.value = n; o.textContent = n.replace(/^Microsoft |^Google /, '').slice(0, 34); o.selected = n === Voice.current(); sel.appendChild(o); }
      sel.addEventListener('change', () => { set().voiceName = sel.value; Store.save(); Voice.setVoice(sel.value); Voice.say(voiceSample()); });
      row.appendChild(sel); row.classList.add('wide');
    } else {
      const tg = document.createElement('div'); tg.className = 'tg' + (set()[k] ? ' on' : '');
      row.addEventListener('click', async () => {
        set()[k] = !set()[k];
        if (k === 'tilt') { if (set().tilt) { const ok = await Tilt.enable(); if (!ok) set().tilt = false; } else Tilt.disable(); }
        tg.classList.toggle('on', set()[k]); Store.save(); applySettings(); Sound.click();
        if (k === 'haptics' && set().haptics) haptic('tick');
      });
      row.appendChild(tg);
    }
    grid.appendChild(row);
  }
  voiceStatus();
  $('sreset').textContent = ui().reset; $('sreset').dataset.armed = '';
  $('sunlock').textContent = unlockText(); $('srep').textContent = '📊 ' + ui().rep.btn;
  $('spw').textContent = Purchase.isFull() ? ui().pwOwned : '⭐ ' + ui().pwTitle;
  $('settings').classList.remove('hidden');
}
// ---------- parents' report (behind the gate, from the settings): stars per world, and what to practise ----------
// Everything comes from the save on the device: nothing is sent anywhere.
function openReport() {
  const u = ui(), R = u.rep, sumA = a => a.reduce((x, y) => x + (y || 0), 0);
  const count = (k, lang) => (k === 'mailbox' ? Store.prog(k, lang).filter((_, i) => mailPlayable(lang, i)).length : Store.prog(k, lang).length);
  let html = '';
  for (const lang of ['ar', 'en']) {
    const tr = TRACKS[lang];
    const rows = WORLDS.map(w => { const ms = worldModes(w, lang); return { w, got: ms.reduce((n, k) => n + sumA(Store.prog(k, lang)), 0), done: ms.reduce((n, k) => n + Store.prog(k, lang).filter(x => x > 0).length, 0), tot: ms.reduce((n, k) => n + count(k, lang), 0) }; });
    if (lang !== trackLang() && !rows.some(r => r.got)) continue;
    html += `<h3>${R.track[lang]}</h3>` + rows.map(r => `<div class="rrow"><span>${u.worlds[r.w]}</span><div class="rbar"><i style="width:${Math.round(100 * r.done / Math.max(1, r.tot))}%"></i></div><b dir="ltr">${r.done}/${r.tot}</b><em>${ICON.star}${r.got}</em></div>`).join('');
    const weak = Store.weakLetters(lang);
    html += `<h4>${R.letters}</h4>` + (weak.length ? '<div class="rchips">' + weak.map(x => `<button data-rl="${lang}:${x.i}">${tr.letters[x.i].ch}<small dir="ltr">×${x.n}</small></button>`).join('') + '</div>' : `<p class="rnone">${R.none}</p>`);
  }
  const facts = Store.trickyFacts(5), D = TRACKS[trackLang()].digits;
  html += `<h3>${u.modes.mul}</h3><h4>${R.facts}</h4>` + (facts.length ? `<div class="rchips" dir="${trackLang() === 'en' ? 'ltr' : 'rtl'}">` + facts.map(f => `<span>${D(f.g)} × ${D(f.s)}</span>`).join('') + `</div><button id="repprac" class="cbtn green">🎯 ${R.practise}</button>` : `<p class="rnone">${R.none}</p>`);
  html += `<p class="rnote">🔒 ${R.note}</p>`;
  $('reptitle').textContent = R.title; $('repbody').innerHTML = html; $('repbody').dir = u.dir;
  $('report').classList.remove('hidden'); $('repbody').scrollTop = 0;
}
$('srep').addEventListener('click', () => { Sound.click(); openReport(); });
$('repclose').addEventListener('click', () => { Sound.click(); $('report').classList.add('hidden'); });
$('repbody').addEventListener('click', e => {
  const l = e.target.closest('[data-rl]'), pr = e.target.closest('#repprac');
  if (!l && !pr) return;
  Sound.click(); $('report').classList.add('hidden'); $('settings').classList.add('hidden');
  if (l) { const [lang, i] = l.dataset.rl.split(':'); startLevel('letter', +i, lang); return; }
  TR = TRACKS[trackLang()]; S.lang = TR.lang; S.practice = -1; S.practiceMix = true;
  startMul(-1, -1, true);
});
function voiceStatus() {
  const v = Voice.available;
  const u = ui();
  $('vstat').textContent = Voice.clipCount > 0 ? u.vClips(Voice.clipCount)
    : v === true ? u.vOk(Voice.current() || '')
    : v === false ? (isNativeApp ? u.vNoneApp : u.vNoneWeb)
    : u.vUnknown;
  $('vinstall').classList.toggle('hidden', !(v === false && /android/i.test(navigator.userAgent)));
}
$('sclose').addEventListener('click', () => { Sound.click(); $('settings').classList.add('hidden'); if (S.mode === 'hub') renderHub(); else if (S.mode === 'map') renderMap(); });
$('vtest').addEventListener('click', () => { Voice.enabled = true; Voice.say(voiceSample()).then(() => { Voice.enabled = set().voice; }); });
$('vinstall').addEventListener('click', () => Voice.openInstall());
$('sunlock').addEventListener('click', () => { Store.data.unlockAll = !Store.data.unlockAll; Store.save(); Sound.click(); $('sunlock').textContent = unlockText(); });
$('sreset').addEventListener('click', () => {
  const b = $('sreset');
  if (!b.dataset.armed) {
    b.dataset.armed = '1'; b.textContent = ui().resetConfirm;
    clearTimeout(b._t); b._t = setTimeout(() => { if (b.dataset.armed) { b.dataset.armed = ''; b.textContent = ui().reset; } }, 3000);
    return;
  }
  clearTimeout(b._t);
  Store.reset(); setKart(); b.dataset.armed = ''; b.textContent = ui().resetDone; Sound.lock();
  $('sunlock').textContent = unlockText();
});

// ---------- main loop ----------
let last = performance.now();
const tmp3 = new THREE.Vector3();
// automatic quality: if the phone struggles, lower resolution first, then switch off shadows
// the level is remembered, so a slow phone does not start every session with seconds of stutter;
// a phone with little memory starts at the lower resolution
const Q = { level: 0, acc: 0, n: 0 };
function setQuality(l) {
  Q.level = l;
  if (l >= 1) { renderer.setPixelRatio(1); resize(); }
  if (l >= 2) sun.castShadow = false;
}
try { setQuality(Math.max(+(localStorage.getItem('lk-quality') || 0) || 0, navigator.deviceMemory && navigator.deviceMemory <= 2 ? 1 : 0)); } catch (e) {}
function adaptQuality(rawDt) {
  if (S.noAdapt || S.mode !== 'drive' || Q.level >= 2) return;
  Q.acc += rawDt; Q.n++;
  if (Q.acc < 4) return;
  const fps = Q.n / Q.acc; Q.acc = 0; Q.n = 0;
  if (fps < 38) {
    setQuality(Q.level + 1);
    try { localStorage.setItem('lk-quality', Q.level); } catch (e) {}
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  const rawDt = (now - last) / 1000;
  let dt = Math.min(0.05, rawDt) * (S.timeScale || 1); last = now;
  if (!S.paused) adaptQuality(Math.min(rawDt, 0.5));
  playTick(Math.min(rawDt, 0.5));
  if (S.mode === 'zoo') { S.t += dt; zoo.frame(dt); return; }
  if (S.mode === 'br') { S.t += dt; bridge.frame(dt); return; }
  if (S.mode === 'nt') { S.t += dt; ntrain.frame(dt); return; }
  if (['map', 'stickers', 'boot', ...BOARD_SCREENS].includes(S.mode)) return; // plain HTML screens: no 3D work, saves battery
  if (S.paused) { if (!pauseDrawn) { renderer.render(scene, camera); pauseDrawn = true; } return; }
  pauseDrawn = false;
  S.t += dt; S.modeT += dt;
  const C = !['title', 'hub', ...BOARD_SCREENS].includes(S.mode) ? cur() : null;

  if (['title', 'hub', ...BOARD_SCREENS].includes(S.mode)) {
    menuCamera(dt); syncKart(dt); if (S.mode === 'title') kart.root.rotation.y += menuSide() * (camera.aspect > 1.5 ? 0.68 : 0.42); followSun(kart.root.position);
  } else if (S.mode === 'garage') {
    garageCamera(dt); syncKart(dt); followSun(kart.root.position); kartTrail(dt, false);
  } else if (S.mode === 'intro') {
    // swoop from above down behind the kart
    const k = Math.min(1, S.modeT / 2.6), e = k * k * (3 - 2 * k);
    const tp = new THREE.Vector3(), tl = new THREE.Vector3(); S.camH = T.heading(S.u); chaseTargets(tp, tl);
    const p = T.pos(S.u, 0);
    const high = new THREE.Vector3(p.x + Math.sin(S.camH) * 30, 34, p.z + Math.cos(S.camH) * 30);
    camera.position.lerpVectors(high, tp, e); camPos.copy(camera.position);
    camLook.lerpVectors(p, tl, e); camera.lookAt(camLook);
    syncKart(dt); followSun(p); if (isCall()) race.warm();
    // the kart waits for the whole intro line; the time cap is only for a voice that never reports its end
    if (S.modeT > 2.6 && (S.introDone || (S.modeT > 6 && !Voice.busy) || S.modeT > 15)) {
      $('intro').classList.add('out'); setTimeout(() => { if (S.mode !== 'intro') $('intro').classList.add('hidden'); }, 500);
      S.mode = 'drive'; S.modeT = 0; Sound.startMusic(); haptic('go');
      if (S.need === 0) spawnGate();
    }
  } else if (S.mode === 'drive') {
    driveKart(dt, true, isCall() ? race.speed(baseSpeed()) : baseSpeed());
    tutStep(dt);
    if (isCall()) race.frame(dt);
    else if (!S.arch && S.collected < S.need) { while (T.delta(S.u, S.nextU) < 170) spawnAhead(); }
    const quiz = S.kind === 'number' && S.need > 0 && S.quiz !== 'done';
    if (quiz && S.quiz === 'ask' && !S.pickups.some(q => q.kind === 'digit' && !q.dead && q.pop == null)) spawnDigitRow();
    if (!S.arch && S.collected >= S.need && !quiz) spawnGate();
    updatePickups(dt);
    syncKart(dt); updateChase(dt); followSun(kart.root.position);
    if (S.speed > 4) kartTrail(dt, true);
    Sound.engineHum(S.speed, true);
    if (S.arch && T.delta(S.u, S.archU) < 0 && T.delta(S.u, S.archU) > -20) {
      S.mode = 'arrive'; S.modeT = 0; buildStage(); Sound.fanfare(); confetti.burst(T.pos(S.archU, 0).setY(10), 60, 12);
      $('hud').classList.add('hidden');
    }
  } else if (S.mode === 'arrive') {
    const rem = T.delta(S.u, S.stageU);
    const tgt = rem > 0 ? Math.min(baseSpeed(), Math.sqrt(2 * 10 * rem)) : 0;
    S.speed = Math.min(S.speed, tgt + 0.5);
    driveKart(dt, false, tgt);
    S.d = damp(S.d, 0, 2, dt);
    if (rem <= 0.3) { S.speed = 0; }
    updatePickups(dt);
    syncKart(dt); followSun(S.stageC);
    Sound.engineHum(S.speed, S.speed > 1);
    if (S.modeT < 1.2) updateChase(dt); else celebrateCamera(dt);
    if (S.modeT > 2.4) { Sound.engineHum(0, false); celebrate(); }
  } else if (S.mode === 'celebrate') {
    celebrateCamera(dt); syncKart(dt); followSun(S.stageC);
    updateCounting(dt);
    if (S.happyT > 0) S.happyT -= dt;
  }
  if (S.mode !== 'drive' && S.mode !== 'arrive') Sound.engineHum(0, false);

  // animals: animate the ones near the camera
  const cp = camera.position;
  // outlines are thinner than a pixel far away: skip them there
  for (const m of ZOO.lines) { const s = m.geometry.boundingSphere; m.visible = s.center.distanceTo(cp) - s.radius < (S.mode === 'title' ? 30 : 100); }
  for (const h of S.slotHabs) if (h && h.group.visible) {
    const dist = h.group.position.distanceTo(cp), near = dist < 130, line = dist < 100, rise = clamp(((S.mode === 'title' ? 55 : FAR_HAB) - dist) / 25, 0, 1);
    // beyond FAR_HAB an enclosure is not drawn; it grows out of the grass on the way in, a few pixels tall, so nothing pops
    if (h.rise !== rise) { if (!h.rise !== !rise) { for (const o of h.group.children) o.visible = rise > 0; h.line = null; } h.rise = rise; h.group.scale.y = Math.max(rise, 0.01); }
    if (h.line !== line) { h.line = line; h.group.traverse(o => { if (o.userData.ink) o.visible = line; }); }
    for (const a of h.animals) { a.root.visible = near; if (near) a.update(S.t, 'idle', dt); }
  }
  if (S.stage) {
    for (const a of S.stage.animals) a.update(S.t, S.happyT > 0 ? 'happy' : 'idle', dt);
    for (const it of S.stage.items) if (it.apple && it.root.visible) { it.apple.rotation.y += dt * (S.happyT > 0 ? 4 : 0.8); it.apple.position.y = S.happyT > 0 ? Math.abs(Math.sin(S.t * 6 + it.ph)) * 0.8 : 0; }
  }
  if (kart.cheerT > 0 && (kart.pilotAnimal || kart.driverAnimal)) kart.cheerT -= dt;
  const mood = kart.cheerT > 0 || S.mode === 'garage' && Math.sin(S.t * 0.8) > 0.6 ? 'happy' : 'idle';
  if (kart.pilotAnimal) kart.pilotAnimal.update(S.t, mood, dt);
  if (kart.driverAnimal) kart.driverAnimal.update(S.t, mood, dt);
  if (S.arch) S.arch.sign.rotation.y = Math.sin(S.t * 2) * 0.12;
  ZOO.clouds.rotation.y += dt * 0.004; if (ZOO.air) ZOO.air.frame(dt, !calmOn() && Q.level < 1);
  parade.frame(dt); confetti.update(dt);
  renderer.render(scene, camera);
}

// ---------- boot ----------
async function boot() {
  await loadFonts();
  await preloadModels();
  await Store.load();
  T = buildTrack();
  ZOO = buildZoo(scene, T);
  confetti = new Confetti(scene);
  setKart();
  applySettings();
  applyUiLang();
  set().track = set().uiLang === 'en' ? 'en' : 'ar'; // one language for menus and track
  if (set().track === 'en') mapTab = 'enletter';
  Voice.init(set().voiceName);
  Purchase.onChange = () => { if (S.mode === 'hub') renderHub(); else if (S.mode === 'map') renderMap(); };
  Purchase.init();
  initPlatform({
    onBack,
    onBackground: () => {
      Voice.stop(); releaseTouch();
      if (['drive', 'intro', 'arrive'].includes(S.mode)) setPaused(true);
      Sound.suspend();
    }
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.mode !== 'boot' && !S.paused) Sound.resume(); });
  toTitle();
  $('loading').classList.add('hidden');
  requestAnimationFrame(frame);
  setTimeout(() => { S.warm = warmWorlds(renderer, camera, scene); }, 1500);
  // test hook (headless checks)
  window.__lk = { bridge, ntrain, worldTheme, bubblesKept, zoo, openZoo, parade, race, finish, buildStage, get ZOO() { return ZOO; }, kartRef: () => kart, callLevels, openReport, openPractice, Gate, askGrownup, Sound, HARAKA_ENABLED, SYLLABLES, HLINES, sylAt, bubbleTexture, thumb, Purchase, openPaywall,  keys, touch, S, T, startLevel, toMap, toHub, renderHub, openStickers, playState, sleepCheck, applySettings, get rv() { return RV; }, reviewTap, toTitle, mailTap, addTap, get mail() { return M; }, get add() { return A; }, get vg() { return vowelState(); }, get mg() { return mulState(); }, mulAnswer, vowelAnswer, startVowel, introState, hitPickup, Store, Voice, cur, celebrate, scene, camera, renderer, setPaused, openSettings, openGate, onBack, openGarage, closeGarage, setKart, metAnimals, TRACKS, get TR() { return TR; } };
}
boot();
