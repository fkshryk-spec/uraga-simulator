"""Toba / Irago vehicle landings. Blender 4.5, see ISE-PORTS.md.
All geometry is original. Units m, water at Y=0, local +Z inland.
"""
from pathlib import Path
from math import cos, sin, atan2, hypot, tau
import sys,random
from contextlib import contextmanager
sys.path.insert(0,str(Path(__file__).resolve().parent))
sys.dont_write_bytecode=True
from bunker95 import (box,bar,face,post,rail,loft,casing,emit,v,
                      white,mist,dark,rubber,gold,red,steel,sides)
import bpy

deck=3.0
waterline=0x4a5d5b
stone=0xa7a599
asphalt=0x7a7d7c
strip=0xedead8
green=0x357d72
navy=0x25476a
glaze=0x295263
slate=0x4e636d
terracotta=0xb55537
shadows=0x575a56
teal=0x4f9594
clay=0xe5d4bb
glass=[0x577789,0x37616d,0x396875,0x487181,0x2c5160]
lit=[]

@contextmanager
def place(u,t,a=0):
    k=len(v)
    n=len(lit)
    yield
    def rotate(x,z):return u+x*cos(a)-z*sin(a),t+x*sin(a)+z*cos(a)
    for i in range(k,len(v)):
        x,z,y=v[i]
        x,z=rotate(x,-z)
        v[i]=x,-z,y
    for i in range(n,len(lit)):
        x,y,z=lit[i]
        x,z=rotate(x,z)
        lit[i]=x,y,z

def slab(col,x,z,w,d,y=deck+.022):
    face(col,(x-w/2,y,z-d/2),(x-w/2,y,z+d/2),(x+w/2,y,z+d/2),(x+w/2,y,z-d/2))

def shadow(x,z,w,d):
    slab(shadows,x+.24,z+.08,w+.65,d+.32,deck+.061)

def stripe(x,z,x1,z1,w=.16,col=strip,y=deck+.04):
    with place((x+x1)*.5,(z+z1)*.5,atan2(z1-z,x1-x)):
        slab(col,0,0,hypot(x1-x,z1-z),w,y)

def bollard(x,z):
    box(dark,x,3.1,z,.86,.18,.65)
    post(rubber,x,3.18,z,.43,.48)
    post(gold,x,3.58,z,.68,.16)

def lamp(x,z,h=9):
    post(steel,x,deck,z,.23,h)
    post(slate,x,deck,z,.53,.9)
    bar(steel,(x,deck+h-.8,z),(x,deck+h,z-1.15),.14)
    box(dark,x,deck+h,z-1.27,.8,.22,.56)
    lit.append((x,deck+h-.14,z-1.27))

def edge(x,z,x1,z1,posts=False):
    # Right of each ordered edge = land. Run the concrete below the water.
    length=hypot(x1-x,z1-z)
    with place(x,z,atan2(z1-z,x1-x)):
        n=max(1,round(length/7.5));w=length/n
        box(waterline,length*.5,-.33,.76,length,2.75,1.52)
        for i in range(n):
            u=w*(i+.5)
            box((stone,0x95938a,0xb4b3a6)[i%3],u,1.87,.84,w-.024,1.81,1.5)
            box(0xd2ceba,u,2.83,.65,w-.032,.34,1.42)
            if posts:
                box(dark,u,1.68,-.08,1.3,2.18,.36)
                box(rubber,u,1.58,-.34,1.83,1.55,.28)
                for b in sides:box(0x4a5051,u+b*.67,1.58,-.495,.14,1.49,.065)
                if i%2==0:bollard(u-.83,.76)
            for j in (-1,1):
                box((0x34393a,gold)[int(j>0)],u+.42*j,2.82,-.068,.82,.23,.055)

def bridge(x,depth):
    # Vehicle linkspan, side lifting towers, counterweights and handrails.
    with place(x,0):
        box(dark,0,2.48,depth*.5,10.6,.88,depth)
        box(0x636d70,0,2.95,depth*.5,10.35,.1,depth)
        for i in range(int(depth/.42)):
            slab(0x868d8b,0,i*.42+.13,10.27,.088)
        for s in sides:
            slab(gold,4.42*s,depth/2,.14,depth,3.04)
            box(teal,5.15*s,3.33,depth*.5,.51,.83,depth)
            for k in range(4):
                u=5.15*s
                box(green,u,3.39,(k+.5)*depth/4,.56,.94,.28)
            rail(strip,(s*5.12,3.7,.1),(s*5.12,3.7,depth-.2),5)
            if depth>10:post(slate,s*6,-1,1.65,1.9,4)
            box(steel,6*s,2.86,1.65,1.8,.51,3.35)
            for z in (.41,2.76):box(green,s*6,5.62,z,.43,5.51,.45)
            box(teal,6*s,8.53,1.6,1,.56,3.05)
            box(dark,6*s,5,1.6,.82,2.51,1.39)
            bar(rubber,(s*5.1,3.74,1.45),(6*s,8.32,1.46),.095)
            box(mist,6*s,8.99,1.6,1.38,.51,1.73)
            lit.append((6*s,8.45,.012))
        for i in range(12):
            box(gold if i%2 else dark,-4.73+.86*i,2.88,-.037,.86,.34,.19)

def forecourt(x,z,count,length,a=0):
    with place(x,z,a):
        width=count*3.44
        box(asphalt,0,2.82,length/2,width+3,.36,length+4)
        for i in range(count+1):
            u=3.44*i-width/2
            slab(strip,u,length/2,.14,length)
            if i==count:break
            u+=1.72
            slab(strip,u,1.1,3,.24)
            slab(strip,u,3.7,.22,2.92)
            for s in sides:stripe(u,2.15,u+.59*s,3.52,.21)
            number=random.randint(2,5)
            for j in range(number):
                with place(u+random.uniform(-.21,.21),9+6*j):
                    car(i==0 and j==0 or i==1 and j==0 and count>12)
                if i==0 or (i==1 and count>12):break

def car(coach=False):
    c=random.choice((white,white,0x859696,mist,0x377594,0xd3c9aa,0x484e57,0x9b3a33))
    w=2.54 if coach else 1.81
    d=10.8 if coach else 4.54
    y=deck+(.43 if coach else .26)
    shadow(0,0,w,d)
    box(c,0,y+.44,0,w,.89,d)
    if coach:
        box(strip,0,y+.66,0,w+.07,.35,d+.04)
        box(glaze,0,y+1.85,0,w,1.85,d-.18)
        box(c,0,y+2.88,0,w,.38,d)
        box(mist,0,y+3.18,1,1.53,.25,4.5)
        for i in range(7):box(steel,0,y+1.85,i*1.44-4.36,w+.03,1.87,.091)
    else:
        face(glaze,(-.86,y+.89,-1.45),(-.75,y+1.49,-.66),(.75,y+1.49,-.66),(.86,y+.89,-1.45))
        box(glaze,0,y+1.15,.49,1.59,.61,2.44)
        box(c,0,y+1.46,.49,1.67,.14,2.54)
    for s in sides:
        box(red,s*w*.35,y+.49,d*.5,.25,.17,.08)
        bar(rubber,(-w*.52,y,d*.32*s),(w*.52,y,d*.32*s),.83 if coach else .54,6)


def roof(x,z,y,w,d):
    box(slate,x,y,z,w+.2,.43,d+.2)
    slab(0x999f9b,x,z,w-.38,d-.38,y+.23)
    for q in sides:
        box(strip,x,y+.34,z+q*d/2,w,.36,.23)
        box(strip,x+q*w/2,y+.34,z,.23,.36,d)
    n=min(5,int(w/4))
    for j in range(n):
        a=x+(j-(n-1)/2)*3.22
        box(steel,a,y+.93,z+d*.29,2,1.4,1.51)
        for s in sides:post(slate,a+s*.51,y+1.62,z+d*.29,.78,.1,6)
    bar(steel,(x+w*.43,y,z),(x+w*.43,y+4,z),.14)
    for q in (.6,1.2):bar(steel,(x+w*.43-.82,y+4-q,z),(x+w*.43+.82,y+4-q,z),.078)

def frontage(x,z,w,y,h):
    # Deep frame around alternating glazed panels.
    with place(x,z):
        n=max(1,round(w/2.75))
        box(glaze,0,y,0,w,h,.19)
        box(steel,0,y-h/2,0,w,.23,.68)
        for i in range(n):
            u=w*((i+.5)/n-.5)
            box(random.choice(glass),u,y,-.115,w/n-.08,h-.16,.104)
            box(mist,u-w/(2*n),y,-.195,.105,h,.23)
        box(steel,0,y+.26*h,-.185,w,.12,.14)

def pavilion(x,z,w,d,y,col):
    box(col,x,y*.5+.85,z,w,y-1.7,d)
    roof(x,z,y,w,d)
    frontage(x,z-d/2,w*.94,y-2.25,2.78)
    for s in sides:
        with place(x+s*w/2,z,s*tau/4):
            frontage(0,0,d-.84,y-2.25,2.78)
    box(navy,x,y-4.11,z-d/2-.3,w+.8,.4,1.27)
    if y>10:
        frontage(x,z-d/2,w*.8,4.66,3)
        box(strip,x,y-4.41,z-d/2-.5,w*.9,.32,3)
        for i in range(5):post(mist,x-w*.43+i*w*.215,3,z-d/2-1.6,.44,y-7.56)
    for s in sides:
        box(slate,x+s*w*.5,y/2+1.23,z-d*.46,.28,y-2.2,.28)

def tree(x,z,h):
    post(0x624f40,x,2.8,z,.32,h*.65,5)
    for i in range(3):
        c=random.choice([0x456c45,0x557643,0x758b52,0x547040])
        u=x+cos(i*2.1)*h*.19
        t=z+sin(i*2.1)*h*.19
        d=h*.42
        a=3+h*(.35+.11*i)
        loft(u,[(a,t,d*.6,d*.6,d*.11,c),(a+d*.26,t,d,d,d*.27,c),(a+d*.77,t,d*.41,d*.41,d*.14,c)])

def booth(x,z):
    box(steel,x,4.4,z,2.5,2.85,3.41)
    box(glaze,x,5,z,2.6,1.21,3.5)
    box(mist,x,6.11,z,3.15,.26,4.1)
    box(teal,x,5.87,z,3.22,.29,4.13)
    lit.append((x,5.71,z-1.98))

def approach(x,z,length):
    box(asphalt,x,2.75,z,12,.53,length)
    for i in range(int(length/7)):
        slab(strip,x,z-length/2+i*7+2,.18,4)
    for s in sides:
        slab(strip,x+s*4.72,z,.16,length)
        rail(steel,(x+s*5.24,3,z+2-length/2),(x+s*5.24,3,z+length/2-2),int(length/4),.85)

def grove(x,z,rows,n):
    box(0x819062,x,2.82,z,rows*4,.51,n*6)
    for i in range(n):
        for j in range(rows):
            tree(x+4*(j-(rows-1)*.5)+random.uniform(-1,1),
                 z+6*(i-(n-1)*.5)+random.uniform(-2,2),random.uniform(4.5,9))

def path(x,z,length):
    box(0xc3bfae,x,2.82,z,3,.58,length)
    for i in range(int(length/4)):
        slab(0x807d6e,x,z-length/2+i*4,2.96,.08,3.12)
    for s in sides:
        rail(white,(x+1.34*s,3.1,z-length/2),(x+1.34*s,3.1,z+length/2),int(length/3))

def toba():
    # The seawall follows this chart's shoreline. Keep the slip lanes clear.
    edge(-42,3.8,-33,3,True)
    edge(-34,3,-4,1.3)
    edge(-4,1.3,0,1.2)
    edge(0,1.2,5,13)
    edge(5,13,35,22,True)
    edge(35,22,46.8,17)
    edge(46.8,17,109,186,True)
    edge(109,186,94.5,191)
    # Narrow centre catwalk extending out between the two ferries.
    for i in range(10):
        z=-3.5-7.1*i
        for s in sides:
            post(waterline,-12+s*1.3,-2,z,.68,5.1)
            box(rubber,-12+s*2.37,1.54,z,.47,2.9,1.5)
        box(stone,-12,2.77,z,4.5,.55,7.09)
        if i%2==1:bollard(-12,z)
    rail(mist,(-12.17,3,-1),(-12.17,3,-68),22)
    bridge(0,12)
    bridge(-24,11)
    box(stone,-17,2.39,16,35,1.2,26)
    box(stone,-12,2.39,26,38,1.2,16)
    for x in (0,-24):
        stripe(x,13,x,23,.18)
    # Align the long apron to the road down the reclaimed finger, skewed
    # relative to the two ramps, which point farther east.
    with place(-11,27,-.35):
        box(stone,5,2.47,88,87,1.04,156)
        box(asphalt,22,2.86,79,19,.28,149)
        approach(-48,84,160)
        grove(-61,82,2,24)
        grove(-36,42,1,12)
        path(-17.5,29,46)
        path(28.7,82,138)
        for i in range(14):
            slab(0x8f8e84,40,26+i*10,16,.1,3.036)
            slab(strip,40,29+i*10,6,.14)
        for j in (31.7,45.6):slab(strip,j,96,.17,135)
        with place(-20,74,tau/4):approach(0,0,72)
        forecourt(-3,2,8,56)
        for k in range(17):slab(strip,22,9+8*k,.23,4.19)
        for i in range(6):slab(strip,15.8+2.3*i,64,1.1,5)
        pavilion(-27,27,14,53,12.8,clay)
        pavilion(-20,5,24,13,10.3,0xf0e8d6)
        # Main gallery, stair tower, bronze rail and projecting top storey.
        box(terracotta,-19.55,7.62,28,1.3,.49,34)
        for i in range(8):
            box(strip,-19.6,7.55,13+i*4,.73,9,.6)
        box(strip,-23,13.3,6,7,4,8)
        box(terracotta,-23,15.42,6,7.69,.35,8.7)
        frontage(-23,2,6.1,13.82,1.72)
        booth(9,56)
        for i in range(4):lamp(17,16+i*35)
        for j in range(11):tree(34,51+j*10,random.uniform(4.5,7.4))
        # Raised car park with exposed split levels and safety rails.
        box(dark,-12,6.3,112,47,7.1,52)
        for k in range(3):
            y=3.22+k*3.45
            box(steel,-12,y,112,48.3,.41,53)
            box(mist,-12,y+.6,112,48,.86,52.76)
        for i in range(9):box(clay,-36+6*i,6.88,85.62,.66,8.05,.65)
        for i in range(7):box(clay,11.69,6.88,87+8*i,.73,8.12,.95)
        slab(0xb9bab4,-12,112,46,51,10.55)
        for j in range(12):
            for s in sides:slab(strip,6-j*3.2,112+12*s,.15,6,10.58)
        for j in range(11):
            u=4.4-j*3.2
            if random.random()<.45:continue
            casing(mist,u,10.58,100,1.86,.84,4.45)
            casing(glaze,u,11.42,100,1.7,.71,2.6)
            slab(white,u,100,1.66,2.5,12.14)
        box(strip,-23,8.6,69.5,3.76,1.37,34)
        for s in sides:rail(steel,(-23+1.7*s,9.28,53),(-23+1.7*s,9.28,86),12)
        for k in (59,83):post(mist,-23,3,k,.79,5)

def irago():
    # Pier and both aprons connect to the chart polygon, not an all-purpose quay.
    edge(-100,18,9.8,17.4,True)
    edge(24,18,105.6,18,True)
    box(0xbab8ae,17.3,2.78,-30,13.2,.4,95.1)
    edge(9.75,17.4,9.75,-78,True)
    edge(9.75,-78,24.45,-78.8)
    edge(24.45,-78.8,23,18,True)
    stripe(16,14,16,-74,.23)
    for i in range(6):slab(asphalt,16.7,-69+i*15,10,.1)
    for i in range(3):lamp(19.8,-64+i*31)
    bridge(0,19)
    bridge(34,19)
    box(stone,15,2.66,68,189,.67,98)
    with place(5,122,tau/4):approach(0,0,183)
    approach(-87,74,104)
    path(41.5,74,77)
    grove(52,81,1,9)
    grove(-65,73,4,4)
    grove(-64,101,5,3)
    grove(75,132,5,2)
    for j in range(15):slab(0x908d84,-69+12*j,21,.09,4)
    for j in range(9):slab(0x908d84,80,55+7*j,41,.06)
    for s in sides:slab(strip,-45,70+s*12,4,.22)
    for j in range(9):slab(strip,-43,35+8*j,.14,4)
    box(asphalt,-.25,2.8,73,96,.4,77)
    forecourt(0,29,17,74)
    for x in (-28,29):
        lamp(x,24)
        lamp(x,108)
    booth(-36,36)
    booth(35,32)
    for i in range(6):slab(strip,43,22+i*1.6,9,.76)
    for i in range(7):tree(45,43+10*i,random.uniform(4.8,7.2))
    # Faceted glazed pavilion with terraces, service wings and blue-green trim.
    pavilion(82,38,54,31,11.67,0xdadacd)
    pavilion(82,28,21,12,13.83,strip)
    for j in sides:
        box(teal,82+18*j,11.76,22,15.76,.63,2.54)
        for i in range(4):
            post(white,82+18*j+3.7*i-5.54,3,21.64,.48,8.7)
        box(steel,82+j*21,12.69,38,8,1.67,14)
    for r in (0,1):
        # Tilted panes alternate at each rib of the skylight.
        n=8
        for i in range(n):
            x=71.5+i*2.625
            z=23+22*r
            a,b=(x,14,z),(x,20.1,34)
            face(glass[(i+2*r)%5],a,b,(x+2.625,20.1,34),(x+2.625,14,z))
            bar(teal,a,b,.19)
            for j in (1,2,3):
                y=14+6.1*j/4
                t=z+(34-z)*j/4
                bar(slate,(x,y,t),(x+2.625,y,t),.13)
        x=92.5
        bar(teal,(x,14,z),(x,20.1,34),.28)
    for x in (71.5,92.5):face(teal,(x,14,23),(x,14,45),(x,20.1,34))
    box(navy,82,20.14,34,22,.35,.48)
    pavilion(-61,50,29,13,9,mist)
    for i in range(10):
        for s in sides:
            u=60+4.43*i
            slab(strip,u,88+12*s,.16,7.7)
            if i<9 and random.random()<.51:
                with place(u+2,88+12*s):car()
    lamp(99,90)
    for j in range(6):tree(-72+j*6,90,random.uniform(4.8,8.1))

for name,make in [('toba',toba),('irago',irago)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    lit.clear()
    random.seed(48)
    make()
    emit('Landing','harbor',False)
    for x,y,z in lit:box(0xffdfa7,x,y,z,.71,.15,.48)
    emit('Lamps','harbor','ise-'+name)
