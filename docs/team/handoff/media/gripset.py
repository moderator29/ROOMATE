from mk import *
import sys
def g(n,close,at,fingers,palm,elbow=[0,-.06,1],wrist=[0,.02,1],twist=[.35,.4],size=[1200,700],f=8.34,pot=False,reach=.3):
    a=A('freeloader',1,0,270,None,None,right=dict(elbow=elbow,wrist=wrist,fingers=fingers,palm=palm,close=close,at=at,alone=reach,twist=twist))
    return shot(n,cam([.15,-.03,2.4],[.15,-.03,0],f),[a],size,8,without=[] if pot else ['still-pot'])
S0=[600,350]
if __name__=='__main__':
    B=[1200,700]; C=[25,35,20,0]; F=[.0,-.1,1]
    # a new x is a new entrance, so each cut is made fresh
    B=[2400,1400]
    P=dict(twist=[.15,.45],elbow=[0,.10,1],size=B)
    t=[g('gf-%d'%k,C,[.122,.032,.08],F,[1,-1.0,0],reach=r,pot=p,**P) for k,(r,p) in enumerate([(.0,False),(.015,False),(.05,False),(.015,True)])]
    O=[0,5,0,10]
    t+=[g('go-%d'%k,O,[.215,.045,.08],[.05,.02,1],[1,-1.6,0],reach=.015,**P) for k in range(1)]
    for k,x in enumerate(t): x['spec']['cast'][0]['x']+=k*.0001
    write('grip','stills.html','set=fridge',t,stop=True)
