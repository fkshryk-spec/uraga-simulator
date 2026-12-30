"""Unbranded commercial supply apron. Blender 4.5, single colour mesh.
Lengths in metres, quay start (0,0,0), quay end (366,0,0), water toward -Z.
All equipment, lane markings, dimensions and appearances are illustrative.
Run in background with --factory-startup --threads 1 --python scripts/service-yard.py.
"""
from math import cos, sin, tau
from pathlib import Path
from random import Random
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1]/'assets'/'harbor'/'service-yard.glb'
rng = Random(366)
vertices, faces, paints = [], [], []
iron, black, zinc, white, amber, orange, glass = 0x435761, 0x202d34, 0xb4c1c2, 0xf4efe3, 0xf9bd39, 0xdd692b, 0x315262

def face(c,*coords):
    faces.append(tuple(range(len(vertices),len(vertices)+len(coords))))
    vertices.extend((x,-z,y) for x,y,z in coords)
    paints.append(c)

def bar(c,a,b,w,d=None,n=4,*,caps=(True,True)):
    a,b = Vector(a),Vector(b)
    h = (b-a).normalized()
    u = h.cross(Vector((0,0,1)) if abs(h.z)<.92 else Vector((0,1,0))).normalized()
    v = h.cross(u)
    profile = [(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(tau*i/n),sin(tau*i/n)) for i in range(n)]
    lo = [a+u*(s*w/2)+v*(t*(d or w)/2) for s,t in profile]
    hi = [p+b-a for p in lo]
    if caps[0]:face(c,*reversed(lo))
    if caps[1]:face(c,*hi)
    for i in range(n):
        face(c,lo[i-1],lo[i],hi[i],hi[i-1])

def box(c,x,y,z,w,h,d,*,caps=(True,True)):
    bar(c,(x,y-h/2,z),(x,y+h/2,z),w,d,caps=caps)

def flat(c,x,z,w,d,h=.01):
    a,b=x-w/2,x+w/2
    s,t=z-d/2,z+d/2
    face(c,(a,h,s),(a,h,t),(b,h,t),(b,h,s))

def shadow(x,z,w,d):
    # Contact penumbra baked into the static model, never a floating plane at sea.
    for i,(col,f) in enumerate([(0x94968f,1.13),(0x777e7c,1.03),(0x505c60,.92)]):
        flat(col,x+.12,z+.08,w*f,d*f,.021+.005*i)

def brighten(c,f):
    return sum(min(255,round(((c>>i)&255)*f))<<i for i in (16,8,0))

# Slab, joint filler, rain gutters and a weathered sheet-pile face.
box(0x777f7c,183,-1.51,15.52,366,2.98,30.96)
for i in range(61):
    x=3+i*6
    for z,d in ((3,6),(9,6),(14.2,4.4),(26.5,6)):
        flat(brighten(0xbabbb3,rng.uniform(.95,1.035)),x,z,5.966,d-.036,0)
    box(brighten(0x969991,rng.uniform(.91,1.02)),x,-.405,.11,5.968,.79,.22)
    box(0x525f5d,x,-1.84,.035,5.99,1.91,.07)
    box(0x52625f,x,-1.54,.006,.48,2.32,.04,caps=(False,False))
    if i%2==0:
        box(0x747c70,x+.95,-.49,.002,.16,.58,.01,caps=(False,False))
        flat(iron,x,16.35,.94,.35,.014)
        for k in range(7):
            flat(zinc,x-.39+k*.13,16.35,.042,.31,.019)
    # Alternating edge paint with a worn down, intermittent return on the apron.
    for k in range(3):
        c=amber if (i+k)%2 else black
        box(c,x-2+k*2,-.079,.114,1.994,.168,.257)
flat(amber,183,1.96,366,.15)
flat(0x626c70,183,19.95,366,7.1,0)
for z in (16.73,23.17):
    flat(white,183,z,366,.105)
for x in range(3,364,9):
    flat(white,x,19.95,3,.12)
for x in (26,132,238,342):
    for s in (-1,1):
        z=19.95-1.65*s
        flat(white,x-s*.65,z,2.42,.22)
        face(white,(x+s*.43,.013,z-.69*s),(x+s*.43,.013,z+.69*s),(x+s*1.96,.013,z))
for x in (59,202,307):
    for j in range(10):
        flat(white,x,16.99+j*.65,3.6,.39,.014)
    for s in (-1,1):
        flat(white,x-3.2*s,19.95-1.54*s,.3,2.82)
for start in (26,149,283):
    for j in range(13):
        x=start+2.72*j
        flat(white,x,26.49,.097,5.2)
        if j<12: box(0x92988e,x+1.36,.08,28.84,1.83,.16,.18)
    flat(white,start+16.32,29.1,32.64,.11)
# Grass verge, low planted strips and boundary fence, interrupted at gates.
for a,b in ((0,56),(62,199),(205,304),(310,366)):
    x=(a+b)/2
    box(0x808f59,x,.027,30.25,b-a,.104,1.49)
    box(0xb9bbb1,x,.078,29.56,b-a,.156,.19)
    for y in (.29,1.25,1.92):
        box(0x819093,x,y,30.85,b-a,.052,.048,caps=(False,False))
    n=round((b-a)/3.1)
    for i in range(n+1):
        box(0x65767c,a+.05+(b-a-.1)*i/n,1,30.85,.08,2,.08,caps=(False,True))
    for i in range(0,n,3):
        x=a+1.5+(b-a-1.5)*i/n
        bar(rng.choice([0x647c4e,0x60754c,0x799359]),(x-.95,.24,30.15),(x+.95,.24,30.15),rng.uniform(.39,.62),n=7)

# Tyred fender panels, marked caps, access ladders and shore fixtures.
for j in range(24):
    x=10.5+j*15
    for s in (-1,1):
        bar(black,(x+s*.69,-.9,.04),(x+s*.39,-.9,-.57),1.12,.24)
        bar(iron,(x+s*.51,-.12,0),(x+s*.69,-.45,-.59),.048,n=5)
    box(black,x,-.99,-.6,1.64,1.55,.2)
    for s in (-1,1):
        box(0x354048,x+s*.398,-1,-.721,.74,1.41,.058)
    if j%4==1:
        for s in (-1,1):
            box(amber,x+3+s*.247,-1.33,-.109,.06,2.66,.12)
        for k in range(8):
            box(amber,x+3,-.25-k*.306,-.132,.49,.054,.053)
    x-=4.25
    shadow(x,.73,1.07,.72)
    box(iron,x,.074,.73,.965,.137,.688)
    bar(black,(x,.135,.73),(x,.622,.83),.428,n=10)
    bar(amber,(x-.43,.587,.85),(x+.43,.587,.85),.26,n=8)
for x in range(14,366,38):
    z=15.61
    box(0x858f8f,x,.36,z,.68,.72,.65)
    bar(iron,(x,.68,z),(x,10.56,z),.165,n=7)
    for s in (-1,1):
        bar(zinc,(x,9.74,z),(x,10.7,z+1.22*s),.105)
        box(iron,x,10.74,z+s*1.33,.51,.207,.87)
        box(0xffedbf,x,10.625,z+s*1.33,.44,.045,.72)
    box(orange,x,.943,z,.202,.36,.203)

def tread(x,z,r,side,axis=False):
    a,b=(0,side) if axis else (side,0)
    def cap(c,t1,t2,size,n):
        bar(c,(x+a*t1,r,z+b*t1),(x+a*t2,r,z+b*t2),size,n=n,caps=(False,True))
    cap(black,-.22,.018,2*r,9)
    for col,offset,s in ((zinc,.023,.57),(iron,.028,.32)):
        v=[(x+a*offset+b*r*s*cos(tau*k/7),r+r*s*sin(tau*k/7),z+b*offset-a*r*s*cos(tau*k/7)) for k in range(7)]
        face(col,*v)

def van(x,z,c,high):
    shadow(x,z,1.94,4.85)
    box(black,x,.31,z,1.8,.29,4.4)
    box(c,x,.67,z,1.89,.61,4.57)
    box(0xa5b3b8,x,.515,z-2.311,1.84,.17,.086)
    box(iron,x,.733,z-2.301,.78,.165,.07)
    span=3.65 if high else 2.87
    height=1.93 if high else 1.54
    a=z-(1.55 if high else 1.27)
    b=a+span
    # Raked windshield, roof and backlight.
    face(glass,(x-.928,.978,a),(x-.83,height,a+.42),(x+.83,height,a+.42),(x+.928,.978,a))
    face(glass,(x+.928,.978,b),(x+.83,height,b-.31),(x-.83,height,b-.31),(x-.928,.978,b))
    box(c,x,height,(a+b+.11)/2,1.73,.117,span-.66)
    for s in (-1,1):
        edge=[(x+s*.928,.972,a),(x+s*.928,.972,b),(x+s*.83,height,b-.31),(x+s*.83,height,a+.42)]
        face(glass,*(edge if s<0 else reversed(edge)))
        for dz in (-1.47,1.42):tread(x+s*.95,z+dz,.325,s)
        box(0xf6f2da,x+s*.636,.788,z-2.29,.42,.171,.05)
        box(0xab3424,x+s*.719,.799,z+2.29,.296,.23,.054)
        for dz in (a+1.4,b-.89):
            bar(c,(x+s*.939,.966,dz),(x+s*.861,height,dz),.08,.091)
        box(c,x+s*.975,1.11,a+.46,.19,.133,.131)

for j,x in enumerate((27.36,32.8,38.24,40.96,51.84,153.08,158.52,169.4,178,284.36,289.8,300.68,303.4,311.56)):
    van(x,26.29,[white,0x627f96,0xc9cfcd,0x97473b,0x435661][j%5],j%3==0)

def truck(x,z,color,tank=False):
    shadow(x,z,2.44*4.4,2.52)
    box(iron,x,.78,z,10.62,.461,2.37)
    box(color,x-4.12,1.43,z,2.44,1.39,2.43)
    box(glass,x-4.16,2.46,z,2.39,.852,2.36)
    box(color,x-4.1,2.97,z,2.56,.251,2.48)
    box(black,x-5.36,1.33,z,.09,.66,1.44)
    for y in (1.16,1.32,1.48):
        box(zinc,x-5.411,y,z,.021,.055,1.31)
    box(zinc,x-5.355,.767,z,.25,.267,2.398)
    if tank:
        bar(0xc1cccb,(x-2.71,2.12,z),(x+5.21,2.12,z),2.25,n=16)
        for dx in (-2.58,-.16,2.29,5):
            bar(0x87989b,(x+dx-.077,2.12,z),(x+dx+.077,2.12,z),2.31,n=16)
        box(iron,x+1.22,3.289,z,7.1,.11,.51)
        for dx in (-1,3.57):
            bar(zinc,(x+dx,3.31,z),(x+dx,3.489,z),.69,n=8)
    else:
        box(0xd1d6d4,x+1.24,2.37,z,8.02,2.614,2.449)
        for s in (-1,1):
            for dx in (-2.65,1.24,5.13):
                box(zinc,x+dx,2.375,z+1.23*s,.084,2.65,.069)
            box(amber,x+1.24,1.235,z+s*1.236,8,.09,.03)
    for s in (-1,1):
        for dx in (-4.26,2.6,3.92):tread(x+dx,z+1.215*s,.516,s,True)
        box(white,x-5.336,1.09,z+s*.91,.079,.23,.42)
        box(color,x-3.39,2.453,z+s*1.18,.456,.85,.054)
        box(iron,x-5.09,2.34,z+s*1.33,.189,.41,.14)
        box(0x984229,x+5.31,.79,z+s*.896,.147,.19,.479)
for i,x in enumerate((22,96,182,267,335)):
    truck(x,(11.51,6,11,12,9)[i],(white,0x376c85,white,0xd59036,white)[i],i in (0,3))

# A few unmarked 20-foot and 40-foot boxes in two working pockets.
def container(x,z,c,w,level=0):
    y=level*2.58
    if not level:shadow(x,z,w,2.47)
    box(c,x,y+1.325,z,w,2.556,2.438)
    for s in (-1,1):
        for h in (.15,2.51):
            box(brighten(c,1.12),x,y+h,z+s*1.224,w,.10,.08)
        for dx in (-.88,-.35,.35,.88):
            box(zinc,x+s*w*.5,y+1.32,z+dx,.067,2.225,.054)
        box(iron,x+s*w*.5,y+1.32,z,.089,2.40,.042)
        for dx in (-w/2+.09,w/2-.09):
            box(brighten(c,.76),x+dx,y+1.34,z+s*1.22,.15,2.51,.13)
        for i in range(round(w/.43)-1):
            x0=x-w/2+.424+.43*i
            # Shallow stamped vertical corrugation.
            face(brighten(c,.79),(x0,y+.229,z+s*1.221),(x0,y+2.438,z+s*1.221),
                 (x0-.124*s,y+2.438,z+s*1.26),(x0-.124*s,y+.229,z+s*1.26))
    flat(brighten(c,.9),x,z,w-.32,2.07,y+2.61)
for row in ((71,10,0x415b79,12.19),(71,12.66,0xa45642,12.19),(81,10,0xb44e38,6.06),
            (81,12.66,0x47716d,6.06),(234,7,0xa45238,12.19),(234,9.79,0x516f78,12.19),
            (234,9.79,0x918666,12.19,1),(317,12.42,0x456582,6.06)):
    container(*row)

def mobile_crane(x,z):
    # Parked four-axle mobile telescopic crane, fully deployed outriggers.
    shadow(x,z,11.74,2.79)
    box(iron,x,1.036,z,11.78,.75,2.56)
    box(amber,x,1.475,z,11.95,.37,2.85)
    box(orange,x+4.73,1.889,z,2.48,.475,2.86)
    box(glass,x+4.83,2.631,z,2.376,1.13,2.806)
    box(amber,x+4.78,3.259,z,2.512,.164,2.89)
    for s in (-1,1):
        for dx in (-4.25,-2.59,2.61,4.25):
            tread(x+dx,z+1.432*s,.634,s,True)
        for dx in (-5.43,5.48):
            box(amber,x+dx,1.031,z+2.15*s,.454,.44,2.24)
            bar(iron,(x+dx,.112,z+s*3.1),(x+dx,1.483,z+s*3.1),.342,n=8)
            box(black,x+dx,.069,z+s*3.1,.941,.134,.868)
        box(amber,x+4.296,2.537,z+s*1.412,.123,1.368,.062)
    bar(black,(x-1.51,1.641,z),(x-1.51,1.937,z),2.46,n=14)
    box(amber,x-1.81,2.372,z,4.608,1.01,2.864)
    box(iron,x-4.579,2.899,z,1.121,1.735,2.902)
    for y in (2.34,2.79,3.24):
        box(0x64767a,x-4.61,y,z,1.135,.109,2.93)
    box(orange,x-.645,2.626,z-1.094,2.346,1.01,1.107)
    box(glass,x-.541,3.816,z-1.094,2.186,1.49,1.081)
    box(amber,x-.563,4.594,z-1.094,2.322,.162,1.136)
    for dx in (-1.589,.492):box(amber,x+dx,3.812,z-1.632,.106,1.542,.072)
    # Nested boom, head sheaves, hydraulic strut, paired hoist cables, hooked block.
    def axis(t):
        return Vector((x-3.73+15.22*t,3.056+15.67*t,z+.23-2.985*t))
    for a,b,w,c in ((0,.357,1.075,amber),(.348,.733,.84,0xeda335),(.725,1,.654,iron)):
        bar(c,axis(a),axis(b),w,w*.86)
        bar(black,axis(b-.014),axis(b),w*1.055,w*.944)
    base=Vector((x-.116,2.577,z+.177))
    bar(iron,base,axis(.298),.42,n=8)
    bar(zinc,base.lerp(axis(.315),.748),axis(.39),.235,n=8)
    hx,hy,hz=axis(1)
    bar(amber,(hx,hy,hz-.437),(hx,hy,hz+.437),.95,n=12)
    for off in (-.223,.223):
        bar(black,(hx,hy,hz+off),(hx,4.21,hz+off),.047,n=5)
    box(orange,hx,4.34,hz,.54,.714,.648)
    for a,b in (((0,4.03),(0,3.604)),((0,3.604),(-.217,3.48)),((-.217,3.48),(-.347,3.67))):
        bar(iron,(hx+a[0],a[1],hz),(hx+b[0],b[1],hz),.115,n=7)
mobile_crane(134,8.1)

def pallet(x,z):
    shadow(x,z,1.28,1.17)
    for i in (-1,0,1):box(0x8e6d56,x+.443*i,.113,z,.169,.172,1.087)
    box(0xc19767,x,.214,z,1.185,.08,1.118)
    box(0xd0c1a4,x,.763,z,1.147,1.021,1.042)
    for dx in (-.328,.328):box(iron,x+dx,.777,z,.04,1.024,1.068)

for a,z in ((103,7.25),(167,7.93),(217,12.44),(280,9.4)):
    for i in range(5):pallet(a+(i%3)*1.31,z+1.24*(i//3))

def forklift(x,z):
    shadow(x,z,3.04,1.54)
    box(orange,x,.639,z,2.742,.909,1.35)
    box(black,x-.45,1.079,z,1.285,.411,1.311)
    box(black,x+.038,1.159,z,.414,.632,.645)
    for s in (-1,1):
        for dx in (-.86,.92):tread(x+dx,z+s*.67,.36,s,True)
        for dx in (-.64,.827):
            box(iron,x+dx,1.689,z+s*.588,.086,1.50,.086)
        box(iron,x+1.43,1.535,z+s*.516,.116,2.504,.133)
        box(iron,x+1.505,.733,z+s*.363,.088,.855,.119)
        box(iron,x+2.089,.319,z+s*.363,1.249,.057,.119)
    box(iron,x+1.434,2.757,z,.157,.17,1.121)
    box(orange,x,2.448,z,1.672,.12,1.423)
    box(amber,x-.62,2.571,z,.137,.181,.127)
forklift(211,8.15)
forklift(310,6.8)

# Hose service cabinets and reels stand behind the marked safe edge.
for x in (45,119,196,261,349):
    z=3.14
    shadow(x,z,2.71,1.044)
    box(iron,x,.192,z,2.47,.298,.89)
    box(0xede8d7,x-.61,.982,z,1.065,1.424,.821)
    box(0x365c67,x-.61,1.331,z-.415,.721,.331,.037)
    for s in (-1,1):
        box(iron,x+.605,.677,z+s*.33,.821,.81,.14)
        bar(0xa3432d,(x+.584,.99,z+s*.314),(x+.584,.99,z+s*.41),1.126,n=12)
    bar(black,(x+.584,.99,z-.311),(x+.584,.99,z+.311),.95,n=14)
    bar(zinc,(x+.584,.99,z-.474),(x+.584,.99,z+.474),.253,n=8)

# Broad land-cover reference: GSI seamlessphoto z16, 58195/25892.
# https://maps.gsi.go.jp/development/ichiran.html#seamlessphoto
# No image or survey data embedded. Outlines are approximate; connectors,
# parking markings, planting and vehicles are illustrative, not surveyed.
def land(c,y,*p):
    a,b,d=p[:3]
    if (b[0]-a[0])*(d[1]-a[1])>(b[1]-a[1])*(d[0]-a[0]):
        p=tuple(reversed(p))
    face(c,*[(x,y,z) for x,z in p])

def strip(c,p,q,width,y):
    a,b=p
    u,v=q
    k=.5*width/((u-a)**2+(v-b)**2)**.5
    dx,dz=(b-v)*k,(u-a)*k
    land(c,y,(a+dx,b+dz),(u+dx,v+dz),(u-dx,v-dz),(a-dx,b-dz))

def edgepath(points):
    # Narrow pavement on both sides of road.
    for i,(a,b) in enumerate(zip(points,points[1:])):
        strip(0xbdbeb7,a,b,10.33,.012+.0008*i)
        strip(0x686e70,a,b,7.93,.026+.001*i)
        t=(Vector(b)-Vector(a)).normalized()
        n=Vector((-t.y,t.x))
        if i:
            for c,r,h in ((0xbdbeb7,5.165,.0157),(0x686e70,3.965,.031)):
                land(c,h,*[(a[0]+r*cos(tau*k/14),a[1]+r*sin(tau*k/14)) for k in range(14)])
        for side in (-1,1):
            strip(0xe5dfd0,Vector(a)+side*n*3.64,Vector(b)+side*n*3.64,.132,.046+i*.001)
        for j in range(3,int((Vector(b)-Vector(a)).length)-3,9):
            strip(0xf7d072,Vector(a)+j*t,Vector(a)+(j+2.86)*t,.158,.048)

def bush(x,z,w,high):
    # Sparse low masses along paths. Irregular crowns, warm lower branches.
    c=rng.choice((0x556f45,0x6e8647,0x4e7148,0x899350,0x5b7447,0x65794b))
    start=rng.random()
    p=[(x+w*cos(tau*i/6+start),.074,z+w*.81*sin(tau*i/6+start)) for i in range(6)]
    tip=(x+w*.23,high,z-.1)
    for i in range(6):
        face(brighten(c,rng.uniform(.91,1.1)),p[i],p[i-1],tip)
    land(0x66714a,.036,*[(x+.24+(px-x)*1.15,z+.21+(pz-z)*1.1) for px,y,pz in p])

# Warm grey surfaced hardstand in the tapered eastern part. A short side
# return along the exterior stops the ground appearing to float at eye level.
boundary=[(26,31),(342,31),(342,42),(199,173),(26,173)]
land(0x969b78,-.02,*boundary)
for i,a in enumerate(boundary):
    b=boundary[i-1]
    face(0x81836d,(a[0],-.02,a[1]),(b[0],-.02,b[1]),(b[0],-.81,b[1]),(a[0],-.81,a[1]))
land(0xadb0a9,0,(170,31),(342,31),(342,42),(199,173),(162,173))
land(0xc2bdaa,.003,(182,49),(303,49),(289,78),(224,132),(181,132))
land(0x989a8b,.006,(181,111),(244,111),(212,137),(178,137))
land(0xb6af99,.008,(190,117),(229,117),(209,131),(190,131))

# The open lawn is a continuous colour field with shared-edge values. No
# separate square signs or tiles. A walkway crosses it at a shallow angle.
lawn={}
for i in range(17):
    for j in range(17):
        z=31+(173-31)*j/16
        x=26+(176-26-(z-31)*.116)*i/16
        if i*j and i<16 and j<16:
            x+=rng.uniform(-2,2)
            z+=rng.uniform(-2,2)
        lawn[i,j]=(x,z)
for i in range(16):
    for j in range(16):
        land(0x8e9a61,0,lawn[i,j],lawn[i,j+1],lawn[i+1,j+1],lawn[i+1,j])
# A dry arc in the grass, with a faint mown border.
for r,h,col in ((26,.004,0x9b9d68),(19,.007,0xb0a16f)):
    land(col,h,(132,62),*[(132+r*cos(k*tau/64),62+r*sin(k*tau/64)) for k in range(16,33)])
strip(0xb5b490,(26.2,100),(166,107),2.12,.009)
strip(0xa4ab7b,(72,104),(81,172.8),1.35,.009)
strip(0xc6bd98,(59,45),(61,101),1.74,.009)
strip(0xa4a476,(27,146),(86,171.8),2.29,.01)
strip(0xa2a779,(83,53),(82,101),.62,.009)
edgepath([(26,40),(172,40),(341.7,36.45)])
edgepath([(175,32.5),(172,42),(166,134),(166,173)])
edgepath([(171,146),(206,146),(249,107),(286,70),(323,37)])
for x,z in ((59,40),(202,39.3),(307,36.8)):
    flat(0x777e7e,x,(23.5+z)/2,5.92,z-23.5,.052)
    for s in (-1,1):
        flat(white,x+s*2.761,29.7,.117,11.9,.058)
    for j in range(5):
        flat(white,x-2+j,32.54,.394,2.2,.059)
    flat(white,x+1.355,34.43,2.4,.186,.058)
for j in range(42):
    x=rng.uniform(31,149)
    z=rng.choice((49,95,111,165))+rng.uniform(-1.61,1.61)
    if abs(x-60)>6 and abs(x-81)>4 and (x<100 or z>90):
        bush(x,z,rng.uniform(.61,1.53),rng.uniform(.69,1.95))
for x,z in ((151,127),(151,129),(154,131),(157,115),(149,116),(148,119),
            (62,123),(59,118),(54,116),(111,151),(113,153),(115,151),(116,153)):
    bush(x,z,rng.uniform(1.46,2.48),rng.uniform(1.63,2.93))

# Plain parking bays on the paved side. Keep the access aisle clear.
for ax,n in ((190,15),(238,13)):
    flat(0x777f7d,ax+1.32*n,63.5,2.64*n+4,19,.012)
    flat(0x767d7b,ax-4,54,6.21,20,.017)
    for z in (57.85,69.15):
        flat(white,ax+1.32*n,z+(-2.44 if z<60 else 2.44),2.64*n,.103,.027)
        for j in range(n+1):
            flat(white,ax+j*2.64,z,.11,4.88,.027)
            if j==n or rng.random()>.51:continue
            x=ax+j*2.64+1.32
            c=rng.choice((0xc4cbc9,white,0x668198,0x2d4854,0x9c4f43))
            flat(0x505958,x+.12,z+.08,2.09,4.98,.034)
            box(c,x,.604,z,1.86,.799,4.47,caps=(False,True))
            box(glass,x,1.242,z+.13,1.717,.53,2.858,caps=(False,False))
            flat(c,x,z+.13,1.762,2.94,1.515)
            for s in (-1,1):
                box(black,x+s*.861,.238,z, .16,.33,3.81,caps=(False,False))
for z in (80,90,100):
    flat(0xb4b4a6,216,z,68,9.93,.021)
    for x in (184,197,210,223,236,249):
        flat(white,x,z,.13,9.9,.036)
    flat(white,216,z-4.94,66,.109,.036)

mesh = bpy.data.meshes.new('ServiceYard')
mesh.from_pydata(vertices,[],faces)
mesh.update()
assert not mesh.validate()
assert len(vertices)<65535
assert all(p.area>1e-7 for p in mesh.polygons)
tint = mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
for poly,c in zip(mesh.polygons,paints):
    n=poly.normal
    # Colour in sRGB. Darken recesses, retaining room for solar illumination.
    f=.90+.10*max(n.z,0)+.042*n.x-.055*max(0,-n.z)
    rgba=tuple(min(1,((c>>s)&255)*f/255) for s in (16,8,0))+(1,)
    for i in poly.loop_indices:
        if c==0x8e9a61:
            x,z,_=vertices[mesh.loops[i].vertex_index]
            f=.993+.065*sin(x*.089+z*.038)+.047*cos(x*.18-z*.113)+.024*sin(.3*x+.31*z)
            tint.data[i].color_srgb=(.573*f,.621*f,.382*f*f,1.)
        else:tint.data[i].color_srgb=rgba
mat=bpy.data.materials.new('Supply apron')
mat.diffuse_color=(1,1,1,1)
mat.roughness=.84
mat.metallic=0
mesh.materials.append(mat)
obj=bpy.data.objects.new('ServiceYard',mesh)
bpy.context.collection.objects.link(obj)
bpy.context.view_layer.update()
print('ServiceYard',len(mesh.vertices),'vertices',sum(len(f)-2 for f in faces),'triangles')
for i,(lo,hi) in enumerate(((0,366),(-173,.75),(-3,21))):
    mi,ma=min(p[i] for p in vertices),max(p[i] for p in vertices)
    print('Blender axis',i,mi,ma)
    assert mi>=lo-.0001 and ma<=hi+.0001
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
