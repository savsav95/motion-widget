import numpy as np, wave, sys, os
SR=48000; rng=np.random.default_rng(7); out=sys.argv[1]
def save(n,x):
    x=x/ (np.max(np.abs(x))+1e-9)*0.8
    st=np.stack([x,x],1); d=(st*32767).astype(np.int16)
    with wave.open(os.path.join(out,n),'wb') as w: w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes(d.tobytes())
def lp(x,a):
    y=np.zeros_like(x);acc=0
    for i in range(len(x)): acc+=a[i]*(x[i]-acc) if hasattr(a,'__len__') else a*(x[i]-acc); y[i]=acc
    return y
def t(d): return np.arange(int(SR*d))/SR
# jet spool / takeoff roar 2.8s
tt=t(2.8); n=rng.standard_normal(len(tt)); a=np.linspace(0.02,0.25,len(tt)); r=lp(n,a)
whine=0.25*np.sin(2*np.pi*np.cumsum(np.linspace(300,1400,len(tt)))/SR)*np.linspace(0,1,len(tt))**2
env=np.minimum(1,tt/0.6)*np.minimum(1,(2.8-tt)/0.5)
save('sintesis-jet.wav',(r*3+whine*0.4)*env)
# flyby 2.2s
tt=t(2.2); r=lp(rng.standard_normal(len(tt)),0.08+0.1*np.sin(np.pi*tt/2.2)); env=np.sin(np.pi*tt/2.2)**2
save('sintesis-flyby.wav',r*env)
# sonar ping 1.6s
tt=t(1.6); p=np.sin(2*np.pi*1150*tt)*np.exp(-tt*3.2); p+=0.4*np.sin(2*np.pi*2300*tt)*np.exp(-tt*6)
d=int(0.18*SR); e=p.copy(); e[d:]+=0.35*p[:-d]; e[2*d:]+=0.15*p[:-2*d]
save('sintesis-ping.wav',e*np.minimum(1,tt/0.005))
# splash 1.4s
tt=t(1.4); n=rng.standard_normal(len(tt)); r=lp(n,0.35)*np.exp(-tt*3.5)
thump=np.sin(2*np.pi*70*tt)*np.exp(-tt*9)
save('sintesis-splash.wav',r*1.0+thump*1.2)
# wave wash 2.2s
tt=t(2.2); r=lp(rng.standard_normal(len(tt)),0.12)*(np.sin(np.pi*tt/2.2)**1.5)
save('sintesis-ombak.wav',r)
# paper flip 0.18s
tt=t(0.18); r=lp(rng.standard_normal(len(tt)),0.5)*np.exp(-tt*28)*np.minimum(1,tt/0.01)
save('sintesis-kertas.wav',r)
print('ok')
