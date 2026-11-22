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
// LK_TEST_UNLOCK=1 makes a test build with the whole game open (full game + every level). Never for a store build:
// the release workflows do not set it.
const unlock = process.env.LK_TEST_UNLOCK === '1';
if (unlock) console.log('*** TEST BUILD: everything unlocked (LK_TEST_UNLOCK=1), not for the stores ***');
const html = fs.readFileSync('template.html', 'utf8').replace('<script>/*GAME*/</script>', () => '<script>window.LK_CLIPS=' + JSON.stringify(clips) + ';' + (unlock ? 'window.LK_TEST_UNLOCK=true;' : '') + '</script>\n<script>' + js + '</script>');
fs.writeFileSync('www/index.html', html);
fs.unlinkSync('www/game.js');
console.log('www/index.html', (html.length / 1024).toFixed(0) + ' KB', '| voice clips:', Object.keys(clips).length, '(' + (bytes / 1048576).toFixed(1) + ' MB in www/voice)');
