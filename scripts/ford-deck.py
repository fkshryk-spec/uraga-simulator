"""Blender 4.5, original unmarked 337.1088 m flattop, no aircraft or armament.
Run with blender -b -t 1 --factory-startup -P scripts/ford-deck.py
Length & flight deck beam from the ship's own Command History:
https://www.airlant.usff.navy.mil/Organization/Aircraft-Carriers/USS-Gerald-R-Ford-CVN-78/Command-History/
Beam from Naval Aviation News Winter 2022, p.37 (class length differs):
https://navalaviationnews.navy.mil/Portals/59/Documents/2022_00Winter.pdf#page=37
Aft island and 3 lifts: https://www.airpac.navy.mil/Portals/53/Documents/DVBrief2025.pdf#page=26
Other shapes, antennae, draft, station spacing and heights are visual estimates.
Local metres, bow -Z, starboard +X. Decals and aircraft are not baked in.
"""
import sys
from pathlib import Path
from math import sin,cos,tau,hypot
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
assert bpy.app.background
from bunker95 import face,box,bar,casing,post,loft,rail,sides,emit

L,W,F=[v*.3048 for v in (1106,134,256)]
grey,steel,mist,black,glass=0x86939d,0x677583,0xa6b2bc,0x202934,0x1d3542
deck,paint,gold,ivory,red=0x484e54,0xe0decf,0xe7b743,0xd6dbdc,0xa93931
Z=L/2

# Flared hull stations taper to the stem at the foot of the flight deck.
stations=[(-.981,.003,.112),(-.936,.077,.343),(-.876,.199,.564),(-.799,.364,.748),
    (-.682,.591,.899),(-.476,.852,1),(-.335,.965,1),(-.227,1,1),(.427,1,1),
    (.611,.932,.986),(.797,.818,.958),(.892,.745,.932),(.946,.674,.88),(.974,.598,.796)]
prev=None
for q,a,b in stations:
    sec=[]
    for y,w,r,c in [(-12,.438*a,34,0x764640),(-10.74,.788*a,22,0x963e33),
        (-6.033,.936*a,11,0x9d4237),(-1,.988*a,8,0x994637),
        (0,a,7,black),(1.251,a,5.77,black),(6.175,.848*a+.172*b,3,grey),
        (12.42,.44*b+.608*a,.41,grey),(15.54,b*1.119,0,grey)]:
        sec.append((w*W/2,y,q*Z-q**3*r,c))
    if prev:
        for s in sides:
            for i in range(1,len(sec)):
                p=[(s*x,y,z) for x,y,z,c in [prev[i-1],prev[i],sec[i],sec[i-1]]]
                face(sec[i][3],*(p if s>0 else reversed(p)))
        for i in (0,-1):
            x,y,z,c=prev[i];u,v,t,m=sec[i]
            face(c,(-x,y,z),(-u,v,t),(u,v,t),(x,y,z))
    if q in (-.981,.974):
        for i in range(1,len(sec)):
            x,y,z,c=sec[i-1];u,v,t,m=sec[i]
            face(m,(-x,y,z),(x,y,z),(u,v,t),(-u,v,t))
    prev=sec

def stripe(x,z,u,t,w,c=paint,h=20.048):
    f=w*.5/hypot(t-z,u-x)
    a=(t-z)*f;b=(x-u)*f
    face(c,(x+a,h,z+b),(x-a,h,z-b),(u-a,h,t-b),(u+a,h,t+b))

# Asymmetric deck with stepped galleries, three distinct deck-edge elevators.
# Stations (z, port, starboard). Millimetric transitions avoid repeated vertices.
P=F-35
stations=[(-Z,14,14),(-152,16,17.2),(-119,21,24.9),(-99,24.72,28.47),
    (-81,30,30.76),(-70,40.688,31.2),(-62,P,31.2),(-61.92,P,35),
    (-39.7,P,35),(-39.62,P,31.2),(-20.5,P,31.2),(-20.42,P,35),
    (2.1,P,35),(2.18,P,31.2),(19,P,31.2),(24,41.74,34.82),
    (64.57,33.42,34.82),(71,32.37,31.57),(97,29.51,31.32),
    (97.08,35.28,31.32),(120.11,35.28,30.21),(120.19,28.74,30.21),
    (139,26.64,26.84),(155,22.41,23.8),(Z,19,22)]
prev=None
for z,l,r in stations:
    sec=[(-l*.835,15.32,z*.983),(-l,18.643,z),(-l,20,z),(r,20,z),(r,18.643,z),(r*.835,15.32,z*.983)]
    if prev:
        for i,c in enumerate((steel,grey,deck,grey,steel,steel)):
            k=(i+1)%len(sec)
            face(c,prev[i],sec[i],sec[k],prev[k])
        for s,k in [(-1,2),(1,3)]:
            x,y,u=prev[k];v,h,t=sec[k]
            u=max(u,-Z+.26);t=min(t,Z-.26)
            stripe(x-s*.691,u,v-s*.691,t,.173,0xb9bfbf,20.026)
            if t-u<3:continue
            rail(mist,(x*.997,18.713,u),(v*.997,18.713,t),1+int((t-u)/3.4))
            for i in range(1+int((t-u)/4.12)):
                f=(i+.5)/(1+int((t-u)/4.12))
                a=x+(v-x)*f;b=u+(t-u)*f
                bar(steel,(a*.784,13.682,b*.977),(a*.986,18.836,b),.452)
                box(mist,a*.994,19.123,b,.267,.416,.541)
    if abs(z)==Z:face(grey,*sec)
    prev=sec

for s,z in [(1,-50.84),(1,-9.16),(-1,108.59)]:
    casing(0x3e474f,s*26.872,19.983,z,16.118,.042,21.671,1.62)
    for t in sides:
        stripe(s*19.01,z+t*10.543,s*33.41,z+t*10.543,.261,black,20.06)
        x=s*33.421;d=z+t*8.76
        bar(grey,(s*20.02,9.482,d),(x,18.56,d),1.164)
        bar(steel,(s*21.57,15.12,d),(x,18.56,d),.661)
    box(black,s*21.701,12.127,z,2.944,6.611,19.117)
    for j in range(6):box(steel,s*23.054,10.07+j*.832,z,.539,.791,18.443)
    stripe(s*19.01,z-10.54,s*19.01,z+10.54,.223,black,20.064)

# Angled strip, contrasting edges, isolated wear marks, deck seams.
def axis(z,offset=0):return -14.5+.153*z+offset
def line(x,z,t,w,c,y):
    stripe(axis(z,x),z,axis(t,x),t,w,c,y)
line(0,-65,164.32,20.34,0x383e43,20.042)
line(0,-65,164.89,.538,gold,20.103)
for s in sides:
    line(s*.47,-65,164,.16,paint,20.11)
    line(s*10.68,-64,164.2,.364,paint,20.083)
    for j in range(53):
        z=-60+j*4
        line(s*12.18,z,z+3.74,.567,paint if j%2 else red,20.107)
    for i in range(8):line(s*(2.47+i*.27),48+3*i,126+3*i,.188,0x2c3236,20.069)
    for i in range(5):line(s*7.67,136+i*5,138+i*5,4.269,paint,20.094)
    for k in range(7):line(s*9.18,33+k*12,37+k*12,1.34,paint,20.094)
    for t in sides:
        x=s*6.873
        stripe(x+t*.5,-159,x*1.745+t*.5,-63,.187,paint,20.066)
    stripe(x,-159,x*1.745,-63,.734,black,20.069)
    line(s*4.684,-61,21,.518,black,20.142)
    line(s*4.964,-61,21,.176,ivory,20.156)
for z in (73,86,99):
    x=axis(z)
    bar(black,(x-13.732,20.224,z+2.1),(x+13.732,20.224,z-2.1),.14,6)
for z in range(-118,145,7):
    for x in (-23,-17,-12,-4,4,12,17,23):
        if z<-103 and abs(x)>19:continue
        stripe(x,z-.091,x,z+.091,.16,black,20.058)
# Outboard galleries and life raft cylinders
for s in sides:
    for z in (-82,-68,-32,9,25,48,69,86,130):
        x=s*21.17
        casing(grey,x,11.684,z,4.722,1.079,11.823,1.24)
        rail(steel,(x+s*2.291,12.76,z-4.62),(x+s*2.291,12.76,z+4.62),5)
        for i in range(4):
            q=z-3.468+i*2.286
            bar(ivory,(x+s*1.482,13.333,q-.906),(x+s*1.482,13.333,q+.906),1.036,8)
            for t in sides:
                b=q+t*.47
                bar(steel,(x+s*1.482,13.333,b),(x+s*1.482,13.333,b+.094),1.094,8)
        for t in sides:bar(steel,(x-s*3,6.43,z+t*3.98),(x+s*1.99,11.666,z+t*3.98),.732)
    for z in (-122,-94,-71,42,82,125):
        x=s*(24 if abs(z)>100 else 29.47)
        bar(steel,(x-s*2.37,16.224,z),(x,19.067,z),.289)
        post(steel,x,19,z,.137,6.073)
for y in (9.372,12.42):
    casing(grey,0,y,162.091,26.46,.597,4.412,.649)
    rail(mist,(-12.568,y+.588,164.212),(12.568,y+.588,164.212),13)
    for j in range(-6,7):box(black,1.862*j,y+1.633,162.074,1.131,.79,.197)

# Compact, strongly faceted island set aft. Base of bridge frontal windows
# begins behind the simulated lookout at x=26, y=37, z=23.
x=26.91
loft(x,[(19.98,44.351,13.12,39.584,2.92,steel),(29.38,44.41,10.481,36.02,2.26,grey),
        (33.58,44.41,10.271,33.197,1.904,steel),(35.582,44.41,10.228,31.985,1.896,grey)])
for s in sides:
    for j in range(12):
        z=30.171+j*2.484
        box(glass,x+s*5.652,27.464,z,.212,.724,1.253)
    for y in (25.377,30.224):
        box(steel,x+s*6.04,y,44.15,1.696,.326,30.085)
        rail(mist,(x+s*6.74,y+.149,29.88),(x+s*6.74,y+.149,58.424),11)

def windowband(z,y,w,l):
    loft(x,[(y-1.257,z,w-.47,l-.88,2.14,grey),(y-.849,z,w,l,2.22,mist),
      (y+.893,z,w+.62,l+.62,2.53,glass),(y+1.352,z,w+1,l+.951,2.48,mist)])
    for s in sides:
        for j in range(9):
            a=x+(w-4.469)*(j/8-.5)
            bar(grey,(a,y-.901,z+s*l/2),(a,y+.982,z+s*(l/2+.343)),.162)
            b=z+(l-4.41)*(j/8-.5)
            bar(grey,(x+s*w/2,y-.901,b),(x+s*(w/2+.343),y+.982,b),.147)
windowband(33.69,37,13.716,19.172)
windowband(53.423,37,12.84,17.715)
windowband(52.753,40.08,11.61,14.841)
casing(steel,x,35.235,43.285,14.143,.593,39.165,2.634)
casing(grey,x,38.18,42.831,10.945,1.64,24.637,1.952)
loft(x,[(39.58,39.074,10.993,13.044,1.873,grey),(45.64,39.06,8.827,11.696,1.632,grey),
        (51.914,39.25,7.218,9.711,1.587,grey),(54.66,39.272,6.91,8.234,1.155,mist)])
for s in sides:
    for y,r in [(43.18,4.921),(49.22,4.084)]:
        box(steel,x+s*r,y,39.25,.432,3.758,5.214)
        box(0x64727b,x+s*(r+.237),y,39.25,.125,3.451,4.746)
    for z in [29.743,57.929]:
        u=x+s*3.78
        h=38.364 if z<40 else 41.216
        post(steel,u,h,z,1.758,1.966)
        for j,w in enumerate([2.942,3.211,3.09,2.441,1.736]):
            post(ivory,u,h+1.614+j*.511,z,w,.519,14)
    bar(steel,(x+s*2.658,54.631,39.4),(x,65.37,39.4),.386)
    for y,w in [(56.39,6.72),(60.492,4.65),(64.59,3.381)]:
        bar(mist,(x,y,39.4),(x+s*w,y,39.4),.287)
        bar(steel,(x+s*w,y,39.4),(x,y+2.476,39.4),.139)
        post(black,x+s*w,y,39.4,.108,1.864)
post(steel,x,54.224,39.4,.673,13.866)
post(black,x,68.09,39.4,.189,3.91)
box(mist,x,67.67,39.4,5.76,.741,.449)
emit('Fleet-usCarrierFord','fleet','usCarrierFord')
