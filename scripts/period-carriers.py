"""Original, unmarked period flight decks, Blender 4.5, metres, bow -Z.
Run in background only: blender -b -t 1 --factory-startup -P scripts/period-carriers.py
Dimensions and dates: data/carrier-frames.json and the ship register. The
silhouettes, bridge heights, transverse offsets, planking and palette are
estimates. No armament, ordnance, markings of identity or flight simulation.
"""
import sys, json
from pathlib import Path
from math import sin, cos, tau, sqrt
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import face,box,bar,casing,post,loft,rail,sides,emit,extrusion
import bpy
assert bpy.app.background
frames=json.loads((Path(__file__).resolve().parents[1]/'data/carrier-frames.json').read_text())
# LOA, hull, waterline breadth, draft, deck length and width, deck elevation,
# forward, eye, starboard, air draft, profile, month.
black=0x222931
deep=0x353e44
glass=0x193440
ivory=0xe8e1ca
red=0x983d32
shadow=0x394249

def panel(c,x,z,w,d,h=.035):
    face(c,(x-w/2,Y+h,z-d/2),(x-w/2,Y+h,z+d/2),(x+w/2,Y+h,z+d/2),(x+w/2,Y+h,z-d/2))
def cross(c,x,z,u,t,w,h=.036):
    dx=u-x;dz=t-z;r=.5*w/max(.01,sqrt(dx*dx+dz*dz))
    a=-dz*r;b=dx*r
    face(c,(x+a,Y+h,z+b),(u+a,Y+h,t+b),(u-a,Y+h,t-b),(x-a,Y+h,z-b))

def sample(t,points):
    for (u,a),(v,b) in zip(points,points[1:]):
        if t<=v:return a+(b-a)*(t-u)/(v-u)
    return points[-1][1]

# Vary waterline fullness, sheer, flare and counter independently of the
# polygon of the flight deck. Underwater forebody narrows below the bow.
def breadth(q):
    return sample(q,[(0,.008),(.018,.086),(.05,.233),(.085,.392),
      (.14,.628 if light else .66),(.2,.83),(.265,.94),(.34,1),(.66,1),(.76,.976),
      (.856,.889),(.925,.747 if broad else .68),(.963,.516),(.989,.322),(1,.084)])
def sections(q):
    f=breadth(q)
    top=H+max(0,.23-q)**2*32
    if closed:top=min(Y-1.16,top+(Y-H-1.22)*max(0,1-q/.24)**.48)
    dz=(q-.5)*L
    for h,beam,cut,c in [(-d,W*.33,.175,red),(-d*.86,W*.75,.12,red),(-d*.54,W*.92,.058,red),
      (-.44,W*.99,.012,red),(0,W,.009,black),(.48,W,.007,0x363b3b),(H*.58,B*.995,.003,hullgrey),(top,B,0,hullgrey)]:
        yield h,beam*f/2,dz+cut*L*(1-2*q)**3,c
def hull():
    previous=None
    for i in range(61):
        q=i/60
        sec=list(sections(q))
        if previous:
            for s in sides:
                for j in range(1,len(sec)):
                    pts=[(s*x,y,z) for y,x,z,c in [previous[j-1],previous[j],sec[j],sec[j-1]]]
                    face(sec[j][3],*(pts if s>0 else reversed(pts)))
            for j in [-1,0]:
                a,b,g,k=previous[j];x,y,z,c=sec[j]
                face(deep,(-b,a,g),(-y,x,z),(y,x,z),(b,a,g))
        if i in (0,60):
            face(hullgrey,*[(s*x,y,z) for s in [-1,1] for y,x,z,c in (sec if s<0 else reversed(sec))])
        previous=sec
    # Plating, scuttles, hawse pipes, recessed boats.
    for s in sides:
        for j in range(54):
            q=.078+.842*j/53
            if .35<q<.68 and j%2:continue
            x=B*breadth(q)*.5*s;z=L*(q-.5)
            bar(black,(x-s*.17,H*.72,z),(x+s*.035,H*.72,z),.39,7)
        for q in [.044,.068]:
            if closed:continue
            x=B*breadth(q)*s*.5
            bar(steel,(x-.16*s,H*.82,(q-.5)*L),(x+.14*s,H*.82,(q-.5)*L),1.18,9)
            bar(black,(x,H*.82,(q-.5)*L),(x+.18*s,H*.82,(q-.5)*L),.73,8)
        for q in (.14,.18,.26,.73,.82,.88):
            z=L*(q-.5);x=B*breadth(q)*.45*s
            post(black,x,H+.18,z,.53,1.01)
            box(steel,x,H+1.19,z,.75,.16,.93)
    # Rounded stern and hangar end windows.
    for side in [-1,1]:
        for j in range(3):
            z=L*(.26+.047*j);x=side*B*.475
            loft(x,[(H-.17,z,1.18,7,.35,deep),(H+.86,z,2.19,8.35,.84,steel)])
            casing(0x98826a,x,H+.86,z,1.75,.085,7.53,.8)
            for u in [-2.6,2.6]:
                bar(steel,(x-side*1.83,H-.4,z+u),(x,H+2,z+u),.21)
                bar(steel,(x,H+2,z+u),(x,H+.98,z+u),.085)

def hangar():
    # Recessed, faceted ends below the overhanging runway.
    top=Y-1.13
    span=D*(.82 if closed else .746)
    wide=min(B*.9,F*.82)
    loft(0,[(H-.7,-1,wide*.93,span-6,4,deep),(H+.6,-1,wide,span,4,hullgrey),
      (top-1,-1,wide*1.01,span+2,4.2,steel),(top,-1,wide*1.1,span+4,4,hullgrey)])
    for s in sides:
        for m in [-1,1]:
            if closed and m<0:continue
            for j in range(3):
                z=m*D*(.393+j*.035)
                x=s*(B*.28-j*1.08)
                bar(hullgrey,(x*.77,H-.59,z),(x,top,z),.87,6)
                if j<2:
                    bar(steel,(x*.77,H+.26,z),(x-s,top,z+m*D*.035),.265)
                box(deep,0,top,z,2*abs(x)+1,.47,.6)
        # Catwalks, truss webs, shutters, davit stations and long external galleries.
        for j in range(13):
            z=(j-6)*D*.052
            x=s*(wide*.504+.06)
            box(deep,x,(H+top)/2,z,.42,(top-H)*.66,6.22)
            for off in [-2.14,0,2.14]:
                box(hullgrey,x+.25*s,(H+top)/2,z+off,.18,(top-H)*.55,1.88)
            bar(steel,(x,H+1,z+3.51),(x+.52*s,top,z+3.51),.23)
            bar(steel,(x+.06*s,H+.65,z+4.17),(s*F*.512,top,z+4.17),.29)
        for a,b in [(-.38,-.26),(-.22,-.125),(.184,.286),(.31,.383)]:
            x=s*(F/2+.24);z=D*(a+b)/2;length=D*(b-a)
            box(hullgrey,x-s*1.2,Y-1.65,z,2.9,.56,length)
            rail(steel,(x,Y-1.37,a*D),(x,Y-1.37,b*D),8)
            for k in range(4):
                dist=D*a+(k+.5)*length/4
                bar(steel,(s*wide*.44,H+.24,dist),(x-.2*s,Y-1.91,dist),.185)
        bays=[-.297,-.198,.245,.339]
        if late:bays.append(.127 if s<0 else .4)
        for u in bays:
            x=s*(F/2+.3);z=D*u
            casing(steel,x,Y-3.25,z,3.25,.89,7.2,.85)
            casing(hullgrey,x,Y-2.39,z,3,.77,6.95,.72)
            casing(deep,x,Y-1.62,z,2.5,.1,6.4,.68)
        for sign in (-1,1):
            z=sign*.42*D
            for j in range(4):
                box(shadow,s*F*.297,top-1,z+j*.63,.37,1,.34)

def flight():
    # Shape of deck in plan, including clipped shoulders and narrower ramp.
    profiles={
      'twin':[.655,.83,.97,1,1,.948,.833,.716],
      'single':[.66,.735,.94,1,1,.873,.731,.665],
      'split':[.605,.7,.883,1,1,.956,.82,.72],
      'liner':[.81,.918,1,1,1,.965,.904,.77],
      'enclosed':[.652,.773,.972,1,1,1,.91,.787],
      'broad':[.652,.821,.896,1,1,.924,.889,.796]}
    span=[-.5,-.482,-.416,-.335,.29,.398,.48,.5]
    edges=list(zip(span,profiles[profile]))
    def side(q):return sample(q,edges)*F*.5
    for u,w in zip(span,span[1:]):
        a,b=side(u),side(w);z=u*D;t=w*D
        face(base,(-a,Y,z),(-b,Y,t),(b,Y,t),(a,Y,z))
        face(shadow,(a,Y-1.16,z),(b,Y-1.16,t),(-b,Y-1.16,t),(-a,Y-1.16,z))
        for s in sides:
            face(hullgrey,(a*s,Y,z),(a*s,Y-1.16,z),(b*s,Y-1.16,t),(b*s,Y,t))
            cross(steel,a*s,z,b*s,t,.48)
            cross(ivory,(a-.82)*s,z,(b-.82)*s,t,.14)
    for s in sides:box(hullgrey,0,Y-.58,s*(D/2-.045),2*side(s/2),1.16,.09)
    if camo:
        # Independent angular fields. Photo IDs in audit1108/camouflage.md.
        if key=='carrier257a':bands=[(-.5,-.64,.18),(-.382,-.48,.1),(-.36,-.92,-.46),(-.166,-.43,.35),(-.157,.32,.61),(-.121,.34,.75),(-.077,-.06,.35),(.016,-.35,.12),(.02,-.03,.41),(.159,-.76,-.42),(.22,-.61,-.22),(.28,-.34,.49),(.38,.04,.92),(.5,-.21,.94)]
        # NH 82545 catalogue confirms a 1944 paint scheme only.
        # This ship's entire pattern below is an illustrative estimate.
        elif key=='light193a':bands=[(-.5,-.4,.53),(-.382,-.4,.54),(-.38,-.6,-.23),(-.245,-.6,-.22),(-.218,-.3,.39),(-.12,.33,.58),(-.092,-.78,-.56),(.019,-.32,.26),(.104,-.14,.39),(.147,.3,.81),(.217,-.75,-.44),(.31,-.48,-.22),(.312,-.3,.67),(.5,-.42,.42)]
        else:bands=[(-.5,-.65,-.19),(-.447,-.76,.12),(-.399,-.74,.02),(-.367,-.14,.61),(-.315,-.51,.48),(-.225,-.12,.91),(-.165,-.89,.3),(-.122,-.57,.01),(-.052,.32,.79),(.044,-.63,.06),(.103,-.95,-.61),(.125,-.62,.32),(.214,-.5,.93),(.286,-.84,.33),(.338,-.59,.02),(.412,-.17,.6),(.5,-.41,.12)]
        for idx,((u,a,b),(w,c,e)) in enumerate(zip(bands,bands[1:])):
            # Add a sample at every change of outline so edges follow it.
            points=[u]+[q for q in span if u<q<w]+[w]
            for i,j in zip(points,points[1:]):
                def cuts(t):
                    r=(t-u)/(w-u);half=side(t)-.38
                    return [-half,half*(a+(c-a)*r),half*(b+(e-b)*r),half]
                m,n=cuts(i),cuts(j)
                for f,color in enumerate([0x4b5945 if idx%4 else 0x736d4c,0xb3af83,0x47594d if idx%5 else 0x322f2c]):
                    face(color,(m[f],Y+.016,D*i),(n[f],Y+.016,D*j),(n[f+1],Y+.016,D*j),(m[f+1],Y+.016,D*i))
    else:
        for j in range(-23,24):
            x=j*F/51
            limit=max(q for q in [.31,.38,.415,.45,.48,.491] if side(-q)>abs(x)+.74 and side(q)>abs(x)+.74)
            panel(0x716551 if not closed else 0x717775,x,0,.043,D*limit*2,.018)
    # Unlettered runway guides, arresting wires, two or three inset lifts.
    for x in [-F*.26,F*.26]:panel(ivory,x,0,.243,D*.96,.052)
    for j in range(-11,12):panel(ivory,0,D*j*.04,.29,D*.027,.057)
    for q in ([-.291,-.036,.282] if profile=='twin' else [-.296,.288]):
        w=F*(.395 if broad else .476);h=min(15.5,w*1.11)
        panel(shadow,0,D*q,w+.49,h+.52,.068)
        panel(0x847d68 if not closed else 0x81837b,0,D*q,w,h,.082)
        for x in [-1,1]:panel(steel,x*(w*.5-.57),D*q,.11,h,.095)
        panel(ivory,0,D*q,.22,h-.33,.105)
    for i in range(7):
        panel(deep,0,D*.136+i*3.39,F*.74,.1,.098)
    if key=='light205a':
        for z in [-.13,.065]:
            for i in range(14):
                cross(ivory,(i-7)*F*.055,D*z+(-1)**i*.93,(i-6)*F*.055,D*z-(-1)**i*.93,.3,.118)
    for i in range(-8,9):
        panel(ivory if i%2 else red,i*F*.033,.475*D,F*.033,6.9,.11)
    for s in sides:
        for i in range(17):
            z=(i-8)*D*.055
            box(steel,s*side(z/D),Y-.56,z,.48,.64,1.17)

def bridge():
    z=-forward+1.15
    if light:
        # The lookout is under the forward edge. The central sight line
        # opens ahead of the windows, not from above an invented island.
        casing(hullgrey,0,H-.6,z+8,10.3,eye-H+.4,15.6,2.4)
        casing(steel,0,eye-.77,z+4,12.1,1.86,8,1.6)
        for i in range(-5,6):box(glass,i*.775,eye,z-.066,.655,.88,.14)
        for s in sides:
            for i in range(4):box(glass,6.08*s,eye,z+1.91+i*.992,.105,.88,.861)
        casing(hullgrey,0,eye+.59,z+4,12.6,.43,8.4,1.78)
        mast(-F/2,D*.156,top,False)
        mast(F/2,D*.346,top-3.5,False)
        return
    # Faceted, stepped island. Stacks attached to the after end are canted
    # away from the deck on liner conversions and the two closed-bow types.
    width=6.35 if profile=='twin' else 8.5 if not broad else 10
    length=14 if profile=='twin' else 28 if not closed else 34
    casing(hullgrey,X,Y-2,z+length/2,width+1.2,eye-Y+1.23,length,2.1)
    casing(steel,X,eye-1.26,z+7,width+1.96,.53,16,1.52)
    casing(steel,X,eye-.75,z+5,width,1.6,10,1.75)
    for j in range(-3,4):box(glass,X+j*(width-3)/7,eye,z-.062,(width-3)/7-.122,1.01,.13)
    for s in sides:
        for j in range(6):box(glass,X+s*(width/2+.062),eye,z+2.05+j*1.08,.124,.942,.88)
        for j in range(int(length/2.37)-1):
            box(black,X+s*(width/2+.612),eye-3.04,z+2.46+j*2.23,.098,.48,.71)
        rail(steel,(X+s*(width*.5+.84),eye-.71,z+.66),(X+s*(width*.5+.84),eye-.71,z+13.6),9,.82)
    casing(hullgrey,X,eye+.89,z+5,width+1.1,.43,11.2,1.57)
    casing(steel,X,eye+1.33,z+5,width*.75,1.62,7.35,1.36)
    for i in range(-2,3):box(glass,X+i*.714,eye+2.34,z+1.27,.596,.69,.145)
    post(steel,X,eye+2.91,z+4.7,2.48,1.58,14)
    bar(hullgrey,(X-2.9,eye+4.2,z+4.7),(X+2.9,eye+4.2,z+4.7),.54,8)
    mast(X,z+(11.5 if profile=='twin' else 12.34),top,True)
    if profile!='twin':
        fz=z+length-.18*length
        for y,span,c in [(Y+1.5,eye-Y+4.75,hullgrey),(eye+6.25,1.35,black)]:
            x=X+(y-Y-1.5)*.386
            extrusion(c,(x,y,fz),(x+span*.386,y+span,fz),6.4 if broad else 5.3,10.9 if broad else 8.75,16)
        for s in (-1,1):
            bar(steel,(X+s*2,Y,fz-4.2),(X+s*2+4.8,eye+5.62,fz-4.2),.41,8)
def mast(x,z,h,bridgeMast):
    start=eye-.35 if bridgeMast else Y-1.44
    post(steel,x,start,z,.45,h-start,8)
    for s in sides:
        bar(hullgrey,(x+1.3*s,start,z+2),(x,h-5.2,z),.295,6)
        for y,r in [(h-2.91,2.4),(h-6,3.9),(h-9,4.7)]:
            if y<start+1.55:continue
            bar(hullgrey,(x,y,z),(x+r*s,y,z),.183)
            bar(deep,(x,y+1.69,z),(x+r*s,y,z),.062)
            bar(steel,(x+r*s,y,z),(x+1.63*s,start,z+1),.043)
    if late and (bridgeMast or x<0):
        # A rectangular lattice high on the mast. Fit and orientation estimated.
        for i in range(-4,5):
            box(steel,x+i*.52,h-2.67,z-.57,.084,2.24,.086)
        for j in range(5):box(steel,x,h-1.58-j*.55,z-.57,4.22,.074,.082)
def stacks():
    for offset,length in {'single':[(.036,11.4)],'split':[(-.03,8.2),(.138,4.9)],
                           'twin':[(-.039,10.35),(.042,10.35)]}.get(profile,[]):
        # Segmented curved side uptakes on the starboard gallery.
        z=D*offset
        path=[(F*.29,Y-3.9),(F*.444,Y-3.31),(F*.501,Y-3.37),(F*.538,Y-3.95),(F*.568,Y-5.18),(F*.583,Y-6.22)]
        for j,((x,y),(u,v)) in enumerate(zip(path,path[1:])):
            extrusion(hullgrey if j<4 else deep,(x,y,z),(u,v,z),3.26,length,14)
        for j in [-1,0,1]:
            bar(steel,(F*.499,Y-2.49,z+j*length*.31),(F*.598,Y-4.69,z+j*length*.31),.159)
        extrusion(black,(F*.583,Y-6.22,z),(F*.585,Y-6.28,z),2.71,length*.9,14)

for key,(L,B,W,d,D,F,Y,forward,eye,X,top,profile,period) in frames.items():
    light=profile in ('single','split')
    closed=profile in ('enclosed','broad')
    broad=profile=='broad'
    late=period>=194406
    camo=key in ('carrier257a','light205a','light193a')
    H=Y*(.476 if not broad else .542)
    # Reserve the exposed starboard end of each bridge wing as the lookout.
    if X:X=F/2-({'twin':3.82,'liner':4.87,'enclosed':4.87,'broad':5.65}[profile])
    hullgrey=0x536050 if camo else (0x555f5b if period>=194410 else 0x5c676f)
    steel=0x758373 if camo else 0x84939c
    base=0x82765f if camo else 0x858c82 if closed else (0xb39f7e if late else 0xc1a984)
    hull()
    hangar()
    flight()
    bridge()
    stacks()
    emit('Fleet-'+key,'fleet',key)
