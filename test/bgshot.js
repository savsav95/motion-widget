const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1800,height:1600}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8765/test/bg.html');
for(const m of ['bg','fg']){await p.evaluate(m=>drawBg(m,1.3),m);await (await p.$('#c')).screenshot({path:__dirname+'/bg_'+m+'.png'});}
console.log(errs.join('\n')||'ok');await b.close();})();
