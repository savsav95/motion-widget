const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1800,height:1400}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8765/test/char.html');
for(const m of ['presets','poses','expr']){await p.evaluate(m=>drawGrid(m,.3),m);await (await p.$('#c')).screenshot({path:__dirname+'/ch_'+m+'.png'});}
console.log(errs.join('\n')||'ok');await b.close();})();
