const fs=require('fs'),{execSync}=require('child_process');const {chromium}=require(process.cwd()+'/node_modules/playwright');
(async()=>{execSync('npx esbuild tools/toon-gallery.js --bundle --format=iife --outfile=test/shots/g.js',{stdio:'inherit'});
const M={},T={};for(const f of fs.readdirSync('assets/models')){const [i,e]=f.split('.');(e==='lkm'?M:T)[i]=fs.readFileSync('assets/models/'+f).toString('base64');}
fs.writeFileSync('test/shots/g.html','<body><script>LK_MODELS='+JSON.stringify(M)+';LK_MODEL_TEX='+JSON.stringify(T)+'</script><script src="g.js"></script>');
const b=await chromium.launch({channel:'msedge',args:['--use-gl=angle','--ignore-gpu-blocklist']});const p=await b.newPage({viewport:{width:2100,height:1200}});p.on('console',m=>console.log(m.text()));p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('file:///'+process.cwd().replace(/\\/g,'/')+'/test/shots/g.html');await p.waitForFunction('window.done',null,{timeout:30000});
for(const [n,a] of [['idle',[1,'idle',0]],['happy',[1.55,'happy',0.5]],['back',[2,'idle',2.6]]]){await p.evaluate(a=>draw(...a),a);await p.screenshot({path:'test/shots/g-'+n+'.png'});}
await b.close();})();
