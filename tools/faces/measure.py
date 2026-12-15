"""Front-view rasteriser for a raccoon head in bind space: `python3 tools/faces/measure.py <name> x0 x1 y0 y1`.
Reads <name>.json and <name>.png written by `pnpm tsx tools/faces/export-mesh.ts <glb> <name>`; draws a 0.025 grid so
the face landmarks in `packages/content/src/face/rigs.ts` can be read off it."""
import json, sys, numpy as np
from PIL import Image, ImageDraw
def load(name):
  d=json.load(open(name+'.json'))
  P=np.array(d['pos']).reshape(-1,3); UV=np.array(d['uv']).reshape(-1,2)
  J=np.array(d['j']).reshape(-1,4).astype(int); W=np.array(d['w']).reshape(-1,4)
  I=np.array(d['idx']).reshape(-1,3)
  hi=d['joints'].index('mixamorig:Head'); hw=(W*(J==hi)).sum(1)
  tex=np.asarray(Image.open(name+'.png').convert('RGB')).astype(float)
  return P,UV,I,hw,tex
def raster(P,UV,I,hw,tex,x0,x1,y0,y1,S=640,minw=0.3):
  th,tw,_=tex.shape
  H=int(S*(y1-y0)/(x1-x0))
  img=np.full((H,S,3),255.0); zb=np.full((H,S),-9.0)
  for t in I:
    if hw[t].mean()<minw: continue
    p=P[t]
    px=(p[:,0]-x0)/(x1-x0)*S; py=(y1-p[:,1])/(y1-y0)*H
    mnx=int(max(0,np.floor(px.min()))); mxx=int(min(S-1,np.ceil(px.max())))
    mny=int(max(0,np.floor(py.min()))); mxy=int(min(H-1,np.ceil(py.max())))
    if mnx>mxx or mny>mxy: continue
    xs,ys=np.meshgrid(np.arange(mnx,mxx+1)+0.5,np.arange(mny,mxy+1)+0.5)
    det=(py[1]-py[2])*(px[0]-px[2])+(px[2]-px[1])*(py[0]-py[2])
    if abs(det)<1e-12: continue
    a=((py[1]-py[2])*(xs-px[2])+(px[2]-px[1])*(ys-py[2]))/det
    b=((py[2]-py[0])*(xs-px[2])+(px[0]-px[2])*(ys-py[2]))/det
    c=1-a-b
    m=(a>=0)&(b>=0)&(c>=0)
    if not m.any(): continue
    z=a*p[0,2]+b*p[1,2]+c*p[2,2]
    u=a*UV[t[0],0]+b*UV[t[1],0]+c*UV[t[2],0]; v=a*UV[t[0],1]+b*UV[t[1],1]+c*UV[t[2],1]
    yy=(ys[m]-0.5).astype(int); xx=(xs[m]-0.5).astype(int)
    zz=z[m]; ok=zz>zb[yy,xx]
    yy,xx=yy[ok],xx[ok]; zb[yy,xx]=zz[ok]
    tu=np.clip((u[m][ok]*tw).astype(int),0,tw-1); tv=np.clip((v[m][ok]*th).astype(int),0,th-1)
    img[yy,xx]=tex[tv,tu]
  return img,zb,H
if __name__=='__main__':
  name=sys.argv[1]; P,UV,I,hw,tex=load(name)
  x0,x1,y0,y1=[float(v) for v in sys.argv[2:6]]
  img,zb,H=raster(P,UV,I,hw,tex,x0,x1,y0,y1)
  im=Image.fromarray(img.astype(np.uint8)); dr=ImageDraw.Draw(im); S=640
  step=0.025
  v=np.ceil(x0/step)*step
  while v<x1:
    x=(v-x0)/(x1-x0)*S; major=abs(round(v/0.05)*0.05-v)<1e-6
    dr.line([(x,0),(x,H)],fill=(0,180,255) if major else (170,230,255)); 
    if major: dr.text((x+1,1),f'{v:.2f}',fill=(0,0,200))
    v+=step
  v=np.ceil(y0/step)*step
  while v<y1:
    y=(y1-v)/(y1-y0)*H; major=abs(round(v/0.05)*0.05-v)<1e-6
    dr.line([(0,y),(S,y)],fill=(0,180,255) if major else (170,230,255))
    if major: dr.text((1,y+1),f'{v:.2f}',fill=(0,0,200))
    v+=step
  im.save(f'{name}-grid.png')
