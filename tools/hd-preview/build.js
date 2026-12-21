// node tools/hd-preview/build.js -> tools/hd-preview/dist/{index.html,preview.js}
const { execSync } = require('child_process'); const fs = require('fs'); const path = require('path');
const dir = __dirname, out = path.join(dir, 'dist'); fs.mkdirSync(out, { recursive: true });
execSync(`npx esbuild ${path.join(dir, 'main.js')} --bundle --format=iife --target=es2020 --loader:.woff2=dataurl --outfile=${path.join(out, 'preview.js')}`, { stdio: 'inherit' });
fs.copyFileSync(path.join(dir, 'index.html'), path.join(out, 'index.html'));
