const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1200}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8765/test/props.html');
for(const g of await p.evaluate(()=>groups)){await p.evaluate(g=>drawProps(g,.7),g);await (await p.$('#c')).screenshot({path:__dirname+'/pr_'+g+'.png'});}
console.log(errs.join('\n')||'ok');await b.close();})();
