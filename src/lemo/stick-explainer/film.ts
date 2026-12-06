// @ts-nocheck
// Diadaptasi dari Lemo-Opuscar (styles/stick-explainer/demo) — MIT, (c) 2026 Lemomo / LemoLab. https://github.com/lemomo-ai/lemo-opuscar
// Penjelasan orang lidi: kerangka tokoh dengan pegas (antisipasi, follow-through), tangan saling menggenggam membentuk rantai,
// cincin, grafik orang, lalu bola dunia. index.html (rig) + full.js (film) digabung dalam make(); teks layar lewat OVR / dihapus.
export const OVR = { title: [] as string[], end: [] as string[] };
let FILM = null;
function make() {

// Stick-figure Explainer : figure skeleton, springs, hand-holding, three style frames (the whole film is in full.js)
// One skeleton figure: hip point + curved spine + two-segment arms + two IK legs + round head. Drawing A: one line weight for the whole body, round caps, each limb a single quadratic curve.
// Motion: every joint parameter is a damped spring chasing a "target pose"; the target poses contain the anticipation (crouch, arms pulled in), the springs give follow-through and overlap (forearm slower than upper arm, head slower than body).
// ?scene=full (default: the whole demo film, in full.js) | film (opening shot S1 on its own, &from=&to= picks a range) | f1 | f2 | f3 (three style frames)
const W = 1920, H = 1080;
const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
const C = { paper:'#F3F0EA', ink:'#24242C', mute:'#9C978C', tint:'#E2DDD2', sig:'#EB4A2A', soft:'#F4C3B4' };
const LW = 7;                         // the one figure line width for the whole film (1080p)
const GUIDE = 3;                      // line width of guides (dashed boxes, ticks)
const EN = 'Jost', ZH = 'Jost';
const SCENE = 'full';

const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)), lerp=(a,b,t)=>a+(b-a)*t;
const seg=(t,a,b)=>clamp((t-a)/(b-a)), ss=t=>{t=clamp(t);return t*t*(3-2*t)};
const bell=(t,a,b)=>{const u=seg(t,a,b);return Math.sin(Math.PI*u)**2};   // 0→1→0, smooth start and end
function mulberry(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hex(h){return [1,3,5].map(i=>parseInt(h.slice(i,i+2),16))}
function mix(a,b,t){const A=hex(a),B=hex(b);return 'rgb('+A.map((v,i)=>Math.round(lerp(v,B[i],clamp(t)))).join(',')+')'}

// ---------------- Paper: only a very fine matte grain, no vignette, no fibres ----------------
let paperC=null;
function paper(){
  if(!paperC){
    paperC=document.createElement('canvas');paperC.width=W;paperC.height=H;
    const x=paperC.getContext('2d');x.fillStyle=C.paper;x.fillRect(0,0,W,H);
    const id=x.getImageData(0,0,W,H),d=id.data,r=mulberry(11);
    for(let i=0;i<d.length;i+=4){const n=(r()+r()-1)*3.2;d[i]+=n;d[i+1]+=n;d[i+2]+=n;}
    x.putImageData(id,0,0);
  }
  g.drawImage(paperC,0,0);
}

// ---------------- Skeleton ----------------
// Units: figure height = 1. Angle a has direction vector (sin a, cos a) (screen y points down): 0 points down, +π/2 right, ±π up.
const GEO = { thigh:.215, shin:.215, hipH:.42, spine:.285, sh:.065, upper:.18, fore:.155, gap:0, headR:.112, stance:.09 };
function rest(){ return { hx:0, hy:0, lean:0, bend:0, head:0,
  la:-.56, lb:.24, ra:.56, rb:-.24, lfx:0, lfy:0, rfx:0, rfy:0, hdx:0, hdy:0 }; }
const KEYS = Object.keys(rest());
const dirv=a=>[Math.sin(a),Math.cos(a)];

// Two-segment IK: hip H, foot F, knee toward side (-1 left / +1 right)
function ik(H,F,L1,L2,side){
  let dx=F[0]-H[0],dy=F[1]-H[1],d=Math.hypot(dx,dy);const m=(L1+L2)*.9995;
  if(d>m){F=[H[0]+dx/d*m,H[1]+dy/d*m];dx=F[0]-H[0];dy=F[1]-H[1];d=m;}
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  const px=H[0]+a*dx/d,py=H[1]+a*dy/d;let nx=-dy/d,ny=dx/d;
  if(nx*side<0){nx=-nx;ny=-ny}
  return [[px+nx*h,py+ny*h],F];
}
// Compute all joints of one figure (pixels). The head sits right on the neck (no gap); its lag only rotates, never translates, so the head always stays attached to the body.
function joints(f,p){
  const S=f.S, bx=f.x, gy=f.gy, prof=!!f.prof, face=f.face||1;
  const Hp=[bx+p.hx*S, gy-(GEO.hipH-p.hy)*S];
  const sd=dirv(Math.PI-p.lean);                      // spine points up: lean>0 leans right
  const N=[Hp[0]+sd[0]*GEO.spine*S, Hp[1]+sd[1]*GEO.spine*S];
  const mid=[(Hp[0]+N[0])/2,(Hp[1]+N[1])/2], perp=[-sd[1],sd[0]];
  const Cc=[mid[0]+perp[0]*p.bend*S, mid[1]+perp[1]*p.bend*S];
  const u=1-GEO.sh/GEO.spine;                           // shoulder point on the spine curve
  const Sh=[(1-u)*(1-u)*Hp[0]+2*(1-u)*u*Cc[0]+u*u*N[0],(1-u)*(1-u)*Hp[1]+2*(1-u)*u*Cc[1]+u*u*N[1]];
  const lag=clamp(p.hdx/GEO.headR*.9,-.35,.35);         // head follow-through: turns a little about the neck
  const hd=dirv(Math.PI-(p.lean+p.head+lag)), hr=GEO.headR*S;
  const Hd=[N[0]+hd[0]*hr, N[1]+hd[1]*hr];
  const arm=(a,b)=>{const e=dirv(a),E=[Sh[0]+e[0]*GEO.upper*S,Sh[1]+e[1]*GEO.upper*S];const w=dirv(a+b);return [E,[E[0]+w[0]*GEO.fore*S,E[1]+w[1]*GEO.fore*S]]};
  const st=prof?0:GEO.stance;
  const footL=[bx+(-st+p.lfx)*S, gy-p.lfy*S], footR=[bx+(st+p.rfx)*S, gy-p.rfy*S];
  const kL=prof?face:-1, kR=prof?face:1;
  return { Hp,N,Cc,Sh,Hd, aL:arm(p.la,p.lb), aR:arm(p.ra,p.rb),
    lL:ik(Hp,footL,GEO.thigh*S,GEO.shin*S,kL), lR:ik(Hp,footR,GEO.thigh*S,GEO.shin*S,kR) };
}

// ---------------- Figure drawing (parameter): ?fig=A | B | C ----------------
// The three drawings share one skeleton and one set of springs and change only how the joints are joined into lines. Nowhere is there a polyline:
// A even hose: each limb is one quadratic curve (the joint as control point), one line width for the whole body.
// B tapered stroke: limbs grow out of the torso, thick at the root and thin at hands and feet, like one stroke of a brush or marker; curved at the joints too.
// C one-line body: both legs are one stroke (foot→knee→hip→knee→foot), both arms one stroke (hand→elbow→shoulder→elbow→hand), the spine runs on into the head circle in one stroke.
const FIGS = {
  A:{ kind:'hose',  name:'Even hose',      w:8, head:7.5, k:.8 },
  B:{ kind:'taper', name:'Tapered stroke', torso:[12.5,8.5], leg:[12.5,3.6], arm:[10.5,3.4], head:7, k:.6 },
  C:{ kind:'line',  name:'One-line body',  w:6.5, head:6.5, soft:.7 },
};
const FIGKEY = 'A';   // this style uses A, the even hose; B and C are two other drawings of the same skeleton
let FS = FIGS[FIGKEY] || FIGS.A;
// Joint control point: at k=0 the curve only bends toward the joint, at k=1 it passes exactly through it. In between = a soft bent hose.
function ctrl(A,B,E,k){ const m=[(A[0]+E[0])/2,(A[1]+E[1])/2]; return [B[0]+(B[0]-m[0])*k, B[1]+(B[1]-m[1])*k]; }
const qpt=(A,Q,E,t)=>{const s=1-t;return [s*s*A[0]+2*s*t*Q[0]+t*t*E[0], s*s*A[1]+2*s*t*Q[1]+t*t*E[1]]};
const qder=(A,Q,E,t)=>[2*(1-t)*(Q[0]-A[0])+2*t*(E[0]-Q[0]), 2*(1-t)*(Q[1]-A[1])+2*t*(E[1]-Q[1])];
// A tapered quadratic curve: w0 → w1, filled outline + round ends
function taper(A,Q,E,w0,w1,n=30){
  const L=[],R=[];
  for(let i=0;i<=n;i++){ const t=i/n, P=qpt(A,Q,E,t); let d=qder(A,Q,E,t), l=Math.hypot(d[0],d[1]);
    if(l<1e-6){d=[E[0]-A[0],E[1]-A[1]];l=Math.hypot(d[0],d[1])||1;}
    const w=lerp(w0,w1,Math.pow(t,.85))/2, nx=-d[1]/l*w, ny=d[0]/l*w;
    L.push([P[0]+nx,P[1]+ny]); R.push([P[0]-nx,P[1]-ny]); }
  g.beginPath(); g.moveTo(L[0][0],L[0][1]); for(const p of L)g.lineTo(p[0],p[1]);
  for(let i=R.length-1;i>=0;i--)g.lineTo(R[i][0],R[i][1]); g.closePath(); g.fill();
  g.beginPath(); g.arc(A[0],A[1],w0/2,0,Math.PI*2); g.fill();
  g.beginPath(); g.arc(E[0],E[1],w1/2,0,Math.PI*2); g.fill();
}
// Smooth curve through a list of points (Catmull-Rom → cubic Bézier); smaller soft = tighter
function spline(P,soft){
  const n=P.length, X=i=>P[Math.max(0,Math.min(n-1,i))];
  g.moveTo(P[0][0],P[0][1]);
  for(let i=0;i<n-1;i++){
    const p0=i===0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:X(i-1), p1=X(i), p2=X(i+1),
          p3=i+2>=n?[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]]:X(i+2), k=soft/3;
    g.bezierCurveTo(p1[0]+(p2[0]-p0[0])*k*.5,p1[1]+(p2[1]-p0[1])*k*.5, p2[0]-(p3[0]-p1[0])*k*.5,p2[1]-(p3[1]-p1[1])*k*.5, p2[0],p2[1]);
  }
}
function headDisc(j,S,fill){ g.beginPath();g.arc(j.Hd[0],j.Hd[1],GEO.headR*S,0,Math.PI*2);g.fillStyle=fill;g.fill(); }
function figure(f,p){
  const S=f.S, j=joints(f,p), col=f.col||C.ink, fill=f.fill||C.paper;
  // line width scales with the square root of figure size (big figures a little thicker, small ones thinner, but never so thin they blur); hand and foot tips at least 3 px
  // f.lws: in the film, line width scales in proportion to figure size (in the fractal ring big and small figures look equally thick); default is the square root
  const sc=(f.lws ?? clamp(Math.sqrt(S/380),.6,1.05))*(f.lwk??1), F0=f.fs||FS, W=(v,m=3)=>Math.max(m*(f.lwk??1)*(f.lws??1),v*sc);
  const fs={...F0, w:W(F0.w||0,5), head:W(F0.head,5)};
  if(F0.kind==='taper'){ fs.torso=[W(F0.torso[0]),W(F0.torso[1])]; fs.leg=[W(F0.leg[0]),W(F0.leg[1])]; fs.arm=[W(F0.arm[0]),W(F0.arm[1])]; }
  g.save(); g.strokeStyle=col; g.fillStyle=col; g.lineCap='round'; g.lineJoin='round';
  const legs=[j.lL,j.lR], arms=[j.aL,j.aR];
  if(fs.kind==='hose'){
    g.lineWidth=fs.w; g.beginPath();
    for(const [K,F] of legs){ const Q=ctrl(j.Hp,K,F,fs.k); g.moveTo(j.Hp[0],j.Hp[1]); g.quadraticCurveTo(Q[0],Q[1],F[0],F[1]); }
    g.moveTo(j.Hp[0],j.Hp[1]); g.quadraticCurveTo(j.Cc[0],j.Cc[1],j.N[0],j.N[1]);
    arms.forEach(([El,Hn],ai)=>{ if(ai===0&&f.noL||ai===1&&f.noR)return; const Q=ctrl(j.Sh,El,Hn,fs.k); g.moveTo(j.Sh[0],j.Sh[1]); g.quadraticCurveTo(Q[0],Q[1],Hn[0],Hn[1]); });
    g.stroke();
    headDisc(j,S,fill); g.lineWidth=fs.head; g.beginPath(); g.arc(j.Hd[0],j.Hd[1],GEO.headR*S,0,Math.PI*2); g.stroke();
  } else if(fs.kind==='taper'){
    for(const [K,F] of legs) taper(j.Hp,ctrl(j.Hp,K,F,fs.k),F,fs.leg[0],fs.leg[1]);
    taper(j.Hp,j.Cc,j.N,fs.torso[0],fs.torso[1]);
    for(const [El,Hn] of arms) taper(j.Sh,ctrl(j.Sh,El,Hn,fs.k),Hn,fs.arm[0],fs.arm[1]);
    headDisc(j,S,fill); g.lineWidth=fs.head; g.beginPath(); g.arc(j.Hd[0],j.Hd[1],GEO.headR*S,0,Math.PI*2); g.stroke();
  } else {
    g.lineWidth=fs.w; g.beginPath();
    spline([j.lL[1],j.lL[0],j.Hp,j.lR[0],j.lR[1]],fs.soft);                 // both legs in one stroke
    spline([j.aL[1],j.aL[0],j.Sh,j.aR[0],j.aR[1]],fs.soft);                 // both arms in one stroke
    g.stroke();
    headDisc(j,S,fill);
    // the spine is drawn up from the hip and, without lifting the pen, goes once round the head
    const a0=Math.atan2(j.N[1]-j.Hd[1],j.N[0]-j.Hd[0]);
    g.lineWidth=fs.head; g.beginPath(); g.moveTo(j.Hp[0],j.Hp[1]); g.quadraticCurveTo(j.Cc[0],j.Cc[1],j.N[0],j.N[1]);
    g.arc(j.Hd[0],j.Hd[1],GEO.headR*S,a0,a0+Math.PI*2); g.stroke();
  }
  g.restore();
  return j;
}

// ---------------- Spring drive ----------------
// One damped spring per parameter (ω angular frequency, ζ damping ratio). Upper arm fast, forearm slow, head loosest → natural follow-through and overlap.
const SPR = { hx:[20,.8], hy:[24,.62], lean:[13,.6], bend:[12,.55], head:[9,.42],
  la:[13,.58], ra:[13,.58], lb:[9.5,.46], rb:[9.5,.46], lfx:[30,.85], lfy:[30,.85], rfx:[30,.85], rfy:[30,.85] };
const HEADSPR=[16,.38];               // secondary follow of the head in world space (the body stops, the head arrives a little later)
function simulate(n,target,t0,t1){
  const dt=1/1200, every=5, out=[];   // record at 240 Hz
  const st=[];for(let i=0;i<n;i++){const p=target(i,t0),v={};for(const k in p)v[k]=0;
    st.push({p:{...p},v,hp:null,hv:[0,0]});}
  const rigidHead=p=>{const hy=GEO.hipH-p.hy,s=GEO.spine,r=GEO.headR;
    return [p.hx+Math.sin(p.lean)*s+Math.sin(p.lean+p.head)*r, hy+Math.cos(p.lean)*s+Math.cos(p.lean+p.head)*r]};
  let step=0;
  for(let t=t0;t<=t1+1e-9;t+=dt,step++){
    if(step%every===0) out.push(st.map(s=>({...s.p})));
    for(let i=0;i<n;i++){
      const s=st[i],tg=target(i,t);
      for(const k in SPR){const [w,z]=SPR[k];const a=w*w*(tg[k]-s.p[k])-2*z*w*s.v[k];s.v[k]+=a*dt;s.p[k]+=s.v[k]*dt;}
      const R=rigidHead(s.p);
      if(!s.hp)s.hp=[...R];
      const [w,z]=HEADSPR;
      for(let q=0;q<2;q++){const a=w*w*(R[q]-s.hp[q])-2*z*w*s.hv[q];s.hv[q]+=a*dt;s.hp[q]+=s.hv[q]*dt;}
      s.p.hdx=clamp(s.hp[0]-R[0],-.03,.03); s.p.hdy=clamp(s.hp[1]-R[1],-.03,.03);
    }
  }
  return {t0,rate:240,frames:out,at(t){const f=(t-this.t0)*this.rate,i=clamp(Math.floor(f),0,this.frames.length-2),u=clamp(f-i);
    const A=this.frames[i],B=this.frames[i+1];return A.map((p,k)=>{const q={};for(const key of KEYS)q[key]=lerp(p[key],B[k][key],u);return q})}};
}

// Target poses of the signature move: figure s changes first (anticipation crouch → jump with arms up → lands with one hand left on top of the head), the wave spreads to both sides, and finally the whole row turns toward it.
const UP = { la:-2.25, lb:-.5, ra:2.25, rb:.5 };
function rowTarget(N,s,T0,STEP,o={}){
  return (i,t)=>{
    const p=rest(), ph=i*1.93+.4;
    // breathing and a very slight sway: every figure has its own phase, so the row doesn't look copy-pasted
    p.hx+=.005*Math.sin(t*1.25+ph); p.lean+=.012*Math.sin(t*1.05+ph*1.3);
    p.hy+=.004*(.5+.5*Math.sin(t*2.1+ph)); p.la-=.03*Math.sin(t*1.5+ph); p.ra+=.03*Math.sin(t*1.5+ph+.7);
    const d=Math.abs(i-s), dir=Math.sign(s-i);
    if(i===s){
      const c=ss(seg(t,T0-.4,T0-.12))*(1-ss(seg(t,T0-.1,T0-.02)));      // anticipation: crouch, arms in
      p.hy+=.042*c; p.la-=.12*c; p.ra+=.12*c; p.lb+=.12*c; p.rb-=.12*c; p.head+=.06*c;
      if(t>=T0-.08&&t<T0+.8){ Object.assign(p,{la:UP.la,lb:UP.lb,ra:UP.ra,rb:UP.rb}); }
      const hop=Math.sin(Math.PI*seg(t,T0-.08,T0+.2));                    // small hop
      if(t>T0-.08&&t<T0+.2){p.lfy=p.rfy=.055*hop;p.hy-=.055*hop;}
      if(o.wave&&t>=T0+.15&&t<T0+1.75){                                    // wave: forearms swing back and forth, the hose bends from one side to the other
        const w=Math.sin(2*Math.PI*1.7*(t-T0-.15))*ss(seg(t,T0+.15,T0+.45))*(1-ss(seg(t,T0+1.4,T0+1.75)));
        p.lb=UP.lb+.75*w; p.rb=UP.rb+.75*w; p.la=UP.la+.18*w; p.ra=UP.ra+.18*w; p.lean=.04*w; }
      if(t>=T0+(o.wave?1.75:.8)){ p.ra=2.62; p.rb=.18; p.lean=-.025; p.head=-.05;       // settle: one hand stays on top of the head, as if saying "it's me"
        if(o.wave){ p.ra=2.5; p.rb=.55; p.la=-.72; p.lb=.62; p.lean=-.04; } }           // the other hand relaxes, with a soft bend

    } else {
      const Ti=T0+STEP*d, tau=t-Ti, amp=1-.045*(d-1);
      const c=bell(tau,-.2,.02);                                         // anticipation: dip down first
      p.hy+=.022*c; p.la-=.06*c; p.ra+=.06*c;
      const hold=o.wave?.6:.36;
      if(tau>=0&&tau<hold){ p.la=lerp(p.la,UP.la,amp);p.lb=lerp(p.lb,UP.lb,amp);p.ra=lerp(p.ra,UP.ra,amp);p.rb=lerp(p.rb,UP.rb,amp);
        if(o.wave){const w=Math.sin(2*Math.PI*1.7*tau)*ss(seg(tau,0,.2));p.lb+=.5*w;p.rb+=.5*w;} }
      p.lean+=-dir*.05*bell(tau,0,.5);                                    // nudged by the wave
      const tl=T0+1.45+.07*d, L=ss(seg(t,tl,tl+.45)), k=1-.07*(d-1);      // finally: the whole row looks at the one that changed
      p.lean+=dir*.12*L*k; p.head+=dir*.22*L*k; p.hx+=dir*.018*L;
    }
    return p;
  };
}

// ---------------- Text ----------------
let TXT=null;   // for window.TEXTS: which text this frame drew, and where
function text(s,x,y,{size=28,w=500,col=C.ink,font=EN,align='left',track=0,a=1}={}){
  if(a<=0)return;
  g.save();g.globalAlpha=clamp(a);g.font=`${w} ${size}px ${font}`;g.fillStyle=col;g.textAlign=align;g.textBaseline='alphabetic';
  g.letterSpacing=track+'px';g.fillText(s,x,y);
  if(TXT){const m=g.measureText(s),x0=align==='left'?x:align==='right'?x-m.width:x-m.width/2;TXT.push({id:s,text:s,x0,y0:y-size*.8,x1:x0+m.width,y1:y+size*.25});}
  g.restore();
}
function arrowHead(x,y,ang,len,col,lw){
  g.save();g.strokeStyle=col;g.lineWidth=lw;g.lineCap='round';g.lineJoin='round';
  g.beginPath();g.moveTo(x+Math.cos(ang+2.55)*len,y+Math.sin(ang+2.55)*len);g.lineTo(x,y);
  g.lineTo(x+Math.cos(ang-2.55)*len,y+Math.sin(ang-2.55)*len);g.stroke();g.restore();
}

// ---------------- Ground wire: the row stands on one "system line", and the change runs along it ----------------
function wire(xs,y,s,T0,STEP,t,{ext=70}={}){
  const x0=xs[0]-ext,x1=xs[xs.length-1]+ext;
  g.save();g.lineCap='round';g.strokeStyle=C.tint;g.lineWidth=LW;
  g.beginPath();g.moveTo(x0,y);g.lineTo(x1,y);g.stroke();
  // pulse: runs from the source to both sides; its head reaches each node at the same time as the node lights
  const v=(xs[1]-xs[0])/STEP, run=t-(T0-.02);
  if(run>0){
    g.strokeStyle=C.sig;
    for(const sgn of [-1,1]){
      const head=xs[s]+sgn*run*v, tail=xs[s]+sgn*Math.max(0,run*v-170);
      const lim=sgn<0?x0:x1, h=sgn<0?Math.max(head,lim):Math.min(head,lim), tl=sgn<0?Math.max(tail,lim):Math.min(tail,lim);
      if(Math.abs(h-tl)>1){g.beginPath();g.moveTo(tl,y);g.lineTo(h,y);g.stroke();}
    }
  }
  xs.forEach((x,i)=>{
    const Ti=i===s?T0-.05:T0+STEP*Math.abs(i-s), on=ss(seg(t,Ti-.02,Ti+.1)), pop=bell(t,Ti-.02,Ti+.3);
    g.beginPath();g.arc(x,y,9.5+5*pop,0,Math.PI*2);g.fillStyle=mix(C.tint,C.sig,on);g.fill();
    if(on<.99){g.beginPath();g.arc(x,y,4.5*(1-on),0,Math.PI*2);g.fillStyle=C.paper;g.fill();}
  });
  g.restore();
}

// ================= Scenes =================
// ================= Opening shot S1 on its own (0–10 s); the whole film Six Hands Away is in full.js =================
// This scene draws only S1; the other shots are drawn as grey placeholder cards.
// ?scene=film&from=0&to=10 → page time t maps to film time from + t.
const FROM = 0, TO = 10;

// Step response of a damped spring: 0 → 1, overshoots once and settles (used for popping up and for raising hands)
function popS(tau,w=17,z=.45){ if(tau<=0)return 0; const wd=w*Math.sqrt(1-z*z); return 1-Math.exp(-z*w*tau)*(Math.cos(wd*tau)+z*w/wd*Math.sin(wd*tau)); }
const L2D=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t)];
// Elbow of an arm: two-segment IK, the elbow always points down (holding hands, the arm hangs like a sagging hose; raised, the elbow points out and down)
function elbow(Sh,Hn,L1,L2){
  let dx=Hn[0]-Sh[0],dy=Hn[1]-Sh[1],d=Math.hypot(dx,dy)||1e-6;
  if(d>=L1+L2) return [Sh[0]+dx/d*L1*d/(L1+L2), Sh[1]+dy/d*L1*d/(L1+L2)];
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  let nx=-dy/d,ny=dx/d; if(ny<0){nx=-nx;ny=-ny}
  return [Sh[0]+a*dx/d+nx*h, Sh[1]+a*dy/d+ny*h];
}

// ---------------- S1: you and a stranger; the people in between pop up one by one and join hands ----------------
const S1 = {
  gy:868, S:360, xs:[360,560,760,960,1160,1360,1560],
  appear:[.5,1.95,2.95,3.7,4.2,4.7,1.0],      // time figure i pops up (0 = you, 6 = the stranger)
  clasp:[2.5,3.5,4.25,4.75,5.25,5.75],        // clasp k (k = 1..6, between figures k-1 and k), on the 120 bpm grid, faster and faster
  P0:6.0, P1:6.75,                            // the red runs from "you" to "the stranger": one sixteenth note per link
  LIFT:7.0, WAVE:.0625,                       // the whole row raises its joined hands, left to right
};
S1.lineY = S1.gy + 40;
S1.pulseAt = k => S1.P0 + (S1.P1 - S1.P0) * k / 6;        // time the red reaches figure k's shoulder
S1.liftAt  = k => S1.LIFT + S1.WAVE * (k - 1);            // clasp k starts to rise
S1.linkX   = k => (S1.xs[k-1] + S1.xs[k]) / 2;

function s1Target(i,t){
  const p=rest(), ph=i*1.93+.4, {clasp,appear}=S1;
  p.hx+=.004*Math.sin(t*1.25+ph); p.lean+=.01*Math.sin(t*1.05+ph*1.3);
  p.hy+=.004*(.5+.5*Math.sin(t*2.1+ph)); p.la-=.03*Math.sin(t*1.5+ph); p.ra+=.03*Math.sin(t*1.5+ph+.7);
  // a figure that just popped up first looks left at the one it will take by the hand
  if(i>=1&&i<=5){ const c=clasp[i-1], L=ss(seg(t,appear[i]+.08,appear[i]+.32))*(1-ss(seg(t,c+.2,c+.55)));
    p.head-=.18*L; p.lean-=.04*L; }
  // the stranger: after popping up, glances left (waiting to be joined)
  if(i===6){ const L=ss(seg(t,1.4,1.75))*(1-ss(seg(t,S1.P1+.05,S1.P1+.4))); p.head-=.12*L; }
  // clasp: pull back a little first (anticipation); once joined, both figures are tugged toward each other, then spring back
  for(let k=1;k<=6;k++){ let dir=0; if(i===k-1)dir=1; else if(i===k)dir=-1; else continue;
    const c=clasp[k-1];
    p.lean-=dir*.035*bell(t,c-.42,c-.2);
    const tug=bell(t,c-.04,c+.42); p.lean+=dir*.07*tug; p.hy+=.006*tug; }
  // nod as the red passes (a slight dip)
  const tp=S1.pulseAt(i); p.hy+=.02*bell(t,tp-.03,tp+.24); p.head+=.05*bell(t,tp-.03,tp+.3);
  // the stranger is joined: a small hop
  if(i===6){ const h=Math.sin(Math.PI*seg(t,S1.P1+.02,S1.P1+.24)); if(h>0){p.lfy=p.rfy=.05*h;p.hy-=.05*h;}
    p.hy+=.03*bell(t,S1.P1-.12,S1.P1+.03); }
  // lift: dip first, then straighten together; the free hands at both ends go up too
  const lk=Math.min(6,Math.max(1,i)), lt=S1.liftAt(lk);
  p.hy+=.03*bell(t,lt-.2,lt+.04);
  if(i===0&&t>=S1.liftAt(1)-.02){ p.la=UP.la; p.lb=UP.lb; p.lean=-.015; }
  if(i===6&&t>=S1.liftAt(6)-.02){ p.ra=UP.ra; p.rb=UP.rb; p.lean=.015; }
  return p;
}

// Geometry of one clasp: both hands reach from where they are to the meeting point; once joined, the control points of both arms line up through it → one continuous hose
function linkGeo(k,t,J,sc){
  const {clasp,S}=S1, c=clasp[k-1], i=k-1, j=k, A=J[i], B=J[j];
  let r=seg(t,c-.3,c); r=r<.3? -.10*Math.sin(Math.PI*r/.3) : ss((r-.3)/.7);   // pull back a little before reaching
  const lift=popS(t-S1.liftAt(k),15,.5);
  const tc=t-c, bounce=tc>0? .045*Math.exp(-tc*6)*Math.sin(tc*21) : 0;          // rebound of the clasp
  const Pc=[(A.Sh[0]+B.Sh[0])/2, (A.Sh[1]+B.Sh[1])/2 + (lerp(.17,-.085,lift)+bounce)*S];
  const hi=L2D(A.aR[1],Pc,r), hj=L2D(B.aL[1],Pc,r);
  const Ei=elbow(A.Sh,hi,GEO.upper*S*sc[i],GEO.fore*S*sc[i]), Ej=elbow(B.Sh,hj,GEO.upper*S*sc[j],GEO.fore*S*sc[j]);
  let Qi=ctrl(A.Sh,Ei,hi,FIGS.A.k), Qj=ctrl(B.Sh,Ej,hj,FIGS.A.k);
  const jw=r>=1?ss(seg(t,c,c+.14)):0;
  if(jw>0){ let d=[Qj[0]-Qi[0],Qj[1]-Qi[1]], l=Math.hypot(d[0],d[1])||1; d=[d[0]/l,d[1]/l];
    const li=Math.hypot(Pc[0]-Qi[0],Pc[1]-Qi[1]), lj=Math.hypot(Qj[0]-Pc[0],Qj[1]-Pc[1]);
    Qi=L2D(Qi,[Pc[0]-d[0]*li,Pc[1]-d[1]*li],jw); Qj=L2D(Qj,[Pc[0]+d[0]*lj,Pc[1]+d[1]*lj],jw); }
  return { Si:A.Sh, Qi, hi, Sj:B.Sh, Qj, hj, Pc, joined:r>=1 };
}
// Sample a quadratic curve (to measure length and draw the red front)
function quadPts(A,Q,E,n=16){ const o=[]; for(let i=0;i<=n;i++)o.push(qpt(A,Q,E,i/n)); return o; }
function polyLen(P){ let L=0; for(let i=1;i<P.length;i++)L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]); return L; }
function strokePoly(P,upto){ // stroke along the polyline up to length upto
  g.beginPath(); g.moveTo(P[0][0],P[0][1]); let L=0;
  for(let i=1;i<P.length;i++){ const s=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);
    if(L+s>=upto){ const u=(upto-L)/s; g.lineTo(lerp(P[i-1][0],P[i][0],u),lerp(P[i-1][1],P[i][1],u)); break; }
    g.lineTo(P[i][0],P[i][1]); L+=s; }
  g.stroke();
}

function eo3(x){x=clamp(x);return 1-Math.pow(1-x,3)}
function eio3(x){x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2}

// shots other than S1: a grey card with the shot number



{


const FROM = 0, TO = 52;
const FILM_DUR = 52;                                                  // 50 s story + the end card held on the globe

// ---------------- voice-over and subtitles (voice/lines.json, durations from voice/dur.json) ----------------
const VO = [], SUBS = [];

// ---------------- small helpers ----------------
const TAU = Math.PI * 2;
const V = { add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]], mul: (a, k) => [a[0] * k, a[1] * k],
  len: a => Math.hypot(a[0], a[1]), norm: a => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; } };
const eo = x => { x = clamp(x); return 1 - Math.pow(1 - x, 3); };
const eio = x => { x = clamp(x); return x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
const lerpZ = (a, b, u) => Math.exp(lerp(Math.log(a), Math.log(b), u));        // zoom is interpolated in log space
function idle(seed, t) {
  const p = rest(), ph = seed * 1.93 + .4;
  p.hx += .004 * Math.sin(t * 1.25 + ph); p.lean += .012 * Math.sin(t * 1.05 + ph * 1.3);
  p.hy += .004 * (.5 + .5 * Math.sin(t * 2.1 + ph)); p.la -= .03 * Math.sin(t * 1.5 + ph); p.ra += .03 * Math.sin(t * 1.5 + ph + .7);
  p.head += .05 * Math.sin(t * .7 + ph * 2.1);
  return p;
}
// elbow of a two-bone arm, bent towards `down` (the figure's feet side)
function elbowD(Sh, Hn, L1, L2, down) {
  let dx = Hn[0] - Sh[0], dy = Hn[1] - Sh[1], d = Math.hypot(dx, dy) || 1e-6;
  if (d >= L1 + L2) return [Sh[0] + dx * L1 / (L1 + L2), Sh[1] + dy * L1 / (L1 + L2)];
  const a = (L1 * L1 - L2 * L2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, L1 * L1 - a * a));
  let nx = -dy / d, ny = dx / d; if (nx * down[0] + ny * down[1] < 0) { nx = -nx; ny = -ny; }
  return [Sh[0] + a * dx / d + nx * h, Sh[1] + a * dy / d + ny * h];
}

// ---------------- entities ----------------
// A person: {x, y (feet), rot (0 = upright; radial on rings), S, appear, col(T), fill(T), pose(T), lws?}
// Joints are computed in the person's own frame and mapped to the world.
function wJ(e, T) {
  const sc = popS(T - e.appear); if (sc <= .01) return null;
  const S = e.S * sc, p = e.pose(T), j = joints({ x: 0, gy: 0, S }, p);
  const c = Math.cos(e.rot || 0), s = Math.sin(e.rot || 0), M = q => [e.x + c * q[0] - s * q[1], e.y + s * q[0] + c * q[1]];
  return { S, sc, p, Sh: M(j.Sh), aL: [M(j.aL[0]), M(j.aL[1])], aR: [M(j.aR[0]), M(j.aR[1])], head: M(j.Hd), down: [-s, c] };
}
// A handshake between a (its right hand) and b (its left hand):
// {a, b, c: clasp time, rel?: release time, sag(T): how far the joined hands hang below the shoulders (× S; negative = lifted),
//  over: [{t0, t1, f0?, f1?, rev?}] red runs along the joined arms (t0→t1), fading back to ink between f0 and f1}
function linkGeoW(L, T, A, B) {
  const c = L.c;
  let r = seg(T, c - .3, c); r = r < .3 ? -.10 * Math.sin(Math.PI * r / .3) : ss((r - .3) / .7);
  if (L.rel != null) r = Math.min(r, 1 - ss(seg(T, L.rel, L.rel + .32)));
  const joined = T >= c && (L.rel == null || T < L.rel);
  const down = V.norm(V.add(A.down, B.down)), S = (A.S + B.S) / 2;
  const tc = T - c, bounce = tc > 0 && joined ? .045 * Math.exp(-tc * 6) * Math.sin(tc * 21) : 0;
  const mid = V.mul(V.add(A.Sh, B.Sh), .5), Pc = V.add(mid, V.mul(down, ((L.sag ? L.sag(T) : .17) + bounce) * S));
  const hi = L2D(A.aR[1], Pc, r), hj = L2D(B.aL[1], Pc, r);
  const Ei = elbowD(A.Sh, hi, GEO.upper * A.S, GEO.fore * A.S, down), Ej = elbowD(B.Sh, hj, GEO.upper * B.S, GEO.fore * B.S, down);
  let Qi = ctrl(A.Sh, Ei, hi, FIGS.A.k), Qj = ctrl(B.Sh, Ej, hj, FIGS.A.k);
  const jw = joined ? ss(seg(T, c, c + .14)) : 0;
  if (jw > 0) {
    const d = V.norm(V.sub(Qj, Qi)), li = V.len(V.sub(Pc, Qi)), lj = V.len(V.sub(Qj, Pc));
    Qi = L2D(Qi, V.sub(Pc, V.mul(d, li)), jw); Qj = L2D(Qj, V.add(Pc, V.mul(d, lj)), jw);
  }
  return { Si: A.Sh, Qi, hi, Sj: B.Sh, Qj, hj, Pc, joined };
}
const engaged = (L, T) => T >= L.c - .3 && (L.rel == null || T < L.rel + .32);
function lwOf(e, J) { return Math.max(1.2, FIGS.A.w * (e.lws ?? clamp(Math.sqrt(J.S / 380), .6, 1.05)) * clamp(J.sc * 1.6)); }
function pathOf(G) { return quadPts(G.Si, G.Qi, G.hi).concat(quadPts(G.hj, G.Qj, G.Sj).slice(1)); }

// draw a group: links first (behind), red runs on top of them, then people (minus the arms that are holding hands)
function drawGroup(P, Ls, T, o = {}) {
  const J = P.map(e => wJ(e, T)), alpha = o.alpha ?? 1;
  if (alpha <= 0) return { J, G: [] };
  g.save(); g.globalAlpha = alpha;
  const G = [];
  for (const L of Ls) {
    const A = J[L.a], B = J[L.b];
    if (!A || !B || !engaged(L, T)) continue;
    const geo = linkGeoW(L, T, A, B); G.push([L, geo]);
    g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = P[L.a].col(T); g.lineWidth = lwOf(P[L.a], A);
    g.beginPath(); g.moveTo(geo.Si[0], geo.Si[1]); g.quadraticCurveTo(geo.Qi[0], geo.Qi[1], geo.hi[0], geo.hi[1]); g.stroke();
    g.strokeStyle = P[L.b].col(T); g.lineWidth = lwOf(P[L.b], B);
    g.beginPath(); g.moveTo(geo.hj[0], geo.hj[1]); g.quadraticCurveTo(geo.Qj[0], geo.Qj[1], geo.Sj[0], geo.Sj[1]); g.stroke();
  }
  for (const [L, geo] of G) {
    if (!geo.joined || !L.over) continue;
    const pts = pathOf(geo), len = polyLen(pts);
    for (const ov of L.over) {
      const f = seg(T, ov.t0, ov.t1); if (f <= 0) continue;
      const vis = 1 - seg(T, ov.f0 ?? 1e9, ov.f1 ?? 1e9 + 1); if (vis <= 0) continue;
      g.strokeStyle = mix(C.ink, C.sig, vis); g.lineWidth = lwOf(P[L.a], J[L.a]) + .6;
      strokePoly(ov.rev ? pts.slice().reverse() : pts, f * len);
    }
  }
  P.forEach((e, i) => {
    const j = J[i]; if (!j) return;
    let noL = false, noR = false;
    for (const L of Ls) { if (!engaged(L, T) || !J[L.a] || !J[L.b]) continue; if (L.a === i) noR = true; if (L.b === i) noL = true; }
    g.save(); g.translate(e.x, e.y); g.rotate(e.rot || 0);
    figure({ x: 0, gy: 0, S: j.S, col: e.col(T), fill: e.fill(T), lwk: clamp(j.sc * 1.6), lws: e.lws, noL, noR }, j.p);
    g.restore();
  });
  g.restore();
  return { J, G };
}
// a point at fraction u along a joined link (for the envelope)
function alongLink(geo, u) {
  const pts = pathOf(geo), len = polyLen(pts); let L = 0, target = u * len;
  for (let i = 1; i < pts.length; i++) { const s = V.len(V.sub(pts[i], pts[i - 1]));
    if (L + s >= target) { const k = (target - L) / s; return [L2D(pts[i - 1], pts[i], k), Math.atan2(pts[i][1] - pts[i - 1][1], pts[i][0] - pts[i - 1][0])]; }
    L += s; }
  return [pts[pts.length - 1], 0];
}
function envelope(x, y, w, ang, grey) {
  const h = w * .68;
  g.save(); g.translate(x, y); g.rotate(ang);
  g.lineJoin = 'round'; g.lineCap = 'round'; g.lineWidth = w * .075;
  g.fillStyle = grey ? C.tint : C.paper; g.strokeStyle = grey ? C.mute : C.ink;
  g.beginPath(); g.roundRect(-w / 2, -h / 2, w, h, w * .08); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(-w / 2 + w * .06, -h / 2 + h * .1); g.lineTo(0, h * .08); g.lineTo(w / 2 - w * .06, -h / 2 + h * .1); g.stroke();
  g.restore();
}

// ---------------- HUD text: slides up into place, leaves by fading ----------------
function hud(s, x, y, o, tin, tout = 1e9, dy = 16) {
  const a = eo(seg(T_NOW, tin, tin + .38)) * (1 - seg(T_NOW, tout, tout + .3));
  if (a <= 0) return;
  text(s, x, y + dy * (1 - eo(seg(T_NOW, tin, tin + .45))), { ...o, a });
}
let T_NOW = 0;

// =============================== W1: S1 + S2 ===============================
const S0 = 360;
const ROWS_GY = [-1080, -460, 160, 780], ROWS_DX = [-60, 40, -20, 0];
// row 3 = the S1 chain (you → stranger); rows 0–2 pop in during the pull-back
const R3 = { xs: S1.xs, gy: 780 };
// letters (S2): start time per row, failing link (0 = arrives)
const LET = [{ s: 12.0, fail: 2 }, { s: 11.85, fail: 4 }, { s: 12.25, fail: 5 }, { s: 12.6, fail: 0 }];
const HOP = .62, MOVE = .38;                                          // per handshake: travel .38 s, then .24 s in someone's hand
const letAt = (r, k) => LET[r].s + (k - 1) * HOP;                    // envelope leaves person k-1 along link k
const ARRIVE = letAt(3, 6) + MOVE;                                   // ≈ 16.08
const COUNT5 = 21.2;                                                  // "about five people": the five in between light up
function s1Full(i, t) {
  const p = s1Target(i, Math.min(t, 9.9));
  if (t > 9.9) {                                                     // after the hook: arms back down, idle
    const q = idle(i + 30, t), u = ss(seg(t, 9.9, 10.5));
    for (const k of KEYS) if (k in q) p[k] = lerp(p[k], q[k], u);
  }
  // envelope passes: a small dip when it lands in this person's hand
  for (let k = 1; k <= 6; k++) { const ta = letAt(3, k) + MOVE; if (i === k) { p.hy += .02 * bell(t, ta - .05, ta + .3); p.head += .06 * bell(t, ta - .05, ta + .4); } }
  if (i === 6) { const h = Math.sin(Math.PI * seg(t, ARRIVE + .02, ARRIVE + .26)); if (h > 0) { p.lfy = p.rfy = .05 * h; p.hy -= .05 * h; } }
  return p;
}
let SIM1 = null;
const W1P = [], W1L = [];                                             // per row: people and links
ROWS_GY.forEach((gy, r) => {
  const P = [], Ls = [];
  for (let i = 0; i < 7; i++) {
    const x = (r === 3 ? S1.xs[i] : S1.xs[i] + ROWS_DX[r]);
    const appear = r === 3 ? S1.appear[i] : 9.85 + r * .14 + i * .045;
    const e = { x, y: gy, rot: 0, S: S0, appear };
    if (r === 3) {
      e.pose = T => SIM1.at(Math.min(T, 24.4))[i];
      if (i === 0) { e.col = () => C.sig; e.fill = () => C.sig; }
      else if (i === 6) { e.col = T => T < 10.2 ? mix(C.ink, C.sig, ss(seg(T, S1.P1 - .02, S1.P1 + .1))) : mix(C.sig, C.ink, ss(seg(T, 10.2, 10.7))) ;
        e.fill = T => T < 10.2 ? mix(C.paper, C.sig, ss(seg(T, S1.P1 - .02, S1.P1 + .1))) : T < ARRIVE ? mix(C.sig, C.paper, ss(seg(T, 10.2, 10.7))) : mix(C.paper, C.sig, ss(seg(T, ARRIVE, ARRIVE + .12))); }
      else { const t0 = COUNT5 + .12 * (i - 1); e.col = T => mix(C.ink, C.sig, ss(seg(T, t0, t0 + .15)) * (1 - ss(seg(T, 22.6, 23.1)))); e.fill = () => C.paper; }
    } else {
      e.pose = T => {
        const p = idle(r * 7 + i, T);
        for (let k = 1; k <= 6; k++) { const ta = letAt(r, k) + MOVE; if (i === k && (!LET[r].fail || k < LET[r].fail)) p.hy += .02 * bell(T, ta - .05, ta + .3); }
        if (LET[r].fail) {                                          // the one who let go looks down at the dropped letter
          const ft = letAt(r, LET[r].fail) + MOVE * .5, who = LET[r].fail - 1;
          if (i === who) { const u = ss(seg(T, ft + .1, ft + .5)); p.head += .35 * u; p.lean += .08 * u; p.hy += .015 * u; }
        }
        return p;
      };
      e.col = () => C.ink; e.fill = () => C.paper;
    }
    P.push(e);
  }
  for (let k = 1; k <= 6; k++) {
    const L = { a: k - 1, b: k };
    if (r === 3) {
      L.c = S1.clasp[k - 1];
      L.sag = T => { const lifted = lerp(.17, -.085, popS(T - S1.liftAt(k), 19, .5)); return T < 9.9 ? lifted : lerp(lifted, .17, eio(seg(T, 9.9, 10.6))); };
      L.over = [{ t0: S1.pulseAt(k - 1), t1: S1.pulseAt(k), f0: 10.1, f1: 10.7 }, { t0: letAt(3, k), t1: letAt(3, k) + MOVE }];
    } else {
      L.c = 10.2 + r * .14 + k * .07;
      L.sag = T => .17 + .01 * Math.sin(T * 1.3 + k + r);
      if (LET[r].fail === k) L.rel = letAt(r, k) + MOVE * .5;
      L.over = [{ t0: letAt(r, k), t1: letAt(r, k) + (LET[r].fail === k ? MOVE * .5 : MOVE) }];
      if (LET[r].fail && k > LET[r].fail) L.over = [];
    }
    Ls.push(L);
  }
  W1P.push(P); W1L.push(Ls);
});
function drawW1(T) {
  const lineDraw = eio(seg(T, 0, .85));
  // system lines (row 3 draws in at the start; the others with their row)
  ROWS_GY.forEach((gy, r) => {
    const x0 = W1P[r][0].x - 160, x1 = W1P[r][6].x + 160, ly = gy + 40;
    const u = r === 3 ? lineDraw : eio(seg(T, 9.85 + r * .14, 10.6 + r * .14));
    if (u <= 0) return;
    g.save(); g.lineCap = 'round'; g.strokeStyle = C.tint; g.lineWidth = LW; g.beginPath(); g.moveTo(x0, ly); g.lineTo(lerp(x0, x1, u), ly); g.stroke(); g.restore();
    // nodes between people: grow at each handshake, red when the red has passed
    for (let k = 1; k <= 6; k++) {
      const L = W1L[r][k - 1], x = (W1P[r][k - 1].x + W1P[r][k].x) / 2, on = popS(T - L.c, 20, .5); if (on <= 0) continue;
      let red = 0;
      if (r === 3) red = ss(seg(T, S1.pulseAt(k - .5) - .02, S1.pulseAt(k - .5) + .08)) * (1 - ss(seg(T, 10.1, 10.7)));
      const tl = letAt(r, k) + MOVE * .5, ok = !LET[r].fail || k < LET[r].fail;
      if (ok) red = Math.max(red, ss(seg(T, tl - .02, tl + .08)));
      g.beginPath(); g.arc(x, ly, (8.5 + 4 * (r === 3 ? bell(T, S1.pulseAt(k - .5) - .02, S1.pulseAt(k - .5) + .3) : 0)) * on, 0, TAU);
      g.fillStyle = mix(C.tint, C.sig, red); g.fill();
      if (r === 3) { const tp = S1.pulseAt(k - .5), na = ss(seg(T, tp, tp + .18)) * (1 - ss(seg(T, 9.7, 10.05)));
        if (na > 0) text(String(k), x, ly + 58 + 10 * (1 - ss(seg(T, tp, tp + .18))), { size: 32, w: 600, col: C.sig, align: 'center', a: na }); }
    }
  });
  // names at the two ends of the hook chain (world space; they leave before the pull-back makes them small)
  const nameA = (t0) => ss(seg(T, t0 + .25, t0 + .6)) * (1 - ss(seg(T, 9.6, 9.95)));
  const ya = nameA(S1.appear[0]), sa = nameA(S1.appear[6]);
  text('KAMU', R3.xs[0] - 96, R3.gy - 150, { size: 22, w: 600, col: C.mute, align: 'right', track: 3, a: ya });
  text('ORANG ASING', R3.xs[6] + 96, R3.gy - 150, { size: 22, w: 600, col: C.mute, align: 'left', track: 3, a: sa });
  // people + hands; non-focus people fade towards paper when the camera pushes into "you" (focus shift)
  // focus shift before S3: everyone but "you" fades out, "you" lets go and stays
  const dim = ss(seg(T, 22.9, 23.7));
  const groups = W1P.map((P, r) => drawGroup(P, W1L[r], T, { alpha: 1 - dim }));
  if (dim > 0) {
    const e = W1P[3][0], j = groups[3].J[0];
    g.save(); g.globalAlpha = dim; g.translate(e.x, e.y); figure({ x: 0, gy: 0, S: j.S, col: C.sig, fill: C.sig }, j.p); g.restore();
  }
  // envelopes
  LET.forEach((Lt, r) => {
    const G = groups[r].G, P = W1P[r];
    if (T < Lt.s - .4 || T > 23.6) return;
    const W_ = 86, J = groups[r].J;
    let pos = null, ang = 0, grey = false;
    const kNow = clamp(Math.floor((T - Lt.s) / HOP) + 1, 1, 6), local = T - letAt(r, kNow);
    const chest = i => J[i] ? [J[i].Sh[0], J[i].Sh[1] + J[i].S * .2] : null;     // held in front of the body
    const geoOf = k => { const it = G.find(([L]) => L.b === k); return it ? it[1] : null; };
    if (T < Lt.s) pos = chest(0);
    else if (Lt.fail && T >= letAt(r, Lt.fail) + MOVE * .5) {         // dropped: falls to the line, greys out
      const ft = letAt(r, Lt.fail) + MOVE * .5, x = (P[Lt.fail - 1].x + P[Lt.fail].x) / 2;
      const y0 = ROWS_GY[r] - S0 * .5, y1 = ROWS_GY[r] + 40 - W_ * .34 - 4, u = clamp((T - ft) / .5);
      pos = [x + 30 * u, lerp(y0, y1, u * u)]; ang = .5 * u + .3 * Math.sin(u * 7) * (1 - u); grey = T > ft + .45;
    } else if (local < MOVE && !(T >= ARRIVE && !Lt.fail)) {         // hand to hand: chest → the joined hands → the next chest
      const geo = geoOf(kNow), A = chest(kNow - 1), B = chest(kNow);
      if (geo && A && B) { const u = eio(local / MOVE), ctl = (Lt.fail === kNow) ? geo.Pc : V.add(geo.Pc, [0, -30]);
        pos = qpt(A, ctl, B, Lt.fail === kNow ? Math.min(u, .5) : u); const d = qder(A, ctl, B, u); ang = Math.atan2(d[1], d[0]) * .3; }
    } else pos = chest(T >= ARRIVE && !Lt.fail ? 6 : kNow);
    if (pos) envelope(pos[0], pos[1], W_, ang, grey);
  });
  // "about five people": numbers over the five in between, on the arriving chain
  for (let i = 1; i <= 5; i++) {
    const t0 = COUNT5 + .12 * (i - 1), a = ss(seg(T, t0, t0 + .16)) * (1 - ss(seg(T, 23.0, 23.4)));
    if (a > 0) text(String(i), W1P[3][i].x, R3.gy - S0 * 1.08 + 20 * (1 - eo(seg(T, t0, t0 + .3))), { size: 92, w: 600, col: C.sig, align: 'center', a });
  }
}
// W1 camera: S1 still → pull back to the four chains → slow drift → push into "you"
const CAM2 = { x: 1446, y: -166, z: .37 };
const YOU1 = [S1.xs[0], R3.gy - S0 * .5];
function camW1(T) {
  if (T < 9.65) return { x: 960, y: 540, z: 1 };
  if (T < 11.7) { const u = eio(seg(T, 9.65, 11.7)); return { x: lerp(960, CAM2.x, u), y: lerp(540, CAM2.y, u), z: lerpZ(1, CAM2.z, u) }; }
  const drift = seg(T, 11.7, 22.8);
  const base = { x: CAM2.x - 30 * drift, y: CAM2.y + 25 * drift, z: CAM2.z * (1 + .012 * drift) };
  if (T < 22.8) return base;
  const u = eio(seg(T, 22.8, 24.0));
  return { x: lerp(base.x, YOU1[0], u), y: lerp(base.y, YOU1[1], u), z: lerpZ(base.z, 1.25, u) };
}

// =============================== W3: S3 rings ===============================
const GR = 2.5, RING_N = 16, R1 = 430, SR1 = 300;
const C3 = YOU1.slice();                                              // ring centre = your body
const RING_T = [24.75, 29.45, 33.3, 33.9, 34.55];               // outer rings pop in once the camera has nearly framed them                      // each ring starts forming
const ZR = k => 390 / ((R1 + SR1) * Math.pow(GR, k));                 // zoom that frames ring k (0-based)
const RINGS = RING_T.map((A, k) => {
  const R = R1 * Math.pow(GR, k), S = SR1 * Math.pow(GR, k), P = [], Ls = [], red = k === 4;
  const sweep = k < 2 ? .55 : .42;
  for (let i = 0; i < RING_N; i++) {
    const th = TAU * i / RING_N + (k % 2 ? Math.PI / RING_N : 0);
    P.push({ x: C3[0] + R * Math.sin(th), y: C3[1] - R * Math.cos(th), rot: th, S, lws: S / 360 * .97, appear: A + sweep * i / RING_N,
      pose: T => idle(k * 20 + i, T), col: () => red ? C.sig : C.ink, fill: () => C.paper });
  }
  const close = A + .25 + sweep + .08;
  for (let i = 0; i < RING_N; i++) {
    const L = { a: i, b: (i + 1) % RING_N, c: i === RING_N - 1 ? close : A + .25 + sweep * (i + 1) / RING_N, sag: T => .17 };
    // when the ring closes, a red flash runs round it from the closing pair
    const ord = (RING_N - 1 - i + RING_N) % RING_N, half = RING_N / 2;
    const dd = Math.min(ord, RING_N - ord), t0 = close + .02 + dd * .035;
    L.over = red ? [] : [{ t0, t1: t0 + .05, f0: close + .75, f1: close + 1.2, rev: ord > half }];
    Ls.push(L);
  }
  return { R, S, P, Ls, A, close };
});
const YOU3 = { x: S1.xs[0], y: R3.gy, rot: 0, S: S0, appear: -1, pose: T => T < 24.4 ? SIM1.at(T)[0] : idle(30, T), col: () => C.sig, fill: () => C.sig };
function drawW3(T) {
  const away = 1 - ss(seg(T, 37.42, 37.6));                           // the rings step aside as we dive into your head
  for (let k = RINGS.length - 1; k >= 0; k--) drawGroup(RINGS[k].P, RINGS[k].Ls, T, { alpha: away });
  drawGroup([YOU3], [], T);
}
const YOU3_HEAD = [S1.xs[0], R3.gy - S0 * (GEO.hipH + GEO.spine + GEO.headR)];
function camW3(T) {
  const off = (800 - 960);                                            // keep the rings left of centre: the count lives on the right
  let z;
  if (T < 25.4) z = lerpZ(1.25, ZR(0), eio(seg(T, 24.0, 25.4)));
  else if (T < 29.35) z = ZR(0);
  else if (T < 32.9) z = lerpZ(ZR(0), ZR(1), eio(seg(T, 29.35, 30.5)));
  else if (T < 33.5) z = lerpZ(ZR(1), ZR(2), eio(seg(T, 32.9, 33.5)));
  else if (T < 34.1) z = lerpZ(ZR(2), ZR(3), eio(seg(T, 33.5, 34.1)));
  else z = lerpZ(ZR(3), ZR(4), eio(seg(T, 34.1, 34.85)));
  z *= 1 + .035 * seg(T, 34.85, 37.15);                                // a slow push while the count holds
  const u0 = eio(seg(T, 24.0, 25.4));
  let cx = lerp(YOU1[0], C3[0] - off / z, u0), cy = lerp(YOU1[1], C3[1] + 20 / z, u0);
  if (T > 37.15) {                                                    // dive into your red head: the head glides to the centre while we zoom
    const u = seg(T, 37.15, 37.75), zz = lerpZ(z, 75, u * u * u);
    const s0 = [(YOU3_HEAD[0] - cx) * z + 960, (YOU3_HEAD[1] - cy) * z + 540], sc_ = L2D(s0, [960, 540], eio(Math.min(1, u * 1.6)));
    return { x: YOU3_HEAD[0] - (sc_[0] - 960) / zz, y: YOU3_HEAD[1] - (sc_[1] - 540) / zz, z: zz };
  }
  return { x: cx, y: cy, z };
}

// =============================== W4: S4 three chains ===============================
const U4 = 118, S4S = 170, X4 = 560;
const ROW4 = [
  { gy: 360, steps: 6.0, start: 37.5, year: '1967', sub: 'letters, hand to hand', val: '≈6' },
  { gy: 590, steps: 4.74, start: 38.95, year: '2011', sub: 'Facebook · 721 million people', val: '4.74' },
  { gy: 820, steps: 3.57, start: 40.3, year: '2016', sub: 'Facebook · 1.6 billion people', val: '3.57' },
];
ROW4.forEach((R, r) => {
  const n = Math.ceil(R.steps) + 1, xs = [];
  for (let i = 0; i < n; i++) xs.push(X4 + U4 * Math.min(i, R.steps));
  const step = r === 0 ? .075 : .1;
  R.done = R.start + .12 + step * (n - 1) + .2;                      // last handshake
  R.pulse = [R.done + .05, R.done + .05 + .07 * (n - 1)];
  R.P = xs.map((x, i) => ({ x, y: R.gy, rot: 0, S: S4S, appear: i === 0 ? R.start - (r === 0 ? .5 : 0) : R.start + .12 + step * (i - 1),
    pose: T => { const p = idle(r * 9 + i + 50, T); if (i === n - 1) { const h = Math.sin(Math.PI * seg(T, R.pulse[1], R.pulse[1] + .22)); if (h > 0) { p.lfy = p.rfy = .05 * h; p.hy -= .05 * h; } } return p; },
    col: i === 0 ? () => C.sig : i === n - 1 ? T => mix(C.ink, C.sig, ss(seg(T, R.pulse[1] - .02, R.pulse[1] + .1))) : () => C.ink,
    fill: i === 0 ? () => C.sig : i === n - 1 ? T => mix(C.paper, C.sig, ss(seg(T, R.pulse[1] - .02, R.pulse[1] + .1))) : () => C.paper }));
  R.Ls = [];
  for (let k = 1; k < n; k++) {
    const c = R.start + .12 + step * (k - 1) + .2, pt = R.pulse[0] + (R.pulse[1] - R.pulse[0]) * (k - 1) / (n - 1), pt1 = R.pulse[0] + (R.pulse[1] - R.pulse[0]) * k / (n - 1);
    R.Ls.push({ a: k - 1, b: k, c, sag: T => .17, over: [{ t0: pt, t1: pt1 }] });
  }
  R.xEnd = xs[n - 1];
});
const BEND = [44.55, 45.55];                                          // the last chain bends onto the globe
function drawW4(T) {
  const fade = 1 - ss(seg(T, 44.3, 44.8));
  ROW4.forEach((R, r) => {
    const a = r === 2 ? 1 : fade; if (a <= 0) return;
    // a thin base line under each chain = its length
    const lu = eio(seg(T, R.start, R.done + .1));
    if (r < 2 || T < BEND[0]) { g.save(); g.globalAlpha = a; g.strokeStyle = C.tint; g.lineWidth = 5; g.lineCap = 'round';
      g.beginPath(); g.moveTo(X4 - 40, R.gy + 24); g.lineTo(lerp(X4 - 40, R.xEnd + 40, lu), R.gy + 24); g.stroke(); g.restore(); }
    if (r < 2 || T < BEND[0]) drawGroup(R.P, R.Ls, T, { alpha: a });
  });
}
function hudW4(T) {}
const R4H = [X4, ROW4[0].gy - S4S * (GEO.hipH + GEO.spine + GEO.headR)];
function camW4(T) {
  if (T < 38.55) { const u = seg(T, 37.75, 38.55); return { x: lerp(R4H[0], 960, eio(u)), y: lerp(R4H[1], 540, eio(u)), z: lerpZ(150, 1, eo(u)) }; }
  return { x: 960, y: 540 + 8 * seg(T, 38.55, 44.4), z: 1 + .025 * seg(T, 38.55, 44.4) };
}

// =============================== W5: S5 the globe ===============================
const R5row = ROW4[2], NR5 = R5row.P.length;                         // 5 people: you … stranger (3.57 steps)
const XC5 = (X4 + R5row.xEnd) / 2, GLOBE_R = 751, G5 = [XC5, R5row.gy + GLOBE_R];
const SIDE = 17, DTH = (TAU - (R5row.xEnd - X4) / GLOBE_R) / (2 * SIDE + 1);
const GROW0 = 45.5, GSTEP = .075, CLOSE5 = GROW0 + (SIDE - 1) * GSTEP + .32;   // ≈ 47.02
const PULSE5 = [CLOSE5 + .05, CLOSE5 + .95], LIFT5 = 48.05;
const W5P = [], W5L = [];
(function buildGlobe() {
  // the chain from S4 (bends from its straight line onto the arc)
  const th0 = (X4 - XC5) / GLOBE_R, th1 = (R5row.xEnd - XC5) / GLOBE_R;
  const order = [];                                                   // clockwise order of everyone on the globe
  R5row.P.forEach((e, i) => order.push({ src: e, th: (e.x - XC5) / GLOBE_R, i }));
  for (let j = 1; j <= SIDE; j++) order.push({ th: th1 + j * DTH, j, side: 1 });
  for (let j = SIDE; j >= 1; j--) order.push({ th: th0 - j * DTH + TAU, j, side: -1 });
  order.forEach((o, n) => {
    const th = o.th, onArc = [G5[0] + GLOBE_R * Math.sin(th), G5[1] - GLOBE_R * Math.cos(th)];
    const e = { S: S4S, pose: T => idle(n + 80, T) };
    if (o.src) {
      const line = [o.src.x, o.src.y];
      Object.defineProperty(e, 'x', { get: () => lerp(line[0], onArc[0], eio(seg(T_NOW, BEND[0], BEND[1]))) });
      Object.defineProperty(e, 'y', { get: () => lerp(line[1], onArc[1], eio(seg(T_NOW, BEND[0], BEND[1]))) });
      Object.defineProperty(e, 'rot', { get: () => th * eio(seg(T_NOW, BEND[0], BEND[1])) });
      e.appear = o.src.appear; e.col = o.src.col; e.fill = o.src.fill; e.pose = o.src.pose; e.you = o.i === 0;
    } else {
      e.x = onArc[0]; e.y = onArc[1]; e.rot = th; e.appear = GROW0 + (o.j - 1) * GSTEP;
      e.col = () => C.ink; e.fill = () => C.paper;
    }
    // lines thicken as the camera pulls back to the whole globe, so the crowd still reads
    const lw0 = clamp(Math.sqrt(S4S / 380), .6, 1.05);
    Object.defineProperty(e, 'lws', { get: () => lerp(lw0, 1.2, eio(seg(T_NOW, 45.7, 47.2))) });
    e.th = th; W5P.push(e);
  });
  const N = W5P.length, you = 0;
  for (let n = 0; n < N; n++) {
    const a = n, b = (n + 1) % N;
    // order: chain 0..4 (you … stranger), then the clockwise side, then the anticlockwise side back to you
    const CL = NR5 - 1 + SIDE, last = N - 1;                          // CL = the bottom handshake that closes the circle
    let c;
    if (n < NR5 - 1) c = R5row.Ls[n].c;
    else if (n === CL) c = CLOSE5;
    else if (n < CL) c = GROW0 + (n - (NR5 - 1)) * GSTEP + .18;         // growing clockwise from the stranger
    else c = GROW0 + (last - n) * GSTEP + .18;                        // growing anticlockwise from you
    // red runs from you both ways round the globe
    const cw = n <= CL, d = cw ? n : last - n, step = (PULSE5[1] - PULSE5[0]) / (CL + 1);
    const t0 = PULSE5[0] + d * step, t1 = t0 + step;
    const over = n < NR5 - 1 ? [...R5row.Ls[n].over.map(o => ({ ...o })), { t0, t1 }] : [{ t0, t1, rev: !cw }];
    const lt = LIFT5 + .022 * d;
    W5L.push({ a, b, c, sag: T => lerp(.17, -.085, popS(T - lt, 19, .5)), over });
  }
})();
function drawW5(T) {
  // the globe: the chain's base line becomes the globe's outline, then the globe fills when the circle closes
  const bend = eio(seg(T, BEND[0], BEND[1]));
  const grown = clamp((T - GROW0) / (CLOSE5 - GROW0));
  const th0 = (X4 - XC5) / GLOBE_R - .12, th1 = (R5row.xEnd - XC5) / GLOBE_R + .12;
  const span = lerp(0, Math.PI - th1, grown);
  g.save(); g.lineCap = 'round';
  const fill = ss(seg(T, CLOSE5, CLOSE5 + .5));
  if (fill > 0) { g.fillStyle = mix(C.paper, '#E9E4DA', fill); g.beginPath(); g.arc(G5[0], G5[1], (GLOBE_R - 24) * lerp(.94, 1, eo(seg(T, CLOSE5, CLOSE5 + .6))), 0, TAU); g.fill(); }
  g.strokeStyle = C.tint; g.lineWidth = 5;
  if (bend < 1) {                                                      // straight base line bending into an arc
    g.beginPath();
    for (let i = 0; i <= 40; i++) { const x = lerp(X4 - 40, R5row.xEnd + 40, i / 40), th = (x - XC5) / GLOBE_R;
      const L = [x, R5row.gy + 24], A = [G5[0] + (GLOBE_R - 24) * Math.sin(th), G5[1] - (GLOBE_R - 24) * Math.cos(th)], p = L2D(L, A, bend);
      i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }
    g.stroke();
  } else {
    g.beginPath(); g.arc(G5[0], G5[1], GLOBE_R - 24, th0 - span - Math.PI / 2, th1 + span - Math.PI / 2); g.stroke();
  }
  g.restore();
  drawGroup(W5P, W5L, T);
}
function camW5(T) {
  const zG = 440 / (GLOBE_R + S4S);
  const c4 = camW4(Math.min(T, 44.4));
  const chainC = [XC5, R5row.gy - S4S * .5];
  if (T < 45.65) { const u = eio(seg(T, 44.4, 45.65)); return { x: lerp(c4.x, chainC[0], u), y: lerp(c4.y, chainC[1], u), z: lerpZ(c4.z, 1.35, u) }; }
  const u = eio(seg(T, 45.65, 47.3));
  const end = { x: G5[0], y: G5[1] + (540 - 492) / zG, z: zG };
  const z = lerpZ(1.35, end.z, u) * (1 + .03 * Math.max(0, T - 47.3) / 2.7);   // the slow push keeps going under the end card
  return { x: lerp(chainC[0], end.x, u), y: lerp(chainC[1], end.y, u), z };
}

// =============================== HUD per shot ===============================
function hudS1(T) {
  const out = 9.62, L = OVR.title.length ? OVR.title : [];
  let z = 84; g.save(); g.font = '600 84px Jost'; g.letterSpacing = '-2px'; const mw = Math.max(1, ...L.map(l => g.measureText(l).width)); g.restore(); if (mw > 1500) z = Math.floor(84 * 1500 / mw);
  L.forEach((l, i) => hud(l, 116, 214 + i * z * 1.12, { size: z, w: 600, track: -2, col: i === L.length - 1 && L.length > 1 ? C.sig : C.ink }, .95 + i * .15, out));
}
function hudS2(T) {}
const COUNT = [['1', '100', 28.4], ['2', '10,000', 30.84], ['3', '1,000,000', 33.35], ['4', '100,000,000', 33.95], ['5', '10,000,000,000', 34.6]];
function hudS3(T) {}
// slides in from the right as the number is said ("count" rows): a little horizontal slide for the numbers
function hudS5(T) {
  const t0 = 46.95, up = 46 * eio(seg(T, 48.65, 49.25));
  const L = OVR.title.length ? OVR.title : [], E = OVR.end;
  let z = 92; g.save(); g.font = '600 92px Jost'; g.letterSpacing = '-2.5px'; const mw = Math.max(1, ...L.map(l => g.measureText(l).width)); g.restore(); if (mw > 740) z = Math.floor(92 * 740 / mw);
  const y0 = 566 - up - (L.length - 1) * z * 1.04;
  L.forEach((l, i) => { const a = eo(seg(T, t0 + i * .12, t0 + .5 + i * .12)); text(l, 960, y0 + i * z * 1.04 + 18 * (1 - a), { size: z, w: 600, track: -2.5, align: 'center', col: i === L.length - 1 ? C.sig : C.ink, a }); });
  const d = eo(seg(T, 48.75, 49.2));
  if (d > 0 && E.length) { g.save(); g.strokeStyle = C.tint; g.lineWidth = 3; g.lineCap = 'round'; g.beginPath(); g.moveTo(960 - 28 * d, 626); g.lineTo(960 + 28 * d, 626); g.stroke(); g.restore(); }
  E.forEach((l, i) => { const k = eo(seg(T, 48.8 + i * .1, 49.2 + i * .1)); text(l, 960, 680 + i * 44 + 12 * (1 - k), { size: 32, w: 600, col: C.ink, align: 'center', a: k }); });
}

// subtitles: bottom-left, one Chinese line and one English line, no box (the paper is clean); never over the subject
function drawSubs(T) {}

// =============================== timeline ===============================
// which world, and its camera, at film second T
function worldAt(T) { return T < 24.0 ? 1 : T < 37.75 ? 3 : T < 44.4 ? 4 : 5; }
function render(T) {
  T_NOW = T;
  paper();
  const w = worldAt(T), cam = w === 1 ? camW1(T) : w === 3 ? camW3(T) : w === 4 ? camW4(T) : camW5(T);
  g.save(); g.setTransform(cam.z, 0, 0, cam.z, W / 2 - cam.x * cam.z, H / 2 - cam.y * cam.z);
  if (w === 1) drawW1(T); else if (w === 3) drawW3(T); else if (w === 4) drawW4(T); else { if (T < BEND[1] + .2) drawW4(T); drawW5(T); }
  g.restore();
  if (T < 10.2) hudS1(T);
  if (T >= 10.3 && T < 23.5) hudS2(T);
  if (T >= 23.9 && T < 37.95) hudS3(T);
  if (T >= 38.2 && T < 44.8) hudW4(T);
  if (T >= 46.9) hudS5(T);
  drawSubs(T);
}

// ---------------- sound events (film seconds; mix_full.py reads them) ----------------
function events() {
  const E = [];
  E.push({ t: 0, type: 'line', d: .85 });
  S1.appear.forEach((a, i) => E.push({ t: a, type: 'pop', pan: (S1.xs[i] - 960) / 960 }));
  S1.clasp.forEach((c, k) => { E.push({ t: c - .3, type: 'reach', pan: (S1.linkX(k + 1) - 960) / 960 }); E.push({ t: c, type: 'clasp', k: k + 1, pan: (S1.linkX(k + 1) - 960) / 960 }); });
  for (let k = 1; k <= 6; k++) E.push({ t: S1.pulseAt(k - .5), type: 'node', k, pan: (S1.linkX(k) - 960) / 960 });
  E.push({ t: S1.P0, type: 'pulse', d: S1.P1 - S1.P0 }); E.push({ t: S1.P1, type: 'arrive', pan: .6 }); E.push({ t: S1.LIFT, type: 'lift' });
  E.push({ t: 9.65, type: 'pullback', d: 2.05 });
  for (let r = 0; r < 3; r++) E.push({ t: 10.2 + r * .14, type: 'zip', d: .5, pan: -.2 + r * .2 });
  LET.forEach((L, r) => {
    for (let k = 1; k <= 6; k++) {
      if (L.fail && k > L.fail) break;
      const ta = letAt(r, k);
      if (L.fail === k) { E.push({ t: ta + MOVE * .5, type: 'drop', pan: -.3 + .2 * k / 6 }); break; }
      E.push({ t: ta + MOVE, type: 'hand', r, k, pan: -.4 + .8 * k / 6 });
    }
  });
  E.push({ t: ARRIVE, type: 'arrive2' });
  for (let i = 1; i <= 5; i++) E.push({ t: COUNT5 + .12 * (i - 1), type: 'count', k: i });
  E.push({ t: 22.8, type: 'pushin', d: 1.2 });
  RINGS.forEach((R, k) => { E.push({ t: R.A, type: 'ring', k, d: R.close - R.A }); E.push({ t: R.close, type: 'ringclose', k }); });
  COUNT.forEach(([k, n, t]) => E.push({ t, type: 'tally', k: +k }));
  E.push({ t: 34.7, type: 'earth' });
  E.push({ t: 37.15, type: 'dive', d: .6 }); E.push({ t: 37.75, type: 'redout' });
  ROW4.forEach((R, r) => { R.Ls.forEach((L, k) => E.push({ t: L.c, type: 'clasp4', r, k })); E.push({ t: R.pulse[0], type: 'pulse4', d: R.pulse[1] - R.pulse[0], r }); E.push({ t: R.pulse[1], type: 'val', r }); });
  E.push({ t: BEND[0], type: 'bend', d: BEND[1] - BEND[0] });
  for (let j = 1; j <= SIDE; j++) E.push({ t: GROW0 + (j - 1) * GSTEP + .18, type: 'grow', j });
  E.push({ t: CLOSE5, type: 'close' }); E.push({ t: PULSE5[0], type: 'pulse5', d: PULSE5[1] - PULSE5[0] }); E.push({ t: LIFT5, type: 'lift5' });
  E.push({ t: 46.95, type: 'title' }); E.push({ t: 49.0, type: 'sign' });
  VO.forEach(([id, t, d]) => E.push({ t, type: 'vo', id, d }));
  SUBS.forEach(su => E.push({ t: su.t0, type: 'sub', t1: su.t1, zh: su.zh, en: su.en }));
  return E.sort((a, b) => a.t - b.t);
}

SIM1 = simulate(7, s1Full, -1.5, 24.5);
return { render: (t) => { g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; render(t); return cv; } };

}
}
export function film() { return FILM || (FILM = make()); }
