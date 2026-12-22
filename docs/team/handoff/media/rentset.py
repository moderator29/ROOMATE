from mk import *
ALL=['rent-wall','rent-window','rent-table','rent-jar']
def only(*keep): return [n for n in ALL if n not in keep]
def rent(first=True):
    t=[]
    # the whole scene once, to judge the light together
    t.append(shot('rs-all',cam([0,1.15,4.2],[0,.95,0],26),[A('bosslady',-.95,-.55,8,'hands-hips','deadpan'),A('freeloader',-.3,-.5,4,'shrug','happy'),A('nightowl',.95,-.55,-8,'wave','deadpan')],[960,600],14,without=[]))
    t.append(shot('rs-wall',cam([0,1.5,5],[0,1.5,0],24),[],[960,600],4,without=only('rent-wall','rent-window')))
    t.append(shot('rs-table',cam([0,1.35,2.6],[0,.62,.12],17),[],[960,260],4,without=only('rent-window','rent-table')))
    t.append(shot('rs-jar',cam([0,.86,1.5],[0,.683,0],9),[],[480,640],4,without=only('rent-jar')))
    return t
if __name__=='__main__': write('rent','stills.html','set=rent&floor=.6',rent(),stop=False)
