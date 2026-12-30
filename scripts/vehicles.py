"""Unmarked 36 m harbour tug and seven aircraft, all dimensions illustrative.
Blender 4.5 --background --factory-startup --threads 1 --python scripts/vehicles.py
Local -Z forward. The game draws the rotating discs, gear and flaps separately.
"""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (
    bar, box, casing, collar, emit, face, gold, loft, mast, mint, mist, panel,
    post, rail, red, rubber, shell, sides, steel, tau, tyre, v, white, window, dark, cos, sin
)


def tug():
    # Keep line leads aligned to the simulated winches (-10 and +9 m).
    navy=0x21506a
    outline=[(-17,.1,3.17,1.1),(-16.6,3.3,3.13,.9),(-14.3,4.6,3.11,.5),(-9,5,3.06,.2),
             (12,5,3.01,-.23),(16,4.25,3.01,-1.1),(17,.12,3.01,-1.2)]
    shell(outline,2.1,navy,rubber,gold,white,0x5f7977)
    for y in (1.46,2.59):
        collar(0,y,-17.35,1.3,6.57,rubber)
        for x in (-2.79,-1.45,0,1.45,2.79):
            collar(x,y,-17.35,1.33,.091,dark)
    for s in sides:
        for z in range(-12,13,4):
            # Heavy suspended tyres with a full central opening.
            n=len(v)
            tyre(s*4.92,1.73,z)
            v[n:]=[(s*4.92+(x-s*4.92)*1.54,-z+(q+z)*1.63,
                     min(3.09,1.73+(y-1.73)*1.63)) for x,q,y in v[n:]]
        for a,b in zip(outline,outline[1:]):
            z,x,y,_=a;u,w,h,_=b
            for c,dy,d in ((rubber,-.42,.4),(gold,-.92,.13)):
                bar(c,(s*x,y+dy,z),(s*w,h+dy,u),d)
        for a,b in ((-10.6,-6.3),(-5.8,4.3),(5.3,11.7)):
            rail(mist,(s*4.29,3.04,a),(s*4.29,3.04,b),4,.87)
        for z in (-12.68,13.49):
            box(panel,s*3,3.11,z,.9,.23,1.6)
            for t in (-.34,.34):
                post(dark,s*3,3.22,z+t,.33,.58)
                post(steel,s*3,3.79,z+t,.43,.07)
        for z in (-14,15):
            bar(rubber,(s*4.62,1.37,z),(s*4.06,2.48,z+s*.18),.72,8)
        # Twin raked uptakes and ventilation louvers.
        loft(s*2.37,[(3,4.15,1.39,3,.19,white),(5.16,4.4,1.48,2.93,.19,mist),
                (8.83,5.3,1.26,2.27,.16,gold),(9.49,5.4,1.28,2.28,.16,navy)])
        post(dark,s*2.37,9.47,5.4,.81,.39)
        for i in range(5):box(panel,s*3.08,3.5+.28*i,4.34,.11,.12,1.86)
    casing(white,0,2.98,-1.19,6.17,3.54,9.82,.89)
    for s in sides:
        for i in range(5):
            box(window,s*3.09,4.87,-4.36+1.41*i,.13,.83,.79)
        box(steel,s*3.1,4.25,2.26,.12,1.95,1)
        box(white,s*3.19,4.25,2.26,.12,1.73,.78)
        for z in (-2.87,.79):
            bar(white,(s*3,5.12,z),(s*3.65,6.49,z),.11)
        for z in (-3.66,-1.41):
            box(window,s*1.61,4.93,-6.14,1.57,.86,.12)
    casing(gold,0,6.41,-2.69,7.62,.3,7.36,1.46)
    loft(0,[(6.71,-2.72,6.16,5.71,1.34,mist),(7.21,-2.72,6.33,5.96,1.36,white),
        (8.95,-2.72,7.08,6.57,1.43,window),(9.15,-2.72,7.32,6.77,1.51,white)])
    casing(white,0,9.13,-2.72,7.62,.26,7.11,1.42)
    for s in sides:
        for x in (.51,1.63):
            for t in sides:
                bar(white,(s*x,7.21,-2.72+t*2.99),(s*x*1.15,8.99,-2.72+t*3.31),.11)
                bar(mist,(s*3.17,7.21,-2.72+t*x),(s*3.55,8.99,-2.72+t*x*1.08),.11)
        post(steel,s*2.41,9.35,-2.27,.22,1.24)
        post(white,s*2.41,10.58,-2.27,.89,.64)
        rail(white,(s*3.74,6.71,-4.97),(s*3.74,6.71,-.56),3,.73)
    for z in (-10,9):
        box(gold,0,3.34,z,3.9,.66,2.35)
        collar(0,4.2,z,1.45,3.66,panel)
        for x in (-1.56,-.24,.24,1.56):
            collar(x,4.2,z,1.83,.13,mist)
        for s in sides:
            for i in range(5):collar(s*(.37+i*.236),4.2,z,1.54,.179,steel)
            box(gold,s*1.81,3.95,z,.31,1.88,1.56)
    mast(0,9.39,-2.19,5.625)
    emit('harborTug36','vehicles')


def pod(layers,x=0,y=0,n=14):
    prior=None
    for z,w,h,dy,c in layers:
        p=[(x+w*cos(tau*i/n),y+dy+h*sin(tau*i/n),z) for i in range(n)]
        if prior is None:
            face(c,*reversed(p))
        else:
            for i in range(n):face(c,prior[i-1],prior[i],p[i],p[i-1])
        prior=p
    face(c,*prior)


def foil(c,p,t):
    # Tapered trailing edge and a bright leading edge.
    q=[(x,y+f*t,z) for (x,y,z),f in zip(p,(1,.3,.1,.22))]
    face(c,*p)
    face(c,*reversed(q))
    for i in range(4):face(mist if i==1 else steel,p[i-1],q[i-1],q[i],p[i])


def aircraft(key,L,B,D,sweep,n):
    heli=key=='Heli'
    C=0x178091
    w=window
    if heli:
        profile=[(0,.04,.04,-.08,window),(.044,.314,.32,-.036,window),
            (.119,.48,.47,0,window),(.312,.493,.483,0,white),(.411,.43,.402,0,white),
            (.538,.17,.136,.036,C),(.951,.055,.055,.09,C),(1,.034,.034,.094,mist)]
    else:
        profile=[(0,.046,.048,-.106,white),(.015,.24,.19,-.06,white),
            (.036,.386,.34,-.025,white),(.075,.492,.474,0,white),(.131,.5,.5,0,white),
            (.711,.5,.5,0,white),(.782,.47,.456,.028,white),(.864,.33,.321,.074,white),
            (.955,.141,.146,.181,C),(1,.053,.058,.212,C)]
    pod([((t-.5)*L,r*D,h*D,yy*D,c) for t,r,h,yy,c in profile],n=16)
    for s in sides:
        def point(t,a):
            A=next(i for i,(x,*_) in enumerate(profile) if x>=t)
            p,q=profile[A-1:A+1]
            f=(t-p[0])/(q[0]-p[0])
            r,h,y=[(p[i]*(1-f)+q[i]*f)*D for i in (1,2,3)]
            return (s*(r+.012)*cos(a),y+(h+.012)*sin(a),(t-.5)*L)
        for i in range(3):
            t=(.061 if heli else .018)+i*(.039 if heli else .016)
            dt=.038 if heli else .0148
            face(w,point(t,.021),point(t+dt,.021),point(t+dt,.636),point(t,.72))
        count=2 if heli or key=='Prop' else int(.601*L/(1.18 if key=='Business' else .78))
        t0=.191 if heli else .126
        if heli:count=2
        gap=.089 if heli else .312 if key=='Prop' else .61/count
        for i in range(count):
            t=t0+gap*i
            dt=gap*(.81 if heli else .54 if key=='Prop' else .414)
            h=.476 if heli or key=='Prop' else .13+.47/D
            low=-.091 if heli else .09
            face(w,point(t,low),point(t+dt,low),point(t+dt,h),point(t,h))
        if heli:
            # Skids and struts with a clear main rotor disc.
            for z in (-4.4,-1.87):
                bar(dark,(s*D*.246,-D*.33,z),(s*D*.52,-.738*D,z),.112,6)
            bar(dark,(s*D*.52,-.738*D,-5.32),(s*D*.52,-.738*D,.19),.127,6)
            bar(dark,(s*D*.52,-.738*D,-5.32),(s*D*.52,-.62*D,-5.73),.12)
            pod([(-3.41,.13,.14,0,mist),(-2.88,.35,.36,0,C),(-1.36,.29,.34,0,C),
                  (-1.11,.21,.22,0,panel)],s*.52,.95)
            foil(mist,[(0,0,.25*L),(s*1.52,.11,.32*L),(s*1.48,.13,.362*L),(0,.02,.334*L)],.084)
            continue
        # Wing and flap hinges match air-scene.js.
        tip=B*.5*s;up=D*.27;z=-L*.095;wing=D*.33 if key in ('Prop','Turbo') else -.2*D
        foil(mist,[(0,wing,z),(tip,up,z+sweep),(tip,up,z+sweep+.038*L),(0,wing,L*.106)],D*.106)
        if key not in ('Prop','Turbo'):
            face(C,(tip,up,z+sweep),(tip,up+D*.44,z+sweep+.038*L),
                 (tip,up+D*.48,z+sweep+.046*L),(tip,up,z+sweep+.038*L))
        ty=(.08 if key not in ('Business','Turbo') else 1.61)*D
        foil(mist,[(0,ty,.323*L),(.197*B*s,ty+.066*D,.418*L),(.194*B*s,ty+.066*D,.461*L),
                   (0,ty,.445*L)],.054*D)
        for j in range(n//2):
            x=s*B*(.157+j*.145); y=wing+(up-wing)*abs(x/tip)-.195*D
            a=-.155*L+sweep*(.17+.25*j)
            if key=='Business':x=s*.71*D;y=.1*D;a=.19*L
            R=D*(.154 if key=='Turbo' else .212)
            pod([(a,.92*R,.92*R,0,steel),(a+.17*R,R,R,0,white),
                (a+.053*L,1.04*R,1.04*R,0,C),(a+.101*L,.81*R,.81*R,0,C),
                (a+.128*L,.59*R,.59*R,0,panel)],x,y,n=12)
            bar(dark,(x,y,a-.024),(x,y,a-.007),1.57*R,12)
            bar(steel,(x,y,a-.067),(x,y,a-.025),.39*R,8)
            bar(steel,(x,y,a+.068*L),(s*.37*D if key=='Business' else x,
                y if key=='Business' else y+.23*D,a+.091*L),.49*R)
        if key not in ('Prop','Turbo'):
            for t in (.094,.694,.747):
                face(steel,point(t,-.23),point(t+.86/L,-.23),point(t+.86/L,.42),point(t,.42))
                face(white,point(t+.061/L,-.202),point(t+.799/L,-.202),
                     point(t+.799/L,.39),point(t+.061/L,.39))
    if heli:
        bar(panel,(0,.42*D,-.19*L),(0,.8*D,-.19*L),.18,8)
        face(C,(0,0,.348*L),(0,.82*D,.46*L),(0,.82*D,.491*L),(0,-.21*D,.493*L))
    else:
        face(C,(0,.16*D,.255*L),(0,D*1.97,.415*L),(0,D*1.97,.47*L),(0,.13*D,.474*L))
        face(white,(.008,D*1.68,.397*L),(.008,D*1.82,.408*L),(.008,D*1.82,.47*L),(.008,D*1.68,.47*L))
    emit('air'+key,'vehicles')


tug()
for kind in (('Prop',8.4,11,1.26,.2,1),('Business',17,16,2.1,2.6,2),
             ('Turbo',27,27,2.8,.8,2),('Narrow',38,35.8,3.9,6.6,2),
             ('Wide',63,62,5.9,12.5,2),('Quad',73,78,7,15,4),('Heli',13,13,2.35,0,1)):
    aircraft(*kind)
