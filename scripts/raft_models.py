"""Blender 4.5. Generic alongside gear, estimated dimensions in metres.
Run blender --background --factory-startup --python scripts/raft_models.py
The game normalises the three axes after loading to fit each hull pair.
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'raft.glb'
v, faces, tint = [], [], []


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



mat=bpy.data.materials.new('Fittings')
def finish(name,dimensions):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for face,c in zip(mesh.polygons,tint):
        f=.92+.08*max(face.normal.z,0)
        rgb=tuple(((c>>s)&255)*f/255 for s in (16,8,0))+(1,)
        for i in face.loop_indices:
            colors.data[i].color_srgb=rgb
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    bpy.context.view_layer.update()
    sizes=list(obj.dimensions)
    actual=[sizes[0],sizes[2],sizes[1]]
    print(name,actual,sum(len(f)-2 for f in faces),'triangles')
    assert all(abs(a-b)<.001 for a,b in zip(actual,dimensions))
    v.clear();faces.clear();tint.clear()

rubber,edge,band,wire=0x232c32,0x354048,0x46535d,0xa5afa8
iron,cap,safety,dark=0x344553,0xe69725,0xffbc35,0x15222c
deck,trim,aluminium=0xa8b6c2,0x607784,0xe1e4de

# Pneumatic body with rounded end caps, collars and two eyes.
def loop(z,r):
    return [(r*cos(i*tau/16),r*sin(i*tau/16),z) for i in range(16)]
for s in (-1,1):
    sections=[(0,.403),(.51,.403),(.66,.39),(.77,.335),(.844,.237),(.895,.097)]
    for j,((z0,r0),(z1,r1)) in enumerate(zip(sections,sections[1:])):
        a,b=loop(z0*s,r0),loop(z1*s,r1)
        if s<0:a,b=b,a
        for i in range(16):
            surface(edge if j==3 else rubber,a[i-1],a[i],b[i],b[i-1])
    for z,w,d,c in [(.23,.036,.82,edge),(.51,.09,.85,band),(.634,.052,.8,rubber),(.897,.044,.215,iron),(.926,.026,.149,cap)]:
        bar(c,(0,0,s*(z-w/2)),(0,0,s*(z+w/2)),d,n=16)
    for x in [-.059,.059]:
        bar(wire,(x,0,s*.913),(x,0,s*1.029),.032,n=6)
    bar(wire,(-.075,0,s*1.029),(.075,0,s*1.029),.042,n=8)
    for i in range(8):
        a=tau*i/8
        bar(edge,(.404*cos(a),.404*sin(a),s*.01),(.404*cos(a),.404*sin(a),s*.56),.028,n=6)
finish('pad',(.85,.85,2.1))

# Aluminium gangway with raised treads, toe rails and contrasting end nosings.
box(trim,0,-.056,0,.94,.048,3.95)
for i in range(24):
    z=(i-11.5)*4/24
    box(safety if i in [0,23] else deck,0,-.02,z,.935,.04,.149)
    box(iron if i in [0,23] else trim,0,.003,z,.864,.006,.019)
for s in (-1,1):
    x=.51*s
    box(iron,x,-.08,0,.08,.16,4)
    box(aluminium,x,.04,0,.061,.08,3.96)
    for z in [-1.939,-.97,0,.97,1.939]:
        bar(aluminium,(x,.023,z),(x,1.049,z),.047,n=6)
        box(iron,x,.087,z,.068,.088,.077)
    for y,d,c in [(.525,.028,trim),(1.05,.06,safety)]:
        bar(c,(x,y,-1.971),(x,y,1.971),d,n=8)
    for z in [-1.83,1.83]:
        box(cap,x,.049,z,.066,.098,.212)
finish('gangway',(1.10,1.24,4))

# Two vertical bitts on a through-bolted footplate.
box(iron,0,.033,0,.55,.066,1.15)
box(dark,0,.076,0,.493,.022,1.09)
for s in (-1,1):
    z=s*.283
    for y1,y2,d,c in [(.072,.119,.428,iron),(.119,.462,.303,0x34414b),(.462,.506,.345,0x475863),(.506,.566,.413,cap),(.566,.6,.387,safety)]:
        bar(c,(0,y1,z),(0,y2,z),d,n=12)
    for x in [-.204,.204]:
        for k in [0,.472*s]:
            bar(wire,(x,.086,k),(x,.118,k),.049,n=6)
finish('bitt',(.55,.60,1.15))

# Unit synthetic line along Y. One helical colour repeat per section
# lets successive instanced sections meet without extra texture loads.
strand=(0xddc699,0xf5dfb1,0xe6ce9f,0xc5ac82)
for j in range(4):
    y=-.5+j*.25
    for i in range(12):
        a,b=tau*i/12,tau*(i+1)/12
        x,z=.5*cos(a),.5*sin(a)
        u,w=.5*cos(b),.5*sin(b)
        c,d=strand[(i-j)%4],strand[(i-j-1)%4]
        surface(c,(x,y,z),(u,y+.25,w),(u,y,w))
        surface(d,(x,y,z),(x,y+.25,z),(u,y+.25,w))
for s in (-1,1):
    cap=[(.5*cos(i*tau/12),s*.5,.5*sin(i*tau/12)) for i in range(12)]
    surface(strand[0],*(cap if s<0 else cap[::-1]))
finish('rope',(1.,1.,1.))
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
