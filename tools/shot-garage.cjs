// the garage with a co-pilot, for each car: node tools/shot-garage.cjs -> test/shots/w-garage-*.png
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-gl=angle', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1000, height: 480 }, locale: 'ar-SA' });
  p.on('pageerror', e => console.log('ERR', e.message)); await p.goto('file:///' + path.resolve('www/index.html').replace(/\\/g, '/')); await p.waitForFunction('window.__lk && window.__lk.S.mode === "title"', null, { timeout: 40000 });
  for (const [body, driver, pilot] of [['racer', 'boy', 'lion'], ['jeep', 'girl', 'elephant'], ['racer', 'fox', 'duck']]) {
    await p.evaluate(([body, driver, pilot]) => { const L = window.__lk; for (let i = 0; i < 28; i++) L.Store.data.letters[i] = 3; Object.assign(L.Store.data.look, { body, driver, pilot }); L.setKart(); L.openGarage(); }, [body, driver, pilot]);
    await new Promise(r => setTimeout(r, 1800)); await p.screenshot({ path: `test/shots/w-garage-${body}-${pilot}.png` });
  }
  await b.close();
})();
