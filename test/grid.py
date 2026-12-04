import sys,glob
from PIL import Image
d=sys.argv[1]; out=sys.argv[2]; cols=int(sys.argv[3]) if len(sys.argv)>3 else 6
fs=sorted(glob.glob(d+'/s_*.jpg'),key=lambda f:float(f.split('s_')[-1][:-4]))
ims=[Image.open(f) for f in fs]; w,h=ims[0].size; sc=270/min(w,h) if h>w else 480/w
tw,th=int(w*sc),int(h*sc); rows=(len(ims)+cols-1)//cols
W=Image.new('RGB',(tw*cols,th*rows),'white')
for i,im in enumerate(ims): W.paste(im.resize((tw,th)),((i%cols)*tw,(i//cols)*th))
W.save(out)
