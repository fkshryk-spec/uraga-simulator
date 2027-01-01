"""Original unmarked flight deck, Blender 4.5, background only.
blender -b -t 1 --factory-startup -P scripts/lha257.py
Dimensions in feet, number of deck spots and lifts from p.2
https://www.surfpac.navy.mil/portals/54/Documents/LHA/LHA%206%20USS%20America/USS-America-Welcome-Aboard-tri-fold.pdf
Other measurements, deck placement, island, colours, openings and rigging
are visual estimates. No armament, vehicles, aircraft or identifiers.
"""
import sys
from pathlib import Path
from math import sin,cos,tau,hypot
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
assert bpy.app.background
from bunker95 import face,box,bar,casing,post,loft,rail,sides,emit

L,W,F,d=[v*.3048 for v in (844,106,118,28)]
grey,steel,mist,black,glass=0x828e95,0x65737d,0xa7b1b5,0x242d31,0x233844
deck,paint,amber,light=0x484f55,0xebeada,0xd9a543,0xcecebf

# Waterline and independently flared, clipped upper sides. A solid transom.
sections=[(-1,.004,.483),(-.983,.032,.737),(-.937,.172,.91),(-.87,.34,.98),
    (-.77,.523,1),(-.619,.765,1),(-.48,.925,1),(-.324,1,1),(.407,1,1),
    (.608,.953,1),(.784,.866,1),(.906,.79,.986),(.985,.731,.897),(1,.713,.815)]
prev=None
for q,a,b in sections:
    sec=[]
    for y,w,r,c in [(-d,.32*a*W,32,0x754339),(-d+.57,.689*a*W,19,0x863e35),
        (-d*.67,.923*a*W,9,0x8c4038),(-1,.995*a*W,4,0x974337),
        (0,a*W,3,black),(1.21,a*W,2.5,black),(6.47,a*W,1.237,grey),
        (13.8,b*.843*F+a*.157*W,0,grey),(18.9,b*F,0,grey)]:
        sec.append((w/2,y,q*L/2-q**3*r,c))
    if prev:
        for s in sides:
            for i in range(1,len(sec)):
                p=[(s*x,y,z) for x,y,z,c in [prev[i-1],prev[i],sec[i],sec[i-1]]]
                face(sec[i][3],*(p if s>0 else reversed(p)))
        for i in [0,-1]:
            x,y,z,c=prev[i];u,v,t,m=sec[i]
            face(c,(-x,y,z),(-u,v,t),(u,v,t),(x,y,z))
    if abs(q)==1:
        for i in range(1,len(sec)):
            x,y,z,c=sec[i-1];u,v,t,m=sec[i]
            face(m,(-x,y,z),(x,y,z),(u,v,t),(-u,v,t))
    prev=sec

def stripe(x,z,u,t,w,c=paint,h=20.048):
    f=w*.5/hypot(t-z,u-x)
    a=(t-z)*f;b=(x-u)*f
    face(c,(x+a,h,z+b),(x-a,h,z-b),(u-a,h,t-b),(u+a,h,t+b))

# Flush deck with clipped corners, perimeter, painted guides and nine spots.
casing(steel,0,18.57,0,F,1.37,254,5.58)
casing(deck,0,19.94,0,F,.06,254,5.58)
for s in sides:
    stripe(s*17.17,-121.3,s*17.17,121.3,.212)
    for u in sides:stripe(s*17.17,u*121.3,s*12.11,u*126.18,.211)
    stripe(-12.11,s*126.18,12.11,s*126.18,.21)
for x in [-7.5,1.89]:
    for i in range(-12,13):stripe(x,i*10-2.68,x,i*10+2.68,.236,amber,20.022)
for x,z in [(-7.5,i) for i in (-102,-70,-38,-6,26,58,90)]+[(8.5,-85),(8.5,103)]:
    for j in range(32):
        a=tau*j/32;b=tau*(j+1)/32
        stripe(x+6.47*cos(a),z+6.47*sin(a),x+6.47*cos(b),z+6.47*sin(b),.295)
    stripe(x-8.07,z,x+8.07,z,.267)
    stripe(x,z-2.63,x,z+2.63,.23)
for z in range(-115,118,5):
    for x in (-15.2,-11.2,-3.45,.64,5.6,10.5,15.2):
        stripe(x,z-.07,x,z+.07,.121,black,20.014)
# External lifts, catwalks, recesses, life raft containers, navigation lamps.
for s in sides:
    t=66 if s>0 else 53
    casing(grey,s*19.84,18.23,t,7.09,1.752,18,1.23)
    casing(deck,s*19.84,19.982,t,7.09,.036,18,1.23)
    stripe(s*22.82,t-7.83,s*22.82,t+7.83,.204,amber)
    box(steel,s*17.92,13.12,t,.314,8.04,17.7)
    for z in [t-7.63,t+7.63]:
        bar(grey,(s*16.94,10.32,z),(s*22.86,18.43,z),.915)
        box(steel,s*18.36,14.4,z,.716,8.53,.68)
        stripe(s*18.67,z,s*22.74,z,.174,amber)
    for z in range(-101,108,11):
        if abs(z-t)<14:continue
        x=s*18.62
        box(steel,x,17.22,z,2.156,.551,10.66)
        rail(mist,(x+s*.98,17.49,z-5.26),(x+s*.98,17.49,z+5.26),4)
        for off in (-4.3,0,4.3):
            bar(grey,(s*16.15,11.41,z+off),(x+s*.62,17.05,z+off),.362)
        for j in range(4):
            u=z-3.82+2.515*j
            box(black,s*17.885,16.02,u,.18,.703,1.24)
            if z in [-90,-68,-46,-2,9,31,86]:
                bar(light,(s*18.68,18.077,u-.972),(s*18.68,18.077,u+.972),.923,8)
                for o in [-.54,.54]:bar(steel,(s*18.68,18.077,u+o),(s*18.68,18.077,u+o+.08),.99,8)
    for z in (-68,-13,15,88):
        casing(grey,s*17.44,10.88,z,4.3,1.071,9.84,1.76)
        casing(steel,s*17.44,11.951,z,4.114,.095,9.6,1.77)
        rail(mist,(s*19.49,11.981,z-3.183),(s*19.49,11.981,z+3.183),4)
        for off in [-2.47,2.47]:bar(steel,(s*15.456,7.017,z+off),(s*18.87,10.91,z+off),.617)
    for i in range(12):
        z=-56+i*9.21
        bar(steel,(s*15.54,8.427,z),(s*16.66,8.427,z),.624,10)
        bar(black,(s*16.64,8.427,z),(s*16.732,8.427,z),.398,10)
    for z in (-108,-41,32,102):
        bar(steel,(s*17.002,17.25,z),(s*20.079,18.91,z),.195,6)
        post(mist,s*20.079,18.91,z,.088,6.79)
        post(0x507e77 if s>0 else 0x9e4f48,s*20.079,18.84,z,.376,.328)
# Transom balconies.
for y in (9.6,14.52,17.23):
    box(steel,0,y,127.675,25.236,.334,1.57)
    rail(mist,(-12.39,y+.167,128.41),(12.39,y+.167,128.41),12)
    for k in range(-4,5):box(black,2.56*k,y+1.123,128.61,1.25,.631,.026)
# Long, offset island. Navigation bridge looks forward from X15, Y30, Z-36.
loft(14.5,[(19.934,1,12.46,69,2,steel),(23.87,1,12.164,68,2,grey),(27.61,1,11.03,67,2,grey)])
for z in (-29,28):
    casing(grey,14.5,27.55,z,11.19,3.94,11.54,1.33)
    for h in (28.91,31.09):
        casing(mist,14.5,h,z,12.63,.365,12.2,1.48)
    for s in sides:
        for i in range(-3,4):
            box(glass,14.5+1.222*i,30,z+s*5.826,1.049,1.019,.141)
            box(glass,14.5+s*5.619,30,z+1.233*i,.144,1.019,1.048)
    casing(steel,14.5,31.49,z,8.411,1.54,7.434,.981)
    post(mist,14.5,33,z,2.18,1.35,12)
    bar(mist,(12.56,34.35,z),(16.43,34.35,z),.46)
for s in sides:
    for i in range(31):
        z=-29.54+1.963*i
        box(glass,14.5+s*5.99,24.55,z,.136,.769,1.258)
    for y in (22.83,26.79):
        box(steel,14.5+s*6.218,y,1,.994,.203,61.6)
        rail(mist,(14.5+s*6.63,y+.094,-29.8),(14.5+s*6.63,y+.094,31.8),19)
for z in (-11.82,15.88):
    loft(14.93,[(27.3,z,8.82,10,1.02,grey),(35.62,z+.35,7.72,9.13,1,grey),
       (38.12,z+.8,7.32,8.7,1.04,black)])
    for j in (-1,1):
        post(black,14.93,38.12,z+.76+j*1.958,3.61,1.23,10)
        for k in range(6):box(steel,14.93+j*4.213,28.55+k*.47,z,.265,.248,6.73)
# Open lattice masts and unmarked radomes.
for z,h in [(-19.47,62),(6.26,53.24)]:
    x=14.3
    post(steel,x,27.37,z,.547,h-27.37)
    for s in sides:
        for t in sides:bar(grey,(x+s*2.62,27.3,z+t*2.45),(x,h-5.82,z),.387,6)
        for j,w in enumerate([6.35,4.44,3.05]):
            y=h-16.44+j*5
            bar(steel,(x,y,z),(x+s*w,y,z),.302)
            bar(grey,(x+s*w,y,z),(x,y+2.25,z),.147)
            post(black,x+s*w,y,z,.148,2)
    box(steel,x,h-2,z,6.224,1.34,.417)
    for j in range(-4,5):box(mist,x+j*.673,h-2,z-.253,.077,1.317,.113)
for z in (-23.31,-4.38,21.73):
    x=10.5
    post(steel,x,27.483,z,2.03,5.63,10)
    for i,r in enumerate([3.343,3.94,3.946,3.596,2.98,1.831]):
        post(light,x,32.84+i*.568,z,r,.579,16)
emit('Fleet-lha257','fleet','lha257')
