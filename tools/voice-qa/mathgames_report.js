// Joins the hearing reports of the math game / «why it is wrong» clips and builds the listening page.
//   node tools/voice-qa/mathgames_report.js page.html part1.json part2.json ...
// Writes mathgames-voice.json and why-voice.json: one row per line of the two lists; a clip not recorded yet has recorded: false.
const fs = require('fs'), path = require('path');
const [page, ...parts] = process.argv.slice(2), J = f => JSON.parse(fs.readFileSync(f, 'utf8'));
const voice = path.join(__dirname, '..', '..', 'assets', 'voice'), got = parts.flatMap(J);
const SETS = [['mathgames', 'Number train and bridge'], ['why', 'Why an answer is wrong'], ['sum', 'Sums and numbers, said with the taa']].filter(([n]) => fs.existsSync(path.join(__dirname, n + '-lines.json')));
const esc = s => String(s).replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';');
const dir = path.relative(path.dirname(path.resolve(page)), voice).split(path.sep).map(encodeURIComponent).join('/');
const row = r => `<tr class="${r.ok ? '' : 'bad'}"><td>${r.recorded ? `<audio controls preload="none" src="${dir}/${r.id}.mp3"></audio>` : 'not recorded yet'}</td><td dir="${r.lang === 'ar' ? 'rtl' : 'ltr'}" lang="${r.lang}" class="t">${esc(r.text)}</td><td><small>${r.id}${!r.ok && r.heard ? '<br>heard: ' + esc(r.heard) : ''}</small></td></tr>`;
let html = '', all = [], again = [];
for (const [name, title] of SETS) {
  const out = path.join(__dirname, name + '-voice.json'), seen = new Map([...(fs.existsSync(out) ? J(out) : []), ...got].map(r => [r.id, r]));
  const rows = J(path.join(__dirname, name + '-lines.json')).map(l => {
    const r = seen.get(l.id), recorded = fs.existsSync(path.join(voice, l.id + '.mp3')), h = r && r.heard;
    return { id: l.id, lang: l.lang || 'ar', text: l.text, recorded, heard: h || null, ok: !!(recorded && h && r.ok), seconds: recorded && h ? r.seconds : null, ...(r && r.taa ? { taa: r.taa } : {}) };
  });
  fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n'); all.push(...rows); if (name !== 'sum') again.push(...rows.filter(r => r.taa));
  for (const lang of ['ar', 'en']) html += `<h2>${title}: ${lang === 'ar' ? 'Arabic (Tala)' : 'English (Jenny)'}</h2><table>` + rows.filter(r => r.lang === lang).map(row).join('\n') + '</table>\n';
  console.log(name, rows.filter(r => r.recorded).length, 'recorded,', rows.filter(r => r.ok).length, 'ok of', rows.length);
}
fs.writeFileSync(page, `<!DOCTYPE html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Math game voices</title>
<style>body{font:16px system-ui;max-width:900px;margin:24px auto;padding:0 12px}table{width:100%;border-collapse:collapse}td{padding:6px;border-bottom:1px solid #ddd}.t{font-size:20px}.bad{background:#fff3d6}audio{width:260px;height:36px}</style>
<h1>Math game voices</h1><p>${all.filter(r => r.recorded).length} of ${all.length} lines recorded. <button onclick="const a=[...document.querySelectorAll('audio')];let i=0;const n=()=>{if(i<a.length){const x=a[i++];x.scrollIntoView({block:'center'});x.onended=n;x.play()}};n()">Play all</button></p>
${again.length ? `<h2>Recorded again: ة said as «ت»</h2><table>${again.map(row).join('\n')}</table>` : ''}${html}</html>`);
