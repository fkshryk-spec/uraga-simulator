"""Build the original anonymous 42.8 m coastal patrol vessel in metres.
Run Blender 4.5 -b --factory-startup -t 2 --python scripts/patrol428.py
Optional -- <proof-directory> also saves the Blender source and two views.
Dimensions, twin CPP, bow thruster and equipment categories follow
https://inter-j02.dfo-mpo.gc.ca/fdat/vessels/vessel-details/149?wbdisable=true
All surfaces, placements, eye height and colours are illustrative estimates.
No marks, insignia, lettering, images, plans, or imported meshes.
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy
import sys

bpy.ops.wm.read_factory_settings(use_empty=True)
root = Path(__file__).resolve().parents[1]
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

# Stations: position, deck beam/2, sheer height, rake, breadth at waterline,
# and depth of the centre girder. Fine entry, knuckle, rising buttocks aft.
stations=[
 (-21.4,.028,4.24,2.1,.014,-1.67),(-21,.44,4.18,2.05,.112,-1.78),
 (-20.25,1.03,4.04,1.89,.415,-1.91),(-19.20,1.66,3.88,1.59,.935,-2.02),
 (-17.7,2.29,3.62,1.21,1.62,-2.14),(-16,2.77,3.42,.78,2.18,-2.26),
 (-14,3.11,3.24,.52,2.8,-2.33),(-12.2,3.33,3.11,.24,3.07,-2.36),
 (-10.2,3.43,3.03,.12,3.25,-2.39),(-8,3.46,3.0,0,3.34,-2.4),
 (-4,3.46,2.99,0,3.39,-2.4),(0,3.46,2.98,0,3.42,-2.4),
 (2.75,3.46,2.96,0,3.42,-2.32),(4.35,3.46,1.84,0,3.40,-2.29),
 (6.3,3.46,1.77,0,3.4,-2.19),(10,3.44,1.72,0,3.38,-2.04),
 (14,3.41,1.7,0,3.33,-1.69),(17,3.32,1.7,0,3.24,-1.38),
 (19.8,3.22,1.7,-.2,3.12,-1.18),(21.15,3.08,1.7,-.43,2.97,-1.08),
 (21.4,2.88,1.7,-.53,2.79,-1.02)]
plating=[bottom,bottom,bottom,boot,flank,flank,blue,chine,blue]
last=None
for z,b,h,r,q,k in stations:
    path=[(.085*q,k,z+r*1.15),(.54*q,k*.82,z+r*1.06),(.925*q,k*.53,z+r*.92),
          (.99*q,-.18,z+r*.77),(q,.14,z+r*.72),
          (q*.72+.28*b,.65,z+r*.55),(q*.47+.53*b,1.1,z+r*.41),
          (b*.98,h-.33,z+r*.06),(b,h-.16,z),(b,h,z)]
    if not last:first=path
    else:
        for s in sides:
            for i,c in enumerate(plating):
                corner=[(s*px,py,pz) for px,py,pz in (last[i],last[i+1],path[i+1],path[i])]
                face(c,*corner[::s])
        for i,c in [(0,bottom),(-1,walkway)]:
            a,p,u=last[i];b1,t,v=path[i]
            pts=[(-a,p,u),(-b1,t,v),(b1,t,v),(a,p,u)]
            face(c,*pts[::1 if i<0 else -1])
    last=path
for end,s in ((first,-1),(last,1)):
    for i,c in enumerate(plating):
        x,y,z=end[i];q,h,r=end[i+1]
        face(c,*[(-x,y,z),(x,y,z),(q,h,r),(-q,h,r)][::s])
# A continuous keel shoe. The appendages set the full draft.
box(bottom,0,-2.455,-3.9,.22,.17,15)
for s in sides:
    chain(rubber,[(s*(b-.025),h-.21,z) for z,b,h,*_ in stations[1:-1]],.13,6)
    chain(pearl,[(s*(b-.037),h+.015,z) for z,b,h,*_ in stations[1:-1]],.078,4)
    # Raked bow bulwarks and inboard stanchions.
    prev=None
    for z,b,h,*_ in stations[:10]:
        p=(s*(b-.021),h,z)
        top=(s*(b-.021),h+.54,z+.064)
        if prev:
            face(blue,*[prev[0],prev[1],top,p][::s])
            face(cloud,*[(x*.968,y,z1) for x,y,z1 in (prev[0],prev[1],top,p)][::-s])
            tube(cloud,prev[1],top,.078,4)
        if b>1:tube(pearl,(s*(b-.21),h,z),top,.076,4)
        prev=p,top
    rail([(s*(b-.065),h+.54,z+.16) for z,b,h,*_ in stations[2:10]],.48)
    rail([(s*3.34,3.01,z) for z in (-8,-6.7,-5.2,-3.8,-2.4,-1,.38,1.62,2.62)])
    rail([(s*(3.32-.012*max(0,z-9)),1.74+.025*max(0,8-z),z) for z in (4.52,5.8,7.1,8.5,9.9,11.3,12.7,14.1,15.5,16.9,18.3,19.6,20.86)])
    # Bow gear and paired portlights.
    for z in (-11.55,-10.42,-8.8,-7.6,-6.36,-3.84,-2.64,-1.45):
        port(s*(3.28 if z<-11 else 3.37 if z<-9 else 3.404),2.16,z,.29)
    for z in (5.75,9.33,13.8,17.6):
        x=3.45-.02*max(0,z-10)
        tube(rubber,(s*(x-.04),.43,z),(s*(x-.04),1.58,z-.24),.166,6)
    # Machinery appendages and blades, below water.
    tube(shade,(s*1.33,-1.28,12),(s*1.38,-2,18.33),.18,8)
    tube(ochre,(s*1.38,-2,18.15),(s*1.38,-2,18.95),.39,10)
    for j in range(4):
        a=tau*j/4+.21*s
        tube(gold,(s*1.38,-2,18.51),(s*1.38+.68*sin(a),-2+.68*cos(a),18.57),.13,6,.34)
    curb(bottom,s*1.38,-2.8,19.96,.21,1.89,1.18,.09)
    bitt(2.6*s,3.13,-11.82)
    bitt(2.44*s,1.70,19.88)
    bitt(2.72*s,1.755,7.86)
    tube(shade,(s*.53,3.58,-15.2),(s*1.36,3.58,-15.2),.66,12)
    tube(ink,(s*.77,3.58,-15.2),(s*1.17,3.58,-15.2),.735,12)
    tube(steel,(s*.87,3.63,-15.5),(s*.65,4.01,-18.87),.115,6)
    post(shade,s*.62,3.81,-18.52,.55,.19)
    post(ink,s*.62,3.96,-18.52,.345,.076)
    post(steel,s*2.15,3.34,-15.71,.33,.41)
    post(cloud,s*2.15,3.69,-15.71,.42,.16)
    # Bow roller housings.
    tube(ink,(s*1.61,3.21,-18.5),(s*1.84,3.3,-18.61),.51,12)
    tube(steel,(s*1.79,3.34,-18.64),(s*1.94,2.82,-18.14),.164,6)
curb(deck,0,3.12,-13.74,3, .28,1.83,.15)
curb(cloud,0,3.39,-13.74,2.82,.095,1.69,.14)
curb(shade,0,3.44,-15.16,2.68,.19,1.02)
post(steel,0,4.13,-20.45,.08,1.67)
post(ink,0,5.77,-20.45,.13,.12)

# Main accommodation. Top of its apron is 5.76 m above the waterline.
loft(0,[(2.75,-3.74,5.26,13.35,.75,pearl),(3.25,-3.74,5.26,13.35,.73,pearl),
        (5.49,-3.53,5.08,12.9,.66,paint),(5.56,-3.6,5.31,13,.72,cloud)])
curb(paint,0,5.49,-3.64,5.98,.23,13.55,.7)
curb(deck,0,5.72,-3.64,5.95,.05,13.52,.68)
for s in sides:
    for z in (-8.60,-7.35,-6.10,-4.85,-3.6,-2.35):
        box(steel,s*2.587,4.39,z,.077,.821,.916)
        box(ink,s*2.63,4.39,z,.043,.725,.841)
        box(tint,s*2.657,4.44,z,.028,.581,.716)
        box(reflection,s*2.677,4.65,z,.018,.09,.695)
    for z in (-.56,1.63):
        box(pearl,s*2.624,4.01,z,.108,1.94,.97)
        box(paint,s*2.687,4.01,z,.064,1.812,.859)
        port(2.715*s,4.38,z,.363)
        box(steel,s*2.761,3.89,z+.188,.059,.061,.224)
        for y in (3.4,4.57):box(steel,s*2.753,y,z-.4,.045,.083,.143)
    ring(s*2.77,4.21,.57)
    rail([(s*2.846,5.76,z) for z in (-9.46,-8.64,-7.83)])
    rail([(s*2.846,5.76,z) for z in (-1.96,-.78,.47,1.48,2.31)])
    rail([(0,5.76,-10.27),(s*1.02,5.76,-10.27),(s*2.24,5.76,-10.27),(s*2.84,5.76,-9.46)])
    # Rails, steps and supports down to the open work deck.
    for a in (-1,1):
        p=s*(2.29+a*.36)
        tube(steel,(p,5.6,2.32),(p,1.78,6.28),.132,4)
        tube(cloud,(p,6.38,2.32),(p,2.59,6.28),.06,4)
        for y,z in ((5.6,2.32),(3.72,4.31),(1.78,6.28)):post(cloud,p,y,z,.056,.8,4)
    for i in range(13):box(pearl,s*2.29,5.58-.303*i,2.52+.303*i,.81,.068,.32)
    box(amber,2.29*s,1.927,6.16,.83,.06,.34)
    # Bridge wings. Inset navigation sidelights.
    curb(cloud,s*2.84,5.53,-5.3,1.16,.25,5.18,.13)
    curb(deck,s*2.84,5.78,-5.3,1.148,.046,5.12,.15)
    box(paint,s*3.13,6.2,-7.69,.63,.81,.174)
    box(blue,3.388*s,6.22,-7.18,.132,.77,1.3)
    box((0x24b28b if s>0 else 0xd6453e),s*3.465,6.28,-7.46,.07,.32,.51)
    rail([(s*3.347,5.78,z) for z in (-6.48,-5.2,-4,-2.89)])
    # Raft canisters on cradles.
    for z in (-.4,1.01):
        box(shade,s*2.27,5.91,z,.992,.3,1.17)
        tube(cloud,(s*2.27,6.32,z-.6),(s*2.27,6.32,z+.6),.68,10)
        for r in (-.35,.35):tube(steel,(s*2.27,6.32,z+r-.036),(s*2.27,6.32,z+r+.036),.697,10)

# Octagonal wheelhouse. Panels slope out to an overhanging white brow.
loft(0,[(5.76,-5.22,5.19,6.49,.805,cloud),(6.57,-5.22,5.21,6.49,.805,paint),
        (6.68,-5.22,5.27,6.61,.82,blue),(7.89,-5.24,5.71,6.99,.84,glass),
        (8,-5.24,5.8,7.08,.869,ink)])
curb(paint,0,7.997,-5.25,6.24,.33,7.49,.921)
curb(pearl,0,8.327,-5.25,6.05,.124,7.32,.906)
def windows(a,b,c,d,n):
    a,b,c,d=map(Vector,(a,b,c,d))
    out=(d-a).cross(b-a).normalized()*.025
    for i in range(n):
        p=a.lerp(b,(i+.057)/n)+out
        q=a.lerp(b,(i+.943)/n)+out
        u=d.lerp(c,(i+.057)/n)+out
        v=d.lerp(c,(i+.943)/n)+out
        face(tint,p,p.lerp(u,.69),q.lerp(v,.69),q)
        face(reflection,p.lerp(u,.69),p.lerp(u,.78),q.lerp(v,.78),q.lerp(v,.69))
        face(glass,p.lerp(u,.78),u,v,q.lerp(v,.78))
        tube(pearl,a.lerp(b,i/n)+out,d.lerp(c,i/n)+out,.065,4)
windows((-1.815,6.68,-8.525),(1.815,6.68,-8.525),(2.015,7.89,-8.735),(-2.015,7.89,-8.735),5)
windows((2.635,6.68,-7.705),(2.635,6.68,-2.735),(2.855,7.89,-2.585),(2.855,7.89,-7.895),6)
windows((-2.635,6.68,-2.735),(-2.635,6.68,-7.705),(-2.855,7.89,-7.895),(-2.855,7.89,-2.585),6)
windows((1.815,6.68,-1.915),(-1.815,6.68,-1.915),(-2.015,7.89,-1.745),(2.015,7.89,-1.745),5)
for s in sides:
    for z in (-1,1):
        low=[(s*1.815,6.68,-5.22+z*3.305),(s*2.635,6.68,-5.22+z*2.485)]
        up=[(s*2.855,7.89,-5.24+z*2.655),(s*2.015,7.89,-5.24+z*3.495)]
        windows(*(low+up)[::-s*z] if -s*z==1 else (low[1],low[0],up[1],up[0]),1)
    # Exhaust casings abaft the bridge.
    loft(1.01*s,[(5.77,.33,1.13,3.45,.2,paint),(7.2,.71,1.05,2.72,.19,cloud),
           (8.53,1.07,.99,2.28,.18,blue),(8.84,1.18,.962,2.17,.17,amber),(9.26,1.32,.918,2.038,.15,ink)])
    for z in (.98,1.69):
        post(rubber,s*1.01,9.26,z,.575,.22,10)
        post(shade,s*1.01,9.475,z,.59,.045,10)
        post(ink,s*1.01,9.51,z,.444,.025,10)
    for i in range(6):box(shade,s*1.556,6.28+i*.127,.775,.067,.06,1.74)
    post(pearl,s*2,8.46,-3.13,.18,1.166)
    post(cloud,s*2,9.55,-3.13,.966,.23,12)
    post(paint,s*2,9.78,-3.13,.87,.47,12)
    post(paint,s*2,10.22,-3.13,.651,.124,12)
    post(ink,2.46*s,8.43,-6.74,.117,.33)
    post(pearl,2.46*s,8.733,-6.74,.045,3.52,4)
    post(shade,s*2,8.45,-7.85,.132,.41)
    tube(cloud,(s*2,8.946,-7.61),(s*2,8.946,-8.19),.416,10)
    tube(tint,(s*2,8.946,-8.19),(s*2,8.946,-8.219),.364,10)
# A-frame mast with radar arrays, service ladder and antennae.
for s in sides:
    for dz in (-1,1):
        tube(amber,(s*1.09,8.44,-5.28+.84*dz),(s*.262,13.33,-4.54+.201*dz),.157,6)
    for h in range(4):
        x1=1.09-.166*h
        x2=x1-.166
        f=-5.28+.15*h
        tube(ochre,(s*x1,8.44+h,f+.84-.128*h),(s*x2,9.44+h,f-.56+.128*h),.065,4)
for i in range(11):
    box(steel,0,8.6+i*.34,-4.39,.53,.055,.063)
for h,z,w in ((10.8,-5.28,4.48),(13.16,-4.81,3.48)):
    box(amber,0,h,z,w,.157,1.09)
    box(amber,0,h,z-.83,.946,.157,1.15)
    post(shade,0,h,z-1.16,.364,.42)
    box(paint,0,h+.47,z-1.16,w-.66,.188,.315)
    for s in sides:
        post(ink,s*(w/2-.13),h,z,.12,.25)
        post(pearl,s*(w/2-.13),h+.23,z,.057,1.273,4)
        tube(amber,(s*.38,h-.811,z+.27),(s*(w/2-.2),h,z),.088,4)
post(amber,0,13.19,-4.49,.247,2.397)
post(ink,0,15.58,-4.49,.14,.19)
post(paint,0,15.77,-4.49,.21,.201)
post(ink,0,15.97,-4.49,.045,.23)
# Open vent and louvres facing the aft work deck.
curb(cloud,0,1.79,3.74,3.31,2.818,2.15,.22)
curb(steel,0,4.60,3.74,3.475,.13,2.22,.23)
for s in sides:
    box(ink,s*.758,3.27,4.843,1.115,1.3,.07)
    for j in range(7):box(steel,s*.758,2.736+.16*j,4.9,1.095,.068,.064)

# Two large boats on skids and a smaller rescue boat on an upper cradle.
def rib(cx,base,cz,scale,body):
    def at(p):return (cx+p[0]*scale,base+p[1]*scale,cz+p[2]*scale)
    def part(c,p,q,d,n=6):tube(c,at(p),at(q),d*scale,n)
    def item(c,x,y,z,w,h,d):box(c,*at((x,y,z)),w*scale,h*scale,d*scale)
    path=[(-3.24,.1,.91),(-2.87,.59,.83),(-2.25,.952,.747),(-1.36,1.06,.69),
          (.45,1.06,.684),(2.39,1.035,.69),(2.945,1.015,.69)]
    for side in sides:
        for (z0,b0,h0),(z1,b1,h1) in zip(path,path[1:]):
            p=(side*b0,h0,z0)
            q=(side*b1,h1,z1)
            part(body,p,q,.427,8)
            part(rubber,(side*(b0+.19),h0,z0),(side*(b1+.19),h1,z1),.075,4)
            for i,j in ((z0,b0),):
                if i>-3:part(ink,(side*j,h0,i-.052),(side*j,h0,i+.052),.445,8)
            face(ink,*[at(u) for u in ((0,.1,z0),p,q,(0,.1,z1))][::side])
        for z0 in (-.33, .81,1.75):
            item(ink,side*.438,.611,z0,.51,.41,.49)
            item(orange,side*.438,.893,z0+.17,.438,.36,.12)
        part(cloud,(side*.817,.51,2.16),(side*.737,1.947,2.58),.067)
        part(cloud,(side*.817,.51,2.77),(side*.737,1.947,2.58),.067)
        part(ink,(side*.75,.667,2.97),(side*.75,.667,3.18),.4)
    part(body,(-.1,.91,-3.24),(.1,.91,-3.24),.426,8)
    item(rough,0,.458,.728,1.9,.252,4.27)
    item(orange,0,.84,-1.13,1,.82,.738)
    item(tint,0,1.421,-1.28,.968,.43,.206)
    item(ink,0,.739,2.988,.732,.8,.756)
    item(shade,0,.164,3.25,.194,.566,.164)
    part(cloud,(-.737,1.947,2.58),(.737,1.947,2.58),.067)
    part(ink,(0,1.947,2.58),(0,2.412,2.58),.085)
for s in sides:
    for z in (11.85,16.01):
        box(shade,s*1.55,1.903,z,2.1,.35,.37)
        for t in sides:
            tube(steel,(s*1.55,1.93,z),(s*1.55+t*.88,2.41,z),.134,4)
    for t in sides:box(rough,1.55*s+t*.505,1.799,14,.156,.157,8.46)
    rib(1.55*s,1.955,13.99,1,orange if s==1 else amber)
    rail([(s*x,1.70,21.088) for x in (.05,1.24,2.87)])
    box(amber,2.986*s,1.73,14,.08,.042,8.87)
    box(amber,1.52*s,1.73,9.72,2.86,.047,.069)
    post(steel,s*2.24,1.71,18.714,.398,.362)
    post(ink,s*2.24,2.06,18.714,.46,.074)
    ring(3.04*s,2.28,19.16)
# Third RHIB athwartships on the stowed davit.
post(amber,-1.86,1.82,8.99,.743,1.65,10)
post(shade,-1.86,3.38,8.99,.772,.221)
tube(amber,(-1.86,3.55,8.99),(-1.42,5.48,8.94),.338,4)
tube(amber,(-1.42,5.48,8.94),(-1.82,5.168,6.36),.278,4)
tube(ink,(-1.82,5.168,6.36),(-1.82,3.126,6.36),.039,4)
for z in (6.53,8.18):box(shade,-1.15,2.14,z,1.74,.692,.2)
rib(-1.11,2.33,7.161,.614,orange)
# Knuckle-boom crane stowed over the work platform on the opposite side.
post(steel,1.397,1.78,8.20,.96,.28,12)
post(amber,1.397,2.04,8.20,.797,1.486,12)
post(ink,1.397,3.53,8.20,.845,.174,12)
tube(amber,(1.397,3.68,8.20),(1.348,5.16,7.77),.668,4)
tube(amber,(1.348,5.16,7.77),(1.07,5.68,11.67),.426,4)
tube(ochre,(1.07,5.68,11.67),(1.062,4.598,10.18),.341,4)
tube(amber,(1.062,4.598,10.18),(.943,5.22,12.56),.262,4)
tube(ink,(1.473,4.096,8.01),(1.39,5.15,9.414),.167,8)
tube(steel,(1.39,5.15,9.414),(1.365,5.29,9.74),.112,8)
tube(ink,(.943,5.22,12.56),(.943,4.19,12.56),.042,4)
post(orange,.943,4.18,12.56,.197,.306)
for x,y,z in ((1.348,5.16,7.77),(1.07,5.68,11.67),(1.062,4.598,10.18)):
    tube(ink,(x-.317,y,z),(x+.317,y,z),.217,8)
# Aft capstan and rope locker.
curb(cloud,0,1.7,19.847,1.641,.503,1.123)
curb(steel,0,2.203,19.847,1.67,.078,1.16)
post(ink,0,2.27,19.847,.401,.566)
post(pearl,0,2.81,19.847,.55,.085)
# Bake vertex-coloured mesh with no world transforms, maps or external assets.
scene=bpy.context.scene
name='patrol428'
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
assert abs(ob.dimensions.y-42.8)<.001 and abs(ob.dimensions.x-7)<.001
asset=root/'assets'/'fleet'/'patrol428.glb'
bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
print('Wrote',asset.name,asset.stat().st_size)

def proofs(out):
    out.mkdir(parents=True,exist_ok=True)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    vc=nodes.new('ShaderNodeVertexColor')
    vc.layer_name='COLOR_0'
    mat.node_tree.links.new(vc.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value=.49
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440
    scene.render.resolution_y=888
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
    camera.ortho_scale=44.6
    for pos,tag in [((57,41,28),'bow'),((-51,-52,41),'stern')]:
        cam.location=pos
        cam.rotation_euler=(Vector((0,0,4.8))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath='//'+tag+'.png'
        if tag=='bow':
            bpy.context.view_layer.objects.active=ob
            ob.select_set(True)
            bpy.ops.wm.save_as_mainfile(filepath=str(out/'patrol428.blend'),relative_remap=False)
        bpy.ops.render.render(write_still=True)

if '--' in sys.argv:
    proofs(Path(sys.argv[sys.argv.index('--')+1]).resolve())
