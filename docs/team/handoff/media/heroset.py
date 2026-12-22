from mk import *
import math
WO=['trimming-whistle','street-traffic','street-banners','street-boards','street-crowd']
HRS={'m':7.5,'n':22.6,'e':18.55,'d':13.0}
WAY={'t':dict(d=5.9,near=4.58,fov=60,eh=.6,c=1.17,off=(-.84,-.02,.62,1.14),back=(-.80,0,-.6,-.2),
       spill=(.16,.2,.62,.22),bowl=(.92,.0,200),prints=(.5,2.0,-.2,-1.3),snow=(1.0,-.05,0,2.4,1.5,.05)),
     'w':dict(d=4.0,near=3.35,fov=48,eh=.8,c=1.13,off=(-.60,.30,1.10,1.78),back=(-.4,0,-.12,.0),
       spill=(-.14,.2,-.6,.16),bowl=(-.80,.2,150),prints=(-1.95,-.9,1.1,.7),snow=(-.7,.1,0,2.1,1.3,.05))}
SKY={'m':dict(bands=[[90,'#5b90d0'],[40,'#7fb0e6'],[28,'#9cc4ec'],[19,'#bdd7ee'],[13,'#e2e0de'],[8,'#ffd8b4'],[3,'#ffc391'],[0,'#ffbd8a'],[-90,'#a88e7e']],air='#f6e2d6')}
SKY['e']=dict(bands=[[90,'#0b1738'],[40,'#11234f'],[28,'#182f62'],[20,'#243c72'],[15,'#3f4a7c'],[11,'#6d567e'],[7,'#b8705e'],[3,'#f0955a'],[0,'#ffa860'],[-90,'#4a3a48']],air='#5c5070')
SKY['n']=dict(bands=[[90,'#060b1e'],[40,'#0a1330'],[24,'#0f1c42'],[14,'#182854'],[7,'#26386a'],[0,'#3a4a78'],[-90,'#1a2036']],air='#25304f')
SKY['d']=dict(bands=[[90,'#4f8fdc'],[40,'#78b0ea'],[28,'#98c6f0'],[18,'#bcdcf4'],[10,'#dcebf4'],[0,'#eef0ea'],[-90,'#a8a49a']],air='#e2ebf2')
LAMPS={'m':dict(key=(2.8,'#ffd6ab'),rim=(2.6,'#ffb27a')),'e':dict(key=(1.9,'#ffc48c'),rim=(.9,'#ffb08a')),
 'n':dict(key=(1.7,'#ffd2a0'),rim=(1.8,'#8fb2ff')),'d':dict(key=(2.6,'#fff0dc'),rim=(2.4,'#ffe9cc'))}
DIM={'e':dict(rooms=.06,crowns=.05,lenses=.05,stars=0,smoke=.28),'n':dict(rooms=.06,crowns=.05,lenses=.05,stars=0,smoke=.45)}
NECK=dict(left=dict(elbow=[-.5,-.7,.5],wrist=[-.8,-.12,.58],fingers=[-.86,-.3,.42],palm=[.1,-1,.05]))
HOLD=dict(right=dict(elbow=[.36,-.93,.0],wrist=[.3,-.36,.88],fingers=[.05,.06,1],palm=[-1,.0,.05]))
GRIP=dict(at=[-.1175,.05,-.135],up=[0,0,1],front=[0,1,0],solid=dict(kind='block',size=[.243,.304,.112]))
def one(n,way,size,st,X=-6,ez=None,h='m',cast=True,fill=1.2,haze=.008,air=1.7,gym=('listen','happy'),y=0,ys={},boss=125,far=True,sky=True,extra=None,mood='pleading',ground=False,left=True,**o):
    w={**WAY[way],**o}; ez=ez if ez is not None else (24.6 if way=='t' else 24.0)
    d=w['d']; e=[X+d,w['eh'],ez]; r=w['c']-w['eh']
    xs=[X-b for b in w['back']]; xs[1]=e[0]-w['near']; z=[ez-a for a in w['off']]; l=[e[0],1.05,ez]
    Y=lambda i: ys.get(i,y)
    folk=[A('bosslady',xs[0],z[0],boss,None,'angry',look=[xs[1]+1.5,.95,z[1]+.2],y=Y('bosslady')-.03,**NECK),
      A('freeloader',xs[1],z[1],90,None,mood,look=l,y=Y('freeloader'),**HOLD),
      A('gymbro',xs[2],z[2],92,gym[0],gym[1],look=l,y=Y('gymbro')),
      A('billpayer',xs[3],z[3],76,'pose-arms-folded','deadpan',look=l,y=Y('billpayer'))]
    folk+=(extra(X,ez) if extra else walkers(X,ez,way))
    def at(a,b): return dict(x=xs[1]+b,z=z[1]-a,y=Y('freeloader'))
    s=w['spill']; b=w['bowl']; p=w['prints']; n0=w['snow']
    food=[dict(id='breakfast-cereal',held='freeloader',paw='right',grip=GRIP),dict(id='cereal-mouthful',held='freeloader')]
    if left: food+=[
      {**dict(id='cereal-spill',to=[s[3],-s[2]],**at(s[0],s[1])),'y':.032},{**dict(id='bowl-dropped',turn=b[2],**at(b[0],b[1])),'y':.03},
      dict(id='paw-prints',to=[p[3],-p[2]],**at(p[0],p[1]))]
    spec=dict(outdoor=True,light=dict(haze=haze,fill=fill,sky=air,noGreen=True),without=WO,food=food if cast else [])
    if cast and n0:
        # the thin drift the cereal lies on, and a ploughed heap at the right kerb
        spec['banks']=[dict(turn=90+n0[2],width=n0[3],depth=n0[4],height=n0[5],seed=4,grain=90,ragged=True,**at(n0[0],n0[1])),
          dict(x=xs[1]-.2,z=ez-2.7,y=0,turn=6,width=5,depth=1.3,height=.34,seed=9,grain=50,slope=.9,round=.6)]
    if cast and ground:
        # bare paws from the lens up to the Freeloader: own metres along x and z of the sheet
        GX,GZ=X-1.5,ez; fx,fz=xs[1]-GX,z[1]-GZ; PR=[]
        x0,z0=(fx+2.6,fz-1.0) if way=='t' else (fx+1.7,fz-1.6)
        for i in range(6):
            t=(i+.3)/6.3; s1=1 if i%2 else -1; dx,dz=fx-x0,fz-z0; q=math.hypot(dx,dz)
            PR.append([round(x0+dx*t-dz/q*.085*s1,3),round(z0+dz*t+dx/q*.085*s1,3),round(math.degrees(math.atan2(dx,dz)),1)])
        spec['banks']=[dict(x=GX,z=GZ,y=0,turn=0,width=15,depth=11,height=.05,seed=6,grain=46,slope=2,round=.7,color='#aab4c6',prints=PR)]
    L=LAMPS[h]; spec['lamps']=[dict([('from',[X+8,4.4,ez+3.2]),('at',[X,.6,ez]),('power',L['key'][0]),('color',L['key'][1])]),
      dict([('from',[X-14,5.2,ez+6] if way=='t' else [X-14,5.2,ez+6.5]),('at',[X+1,0,ez]),('power',L['rim'][0]),('color',L['rim'][1])])]
    if h in DIM:
        spec['dim']={**DIM[h],**({'signs':.1} if way=='t' else {})}
        # after dark the lamps are spots that die before the houses
        spec['lamps']=[dict([('from',[X+8,4.4,ez+3.2]),('at',[X+.6,.8,ez]),('power',L['key'][0]),('color',L['key'][1]),('reach',14)]),
          dict([('from',[X-9,5.4,ez+2.6]),('at',[X+.6,.9,ez]),('power',L['rim'][0]),('color',L['rim'][1]),('reach',17),('soft',True)])]
    if sky: spec['sky']=SKY[h]
    if cast: spec['bikes']=[dict(x=X-6,z=ez+(1.24 if way=='t' else .70),facing=82,style='city',colour='#b8352c')]
    sh=shot(n,cam(e,[e[0]-d*4,w['eh']+r*4,ez],w['fov']),folk if cast else [],size,st,**spec); sh['matte']=False; return sh
T0=[500,1000]
def put(n,shots,stop=False,floors=None):
    write('hero-'+n,'index.html',f'play&at=home-kerb&debug=1&hour={HRS[n]}&season=winter&weather={"overcast" if n=="m" else "bright"}',shots,stop=stop)
    if floors: d=json.load(open(f'hero-{n}.json')); d['floors']=floors; json.dump(d,open(f'hero-{n}.json','w'))
ARMS=dict(right=dict(elbow=[.35,-.6,.75],wrist=[-.05,.1,1]),left=dict(elbow=[-.35,-.6,.75],wrist=[.05,.1,1]))
def walkers(X,ez,way='t'):
    rz=ez+(1.24 if way=='t' else .70)
    # a rider in the gap between her and him, neighbours on both sides behind
    return [A('student',X-6,rz,82,None,'happy',seat=.60,y=0,**ARMS),A('nurse',X-14.5,ez+2.3,95,None,None,speed=1.2,y=0),A('landlord',X-19,ez+3.4,92,None,None,speed=1.1,y=0),A('shopkeeper',X-11,ez-2.05,268,None,None,speed=1.1,y=0)]
def final(h,n=1,tall=True,wide=True,stop=True,**o):
    a=[]
    if tall: a.append(one(f'ht{h}{n}','t',[1200,2400],3,h=h,**o))
    if wide: a.append(one(f'hw{h}{n}','w',[2880,1620],3,h=h,**o))
    return a
def dress(a):
    for x in a:
        x['spec']['drains']=[[-13,.05,26.0]]
        x['spec']['ledges']={'from':[-60,5],'to':[0,45],'deep':.24}
        if x['name'][:2] in ('hw','sw') and x['name'][2]=='m':
            # one low lamp mirrors off the wet road as a column with straight sides; three weak ones side by side feather it
            l=x['spec']['lamps']; r=l.pop(); f=r['from']; p=r['power']*.26
            l+=[dict(r,power=p*k,**{'from':[f[0],f[1]+up,f[2]+b]}) for b,k,up in ((-1.2,.7,0),(1.6,1.2,1),(4.6,1,.3))]
    return a
if __name__=='__main__':
    put('m',dress([one('swm1','w',[960,540],2),one('swm2','w',[960,540],2)]+final('m',2,tall=False)),stop=True)
    # evening: the game's own sky, the afterglow
    E=dict(h='e',sky=False,haze=.014,air=1)
    put('e',dress([one('hte2','t',[1200,2400],12,**E),one('hwe2','w',[2880,1620],8,**E)]),stop=True)
