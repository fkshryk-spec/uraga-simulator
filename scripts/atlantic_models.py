"""Procedural, unbranded harbour fittings. Blender 4.5, metres. Sea is -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/atlantic_models.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'atlantic.glb'
v, faces, tint = [], [], []
steel, tyre, white, shade, glass, yellow = 0x4e6471, 0x23333c, 0xf1efe3, 0x98a8ae, 0x254756, 0xf0b23f
paint, rust, blue = 0x468caa, 0xa84c36, 0x355b78
mat = bpy.data.materials.new('Harbour')


def extrusion(c, a, b, w, d, n=4):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    ex = axis.cross(Vector((0, 0, 1)) if abs(axis.z)<.92 else Vector((0, 1, 0))).normalized()
    ey = axis.cross(ex)
    contour = [(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(i*tau/n),sin(i*tau/n)) for i in range(n)]
    start = len(v)
    for p in a,b:
        for x,y in contour:
            pt = p+ex*(x*w*.5)+ey*(y*d*.5)
            v.append((pt.x,-pt.z,pt.y))
    faces.append(tuple(range(start+n-1,start-1,-1)))
    faces.append(tuple(range(start+n,start+2*n)))
    for i in range(n):
        j=start+i
        k=start+(i+1)%n
        faces.append((j,k,k+n,j+n))
    tint.extend([c]*(2+n))


def box(c,x,y,z,w,h,d):
    extrusion(c,(x,y-h/2,z),(x,y+h/2,z),w,d)


def bar(c,a,b,d,n=4):
    extrusion(c,a,b,d,d,n)


def emit(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    cols=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,tint):
        fac=.87+.13*f.normal.z
        rgb=tuple(round(((c>>s)&255)*fac)/255 for s in (16,8,0))+(1,)
        for i in f.loop_indices:
            cols.data[i].color_srgb=rgb
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    print(name,sum(len(f)-2 for f in faces),'triangles')
    v.clear()
    faces.clear()
    tint.clear()


# Quayside gantry with separate rails, trussed boom and travelling spreader.
for x in -7,7:
    for z in 4,20:
        box(steel,x,1,z,3.1,1.8,5.4)
        for zz in (z-1.6,z+1.6):
            bar(tyre,(x-1.56,1,zz),(x+1.56,1,zz),1.85,8)
        bar(paint,(x,1,z),(x*.73,31,11+(z-12)*.72),1.62)
        bar(shade,(x,12,z),(x*.74,22,11-(z-12)*.72),.65)
        box(yellow,x,2.3,z,2.4,.65,3.5)
    box(paint,x*.73,39,9,1.28,24,1.55)
    for level in (30,33.3):
        box(paint,x*.73,level,-6,1.05,.84,79)
    for j in range(17):
        a=-45+4.6*j
        bar(white,(x*.73,30 if j%2 else 33.3,a),(x*.73,33.3 if j%2 else 30,a+4.6),.3)
    for end in (-43,-21,30):
        bar(steel,(x*.73,51,9),(x*.73,33.6,end),.17)
for z in range(-44,34,7):
    box(paint,0,30,z,11.1,.9,.96)
for z in (4,20):
    box(paint,0,12,z,14.7,1.38,1.22)
box(white,0,35,23,12,5,15)
box(blue,0,37.7,23,12.3,.5,15.3)
box(glass,0,35.2,15.43,10,1.6,.25)
box(white,0,51,9,12,1.5,2.1)
box(yellow,0,29,1,13,.94,4)
for x in -5,5:
    for z in (0,2):
        bar(tyre,(x,28.54,z),(x,13,z),.085)
box(yellow,0,12.5,1,12.4,.9,2.6)
box(white,-4,27.4,-.45,2.8,2.85,3.35)
box(glass,-4,27.26,-.92,2.91,1.57,2.55)
emit('QuayGantry')

# Paired articulated arms and a shared pipe rack for energy terminals.
for x in -4,4:
    box(steel,x,.5,0,3,1,3)
    bar(white,(x,.9,0),(x,8,0),1.22,12)
    bar(shade,(x,8,0),(x,19,3),1,10)
    bar(white,(x,19,3),(x,9,-3),.78,10)
    bar(yellow,(x,9,-3),(x,7,-3),1.1,10)
    for y,z in [(8,0),(19,3),(9,-3)]:
        bar(paint,(x-1,y,z),(x+1,y,z),1.63,10)
    bar(steel,(x-1,8,0),(x-1,19,3),.34)
    bar(steel,(x-1,19,3),(x-1,9,-3),.26)
    bar(steel,(x,12,1),(x,9,5),.39)
    box(rust,x,9,5,2,2,2)
for y in [1,1.75,2.5]:
    bar(shade,(-13,y,3),(13,y,3),.54,8)
box(steel,0,5,0,14,.23,4)
for x in range(-6,7,3):
    for z in -2,2:
        box(yellow,x,5.55,z,.09,1.17,.09)
for z in -2,2:
    box(yellow,0,6.1,z,14,.1,.1)
emit('TransferArms')

# Repeatable rim rail and roof walk. Diameter 26 m at nominal scale.
for i in range(36):
    a=i*tau/36
    b=(i+1)*tau/36
    x,z=12.58*cos(a),12.58*sin(a)
    bar(steel,(x,0,z),(x,1.12,z),.08)
    bar(yellow,(x,1.12,z),(12.58*cos(b),1.12,12.58*sin(b)),.1)
box(steel,0,.14,0,1.56,.25,25.5)
for x in [-.72,.72]:
    box(shade,x,.8,0,.08,.08,25.5)
    box(steel,x,-9,-13.46,.12,18,.1)
for i in range(25):
    box(yellow,0,-.70*i,-13.51,1.5,.09,.14)
bar(white,(3.7,0,1.6),(3.7,1.12,1.6),2.16,12)
emit('TankCrown')

# Covered passenger access with columns, glazing and trussed eaves.
box(shade,0,5.9,0,42,.55,4.6)
box(glass,0,7.65,0,41.8,3.1,3.68)
for z in -2,2:
    box(white,0,9.34,z,42,.35,.24)
    for x in range(-20,21,2):
        box(white,x,7.7,z,.13,3.24,.13)
        if not x%10:
            box(white,x,3,z,.51,6,.51)
            box(steel,x,.35,z,.86,.7,.8)
    for x in range(-20,20,4):
        bar(shade,(x,6.1,z),(x+4,9.3,z),.1)
for sign in [-1,1]:
    extrusion(white,(-21,9.6,sign*1.44),(21,9.6,sign*1.44),.3,3)
    box(paint,0,9.5,sign*2.9,42,.48,.16)
emit('PassengerGallery')

# Box trailer and tractor, unbranded.
box(steel,0,1,0,14,.49,2.24)
box(white,-1.4,2.62,0,11.5,2.8,2.53)
box(shade,-1.4,1.42,0,11.6,.3,2.6)
box(paint,5.83,2.17,0,2.38,2.7,2.45)
box(glass,6.12,2.93,0,1.9,.8,2.5)
box(tyre,7,1.59,0,.25,.71,1.62)
for x in (-5.8,-4.4,3,5.99):
    bar(tyre,(x,.55,-1.33),(x,.55,1.33),1.1,10)
for x in (-6.8,-1.4,4):
    box(shade,x,2.66,0,.12,2.81,2.57)
emit('FreightTruck')

# A buoy is a floating asset, not a shore facility.
for y,r,h,c in [(-.14,5,1.4,tyre),(.78,4.65,1.1,yellow),(1.52,4,.54,steel)]:
    bar(c,(0,y-h/2,0),(0,y+h/2,0),2*r,20)
for s in [-1,1]:
    for d in [-1,1]:
        bar(yellow,(3*s,1.35,2*d),(s,7,d),.27)
    box(yellow,0,7,s,2.25,.18,.3)
box(white,0,7.6,0,.58,1.24,.58)
emit('FloatingMooring')

# Wind-curved palm with folded fronds. Random yaw and scale at placement.
for i in range(5):
    bar(0x907459, (.022*i*i,2*i,0),(.022*(i+1)**2,2*(i+1),0),.49-i*.04,7)
for i in range(13):
    a=i*tau/13
    x,z=cos(a),sin(a)
    shade_leaf=[0x60863C,0x71944A,0x55743A,0x427546][i%4]
    for j in range(3):
        def tip(t):
            return (.55+x*1.54*t,10.+(1.78+(i%3)*.36)*t-.72*t*t,z*1.54*t)
        extrusion(shade_leaf,tip(j),tip(j+1),[.5,.89,.44][j],.14)
emit('QuayPalm')

# All coordinates below use the exported scene convention (x along the pier,
# y up, z inland). Dimensions and colours are estimates. Building origins lie
# underneath their centres. The quay is anchored at the seaward top edge.
ivory, zinc, shadow, teal = 0xf9f3e1, 0xc1caca, 0x384c52, 0x328587
sand, terracotta, plaster = 0xf0c17e, 0xab593e, 0xe7d9b9


def along_x(c, x0, x1, contour):
    """Make a closed prism along X from a counter-clockwise (y, z) profile."""
    start = len(v)
    n = len(contour)
    for x in (x0, x1):
        v.extend((x, -z, y) for y, z in contour)
    faces.extend([tuple(range(start+n-1, start-1, -1)),tuple(range(start+n, start+2*n))])
    for i in range(n):
        a, b = start+i, start+(i+1)%n
        faces.append((a,b,b+n,a+n))
    tint.extend([c]*(n+2))


def shed_roof(w, d, eave, ridge, colour):
    # A solid gable with separate flashing, overhanging roof skins and a cap.
    along_x(colour, -w/2, w/2, [(eave, -d/2),(ridge, 0),(eave, d/2)])
    for a, b in ((-d/2-.52, 0), (0, d/2+.52)):
        ha, hb = (ridge-(ridge-eave)*abs(z)/(d*.5) for z in (a,b))
        along_x(colour, -w/2-.36, w/2+.36,
                [(ha-.12,a),(ha+.13,a),(hb+.13,b),(hb-.12,b)])
    box(shade,0,ridge+.14,0,w+1,.24,.53)


def tank(name, shell, belt):
    # Body, foundation ring, jacket courses and collar. The TankCrown model
    # sits at +18.46 m. Its existing vertical escape ladder faces the water.
    def drum(y0, y1, diameter, colour):
        bar(colour,(0,y0,0),(0,y1,0),diameter,40)
    drum(0,.55,26.7,steel)
    drum(.55,18.03,26,shell)
    drum(18.03,18.46,26.42,ivory)
    for y in (1.2,4,7,10,13,16.9):
        drum(y,y+.13,26.23,zinc if y>2 else shade)
    drum(15.1,16.3,26.1,belt)
    # The maintenance stair wraps around the landward side, clear of the ladder.
    n=64
    def step(i,h,r):
        a=.45+2.23*i/n
        return (cos(a)*r,18.46*i/n+h,sin(a)*r)
    for i in range(n):
        extrusion(shade if i%8 else yellow,step(i,.09,12.94),step(i,.09,14.22),.49,.16)
        if i%4==0:
            bar(steel,step(i,-.24 if i else 0,14.15),step(i,1.07,14.15),.11)
            bar(yellow,step(i,1.07,14.15),step(i+4,1.07,14.15),.11)
            bar(steel,step(i,-.25 if i else .12,14.15),step(i+4,-.25,14.15),.21)
            bar(steel,step(i,-.16 if i else .12,13.06),step(i+4,-.16,13.06),.19)
            if i>=8:
                bar(steel,step(i,-.2,14.15),step(i,-1.15,12.85),.17)
    bar(steel,step(n,-.24,14.15),step(n,1.07,14.15),.11)
    bar(shade,step(n,-.12,12.5),step(n,-.12,14.15),.46)
    # Two parallel risers with flanged bends and wall-mounted saddles.
    for x,c in ((-4.8,white),(-3.9,shade)):
        bar(c,(x,1.21,-12.95),(x,18.94,-12.95),.43,8)
        bar(c,(x,18.89,-13.12),(x,18.89,-8.9),.44,8)
        bar(c,(x,1.23,-14.75),(x,1.23,-12.74),.44,8)
        bar(belt,(x,1.23,-14.89),(x,1.23,-14.59),.72,10)
    for y in (2,6,10,14,17.75):
        box(steel,-4.35,y,-12.65,1.66,.21,1.15)
    bar(steel,(3.5,1.7,-12.45),(3.5,1.7,-13.09),1.86,14)
    bar(zinc,(3.5,1.7,-13.07),(3.5,1.7,-13.21),1.53,14)
    emit(name)


tank('TankBody',0xe1ded0,0x9d5140)
tank('TankLNG',0xeeeeea,0x487692)

# 24 m repeatable concrete bay. Front face is z=0 and deck level is y=0.
# Fenders and bollards are separate game objects with their own contact geometry.
box(0x69685e,0,-2.58,34.36,24,4.04,67.28)
box(0xb4b3a9,0,-.32,34,24,.63,68)
box(0x65564a,0,-3.35,.42,24,2.5,.78)
for i in range(4):
    x=-9+6*i
    box([0x8b8880,0x89908f,0x969993,0x82877f][i],x,-1.45,.35,5.94,1.83,.65)
    box(steel,x,-1.34,.107,.55,.39,.22)
    box(0x664836,x-.06,-1.97,.017,.14,1.16,.025)
    box(0x54595a,x-2.86,-2.08,.23,.28,4.13,.53)
for x in (-11.97,0):
    box(0x83827b,x,-.007,34,.056,.017,67.8)
for z in (6.5,22.6,34,49,60):
    box(0x888883,0,-.007,z,24,.017,.07)
for x in (-10,-6,-2,2,6,10):
    box(0xd8ab47,x,-.23,0,2,.25,.11)
box(0xefd16b,0,.003,1.72,24,.023,.21)
box(shade,9,.003,4.3,2.36,.027,1.14)
for j in range(7):
    box(steel,8.04+j*.32,.022,4.3,.14,.02,.99)
box(0x7c8182,0,.001,23.8,24,.016,5.05)
for x in (-8,0,8):
    box(0xe3dfd7,x,.014,23.8,4,.017,.12)
emit('QuayDeck')

# A stepped rubber face, two fixing rails and recessed end caps. Keep the
# outermost plane exactly at -0.345 m to match the ship's clearance readout.
box(steel,0,0,.275,1.2,2.23,.14)
for x in (-.42,.42):
    bar(tyre,(x,-.97,.18),(.52*x,-.97,-.16),.26)
    bar(tyre,(x,.97,.18),(.52*x,.97,-.16),.26)
    box(0x1f292e,x*.8,0,.01,.28,2.02,.48)
box(0x161e22,0,0,-.206,1.16,2.23,.25)
for x in (-.38,0,.38):
    box(0x26323a,x,0,-.333,.343,2.17,.024)
emit('QuayPad')

box(shadow,0,.053,0,.78,.106,.5)
bar(steel,(0,.09,0),(0,.45,0),.393,10)
bar(yellow,(0,.39,0),(0,.62,0),.52,12)
bar(yellow,(-.39,.48,0),(.39,.48,0),.211,8)
emit('MooringPost')

for name,c,n in (('MooringWarp',0xf2cf8a,8),('OilHose',0xec7129,8)):
    bar(c,(0,0,0),(0,1,0),1,n)
    emit(name)

# The same steel frame and bearing serve a movable two-link arm. Swivels,
# braces and handrails are part of the static base. Only the spans use an
# axial stretch from local y=0 to 1. Keep flanges at the moving endpoint.
box(steel,0,.25,0,6,.5,5)
for a in (-1,1):
    for b in (-1,1):
        x,z=a*2.57,b*1.92
        box(blue,x,2.8,z,.39,4.68,.39)
        bar(steel,(x,.47,z),(-x,4.84,z),.19)
        bar(steel,(x,.47,z),(x,4.84,-z),.19)
        box(yellow,x,5.7,z,.105,1.12,.105)
    box(steel,0,4.81,1.92*a,5.9,.51,.27)
    box(yellow,0,6.23,1.92*a,5.28,.1,.1)
    box(yellow,2.57*a,6.23,0,.1,.1,3.9)
box(zinc,0,5.05,0,5.93,.27,4.62)
bar(white,(0,.47,0),(0,7.98,0),1.16,12)
bar(white,(0,1.55,0),(0,1.55,2.3),.68,10)
for y in (1.9,3.97,5.56,7.13):
    bar(blue,(0,y,0),(0,y+.22,0),1.45,12)
for x in (1.3,2.36):
    box(steel,x,2.8,2.35,.12,4.68,.15)
for j in range(13):
    box(yellow,1.83,.62+j*.36,2.35,1.16,.091,.14)
bar(paint,(-.98,8,0),(.98,8,0),1.48,12)
for x in (-1,1):
    bar(yellow,(x*.98,8,0),(x*1.05,8,0),.86,10)
emit('TransferStand')

bar(white,(0,0,0),(0,1,0),.7,10)
for y in (.06,.81,.93):
    bar(blue,(0,y,0),(0,y+.035,0),.83,10)
emit('TransferLink')

bar(zinc,(0,-.35,0),(0,.35,0),.94,12)
for y in (-.35,.18):
    bar(yellow,(0,y,0),(0,y+.17,0),1.25,16)
bar(steel,(0,-.13,0),(0,.13,0),1.08,12)
emit('TransferSocket')

for x in (-.77,.77):
    box(steel,x,.14,0,.46,.28,1.85)
    box(steel,x,1.46,0,.21,2.84,.21)
    bar(shade,(x,.23,-.72),(x,1.1,0),.16)
    bar(shade,(x,.23,.72),(x,1.1,0),.16)
    bar(steel,(x,1.38,0),(-x,2.77,0),.115)
for y in (.83,1.86,2.88):
    box(blue,0,y,0,2,.24,.32)
emit('PipeTrestle')

# Insulated siding with painted dock doors, clerestory vents, yard-facing
# shutters, bumper blocks and a folded roof, plus an older tiled alternative.
def warehouse(cuban):
    w,h,d,wall,roof,trim,bays = (
        (48,7.7,26,plaster,terracotta,teal,4) if cuban else
        (64,10.5,30,0xd1d6d1,0x7691a3,0x346786,6))
    front=-d*.5
    box(wall,0,h*.5,0,w,h,d)
    box(0x908778 if cuban else 0x909ea1,0,.67,0,w+.14,1.34,d+.17)
    shed_roof(w,d,h,10.74 if cuban else 12.74,roof)
    bay=(w-4)/bays
    for sign in (-1,1):
        z=front*sign
        box(trim,0,h-.49,z,w+.24,.69,.23)
        box(shadow,0,h-1.63,z,w-2,1.1,.17)
        for i in range(1,2*bays):
            x=-w/2+2+bay*i*.5
            box(wall,x,h-1.65,z-sign*.1,.32,1.37,.26)
        for i in range(1,bays):
            x=-w/2+2+bay*i
            box(0xb27753 if cuban else zinc,x,h*.5,z-sign*.09,.48,h,.41)
        box(0x875037 if cuban else 0x647e8b,0,5.17,z-sign*.78,w-1,.27,1.86)
        for i in range(bays):
            x=-w/2+2+bay*(i+.5)
            box(shadow,x,2.55,z-sign*.13,5.81,4.9,.23)
            box(trim if cuban else 0xaab8bf,x,2.59,z-sign*.17,5.27,4.12,.22)
            for dx in (-2.95,2.95):
                if sign==1:
                    box(yellow,x+dx,.73,z-1.24,.21,1.46,.21)
                box(tyre,x+dx*.84,.44,z-sign*.4,.36,.88,.44)
            if i%2==0:
                box(glass,x,3.67,z-sign*.31,4,.52,.1)
            if cuban:
                for dx in (-2,0,2):
                    box(0x266563,x+dx,2.59,z-sign*.32,.15,4.13,.1)
            else:
                for y in (1.38,2.64):
                    box(shade,x,y,z-sign*.32,5.22,.09,.1)
        # Gable-end louvres and a pedestrian door under a short canopy.
        x=sign*w/2
        box(shadow,x,h-.14,0,.26,2.43,6.5)
        for y in (-.95,-.35,.25,.85):
            box(zinc,x+sign*.14,h+y,.02,.37,.12,6.64)
        box(trim,x,1.55,d*.29,.23,3.1,1.81)
        box(ivory,x+sign*.53,3.19,d*.29,1.3,.19,2.32)
        if not cuban:
            for j in range(-8,9):
                box(zinc,x,4.22,j*1.69,.29,5.78,.12)
    emit('CubaShed' if cuban else 'GulfShed')


warehouse(False)
warehouse(True)

# Two passenger terminals with distinct profiles. The glazed hall has a
# barrel-vaulted metal roof and Y columns, the portico uses clay roof tiles,
# arched openings and a shaded recessed loggia along the waterfront.
box(0x678994,0,4.55,0,67.3,9.1,27.3)
box(zinc,0,.68,0,68,1.36,28)
box(white,0,4.06,0,68,.68,28)
box(white,0,9.12,0,68,.77,28)
roof=[(9.37+4.59*sin(i*tau/32),-15.36+1.92*i) for i in range(17)]
along_x(white,-34,34,roof)
along_x(0x5a808d,-34.12,34.12,[(9.65,-12)]+[(y-.55,z) for y,z in roof[2:-2]]+[(9.65,12)])
for z in (-13.65,13.65):
    box(glass,0,1.86,z,66.94,3.62,.36)
    for j in range(-8,9):
        box(white,j*4,4.41,z,.16,8.82,.65)
    box(blue,0,6.5,z,67.5,.24,.61)
    box(paint,0,9.49,z*1.12,68.73,.43,.49)
    for j in range(-3,4):
        x=j*10
        box(zinc,x,1.9,z*1.18,.39,3.8,.39)
        for sign in (-1,1):
            bar(white,(x,3.8,z*1.18),(x+sign*2.97,9.26,z*1.11),.34)
    box(white,0,3.94,z*1.13,67.6,.31,4.47)
    box(teal,0,4.02,z*1.282,67.76,.52,.16)
    for x in (-22,-8,8,22):
        box(0x344d54,x,1.64,z*1.035,4.2,3.28,1.08)
        for dx in (-1.78,0,1.78):
            box(white,x+dx,1.64,z*1.078,.13,3.28,.18)
for side in (-1,1):
    for j in range(-3,4):
        box(white,side*33.74,4.56,j*4,.57,9.12,.25)
    box(zinc,side*33.74,6.5,0,.64,.19,27.37)
emit('FerryHall')

box(sand,0,3.88,.94,48,7.76,18.12)
box(0xc2834f,0,.54,.95,48.2,1.08,18.16)
box(0xa87952,0,3.58,-8.21,47.57,6.42,.29)
box(0xcbaf85,0,.15,-9.53,48,.30,3.17)
box(0xeadebf,0,7.4,-9.18,48.4,.89,2.77)
shed_roof(48,20,7.76,10.74,terracotta)
for j in range(9):
    x=(j-4)*5.79
    box(white,x,3.74,-9.87,.66,7.08,.73)
    box(plaster,x,.84,-9.87,.94,1.27,1.04)
    box(ivory,x,4.46,-9.87,1.07,.42,1.01)
    if j==8:continue
    for k in range(8):
        def rim(t):
            a=t*tau/16
            return (x+2.895+2.89*cos(a),4.65+2.68*sin(a),-9.87)
        bar(ivory,rim(k),rim(k+1),.52)
    box(teal,x+2.89,2.33,-8.42,3.62,4.34,.23)
    box(glass,x+2.89,5.24,-8.42,3.6,1.12,.28)
    box(0x215b60,x+2.89,2.33,-8.56,.13,4.34,.09)
    box(shadow,x+2.89,4.89,10,3.37,2.92,.21)
    box(ivory,x+2.89,3.47,10,3.79,.22,.49)
for s in (-1,1):
    box(ivory,s*24,7.6,0,.49,.42,20)
    for z in (-5,0,5):
        box(teal,s*24,3.78,z,.22,3.94,2.5)
        box(ivory,s*24.16,1.8,z,.38,.29,2.94)
emit('HabanaHall')

# Short operations block: a cantilevered control floor, ventilators, stair
# enclosure and an insulated side duct also break up its silhouette from above.
box(zinc,0,4,.31,26.8,8,17.2)
box(blue,0,.63,.31,27,1.26,17.4)
box(white,0,8.37,0,28,.82,18)
box(0x3e6376,0,10,0,27.38,3.36,17.91)
box(ivory,0,11.86,0,28.35,.61,18.49)
box(shade,0,12.22,0,27.4,.14,17.7)
for s in (-1,1):
    z=8.62*s+.31
    for y in (2.44,6.41):
        box(shadow,0,y,z,24.9,1.85,.34)
        box(white,0,y-.95,z,25,.18,.73)
    box(blue,0,4.48,z,26.9,.43,.36)
    for i in range(-5,6):
        box(white,i*2.44,4.43,z,.28,6.11,.4)
        box(zinc,i*2.44,10.16,9*s,.18,2.8,.25)
    for i in range(-3,4):
        box(zinc,s*13.69,10.16,i*2.44,.24,2.8,.19)
    for x in (-10,10):
        box(white,x,4.59,s*8.96,.65,9.18,.62)
box(shadow,4,1.86,-8.54,3.71,3.72,.86)
box(white,4,3.82,-9.44,4.63,.3,2.62)
box(blue,-9,13.14,4,5.36,1.73,5.18)
for x in (-1,4,9):
    box(white,x,12.91,3,3,1.39,3.8)
    bar(shadow,(x,13.6,3),(x,13.77,3),2.54,12)
    bar(shade,(x,13.72,3),(x,13.92,3),.59,8)
box(steel,-13.48,6.04,.64,.6,11.84,.89)
emit('PortAdmin')

bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
