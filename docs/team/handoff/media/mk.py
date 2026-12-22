import json,os,sys
S=os.environ['STILLS_DIR'].rstrip('/')+'/'
def A(id,x,z,f,clip,face,**k): return dict(id=id,x=x,z=z,facing=f,clip=clip,face=face,**k)
def cam(p,l,f): return {'pos':p,'look':l,'fov':f}
def shot(n,c,cast,size=None,steps=16,**k):
    d={'name':n,'steps':steps,'spec':dict(cam=c,cast=cast,**k)}
    if size: d['size']=size
    return d
def write(n,page,q,shots,floors=None,stop=False):
    d={'page':page,'query':q,'shots':shots}
    if floors: d['floors']=floors; d['find']=True
    if stop: d['stop']=True
    import os
    f=open(S+n+'.tmp','w'); json.dump(d,f); f.close(); os.replace(S+n+'.tmp',S+n+'.json')
W=[2400,1350]; T=[1620,2025]
