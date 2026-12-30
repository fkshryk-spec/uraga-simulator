"""Build Yokosuka coastal landscape, Blender 4.5 in background mode.
Run scripts/funa_survey.py first. Pass its output folder after --.
All fittings/boats are generic decorative work, never navigation data.
"""
from pathlib import Path
from math import sin,cos,pi,tau,hypot,atan2
import sys,json,random
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (v,faces,tint,face,box,bar,post,emit,casing,collar,
                      shell,rail,white,steel,window,mist,dark,rubber,gold,sides)
folder=Path(sys.argv[sys.argv.index('--')+1])
rr=random.uniform
pick=random.choice
origins={'yoshikura':(-9250,-4550),'funako':(-10200,-6170),'oppama':(-10350,-8075)}
def save(label,final=False):
    # Work in the same unit grid as the coast and rebase each tile before
    # export. Weld shared points; the tree outlines stay faceted.
    if not v:return
    unique={}
    index=[unique.setdefault((round(x-ox,2),round(y+oz,2),round(h,2)),len(unique)) for x,y,h in v]
    ok=[];col=[];seen=set()
    for f,c in zip(faces,tint):
        ff=tuple(dict.fromkeys(index[i] for i in f))
        key=tuple(sorted(ff))
        if len(ff)>=3 and key not in seen:
            seen.add(key)
            ok.append(ff)
            col.append(c)
    v[:]=list(unique)
    faces[:]=ok
    tint[:]=col
    emit(label,'harbor',name if final else False)
def local(u,t,y):
    return (px+ca*u-sa*t,y,pz+sa*u+ca*t)
def frame(x,z,a):
    global px,pz,ca,sa
    px,pz,ca,sa=x,z,cos(a),sin(a)
def pl(c,u,t,y,l,d,h):
    p=[local(u+i*l/2,t+j*d/2,y) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    q=[(x,h+y,z) for x,y,z in p]
    face(c,*reversed(q))
    if h:
        for k in range(4):face(c,p[k-1],q[k-1],q[k],p[k])
def column(c,u,t,y,d,h,n=6):post(c,*local(u,t,y),d,h,n)
def roadLine(A,B,w,lift,col,t=0):
    x,h,z=A;u,r,q=B
    if min(h,r)<2 or hypot(u-x,q-z)<.3 or abs(h-r)>.5*hypot(u-x,q-z):return
    angle=atan2(q-z,u-x)
    nx,nz=-sin(angle),cos(angle)
    l,r1=t-w/2,t+w/2
    face(col,(x+nx*l,h+lift,z+nz*l),(x+nx*r1,h+lift,z+nz*r1),
         (u+nx*r1,r+lift,q+nz*r1),(u+nx*l,r+lift,q+nz*l))
def way(data):
    for k,col,h in [('Roads',0x73787c,.088),('Aprons',0xada89d,.035)]:
        for f in data[k]:face(col,*[(x,y+h,z) for x,y,z in f])
    for path in data['stripe']:
        for a,b in zip(path,path[1:]):roadLine(a,b,.19,.145,0xe7d6aa)
    save('Pavement')
    for k in ('rail','station'):
        for path in data[k]:
            station=k=='station' and (any(hypot(path[0][0]-u,path[0][2]-w)<170
                for u,w in [(-11377,-7255),(-11353,-5652),(-10238,-4743),(-8680,-3810)]))
            for j,(a,b) in enumerate(zip(path,path[1:])):
                x,h,z=a;u,r,q=b;length=hypot(u-x,q-z)
                if length<1 or min(h,r)<2 or abs(h-r)>length*.48:continue
                roadLine(a,b,9.1 if station else 6.7,.24,0x594f46)
                for d in (-2.71,-1.23,1.23,2.71):roadLine(a,b,.18,.32,steel,d)
                if not station:continue
                frame(x,z,atan2(q-z,u-x))
                for s in sides:
                    roadLine(a,b,3.19,.56,0xc5c2b9,s*4.98)
                    roadLine(a,b,.26,.612,0xe3b454,s*3.79)
                    pl(0x475c64,length*.5,s*5,min(h,r)-.5,length,3.18,1.04)
                    column(mist,.2,s*5,h+.38,.22,3.48)
                    roadLine(a,b,4.28,3.96,0x6b7e85,s*5)
                    bar(white,local(0,s*3.66,h+3.83),local(length,s*3.66,r+3.83),.22)
                    if not j%3:pl(0x436475,2,s*5,h+1.27,.98,.41,.78)
    save('Railway')
def pier():
    # Small finger pier in the simulator shoreline. The exact assignment,
    # deck level and all equipment on top of it are unverified.
    frame(-9057.4,-4287.7,atan2(22.7,-9.6))
    pl(0x616971,12.33,-3.8,1.65,24.62,7.51,.54)
    for i in range(11):
        pl(pick([0xbdbaad,0xc8c2b6,0xbcbdb8]),(i+.5)*2.23,-3.78,2.19,2.205,7.45,.065)
    pl(0x665b4e,12.3,-3.78,2.252,24.6,.46,.016)
    for t,s in [(-7.49,-1),(0,1)]:
        pl(gold,12.31,t-.27*s,2.253,24.4,.14,.011)
        for u in (1.7,5.9,10.1,14.3,18.5,22.7):
            pl(rubber,u,t+.14*s,.31,1.1,.37,1.78)
            pl(dark,u,t+.33*s,.55,.82,.06,1.31)
            for du in (-.25,.25):
                for h in (.74,1.58):
                    bar(steel,local(u+du,t+.35*s,h),local(u+du,t+.39*s,h),.065,6)
            pl(0x67625e,u,t-.67*s,2.26,.72,.56,.095)
            column(0x2c383a,u,t-.67*s,2.35,.25,.39,10)
            column(0xe6a847,u,t-.67*s,2.72,.44,.105,10)
        for u in (2,22.2):
            for y in (.3,1.1):pl(0x727277,u,t,.5+y,.24,.23,.27)
    # Corner ladders, raised rubber steps, mooring eyes and a folding
    # gangway stowed inboard. Keep the western side visually clear.
    for u in (3.64,20.6):
        for b in (-.29,.29):
            bar(gold,local(u+b,.09,.24),local(u+b,.09,2.75),.082)
            bar(gold,local(u+b,.09,2.75),local(u+b,-.57,2.75),.078)
            bar(gold,local(u+b,-.57,2.75),local(u+b,-.57,2.27),.074)
        for h in range(1,8):pl(gold,u,.09,h*.294,.58,.083,.07)
    for t in (-4.16,-5.47):
        rail(mist,local(8.7,t,2.35),local(14.6,t,2.35),5,.99)
        pl(steel,11.65,t,2.28,6.1,.11,.23)
    for j in range(18):pl(mist,8.8+.33*j,-4.815,2.295,.29,1.2,.12)
    for u in (1.08,22.87):
        column(panel,u,-5.1,2.25,.25,4.74)
        bar(panel,local(u,-5.1,6.94),local(u,-3.83,7.24),.11)
        pl(steel,u,-3.69,7.04,.46,.82,.29)
        bulbs.append((*local(u,-3.65,7.01),.49))
    pl(0x4a817f,5.7,-5.36,2.26,1.46,.84,1.33)
    pl(mist,5.7,-5.36,3.58,1.54,.92,.11)
    for i in range(6):pl(panel,5.7,-4.93,2.97+.07*i,1.14,.06,.033)
    for x in (17.9,19.27):
        column(mist,x,-5.45,2.26,.93,1.1,12)
        column(0x6f8e93,x,-5.45,2.41,.99,.72,12)
    # A visual footbridge between the floating berth and the fixed quay.
    # Both feet stay on the game's existing land polygons.
    for t in (-2.97,-1.27):
        rail(mist,local(24.08,t,2.42),local(33.4,t,2.42),8,1.06)
        pl(steel,28.74,t,2.21,9.32,.12,.24)
        for j in range(8):
            bar(mist,local(24.08+1.165*j,t,2.5),local(25.245+1.165*j,t,3.21),.052,4)
    for j in range(25):
        pl(0xadbec1 if j%4 else 0x9faeb4,24.26+.372*j,-2.12,2.27,.359,1.62,.14)
    for u in (23.89,33.59):
        pl(gold,u,-2.12,2.24,.36,1.76,.144)
    save('SmallPier')
def tree(x,h,z):
    r=rr(2.8,5.32)
    post(0x6e5037,x,h-.55,z,r*.14,.93*r,5)
    for i in range(3):
        a=2.09*i+rr(-.44,.44)
        u=x+r*.4*cos(a);q=z+r*.4*sin(a)
        y=h+r*rr(.91,1.39)
        c=pick([0x547b42,0x496a3b,0x668440,0x718f4b,0x49663d])
        p=[];s=[]
        for j in range(6):
            t=j*tau/6+a
            d=rr(.52,.85)*r
            p.append((u+cos(t)*d,y-.18*r,q+sin(t)*d))
            s.append((u+cos(t)*d*.72,y+r*rr(.28,.51),q+sin(t)*d*.71))
        for j in range(6):
            face(0x374b32,(u,y-r*.66,q),p[j-1],p[j])
            face(c,p[j-1],s[j-1],s[j],p[j])
            face(c,(u,y+r*.66,q),s[j],s[j-1])
def waterfront(data):
    for x,z,X,Z,nx,nz,L,h in data['shore']:
        if x>-8780 and z>-4030:continue
        frame(x,z,atan2(Z-z,X-x))
        s=1 if nx*(-sa)+nz*ca>=0 else -1
        # Tidal stain, concrete capping and the quay stripe. All equipment
        # is decorative. The existing mooring layer provides working bollards.
        pl(0x555f62,L/2,s*.26,-.94,L,.64,1.79)
        pl(pick([0x8b8c84,0x8e8c86,0x737875]),L/2,s*.28,.85,L,.66,1.28)
        pl(0xbfbdb4,L/2,s*.43,2.13,L,.97,.116)
        pl(0xddad51,L/2,s*.21,2.251,L,.14,.014)
        for u in range(9,int(L),22):pl(dark,u,-s*.061,.91,.13,.051,1.15)
        if h>2.74 or L<79:continue
        for u in range(24,int(L)-12,67):
            t=3.6*s
            column(panel,u,t,2.07,.23,7.4,6)
            pl(steel,u,t,9.47,.94,.49,.2)
            bulbs.append((*local(u,t,9.44),.43))
            pl(dark,u,t,2.073,.64,.65,.49)
    save('Seawall')
    for x,h,z in data['trees']:tree(x,h,z)
    save('IslandCanopy')

def workyard(data):
    for i,(x,h,z,a) in enumerate(data['yard']):
        frame(x,z,a)
        pl(0x838787,0,0,h-.54,13,8.7,.66)
        for u in range(-5,6,3):pl(0xe7dbc7,u,0,h+.126,.105,7.62,.026)
        if not i%10:
            # Rail-mounted industrial hoist with enclosed cab.
            c=0xc47a42
            for u in (-2.6,2.6):
                for t in (-2,2):
                    bar(c,local(u,t,h+.24),local(u*.44,t*.4,h+6),.43)
                    pl(dark,u,t,h+.14,1.4,1.35,.68)
            pl(steel,0,0,h+6,5,4.9,.41)
            pl(c,-.5,0,h+6.4,3.9,3.12,2.5)
            pl(window,1.37,0,h+7,1.32,2.81,1.44)
            pl(white,1.37,0,h+8.44,1.76,3.01,.22)
            for t in (-.84,.84):
                for u in (0,1.2):bar(c,local(u,t,h+8.87),local(u+4,t,h+17.2),.2)
                for k in range(8):
                    bar(mist,local(k*.5+(k%2)*1.2,t,h+8.87+k*1.04),local((k+1)*.5+(1-k%2)*1.2,t,h+9.91+k*1.04),.099)
            pl(c,4.6,0,h+17.1,1.68,2.14,.34)
            column(dark,5,0,h+12.9,.09,4.29)
            column(gold,5,0,h+12.6,.39,.55)
        elif not i%3:
            for t in (-1.69,1.69):
                c=pick([0xa25b44,0x597791,0xba8c5e,0x8e4941,0x5e918f])
                pl(c,0,t,h+.13,11.82,2.42,2.51)
                for s in sides:
                    for j in range(-5,6):pl(c,j,t+s*1.22,h+.21,.093,.091,2.31)
                    pl(steel,5.93,t+s*.62,h+.27,.11,.09,2.12)
        else:
            for j in (-3.9,-1.07,1.84,4.73):
                if rr(0,1)<.27:continue
                c=pick([0x57818b,0x657a91,0x646769,0xab6459,0xe8e5d6,0xe3e1dc,0x97a6a7])
                pl(c,j,0,h+.38,1.84,4.37,.69)
                pl(window,j,.24,h+1.07,1.72,2.56,.51)
                pl(c,j,.24,h+1.57,1.8,2.49,.089)
                for s in sides:
                    pl(c,j+s*.85,.24,h+1.07,.084,.14,.54)
                    for t in (-1.4,1.31):
                        pl(rubber,j+s*.91,t,h+.13,.14,.59,.52)
    save('Yard')
import bpy
panel=0x525c65
for name,(ox,oz) in origins.items():
    if '--section' in sys.argv and name!=sys.argv[sys.argv.index('--section')+1]:continue
    bpy.ops.wm.read_factory_settings(use_empty=True)
    random.seed(591)
    bulbs=[]
    data=json.loads((folder/(name+'.json')).read_bytes())
    way(data)
    waterfront(data)
    if name=='yoshikura':pier()
    else:workyard(data)
    for x,y,z,d in bulbs:box(0xffdf92,x,y,z,d,.084,d*.84)
    save('Lanterns',True)
