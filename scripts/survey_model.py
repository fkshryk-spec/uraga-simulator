"""Unbranded survey ship, generic silhouettes. Blender 4.5, metres. Forward -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/survey_model.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
dest = Path(__file__).resolve().parents[1] / 'assets' / 'fleet'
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


def face(c,*p):
    k=len(v)
    v.extend((x,-z,y) for x,y,z in p)
    faces.append(tuple(range(k,k+len(p))))
    tint.append(c)
def ring(c,x,y,z,low,high,h,n=12):
    for i in range(n):
        a,b=i*tau/n,(i+1)*tau/n
        face(c,(x+low*cos(b),y,z+low*sin(b)),(x+low*cos(a),y,z+low*sin(a)),
            (x+high*cos(a),y+h,z+high*sin(a)),(x+high*cos(b),y+h,z+high*sin(b)))


hull, house, top, deck, stripe = 0x9aaab4, 0xb7c2c7, 0xd4dcdc, 0x697e8b, 0x414f5b


# Short working afterdeck with handling frame, two davits and a white bridge.
profile=[(-44,.2,8),(-40,4.6,7.3),(-31,7.3,6.35),(-22,8.5,5.8),
   (4,8.5,5.8),(4.2,8.5,3.5),(38,8.45,3.5),(44,7.76,3.5)]
def contour(z,w,h):
    return [(x,y,z) for x,y in ((-w,.2),(-w,h-.37),(-w,h),(w,h),(w,h-.37),(w,.2),(.9*w,-1),(-.9*w,-1))]
q=[contour(*row) for row in profile]
for a,b in zip(q,q[1:]):
    for i,c in enumerate((0x246885,white,deck,white,0x246885,0xb9573b,0xb9573b,0xb9573b)):
        j=(i+1)%8
        face(c,a[i],b[i],b[j],a[j])
    for i in (2,3):
        delta=Vector((0,1,0))
        bar(white,Vector(a[i])+delta,Vector(b[i])+delta,.061)
        for u in range(6):
            p=Vector(a[i]).lerp(Vector(b[i]),u/6)
            bar(white,p,p+delta,.04)
face(white,*q[0])
face(0x246885,*reversed(q[-1]))
for j,(y,z,w,d) in enumerate(((7.2,-9,15,31),(10,-11,13,23),(12.8,-14,15,9))):
    box(white,0,y,z,w,2.8,d)
    box(shade,0,y+1.32,z,w+.54,.15,d+.6)
    for s in (-1,1):
        for i in range(int(d/2)-1):
            box(glass,s*w/2,y+.22,z-d/2+2+2*i,.18,1.04,1.21)
    for i in range(9):box(glass,(i-4)*1.33,y+.26,z-d/2,1.21,1.13,.14)
for s in (-1,1):
    x=s*5.55
    bar(yellow,(x,3.5,36),(x,14,40),.65)
    bar(yellow,(x,3.5,42),(x,14,40),.49)
    bar(steel,(s*2.3,11,-7),(s*.47,26,-7),.41)
    bar(white,(s*3.8,11.2,-3),(s*3.8,16,-3),.51,8)
    for n in range(6):
        ring(white,s*3.8,14.85+.56*n,-3,1.68*sin(n*tau/12),1.68*sin((n+1)*tau/12),.56)
    box(0xec6b31,x,7.85,8,2.5,1.71,5.35)
    box(steel,x,5.31,8,2.1,3.6,5.3)
    box(blue,s*2.32,4.8,18,3.72,2.6,10)
    for i in range(13):box(shade,s*4.18,4.81,13.48+i*.74,.12,2.47,.104)
bar(yellow,(-5.55,14,40),(5.55,14,40),.71)
box(stripe,0,13.53,40,1.21,.92,1.35)
bar(steel,(0,13.41,40),(0,6.1,40),.062,6)
bar(white,(0,26,-7),(0,30,-7),.17,6)
for i in range(3):box(white,0,19.85+i*2.76,-7,7-i*1.28,.23,1.21)
for z in (26,32):
    bar(steel,(-2,5.1,z),(2,5.1,z),2.24,12)
    for s in (-1,1):bar(yellow,(s*2,5.1,z),(s*2.35,5.1,z),2.92,12)
emit("survey")
out=dest/"survey.glb"
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
