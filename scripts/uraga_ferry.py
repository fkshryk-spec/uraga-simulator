"""Uraga ferry. Blender 4.5.9, units in metres. Local bow = -Z.
blender -b --factory-startup --python-exit-code 1 -P scripts/uraga_ferry.py
https://ponponsen.jp/ confirms 9.5 m LOA and vermilion festival barge
styling. Other dimensions, fittings, colour values and surfaces estimated.
No vessel lettering or third-party imagery.
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'uraga.glb'
v, faces, tint = [], [], []
vermilion, red, shadow = 0xe34421, 0xb3341c, 0x57251f
copper, brass, cream = 0x244c46, 0xf8be50, 0xf4ebd0
tyre, deck, wood = 0x222b33, 0x9e7961, 0xc48c59


def surface(c, *p):
    faces.append(tuple(range(len(v), len(v)+len(p))))
    v.extend((x,-z,y) for x,y,z in p)
    tint.append(c)


def bar(c, a, b, w, d=None, n=4):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1)) if abs(axis.z)<.9 else Vector((0,1,0))).normalized()
    h=axis.cross(u)
    pairs=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(tau*i/n),sin(tau*i/n)) for i in range(n)]
    loop=[a+u*(x*w/2)+h*(y*(d or w)/2) for x,y in pairs]
    end=[p+b-a for p in loop]
    surface(c,*reversed(loop))
    surface(c,*end)
    for i in range(n):
        surface(c,loop[i-1],loop[i],end[i],end[i-1])


def box(c,x,y,z,w,h,d):
    bar(c,(x,y-h/2,z),(x,y+h/2,z),w,d)


# Section-built FRP hull, sheer, gunwale and deck.
stations=[(-4.75,.24,.39),(-4.22,.92,.18),(-3.3,1.42,.055),(-2.45,1.51,0),
          (2.75,1.51,0),(3.8,1.38,.045),(4.75,1.06,.12)]
rings=[]
for z,w,r in stations:
    ring=[(-w*k,y+r*t,z) for k,y,t in ((1,.85,1),(1,.71,1),(.99,.53,1),
           (.99,.44,1),(.91,.1,.36),(.88,.025,.36),(.62,-.55,0))]
    rings.append(ring+[(-x,y,z) for x,y,z in reversed(ring)])
paints=[red,vermilion,tyre,vermilion,brass,tyre,tyre]
for a,b in zip(rings,rings[1:]):
    for i,c in enumerate(paints+paints[-2::-1]):
        surface(c,a[i],b[i],b[i+1],a[i+1])
    surface(deck,a[0],b[0],b[-1],a[-1])
    for j in [0,-1]:
        bar(brass,a[j],b[j],.061)
for ring in [rings[0],rings[-1]]:
    surface(red,*ring)

for s in (-1,1):
    # Deck seating, stanchions, guard rails and removable boarding gap.
    x=1.21*s
    for z in [-2.74,-1.61,-.48,.65,1.78,2.91]:
        box(vermilion,x,1.85,z,.108,2.06,.108)
        for y in [1.05,2.43,2.66]:
            box(brass,x,y,z,.136,.066,.136)
        box(wood,x,2.68,z,.34,.11,.33)
    for z,d in [(-1.6,2.25),(1.78,2.26)]:
        for h in [1.14,1.39,1.64]:
            box(vermilion,x,h,z,.08,.086,d)
        box(cream,x,1.71,z,.082,.054,d)
        for i in range(7):
            box(red,x,1.32,z+(i-3)*.29,.064,.65,.065)
        box(wood,.93*s,1.23,z,.42,.085,d)
        box(shadow,.93*s,1.047,z,.33,.33,d-.15)
    for z in [-2.25,-.55,1.19,2.45]:
        bar(cream,(x,1.4,z),(1.54*s,.49,z),.044)
        bar(tyre,(1.54*s,.28,z),(1.54*s,.77,z),.236,n=8)
    # Two open lifebuoys.
    pts=[(1.335*s,1.42+.225*sin(i*tau/16),2.32+.225*cos(i*tau/16)) for i in range(16)]
    for i,p in enumerate(pts):
        bar(cream if i%4==0 else 0xfc5417,pts[i-1],p,.092,n=6)
    for z in [-3.85,3.94]:
        bar(tyre,(s*.8,1,z),(s*.8,1.27,z),.13,n=8)
        box(tyre,s*.8,1.27,z,.215,.052,.215)

# Swept canopy and a raised ridge with gilt end caps.
cross=[(0,3.17),(.28,3.14),(.56,3.074),(.83,2.979),(1.17,2.889),(1.54,2.84)]
for s in [-1,1]:
    for (x,y),(u,w) in zip(cross,cross[1:]):
        surface(copper,(x*s,y,-3.28),(x*s,y,3.41),(u*s,w,3.41),(u*s,w,-3.28))
        for z in [-3.28,3.41]:
            bar(brass,(x*s,y,z),(u*s,w,z),.064)
        bar(0x47726a,(u*s,w,-3.28),(u*s,w,3.41),.04)
    box(red,s*1.43,2.73,.065,.107,.185,6.63)
    box(brass,s*1.48,2.8,.065,.092,.052,6.74)
    for z in [-3.24,3.37]:
        surface(shadow,(0,3.145,z),(s*1.44,2.801,z),(0,2.801,z))
        box(vermilion,0,2.73,z,2.82,.12,.075)
        bar(brass,(0,3.128,z),(0,3.4,z),.104,n=8)
        bar(brass,(0,3.341,z),(0,3.432,z),.171,n=8)
box(copper,0,3.18,.065,.18,.153,6.71)
box(wood,0,1.32,-2.356,1.18,.87,.68)
box(0x364648,0,1.774,-2.356,1.23,.08,.69)
for s in [-1,1]:
    box(vermilion,s*.6,2.226,-2.65,.058,1.03,.064)
box(0x436371,0,2.244,-2.65,1.13,.91,.04)
box(cream,0,2.24,-2.688,.04,.932,.044)
mesh=bpy.data.meshes.new('UragaFerry')
# Include the end caps of the sheer rubbing strakes in the specified LOA.
aft=min(y for _,y,_ in v)
fore=max(y for _,y,_ in v)
mesh.from_pydata([(x,9.5*(y-aft)/(fore-aft)-4.75,z) for x,y,z in v],[],faces)
mesh.update()
colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
for face,c in zip(mesh.polygons,tint):
    f=.92+.08*abs(face.normal.z)
    rgb=tuple(((c>>s)&255)*f/255 for s in (16,8,0))+(1,)
    for i in face.loop_indices:
        colors.data[i].color_srgb=rgb
obj=bpy.data.objects.new('UragaFerry',mesh)
bpy.context.collection.objects.link(obj)
mat=bpy.data.materials.new('Ferry')
mesh.materials.append(mat)
bpy.context.view_layer.update()
assert abs(obj.dimensions.y-9.5)<.001
print(obj.name, list(obj.dimensions),sum(len(f)-2 for f in faces),'triangles')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
