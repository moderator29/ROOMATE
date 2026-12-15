"""Samples the muzzle, lid, lens and brow colours beside each landmark in calib2.json (see measure.py)."""
import json, numpy as np
from measure import load, raster
cal=json.load(open('calib2.json'))
out={}
for n,c in cal.items():
  P,UV,I,hw,tex=load(n)
  x0,x1=-0.32,0.32; ny=c['nose'][0]; y0=ny-0.25; y1=ny+0.3; S=640
  img,zb,H=raster(P,UV,I,hw,tex,x0,x1,y0,y1,S=S)
  ys=y1-(np.arange(H)+0.5)/H*(y1-y0); xs=x0+(np.arange(S)+0.5)/S*(x1-x0)
  X,Y=np.meshgrid(xs,ys); valid=zb>-9
  def med(mask):
    m=mask&valid
    if m.sum()<5: return None
    return np.median(img[m],0)/255
  my,mw,_=c['mouth']; nb=ny-c['nose'][2]
  muzzle=med((np.abs(X)>0.03)&(np.abs(X)<mw+0.02)&(Y<nb-0.008)&(Y>my+0.012))
  chin=med((np.abs(X)<mw)&(Y<my-0.03)&(Y>my-0.07))
  ex,ey,erx,ery,st=c['eye']
  bx,by=c['brow']
  fur=med((np.abs(np.abs(X)-bx)<0.05)&(Y>by+0.04)&(Y<by+0.09))
  r=np.sqrt(((np.abs(X)-ex)/(erx*1.6))**2+((Y-ey)/(ery*1.9))**2)
  ring=med((r>1.15)&(r<1.6))
  lens=None
  if c['lens']:
    lx,ly,lrx,lry=c['lens']
    inl=(np.abs(np.abs(X)-lx)<lrx*0.8)&(np.abs(Y-ly)<lry*0.8)
    ein=(((np.abs(X)-ex)/(erx*1.4))**2+((Y-ey)/(ery*1.6))**2)<1
    lens=med(inl&~ein)
  out[n]={'muzzle':muzzle,'chin':chin,'fur':fur,'ring':ring,'lens':lens}
  f=lambda v: 'none' if v is None else '#%02x%02x%02x'%tuple(int(round(t*255)) for t in v)
  print(f'{n:12s} muzzle {f(muzzle)} chin {f(chin)} fur {f(fur)} ring {f(ring)} lens {f(lens)}')
json.dump({k:{a:(None if b is None else [round(float(t),3) for t in b]) for a,b in v.items()} for k,v in out.items()},open('colours.json','w'))
