"""Procedural, unbranded British coastal landmarks. Blender 4.5, metres. Sea is +Z on chalk bluffs.
blender --background --factory-startup --python-exit-code 1 --python scripts/britain_models.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'britain.glb'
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


# Individual chalk buttresses, iron-stained seams, ledges, turf cap.
import random
rng=random.Random(552)
chalk=[0xf4f0dd,0xe4e0d1,0xd8d5c6,0xede5dd,0xf6f1dc]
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
for tile in range(3):
    cols=[]
    for i in range(23):
        x=i*14-154
        k=sin(i*tau/44)
        h=95+(sin(i*.46+tile)*9+sin(i*1.7)*2.7)*k
        z=(11*sin(i*.83+tile)+rng.uniform(-4,4))*k
        cols.append([(x,-6,5+z),(x,8,2+z),(x,h*.32,z-4),(x,h*.65,z-7),
            (x,h-4,z-12),(x,h,z-16),(x,h+4*k,z-48),(x,h-29,-157),(x,-9,-290)])
    for k,(a,b) in enumerate(zip(cols,cols[1:])):
        for i,c in enumerate([0xc8bda2,*[rng.choice(chalk) for j in range(3)],0x9a9460,0x758746,0x7d904e,0x60773f]):
            face(c,a[i],b[i],b[i+1],a[i+1])
        if k%5==tile:
            face(0xbdb69c,a[0],b[0],a[2],(a[0][0],-1,19))
    for i,segment in enumerate([cols[0],cols[-1]]):
        face(0xd9d3bc,*(segment if i else reversed(segment)))
    emit('Chalk'+str(tile))
# White tower, striped daymark as a separate option. Tower body 30 m nominal.
for stripes in [False,True]:
    bar(steel,(0,-1.9,0),(0,1.5,0),9,16)
    for i in range(5):
        ring(0xd4422b if stripes and i in (1,3) else white,0,1+i*4.6,0,4.15-.32*i,3.83-.32*i,4.6,18)
        box(glass,0,3+i*4.6,3.94-.32*i,.82,1.42,.38)
    for bottom,top,width,col in [(24,24.8,6.2,white),(24.8,25.3,7.7,tyre),(25.3,26,4.5,white),(26,28,4.2,glass),(28,28.5,5.2,tyre)]:
        bar(col,(0,bottom,0),(0,top,0),width,18)
    ring(tyre,0,28.5,0,2.6,.14,1.3)
    for i in range(12):
        a,b=i*tau/12,(i+1)*tau/12
        bar(tyre,(3.68*cos(a),25.2,3.68*sin(a)),(3.68*cos(a),26.15,3.68*sin(a)),.15)
        bar(tyre,(3.68*cos(a),26.15,3.68*sin(a)),(3.68*cos(b),26.15,3.68*sin(b)),.13)
    emit('BandedLight' if stripes else 'CoastLight')
# Yellow transition piece, nacelle and independently rotating blades
bar(yellow,(0,-7,0),(0,19,0),6.3,12)
ring(white,0,18.7,0,3.2,1.68,72.3)
bar(shade,(0,15,0),(0,16,0),8,10)
box(white,0,91,-1,5.2,4.7,10)
bar(shade,(0,91,2),(0,91,6),4.7,10)
emit('WindTower')
bar(white,(0,0,-2),(0,0,2),5.1,10)
for i in range(3):
    a=tau*i/3
    def rotor(x,y): return (x*cos(a)-y*sin(a),y*cos(a)+x*sin(a),0)
    bar(white,rotor(0,0),rotor(0,10),2.75,6)
    for s in [-1,1]:
        for j,p in enumerate([[(1,8),(3,14),(.6,56),(-.19,60),(-1.6,13),(-1,8)]]):
            face(white,*[rotor(*q) for q in (p if s>0 else reversed(p))])
emit('WindRotor')
# Norman keep and curtain walls
stone=0xbba482
def keep(x,z,h,w):
    box(stone,x,h/2-3,z,w,h+6,w)
    box(0xe0ccaa,x,h-.4,z,w+1,1.6,w+1)
    for i in [-1,1]:
        for j in [-1,1]:
            box(0xb49b74,x+i*w*.45,h/2,z+j*w*.45,w*.24,h+7,w*.24)
            box(0xe2d8c2,x+i*w*.45,h+3.4,z+j*w*.45,w*.27,1.5,w*.27)
        for k in [-1,0,1]:
            box(tyre,x+w*.22*k,h*.67,z+i*w*.5,w*.07,h*.16,.55)
            box(tyre,x+i*w*.5,h*.67,z+w*.22*k,.55,h*.16,w*.07)
        for k in range(-3,4):
            box(stone,x+w*.11*k,h+1,z+i*w*.47,w*.065,1.4,2)
keep(0,0,29,30)
keep(19,5,17,14)
for i in range(10):
    a,b=i*tau/10,(i+1)*tau/10
    x,z=55*cos(a),54*sin(a)
    bar(stone,(x,-20,z),(x,13,z),11,10)
    bar(0xd5c4a3,(x,13,z),(x,14,z),12,10)
    bar(0xb09a7b,(x,5,z),(55*cos(b),5,54*sin(b)),10)
    bar(0x83765f,(x,-1,z),(55*cos(b),-1,54*sin(b)),13)
emit('Keep')
# Tower Bridge, high walkways and twin suspension chains
slate,clad,arch=0x48536a,0xd5c8ae,0x4da0ba
box(slate,0,10,0,247,2.4,18)
for sign in [-1,1]:
    x=sign*39
    box(0x8e887b,x,2,0,17,16,32)
    for z in [-10,10]:
        box(stone,x,31,z,15,43,8)
        for j in range(-1,2):
            for y in [16,26,36,47]:
                box(glass,x+j*3.6,y,z*1.4,1.74,5,.31)
        for dx in [-6,6]:
            box(clad,x+dx,35,z,3.7,48,10)
            ring(slate,x+dx,59,z,3,.12,7,8)
        box(clad,x,42,z,17,1.4,10)
        box(clad,x,52,z,17,1.4,10)
    box(stone,x,44,0,14,14,18)
    ring(slate,x,51,0,10,.15,11,4)
    for z in [-7,7]:
        box(arch,x,54,z,15,3,3)
        for j in range(12):
            a,b=j/12,(j+1)/12
            p=(x+sign*a*84,13+38*(1-a)**2,z)
            q=(x+sign*b*84,13+38*(1-b)**2,z)
            bar(arch,p,q,1.36)
            bar(clad,p,(p[0],11,z),.51)
    box(arch,0,43,sign*6,66,3.9,3.4)
    box(white,0,45,sign*6,66,.44,3.72)
    box(arch,0,9,sign*8,243,1.44,2.4)
    for j in range(-10,11):
        box(glass,j*2.91,43,sign*7.75,2.2,1.72,.3)
emit('TowerBridge')
# Suspended crossings with vertical drops
box(steel,0,34,0,2400,5,27)
for s in [-1,1]:
    box(0xa3a8a4,s*705,15,0,33,50,48)
    for side in [-1,1]:
        z=side*14
        box(shade,s*705,85,z,12,145,10)
        for j in range(24):
            a,b=j/24,(j+1)/24
            p=(s*a*705,48+105*a*a,z)
            q=(s*b*705,48+105*b*b,z)
            bar(tyre,p,q,2.2)
            bar(steel,p,(p[0],35,z),1)
            a,b=j/24,(j+1)/24
            bar(tyre,(s*(705+480*a),35+118*(1-a)**1.61,z),(s*(705+480*b),35+118*(1-b)**1.61,z),1.8)
    for y in [58,93,128,149]:
        box(shade,s*705,y,0,7,5,31)
emit('Suspension')
# Three massive double cantilevers over the Forth
oxide=0xbb4d39
box(rust,0,48,0,2390,5,17)
for c in (-521,0,521):
    for s in (-1,1):
        for j in (-1,1):
            z=j*15
            x=c+s*35
            bar(stone,(x,-3,z),(x,9,z),22,12)
            bar(rust,(x,9,z),(x,116,z*.53),5.9,8)
            bar(oxide,(x,116,z*.53),(c-s*35,9,z),4.1)
            bar(oxide,(x,116,z*.53),(c+s*235,57,z*.53),4.3)
            bar(oxide,(x,9,z),(c+s*235,44,z*.53),5.5)
            for k in range(4):
                a,b=k/4,(k+1)/4
                p=(x+s*200*a,116-59*a,z*.53)
                q=(x+s*200*b,9+35*b,z*(1-.47*b))
                bar(rust,p,q,3.4)
                bar(oxide,(x+s*200*b,116-59*b,z*.53),q,2.4)
        bar(oxide,(x,116,-8),(x,116,8),5)
for s in [-1,1]:
    for j in (825,910,995,1080,1165):
        box(stone,s*j,22,0,9,54,19)
emit('ForthRail')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
