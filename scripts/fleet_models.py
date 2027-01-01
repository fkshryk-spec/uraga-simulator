"""Build ship meshes in Blender 4.5 LTS.
blender -b --factory-startup --python-exit-code 1 -P scripts/fleet_models.py
Append -- roro cable to regenerate just those designs. No network input.
Base lofts in metres are shared with the lightweight display. X is starboard,
Y is height and Z points aft in the following shipyard functions.
"""
from pathlib import Path
from tempfile import TemporaryDirectory
from subprocess import run
from math import sin, cos, tau, ceil, pi
import sys
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

root = Path(__file__).resolve().parents[1]
dest = root / 'assets' / 'fleet'
dest.mkdir(parents=True, exist_ok=True)
white, cream, pearl, grey = 0xededeb, 0xe3d8ba, 0xb8c3c9, 0x81939b
glass, dark, ink, trim = 0x153f51, 0x21323a, 0x21262a, 0x5a7179
rust, gold, safety, rope = 0x883e32, 0xe4ac44, 0xea6b2b, 0xcba473
sides = (-1, 1)
vtx, rgb = [], []

def face(col, *points):
    for i in range(2, len(points)):
        vtx.extend((points[0],points[i-1],points[i]))
        rgb.extend([col]*3)

def box(col, x,y,z,w,h,d):
    l,r=x-w/2,x+w/2
    a,b=y-h/2,y+h/2
    p,q=z-d/2,z+d/2
    ring = [(l,a,p),(l,a,q),(r,a,q),(r,a,p)]
    top = [(X,b,Z) for X,_,Z in ring]
    face(col,*top)
    face(col,*ring[::-1])
    for j in range(4):
        face(col, ring[j-1],ring[j],top[j],top[j-1])

def rod(col, a, b, width, n=5, end=None):
    a,b = Vector(a),Vector(b)
    tangent = (b-a).normalized()
    normal = tangent.orthogonal().normalized()
    side = tangent.cross(normal)
    ring = [normal*cos(i*tau/n)+side*sin(i*tau/n) for i in range(n)]
    u = [a+width*t for t in ring]
    v = [b+(end if end is not None else width)*t for t in ring]
    for i in range(n):
        face(col, u[i-1],u[i],v[i],v[i-1])
    if n>5:
        face(col,*u[::-1])
        face(col,*v)

def stack(x,y,z,r,h,col=white):
    rod(col,(x,y,z),(x,y+h,z),r,9)
    rod(ink,(x,y+h,z),(x,y+h+.15,z),r*.85,9)

def rail(x,y,z,end,col=pearl):
    for h in (.54,1.05):
        box(col,x,y+h,(z+end)/2,.076,.076,end-z)
    n=ceil((end-z)/3.3)
    for i in range(n+1):
        box(col,x,y+.54,z+(end-z)*i/n,.084,1.08,.084)

def drum(x,y,z,w,r,col=gold):
    # Drum axis parallel to X, cheeks standing on a fixed saddle.
    for s in sides:
        a=x+s*w*.5
        box(trim,a,y-.52*r,z,.14*r,1.38*r,1.5*r)
        rod(col,(a-.08*r,y,z),(a+.08*r,y,z),r,12)
        rod(ink,(a-.17*r,y,z),(a+.17*r,y,z),.29*r,7)
    rod(rope,(x-w/2,y,z),(x+w/2,y,z),r*.73,12)
    for j in (-.29,-.145,0,.145,.29):
        rod(0x9e7953,(x+w*j-.03,y,z),(x+w*j+.03,y,z),r*.753,10)

def tender(x,y,z,length):
    # Fully enclosed rescue launch, skeg, two falls and deck saddles.
    s = length/8
    circles=[]
    for dz,r,shade in [(-4,.07,safety),(-3.1,1.13,safety),(-2.2,1.37,0xec842e),
                       (1.9,1.37,0xf28732),(3,1.04,safety),(3.8,.34,rust)]:
        pts=[(x+s*r*cos(i*tau/10),y+s*.93*r*sin(i*tau/10),z+dz*s) for i in range(10)]
        if circles:
            for i in range(10):
                face(rust if i in [7,8,9] else shade,circles[-1][i-1],circles[-1][i],pts[i],pts[i-1])
        else:
            face(safety,*pts[::-1])
        circles.append(pts)
    face(rust,*circles[-1])
    box(safety,x,y+1.13*s,z+.85*s,1.78*s,.86*s,2.23*s)
    box(glass,x,y+1.35*s,z+.85*s,1.82*s,.31*s,2.27*s)
    box(cream,x,y+1.61*s,z+.85*s,1.84*s,.13*s,2.28*s)
    for side in sides:
        X=x+side*1.325*s
        box(cream,X,y,z,.105*s,.12*s,4.61*s)
        Z=z+side*2.35*s
        rod(white,(x-1.5*s*np.sign(x),y-1.82*s,Z),(x,y+1.65*s,Z),.115*s)
        rod(ink,(x,y+1.65*s,Z),(x,y+.84*s,Z),.055*s)
        box(trim,x,y-1.47*s,Z,2.27*s,.48*s,.28*s)

def mast(eye,z,height,w):
    for dy,width in ((3,w),(5,.73*w),(7,.51*w)):
        box(white,0,eye+dy,z,width,.2,.45)
        for s in sides:
            rod(pearl,(s*width*.44,eye+dy,z),(0,eye+dy-1.28,z),.095)
            box(ink,s*width*.47,eye+dy+.22,z,.18,.28,.21)
    for x in (-1.54,1.54):
        rod(white,(x,eye+1.4,z),(.27*x,eye+6,z),.14)
    box(trim,0,eye+5.4,z-1,.48,.9,1.75)
    box(white,0,eye+5.96,z-1.79,4.52,.32,.45)
    rod(ink,(0,height-.33,z),(0,height-.025,z),.18,7)
    for side in sides:
        stack(side*3.45,eye+1.4,z-2,.56,1.03)
        rod(white,(side*3.45,eye+2.52,z-2),(side*3.45,eye+3.38,z-2),.77,10,.51)

def island_ferry():
    mast(23,-26.4,35.5,13.4)
    # Strongly raked wheelhouse, sun visor and two outboard platforms.
    for i in range(-6,7):
        rod(white,(1.47*i,22.19,-35.17),(1.47*i,24.05,-35.73),.093)
    box(pearl,0,24.12,-35.79,20.4,.13,.35)
    for s in sides:
        x=s*11.14
        box(white,x,21.89,-29.62,1.43,.26,7.72)
        rod(pearl,(s*9.59,19.65,-31.2),(x,21.79,-31.2),.16)
        rod(pearl,(s*9.5,19.65,-26.8),(x,21.77,-26.8),.16)
        # Davits, rescue launches and paired capsule rafts at the embarkation deck.
        for d in [-2.13,2.13]:
            rod(pearl,(s*8.55,20.17,-18+d),(s*10.22,22.79,-18+d),.134)
        tender(s*10.21,21.5,-18,6.53)
        for z in (-11,-6,-1,4):
            rod(cream,(s*10.14,20.71,z-1.46),(s*10.14,20.71,z+1.46),.454,9)
            for dz in (-.84,.84):
                rod(trim,(s*10.14,20.71,z+dz),(s*10.14,20.71,z+dz+.096),.47,9)
        for j in range(19):
            box(glass,11.713*s,11.79,-35+4.03*j,.11,1.27,1.74 if j<7 else 3.51)
        for i in range(5):
            box(white,s*11.76,11.91,45.1+2.82*i,.13,1.95,.35)
        rail(s*11.47,13.6,-38.32,46)
        rail(s*10.64,20.24,-33.2,41)
        rail(s*8.6,10.47,-56,-45.2)
        rail(s*10.91,10.34,61.8,68.71)
        # Upper deck intake and exhaust trunks with louvre blades.
        box(white,s*5.07,21.78,36.81,2.64,3.22,8.58)
        box(trim,s*6.43,21.95,36.81,.16,1.86,7.26)
        for i in range(6):
            box(pearl,s*6.54,21.21+.3*i,36.81,.13,.092,7.26)
        stack(s*2.16,29.14,40.25,.81,1.28,ink)
        stack(s*1.55,29.14,37.25,.56,.96,ink)
        drum(s*3.58,11.68,-54.3,2.04,.91,trim)
        drum(s*7.92,11.14,68.25,1.94,.72,grey)
        box(trim,s*8.32,16.12,63.57,3.87,.26,5.62)
        for z in (62.55,64.22):stack(s*8.11,16.25,z,.46,.38)
    # Radio deck, observation lounge and a stair bulkhead.
    box(white,0,21.07,-15.1,12.34,1.7,10.55)
    box(glass,0,22.32,-15.1,12.35,1.07,10.55)
    box(white,0,23,-15.1,12.71,.35,11)
    for s in sides:
        for z in range(-19,-10,2):
            box(pearl,s*6.215,22.32,z,.15,1.23,.14)
    box(white,0,21.16,3.65,5.6,1.95,7.8)
    box(grey,0,22.21,3.65,5.92,.21,8.27)
    for z in range(3,7):box(safety,0,22.39,z,4.22,.17,.36)
    # Cargo derrick, shrouds and small forward island-service containers.
    box(white,0,24.23,-58.9,2.04,2.04,2.12)
    for s in sides:
        rod(ink,(s*.84,24.67,-58.9),(s*3.5,18.14,-42.45),.045)
        rod(trim,(s*.68,23.99,-58.91),(s*3.5,18.25,-42.49),.04)
        rod(white,(s*3.5,10.69,-42.25),(s*3.5,18.35,-42.25),.21)
        for z in range(-52,-45):
            box(pearl,s*5.11,11.95,z,.072,2.55,.08)
        # Both stern-side ramps are folded. No centre stern ramp.
        for i in range(8):
            box(ink,s*11.991,9.89,58.97+i, .018,9.15,.13)
        for y in [5.41,10.88,14.14]:
            box(white,s*11.991,y,62.5,.018,.29,8.17)
        # Enclosed stairways on either side of the hull.
        rod(white,(s*11.71,12.64,-7),(s*11.76,6.4,.8),.65,4)
        rod(trim,(s*11.72,13.41,-7),(s*11.74,7.17,.8),.084,5)

def overnight_ferry():
    # Raked glazing, split wipers, roof visor and open bridge wings.
    box(white,0,25.95,-65.29,20.73,.21,.72)
    box(trim,0,25.82,-65.54,20.69,.08,.14)
    for i in range(-6,6):
        x=(i+.5)*1.62
        rod(ink,(x-.12,25.78,-65.13),(x+.47,24.42,-64.65),.031,4)
        rod(ink,(x+.43,24.83,-64.81),(x+.43,24.14,-64.56),.038,4)
    # Radar platforms, aerials and signal yards on the central A-frame.
    for h in (29,32,35):
        width=13-(h-29)
        for s in sides:
            rod(pearl,(s*width*.46,h,-57),(0,h-1.54,-57),.084)
            box(ink,s*width*.46,h+.25,-57,.23,.39,.29)
        if h>29:
            box(pearl,0,h,-58.3,1.55,.29,3.18)
            box(trim,0,h+.46,-59.21,.94,.69,.92)
            box(white,0,h+1,-59.21,6.24 if h==32 else 4.48,.36,.45)
    rod(ink,(0,39.98,-57),(0,40.48,-57),.27,8)
    for s in sides:
        rod(white,(s*2.32,26.18,-57),(s*.17,35.01,-57),.18,7,.09)
        rod(white,(s*2,26.18,-54.1),(0,32,-57),.12)
        rod(white,(s*8.26,26.16,-58.83),(s*8.26,32.79,-58.83),.074)
        stack(s*5.62,26.16,-56.42,.84,.94,grey)
        rod(white,(s*5.62,27.07,-56.42),(s*5.62,28.54,-56.42),1.08,12,.69)
        for j in range(4):
            z=-62.42+j*2.36
            rod(white,(s*11.49,23.9,z),(s*11.89,25.85,z),.09,4)
        rail(s*13.32,23.26,-63.9,-55.24)
        box(safety if s<0 else 0x339773,s*13.3,24.22,-63.91,.28,.43,.46)
        # Forecastle breakwater, winches, chain runs, fairleads and bitts.
        for (z,x,h),(z1,x1,h1) in zip(FORE_199,FORE_199[1:]):
            a,b=(s*x,h,z),(s*x1,h1,z1)
            face(white,a,b,(s*x1,h1+.93,z1),(s*x,h+.93,z))
            rod(pearl,(s*x,h+.93,z),(s*x1,h1+.93,z1),.093,5)
        drum(s*3.96,14.91,-83.02,2.47,.97,trim)
        rod(ink,(s*3.96,14.91,-83.02),(s*3.19,14.27,-90.08),.16,7)
        box(trim,s*3.19,14.38,-90.08,1.41,.25,1.67)
        for dx in (-.46,.46):
            box(grey,s*3.19+dx,14.62,-90.07,.19,.47,1.44)
        rod(gold,(s*3.19-.63,14.8,-90.38),(s*3.19+.63,14.8,-90.38),.19,8)
        rod(white,(s*1.17,14.12,-87.5),(s*1.17,14.59,-87.5),.44,8)
        rod(grey,(s*1.17,14.59,-87.5),(s*1.17,14.68,-87.5),.48,8)
        box(white,s*.74,18.53,-92,1.53,.123,.16)
        rod(ink,(s*1.43,18.53,-92),(s*1.43,18.91,-92),.093,7)
        for z,x,h in [(-89,5.7,14.34),(-79,9.14,13.8),(-73,10,13.66)]:
            box(grey,s*x,h,z,1.03,.24,2.24)
            for dz in (-.62,.62):stack(s*x,h+.12,z+dz,.32,.78,ink)
        rod(pearl,(s*.14,18.19,-92),(s*3.03,14.43,-90.02),.057,4)
        box(white,s*3.42,13.96,-73.89,3.82,.86,3.32)
        box(trim,s*3.42,14.47,-73.89,3.92,.19,3.43)
        # The balcony dividers sit between the recessed glazed doors.
        rail(s*11.64,19.8,-17.94,30)
        for k in range(16):
            box(white,s*11.06,21.36,-18.34+k*3.08,1.66,3.12,.105)
        for k in range(10):
            box(glass,s*7.14,24.56,-49.71+k*2.54,.14,.93,1.11)
        for z in (-42.6,-31.8):
            # Enclosed launches with twin davits and stepped cabin roofs.
            x=s*8.95
            box(white,x,26.16,z+.8,1.74,.52,2.56)
            box(glass,x,26.42,z+.8,1.77,.32,2.62)
            box(safety,x,26.69,z+.8,1.84,.22,2.67)
            box(cream,s*10.45,24.45,z,.12,.16,6.9)
            for dz in (-3.13,3.13):
                rod(pearl,(s*7.39,23,z+dz),(s*7.78,26.84,z+dz),.146,6)
                rod(white,(s*7.78,26.84,z+dz),(x,27.05,z+dz),.14,6)
                rod(ink,(x,27.04,z+dz),(x,25.74,z+dz),.06)
        for z in (-18,-14,-10,-6,24,28):
            x=s*9.22
            rod(white,(x,23.61,z-1.4),(x,23.61,z+1.4),.51,9)
            for dz in (-.79,.79):
                rod(grey,(x,23.61,z+dz),(x,23.61,z+dz+.12),.54,9)
                box(trim,x,23.15,z+dz,1.34,.31,.16)
        rail(s*10.17,23,-52,49)
        rail(s*12.3,19.8,-61,62)
        rail(s*12.58,16.6,63,75)
        for j in range(7):
            box(pearl,s*8.75,23.69+.29*j,41,.145,.106,9.88)
        for j in range(3):
            z=4+6.3*j
            box(pearl,s*5.4,23.54,z,3.43,1.12,4.53)
            box(white,s*5.4,24.14,z,3.56,.18,4.71)
            for k in range(4):
                box(trim,s*5.4,24.27,z-1.42+k*.9,2.92,.09,.48)
        # Recessed vehicle deck vents and sheltered stern mooring pockets.
        for z in (-25,-16,-7,2,11,20,29,64):
            box(dark,s*13.36,11.98,z,.075,1.04,4.87)
            for dz in (-1.39,0,1.39):
                box(white,s*13.41,11.98,z+dz,.09,1.13,.18)
        # Flush service doors, coamings, inset lights and folding ladders.
        for z in (-20.5,24.5):
            box(trim,s*13.36,8.92,z,.074,4.51,3.77)
            box(white,s*13.398,8.92,z,.065,4.18,3.47)
            for dz in (-.82,.82):
                rod(ink,(s*13.42,10.02,z+dz),(s*13.47,10.02,z+dz),.33,10)
            box(grey,s*13.44,8.92,z,.047,4.17,.105)
            box(gold,s*13.44,6.91,z,.07,.16,3.52)
            for j in range(8):
                box(pearl,s*13.39,7.54+.49*j,z+2.5,.1,.097,.87)
            for dz in (2.1,2.9):
                box(grey,s*13.41,9.25,z+dz,.109,4.3,.09)
        for j in range(5):
            box(white,s*12.46,14.61,87.2+j*1.94,.08,1.53,.19)
        drum(s*7.13,14.25,90,1.97,.78,grey)
        for j in range(4):
            box(pearl,s*9.83,17.84,79.5+j*1.28,4.56,.16,.31)
        for j in range(6):
            box(gold,s*9.72,13.455,84.6+j*2.04,.18,.09,1.14)
        for x in (1.9,5.34):
            box(cream,x*s,13.45,87.1,.12,.08,15.71)
    # Across the stepped terraces and down to the after weather deck.
    for h,z,w in [(23,52.6,7),(19.8,65.6,9),(16.6,78.6,9)]:
        for s in sides:
            for y in (h+.55,h+1.05):box(pearl,s*(w+1.16)/2,y,z,w-1.16,.085,.085)
            for x in range(1,w+1,2):box(pearl,s*x,h+.53,z,.08,1.06,.08)
            for y in (h+.55,h+1.05):
                rod(pearl,(s*w,y,z),(s*(w+3.15),y,z-3.6),.051,4)
        for j in range(14):
            box(grey,0,h-.1-.23*j,z+.31+j*.32,2.35,.21,.36)
        for s in sides:
            rod(white,(s*1.16,h+1,z),(s*1.16,h-2.22,z+4.63),.072)
            box(white,s*1.16,h-2.71,z+4.63,.095,1.06,.095)
    # Stowed vehicle ramps, edge markings, stiffeners and hydraulic rams.
    for j in range(10):
        box(pearl,-4.81+j*1.29,8.31,99.36,.21,9.95,.26)
    for j in range(6):
        box(trim,1,3.94+j*1.75,99.42,12.98,.16,.14)
    for s in sides:
        x=1+s*6.41
        box(gold,x,8.32,99.36,.24,9.94,.28)
        rod(trim,(x,4.2,98.32),(x+s*1.66,12.7,99.21),.16,7)
        rod(grey,(x,4.2,98.32),(x+s*.78,8.16,98.73),.34,7)
        box(gold,13.47,8.37,-39+s*4.24,.05,9.18,.19)
    for j in range(8):
        box(pearl,13.47,8.36,-42.76+j*1.07,.051,9.14,.19)
    for y in (4.16,8.38,12.61):
        box(trim,13.49,y,-39,.02,.21,8.36)

# Inboard edge of forecastle bulwarks on the shared JS loft (Z, half beam, Y).
FORE_199=[(-99.24,.08,15.08),(-97,2.34,14.84),(-93,5.22,14.44),
          (-87,8.49,14.07),(-80,10.71,13.79),(-72,12.09,13.54),(-64,12.82,13.39)]

def freight(cable):
    fore,eye,beam,z = (39,20,9.8,-28) if cable else (55,24,13.5,-45)
    mast(eye,z,31 if cable else 35.5,11 if cable else 15)
    box(white,0,eye+1.47,-fore+6.5,2*beam-1.03,.19,9.21)
    width=beam-2.28
    for i in range(-7,8):
        rod(white,(width*i/7,eye-.74,-fore+1.34),(width*i/7,eye+1.06,-fore+.72),.083,4)
    for s in sides:
        for j in range(5):
            rod(white,(s*(beam-.72),eye-.76,-fore+3+1.67*j),(s*(beam-.4),eye+1.04,-fore+3+1.67*j),.079,4)
        box(pearl,s*(beam-.92),eye-2.1,-fore+6.44,1.65,.34,8.2)
        box(white,s*(beam-1.46),eye-1.52,-fore+3.07,2.32,.9,.26)
        # Slatted grilles, oil drums, anchor handling winches.
        for yy in ([11.6,13.55,16.63] if cable else [18.71,20.54]):
            x=9 if cable and yy<14 else 7.75 if cable else 10.5
            for i in range(11):
                box(glass,s*(x+.012),yy,-fore+4+i*1.88,.085,.85,1.01)
            box(pearl,s*(x+.1),yy+.68,-fore+13.5,.21,.12,19.75)
        drum(s*3.72,11.18 if cable else 12.38,-54 if cable else -74,2.62,.79,trim)
    for x in range(-4,5):
        box(glass,x*1.54,eye-3.38,-fore+(1.97 if cable else -1.03),.85,.86,.088)
    if not cable:
        for s in sides:
            rail(s*12.92,17.4,-52,82)
            tender(s*11.34,19.3,-19,8.4)
            for j in range(12):
                dz=-12+j*8.2
                box(pearl,s*10.85,18.13,dz,2.1,1.48,4.65)
                box(white,s*10.85,19,dz,2.35,.32,4.88)
                box(ink,s*11.93,18.25,dz,.12,.84,4.47)
                for k in [-.22,.05,.32]:
                    box(grey,s*11.99,18.25+k,dz,.13,.083,4.47)
                box(trim,s*13.22,13.83,dz,.14,1.15,4.42)
                for k in [-.27,0,.27]:
                    box(pearl,s*13.31,13.83+k,dz,.12,.11,4.42)
            for j in range(18):
                box(pearl,s*13.22,11.13,-53+j*7.78,.12,6.9,.18)
            for i in range(5):
                box(white,s*(2.17+i*1.43),17.435,24,.14,.058,83)
        for x in (-11.56,-7.6,-2.5,1.41,10.8):
            box(white,x,10.91,84.08,.3,6.6,.25)
        # Stern ramp stowed in three leaves. Fixed hydraulic cylinders and girders.
        for j in range(7):
            box(trim,1.74+j*1.09,13.14,89.69,.31,12.6,.44)
        for j in range(9):
            box(0x53616a,5,7.48+1.47*j,89.89,6.97,.16,.18)
        for x in [1,9]:
            rod(trim,(x,8,87.3),(x,17.94,89.5),.31)
            rod(gold,(x,8,87.3),(x,12.38,88.3),.46)
            box(gold,x,13.1,89,.27,12.56,.45)
        for x in [-1,11.3]:
            box(pearl,x,12.4,86,1.85,9.9,3.78)
        for x in [5.4,7.62]:
            for dz in [52,55,58]:stack(x,26,dz,.88,1.28,trim)
        for i in range(6):
            box(dark,9.58,20.39+i*.53,55,.14,.25,7.84)
            box(gold,13.17,12.29,-68.91+i*1.15,.24,7.27,.36)
        box(white,12.17,12.6,-66,1.56,8.32,7.57)
        for j in range(12):
            box(cream,-11.2+j*1.36,10.92,84.27,.41,5,.5)
    else:
        for s in sides:
            rail(s*9.35,4.6,-17.98,56)
            tender(s*7.74,12.24,-24,8.18)
            box(white,s*8.52,5.03,5,1,.82,41)
            box(gold,s*8.52,5.51,5,1,.15,42)
            box(white,s*7.2,12.1,-13.56,1.54,4.33,5.47)
            rod(gold,(s*6.47,4.6,63),(s*6.47,15,60),.56,8)
            rod(gold,(s*6.47,9,56.78),(s*6.47,10,61.5),.26)
            rod(gold,(s*6.47,13,58.95),(s*6.47,13,60.58),.26)
            box(safety,s*6.44,4.94,54,2.36,.65,2.08)
            drum(s*4.79,6.69,46,3.1,1.84,0xd89036)
            for z0 in (46.5,49.5,52.5):
                box(white,s*8.2,5.3,z0,1.3,1.41,2)
        for z0 in (6,26):
            stack(0,6.01,z0,2.14,.38,trim)
            for i in range(12):
                a=tau*i/12
                rod(white,(2.16*cos(a),6.14,z0+2.16*sin(a)),(6.3*cos(a),6.14,z0+6.3*sin(a)),.11,4)
                rod(gold,(6.41*cos(a),5.97,z0+6.41*sin(a)),(6.41*cos(a+.524),5.97,z0+6.41*sin(a+.524)),.12)
        # Stern sheaves, cable guides, boom, control cab, hook and upper pulley.
        for x in (-2.1,2.1):
            drum(x,5.77,64.57,2.4,1.5,trim)
            for k in range(4):
                box(ink,x,4.82,40.18+k*5.9,1.34,.45,4.64)
                rod(cream,(x-.71,5,39+k*5.9),(x+.71,5,39+k*5.9),.23,7)
        for x in (-1,1):
            rod(ink,(x,14.7,60),(x,10.92,60),.072)
        box(safety,0,10.93,60,2.24,1.01,1.1)
        box(gold,6.6,12.4,38.3,3.46,3.32,3.91)
        box(white,4.57,12.68,37.62,1.57,2.83,2.32)
        box(glass,4.57,13.15,37.62,1.59,1.29,2.37)
        rod(gold,(6.6,13,38),(6.6,17.7,40),.42)
        for x in [6.11,7.09]:
            rod(ink,(x,17.7,40),(x,12.91,22),.068)
        for x in [-7.33,-6.28]:
            stack(x,20.92,-17,.48,1.42,trim)

# Model-specific stations, based on the matching lightweight loft's
# waterline and forecastle profile. These are artwork, not survey points.
# (forward freeboard, parallel-body freeboard, group)
profiles = {
 'roro':(11.5,7.6,'r'), 'cable':(10.5,4.6,'w'),
 'cargo':(11.45,9.3,'c'), 'jpFeeder':(11.45,9.3,'c'), 'container364':(15.85,13.7,'c'),
 'container400':(19.14,16.5,'c'),
 'tanker':(9.2,8,'t'), 'jpTanker':(11.2,8,'t'), 'generalCargo':(11.4,10,'c'),
 'jpCoaster':(13.2,10,'c'), 'jpGrab':(13.2,10,'c'),
 'coastal499':(3.94,2.15,'s'), 'box499':(4.04,2.35,'s'), 'oil499':(3.49,1.83,'s'),
 'cement499':(3.92,2.25,'s'), 'cargoFerry121':(8.97,8.2,'r'),
 'ferry':(7.48,7.2,'p'), 'ferry144':(10.5,9.9,'p'), 'ferry145':(11.2,10.32,'p'),
 'ferry199':(14.3,13.4,'p'), 'ferry224':(12.9,12.2,'p'),
 'passenger':(5.96,5.8,'p'), 'shirahama':(7.48,7.2,'p'), 'jetfoil':(2.52,1.95,'p'),
 'lng':(18.8,15.1,'t'), 'bulk190':(7.34,5.49,'b'), 'cape290':(10,6.5,'b'),
 'vehicleCarrier':(12,12,'r'), 'liner1912':(12.98,11,'h'),
 'pctc':(12,9.5,'r'), 'polarCruise':(7.5,4.7,'r'),
 'escort':(8.55,5.65,'n'), 'escort133':(8.35,5.48,'n'), 'escort161':(9.52,5.8,'n'),
 'escort197':(11.4,11.6,'n'), 'escort248':(11.4,11.6,'n'), 'escort190':(9.6,8.6,'n'),
 'usCarrier':(14.43,13.52,'n'), 'usCruiser':(8.63,7.55,'n'),
 'destroyer129':(5.71,3.02,'n'), 'destroyer118a':(5.71,3.02,'n'), 'destroyer118b':(5.71,3.02,'n'),
 'patrol':(6.83,5.25,'n'), 'patrolSmall':(2.73,2.31,'n'),
 'kurofune':(5.75,4.2,'h'), 'historic132':(7.54,6.04,'h'),
 'utility':(2.61,1.91,'w'), 'tug':(3.61,2.84,'w'), 'fishing':(2.61,1.91,'w'),
 'pleasure':(1.31,1.1,'w')
}

def project_fittings(key,pos):
    # Project the opening and flukes onto the *actual* raked, flared bow.
    # Skip any cutouts with no backing sheet, e.g. a hydrofoil above water.
    tree=BVHTree.FromPolygons(pos.tolist(),np.arange(len(pos)).reshape(-1,3).tolist(),all_triangles=True)
    half=float(pos[:,0].max())
    length=float(pos[:,2].max()-pos[:,2].min())
    high,d,group=profiles[key]
    r=min(high*.125,length*.0095,1.81)
    steel=grey if group=='n' else pearl
    for s in sides:
        def side(y,z,pad):
            p=tree.ray_cast((s*(half+2),y,z),(-s,0,0),half+2)[0]
            if p is None or p.x*s<.055*half: return None
            return (s*(abs(p.x)+pad),y,z)
        def panel(col,y,z,rh,rw,pad=.035,oval=False):
            if oval:
                shape=[(cos(i*tau/10),sin(i*tau/10)) for i in range(10)]
            else:shape=[(1,-1),(1,1),(-1,1),(-1,-1)]
            pts=[side(y+a*rh,z+b*rw,pad) for a,b in shape]
            if None in pts or max(p[0] for p in pts)-min(p[0] for p in pts)>max(.4,2.3*rw):return False
            face(col,*(pts if s>0 else pts[::-1]))
            return True
        def eye(y,z,f):
            if panel(steel,y,z,f*.285,f*.72,.024,True):
                panel(ink,y,z,f*.19,f*.59,.049,True)
        if key not in ('lng','kurofune','historic132','pleasure','tug'):
            z=-length*(.411 if key=='usCarrier' else .448)
            h=high*.733
            if panel(trim,h,z,.55*r,.77*r,.05,True):
                panel(ink,h,z,.42*r,.599*r,.085,True)
                def p(a,b):return side(h+a*r,z+b*r,r*.21)
                for a,b in [((.25,-.12),(-.91,.16)),((-.93,-.51),(-.93,.78)),
                            ((-.94,.69),(-.45,.88)),((-.93,-.43),(-.43,-.65))]:
                    start,end=p(*a),p(*b)
                    if start and end: rod(0x383c3c,start,end,r*.165,6)
                for k in sides:
                    pts=[p(-.87,.14+k*.47),p(-.53,.14+k*.99),p(-.23,.14+k*.65)]
                    if None not in pts:face(trim,*pts)
        for t in [.396,.369,-.38,-.355]:
            if key=='cargoFerry121' and t>0 and s==1:continue
            eye(d*.832,length*t,min(.99,.59*r))
        # Rectangular extraction grilles let the closed-in vehicle deck read
        # as a distinct volume even when the visitor is at water level.
        if group in ('p','r') and d>3:
            for f in (-.269,-.233,.197,.233,.269):
                z=f*length
                if panel(trim,d*.748,z,.074*d,.012*length,.047):
                    for dy in (-1,0,1):
                        panel(ink,d*(.748+dy*.045),z,.012*d,.0105*length,.082)
        if group in ('c','b','s','t','w') and length>30:
            # Recessed side ladder. Protect the original beam by limiting
            # projections along the parallel mid-body.
            sz=.137*length
            panel(trim,d*.61,sz+.2,.287*d,.44,.04)
            for t in range(max(3,round(d*1.12))):
                panel(cream,.342*d+t*.477,sz+.2,.042,.264,.07)
            for t in (-.2,.2):
                h=d*.51
                eye(h,sz+t*5.64,min(.61,.5*r))
        if group=='h':
            for t in range(6):
                eye(d*.91,length*(.293+t*.011),r*.52)
        if group=='n':
            for t in range(4):
                eye(d*.792,length*(.247+t*.019),r*.57)
        # A thin side wash beneath each drain, never over the bridge.
        if group in ('n','c','r','s','p','b','t') and d>3.5:
            for f in (-.286,-.18,.11,.31):
                z=f*length
                eye(d*.89,z,r*.37)
                panel(trim,d*.808,z,.046*d,.047*r,.034)

def exporter():
    iron=0x3c505c
    # Vertical stiffeners and safety edge on a folded quarter ramp.
    for i in range(10):
        box(cream,1.4+i*1.29,14.65,99.89,.21,22.7,.12)
    for i in range(7):
        box(grey,7.2,4.0+i*3.51,99.87,12.47,.16,.09)
    for s in sides:
        x=s*18.4
        rail(x,29.36,-66,90)
        for k in range(9):
            z=-36+k*13.6
            for h in (31.27,31.63,31.94):
                box(pearl,s*16.28,h,z,.13,.1,4.9)
            for dz in (-1.3,1.3):
                box(dark,s*18.993,26.6,z+dz,.026,.84,2.1)
            box(iron,s*18.991,6.1,z,.045,.64,3.9)
            for dz in (-1,0,1):
                box(pearl,s*18.998,6.1,z+dz,.034,.66,.14)
        for z in [-38.6,-46.5]:
            box(white,s*11.5,31.43,z,1.17,4.2,.39)
            rod(pearl,(s*11.5,33.5,z),(s*14.1,33.5,z),.21)
            rod(ink,(s*14,33.45,z),(s*14,30,z),.08)
        for k in range(9):
            box(glass,s*15.51,31,-62+k*2,.08,1,1.22)
        for k in range(7):
            box(white,s*18.98,5.1+k*1.47,19,.036,.17,9.85)
        for z in [-15,6,30,76]:
            box(pearl,s*7,29.88,z,5,1,6)
            for dz in [-2,-1,0,1,2]:
                box(grey,s*7,30.39,z+dz,4.58,.09,.43)
        for i in range(9):
            box(pearl,s*(.3+i*1.99),34.58,-63.54,.14,2.35,1.36)
        rod(grey,(s*3.7,29.4,72),(0,45,72),.19)
        drum(s*6,30.2,87,2.9,.8)
        # Starboard midship shell door, quarter ramp chains and guide tracks.
        rod(ink,(7.2+s*6,27,99.37),(7.2+s*6,10,99.62),.105)
        box(iron,s*10,34.56,-64.29,.2,.2,.28)
    for i in range(4):
        stack(-9+i*2,40,57,.72,1.31,iron)
    for i in range(9):
        box(grey,-6,32.2+i*.61,63.9,7.5,.18,.41)
    mast(36.4,-57,7,8.5)

def expedition():
    iron=0x3c505c
    for s in sides:
        for n in range(4):
            y,w,l,z=7.5+n*3.05,17.4-n*.48,89-n*6,3-n*1.4
            rail(s*(w*.5-.12),y+3.05,z-l*.5+3,z+l*.5-3)
            for j in range(34):
                zz=z+(l-6.5)*(j/33-.5)
                box(cream,s*w/2,y+1.48,zz,.21,1.87,.24)
            for j in range(7):
                box(white,(j-3)*1.45,y+1.5,z+l/2,.13,2,.16)
        for zz in [2,12,22]:
            for dz in [-3,3]:
                box(pearl,s*8.7,11.22,zz+dz,.35,3.7,.24)
            box(iron,s*8.99,10.42,zz,.12,.38,4.4)
        for j in range(19):
            box(ink,s*9,5.6,-29+3.9*j,.07,.62,.68)
        rod(white,(s*4,19.7,-9),(s*4,22.1,-9),1.19,12)
        rod(white,(s*4,22.1,-9),(s*4,23.4,-9),1.19,12,.41)
        for j in range(11):
            box(white,(j-5)*1.44,21.55,-32,.13,2.16,1.22)
        for z in [2,9]:
            box(pearl,s*4,20,z,4.3,.65,4.6)
            box(white,s*4,20.38,z,4.5,.2,4.7)
    mast(23.25,-26,7,5.5)

def outfit(key,pos):
    if key in ('transport80','transport120'):
        # Cleats, vent louvres and radar brackets on the two transports.
        large=key=='transport120'
        bf,roof,beam=(17,17.7,10.36) if large else (10,16.6,7.36)
        for s in sides:
            for z in (bf+3,bf+6,bf+17):
                for i in range(6):
                    box(trim,s*beam,roof-3.3-i*.142,z,.055,.06,1.16)
            for x,z,y in ((6.1,-40,13.8),(10,41,6.6)) if large else ((6.11,-27,11.2),(7,35,5.9)):
                for dz in (-.47,.47):
                    rod(trim,(s*x,y,z+dz),(s*x,y+.48,z+dz),.166)
                    rod(grey,(s*x,y+.48,z+dz),(s*x,y+.55,z+dz),.224)
            rod(grey,(s*1.66,roof+1.17,bf+3.14),(s*1.66,roof+3.33,bf+3.14),.054)
        return
    if key=='izu118':
        # Near model: lashing rails, hatch ribs, cargo blocks, rescue craft
        # and promenade furniture. No operator marks or copied hull artwork.
        for s in sides:
            for z in (6.93,10.47):
                rod(white,(s*4.98,12.11,z),(s*5.52,14.01,z),.1)
                rod(white,(s*5.52,14.01,z),(s*6.43,14.65,z),.1)
                rod(dark,(s*6.43,14.54,z),(s*6.43,14.26,z),.115)
            for z in (4.8,14.1,26.5,38.1):
                for i in range(16):
                    def rim(j):
                        a=tau*j/16
                        return (s*7.84,9.95+.36*sin(a),z+.36*cos(a))
                    rod(white if i%4==0 else safety,rim(i),rim(i+1),.066)
            for x in (1.84,4.55):
                for z in (36,39.1,42.2):
                    box(trim,s*x,12.42,z,.74,.11,2.62)
                    for dz in (-1,1):
                        box(white,s*x,12.2,z+dz,.58,.36,.11)
            for z in (-43.9,-43.34):
                rod(trim,(s*4.75,20.38,z),(s*4.75,21.88,z),.05)
                rod(trim,(s*4.75,20.35,z),(s*3.71,20.35,z),.12)
            for i in range(16):
                box(white,s*5.54,8.48,-39.31+.77*i,.07,2.2,.085)
            for j in range(8):
                box(trim,s*3.4,17+.34*j,26.55,.08,.109,4.52)
            for x in (1.52,4.37):
                rod(white,(s*x,15.02,-20.34),(s*x,15.96,-20.34),.18)
                rod(white,(s*x,15.93,-20.34),(s*x,15.93,-21.2),.29,10)
                rod(glass,(s*x,15.93,-21.2),(s*x,15.93,-21.24),.228,10)
        return
    if key=='ferry73':
        sys.dont_write_bytecode=True
        sys.path.insert(0, str(root / 'scripts'))
        from ise_ferry import equip
        equip(box, rod, rail, drum, face)
        return
    if key=='cruise230':
        # Stepped promenade decks, recessed cabins and open balcony ends.
        for side in sides:
            for i,end in enumerate([108,105,102,98,92,85,76,65]):
                y=14.05+i*3.02
                front=-83+i*1.24
                if i>0:
                    for j in range(int((end-front-9)/3.68)+1):
                        z=front+4.5+j*3.68
                        box(white,side*13.12,y+1.29,z,1.67,2.51,.075)
                        box(pearl,side*12.49,y+1.51,z+1.13,.14,2.35,.08)
                rail(side*14.04,y+.35,front+4,end-4)
            for z in (-74,-70,-66,25,29,33,64,68,72):
                box(ink,side*14.91,11.1,z,.055,1.25,2.03)
                box(pearl,side*14.95,10.51,z,.17,.07,2.17)
            for i in range(5):
                z=-52+15.3*i
                tender(side*13.36,15.88,z,10.25)
                for dz in (-4.87,4.87):
                    rod(white,(side*12.7,17.4,z+dz),(side*14.61,17.7,z+dz),.16)
            for z in (-53,-35,24,59):
                stack(side*6.6,38,z,1.33,1.24)
                for j in range(5):
                    stack(side*6.6,39+j*.54,z,1.85*(1-((j-1.58)/4)**2),.55,white)
            for z in (-64,-59,-53):
                rod(white,(side*3.3,38.06,z),(0,45.6,-59),.16)
            for z in (36,39,42):
                stack(side*1.85,45.6,z,.85,1.6,ink)
            for j in range(15):
                box(white,side*(j+.31)*.88,30.48,-82.27,.093,1.97,.64)
        for j in range(3):
            box(pearl,0,43+2*j,-59,10-2*j,.22,1.4)
            box(white,0,43.62+2*j,-59,7-1.2*j,.49,.39)
        box(white,0,38.27,-6,9,.55,21)
        box(0x44b1c2,0,38.55,-6,8,.12,20)
        for i in range(10):
            for side in sides:
                box(0x365d74,side*7.55,38.29,-15+i*2,2,.2,1.06)
        return
    if key=='oceanYacht':
        for s in sides:
            for z in (-2.4,1.7):
                rod(grey,(s*1.88,1.22,z),(s*1.7,7,-1),.024)
                rod(grey,(s*1.7,7,-1),(s*1.7,12,-1),.024)
                rod(grey,(s*1.7,12,-1),(0,17.79,-1),.024)
            for j in range(8):
                x,z=s*1.8,-3+j*1.3
                rod(pearl,(x,1.2,z),(x,1.99,z),.028)
                if j:rod(pearl,(x,1.97,z-1.3),(x,1.97,z),.018)
            box(cream,s*1.15,1.39,4.64,.69,.43,2.75)
        for z in (-.53,.61,1.75,2.89,4.03,5):
            rod(cream,(0,3,z),(0,3,z+.08),.26,8)
        return
    if key=='pctc':exporter()
    if key=='polarCruise':expedition()
    if key=='ferry145':
        island_ferry()
    if key=='ferry199':
        overnight_ferry()
    if key in ('roro','cable'):
        freight(key=='cable')
    project_fittings(key,pos)
    if key=='container400':
        # 24 rows, with exposed reefer services, lashing platforms and
        # diagonal bracing only at the outer edges of the central bays.
        for s in sides:
            for j in range(12):
                z=-45+13.15*(j+.5)
                x=s*29.93
                for tier in range(1,4):
                    y=17.8+2.64*tier
                    box(grey,s*29.12,y,z,1.98,.15,.73)
                    rod(pearl,(x,y-2.64,z),(x,y+.88,z),.075)
                    rod(trim,(x,y-2.64,z),(s*28.23,y,z),.073)
                    box(gold,x,y+.88,z,.11,.11,.75)
            for k in (0,.19):
                rod(gold if k else grey,(s*(30.32-k),16.81,-80),(s*(30.32-k),16.81,114),.075)
            # Separate forecastle and stern mooring stations.
            for x in (4,10):
                drum(s*x,20.41,-177,2.5,.97,trim)
                drum(s*x,17.8,196,2.5,.97,trim)
            for z in (-185,194.4):
                box(trim,s*8,19.39 if z<0 else 16.75,z,2.38,.4,1.15)
                for j in (-.64,.64):stack(s*8+j,19.48 if z<0 else 16.93,z,.34,.73,ink)
    if key in ('cargo','jpFeeder','container364'):
        large=key=='container364'
        d=13.7 if large else 9.3
        # Bundles of reefer-service pipes and liferaft containers.
        x=24.78 if large else 15.61
        for s in sides:
            bottom,top=(-76,91) if large else (-39,48)
            for k in [0,.26]:
                rod(trim if k else gold,(s*(x-k),d+.32,bottom),(s*(x-k),d+.32,top),.125,6)
            for z in range(bottom,top,7):
                box(grey,s*(x-.19),d+.175,z,.58,.35,.19)
            drum(s*(10 if large else 5.8),d+1.05,167 if large else 92.9,2.05,.76,trim)
    if key in ('tanker','generalCargo','jpTanker','jpGrab','jpCoaster'):
        d=8 if key in ('tanker','jpTanker') else 10
        for s in sides:
            if key in ('tanker','generalCargo'):
                rail(s*14.25,d,-53,58)
                for y in [d+4,d+7.35,d+10.7]:
                    box(pearl,s*9.72,y+.64,62,.66,.13,21.46)
                    for i in range(9):
                        box(glass,s*9.57,y,53.24+i*2.23,.13,.79,1.19)
                box(white,s*10.54,d+8.07,66,2.56,.89,4.3)
                for j in (range(-5,6) if s==1 else []):
                    box(white,j*2.15,d+16.55,50.87,.18,2.27,.21)
                drum(s*5.6,d+1.29,84,3.45,1.17,trim)
                for i in range(5):
                    box(dark,s*4.52,d+13+i*.96,76.5,.225,.49,6.7)
            if key in ('tanker','jpTanker'):
                for x,shade in ((11.97,grey),(12.46,cream),(12.89,trim)):
                    rod(shade,(s*x,d+.69,-52),(s*x,d+.69,43),.204,7)
                for z in range(-52,44,5):
                    box(trim,s*12.47,d+.237,z,1.43,.475,.2)
                for z in [-55,-35,-19,3,19,35]:
                    stack(s*10.8,d+.73,z,.65,1.22,0xbc784d)
        if key in ('tanker','generalCargo'):
            for x in [-2.45,0,2.45]:
                stack(x,d+21.71,76.61,.93,1.09,trim)
    if key in ('bulk190','cape290'):
        cape=key=='cape290'
        centers=range(-105,80,23) if cape else [-65,-38,-11,16,43]
        d=6.5 if cape else 5.492
        for s in sides:
            x=20.41 if cape else 14
            for z in centers:
                if z<-90:x=17.52
                elif z<-60 and not cape:x=12.24
                else:x=20.41 if cape else 14
                box(grey,s*x,d+.18,z,1.42,.36,1.79)
                stack(s*x,d+.34,z,.55,.56,cream)
                for i in [-2,-1,0,1,2]:
                    dx=13.9 if cape else 9.94
                    if z==centers[0]:dx=11.13 if cape else 8.96
                    box(gold,s*dx,d+1.8,z+i*3.59,.22,.59,.29)
    if key in ('passenger','shirahama','ferry'):
        for s in sides:
            if key=='passenger':
                for i in range(27):
                    box(white,s*8.92,10.38,-30+i*2.54,.12,5,.19)
                box(white,s*8.93,10.18,3,.13,.41,67.9)
            else:
                for dz in [-19.41,-15.27,19.44,23.59]:
                    box(white,s*8.92,9.1,dz,.11,1.56,.23)
    if key in ('ferry144','ferry224','vehicleCarrier'):
        h=18.9 if key=='ferry144' else 24.2 if key=='ferry224' else 24.1
        for s in sides:
            for i in range(4):
                dz=(-7 if key=='vehicleCarrier' else -22)+i*4.27
                box(pearl,s*4.79,h+.41,dz,1.53,.82,2.96)
                box(white,s*4.79,h+.87,dz,1.82,.18,3.17)
                box(trim,s*5.565,h+.43,dz,.11,.46,2.7)
    if key=='usCarrier':
        # Aft walkway and transom, deep bays and a second recessed gallery.
        box(trim,0,4.96,158.55,30.2,1.06,1.11)
        box(grey,0,5.55,159.04,31.35,.28,2.62)
        box(dark,0,13.53,159.5,31.9,3.33,3.22)
        box(trim,0,11.68,160.5,33.2,.4,4.8)
        box(grey,0,15.42,161.77,34,.49,5.76)
        box(trim,0,15.89,164.45,34,.43,.34)
        for x in range(-15,16,3):
            box(grey,x,13.55,161.63,.28,3.39,1.63)
            box(trim,x,14.94,162,.59,.25,1.2)
            rod(pearl,(x,11.91,162.72),(x,12.85,162.72),.05)
            if abs(x)<14:
                rod(trim,(x,5.3,158.23),(x,7.94,161.11),.15,4)
                rod(grey,(x,15.42,163.73),(x,18.69,166.13),.135,4)
        for y in (12.43,12.86):
            rod(pearl,(-15,y,162.72),(15,y,162.72),.048)
        for s in sides:
            for i in range(4):
                box(trim,s*(4.6+i*2.92),13.4,161.3,1.8,1.32,.14)
                for j in range(4):box(grey,s*(4.6+i*2.92),12.95+j*.29,161.4,1.77,.105,.15)
            for x in (5,12):
                box(ink,x*s,6.84,159.32,2.4,1.1,.16)
                for i in (-1,1):
                    rod(grey,(x*s+i*.94,6.29,159.47),(x*s+i*.94,7.38,159.47),.11)
            for i in range(7):
                z=136+3*i
                x=s*(24.86-.265*(z-136))
                rod(trim,(s*(19.4-.08*(z-136)),10,z),(x,18.51,z),.27,4)
                rod(grey,(s*(19.4-.08*(z-136)),14.3,z),(x,18.51,z),.165,4)
    if key=='cargoFerry121':
        for x,z in [(-4.21,2),(-4.21,16),(-1.4,4),(4.21,7)]:
            for s in sides:
                for i in range(8):
                    box(pearl,x+s*1.23,10.55,z-5.6+i*1.59,.03,2.76,.05)
                box(trim,x+s*1.076,10.55,z+6.05,.09,2.76,.11)
                box(gold,x+s*.57,10.55,z+6.05,.07,2.71,.08)
    if key in ('utility','fishing'):
        for s in sides:
            rail(s*2.51,1.72,3.6,10.2)
        if key=='fishing':drum(0,2.58,8,2.71,.83,trim)
        else:
            for s in sides:box(gold,s*1.05,2.32,6.65,1.8,1.14,2.1)
    if key=='tug':
        for x in [-2.73,2.73]:
            for z in [10,11.12]:stack(x,2.55,z,.26,.73,trim)


def write(path):
    key=path.stem
    bpy.ops.wm.read_factory_settings(use_empty=True)
    vtx.clear()
    rgb.clear()
    pos,norm,col=np.fromfile(path,dtype='<f4').reshape(3,-1,3)
    bounds=np.abs(pos).max(axis=0)
    outfit(key,pos)
    if vtx:
        ex=np.array(vtx,dtype=np.float32)
        tris=ex.reshape(-1,3,3)
        n=np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0])
        n/=np.maximum(1.e-10,np.linalg.norm(n,axis=1,keepdims=True))
        c=((np.array(rgb,dtype=np.int64)[:,None]>>[16,8,0]) & 255)/255
        pos=np.concatenate([pos,ex])
        norm=np.concatenate([norm,n.repeat(3,axis=0)])
        col=np.concatenate([col,np.power((c+.055)/1.055,2.4)])
        # Leave room for the outer lip of grilles and hull openings without
        # exceeding the original beam. Do not clamp layered surfaces together.
        pos[:,0]*=min(1.,bounds[0]/np.abs(pos[:,0]).max())
        assert pos[:,1].max()<=bounds[1]+.001 and np.abs(pos[:,2]).max()<=bounds[2]+.001, key
    pos=pos[:,[0,2,1]].copy()
    pos[:,1]*=-1
    norm=norm[:,[0,2,1]].copy()
    norm[:,1]*=-1
    tris=pos.reshape(-1,3,3)
    keep=np.linalg.norm(np.cross(tris[:,1]-tris[:,0],tris[:,2]-tris[:,0]),axis=1)>1.e-8
    keep=keep.repeat(3)
    pos,norm,col=pos[keep],norm[keep],col[keep]
    # Split colour and normal seams. Shared coplanar corners use one ambient
    # sample, keeping the two triangles forming a steel plate consistent.
    data=np.column_stack([pos,np.round(norm,5),np.round(col,5)])
    _,idx,indices=np.unique(data,axis=0,return_index=True,return_inverse=True)
    pos,norm,col=pos[idx],norm[idx],col[idx]
    lower,upper=pos.min(0),pos.max(0)
    faces=indices.reshape(-1,3)
    _,which=np.unique(np.sort(faces,axis=1),axis=0,return_index=True)
    faces=faces[np.sort(which)].tolist()
    mesh=bpy.data.meshes.new(key+'-shell')
    mesh.from_pydata(pos.tolist(),[],faces)
    mesh.validate(verbose=True)
    mesh.update()
    mesh.shade_smooth()
    mesh.normals_split_custom_set_from_vertices(norm.tolist())
    tree=BVHTree.FromPolygons(pos.tolist(),faces,all_triangles=True)
    # Short-range ambient occlusion, independent of the in-game sun azimuth.
    # Limit darkening of near-white superstructure and avoid flattening glazing.
    reach=min(3.7,.8+.012*(upper[1]-lower[1]))
    dirs=[Vector(p).normalized() for p in [(1,.6,.5),(-1,-.6,.5),(-.6,1,.75),(.6,-1,.75),(.1,.1,1)]]
    for i,(p,n) in enumerate(zip(pos,norm)):
        if p[2]<-.3:continue
        n=Vector(n)
        start=Vector(p)+n*.035
        acc=weight=0
        for ray in dirs:
            f=n.dot(ray)
            if f<.07:continue
            weight+=f
            d=tree.ray_cast(start,ray,reach)[3]
            if d is not None:acc+=f*(1-d/reach)
        if weight>.1:
            col[i]*=1-round(7*acc/weight)*.052
    # Quantised vertex paint and custom normals travel together in one mesh.
    colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    colors.data.foreach_set('color',np.column_stack([col,np.ones(len(col))]).astype('f').ravel())
    obj=bpy.data.objects.new('Fleet-'+key,mesh)
    bpy.context.collection.objects.link(obj)
    bpy.ops.export_scene.gltf(filepath=str(dest/(key+'.glb')),export_format='GLB',
        export_yup=True,export_texcoords=False,export_normals=True,
        export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print(key, len(faces), 'triangles', lower,upper, flush=True)


with TemporaryDirectory(prefix='fleet-build-') as folder:
    keys=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    run(['node',str(root/'scripts'/'fleet-reference.mjs'),folder,*keys],check=True,cwd=root)
    for path in sorted(Path(folder).glob('*.bin')):
        write(path)
