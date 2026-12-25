// Renders the trailer's soundtrack offline with the game's own synthesizer (music + sound effects) and its
// recorded voice clips:  renderAudio(timeline, outWav)
//   timeline = { dur, bpm, musicFrom, musicTo, sfx: [{ t, n, a }], voice: [{ t, file, stop }], musicGain, duckGain }
const path = require('path'), fs = require('fs');
const ROOT = path.resolve(__dirname, '../..');
const { chromium } = require(path.join(ROOT, 'node_modules/playwright'));

async function renderAudio(tl, outWav) {
  const browser = await chromium.launch();
  const p = await browser.newPage();
  await p.goto('file://' + path.join(ROOT, 'www/index.html')); await p.waitForFunction('window.__lk');
  const files = [...new Set(tl.voice.map(v => v.file))];
  const clips = Object.fromEntries(files.map(f => [f, fs.readFileSync(path.join(ROOT, 'www/voice', f)).toString('base64')]));
  const b64 = await p.evaluate(async ({ tl, clips }) => {
    const S = window.__lk.Sound, SR = 48000;
    const c = new OfflineAudioContext(2, Math.ceil(tl.dur * SR), SR);
    // the same chain as Sound.init()
    S.ctx = c; S.master = c.createGain(); S.master.gain.value = 0.9;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    S.master.connect(comp); comp.connect(c.destination);
    S.sfxBus = c.createGain(); S.sfxBus.gain.value = tl.sfxGain || 1; S.sfxBus.connect(S.master);
    S.musicBus = c.createGain();
    // tl.hole = { from, to }: the music drops out there (the countdown) and comes back on the beat
    const hole = c.createGain(); S.musicBus.connect(hole); hole.connect(S.master);
    if (tl.hole) { hole.gain.setValueAtTime(1, 0); hole.gain.setTargetAtTime(0.0001, tl.hole.from, 0.06); hole.gain.setValueAtTime(0.0001, tl.hole.to - 0.01); hole.gain.linearRampToValueAtTime(1, tl.hole.to); }
    const len = SR * 0.25, buf = c.createBuffer(1, len, SR), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    S.noise = buf; S.engineHum = () => {};
    // every sound is scheduled at `off` seconds instead of "now"
    let off = 0;
    const tone = Object.getPrototypeOf(S).tone || S.tone, hit = S.noiseHit;
    S.tone = function (f, dur, o = {}) { return tone.call(S, f, dur, { ...o, at: (o.at || 0) + off }); };
    S.noiseHit = function (dur, o = {}) { return hit.call(S, dur, { ...o, at: (o.at || 0) + off }); };
    for (const e of tl.sfx) { off = e.t; S.sfxBus.gain.value = tl.sfxGain || 1; try { S[e.n](...(e.a || [])); } catch (err) {} }
    // the game's tune (Sound._schedule), written out for the whole length, the melody in every phrase
    off = 0;
    const spb = 60 / tl.bpm / 2, hz = m => 440 * Math.pow(2, (m - 69) / 12);
    const chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]];
    const mel = [76, 0, 79, 76, 74, 0, 72, 74, 76, 79, 0, 81, 79, 0, 76, 0, 74, 0, 74, 76, 74, 72, 0, 71, 72, 0, 74, 76, 72, 0, 0, 0];
    let s = 0;
    for (let at = tl.musicFrom; at < tl.musicTo - 1e-6; at += spb, s++) {
      const bar = Math.floor(s / 8) % 4, beat = s % 8, ch = chords[bar], bus = S.musicBus;
      if (beat % 2 === 0) S.tone(hz(ch[0] - 24 + (beat === 4 ? 7 : 0)), spb * 1.6, { type: 'triangle', vol: 0.5, at, bus });
      S.tone(hz(ch[beat % 3] + 12), spb * 0.9, { type: 'sine', vol: 0.16, at, bus });
      const m = mel[s % 32];
      if (m) S.tone(hz(m), spb * 1.5, { type: 'square', vol: 0.07, at, bus });
      if (beat % 2 === 1) S.noiseHit(0.04, { vol: 0.12, freq: 8000, q: 1, at, bus });
      if (beat === 0 || beat === 4) S.tone(90, 0.15, { type: 'sine', vol: 0.5, at, slide: 0.5, bus });
    }
    // the last chord rings out
    for (const [m, v, ty] of [[36, 0.5, 'triangle'], [60, 0.2, 'sine'], [64, 0.16, 'sine'], [67, 0.16, 'sine'], [72, 0.12, 'square'], [84, 0.05, 'square']]) S.tone(hz(m), 2.6, { type: ty, vol: v, at: tl.musicTo, bus: S.musicBus });
    // music level: full between the voice lines, lower under them
    const g = S.musicBus.gain, hi = tl.musicGain, lo = tl.duckGain;
    g.setValueAtTime(0.0001, 0); g.setTargetAtTime(hi, Math.max(0, tl.musicFrom - 0.05), 0.04);
    const voiceOut = c.createGain(); voiceOut.gain.value = tl.voiceGain || 1; voiceOut.connect(c.destination);
    const dec = {};
    for (const [f, b] of Object.entries(clips)) { const bin = atob(b), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); dec[f] = await c.decodeAudioData(u.buffer); }
    for (const v of tl.voice) {
      const src = c.createBufferSource(), vg = c.createGain(); src.buffer = dec[v.file]; src.connect(vg); vg.connect(voiceOut); src.start(v.t);
      const end = Math.min(v.t + src.buffer.duration, v.stop || 1e9);
      if (v.stop && v.stop < v.t + src.buffer.duration) { vg.gain.setValueAtTime(1, Math.max(v.t, v.stop - 0.08)); vg.gain.linearRampToValueAtTime(0.0001, v.stop); src.stop(v.stop + 0.01); }
      g.setTargetAtTime(lo, Math.max(0, v.t - 0.12), 0.06); g.setTargetAtTime(hi, end + 0.1, 0.18);
    }
    if (tl.fadeOut) { g.setTargetAtTime(0.0001, tl.fadeOut, 0.5); }
    const r = await c.startRendering();
    // 16-bit WAV
    const n = r.length, L = r.getChannelData(0), R = r.getChannelData(1), ab = new ArrayBuffer(44 + n * 4), dv = new DataView(ab);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
    w(0, 'RIFF'); dv.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 2, true);
    dv.setUint32(24, SR, true); dv.setUint32(28, SR * 4, true); dv.setUint16(32, 4, true); dv.setUint16(34, 16, true); w(36, 'data'); dv.setUint32(40, n * 4, true);
    for (let i = 0; i < n; i++) { dv.setInt16(44 + i * 4, Math.max(-1, Math.min(1, L[i])) * 32767, true); dv.setInt16(46 + i * 4, Math.max(-1, Math.min(1, R[i])) * 32767, true); }
    const u8 = new Uint8Array(ab); let out = ''; for (let i = 0; i < u8.length; i += 0x8000) out += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000));
    return btoa(out);
  }, { tl, clips });
  fs.writeFileSync(outWav, Buffer.from(b64, 'base64'));
  await browser.close();
}
module.exports = { renderAudio };
