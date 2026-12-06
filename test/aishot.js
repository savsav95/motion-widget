const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1600,height:1200}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://127.0.0.1:8765/test/ai.html');
const list=JSON.parse(fs.readFileSync(__dirname+'/ai-assets.json','utf8'));
const res=await p.evaluate(l=>loadAi(l),list);for(const r of res) if(!r.ok||r.notes.length) console.log(r.name,r.ok,r.notes.join('; '));
const names=res.filter(r=>r.ok).map(r=>r.name);
console.log('match:',await p.evaluate(()=>['kapal selam','gajah','piala','kucing','sepeda'].map(x=>x+'→'+matchProp(x)).join(', ')));
for(const m of ['flat','dark','white','stick','paper']){await p.evaluate(([n,m])=>sheet(n,m),[names,m]);await (await p.$('#c')).screenshot({path:__dirname+'/ai_'+m+'.png'});}
await p.evaluate(()=>sheet(['rocket','house','car','ship','plane','money'],'flat'));await (await p.$('#c')).screenshot({path:__dirname+'/ai_ref.png'});
console.log(errs.join('\n')||'ok');await b.close();})();
