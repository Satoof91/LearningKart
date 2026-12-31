// A web copy of the game for the owner to try on a phone, before anything goes near the stores:
//   LK_TEST_UNLOCK=1 node build.js && node tools/web-trial.js <out folder>
// index.html plus three voice packs: 1,400 small clips are too many files to publish, so they travel packed and the game
// starts before they have all arrived. The game itself is unchanged; only `Audio` learns to read the packs.
const fs = require('fs'), path = require('path');
const out = process.argv[2]; if (!out) throw new Error('usage: node tools/web-trial.js <out folder>');
fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
const dir = path.join('www', 'voice'), files = fs.readdirSync(dir), first = f => /^(num|ntrain|home|math|why|praise|en-praise|bridge)/.test(f), N = 3;
const order = [...files.filter(first), ...files.filter(f => !first(f))], packs = Array.from({ length: N }, () => ({}));
let n = 0; const total = files.reduce((q, f) => q + fs.statSync(path.join(dir, f)).size, 0);
for (const f of order) { const b = fs.readFileSync(path.join(dir, f)); packs[Math.min(N - 1, Math.floor(n / total * N))]['voice/' + encodeURIComponent(f)] = b.toString('base64'); n += b.length; }
packs.forEach((p, i) => fs.writeFileSync(path.join(out, `voice${i + 1}.json`), JSON.stringify(p)));
const boot = `<script>{const P={},got=[];let load=Promise.resolve();for(let i=1;i<=${N};i++){load=load.then(()=>fetch('voice'+i+'.json')).then(r=>r.json()).then(j=>{Object.assign(P,j);got[i]=1}).catch(()=>{});got.push(0)}
const A=window.Audio;window.LK_PACKS=()=>Object.keys(P).length;window.Audio=function(src){const b=P[src];if(!b)return new A(src);const u=URL.createObjectURL(new Blob([Uint8Array.from(atob(b),c=>c.charCodeAt(0))],{type:'audio/mpeg'})),a=new A(u);const off=()=>URL.revokeObjectURL(u);a.addEventListener('ended',off);a.addEventListener('error',off);return a}}</script>`;
let html = fs.readFileSync('www/index.html', 'utf8');
const meta = '<meta name="claude:search" content="Playable web copy of the LearningKart kids game, for trying new maths levels: a kart pulls a wagon with ten seats and the child seats passengers to make ten. Colourful cartoon racing look, Arabic and English.">';
html = html.replace(/<\/title>/, t => t + meta).replace('<script>window.LK_CLIPS', s => boot + s);
fs.writeFileSync(path.join(out, 'index.html'), html);
for (const f of fs.readdirSync(out)) console.log(f, (fs.statSync(path.join(out, f)).size / 1048576).toFixed(1) + ' MB');
