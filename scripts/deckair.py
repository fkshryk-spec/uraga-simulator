"""Original static unmarked deck aircraft in metres. Nose -Z, deck Y=0.
Blender --background --factory-startup --threads 1 --python scripts/deckair.py
Folded envelopes and shapes are illustrative. No payloads or real insignia.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (bar,box,emit,face,sides,post,tau,v,cos,sin,mist,dark,steel,rubber,white,gold)
sky=0x9fadb7
ash=0x82909a
matte=0x536776
mist=0xb5bfc4
seam=0x576571
seal=0x303f49
alloy=0x93a1a9
glass=0x294555
lightglass=0x548195
metal=0x596367
black=0x19242c

def shade(c,f):
    return sum(round(min(255,((c>>s)&255)*f))<<s for s in (16,8,0))

def shell(x,rings,n=12):
    # Colour the individual skin facets and interrupt long barrels with a
    # subtle transverse panel joint. Both sides meet at the seam.
    last=None
    for z,y,w,h,col in rings:
        loop=[(x+w*cos(i*tau/n),y+h*sin(i*tau/n),z) for i in range(n)]
        if last is None:face(col,*reversed(loop))
        else:
            glazing=col in (glass,lightglass)
            length=z-last[0][2]
            if length>.78 and w>.21:
                span=min(.068 if glazing else .043,length*.14)
                joint=[tuple(u+(v-u)*span/length for u,v in zip(a,b)) for a,b in zip(last,loop)]
                for i in range(n):
                    face(alloy if glazing else shade(col,.71),last[i-1],last[i],joint[i],joint[i-1])
                last=joint
            for i in range(n):
                top=sin((i-.5)*tau/n)
                pigment=shade(col,(.84+.36*max(top,0)) if glazing else (.955+.078*top))
                face(pigment,last[i-1],last[i],loop[i],loop[i-1])
        last=loop
    face(col,*last)

def wing(points,t,col,axis=(0,1,0)):
    # orient faces towards the thickened side
    from mathutils import Vector
    P=[Vector(p) for p in points]
    N=Vector(axis)
    if (P[1]-P[0]).cross(P[2]-P[1]).dot(N)>0:P.reverse()
    Q=[p+N*t for p in P]
    face(shade(col,.88),*P)
    if t>=.11 and col not in (black,dark,metal):
        # Inset perimeter and bevel at the exposed skin. Flat panels stay
        # inside the original silhouette even on the folded wing.
        center=sum(Q,Vector())/len(Q)
        lip=[p.lerp(center,.036) for p in Q]
        edge=[p.lerp(center,.057) for p in Q]
        face(col,*reversed(edge))
        for i in range(len(P)):
            a,b=i-1,i
            shoulderA=P[a].lerp(Q[a],.44)
            shoulderB=P[b].lerp(Q[b],.44)
            face(matte,P[a],shoulderA,shoulderB,P[b])
            face(shade(col,1.03),shoulderA,lip[a],lip[b],shoulderB)
            face(shade(col,.78),lip[a],edge[a],edge[b],lip[b])
    else:
        face(col,*reversed(Q))
        for i in range(len(P)):
            face(ash if i%2 else matte,P[i-1],Q[i-1],Q[i],P[i])

def gear(x,z,y,r=.33,doubled=False,tilt=0):
    bar(mist,(x*.72,y,z+tilt),(x,r,z),.128,8)
    bar(ash,(x*.72,y,z+tilt+.38),(x*.9,.47*y,z+tilt*.35),.09)
    # Oleo sleeve, wheel fork and flexible return line.
    bar(metal,(x*.77,y*.82,z+tilt*.8),(x*.91,r+(y-r)*.28,z+tilt*.28),.178,6)
    bar(alloy,(x-.066,r,z),(x-.13,r*1.62,z+.13),.078)
    bar(metal,(x-.13,r*1.62,z+.13),(x-.056,.61*y,z+tilt*.47),.063)
    bar(seal,(x*.75+.105,y*.91,z+tilt),(x*.88+.156,r*1.86,z+.17),.034)
    bar(seal,(x*.88+.156,r*1.86,z+.17),(x+.106,r,z),.034)
    for a in (-.135,.135) if doubled else (0,):
        bar(black,(x+a-.113,r,z),(x+a+.113,r,z),2*r,12)
        bar(alloy,(x+a-.12,r,z),(x+a+.12,r,z),r*1.17,8)
        bar(seam,(x+a-.125,r,z),(x+a+.125,r,z),r*.65,8)
        bar(mist,(x+a-.129,r,z),(x+a+.129,r,z),r*.34,6)

def tip(s,x,y,z):
    shell(s*x,[(z-1.46,y,.03,.04,matte),(z-1.08,y,.147,.145,matte),
        (z-1.01,y,.16,.155,seal),(z-.87,y,.163,.158,alloy),
        (z-.48,y,.159,.154,matte),(z-.395,y,.157,.154,metal),
        (z+.49,y,.156,.151,ash),(z+.57,y,.156,.15,seal),(z+.77,y,.156,.151,sky),
        (z+1.01,y,.15,.15,metal),(z+1.41,y,.048,.048,ash)])
    box(seam,s*(x+.147),y,z,.019,.065,.59)

def jet(podded,fold):
    shell(0,[(-9.15,1.66,.028,.028,matte),(-8.53,1.73,.255,.236,ash),
      (-7.22,1.79,.479,.396,sky),(-6.8,1.83,.51,.466,ash),(-5.08,1.92,.626,.673,sky),
      (-3.16,1.91,.76,.721,sky),(-.96,1.98,1.54,.759,sky),(2.79,1.91,1.62,.687,ash),
      (6.94,1.82,1.32,.504,sky),(8.1,1.86,.853,.235,ash)])
    shell(0,[(-6.45,2.34,.076,.037,glass),(-5.48,2.5,.44,.452,lightglass),
      (-5.37,2.51,.46,.462,matte),(-4.29,2.53,.493,.524,glass),(-4.15,2.53,.49,.519,ash),
      (-3.23,2.55,.387,.364,glass),(-2.74,2.6,.26,.249,sky),(-1.06,2.64,.09,.056,sky)])
    bar(ash,(0,2.409,-6.41),(0,2.957,-5.48),.054)
    gear(0,-5.1,1.54,.254,True)
    for s in sides:
        gear(s*1.56,1.42,1.61,.354,False,.34)
        x=s*.83
        bar(matte,(s*.444,2.49,-5.5),(s*.511,2.55,-4.24),.074)
        bar(matte,(s*.511,2.55,-4.24),(s*.398,2.59,-3.23),.074)
        bar(alloy,(s*.894,1.56,1.28),(s*1.44,.871,1.5),.162)
        # Rectangular inlet lip, twin nacelles and dark recessed aft nozzles.
        box(ash,x,1.65,-.23,1.15,1.13,4.32)
        box(black,x,1.65,-2.41,.955,.935,.065)
        box(metal,x,1.197,-2.462,1.05,.092,.213)
        bar(matte,(x+s*.486,1.18,-2.508),(x+s*.559,2.15,-2.376),.092)
        box(seal,x+s*.268,1.659,-2.453,.059,.834,.049)
        for i in range(3):box(seam,x+s*.577,1.62,-1.81+i*.159,.021,.539,.072)
        shell(x,[(-.67,1.74,.59,.67,ash),(2,1.75,.794,.772,sky),
            (6.38,1.76,.676,.66,sky),(6.79,1.76,.624,.615,matte),
            (7.8,1.76,.535,.51,metal),(7.88,1.76,.402,.405,black)])
        wing([(s*.49,2.1,-5.15),(s*1.63,2.06,-2.33),(s*2.376,2.03,.67),(s*.59,2.06,1.13)],.149,sky)
        wing([(s*.95,2.03,-1.17),(s*4.641,2.03,.56),(s*4.641,2.03,3.24),(s*1.06,2.03,4.41)],.186,ash)
        wing([(s*1.9,2.222,.14),(s*4.57,2.222,1.14),(s*4.57,2.222,2.61),(s*1.9,2.222,3.2)],.014,sky)
        X,Y=(4.57,4.36) if fold else (6.637 if podded else 6.736,2.03)
        wing([(s*4.57,2.03,.536),(s*X,Y,1.72),(s*X,Y,3.11),(s*4.57,2.03,3.23)],.114,sky,
             (s,0,0) if fold else (0,1,0))
        bar(seam,(s*1.94,2.25,.27),(s*4.48,2.25,1.211),.04)
        bar(seam,(s*1.96,2.25,3.05),(s*4.39,2.25,2.55),.04)
        bar(matte,(s*3.48,2.25,.87),(s*3.48,2.25,2.75),.033)
        if fold:
            bar(seam,(s*4.56,2.15,2.851),(s*4.56,4.29,2.77),.04)
        else:
            bar(seam,(s*4.66,2.16,2.815),(s*(X-.05),2.16,2.768),.04)
        if podded:tip(s,X,Y,2.22)
        else:bar(matte,(s*X,Y,1.39),(s*X,Y,3.24),.128)
        wing([(s*1.16,2.25,3.29),(s*2.19,4.9,5.82),(s*2.19,4.9,7.13),(s*1.16,2.25,6.84)],.138,sky,(s,0,0))
        bar(matte,(s*2.24,4.86,5.82),(s*2.24,4.86,7.13),.078)
        bar(seam,(s*1.164,2.31,6.03),(s*2.13,4.8,6.739),.054)
        bar(ash,(s*1.164,2.31,3.67),(s*2.13,4.8,5.97),.063)
        wing([(s*.89,1.98,4.74),(s*3.93,1.41,7.79),(s*3.93,1.41,8.51),(s*.72,1.91,9.15)],.117,ash)

def radar(fold):
    shell(0,[(-8.8,1.67,.12,.19,matte),(-8.43,1.72,.63,.649,ash),
       (-7.79,1.92,.926,.953,sky),(-6.64,2.02,1.12,1.28,sky),
       (-5.25,2.05,1.163,1.369,sky),(1.82,2.1,1.15,1.32,sky),(5.1,2.32,.71,.86,sky),
       (8.8,2.8,.143,.165,ash)],16)
    shell(0,[(-7.91,2.45,.56,.309,glass),(-6.81,2.56,1.037,.874,glass),(-6.21,2.54,1.13,.887,lightglass),
       (-5.69,2.52,1.017,.729,glass)])
    gear(0,-6.6,1.3,.32,True)
    bar(matte,(0,2.763,-7.91),(0,3.455,-6.81),.086)
    bar(alloy,(0,3.455,-6.81),(0,3.448,-6.21),.09)
    for s in sides:
        x=s*3.59
        bar(mist,(s*.49,2.63,-7.91),(s*.81,3.21,-6.33),.074)
        bar(ash,(s*.797,3.22,-6.37),(s*1.137,2.54,-6.26),.078)
        bar(matte,(s*.928,2.56,-6.71),(s*1.144,2.48,-6.12),.062)
        for z in (-4.23,-2.57,-.61,.99):
            box(glass,s*1.141,2.24,z,.042,.374,.33)
        bar(matte,(s*1.147,1.867,-4.7),(s*1.142,1.91,1.42),.049)
        gear(x,.24,2.71,.45)
        bar(ash,(x,2.09,.52),(x,.82,.26),.153)
        box(seal,x,2.045,-3.224,.56,.2,.165)
        shell(x,[(-4.04,2.55,.11,.11,black),(-3.65,2.55,.401,.43,matte),
            (-3.24,2.55,.652,.74,ash),(-2.1,2.55,.766,.78,sky),
            (1.09,2.58,.64,.73,sky),(2.79,2.64,.38,.413,metal)])
        for j in range(8):
            a=(j+.32)*tau/8
            def blade(r,t):return (x+r*cos(a)-t*sin(a),2.55+r*sin(a)+t*cos(a),-3.74)
            wing([blade(.27,0),blade(1.93,.14),blade(1.93,.35),blade(.27,.145)],.052,black,(0,0,1))
            bar(gold,blade(1.86,.14),blade(1.86,.35),.076)
        wing([(0,2.93,-2.93),(s*4.79,2.92,-2.66),(s*4.79,2.92,1.01),(0,2.93,1.45)],.49,sky)
        bar(ash,(s*.75,3.438,-1.784),(s*4.71,3.431,-1.61),.041)
        bar(seam,(s*.9,3.44,.58),(s*4.64,3.43,.34),.047)
        for n in range(3):
            a=s*(1.36+1.33*n)
            bar(ash,(a,3.44,-2.51),(a,3.44,.62),.051)
        if fold:
            wing([(s*4.81,.76,-1.46),(s*4.61,.99,6.31),(s*4.61,2.41,6.31),(s*4.81,3.41,-1.46)],.245,sky,(s,0,0))
        else:
            wing([(s*4.78,2.96,-2.64),(s*12.3,3.25,-1.53),(s*12.3,3.25,.3),(s*4.78,2.96,1.01)],.26,sky)
            bar(black,(s*5,3.13,-2.61),(s*12.11,3.42,-1.53),.145)
            bar(seam,(s*4.85,3.236,.368),(s*12.18,3.529,-.11),.047)
            for n in range(4):
                t=.093+n*.224
                a=s*(4.78+7.52*t)
                bar(ash,(a,3.234+.29*t,-2.45+1.02*t),(a,3.234+.29*t,.87-.66*t),.039)
        wing([(0,2.72,6.26),(s*4.09,2.72,6.6),(s*4.09,2.72,8.14),(0,2.72,8.42)],.16,sky)
        for X in (1.61,3.94):
            wing([(s*X,1.85,7.11),(s*X,4.51,6.88),(s*X,4.51,8.12),(s*X,1.85,8.24)],.13,ash,(s,0,0))
        bar(ash,(s*.62,2.91,1.67),(s*1.31,4.81,1.34),.28)
    for h,d,c,H in [(4.77,5.28,ash,.18),(4.95,7.15,seal,.22),(5.17,7.32,matte,.17),(5.34,6.96,alloy,.12),(5.46,5.85,sky,.14)]:
        post(c,0,h,1.46,d,H,28)
    # Radome top skin in flush annular panels.
    for i in range(28):
        a=i*tau/28;b=(i+1)*tau/28
        def edge(r,t):return (r*cos(t),5.47,1.46+r*sin(t))
        face(0xa2aeb5 if i%7 else alloy,edge(2.945,a),edge(2.945,b),edge(3.04,b),edge(3.04,a))

def rotor(fold):
    shell(0,[(-4.36,1.36,.24,.24,ash),(-3.97,1.54,.802,.615,sky),
       (-3.21,1.65,1.11,1.05,sky),(-1.92,1.75,1.18,1.28,sky),
       (1.86,1.78,1.19,1.27,sky),(3.49,1.98,.83,.865,ash),
       (4.47,2.21,.56,.53,ash),(7.92,2.43,.332,.31,ash)])
    shell(0,[(-4.04,1.91,.616,.43,glass),(-3.18,2.24,1.13,.777,lightglass),
       (-2.63,2.263,1.17,.77,glass),(-1.9,2.246,1.16,.703,glass)])
    gear(0,4.71,2.04,.243,True)
    bar(alloy,(0,2.33,-4.072),(0,3.044,-3.18),.092)
    bar(matte,(0,3.044,-3.18),(0,3.048,-2.49),.097)
    for s in sides:
        gear(1.63*s,-2.23,1.31,.338,False,.16)
        bar(ash,(s*1.08,1.15,-1.56),(s*1.65,.29,-2.21),.119)
        box(ash,s*1.12,1.71,.09,.142,1.87,3.176)
        for z in (-.62,.68):
            box(glass,s*1.21,2.04,z,.049,.76,1.03)
        box(matte,s*1.222,1.37,-.96,.06,.11,.308)
        for z in (-1.39,.031,1.475):
            box(seam,s*1.206,1.732,z,.049,1.83,.042)
        box(seal,s*1.226,2.601,.065,.082,.088,3.19)
        box(matte,s*1.223,.834,.093,.083,.1,3.08)
        box(metal,s*1.282,.679,-.087,.222,.078,2.22)
        bar(ash,(s*.528,2.111,-4.032),(s*.893,2.76,-3.231),.082)
        bar(matte,(s*.893,2.76,-3.231),(s*.917,2.797,-2.021),.074)
        box(matte,s*.816,2.99,-1.226,.048,.543,.066)
        for z in (.642,.809,.981,1.15,1.32):
            box(seal,s*1.329,3.073,z,.052,.235,.071)
        bar(ash,(s*1.116,1.49,-3.57),(s*1.125,2.88,-2.74),.091)
        shell(s*.83,[(-1.21,2.99,.34,.32,black),(-1.07,3,.436,.419,matte),
           (1.82,3.05,.541,.46,sky),(2.59,3.02,.473,.384,matte),(2.87,3.05,.36,.281,dark)])
    post(metal,0,2.99,0,.394,1.15)
    post(ash,0,3.89,0,.971,.22)
    post(seal,0,3.68,0,.682,.089)
    post(metal,0,4.103,0,.52,.083)
    for s in sides:
        bar(matte,(s*.42,3.397,-.283),(s*.243,3.955,-.19),.081)
        bar(metal,(s*.433,3.32,.255),(s*.326,3.942,.321),.066)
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

def recenter():
    # Keep each aircraft centred, including the parked rotor disc.
    x,y,h=zip(*v)
    X=(min(x)+max(x))*.5
    Y=(min(y)+max(y))*.5
    H=min(h)
    v[:]=[(x-X,y-Y,z-H) for x,y,z in v]

for kind in ('jet','pod','dome','rotor'):
    sky,ash,matte={
      'jet':(0x9faeb9,0x80929f,0x5b6e7d),
      'pod':(0x8b9ba5,0x71818e,0x4a5c69),
      'dome':(0xaeb7bb,0x88969e,0x576a77),
      'rotor':(0x8c9da1,0x75868c,0x506367)
    }[kind]
    for fold in (False,True):
        if kind=='dome':radar(fold)
        elif kind=='rotor':rotor(fold)
        else:jet(kind=='pod',fold)
        recenter()
        name=kind+('Fold' if fold else 'Open')
        emit(name,'vehicles','deckair' if name=='rotorFold' else False)
