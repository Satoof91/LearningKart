// a short film of the real game (drive, then three celebrations): node tools/shot-video.cjs -> test/shots/game.mp4
const { chromium } = require('playwright'), path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-gl=angle', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] }), p = await b.newPage({ viewport: { width: 1280, height: 640 }, locale: 'ar-SA' }), wait = ms => new Promise(r => setTimeout(r, ms));
  p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file:///' + path.resolve('www/index.html').replace(/\\/g, '/')); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 40000 });
  await p.evaluate(() => {
    const L = window.__lk; for (let i = 0; i < 28; i++) L.Store.data.letters[i] = 3; L.Store.data.look.pilot = 'fox'; L.setKart(); L.S.noAdapt = true;
    window.__type = ['video/mp4;codecs=avc1.4d0028', 'video/mp4', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t));
    window.__rec = new MediaRecorder(L.renderer.domElement.captureStream(30), { mimeType: window.__type, videoBitsPerSecond: 2.2e6 }); window.__ch = []; __rec.ondataavailable = e => __ch.push(e.data); __rec.start(); __rec.pause();
  });
  let first = true;
  for (const l of [0, 19, 24]) {
    await p.evaluate(i => { const L = window.__lk; L.startLevel('letter', i, 'ar'); L.S.introDone = true; }, l); await p.waitForFunction('window.__lk.S.mode === "drive"');
    if (first) { await wait(1500); await p.evaluate(() => __rec.resume()); await wait(9000); await p.evaluate(() => __rec.pause()); first = false; }
    await p.evaluate(() => { const L = window.__lk; L.S.timeScale = 5; window.__ap = setInterval(() => { const q = L.S.mode === 'drive' && L.S.pickups.find(q => q.kind === 'target' && q.alive); if (q) L.hitPickup(q); }, 60); });
    await p.waitForFunction('window.__lk.S.mode === "celebrate"', null, { timeout: 40000 }); await p.evaluate(() => { clearInterval(window.__ap); window.__lk.S.timeScale = 1; }); await wait(1800);
    await p.evaluate(() => __rec.resume()); await wait(4500); await p.evaluate(() => __rec.pause());
  }
  const [t, d] = await p.evaluate(async () => { await new Promise(r => { __rec.onstop = r; __rec.stop(); }); const u = new Uint8Array(await new Blob(__ch).arrayBuffer()); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return [__type, btoa(s)]; });
  const f = 'test/shots/game.' + (t.includes('mp4') ? 'mp4' : 'webm'); fs.writeFileSync(f, Buffer.from(d, 'base64')); console.log(f, t, fs.statSync(f).size); await b.close();
})();
