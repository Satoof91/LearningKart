// Joins the hearing reports of the number train / bridge clips and builds the listening page.
//   node tools/voice-qa/mathgames_report.js page.html part1.json part2.json ...
// Writes mathgames-voice.json (one row per line of mathgames-lines.json; a clip not recorded yet has recorded: false).
const fs = require('fs'), path = require('path');
const [page, ...parts] = process.argv.slice(2), J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const out = path.join(__dirname, 'mathgames-voice.json'), voice = path.join(__dirname, '..', '..', 'assets', 'voice');
const seen = new Map([...(fs.existsSync(out) ? J(out) : []), ...parts.flatMap(J)].map(r => [r.id, r]));
const rows = J(path.join(__dirname, 'mathgames-lines.json')).map(l => {
  const r = seen.get(l.id), recorded = fs.existsSync(path.join(voice, l.id + '.mp3'));
  return { id: l.id, lang: l.lang || 'ar', text: l.text, recorded, heard: recorded && r ? r.heard : null, ok: !!(recorded && r && r.ok), seconds: recorded && r ? r.seconds : null };
});
fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n');
const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const dir = path.relative(path.dirname(path.resolve(page)), voice).split(path.sep).map(encodeURIComponent).join('/');
const table = lang => rows.filter(r => r.lang === lang).map(r => `<tr class="${r.ok ? '' : 'bad'}"><td>${r.recorded ? `<audio controls preload="none" src="${dir}/${r.id}.mp3"></audio>` : 'not recorded yet'}</td><td dir="${lang === 'ar' ? 'rtl' : 'ltr'}" lang="${lang}" class="t">${esc(r.text)}</td><td><small>${r.id}${r.recorded && !r.ok ? '<br>heard: ' + esc(r.heard) : ''}</small></td></tr>`).join('\n');
fs.writeFileSync(page, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Math game voices</title>
<style>body{font:16px system-ui;max-width:900px;margin:24px auto;padding:0 12px}table{width:100%;border-collapse:collapse}td{padding:6px;border-bottom:1px solid #ddd}.t{font-size:20px}.bad{background:#fff3d6}audio{width:260px;height:36px}</style>
<h1>Math game voices</h1><p>${rows.filter(r => r.recorded).length} of ${rows.length} lines recorded. <button onclick="const a=[...document.querySelectorAll('audio')];let i=0;const n=()=>{if(i<a.length){const x=a[i++];x.scrollIntoView({block:'center'});x.onended=n;x.play()}};n()">Play all</button></p>
<h2>Arabic (Tala)</h2><table>${table('ar')}</table><h2>English (Jenny)</h2><table>${table('en')}</table></html>`);
console.log(rows.filter(r => r.recorded).length, 'recorded,', rows.filter(r => r.ok).length, 'ok of', rows.length);
