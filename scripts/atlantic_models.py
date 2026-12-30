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

bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
