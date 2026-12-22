// where the triangles go while driving: node tools/tri-count.cjs
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-gl=angle', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 1280, height: 640 }, locale: 'ar-SA' });
  await p.goto('file:///' + path.resolve('www/index.html').replace(/\\/g, '/')); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 40000 });
  await p.evaluate(() => { const L = window.__lk; L.S.noAdapt = true; L.startLevel('letter', 0, 'ar'); L.S.introDone = true; });
  await p.waitForFunction('window.__lk.S.mode === "drive"', null, { timeout: 20000 }); await new Promise(r => setTimeout(r, 2500));
  console.log(JSON.stringify(await p.evaluate(() => {
    const L = window.__lk, i = L.renderer.info.render, out = { calls: i.calls, tris: i.triangles, shadow: L.renderer.shadowMap.enabled, pr: L.renderer.getPixelRatio(), top: [] };
    for (const c of L.scene.children) { let n = 0, sh = 0, m = 0; c.traverseVisible(o => { if (!o.isMesh) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); n += t; m++; if (o.castShadow) sh += t; }); if (n > 1500) out.top.push([c.name || c.type, m, Math.round(n), Math.round(sh)]); }
    out.top.sort((a, b) => b[2] - a[2]); out.top = out.top.slice(0, 25); return out;
  }))); await b.close();
})();
