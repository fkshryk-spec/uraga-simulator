"""Six original anonymous patrol craft. Blender 4.5, metres, no external assets.
Run blender -b --factory-startup -noaudio -t 2 -P scripts/guard_large.py -- <output-directory> [proof]
See the regional vessel pages for visual references:
https://www.kaiho.mlit.go.jp/10kanku/patrolvessel/
https://www.kaiho.mlit.go.jp/11kanku/miyakojima/aircraft.html
https://www.jmuc.co.jp/news/2017/02/post-48.php
All fittings, view and light positions and hull lines are estimates.
No lettering, insignia, equipment for enforcement or imported imagery.
"""
from pathlib import Path
from math import tau, sin, cos, ceil
from mathutils import Vector
import bpy
import sys


args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
# Vessel coordinates match the runtime. X starboard, Y height, Z aft.
verts, polys, colors = [], [], []
sides = (-1, 1)
blue, flank, chine = 0x114463, 0x185375, 0x1c6280
boot, bottom, rubber = 0x192d36, 0x963e31, 0x192126
paint, cloud, pearl = 0xf3f3e9, 0xd4e0e0, 0xbacbcb
steel, shade, ink = 0x7996a0, 0x445f6a, 0x142732
glass, tint, reflection = 0x163945, 0x245666, 0x438294
deck, walkway, rough = 0x637d80, 0x778c8e, 0x40585b
orange, amber, ochre = 0xf96920, 0xf9ae36, 0xb26625
lifering, gold = 0xe74718, 0xeac071

def point(p):
    x,y,z=p
    verts.append((x,-z,y))

def face(c,*p):
    start=len(verts)
    for q in p: point(q)
    polys.append(tuple(range(start,len(verts))))
    colors.append(c)

def tube(c,a,b,d,n=6,w=None):
    a,b=Vector(a),Vector(b)
    direction=(b-a).normalized()
    t=direction.cross(Vector((0,0,1)) if abs(direction.z)<.95 else Vector((0,1,0))).normalized()
    o=direction.cross(t)
    profile=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(i*tau/n),sin(i*tau/n)) for i in range(n)]
    start=len(verts)
    for ctr in a,b:
        for u,v in profile:
            point(ctr+t*(u*d*.5)+o*(v*(w or d)*.5))
    polys.append(tuple(range(start+n-1,start-1,-1)))
    polys.append(tuple(range(start+n,start+n*2)))
    for i in range(n):
        j=start+i
        k=start+(i+1)%n
        polys.append((j,k,k+n,j+n))
    colors.extend([c]*(2+n))

def post(c,x,y,z,d,h,n=8):
    tube(c,(x,y,z),(x,y+h,z),d,n)

def box(c,x,y,z,w,h,d):
    tube(c,(x,y-h/2,z),(x,y+h/2,z),w,4,d)

def chain(c,pts,d,n=4):
    for a,b in zip(pts,pts[1:]): tube(c,a,b,d,n)

def loft(x,rows):
    last=None
    for y,z,w,l,r,c in rows:
        a=x-w*.5
        b=x+w*.5
        f=z-l*.5
        g=z+l*.5
        ring=[(a+r,y,f),(b-r,y,f),(b,y,f+r),(b,y,g-r),
              (b-r,y,g),(a+r,y,g),(a,y,g-r),(a,y,f+r)]
        if last:
            for i in range(8):face(c,last[i-1],ring[i-1],ring[i],last[i])
        else:face(c,*ring)
        last=ring
    face(c,*reversed(last))

def curb(c,x,y,z,w,h,d,b=.12):
    loft(x,[(y,z,w,d,b,c),(y+h,z,w,d,b,c)])

def rail(path,h=.87):
    for x,y,z in path:post(cloud,x,y,z,.048,h,4)
    for k in (.45,1):chain(paint if k==1 else pearl,[(x,y+h*k,z) for x,y,z in path],.046 if k==1 else .032)

def port(x,y,z,d=.34):
    s=1 if x>0 else -1
    for c,r,v in [(pearl,d+.076,.042),(ink,d,.064),(tint,d*.75,.076)]:
        tube(c,(x,y,z),(x+s*v,y,z),r,12)

def bitt(x,y,z):
    box(shade,x,y+.04,z,.39,.08,1.1)
    for off in (-.3,.3):
        post(ink,x,y+.07,z+off,.19,.33)
        post(steel,x,y+.37,z+off,.27,.06)

def ring(x,y,z):
    for i in range(16):
        def at(k):return (x,y+.315*sin(tau*k/16),z+.315*cos(tau*k/16))
        tube(paint if i%4==0 else lifering,at(i),at(i+1),.145,6)


cream=0xe4b975
tan=0xe6bf89
brass=0x916839
weather=0x497769
wood=0xb6977a
skirt=0xa4b4b3
sky=0x9cbbd0
pale=0xf2f1e8
deep=0x1f3246
glass=0x123642
splash=0x92382f
coal=0x28333c

def panel(c,pts,normal):
    a,b,d=[Vector(q) for q in pts[:3]]
    if (b-a).cross(d-a).dot(Vector(normal))<0:pts=pts[::-1]
    face(c,*pts)

def portlight(x,y,z,s,rad=.175):
    for col,r,offset in [(skirt,rad+.045,.013),(deep,rad,.03)]:
        panel(col,[(x+s*offset,y+r*sin(a*tau/8),z+r*cos(a*tau/8)) for a in range(8)],(s,0,0))

def line_rail(a,b,num=None):
    n=num or max(1,ceil((Vector(a)-Vector(b)).length/2.95))
    for i in range(n):
        x,y,z=Vector(a).lerp(Vector(b),i/n)
        post(pearl,x,y,z,.057,.94,4)
    for y,col,diam in ((.43,pearl,.032),(.94,pale,.055)):
        tube(col,(a[0],a[1]+y,a[2]),(b[0],b[1]+y,b[2]),diam,4)

def bell(c,x,y,z,w,h,d):
    rings=[]
    for j in range(1,7):
        t=tau*(j/14-.25)
        rings.append([(x+w*cos(t)*cos(i*tau/10),y+h*sin(t),z+d*cos(t)*sin(i*tau/10)) for i in range(10)])
    for a,b in zip(rings,rings[1:]):
        for i in range(10):face(c,a[i-1],b[i-1],b[i],a[i])
    face(c,*rings[0]);face(c,*rings[-1][::-1])


# name, length, beam, draft, air draft, eye offset and height,
# weather deck, forward sheer, bow rake, funnel station, mast centre
classes=[
 ('jplh150',150,16.5,7,40,28.4,15,6.1,3.3,5.8,3.2,-14.4),
 ('jplh140',140,16.5,5.2,38,29.5,15.3,6.2,3.1,5.1,8.4,-9.6),
 ('jpl120',120,14,4.6,31,30,13.3,5.55,3.0,4.5,6.5,-4.4),
 ('jpl95',95,12.6,3.4,32,16,14.3,5.52,3.1,6.7,0,2.8),
 ('jpl89',89,11,3.1,29,15.5,12.3,4.73,2.9,5.8,0,1.27),
 ('jpm72',72,10,2.6,26,9.6,9.5,3.54,3.8,6.4,0,4.8)]
ocean=0x124c8a
mint=0x356e64
slate=0x526578
lantern=0xb74432

def hull():
    # Long raised forecastle for the hangar ships, chine and cutback
    # transoms for the waterjets. Each row defines a swept section.
    b=B/2
    sections=[(-1,.008,.008,1.,1.),(-.99,.088,.035,.97,.98),
     (-.968,.21,.082,.91,.96),(-.93,.349,.155,.83,.9),
     (-.891,.468,.231,.74,.81),(-.834,.62,.354,.62,.67),
     (-.77,.746,.48,.49,.5),(-.674,.88,.66,.33,.27),
     (-.56,.957,.814,.17,.08),(-.486,.99,.91,.095,.048),
     (-.39,1,.973,.025,0),(-.284,1,.995,0,0),(-.2,1,1,0,0),
     (-.05,1,1,0,0),(.21,1,1,0,0),(.53,1,1,0,0),
     (.71,.996,.955,0,0),(.86,.983,.855,0,-.04),
     (.97,.956,.759,0,-.19),(1,.91,.699,0,-.29)]
    panels=[0x622f31,0x843632,bottom,splash,splash,shade,cloud,pearl,paint,pale,cloud]
    last=None
    railpoint=[]
    for u,w,q,k,a in sections:
        z=u*H
        v=w*b
        t=q*b
        h=F+k*sheer
        r=a*rake
        under=-D*(.96 if jet else .43)
        if u<-.57: under=-D*(.38+.62*(1-k))
        elif u<.56:under=-D
        else:under=-D*(1-(u-.56)*(.71 if jet else 1.83))
        chineW=t+(v-t)*(.79 if jet else .43)
        row=[(t*.21,under,z+r),(t*.62,under*.895,z+r),
          (.92*t,under*.69,z+r*.98),(.98*t,under*.37,z+r*.94),
          (t,-.09,z+r*.9),(t,.19,z+r*.865),
          (t+.015*(v-t),.28,z+r*.85),
          (chineW-.104*w,h*.368,z+r*.7),(chineW,h*.388,z+r*.65),
          (v-.018*w,h-.108,z),(v,h-.071,z),(v,h,z)]
        if last:
            for side in sides:
                for i,c in enumerate(panels):
                    face(c,*[(side*x,y,f) for x,y,f in (last[i],last[i+1],row[i+1],row[i])][::side])
            for i,c in [(0,bottom),(-1,mint if L>89 else walkway)]:
                x,y,f=last[i];p,m,j=row[i]
                face(c,*[(-x,y,f),(-p,m,j),(p,m,j),(x,y,f)][::1 if i<0 else -1])
        else:first=row
        railpoint.append((v-.087 if v>.12 else .026,h,min(H-.08,max(-H+.15,z))))
        last=row
    for end,side in [(first,-1),(last,1)]:
        for i,c in enumerate(panels):
            x,y,z=end[i];w,h,v=end[i+1]
            face(c,*[(-x,y,z),(x,y,z),(w,h,v),(-w,h,v)][::side])
    for s in sides:
        for p,q in zip(railpoint,railpoint[1:]):
            x,y,z=p;u,h,v=q
            if v<H*.55 or L==72:
                line_rail((s*x,y,z),(s*u,h,v))
            if v<H*-.52:
                edge=[(s*x,y,z),(s*u,h,v),(s*u,h+.56,v),(s*x,y+.56,z)]
                panel(pale,edge,(s,0,0))
                panel(cloud,[(x*.997,y,z) for x,y,z in edge],(-s,0,0))
        # Anchor recess in the flared plating.
        x=s*b*.591
        a=(x,F*.73,-.827*H)
        tube(ink,(s*b*.437,F*.73,-.796*H),a,1.03,9)
        tube(shade,a,(x, F*.73-1.05,-.819*H),.21)
        tube(ink,(x,F*.73-1.05,-.819*H),(x,F*.73-.57,-.819*H+.66),.19)
        if L>=120:
            for j in range(13):portlight(s*(b-.078),F-.74,-H*.35+j*H*.063,s,.147)
        if L>72:
            count={150:6,140:8,120:9,95:2,89:2}[L]
            length=H*(.43 if L==120 else .32 if hangar else .1)
            for j in range(count):
                z=.95*H-length*(j+.5)/count
                frac=z/H
                x=b*(1 if frac<.71 else .996-.086*(frac-.71) if frac<.86 else .983-.245*(frac-.86))
                # Rounded corner gallery recesses follow the local taper.
                v=length/count*.411
                panel(deep,[(s*(min(b-.002,x+(.033 if L==120 else -.016)-d*max(0,(frac-.7))*b/H)),F-.98+a,z+d)
                      for d,a in [(-v,.33),(-v+.13,.57),(v-.12,.57),(v,.32),(v,-.38),(v-.13,-.51),(-v+.17,-.51),(-v,-.31)]],(s,0,0))
        for z in (-H*.697,-H*.552,H*.476,H*.658):bitt(s*(b*.69),F+(sheer*.36 if z<-.64*H else sheer*.17 if z<0 else .04),z)
    if jet:
        # Short nozzles carried inside the stern overhang.
        for factor in ([-.286,.286] if L==72 else [-.445,-.148,.148,.445]):
            x=b*factor
            for t,c,d in ((1.35,shade,.81),(.73,steel,.9),(.54,deep,.688)):
                tube(c,(x,-.68,H-3.18),(x,-.68,H-t),d,10)
    else:
        for s in sides:
            x=s*b*.425
            tube(splash,(x,-D*.67,H*.4),(x,-D*.67,H*.828),.64,8)
            tube(brass,(x,-D*.67,H*.82),(x,-D*.67,H*.85),.7,9)
            for j in range(4):
                angle=tau*j/4
                tube(brass,(x,-D*.67,H*.83),(x+cos(angle)*D*.285,-D*.67+sin(angle)*D*.285,H*.84),.31,4,.59)
            curb(bottom,x,-D*.85,H*.904,.25,D*.63,H*.069,.087)

def flaredeck():
    # Foredeck windlasses and service lockers.
    y=F+sheer*.57
    for s in sides:
        x=s*B*.082
        box(pearl,x,y,-H*.805,1.63,.67,2.28)
        tube(slate,(x-.73,y+.57,-H*.814),(x+.73,y+.57,-H*.814),.9,8)
        for d in [-.64,.64]:
            tube(shade,(x+d-.04,y+.57,-H*.814),(x+d+.04,y+.57,-H*.814),1.27,9)
        chain(shade,[(x,y+.43,-H*.814),(x*1.19,y+.61,-.858*H),(x*1.21,y+.82,-.88*H)],.135)
    w=B*.46
    z=-H*.577
    h=max(1.04,eye-F-6.41)
    curb(pale,0,F+.13,z,w,h,H*.174,.43)
    curb(pearl,0,F+h+.124,z,w+.31,.19,H*.176,.56)
    curb(mint,0,F+h+.31,z,w+.35,.07,H*.176,.57)
    for s in sides:
        box(shade,s*(w/2+.02),F+h*.64,z,.09,.81,1.87)
        line_rail((s*(w/2+.04),F+h+.385,z-.065*H),(s*(w/2+.04),F+h+.385,z+.071*H))

def wheelhouse():
    # Large hulls have two separated open galleries. Smaller hulls have an
    # enclosed shoulder, a stepped forecastle, and side cutouts.
    f=-eyeZ+1.18
    r={150:-5.7,140:3.9,120:1.21,95:8.6,89:7.71,72:9.28}[L]
    z=(f+r)/2
    half=B*.5
    upper=eye-1.73
    ledge=F+(upper-F)*.49
    roof=eye+1.33
    w=B*(.88 if jet else .77)
    fwd=f-1.84
    body=(fwd+r)/2
    width=B*(.7 if not jet else .89)
    loft(0,[(F-.05,body-.68,width+.44,r-fwd+1.36,.85,cloud),
            (upper-.14,body,width,r-fwd,.74,pale)])
    curb(paint,0,upper-.22,z,B*.952,.26,r-f+.16,.93)
    curb(mint,0,upper+.04,z,B*.945,.09,r-f+.15,.96)
    if L>=120:
        for level in (ledge,upper-.06):
            curb(cloud,0,level-.15,z,B*.914,.21,r-f,.71)
            for s in sides:
                line_rail((s*half*.884,level+.07,f+.83),(s*half*.884,level+.07,r-.76))
                if level==ledge:
                    for j in range(10):
                        t=f+1.85+(r-f-3.7)*j/9
                        box(cloud,s*half*.852,F+(ledge-F)*.5,t,.094,ledge-F,.13)
                        portlight(s*width*.501,level+1.02,t,s,.227)
                else:
                    ring(s*half*.88,level+.55,z)
                for j in range(8):
                    t=f+1.91+(r-f-4.13)*j/7
                    box(shade,s*(width/2+.12),level-.84,t,.14,.73,.89)
        for s in sides:
            x=s*half*.918
            base=f+5.5
            tube(pearl,(x,ledge,base),(x,upper,base+3.8),.98,4,.21)
            for j in range(10):box(steel,x,ledge+(upper-ledge)*j/10+.084,base+j*.38,1.03,.07,.36)
            tube(pearl,(x+s*.42,ledge+.88,base),(x+s*.42,upper+.88,base+3.8),.07)
    else:
        for s in sides:
            x=s*(width*.5+(.242 if L!=72 else .14))
            openCount={72:0,89:3,95:1}[L]
            for j in range(openCount):
                t=r-2.88-j*3.56
                low=F+.49
                p=[(x,low,t-1.41),(x,low,t+1.47),(x,low+1.94,t+.97),(x,low+1.94,t-1.98)]
                panel(shade,p,(s,0,0))
                box(pearl,x+s*.033,low+.55,t,.04,.064,2.77)
                for offset in [-.81,0,.81]:
                    post(pearl,x+s*.037,low,t+offset,.074,1.85,4)
                box(cloud,x+s*.043,low+.82,t,.052,.065,2.69)
            if L in (95,89):
                # Ventilation grille under the side windows and service door.
                t=f+2.87
                box(pearl,x,F+1.34,t,.16,2.32,1.14)
                box(pale,x+s*.073,F+1.34,t,.109,2.21,.97)
                portlight(x+s*.134,F+1.81,t,s,.184)
                if L==95:
                    for j in range(6):
                        box(shade,s*(B*.435+.37),eye-.2+j*.17,r-4.77,.205,.108,4.82)
                    box(shade,s*(B*.437+.36),eye-.08,r-4.77,.08,.89,5.1)
            if L==72:
                for j in range(7):
                    box(cloud,x,F+1.52,f+.55+j*2.22,.19,2.37,.63)
                line_rail((x,F+.04,f+.36),(x,F+.04,r-.32))
            line_rail((s*half*.927,upper+.13,f+.71),(s*half*.927,upper+.13,r-.72))
            ring(s*half*.94,upper+.58,z)
    # Sloped bridge and corner glass on both faces, with clear mullions.
    n=11 if hangar else 9 if L>=95 else 7
    w=B*(.91 if hangar else .87)
    a=1.01 if L>90 else .82
    depth=r-f
    loft(0,[(upper+.12,z,w,depth,a,pale),(eye-.56,z,w,depth,a,paint),
            (eye+.59,z-.226,w+.39,depth+.452,a,glass),
            (eye+.93,z-.255,w+.42,depth+.51,a,paint)])
    curb(pale,0,eye+.93,z-.25,w+.78,.26,depth+.92,a)
    curb(mint,0,eye+1.19,z-.25,w+.51,.075,depth+.83,a)
    for j in range(n+1):
        ux=(j/n-.5)
        tube(white,(ux*(w-2*a),eye-.57,f-.045),(ux*(w+.39-2*a),eye+.66,f-.53),.099,4)
    for s in sides:
        for off in (0,1.3,2.58,4.14):
            tube(pale,(s*(w/2+.029),eye-.58,f+a+off),(s*(w/2+.236),eye+.6,f+a+off),.142,4)
        x=s*(half-.35)
        box(ink,s*(half-.445),eye-.8,-eyeZ+4,.235,.42,.87)
        box(0x178d6c if s>0 else lantern,x,eye-.8,-eyeZ+4,.114,.229,.61)
        # Windowless aft portion and recessed side bridge door.
        dz=depth-6.72
        box(pale,s*(w*.5-.035),eye,f+5.91+dz/2,.58,1.44,dz)
        box(steel,s*(w*.5+.285),eye-.51,f+6.54,.045,1.99,.88)
        box(cloud,s*(w*.5+.311),eye-.51,f+6.54,.042,1.88,.797)
        box(deep,s*(w*.5+.361),eye,f+6.54,.029,.52,.56)
        line_rail((s*(w/2-.38),roof,f+.31),(s*(w/2-.38),roof,r-.72))
        for j in range(2 if L>=120 else 1):
            top=1.13 if j else .59
            z0=f+5.87+j*6.6
            post(cloud,s*B*.303,roof,z0,.29,1.82)
            bell(paint,s*B*.303,roof+1.93,z0,top,top*1.03,top)
        post(ink,s*B*.405,roof,r-1.13,.06,eye*.54)
    line_rail((-w/2+a,roof,f-.29),(w/2-a,roof,f-.29))
    if hangar or L==120:
        f2=f+depth*.528
        top=roof+1.67
        curb(pale,0,roof-.09,(r+f2)/2,B*.714,1.98,r-f2,.37)
        for s in sides:
            for j in range(9):
                step=(r-f2-.82)/9
                box(ink,s*B*.36,roof+.85,f2+.41+(j+.5)*step,.096,1.32,step-.08)
        roof+=1.91
    mast(mastZ,roof,air,paint,L in (150,140),True)

def mast(z,y,top,c,lattice,main):
    span=top-y
    step=span*.731
    pole=top-1
    w=3.36 if main else 2.09
    if lattice:
        for i in range(5):
            dim=w*(1-.46*i/5)
            dim2=w*(1-.46*(i+1)/5)
            row=y+i*step/5
            hi=row+step/5
            for s in sides:
                for f in sides:
                    tube(c,(s*dim/2,row,z+dim*f/2),(s*dim2/2,hi,z+dim2*f/2),.193,6)
                tube(c,(s*dim/2,row,z-dim/2),(-s*dim2/2,hi,z-dim2/2),.105)
                tube(c,(s*dim/2,row,z+dim/2),(-s*dim2/2,hi,z+dim2/2),.105)
                tube(c,(s*dim/2,row,z-dim/2),(s*dim2/2,hi,z+dim2/2),.121)
                tube(c,(s*dim/2,row,z+dim/2),(s*dim2/2,hi,z-dim2/2),.121)
            box(c,0,row,z,dim,.11,dim)
    else:
        loft(0,[(y-.16,z,w*.8,w*.91,.36,c),(y+step,z+.34,.83,1.02,.24,c)])
    for j in [.215,.459,.73]:
        level=y+span*j
        v=6.23 if j==.73 else 3.58
        if not main:v*=.76
        cx=z-.5
        curb(c,0,level,cx,v,.19,3.11,.37)
        line_rail((-v*.46,level+.19,cx-1.43),(v*.46,level+.19,cx-1.43))
        for side in sides:
            tube(c,(0,level-1.12,z),(side*v*.42,level,cx),.16,4)
            post(c,side*v*.46,level,cx,.088,1.58,4)
        post(c,0,level+.19,cx-1.09,.46,.64,7)
        box(c if L!=72 else ocean,0,level+.93,cx-1.09,v*.72,.25,.36)
    post(c,0,y+step,z,.218,top-y-step-.13,8)
    post(paint,0,top-.189,z,.25,.189)
    box(c,0,pole,z,3.1,.15,.18)
    for s in sides:
        post(c,s*1.48,pole,z,.061,.78,4)

def stack():
    # Twin gallery and hangar ships have a broad banded funnel.
    z=funnel
    lo=F+2.17
    hi=eye+(6.61 if L==150 else 5.42 if L==140 else 5.21)
    w=B*.43
    n=12.7 if L==120 else 10.23
    loft(0,[(lo,z,w+.83,n+1,.87,pearl),(hi-6.47,z,w,n,.87,paint),
            (hi-2.37,z,w,n,.87,ocean),(hi-2.09,z,w,n,.87,pale),
            (hi,z,w+.23,n+.37,.94,coal)])
    for s in sides:
        post(ink,s*1.67,hi,z,1.49,.27)
        post(ink,s*1.67,hi,z+2.61,1.23,.19)
        for j in range(8):box(slate,s*(w*.5+.33),lo+j*.267,z,.19,.121,n*.77)
        for j in range(4):
            box(cloud,s*B*.384,F+2.42,z-4.6+j*1.29,.15,4.77,.13)

def launch(s,z,y,cover,small=False):
    r=1.06 if not small else .79
    x=s*(B*.5-1.42 if not small else B*.5-1.39)
    last=None
    for t,b in [(-3.74,.08),(-3.22,.74),(-2.23,1.09),(-1.55,1.12),(2.11,1.12),(3.47,.91)]:
        rise=max(0,-t-1.85)*.193
        pts=[(x+i*b*r,y+(h+rise)*r,z+t*r) for i,h in
             [(0,.12),(.74,.37),(1,1),(.81,1.12),(-.81,1.12),(-1,1),(-.74,.37)]]
        if last:
            for i,c in enumerate((cream2,cream2,cream2,ink,deck,ink,cream2)):
                face(c,last[i-1],last[i],pts[i],pts[i-1])
        else:face(shade,*pts[::-1])
        last=pts
    face(steel,*last)
    if cover==orange:
        loft(x,[(y+1.1,z,2.02,5.45,.5,orange),(y+1.8,z,.87,4.03,.26,orange)])
    else:
        curb(cover,x,y+r,z,1.04,.68,2.08,.31)
        box(glass,x,y+r+.68,z-.31,.98,.41,.073)
    for j in (-1,1):
        a=z+j*2.21*r
        x0=x-s*1.26
        box(steel,x0,F+.19,a,1.04,.51,.58)
        chain(pale,[(x0,F+.25,a),(x0,y-.82,a),(x,y-.22,a),(x,y+.18,a)],.49,4)
        chain(pearl,[(x0,y-.48,a),(x0,y+2.1,a),(x,y+2.84,a)],.21,4)
        tube(shade,(x,y+2.82,a),(x,y+1.11,a),.058,4)
def crane(x,y,z):
    post(cloud,x,y,z,.77,1.92)
    post(steel,x,y+1.71,z,.91,.29)
    chain(pale,[(x,y+2,z),(x,y+3.43,z+.54),(x,y+2.73,z+3.36),(x,y+1.85,z+4.73)],.45,4)
    tube(steel,(x,y+2.1,z),(x,y+2.84,z+2.18),.14)
    tube(coal,(x,y+1.85,z+4.73),(x,y+.87,z+4.73),.074)
def afterdeck():
    if hangar:
        fore=21 if L==140 else 24
        end=H-(33 if L==140 else 37)
        w=B*.83
        y=F+6.94
        z=(fore+end)/2
        curb(paint,0,F,z,w,6.93,end-fore,.44)
        curb(pale,0,y,z,w+.35,.15,end-fore+.48,.47)
        for s in sides:
            line_rail((s*w*.486,y+.16,fore+.33),(s*w*.486,y+.16,end-.33))
            box(steel,s*w*.237,F+3.13,end+.035,w*.422,6.17,.13)
            for j in range(9):
                box(pearl,s*w*.237,F+.5+j*.648,end+.103,w*.408,.584,.049)
            box(pale,s*w*.511,F+1.45,fore+2.25,.38,2.67,1.08)
            post(pearl,s*w*.333,y,z+2.82,.48,1.42)
            bell(pale,s*w*.333,y+1.68,z+2.82,.81,.84,.81)
            for j in range(6):
                portlight(s*w*.5,F+2.18,fore+4.3+j*1.4,s,.183)
        mast(z-2.45,y+.12,30.33 if L==150 else 28.41,coal,True,False)
        for s in sides:
            if L==150:launch(s,1.63,F+5.2,orange)
            else:launch(s,8.44,F+4.33,deck)
            launch(s,14.87 if L==150 else 16.51,F+4.55,cream2,True)
    elif L==120:
        curb(pale,0,F,19,11.52,2.39,18.02,.8)
        curb(mint,0,F+2.39,19,11.6,.174,18.35,.87)
        for s in sides:
            launch(s,9.67,F+5.28,cream2)
            crane(s*3.45,F+2.56,18.47)
        curb(cloud,0,F+2.58,21.51,3.82,2.11,5.34)
        post(pale,0,F+4.63,21.51,.54,4.13)
    else:
        z=17 if L!=72 else 15
        w=B*.726
        curb(cloud,0,F-.12,z,w,2.11,11.26,.61)
        curb(mint,0,F+2,z,w+.4,.21,11.49,.62)
        for s in sides:
            line_rail((s*w/2,F+2.21,z-5.13),(s*w/2,F+2.21,z+5.21))
            launch(s,z-3.5,F+(4.68 if L==95 else 2.56),rubber if L!=95 else cream2,True)
        crane(-1.06,F+2.22,z+.41)
        if L==72:
            crane(1.58,F,23.91)
            for s in sides:
                line_rail((s*B*.383,F,21.1),(s*B*.383,F,H-.18))
                box(cloud,s*2.11,F+.71,H-3.08,1.94,1.42,2.03)
            return
    # Open stern work deck. Rails and a white ring with no hull identifiers.
    z0={150:39,140:37.5,120:28.83,95:23.11,89:23.11}[L]
    end=H-.26
    w=B*.88
    z=(z0+end)/2
    curb(mint,0,F,z,w,.079,end-z0,.37)
    for s in sides:
        line_rail((s*w/2,F+.083,z0),(s*w/2,F+.083,end-.17))
        box(pale,s*(w/2-.71),F+.089,z,.13,.02,end-z0-.31)
    line_rail((-w/2,F+.085,end-.09),(w/2,F+.085,end-.09))
    box(pale,0,F+.094,z,.123,.018,end-z0-.47)
    if L!=120:
        for j in range(48):
            def p(i):return (.321*w*cos(i*tau/48),F+.102,z+.321*w*sin(i*tau/48))
            tube(pale,p(j),p(j+1),.135,4)
    for dz in (-.22,.22):
        box(pale,0,F+.093,z+(end-z0)*dz,w-.95,.021,.129)
def outfit():
    hull()
    flaredeck()
    wheelhouse()
    if L>=120:stack()
    afterdeck()
    for s in sides:
        x=s*B*.409
        for j in range(4 if not jet else 2):
            z=(4 if not jet else 7)+j*1.38
            box(pearl,x,F+.11,z,1.65,.25,.88)
            tube(cloud,(x-.72,F+.77,z),(x+.72,F+.77,z),.97,8)
            for d in (-.58,.58):
                tube(steel,(x+d-.046,F+.77,z),(x+d+.046,F+.77,z),1.005,8)

def proofs(out):
    out.mkdir(parents=True,exist_ok=True)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    vc=nodes.new('ShaderNodeVertexColor')
    vc.layer_name='COLOR_0'
    mat.node_tree.links.new(vc.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value=.49
    scene.render.engine='CYCLES'
    scene.cycles.samples=2
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1056
    scene.render.resolution_y=528
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.use_stamp=False
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.54,.665,.762)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for pos,strength in [((36,36,48),3.78),((-32,-21,34),2.1)]:
        l=bpy.data.lights.new('Daylight','SUN')
        l.energy=strength;l.angle=.18
        sun=bpy.data.objects.new('Daylight',l)
        scene.collection.objects.link(sun)
        sun.location=pos
        sun.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    camera=bpy.data.cameras.new('Study')
    cam=bpy.data.objects.new('Study',camera)
    scene.collection.objects.link(cam)
    scene.camera=cam
    camera.type='ORTHO'
    camera.ortho_scale=L*1.145
    for pos,tag in [((160,50,33),'bow'),((-95,-81,48),'stern')]:
        cam.location=pos
        cam.rotation_euler=(Vector((0,0,air*.382))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath='//'+name+'-'+tag+'.png'
        if tag=='bow':
            bpy.context.view_layer.objects.active=ob
            ob.select_set(True)
            bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),relative_remap=False)
        bpy.ops.render.render(write_still=True)



white=paint
cream2=0xdfd3bb
for name,L,B,D,air,eyeZ,eye,F,sheer,rake,funnel,mastZ in classes:
    if len(args)>2 and name not in args[2:]:continue
    H=L/2
    jet=L<120
    hangar=L>=140
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    verts.clear();polys.clear();colors.clear()
    outfit()
    # Bake vertex-coloured mesh with no world transforms, maps or external assets.
    scene=bpy.context.scene
    m=bpy.data.meshes.new(name)
    m.from_pydata(verts,[],polys)
    m.update()
    assert not m.validate(verbose=True)
    vc=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(m.polygons,colors):
        k=.95+.05*max(0,f.normal.z)+.09*min(0,f.normal.z)
        col=tuple(round(((c>>shift)&255)*k)/255 for shift in (16,8,0))+(1,)
        for i in f.loop_indices:vc.data[i].color_srgb=col
    ob=bpy.data.objects.new(name,m)
    scene.collection.objects.link(ob)
    mat=bpy.data.materials.new('finish')
    mat.diffuse_color=(1,1,1,1)
    m.materials.append(mat)
    bpy.context.view_layer.update()
    print('Dimensions',list(ob.dimensions),'extent',list(map(min,zip(*verts))),list(map(max,zip(*verts))))
    print('Triangles',sum(len(f)-2 for f in polys))
    assert abs(ob.dimensions.y-L)<.001 and abs(ob.dimensions.x-B)<.001
    assert abs(ob.dimensions.z-D-air)<.001
    asset=out/(name+'.glb')
    asset.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',export_yup=True,
        export_texcoords=False,export_normals=True,export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print('Wrote',asset.name,asset.stat().st_size)


    if 'proof' in args[1:]:proofs(out)
