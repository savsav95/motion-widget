const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch(process.env.GL?{args:['--use-gl=angle','--use-angle=swiftshader','--ignore-gpu-blocklist']}:{});const p=await b.newPage({viewport:{width:540,height:960}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:8765/test/run.html?plan='+(process.env.PLAN||'../examples/plan-mh370.json')+(process.env.NOVO?'&novo=1':'')+(process.env.STYLE?'&style='+process.env.STYLE:'')+(process.env.LIVE?'&live='+process.env.LIVE:''));console.log('warnings',await p.evaluate(()=>window.ready));
const mode=process.argv[2];
if(mode==='snap'){fs.mkdirSync(__dirname+'/'+(process.env.SNAPDIR||'snaps'),{recursive:true});for(const t of process.argv[3].split(',').map(Number)){const d=await p.evaluate(t=>snap(t),t);fs.writeFileSync(`${__dirname}/${process.env.SNAPDIR||'snaps'}/s_${t.toFixed(2)}.jpg`,Buffer.from(d.split(',')[1],'base64'));}}
else{const r=await p.evaluate(()=>doExport());fs.writeFileSync(__dirname+'/out.'+r.ext,Buffer.from(r.b64,'base64'));console.log('export',r.ext,r.secs.toFixed(1)+'s','sfx',r.nsfx);}
console.log(errs.join('\n')||'no errors');await b.close();})();
