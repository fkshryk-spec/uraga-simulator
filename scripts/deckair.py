"""Original static unmarked deck aircraft in metres. Nose -Z, deck Y=0.
Blender --background --factory-startup --threads 1 --python scripts/deckair.py
Folded envelopes and shapes are illustrative. No payloads or real insignia.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (bar,box,emit,face,sides,post,tau,v,cos,sin,mist,dark,steel,rubber,white,gold)
sky=0xaebac2
ash=0x8a9da9
matte=0x677887
glass=0x294555
lightglass=0x548195
metal=0x596367
black=0x19242c

def shell(x,rings,n=12):
    last=None
    for z,y,w,h,col in rings:
        loop=[(x+w*cos(i*tau/n),y+h*sin(i*tau/n),z) for i in range(n)]
        if last is None:face(col,*reversed(loop))
        else:
            for i in range(n):face(col,last[i-1],last[i],loop[i],loop[i-1])
        last=loop
    face(col,*last)

def wing(points,t,col,axis=(0,1,0)):
    # orient faces towards the thickened side
    from mathutils import Vector
    P=[Vector(p) for p in points]
    N=Vector(axis)
    if (P[1]-P[0]).cross(P[2]-P[1]).dot(N)>0:P.reverse()
    Q=[p+N*t for p in P]
    face(col,*P);face(col,*reversed(Q))
    for i in range(len(P)):
        face(ash if i%2 else matte,P[i-1],Q[i-1],Q[i],P[i])

def gear(x,z,y,r=.33,doubled=False,tilt=0):
    bar(mist,(x*.72,y,z+tilt),(x,r,z),.128,8)
    bar(ash,(x*.72,y,z+tilt+.38),(x*.9,.47*y,z+tilt*.35),.09)
    for s in sides:
        box(gold,x,.068,z+s*(r-.03),.52 if doubled else .226,.136,.14)
    if x:
        # Simplified chain with a turnbuckle, tied down to painted deck pads.
        dx=(.009 if abs(x)>1.59 and abs(x)<2 else .74)*(1 if x>0 else -1)
        A=(x*.88,.49*y,z+.11);B=(x+dx,.056,z+1.44)
        post(metal,B[0],0,B[2],.223,.056)
        bar(dark,A,B,.038)
        for i in range(1,9):
            pt=[a+(b-a)*i/9 for a,b in zip(A,B)]
            box(steel,*pt,.071,.071,.103)
    for a in (-.135,.135) if doubled else (0,):
        bar(black,(x+a-.113,r,z),(x+a+.113,r,z),2*r,12)
        bar(mist,(x+a-.12,r,z),(x+a+.12,r,z),r,8)

def tip(s,x,y,z):
    shell(s*x,[(z-1.46,y,.03,.04,matte),(z-1.08,y,.147,.145,matte),
        (z-.87,y,.163,.158,ash),(z+.77,y,.156,.151,sky),
        (z+1.01,y,.15,.15,metal),(z+1.41,y,.048,.048,ash)])

def jet(podded,fold):
    hook(4.1,6.78)
    for s in sides:
        # Empty fairings below the wing and ventral auxiliary fuel tanks.
        for x in (2.29,3.56):
            wing([(s*x,2.04,.98),(s*x,1.536,1.28),(s*x,1.536,2.81),
                  (s*x,2.04,3.11)],.149,ash,(s,0,0))
        shell(s*2.39,[(-.65,1.284,.064,.064,matte),(.08,1.284,.382,.39,sky),
                 (2.78,1.284,.384,.39,sky),(3.61,1.284,.101,.09,ash)],10)
        if podded:bar(matte,(s*2.7,1.92,.21),(s*2.7,1.92,2.87),.135)
    shell(0,[(-9.15,1.66,.028,.028,matte),(-8.53,1.73,.255,.236,ash),
      (-7.22,1.79,.479,.396,sky),(-6.8,1.83,.51,.466,ash),(-5.08,1.92,.626,.673,sky),
      (-3.16,1.91,.76,.721,sky),(-.96,1.98,1.54,.759,sky),(2.79,1.91,1.62,.687,ash),
      (6.94,1.82,1.32,.504,sky),(8.1,1.86,.853,.235,ash)])
    shell(0,[(-6.45,2.34,.076,.037,glass),(-5.48,2.5,.44,.452,lightglass),
      (-5.37,2.51,.46,.462,matte),(-4.29,2.53,.493,.524,glass),(-4.15,2.53,.49,.519,ash),
      (-3.23,2.55,.387,.364,glass),(-2.74,2.6,.26,.249,sky),(-1.06,2.64,.09,.056,sky)])
    gear(0,-5.1,1.54,.254,True)
    for s in sides:
        gear(s*1.56,1.42,1.61,.354,False,.34)
        x=s*.83
        # Rectangular inlet lip, twin nacelles and dark recessed aft nozzles.
        box(ash,x,1.65,-.23,1.15,1.13,4.32)
        box(black,x,1.65,-2.41,.955,.935,.065)
        shell(x,[(-.67,1.74,.59,.67,ash),(2,1.75,.794,.772,sky),
            (6.38,1.76,.676,.66,sky),(6.79,1.76,.624,.615,matte),
            (7.8,1.76,.535,.51,metal),(7.88,1.76,.402,.405,black)])
        wing([(s*.49,2.1,-5.15),(s*1.63,2.06,-2.33),(s*2.376,2.03,.67),(s*.59,2.06,1.13)],.149,sky)
        wing([(s*.95,2.03,-1.17),(s*4.641,2.03,.56),(s*4.641,2.03,3.24),(s*1.06,2.03,4.41)],.186,ash)
        wing([(s*1.9,2.222,.14),(s*4.57,2.222,1.14),(s*4.57,2.222,2.61),(s*1.9,2.222,3.2)],.014,sky)
        X,Y=(4.57,4.36) if fold else (6.637 if podded else 6.736,2.03)
        wing([(s*4.57,2.03,.536),(s*X,Y,1.72),(s*X,Y,3.11),(s*4.57,2.03,3.23)],.114,sky,
             (s,0,0) if fold else (0,1,0))
        if podded:tip(s,X,Y,2.22)
        else:bar(matte,(s*X,Y,1.39),(s*X,Y,3.24),.128)
        wing([(s*1.16,2.25,3.29),(s*2.19,4.9,5.82),(s*2.19,4.9,7.13),(s*1.16,2.25,6.84)],.138,sky,(s,0,0))
        bar(matte,(s*2.24,4.86,5.82),(s*2.24,4.86,7.13),.078)
        wing([(s*.89,1.98,4.74),(s*3.93,1.41,7.79),(s*3.93,1.41,8.51),(s*.72,1.91,9.15)],.117,ash)

def radar(fold):
    hook(2.16,5.63)
    shell(0,[(-8.8,1.67,.12,.19,matte),(-8.43,1.72,.63,.649,ash),
       (-7.79,1.92,.926,.953,sky),(-6.64,2.02,1.12,1.28,sky),
       (-5.25,2.05,1.163,1.369,sky),(1.82,2.1,1.15,1.32,sky),(5.1,2.32,.71,.86,sky),
       (8.8,2.8,.143,.165,ash)],16)
    shell(0,[(-7.91,2.45,.56,.309,glass),(-6.81,2.56,1.037,.874,glass),(-6.21,2.54,1.13,.887,lightglass),
       (-5.69,2.52,1.017,.729,glass)])
    gear(0,-6.6,1.3,.32,True)
    for s in sides:
        x=s*3.59
        bar(mist,(s*.49,2.63,-7.91),(s*.81,3.21,-6.33),.074)
        gear(x,.24,2.71,.45)
        shell(x,[(-4.04,2.55,.11,.11,black),(-3.65,2.55,.401,.43,matte),
            (-3.24,2.55,.652,.74,ash),(-2.1,2.55,.766,.78,sky),
            (1.09,2.58,.64,.73,sky),(2.79,2.64,.38,.413,metal)])
        for j in range(8):
            a=(j+.32)*tau/8
            def blade(r,t):return (x+r*cos(a)-t*sin(a),2.55+r*sin(a)+t*cos(a),-3.74)
            wing([blade(.27,0),blade(1.93,.14),blade(1.93,.35),blade(.27,.145)],.052,black,(0,0,1))
            bar(gold,blade(1.86,.14),blade(1.86,.35),.076)
        wing([(0,2.93,-2.93),(s*4.79,2.92,-2.66),(s*4.79,2.92,1.01),(0,2.93,1.45)],.49,sky)
        if fold:
            wing([(s*4.81,.76,-1.46),(s*4.61,.99,6.31),(s*4.61,2.41,6.31),(s*4.81,3.41,-1.46)],.245,sky,(s,0,0))
        else:
            wing([(s*4.78,2.96,-2.64),(s*12.3,3.25,-1.53),(s*12.3,3.25,.3),(s*4.78,2.96,1.01)],.26,sky)
            bar(black,(s*5,3.13,-2.61),(s*12.11,3.42,-1.53),.145)
        wing([(0,2.72,6.26),(s*4.09,2.72,6.6),(s*4.09,2.72,8.14),(0,2.72,8.42)],.16,sky)
        for X in (1.61,3.94):
            wing([(s*X,1.85,7.11),(s*X,4.51,6.88),(s*X,4.51,8.12),(s*X,1.85,8.24)],.13,ash,(s,0,0))
        bar(ash,(s*.62,2.91,1.67),(s*1.31,4.81,1.34),.28)
    for h,d,c,H in [(4.77,5.28,ash,.18),(4.95,7.15,matte,.22),(5.17,7.32,sky,.17),(5.34,6.96,mist,.12),(5.46,5.85,mist,.14)]:
        post(c,0,h,1.46,d,H,28)

def rotor(fold):
    shell(0,[(-4.36,1.36,.24,.24,ash),(-3.97,1.54,.802,.615,sky),
       (-3.21,1.65,1.11,1.05,sky),(-1.92,1.75,1.18,1.28,sky),
       (1.86,1.78,1.19,1.27,sky),(3.49,1.98,.83,.865,ash),
       (4.47,2.21,.56,.53,ash),(7.92,2.43,.332,.31,ash)])
    shell(0,[(-4.04,1.91,.616,.43,glass),(-3.18,2.24,1.13,.777,lightglass),
       (-2.63,2.263,1.17,.77,glass),(-1.9,2.246,1.16,.703,glass)])
    gear(0,4.71,2.04,.243,True)
    bar(mist,(0,1.79,-4.12),(0,3.046,-3.07),.081)
    for s in sides:
        gear(1.63*s,-2.23,1.31,.338,False,.16)
        bar(ash,(s*1.08,1.15,-1.56),(s*1.65,.29,-2.21),.119)
        box(ash,s*1.12,1.71,.09,.142,1.87,3.176)
        for z in (-.62,.68):
            box(glass,s*1.21,2.04,z,.049,.76,1.03)
        box(matte,s*1.222,1.37,-.96,.06,.11,.308)
        bar(ash,(s*1.116,1.49,-3.57),(s*1.125,2.88,-2.74),.091)
        shell(s*.83,[(-1.21,2.99,.34,.32,black),(-1.07,3,.436,.419,matte),
           (1.82,3.05,.541,.46,sky),(2.59,3.02,.473,.384,matte),(2.87,3.05,.36,.281,dark)])
    post(metal,0,2.99,0,.394,1.15)
    post(ash,0,3.89,0,.971,.22)
    for i in range(4):
        if fold:
            s=(-1,-1,1,1)[i]
            x=s*(.95+.619*(i%2))
            bar(matte,(0,4,0),(x,4,.97),.169)
            wing([(x-.19,4,.95),(x*.7-.19,3.93,8.18),(x*.7+.19,3.93,8.18),(x+.19,4,.95)],.068,metal)
        else:
            a=i*tau/4
            def q(r,t):return (r*cos(a)-t*sin(a),4.04-r*.018,r*sin(a)+t*cos(a))
            bar(metal,(0,4.045,0),q(1,.1),.176)
            wing([q(.91,-.18),q(8.2,-.15),q(8.2,.24),q(.91,.28)],.064,dark)
            bar(gold,q(8.12,-.15),q(8.12,.24),.084)
    def aft(x,y,z):
        return (x-1.07,y,7.81-(z-7.85)) if fold else (x,y,z)
    if fold:bar(ash,(0,2.44,7.81),(-1.07,2.44,7.81),.53)
    bar(ash,aft(0,2.44,7.81),aft(0,2.57,9.12),.53)
    wing([aft(0,2.49,8.31),aft(0,4.11,9.87),aft(0,4.07,10.39),aft(0,2.39,9.35)],.236,ash,(1,0,0))
    bar(matte,aft(-.39,3.74,10.08),aft(.45,3.74,10.08),.136)
    for j in range(4):
        a=j*tau/4+.426
        bar(dark,aft(-.39,3.74,10.08),aft(-.39,3.74+1.46*sin(a),10.08+1.46*cos(a)),.145)
    box(ash,*aft(.11,2.41,9.25),2.09 if fold else 3.94,.122,.682)

# Static decorative models. No load, release or towing simulation.
def hook(root,end):
    bar(metal,(0,1.41,root),(0,.94,end),.104,8)
    bar(dark,(0,.94,end),(0,.74,end-.02),.13,8)
    bar(dark,(0,.74,end-.02),(0,.73,end-.19),.099,8)
    for i in range(4):
        k=.25*i
        bar(mist,(0,1.41-.47*k,root+(end-root)*k),
                 (0,1.41-.47*(k+.127),root+(end-root)*(k+.127)),.113,8)
def maintenance():
    # Person in coveralls, gloves, safety vest and hearing protection.
    from bunker95 import loft,collar
    loft(0,[(.83,.01,.376,.264,.05,matte),(.99,0,.351,.25,.039,0x448650),
       (1.36,-.056,.465,.305,.082,0x428554),(1.459,-.059,.391,.27,.071,0x40824d)])
    for s in sides:
        x=s*.131
        foot=.089*s
        box(black,x,.071,foot-.028,.161,.142,.304)
        bar(matte,(x,.115,foot),(x,.523,foot-.016),.157,7)
        bar(matte,(x,.456,foot-.016),(s*.095,.91,.009),.183,7)
        bar(white,(x,.194,foot),(x,.248,foot),.167,7)
        bar(ash,(s*.194,1.372,-.047),(s*.259,1.114,-.106),.132,7)
        bar(matte,(s*.259,1.114,-.106),(s*.269,.984,-.288),.11,7)
        bar(white,(s*.269,.984,-.288),(s*.253,.946,-.38),.115,7)
        box(mist,s*.119,1.247,.096,.064,.022,.327)
    post(0x916646,0,1.457,-.063,.208,.202,10)
    post(dark,0,1.564,-.063,.229,.089,10)
    post(0x4d9953,0,1.647,-.059,.274,.102,10)
    post(0x40914b,0,1.748,-.059,.215,.042,10)
    collar(0,1.59,-.047,.151,.326,black)
    emit('deckTechnician','vehicles',False)
    box(dark,0,.328,0,1.84,.34,3.71)
    box(0xe3b434,0,.65,0,1.98,.47,3.82)
    box(mist,0,.951,.674,1.92,.156,2.21)
    for x in sides:
        for z in (-1.19,1.19):
            collar(.932*x,.353,z,.706,.274,black)
            collar(.951*x,.353,z,.38,.276,mist)
        box(white,.62*x,.588,-1.915,.32,.24,.09)
        box(dark,.971*x,.72,.64,.05,.15,1.31)
    box(black,0,.806,-1.13,1.34,.21,.89)
    box(matte,0,1.106,-.714,.87,.5,.178)
    bar(dark,(0,.803,-1.491),(0,1.21,-1.37),.071)
    box(black,0,1.22,-1.37,.452,.052,.19)
    bar(steel,(0,.416,1.82),(0,.158,3.25),.14)
    emit('deckTractor','vehicles',False)

maintenance()

def recenter():
    # Keep each aircraft centred, including the parked rotor disc.
    x,y,h=zip(*v)
    X=(min(x)+max(x))*.5
    Y=(min(y)+max(y))*.5
    H=min(h)
    v[:]=[(x-X,y-Y,z-H) for x,y,z in v]

for kind in ('jet','pod','dome','rotor'):
    for fold in (False,True):
        if kind=='dome':radar(fold)
        elif kind=='rotor':rotor(fold)
        else:jet(kind=='pod',fold)
        recenter()
        name=kind+('Fold' if fold else 'Open')
        emit(name,'vehicles','deckair' if name=='rotorFold' else False)
