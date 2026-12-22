#!/usr/bin/env python3
# exact.py img t|w snow|ink [out.png] : landing's own contrast test, every pixel; prints the worst ratio and where the failures are
import sys,numpy as np
from PIL import Image
f,s,ty=sys.argv[1:4]
R={'t':dict(line=[(22,11,56,23)],head=[(12,16,74,24),(9,30,82,14)]),'w':dict(line=[(37,7,29,16)],head=[(37,10,29,30),(35,21,32.5,17)])}[s]
im=np.asarray(Image.open(f).convert('RGB')).astype(float)/255; H,W,_=im.shape
lin=np.where(im<=.04045,im/12.92,((im+.055)/1.055)**2.4); L=lin@np.array([.2126,.7152,.0722])
c=np.array([0xf3,0xf7,0xfc] if ty=='snow' else [0x0d,0x17,0x30])/255; T=(((c+.055)/1.055)**2.4)@np.array([.2126,.7152,.0722])
ratio=(np.maximum(T,L)+.05)/(np.minimum(T,L)+.05); bad=np.zeros((H,W),bool)
for k,least in (('line',4.5),('head',3)):
    for x,y,w,h in R[k]:
        a=np.s_[round(y/100*H):round((y+h)/100*H),round(x/100*W):round((x+w)/100*W)]
        r=ratio[a]; b=r<least; bad[a]|=b
        print(k,(x,y,w,h),'worst %.2f need %.1f, failing %d px = %.3f%%'%(r.min(),least,b.sum(),100*b.mean()))
ys,xs=np.nonzero(bad)
from collections import Counter
print('cells (x%,y%):',Counter(zip((xs*100//W//4*4).tolist(),(ys*100//H//3*3).tolist())).most_common(14))
if len(sys.argv)>4:
    o=(im*255*.5).astype('uint8'); o[bad]=[255,0,0]; Image.fromarray(o).save(sys.argv[4])
