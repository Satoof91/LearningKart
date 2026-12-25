// Builds the trailer from the filmed shots:  node tools/trailer/make.js <workdir> <en|ar> [--no-ov] [--no-audio] [--out file]
//   1. node tools/trailer/shots.js <workdir>/shots <lang>      (films the game, slow)
//   2. node tools/trailer/make.js <workdir> <lang>             (cut, titles, soundtrack -> store/video/)
// The cut is described in tools/trailer/edit-<lang>.js: shots on a beat grid (the tune is 116 bpm).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
const ROOT = path.resolve(__dirname, '../..');
const { renderOverlay } = require('./overlay'), { renderAudio } = require('./audio');
(async () => {
  const work = process.argv[2], lang = process.argv[3] || 'en', flags = process.argv.slice(4);
  const edit = require('./edit-' + lang + '.js');
  const FPS = 30, beat = 60 / edit.bpm, W = edit.w || 960, H = edit.h || 540, SC = edit.scale || 2;
  const shots = path.join(work, 'shots', lang), seq = path.join(work, 'seq-' + lang), ovDir = path.join(work, 'ov-' + lang), wav = path.join(work, 'audio-' + lang + '.wav');
  const out = flags.includes('--out') ? flags[flags.indexOf('--out') + 1] : path.join(ROOT, 'store/video', `LearningKart-trailer-${lang}-${W > H ? '16x9' : '9x16'}.mp4`);
  // ---- picture: every segment's frames, in order ----
  fs.rmSync(seq, { recursive: true, force: true }); fs.mkdirSync(seq, { recursive: true });
  const items = [], sfx = [], voice = [];
  let b = 0, n = 0;
  for (const sg of edit.segs) {
    const f0 = Math.round(b * beat * FPS), f1 = Math.round((b + sg.beats) * beat * FPS), t0 = f0 / FPS, dur = (f1 - f0) / FPS, sp = sg.speed || 1;
    const log = JSON.parse(fs.readFileSync(path.join(shots, sg.shot, 'events.json'), 'utf8'));
    for (let f = f0; f < f1; f++) {
      const src = Math.round(sg.in * FPS + (f - f0) * sp);
      if (src >= log.frames) throw new Error(`${sg.shot}: needs frame ${src}, has ${log.frames}`);
      fs.linkSync(path.join(shots, sg.shot, String(src).padStart(5, '0') + '.jpg'), path.join(seq, String(n++).padStart(5, '0') + '.jpg'));
    }
    // sounds of this stretch of the shot
    for (const e of log.events) {
      const t = t0 + (e.t - sg.in) / sp; if (e.t < sg.in - 0.02 || e.t >= sg.in + dur * sp) continue;
      if (e.k === 'sfx') { if (sg.sfx !== false && !(sg.noSfx || []).includes(e.n)) sfx.push({ t, n: e.n, a: e.a }); }
      else if (sg.voice !== false && (!Array.isArray(sg.voice) || sg.voice.some(s => e.src.includes(s)))) {
        const over = t + (e.end != null ? e.end - e.t : 99) - (t0 + dur);
        voice.push({ t, file: e.src, stop: e.end != null && e.end - e.t < 7.9 ? t + (e.end - e.t) / sp + 0.25 : undefined, seg: sg.shot, over });
      }
    }
    for (const x of sg.sfxAdd || []) sfx.push({ t: t0 + x.at * beat, n: x.n, a: x.a || [] });
    for (const c of sg.over || []) items.push({ ...c, t0: t0 + (c.at || 0) * beat, t1: t0 + (c.len ? ((c.at || 0) + c.len) * beat : dur) });
    for (const c of sg.caps || []) items.push({ type: 'cap', ...c, t0: t0 + (c.at || 0) * beat, t1: t0 + ((c.at || 0) + (c.len || sg.beats - (c.at || 0))) * beat });
    if (sg.flash !== false && b > 0) { items.push({ type: 'flash', t0, dur: 0.2, peak: sg.flash || 0.7 }); sfx.push({ t: Math.max(0, t0 - 0.12), n: 'whoosh', a: [] }); }
    console.log(String(sg.shot).padEnd(9), 'beats', String(b).padStart(4), '->', String(b + sg.beats).padEnd(5), t0.toFixed(2).padStart(6) + 's', 'src', sg.in.toFixed(2), '->', (sg.in + dur * sp).toFixed(2), 'of', (log.frames / FPS).toFixed(1));
    b += sg.beats;
  }
  const frames = n, total = frames / FPS;
  // a voice line never talks over the next one
  voice.sort((a, c) => a.t - c.t);
  voice.forEach((v, i) => { const nx = voice[i + 1]; if (nx && (!v.stop || v.stop > nx.t)) v.stop = nx.t; });
  for (const v of voice) console.log('  voice', v.t.toFixed(2).padStart(6), v.file.padEnd(28), v.seg, v.stop ? 'stop ' + v.stop.toFixed(2) : '');
  console.log('frames', frames, 'length', total.toFixed(2) + 's');
  // ---- titles ----
  if (!flags.includes('--no-ov')) { const d = await renderOverlay({ w: W, h: H, scale: SC, frames, fps: FPS, items, lang }, ovDir); console.log('titles drawn', d, 'frames'); }
  // ---- soundtrack ----
  if (!flags.includes('--no-audio')) {
    const musicTo = Math.round((total - edit.tailBeats * beat) / (beat / 2)) * (beat / 2);
    const tl = { dur: total + 0.05, bpm: edit.bpm, musicFrom: (edit.musicFromBeats || 0) * beat, musicTo, sfx, voice, musicGain: edit.musicGain, duckGain: edit.duckGain, sfxGain: edit.sfxGain, voiceGain: edit.voiceGain, hole: edit.holeBeats ? { from: edit.holeBeats[0] * beat, to: edit.holeBeats[1] * beat } : null };
    await renderAudio(tl, wav);
    // --stems: the voice alone and the music + effects alone, to check the balance
    if (flags.includes('--stems')) { await renderAudio({ ...tl, voiceGain: 0.00001 }, wav.replace('.wav', '-bed.wav')); await renderAudio({ ...tl, sfx: [], musicGain: 0.00001, duckGain: 0.00001 }, wav.replace('.wav', '-voice.wav')); }
  }
  // ---- film ----
  fs.mkdirSync(path.dirname(out), { recursive: true });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', String(FPS), '-i', path.join(seq, '%05d.jpg'), '-framerate', String(FPS), '-i', path.join(ovDir, '%05d.png'), '-i', wav,
    '-filter_complex', '[0][1]overlay=format=auto,format=yuv420p[v];[2:a]loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]', '-map', '[v]', '-map', '[a]',
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-t', String(total), out], { stdio: 'inherit' });
  console.log('->', out, (fs.statSync(out).size / 1e6).toFixed(1) + ' MB');
})().catch(e => { console.error('FAIL', e); process.exit(1); });
