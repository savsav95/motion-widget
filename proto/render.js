// node proto/render.js stills 1,4.5,6  |  node proto/render.js video
const {chromium}=require('playwright');const fs=require('fs');const {execSync}=require('child_process');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://127.0.0.1:8765/proto/index.html');await p.waitForFunction(()=>window.snap&&window.fontOk,null,{timeout:20000});
const out=__dirname+'/out';fs.mkdirSync(out,{recursive:true});
if(process.argv[2]==='stills'){for(const t of process.argv[3].split(',').map(Number)){const d=await p.evaluate(t=>snap(t),t);fs.writeFileSync(`${out}/s_${t}.jpg`,Buffer.from(d.split(',')[1],'base64'));}}
else{const dur=await p.evaluate(()=>DUR),sfx=await p.evaluate(()=>SFX),fps=30;fs.rmSync(out+'/f',{recursive:true,force:true});fs.mkdirSync(out+'/f');
for(let i=0;i<Math.round(dur*fps);i++){const d=await p.evaluate(t=>snap(t,.92),i/fps);fs.writeFileSync(`${out}/f/${String(i).padStart(4,'0')}.jpg`,Buffer.from(d.split(',')[1],'base64'));}
const sfxDir=__dirname+'/../sfx/';let ins='',fl='';sfx.forEach(([n,t,v],i)=>{ins+=` -i ${sfxDir}${n}.mp3`;fl+=`[${i+1}:a]adelay=${Math.round(t*1000)}|${Math.round(t*1000)},volume=${v??1}[a${i}];`;});
fl+=sfx.map((_,i)=>`[a${i}]`).join('')+`amix=inputs=${sfx.length}:normalize=0,apad[aout]`;
execSync(`ffmpeg -y -v error -framerate ${fps} -i ${out}/f/%04d.jpg ${ins} -filter_complex "${fl}" -map 0:v -map "[aout]" -t ${dur} -c:v libx264 -pix_fmt yuv420p -crf 20 -c:a aac -b:a 160k ${out}/jarum-suntik.mp4`);
console.log('video ok');}
console.log(errs.join('\n')||'no errors');await b.close();})();
