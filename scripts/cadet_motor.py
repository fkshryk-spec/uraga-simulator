"""Build the two original single-shaft marine school vessels in Blender 4.5.
Run blender -b --factory-startup -noaudio -t 2 -P scripts/cadet_motor.py
Optionally add -- <private proof folder> for coloured Blender originals and renders.
Public references, dimensions and photographs:
https://www.jmets.ac.jp/ship/gingamaru/
https://www.jmets.ac.jp/ship/seiunmaru/index.html
Principal dimensions and CPP count are from published particulars. Lines,
appendages, sheer, colours, bridge, boats, davits and gear are approximations.
No imported surfaces, artwork, vessel lettering, hull numbers or marks.
"""
from pathlib import Path
from math import tau, sin, cos, ceil
from mathutils import Vector
import bpy
import sys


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

def hull():
    # z, deck width/2, sheer, longitudinal rake, loaded waterline breadth, keel
    b=B/2-.03
    H=L/2
    rows=[(-H,.045,F+1.53,3.4,.04,-3.4),(-H+.46,.75,F+1.48,3.32,.22,-3.92),
          (-H+1.25,1.62,F+1.41,3.21,.43,-4.12),(-55.55,2.73,F+1.32,3.13,.75,-4.6),
          (-53,4.12,F+1.13,2.7,1.71,-5.28),(-50,5.26,F+.94,2.19,2.7,-5.78),
          (-46,6.51,F+.69,1.63,3.96,-5.96),(-41,7.51,F+.47,1.03,5.4,-6),
          (-36,8.18,F+.27,.6,6.56,-D),(-31,8.67,F+.14,.3,7.45,-D),
          (-25,b-.09,F+.05,.13,b-.88,-D),(-18,b,F,0,b-.26,-D),
          (-12,b,F,0,b-.06,-D),(-5,b,F,0,b,-D),(12,b,F,0,b,-D),
          (22,b,F,0,b-.10,-D),(31,b,F,0,b-.36,-D+.21),
          (38,b-.08,F,0,b-.84,-5.3),(44,b-.22,F+.04,0,b-1.76,-4.45),
          (48,b-.32,F+.09,-.23,b-2.58,-3.23),(52,b-.56,F+.15,-.58,b-3.6,-1.64),
          (55,b-.83,F+.22,-1.13,b-5.28,-.81),(H-.8,b-1.21,F+.29,-1.86,1.29,-.49),
          (H-.2,b-1.52,F+.31,-2.12,.66,-.36),(H,b-1.98,F+.31,-2.2,.23,-.29)]
    plating=[bottom,splash,splash,splash,0x742c29,cloud,pale,pale,cloud]
    last=None
    for z,v,h,r,q,k in rows:
        path=[(.25*q,k,z+r),(.62*q,k*.963,z+r),(.864*q,k*.828,z+r*.97),
              (.975*q,k*.51,z+r*.91),(q,.19,z+r*.86),(q+.048*(v-q),.43,z+r*.78),
              (q+.27*(v-q),h*.38,z+r*.64),(q+.69*(v-q),h*.72,z+r*.29),(v,h-.105,z),(v,h,z)]
        if not last:first=path
        else:
            for s in sides:
                for i,c in enumerate(plating):
                    face(c,*[(s*x,y,t) for x,y,t in (last[i],last[i+1],path[i+1],path[i])][::s])
            for i,c in [(0,bottom),(-1,walkway)]:
                a,m,u=last[i];o,t,v=path[i]
                face(c,*[(-a,m,u),(-o,t,v),(o,t,v),(a,m,u)][::1 if i<0 else -1])
        last=path
    for end,s in ((first,-1),(last,1)):
        for i,c in enumerate(plating):
            x,y,z=end[i];q,h,r=end[i+1]
            face(c,*[(-x,y,z),(x,y,z),(q,h,r),(-q,h,r)][::s])
    for s in sides:
        for (z,v,h,*_),(t,w,u,*_) in zip(rows[:10],rows[1:11]):
            edge=[(s*(v-.04),h,z),(s*(v-.04),h+.83,z),(s*(w-.04),u+.83,t),(s*(w-.04),u,t)]
            face(pale,*edge[::s])
            face(pearl,*[(x*.989,y,t) for x,y,t in edge][::-s])
            tube(steel,(*edge[1][:2],max(-H+.15,z)),edge[2],.071,4)
            tube(pearl,(*edge[1][:2],max(-H+.15,z)),(s*(v-.37),h,z+.24),.11,4)
        for i in range(10,len(rows)-1):
            z,v,h,*_=rows[i];t,w,u,*_=rows[i+1]
            line_rail((s*(v-.12),h,z),(s*(w-.12),u,min(t,H-.07)))
        for i in range(35):
            z=-30+2.25*i
            if i in (3,12,25,29):continue
            a,b=next((a,b) for a,b in zip(rows,rows[1:]) if a[0]<=z<=b[0])
            q=(z-a[0])/(b[0]-a[0])
            v=[x*(1-q)+y*q for x,y in zip(a,b)]
            portlight(s*(min(B/2-.03,v[4]*.15+v[1]*.85+.034)),v[2]-.98,z,s)
            if -21<z<28 and i%3!=0:portlight(s*(min(B/2-.03,v[4]*.628+v[1]*.372+.024)),1.64,z,s,.155)
        # Anchors let into a paired dark hawse plate.
        a=(s*1.93,4.22,-52.69);b=(s*3.29,4.22,-52.92)
        tube(ink,a,b,1.12,10)
        chain(shade,[(s*3.22,4.88,-53.07),b,(s*3.29,3.5,-52.57)],.23,6)
        tube(coal,(s*3.26,3.45,-52.62),(s*4.38,4.07,-50.67),.24,6)
    line_rail((-B/2+2.12,F+.31,H-.08),(B/2-2.12,F+.31,H-.08))
    bell(bottom,0,-3.58,-52.94,1.7,1.71,4.39)
    # One shaft, four skewed blades. No tunnel location inferred.
    tube(splash,(0,-3.48,36),(0,-3.48,51.75),1.1,10)
    tube(brass,(0,-3.48,51.3),(0,-3.48,52.68),.973,10)
    for k in range(4):
        def blade(r,da,off):
            t=k*tau/4+da
            return (r*cos(t),-3.48+r*sin(t),52+off)
        a=[blade(.34,-.22,-.15),blade(1.48,-.34,-.26),blade(2.2,-.18,-.13),
           blade(2.35,.10,0),blade(2.22,.33,.09),blade(1.67,.44,.18),blade(.41,.5,.13)]
        face(gold,*a);face(brass,*a[::-1])
    post(bottom,0,-5.57,54.2,.42,6)
    loft(0,[(-5.71,54.4,.48,2.64,.17,bottom),(-1.5,54.31,.55,3.17,.18,bottom),(-.33,54.18,.56,2.69,.19,splash)])


def facade(x,y,z,n,pitch,w,h,s):
    for i in range(n):
        t=z+(i-(n-1)/2)*pitch
        def pane(c,u,v,d,r):
            panel(c,[(x+s*r,v-d,t-u),(x+s*r,v+d,t-u),
                     (x+s*r,v+d,t+u),(x+s*r,v-d,t+u)],(s,0,0))
        pane(pearl,w*.5+.064,y,h*.5+.073,.014)
        pane(glass if i%4 else tint,w*.5,y,h*.5,.026)
        pane(reflection,w*.485,y+h*.337,h*.091,.042)

def frontWindows(z,y,n,pitch,w,h):
    for j in range(n):
        x=(j-(n-1)*.5)*pitch
        box(ink,x,y,z-.028,w,h,.083)
        box(tint,x,y+.047,z-.078,w-.072,h-.16,.03)
        box(reflection,x,y+h*.27,z-.102,w-.12,.082,.02)

def deckhouse():
    # Exposed boat decks, alternating pillars, recesses below the companionways.
    fwd=-28.2 if g else -27.4
    aft=43.6 if g else 44.2
    st=F+2.58
    mid=(fwd+aft)/2
    facadeWidth=13.62 if g else 13.25
    curb(pale,0,F-.10,mid,facadeWidth,2.65,aft-fwd,.88)
    curb(pale,0,F+2.38,mid,16.31,.26,aft-fwd+.26,.85)
    for s in sides:
        facade(s*facadeWidth/2,F+1.56,8,29,2.30,.79,1.04,s)
        for j in range(24):
            z=fwd+1.26+j*(aft-fwd-2.52)/23
            box(cloud,s*8.04,F+1.23,z,.17,2.44,.22 if j%5 else .67)
        if not g:
            box(pale,s*7.39,F+1.19,6.7,1.34,2.38,13.88)
            facade(s*8.06,F+1.45,7.1,6,1.83,1.41,1.07,s)
        line_rail((s*8.06,st+.05,fwd+1),(s*8.06,st+.05,aft-1))
        for z in (-18,4,31):ring(s*8.21,F+1.56,z)
        for z in (-24,13,35):
            box(pale,s*7.12,F+1,z,.44,1.97,.92)
            box(sky,s*7.36,F+1.51,z,.04,.48,.47)
    for j in range(9):
        box(deep,(j-4)*1.17,F+1.53,fwd-.05,.44,.63,.11)
    # An island running between the forward and after boat groups.
    upperA=-19.5
    upperB=34.7 if g else 36.3
    width=8.32 if g else 8.94
    curb(pale,0,st,(upperA+upperB)/2,width,2.61,upperB-upperA,.48)
    curb(cloud,0,st+2.59,(upperA+upperB)/2,width+.52,.21,upperB-upperA+.4,.4)
    for s in sides:
        facade(s*width/2,st+1.48,9,24,2.11,.94,.84,s)
        line_rail((s*(width/2+.1),st+2.8,upperA+1),(s*(width/2+.1),st+2.8,upperB-.75))
    if not g:
        curb(pale,0,st,7.3,15.76,5.15,14.36,.33)
        curb(pale,0,st+5.03,7.3,16.14,.28,14.72,.38)
        for s in sides:
            facade(s*7.88,st+1.33,7.3,8,1.66,1.23,1.09,s)
            facade(s*7.88,st+3.87,7.3,8,1.66,1.29,1.18,s)
            line_rail((s*7.96,st+5.31,.55),(s*7.96,st+5.31,14.06))
        post(pale,0,st+5.3,5.7,.44,6.1)
        post(pale,0,st+11.26,5.7,1.09,.32)
    else:
        curb(weather,0,st+2.78,5.68,8.04,.08,31.3,.42)
        for z in (6,10.3,13.2):
            for s in sides:
                curb(pale,s*2.22,st+2.85,z,1.6,.4,1.22)
                box(steel,s*2.22,st+3.28,z,1.45,.059,.95)
    # Quarterdeck and its open sides. A timber-toned raised assembly area.
    base=F+.08
    p=51.68 if g else 51
    curb(wood,0,st-.09,p-1.82,13.86,.21,12.54,.95)
    for s in sides:
        for j in range(6):post(cloud,s*6.78,base,44.04+2.27*j,.23,2.57,4)
        line_rail((s*6.78,st+.12,44.14),(s*6.78,st+.12,55.49))
        for z in (44.5,50.1):bitt(s*5.52,base+.05,z)
    line_rail((-6.24,st+.12,56),(6.24,st+.12,56))
    post(pale,0,st+.12,55.71,.127,3.47,6)
    # Raised navigation bridge and the supervised practice bridge directly below.
    z=-24.06 if g else -23.19
    a=15.1 if g else 15.5
    w=13.08 if g else 13.71
    back=-13.78 if g else -16.63
    curb(pale,0,st-.14,(fwd+back)/2,13.7,a-st-4.12,back-fwd,1.06)
    for s in sides:
        facade(s*6.85,st+1.48,(fwd+back)/2,6,1.51,.77,.94,s)
        line_rail((s*7.84,st+.1,fwd+1.1),(s*7.84,st+.1,-10.6))
    for j in range(8):box(deep,(j-3.5)*1.47,st+1.37,fwd-.041,.52,.77,.13)
    for j in range(2):
        y=a-(1-j)*2.55
        nose=z+(1-j)*(-.64 if g else -1.28)
        depth=11.61 if j else 12.81
        mid=nose+depth/2
        width=w+.36*(1-j)
        curb(pale,0,y-1.76,mid,width+.3,.47,depth+.36,.83)
        curb(pale,0,y-1.34,mid,width,2.27,depth,.94)
        curb(cloud,0,y+.92,mid,width+.76,.29,depth+.65,1.05)
        frontWindows(nose,y,11 if g else 10,1.007 if g else 1.12,.914 if g else .99,1.02)
        for s in sides:
            facade(s*width/2,y,mid-.56,6,1.46,1.31,.98,s)
            a1=(s*(width/2-.94),y-.495,nose)
            a2=(s*(width/2),y-.495,nose+.94)
            tube(tint,a1,a2,.073,4,1.0)
            for offset in (1.68,4.94):
                box(pale,s*7.56,y-1.48,nose+offset,2.35,.24,2.51)
            box(pale,s*7.56,y-1.42,nose+3.28,2.44,.18,6.04)
            box(pale,s*8.64,y-.98,nose+3.31,.12,.83,5.92)
            box(cloud,s*7.49,y-.98,nose+.41,2.35,.93,.143)
            if j:
                # Estimated lanterns on the underside of the upper wing.
                box(pale,s*8.61,13.27+(y-1.43-13.27)/2,nose+4.81,.17,y-1.43-13.27,.36)
                box(coal,s*8.61,13.27,nose+4.81,.19,.37,.55)
                box(0x3e866f if s>0 else 0xb64444,s*8.71,13.27,nose+4.81,.04,.20,.39)
        if j:
            curb(weather if g else deck,0,y+1.19,mid,width+.23,.067,depth+.18,.94)
            line_rail((-5.37,y+1.23,nose-.19),(5.37,y+1.23,nose-.19))
            for s in sides:
                line_rail((s*(width/2+.25),y+1.23,nose+.83),(s*(width/2+.25),y+1.23,nose+depth-.81))
                post(pale,s*4.61,y+1.22,nose+4.3,.137,2.28)
                bell(pale,s*4.61,y+3.38,nose+4.3,.34,.34,.34)
    mast(a+1.24,-14.87 if g else -14.53)
    return st

def mast(y,z):
    loft(0,[(y,z,1.44,1.77,.33,cream),(y+7.95,z+.28,.68,.9,.17,cream),(y+9.94,z+.41,.39,.61,.13,cream)])
    post(pearl,0,y+9.9,z+.39,.114,2.74,6)
    for ht,w in [(4.62,6.24),(7.68,7.28),(9.85,3.43)]:
        box(cream,0,y+ht,z+.31,w,.163,1.37)
        for s in sides:
            tube(cream,(0,y+ht-1.36,z+.29),(s*w*.46,y+ht,z+.41),.146,4)
            post(pale,s*w*.46,y+ht,z+.29,.083,1.53,4)
        post(pale,0,y+ht,z-.79,.57,.49,8)
        box(cloud,0,y+ht+.52,z-.89,w*.72,.19,.32)

def stack(y):
    z=23.45 if g else 24.37
    w=5.86 if g else 5.47
    h=10.62 if g else 9.9
    c=0xe9c683 if g else 0xd7a378
    y+=2.74
    loft(0,[(y,z,w,7.83,1.37,c),(y+h*.67,z+.74,w-.27,6.7,1.36,c),
            (y+h*.69,z+.77,w-.22,6.73,1.32,coal),(y+h*.91,z+1.33,w-1.16,5.08,1.24,coal),
            (y+h,z+2.05,w-2.7,2.66,.91,coal)])
    post(ink,0,y+h-.11,z+2.26,.85,1.04)
    post(coal,0,y+h-.18,z+2.52,.57,7.01)
    for s in sides:
        for i in range(5):box(shade,s*(w/2-.022),y+.55+i*.21,z,.051,.09,3.04)
        post(pale,s*3.41,y,z-2.48,.21,2.24)
    for k in range(3):
        post(coal,(k-1)*.73,y+h-.05,z+1.49,.51,.47)


def launch(s,z,y,cover):
    x=s*6.38
    # Shaped double-ended hull with canopy and a pair of swinging davits.
    last=None
    for t,b in [(-3.87,.065),(-3.36,.74),(-2.46,1.21),(-1.36,1.34),(1.64,1.34),(2.72,1.13),(3.47,.59),(3.75,.055)]:
        rise=.032*t*t
        pts=[(x+i*b,y+h+rise,z+t) for i,h in [(0,.12),(.57,.37),(.96,.85),(1,1.17),(.88,1.64),(.52,1.96),
              (-.52,1.96),(-.88,1.64),(-1,1.17),(-.96,.85),(-.57,.37)]]
        if last:
            for i,c in enumerate([cloud,cloud,paint,orange,cover,cover,cover,cover,orange,paint,cloud]):
                face(c,last[i-1],last[i],pts[i],pts[i-1])
        else:face(shade,*pts[::-1])
        last=pts
    face(steel,*last)
    for j in (-1,1):
        y0=y-1.46
        a=z+j*2.48
        box(steel,s*5.98,y0+.36,a,1.29,.74,.66)
        chain(cloud,[(s*5.91,y0+.53,a),(s*5.11,y+1.9,a),(s*5.45,y+2.84,a),(s*6.52,y+3.42,a)],.24,4)
        tube(shade,(s*6.47,y+3.4,a),(s*6.39,y+2.05,a),.069,4)
        tube(pearl,(s*5.77,y0+.81,a),(s*7.36,y+.46,a),.192,4)

def foredeck():
    for s in sides:
        for z in (-41.5,-36.4,-32.9):bitt(s*6.06,F+.53,z)
        for x,z in ((2.55,-42.7),(2.35,-39.62)):
            box(shade,s*x,F+.77,z,2.32,.44,1.86)
            tube(coal,(s*(x-1.03),F+1.4,z),(s*(x+1.03),F+1.4,z),1.03,10)
            for k in (-.91,-.34,.35,.91):
                u=s*(x+k)
                tube(steel,(u,F+1.4,z),(u+.092,F+1.4,z),1.31,10)
        chain(coal,[(s*2.55,F+1.72,-42.7),(s*2.88,F+1.26,-49.11),(s*3.33,F+1.3,-51.58)],.135,6)
        post(steel,s*3.32,F+1.18,-51.53,.86,.21)
        for z in (-34.64,-37.2):
            post(cloud,s*4.87,F+.31,z,.69,1.2)
            post(pale,s*4.87,F+1.48,z,.93,.26)
    post(cream,0,F+1.2,-53.8,.83,.48)
    loft(0,[(F+1.61,-53.8,.72,.74,.14,cream),(F+12.06,-53.8,.34,.42,.1,cream)])
    box(cream,0,F+11.82,-53.8,2.72,.17,.33)
    for s in sides:post(pale,s*1.19,F+11.87,-53.8,.102,.53)
    post(pearl,0,F+11.94,-53.8,.09,1.52)
    # Foredeck stores crane.
    u=3.53 if g else -3.08
    post(cream,u,F+.35,-31.82,.77,2.82)
    post(tan,u,F+3.08,-31.82,1.09,.88)
    tube(cream,(u,F+3.76,-31.82),(u-.79,F+3.33,-38.46),.48,4,.66)
    tube(steel,(u,F+4.58,-31.82),(u-.79,F+3.61,-38.46),.048,4)
    tube(brass,(u-.79,F+3.41,-38.46),(u-.79,F+2.51,-38.46),.067,4)
    for s in sides:
        stairX=s*6.79
        for j in range(10):
            box(cloud,stairX,F+.18+.255*j,-31.05+.33*j,.98,.082,.33)
        for k in sides:
            tube(cloud,(stairX+k*.46,F+.91,-31.08),(stairX+k*.46,F+3.37,-27.91),.087,4)
            tube(cloud,(stairX+k*.46,F+.09,-31.08),(stairX+k*.46,F+2.58,-27.91),.106,4)

def outfit():
    hull()
    d=deckhouse()
    stack(d)
    foredeck()
    for s in sides:
        for z in ([-9.55,1.19,12.04] if g else [-12.47,-3.78,32.39]):
            launch(s,z,d+1.46,0x4278a3 if g else 0xff8929)
        for n in range(5 if g else 3):
            z=(27 if g else 18)+n*1.29
            box(shade,s*6.66,d+.38,z,1.74,.74,.63)
            tube(pale,(s*5.84,d+1.13,z),(s*7.81,d+1.13,z),.94,8)
            for k in (6.18,7.49):tube(pearl,(s*k,d+1.13,z),(s*(k+.11),d+1.13,z),.99,8)
        for t in (-7.37,-1.87):
            post(cloud,s*3.24,d+2.73,t,.21,3.71,6)
            bell(pale,s*3.24,d+6.44,t,.59,.54,.59)
        post(cloud,s*2.56,d+2.75,30.68,.27,4.03)
        bell(pale,s*2.56,d+6.95,30.68,.84,.83,.84)
        for z in (-15.1,12.88,25.05):
            bitt(s*7.23,d+.04,z)
    post(paint,0,d+.16,39.72,.3,5.79)
    tube(paint,(0,d+5.56,39.72),(0,d+4.12,44.11),.278,4)


def proofs(out):
    out.mkdir(parents=True,exist_ok=True)
    mat.use_nodes=True
    nodes=mat.node_tree.nodes
    vc=nodes.new('ShaderNodeVertexColor')
    vc.layer_name='COLOR_0'
    mat.node_tree.links.new(vc.outputs[0],nodes['Principled BSDF'].inputs['Base Color'])
    nodes['Principled BSDF'].inputs['Roughness'].default_value=.49
    scene.render.engine='CYCLES'
    scene.cycles.samples=3
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1280
    scene.render.resolution_y=746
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
    camera.ortho_scale=123.4
    for pos,tag in [((87,71,33),'bow'),((-71,-62,34),'stern')]:
        cam.location=pos
        cam.rotation_euler=(Vector((0,0,8.85))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath='//'+name+'-'+tag+'.png'
        if tag=='bow':
            bpy.context.view_layer.objects.active=ob
            ob.select_set(True)
            bpy.ops.wm.save_as_mainfile(filepath=str(out/(name+'.blend')),relative_remap=False)
        bpy.ops.render.render(write_still=True)


for name,L,B,D,F in [('cadetGinga',116.4,18.,6.1,4.4),('cadetSeiun',116.,17.9,6.3,4.5)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    g=name=='cadetGinga'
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
    asset=root/'assets'/'cadets'/(name+'.glb')
    asset.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(asset),export_format='GLB',export_yup=True,
        export_texcoords=False,export_normals=True,export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print('Wrote',asset.name,asset.stat().st_size)


    if '--' in sys.argv:
        proofs(Path(sys.argv[sys.argv.index('--')+1]).resolve())
