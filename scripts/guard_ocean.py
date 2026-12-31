"""Anonymous ocean patrol hulls. Run Blender 4.5 -b -t 2 --factory-startup
--python scripts/guard_ocean.py -- <output directory> [--proof]
Common vertex-colour helpers adapted from the project's patrol428.py.
USCG Acquisition Directorate fact sheets, page 1: NSC_0625, OPC_0523, FRC.
Dimensions and performance from public specifications. Shapes and all
fittings are original visual approximations. No imported geometry or images.
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
if '--' not in sys.argv: raise RuntimeError('Specify -- destination')
out = Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(exist_ok=True,parents=True)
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
    """Chamfered rising sections. Heights and station positions in metres."""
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


# Dimensions and bridge templates use the unrounded 0.3048 conversion.
# Signals and bridge seats below are graphic estimates, not surveyed locations.
models={
 'usnsc': (127.4064,16.4592,6.858,41,23.4,15.55,-19,21.4,-7.9,37.1,-19,13.3,7.65,5.2),
 'usopc': (109.728,16.4592,5.1816,36.5,31.2,14.4,-26,19.1,-17,32.8,-26,12.2,7.55,4.95),
 'usfrc': (46.9392,7.62,2.8956,16.4,5.45,6.97,2.9,15.9,None,None,3.2,5.87,3.53,2.87)
}
white=0xf7faf6
deck=0x4b5960
rubber=0x171f23
deep=0x102128
mint=0x9ed1dc
canvas=0xe8d6aa
gold=0xbf892e
red=0xc34527

def ladder(x,y,z,h,dx=.58):
    for s in sides:post(steel,x+s*dx/2,y,z,.052,h,4)
    for i in range(1,int(h/.32)):
        box(cloud,x,y+i*.32,z,dx,.056,.086)

def platform(x,y,z,w,d,h=.14):
    curb(pearl,x,y,z,w,h,d,min(.34,w*.15,d*.15))
    curb(deck,x,y+h-.01,z,w-.07,.023,d-.07,min(.33,w*.14,d*.14))

def relief(x,y,z,w,h,shutter=False):
    s=1 if x>0 else -1
    box(pearl,x,y,z,.06,h+.19,w+.19)
    box(ink,x+s*.041,y,z,.061,h,w)
    if shutter:
        for i in range(1,int(h/.18)+1):
            box(shade,x+s*.081,y-h/2+.16*i,z,.059,.093,w*.96)
    else:
        box(tint,x+.081*s,y,z,.055,h*.78,w*.84)
        box(reflection,x+.12*s,y+h*.17,z,.026,h*.105,w*.84)

def door(x,y,z):
    box(pearl,x,y+.9,z,.1,1.85,.94)
    s=1 if x>0 else -1
    box(white,x+s*.066,y+.9,z,.054,1.73,.81)
    tube(ink,(x+.094*s,y+1.43,z),(x+.108*s,y+1.43,z),.31,10)
    for off in (.43,1.24): box(steel,x+.1*s,y+off,z+.4,.12,.24,.076)
    box(steel,x+.17*s,y+.9,z-.25,.08,.068,.3)

def raft(x,y,z):
    box(shade,x,y+.135,z,.88,.27,1.84)
    tube(paint,(x,y+.6,z-.79),(x,y+.6,z+.79),.82,10)
    for sign in sides:tube(steel,(x,y+.6,z+.47*sign),(x,y+.6,z+.54*sign),.85,10)

def dome(x,y,z,r):
    post(pearl,x,y,z,r*1.17,r*.8,12)
    for i in range(5):
        post(white,x,y+r*(.77+i*.244),z,r*(2.0,2.0,1.93,1.61,1.04)[i],r*.25,12)

def boat(x,y,z,l):
    k=l/8
    def q(a,b,c):return x+a*k,y+b*k,z+c*k
    for s in sides:
        p=[q(s*w,h,v) for w,h,v in [(.12,1.15,-3.8),(.83,1,-3.3),(1.18,.86,-2.4),(1.22,.84,1.1),(1.17,.89,3.48)]]
        chain(rubber,p,.51*k,8);chain(orange,[(a+s*.145*k,b+.186*k,c) for a,b,c in p],.132*k)
        for u,v in zip(p,p[1:]):
            face(shade,*[(x,y,u[2]),u,v,(x,y,v[2])][::s])
        tube(pearl,q(s*.86,.68,2.24),q(s*.72,2.35,2.64),.081*k)
        for t in [-1.84,2.1]:
            tube(shade,q(s*1.24,-.09,t),q(s*.41,.48,t),.15*k,4)
    tube(cloud,q(-.72,2.35,2.64),q(.72,2.35,2.64),.081*k)
    box(orange,*q(0,1,-1.1),1.31*k,.94*k,1.06*k)
    box(glass,*q(0,1.63,-1.38),1.24*k,.47*k,.22*k)
    box(rubber,*q(0,.72,3.42),.83*k,.94*k,.813*k)
    box(walkway,*q(0,.55,.6),2.11*k,.09*k,5.64*k)
    for i in range(2):
        for s in sides:box(orange,*q(.52*s,.99,.5+i*.94),.52*k,.74*k,.46*k)

def davit(s,x,y,z,k=1):
    for j in sides:
        a=s*(x-1.72*k)
        b=z+2.35*j*k
        post(pearl,a,y,b,.49*k,1.08*k)
        tube(cloud,(a,y+.92*k,b),(s*(x-1.93*k),y+2.92*k,b),.445*k,4)
        tube(cloud,(s*(x-1.93*k),y+2.92*k,b),(s*(x+.18*k),y+3.54*k,b),.337*k,4)
        tube(shade,(s*(x+.1*k),y+3.51*k,b),(s*x,y+.9*k,b),.041)
        tube(steel,(a,y+1.26*k,b),(s*(x-.77*k),y+3.18*k,b),.114*k)
    tube(pearl,(s*(x-1.89*k),y+2.79*k,z-2.4*k),(s*(x-1.89*k),y+2.79*k,z+2.4*k),.18*k)
    boat(s*x,y+.17*k,z,8*k)

def shell():
    # Each end has a different sheer, flare, stem rake and transom setback.
    if nsc:
        rows=[(0,.006,8.18),(.025,.22,8.13),(.066,.44,7.96),(.11,.63,7.82),(.16,.78,7.61),(.24,.925,7.27),(.305,.979,7.05),(.35,.998,6.98),(.45,1,6.98),(.57,1,6.98),(.71,1,6.98),(.81,.989,6.98),(.88,.968,6.98),(.895,.964,4.5),(.947,.945,4.5),(1,.885,4.5)]
        rake=7.54
    elif opc:
        rows=[(0,.007,7.74),(.03,.224,7.45),(.085,.5,7.13),(.14,.713,6.69),(.22,.9,6.4),(.29,.984,6.3),(.36,1,6.3),(.54,1,6.3),(.735,1,6.3),(.845,.991,6.3),(.90,.969,6.3),(.917,.963,4.26),(.97,.927,4.26),(1,.888,4.26)]
        rake=6.25
    else:
        rows=[(0,.007,4.15),(.038,.276,3.96),(.091,.538,3.7),(.173,.803,3.43),(.248,.935,3.27),(.347,.978,3.18),(.399,.993,3.14),(.443,.996,2.12),(.553,1,2.12),(.726,1,2.12),(.885,.965,2.12),(.972,.905,2.12),(1,.825,2.12)]
        rake=2.84
    previous=None;outer=[]
    for f,t,h in rows:
        z=(f-.5)*L
        w=t*B/2
        r=rake*max(0,1-f/.32)**2-.8*max(0,(f-.907)/.093)**2
        a=w*(.984-.29*max(0,1-f/.295)**1.2)
        k=-D*(1-.32*max(0,1-f/.20)**2-.53*max(0,(f-.58)/.42)**2)
        d=h*(.49 if nsc else .58)
        row=[(a*.135,k,z+r*1.11),(a*.52,k*.94,z+r*1.06),(a*.846,k*.68,z+r*.97),(a*.965,k*.34,z+r*.9),
             (a*.998,-.22,z+r*.82),(a,.24,z+r*.76),(a*.902+w*.098,.78,z+r*.62),
             (w*.997,d,z+r*.29),(w*.999,d+.085,z+r*.283),(w,h-.135,z),(w*.994,h,z)]
        outer.append((w,h,z))
        if previous:
            for j,c in enumerate([bottom,bottom,bottom,bottom,boot,pearl,cloud,pearl,paint,white]):
                for s in sides:
                    face(c,*[(s*x,y,v) for x,y,v in (previous[j],previous[j+1],row[j+1],row[j])][::s])
            for j,c in ((0,bottom),(-1,deck)):
                x,y,v=previous[j];a1,b1,z1=row[j]
                face(c,*[(-x,y,v),(-a1,b1,z1),(a1,b1,z1),(x,y,v)][::1 if j<0 else -1])
        if not previous or f==1:
            for i in range(len(row)-1):
                a1,b1,c1=row[i];a2,b2,c2=row[i+1]
                face(bottom if i<=3 else boot if i==4 else cloud,
                     *[(-a1,b1,c1),(-a2,b2,c2),(a2,b2,c2),(a1,b1,c1)][::1 if not previous else -1])
        previous=row
    for s in sides:
        for p,q in zip(outer,outer[1:]):
            if nsc and -22<p[2]<26 and (p[2]<-1 or p[2]>8):continue
            start,end=[Vector((max(.015,x-.195)*s,y,max(-L*.5+.064,min(L*.5-.064,z)))) for x,y,z in (p,q)]
            n=max(1,round((end-start).length/(2.57 if not frc else 1.83)))
            # Short deck-edge housings aft, full rails elsewhere.
            rail([start.lerp(end,i/n) for i in range(n)]+[end],.24 if not frc and p[2]>.194*L and p[2]<L*.38 else .88)
        for p in outer[2:6]+outer[-2:-1]:
            x,y,z=p
            bitt(s*(x-.71),y,z)
        for i,z in enumerate([-.125*L,.06*L,.237*L,.338*L]):
            w=B*.49
            box(pearl,s*(w-.055),1.48,z,.098,.24 if frc else .34,1.17)
            box(shade,s*(w-.005),1.49,z,.047,.108 if frc else .206,.85)
        # Mooring winch and foredeck chain runs.
        z=L*(-.365)
        a=B*.114*s
        h=7.67 if nsc else 6.86 if opc else 3.59
        box(steel,a,h+.036,z,1.16,.113,1.41)
        post(ink,a,h+.08,z,.627,.63,10)
        post(steel,a,h+.65,z,.804,.095,10)
        tube(ink,(a,h+.30,z),(a*.58,h+.66,z-L*.085),.099)
    if not frc:
        for v in (-.25,-.205):
            z=v*L
            curb(steel,0,h-.52,z,2.17,.429,1.63)
            curb(cloud,0,h-.1,z,2.31,.118,1.72)
    return outer

def bridge():
    # Recessed wheelhouse with raked windows all around and overhanging roof.
    z,d,w,bevel,dy=(-18.05,8.24,12.7,1.69,1.82) if nsc else (-25.73,8.45,12.16,1.96,1.82) if opc else (-1.53,6.05,5.65,.86,1.03)
    y=eye-dy*.57
    loft(0,[(4.69 if frc else y-1.34,z,w-.77,d-.73,bevel,paint),(y-.17,z,w-.83,d-.48,bevel,white),
            (y,z,w-.52,d-.56,bevel,cloud),(y+dy,z,w,d,bevel,glass)])
    curb(pearl,0,y+dy,z,w+.47,.11,d+.48,bevel)
    platform(0,y+dy+.1,z,w+.69,d+.72,.167)
    def surround(v,h):
        x=w/2-v;k=d/2-v
        return [(-x+bevel,h,z-k),(x-bevel,h,z-k),(x,h,z-k+bevel),(x,h,z+k-bevel),
                (x-bevel,h,z+k),(-x+bevel,h,z+k),(-x,h,z+k-bevel),(-x,h,z-k+bevel)]
    low,top=surround(.216,y),surround(-.048,y+dy)
    for k in range(8):
        p,q=Vector(low[k-1]),Vector(low[k])
        v,u=Vector(top[k-1]),Vector(top[k])
        num=max(1,round((q-p).length/(1.056 if not frc else .885)))
        tube(white,p,v,.102,4)
        for j in range(num):
            e=p.lerp(q,(j+.059)/num);f=p.lerp(q,(j+.941)/num)
            g=v.lerp(u,(j+.059)/num);h=v.lerp(u,(j+.941)/num)
            face(tint,e,e.lerp(g,.63),f.lerp(h,.63),f)
            face(reflection,e.lerp(g,.63),e.lerp(g,.71),f.lerp(h,.71),f.lerp(h,.63))
            face(deep,e.lerp(g,.71),g,h,f.lerp(h,.71))
            if j:tube(white,p.lerp(q,j/num),v.lerp(u,j/num),.102 if not frc else .073,4)
    for s in sides:
        t=1 if not frc else .58
        dome(s*(w*.32),y+dy+.282,z+d*.22,.71*t)
        post(pearl,s*w*.25,y+dy+.282,z-d*.43,.14*t,.73*t)
        tube(cloud,(s*w*.25,y+dy+.93*t,z-d*.42),(s*w*.25,y+dy+.93*t,z-d*.42-.45*t),.46*t,8)
        if not frc:post(cloud,s*w*.185,y+dy+.28,z,.063,6.2 if nsc else 4,4)
        platform(s*(wx-1.17*t),sy-.84,sz,2.469*t,5.62*t)
        if frc:
            for u in (-1.19,1.19):
                tube(pearl,(s*2.56,4.64,sz+u),(s*3.37,5.04,sz+u),.12,4)
        box(white,s*(wx-.15),sy-.35,sz,.21,.83,4.98*t)
        box(deep,s*(wx-.057),sy,sz,.17,.39,.79)
        box(0x0e6e50 if s>0 else 0x9c3422,s*wx,sy,sz,.12,.24,.26)
        rail([(s*(wx-.19),sy-.05,sz+v*t) for v in (-2.33,0,2.33)],.41)
    if not frc:
        post(white,0,y+dy+.108,mz,.20,my-y-dy-.14)
    post(shade,0,my-.16,mz,.24,.34)

def mast(z,y,k,color):
    # Multiple service levels and angled signal yardarms.
    top=H-(2.12 if frc else 6.86)
    scope=top-y
    n=3 if not frc else 2
    if not frc:
        loft(0,[(y,z,2.95,3.72,.65,color),(top,z+.33,1.32,1.65,.3,color)])
    for s in sides:
        for f in sides:
            p=(s*2.32*k,y,z+2.48*f*k)
            q=(s*.61*k,top,z+.65*f*k)
            tube(color,p,q,.24*k,6)
            for i in range(n):
                a=Vector(p).lerp(Vector(q),i/n)
                b=Vector(p).lerp(Vector(q),(i+1)/n)
                tube(color,a,(b.x,b.y,2*z-b.z),.139*k,4)
    for i in range(n):
        h=y+(i+1)*scope/n
        w=(8.32-.97*i)*k
        box(color,0,h,z,w,.24*k,3.57*k)
        for s in sides:
            x=s*(w*.5-.24*k)
            tube(color,(s*1.01*k,h-1.95*k,z),(x,h,z),.157*k,4)
            post(ink,x,h,z,.24*k,.34*k)
            post(pearl,x,h+.31*k,z,.063,2.59*k,4)
        post(ink,0,h,z-1.17*k,1.31*k,.78*k)
        box(color if not frc else white,0,h+.89*k,z-1.16*k,w*.58,.29*k,.42*k)
    if not frc:
        ladder(0,y,z+1.76,scope)
        post(ink,0,top,az,.245,H-top-.245)
        post(steel,0,ay-.11,az,.35,.24)
        post(ink,0,H-.245,az,.66,.245)
    else:
        post(gold,0,top,z,.139,H-top)

def deck_aft(y,z,w,l):
    # Painted inset landing surface, alignment bars and tie-down cover rows.
    curb(rough,0,y,z,w,.059,l,.62)
    for side in sides:
        box(white,side*(w/2-.5),y+.078,z,.133,.031,l-1.05)
        box(white,0,y+.078,z+side*(l/2-.52),w-.91,.031,.14)
        box(white,side*3.55,y+.08,z,.14,.031,l-.92)
        box(cloud,side*5.1,y+.079,z,.21,.031,4.142)
    box(white,0,y+.08,z,.095,.03,l-1.07)
    r=4.35
    def pt(i):
        return (r*sin(i*tau/48),y+.099,z+r*cos(i*tau/48))
    chain(white,[pt(i) for i in range(49)],.089)
    for i in range(6):
        for side in sides:
            box(steel,side*6.09,y+.095,z+3.28*(i-2.5),.312,.034,.209)

def hangar(y,z,d,w,h,num):
    loft(0,[(y,z,w,d,.56,cloud),(y+h-.29,z,w-1.4,d-1.27,.52,white),(y+h,z,w-1.36,d-1.21,.51,pearl)])
    aft=z+d/2-.31
    platform(0,y+h,z,w-1.22,d-1.05)
    for k in range(num):
        x=(k-(num-1)/2)*5.25
        width=4.66 if num==2 else 7.83
        box(ink,x,y+3.19,aft,width,6.31,.75)
        for j in range(12):box(steel,x,y+.39+j*.49,aft+.40,width-.21,.444,.093)
        box(pearl,x,y+6.45,aft,width+.29,.28,.97)
        for s in sides:box(cloud,x+s*width*.5,y+3.1,aft,.18,6.12,1.15)
    for s in sides:
        for i in range(3):
            x=s*(w/2-.2)
            box(pearl,x,y+3.36,z+(i-1)*d*.26,.74,.99,1.32)
            box(cloud,x+s*.391,y+3.36,z+(i-1)*d*.26,.08,.84,1.11)
        box(steel,s*(w/2-1.21),y+h+.223,z,.259,.208,d-1.6)
        rail([(s*(w/2-1.12),y+h+.163,z+d*f) for f in [-.395,-.203,0,.203,.395]])
    return y+h+.16

def engines(x,y,z,h,w,d):
    loft(x,[(y,z,w,d,.59,cloud),(y+h*.73,z+.78,w*.87,d-.72,.52,white),
            (y+h-.52,z+1.17,w*.83,d-1.32,.41,paint),(y+h,z+1.32,w*.872,d-1.24,.39,ink)])
    for s in sides:
        for i in range(2):
            a=x+s*w*.186
            b=z+1.31+(i-.5)*d*.38
            tube(rubber,(a,y+h-.132,b),(a,y+h+.96,b+.41),.92,10)
            tube(shade,(a,y+h+.82,b+.36),(a,y+h+.91,b+.419),.977,10)
        for i in range(3):
            a=x+s*w*.438
            box(shade,a,y+h*.63,z+.95+(i-1)*d*.228,.338,h*.167,d*.189)
            for j in range(3):box(steel,a+s*.147,y+h*.63+(j-1)*.24,z+.95+(i-1)*d*.228,.071,.068,d*.188)

def national():
    loft(0,[(6.87,-13.61,15.81,21.14,1.92,cloud),(11.2,-13.3,14.65,19.5,1.71,paint),
            (13.78,-13.4,13.41,17.94,1.48,white)])
    platform(0,12.33,-18.27,14.64,10.22)
    for s in sides:
        for idx in range(3):
            z=-20.52+4.63*idx
            tube(cloud,(s*7.77,8.17,z),(s*7.37,10.32,z+.64),.54,4,1.09)
            box(pearl,s*7.61,9.03,z+.13,.68,.39,1.56)
        relief(s*6.98,12.28,-11.42,1.92,1.52,True)
        for i in range(3):raft(s*6,12.51,-17.52+1.79*i)
    bridge()
    loft(0,[(13.5,-8.23,8.2,7.61,.63,cloud),(18,-8.12,5.775,5.541,.52,white)])
    mast(-8.2,17.87,1,ink)
    engines(0,7,3.03,10.58,8.02,12.62)
    # Two stern-launched craft plus one starboard davit craft.
    davit(1,5.88,6.99,3.58,1.02)
    for z in (.05,2.18):
        raft(-6.53,7.00,z)
    box(cloud,-3.93,7.97,5.71,.255,1.97,1.09)
    door(-4.07,7.01,5.71)
    for z in (.12,5.78):
        box(pearl,-3.84,9.68,z,.381,.22,.49)
        ring(-4.08,9.68,z)
    for s in sides:
        for z in (1.17,5.82):
            relief(s*3.75,11.1,z,.78,.92)
        rail([(s*7.95,6.98,z) for z in (-4.38,-1.83,.73,3.27,5.84,8.32)])
    upper=hangar(6.97,17.78,16.67,15.38,6.78,2)
    for s in sides:
        dome(s*3.31,upper,16.32,1.15)
        box(cloud,s*4.65,upper+.31,21.36,1.74,.62,2.29)
    dome(0,upper,22.59,1.19)
    deck_aft(6.98,37.7,14.75,20.13)
    for s in sides:
        boat(s*2.1,4.51,56.9,10.18 if s<0 else 8.08)
        for z in ((55.1,59.18) if s<0 else (57.2,)):
            post(pearl,s*5.28,4.5,z,.43,2.635)
            tube(steel,(s*5.28,7.12,z),(s*4,8.25,z-1.96),.29,4)
            tube(white,(s*4,8.25,z-1.96),(s*1.89,7.86,z-.87),.25,4)
        rail([(s*x,4.50,63.60) for x in (4.34,5.71,7.11)])
        for z in (54.82,60.33):
            bitt(s*6.54,4.5,z)

def offshore():
    loft(0,[(6.19,-20.87,13.31,20.37,1.27,cloud),(12.14,-20.65,12.39,19.87,1.54,white)])
    platform(0,11.20,-25.9,14.33,9.79)
    for s in sides:
        for j in range(4):relief(s*6.49,9.05,-27.2+j*2.92,.836,.866)
        door(s*6.52,6.32,-24.2)
        for j in range(3):raft(s*5.75,11.49,-22.3+1.61*j)
        box(cloud,s*5.07,10.67,-15.74,2.97,.19,4.41)
    bridge()
    curb(paint,0,12.08,-17,9.63,3.26,9.27,.84)
    platform(0,15.34,-17,10.12,9.54)
    mast(-17,15.47,.917,ink)
    top=hangar(6.29,6.83,36.02,10.76,7.18,1)
    engines(0,top,-.24,4.64,5.65,6.54)
    for s in sides:
        for z in (-5.74,6.24):
            if s<0 and z>0:
                box(pearl,s*5.94,7.21,z,1.27,1.80,5.4)
                relief(s*6.586,7.31,z,4.1,1.04,True)
            else:davit(s,6.804,6.31,z,.89)
        for z in (12.44,14.61,16.76):raft(s*6.4,6.32,z)
        for z in (-3.48,20.39):
            ring(s*5.59,8.43,z)
        for i in range(6):
            box(steel,s*5.44,9.99+i*.18,15.45,.66,.084,3.316)
        dome(s*3.36,top,-7.75,.852)
        rail([(s*5.64,4.26,46.72+i*1.73) for i in range(5)])
    deck_aft(6.3,34.48,14.85,18.49)
    for s in sides:
        for z in (49.31,52.14):
            post(rubber,s*4,4.26,z,.86,.62)
            post(steel,s*4,4.86,z,.97,.11)
        ladder(s*5.37,4.25,45.51,2.41)

def response():
    loft(0,[(2.03,1.44,5.33,19.91,.68,cloud),(4.56,1.45,5.08,18.21,.51,white)])
    platform(0,4.56,1.44,5.78,18.56)
    for s in sides:
        for z in (-6.17,-5,-3.83,-2.67,2.59,3.82):relief(s*2.646,4.03,z,.676,.341)
        for z in (1.15,5.32):door(s*2.642,2.26,z)
        ring(s*2.78,3.91,7.24)
        post(steel,s*2.95,3.17,-9.44,.22,1.41)
        for z in (8.51,10.61):raft(s*2.12,4.73,z)
        for z in (2.53,4.95,7.35,10.1):
            post(white,s*2.735,4.68,z,.086,2.73)
        rail([(s*2.75,4.7,z) for z in (2.43,5.45,7.53,10.12)])
        ring(s*2.98,6.09,1.11)
        box(boot,s*3.766,1.13,9.42,.071,.434,2.485)
        tube(rubber,(s*3.711,1.13,8.31),(s*3.81,1.13,8.31),.685,8)
    bridge()
    for s in sides:
        post(pearl,s*.984,4.69,3.95,.169,2.72)
    curb(canvas,0,7.38,6.28,5.61,.079,8.27)
    mast(2.9,7.41,.422,gold)
    for s in sides:
        dome(s*1.38,7.48,1.25,.469)
        post(pearl,s*2.27,7.48,-3.61,.049,4.895,4)
        for z in (12.7,15.6,19.61,22.35):post(ochre,s*2.58,2.12,z,.089,2.71)
        for z in (14.23,19.14):
            tube(gold,(s*2.43,2.12,z),(s*2.43,4.76,z+2.28),.072)
            box(steel,s*2.32,2.18,z,.315,.165,4.52)
        chain(rubber,[(s*x,1.93,z) for x,z in ((3.624,9),(3.593,13.2),(3.355,18),(3.13,22.3))],.123)
    curb(canvas,0,4.82,17.57,5.47,.071,9.966,.244)
    boat(0,2.13,17.41,8.296)
    for s in sides:
        curb(white,s*2.29,2.12,22.54,1.534,.38,1.43)
        bitt(s*2.19,2.53,22.48)
    rail([(-2.97,2.12,23.25),(-1.89,2.12,23.25)])
    rail([(2.97,2.12,23.25),(1.89,2.12,23.25)])

def export_model(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],polys)
    mesh.update()
    assert not mesh.validate(verbose=True)
    vc=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,colors):
        k=.94+.06*max(0,f.normal.z)+.11*min(0,f.normal.z)
        col=tuple(round(((c>>shift)&255)*k)/255 for shift in (16,8,0))+(1,)
        for i in f.loop_indices:vc.data[i].color_srgb=col
    ob=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(ob)
    bpy.context.view_layer.update()
    mat=bpy.data.materials.new('Enamel')
    mat.diffuse_color=(1,1,1,1)
    mesh.materials.append(mat)
    tris=sum(len(f)-2 for f in polys)
    low=list(map(min,zip(*verts)))
    high=list(map(max,zip(*verts)))
    print(name,low,high,tris,flush=True)
    assert tris<80000
    for a,b in zip(low+high,[-B/2,-L/2,-D,B/2,L/2,H]):assert abs(a-b)<.001,(name,a,b)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active=ob
    ob.select_set(True)
    asset=out/(name+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',export_yup=True,
        use_selection=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print(asset.name,asset.stat().st_size,flush=True)
    mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF')
    vcol=mat.node_tree.nodes.new('ShaderNodeVertexColor')
    vcol.layer_name='COLOR_0'
    mat.node_tree.links.new(vcol.outputs[0],shader.inputs['Base Color'])
    shader.inputs['Roughness'].default_value=.56
    return ob

scene=bpy.context.scene
objects=[]
for name,row in models.items():
    verts.clear();polys.clear();colors.clear()
    L,B,D,H,boweye,eye,mz,my,az,ay,sz,sy,wx,stern_y=row
    nsc,opc,frc=name=='usnsc',name=='usopc',name=='usfrc'
    shell()
    {'usnsc':national,'usopc':offshore,'usfrc':response}[name]()
    post(pearl,0,stern_y-.84,L/2-.21,.106,.857)
    post(steel,0,stern_y-.043,L/2-.21,.172,.106)
    objects.append(export_model(name))

if '--proof' in sys.argv:
    scene.world=bpy.data.worlds.new('Day')
    scene.world.color=(.365,.471,.59)
    scene.render.engine='CYCLES'
    scene.cycles.samples=4
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1300
    scene.render.resolution_y=762
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.use_stamp=False
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for pos,strength in [((36,39,55),3.42),((-32,-21,34),1.86)]:
        lamp=bpy.data.lights.new('Daylight','SUN')
        lamp.energy=strength;lamp.angle=.192
        sun=bpy.data.objects.new('Daylight',lamp)
        scene.collection.objects.link(sun)
        sun.location=pos
        sun.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    lens=bpy.data.cameras.new('Study')
    camera=bpy.data.objects.new('Study',lens)
    scene.collection.objects.link(camera)
    scene.camera=camera
    lens.type='ORTHO'
    bpy.context.preferences.filepaths.save_version=0
    for obj,offset in zip(objects,(36,-12,-53)):
        obj.location.z=offset
    scene.render.resolution_x=scene.render.resolution_y=1360
    camera.location=(-210,0,9.8)
    camera.rotation_euler=Vector((1,0,0)).to_track_quat('-Z','Y').to_euler()
    lens.ortho_scale=146
    scene.render.filepath='//comparison.png'
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'guard_ocean.blend'),relative_remap=False)
    bpy.ops.render.render(write_still=True)
    scene.render.resolution_x=1300
    scene.render.resolution_y=762
    for obj in objects:
        obj.location.z=0
        if '--nsc-proof-only' in sys.argv and obj.name!='usnsc':continue
        for alt in objects: alt.hide_render=alt!=obj
        L,B,D,H=models[obj.name][:4]
        for tag,pos in [('profile',(-210,0,.5)),('stern',(102,-88,57))]:
            centre=Vector((0,0,L*.126 if tag=='profile' else L*.102))
            camera.location=Vector(pos)+centre
            camera.rotation_euler=(centre-camera.location).to_track_quat('-Z','Y').to_euler()
            lens.ortho_scale=L*(1.08 if tag=='profile' else 1.033)
            scene.render.filepath=str(out/(obj.name+'-'+tag+'.png'))
            bpy.ops.render.render(write_still=True)
