// prints a shot's sound log with the text of each voice line:  node tools/trailer/log.js <shotsdir> <lang> [shots...]
const fs = require('fs'), path = require('path');
const t = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../assets/voice/clips-texts.json'), 'utf8'));
const dir = path.join(process.argv[2], process.argv[3]);
for (const s of process.argv.length > 4 ? process.argv.slice(4) : fs.readdirSync(dir)) {
  const e = JSON.parse(fs.readFileSync(path.join(dir, s, 'events.json'), 'utf8'));
  console.log(s, e.frames, (e.frames / 30).toFixed(1) + 's');
  for (const x of e.events) console.log('  ', x.t.toFixed(2), x.k === 'voice' ? `VOICE ${x.src} [${t[x.src.replace('.mp3', '')] || '?'}] end ${x.end}` : x.n + ' ' + JSON.stringify(x.a));
}
