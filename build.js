// Bundles src/main.js (three.js + Capacitor plugins) and inlines it into www/index.html.
// Voice clips in assets/voice/<id>.mp3 are copied to www/voice/ (still fully offline, shipped inside the app)
// and loaded by file name, so index.html stays small and starts fast.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
fs.mkdirSync('www', { recursive: true });
execSync('npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --loader:.woff2=dataurl --outfile=www/game.js', { stdio: 'inherit' });
const js = fs.readFileSync('www/game.js', 'utf8').replace(/<\/script/gi, '<\\/script');
const clips = {};
const vdir = path.join('assets', 'voice'), vout = path.join('www', 'voice');
fs.rmSync(vout, { recursive: true, force: true }); fs.mkdirSync(vout, { recursive: true });
let bytes = 0;
if (fs.existsSync(vdir)) for (const f of fs.readdirSync(vdir)) {
  const m = f.match(/^(.+)\.(mp3|m4a|ogg|wav)$/i); if (!m) continue;
  fs.copyFileSync(path.join(vdir, f), path.join(vout, f)); bytes += fs.statSync(path.join(vout, f)).size;
  clips[m[1]] = 'voice/' + encodeURIComponent(f);
}
// Animal models (assets/models/<animal id>.lkm + .webp, made in Blender, see tools/models/toon/) and animal calls
// (assets/sfx/animals/<animal id>.mp3) are small, so they are inlined as base64: the game stays one offline file
// that also works from file:// (tests), and the calls decode straight into Web Audio (sound switch + ducking).
function inline(dir, re) {
  const out = {}; let n = 0;
  if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir).sort()) {
    const m = f.match(re); if (!m) continue;
    const b = fs.readFileSync(path.join(dir, f)); n += b.length; out[m[1]] = b.toString('base64');
  }
  return [out, n];
}
const [models, modelBytes] = inline(path.join('assets', 'models'), /^([a-z]+)\.lkm$/);
const [modelTex, texBytes] = inline(path.join('assets', 'models'), /^([a-z]+)\.webp$/);
const [calls, callBytes] = inline(path.join('assets', 'sfx', 'animals'), /^([a-z]+)\.mp3$/);
// LK_TEST_UNLOCK=1 makes a test build with the whole game open (full game + every level). Never for a store build:
// the release workflows do not set it.
const unlock = process.env.LK_TEST_UNLOCK === '1';
if (unlock) console.log('*** TEST BUILD: everything unlocked (LK_TEST_UNLOCK=1), not for the stores ***');
const html = fs.readFileSync('template.html', 'utf8').replace('<script>/*GAME*/</script>', () => '<script>window.LK_CLIPS=' + JSON.stringify(clips) + ';' + (unlock ? 'window.LK_TEST_UNLOCK=true;' : '') + '</script>\n' +
  '<script>window.LK_MODELS=' + JSON.stringify(models) + ';window.LK_MODEL_TEX=' + JSON.stringify(modelTex) + ';window.LK_CALLS=' + JSON.stringify(calls) + ';</script>\n<script>' + js + '</script>');
fs.writeFileSync('www/index.html', html);
fs.unlinkSync('www/game.js');
console.log('www/index.html', (html.length / 1024).toFixed(0) + ' KB', '| voice clips:', Object.keys(clips).length, '(' + (bytes / 1048576).toFixed(1) + ' MB in www/voice)',
  '| animal models:', Object.keys(models).length, '(' + ((modelBytes + texBytes) / 1024).toFixed(0) + ' KB)', '| animal calls:', Object.keys(calls).length, '(' + (callBytes / 1024).toFixed(0) + ' KB)');
