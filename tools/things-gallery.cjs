// node tools/things-gallery.cjs -> test/shots/t-*.png
const fs = require('fs'), { execSync } = require('child_process'), { chromium } = require(process.cwd() + '/node_modules/playwright');
(async () => {
  execSync('npx esbuild tools/things-gallery.js --bundle --format=iife --outfile=test/shots/t.js', { stdio: 'pipe' }); fs.writeFileSync('test/shots/t.html', '<body><script src="t.js"></script>');
  const b = await chromium.launch({ channel: 'msedge', args: ['--use-gl=angle', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 2070, height: 1150 } }); p.on('console', m => console.log(m.text())); p.on('pageerror', e => console.log('ERR', e.message));
  await p.goto('file:///' + process.cwd().replace(/\\/g, '/') + '/test/shots/t.html'); await p.waitForFunction('window.done', null, { timeout: 30000 });
  for (const [n, a] of [['front', [1, 'idle', 0]], ['side', [1.6, 'happy', 0.8]], ['back', [2, 'idle', 3.0]]]) { await p.evaluate(a => draw(...a), a); await p.screenshot({ path: 'test/shots/t-' + n + '.png' }); } await b.close();
})();
