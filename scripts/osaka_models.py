"""Procedural, unbranded Osaka Bay landmarks. Blender 4.5, metres. Sea is -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/osaka_models.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'osaka.glb'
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
# Observation wheel. Wheel axis local Z, rim centred on hub.
verm,cream,sky=0xd74428,0xf2e5cf,0x54abcb
for s in [-1,1]:
    for t in [-1,1]:
        bar(white,(s*18,-.2,t*14),(0,61,t*5),2.35,10)
        bar(white,(s*14,10,t*13),(0,40,t*8),1.3)
        box(cream,s*18,1,t*14,7,4,8)
    box(white,0,9,s*13,34,1,1.3)
bar(verm,(0,61,-8),(0,61,8),5,16)
box(0x688695,0,4,0,44,8,23)
box(white,0,8,0,45,.56,23.9)
emit('WheelBase')
for s in [-1,1]:
    def spoke(i,r,z): return (r*cos(i*tau/60),r*sin(i*tau/60),z*s)
    for i in range(60):
        col=[0xe96144,0xec8335,0xe6b327,0x76af5f,0x7abeca,0x747fb1,0xb078bd,0xd95269][i*8//60]
        for r in [45,50]:
            bar(white if r==45 else col,spoke(i,r,2),spoke(i+1,r,2),.53 if r==45 else .84)
        bar(cream,spoke(i,45,2),spoke(i+1,50,2),.36)
        if i%2==0:
            bar(cream,spoke(i,6,5),spoke(i,45,2),.21)
            bar(white,spoke(i-2,5,5),spoke(i,45,2),.18)
        if s>0:
            bar(col,spoke(i,50,-2),spoke(i,50,2),.58)
    bar(verm,(0,0,s*2),(0,0,s*4),12,20)
emit('WheelRim')
box(sky,0,-1.82,0,2.7,.75,2.4)
box(glass,0,-.91,0,2.6,1.2,2.31)
box(cream,0,-.28,0,2.79,.16,2.6)
box(steel,0,-.12,0,.23,.41,.27)
emit('Cab')
# Aquarium: segmented blue facing panels, white bands and red upper volumes
box(0x2a739b,0,13,0,81,26,67)
for s in [-1,1]:
    box(white,0,20,s*33.5,82,2,1.5)
    box(0x24557a,0,22.5,s*33.5,82,3.2,1.6)
    box(white,0,25,s*33.5,82,1.4,1.8)
    for x in range(-38,40,4):
        box([0x4799b0,0x307fac,0x438baf,0x599eb5][x%7%4],x,10,s*33.6,3.85,17,1.07)
    for z in range(-30,33,7):
        box(0x327097,s*40.7,15,z,2,22,6.62)
    for x in [-35,34]:
        box(sky,x,21,s*26,15,42,14)
        box(0x80c2c7,x,42,s*26,16,1.6,15)
        box(white,x,23,s*33,8,19,.79)
for x in [-21,0,21]:
    for z in [-15,15]:
        box(0xc64237,x,34,z,20,18,27.9)
        for j in range(5):
            box(0xc03b2e,x,43+j*.71,z,20-2*j,.74,28-j*1.82)
        box(0xd55745,x,47.2,z,9,2,19)
        for i in range(-2,3):
            box(0x99352a,x+3*i,33,z+14.1,1.67,12,.35)
emit('OceanHall')
# Passenger terminal & stepped retail promenade
box(0xcdc4ae,0,9,0,145,18,51)
for side in [-1,1]:
    for level in [6,13]:
        box(glass,0,level,side*25.6,143,3.9,.69)
        box(cream,0,level+2,side*26,146,.72,4)
        for j in range(-15,16):
            box(white,j*4.68,level,side*26,.41,4,1.39)
    box(0x9eabac,side*42,20,1,22,4,15)
for i in [-2,-1,0,1,2]:
    box(0x97b8b8,i*29,19,0,28,2,51)
    box(0xc9d5ce,i*29,20,0,21,2,32)
emit('Terminal')
# Red double-deck truss spanning Osaka's main entrance
for deck in [54,66]:
    box(0x7d7774,0,deck,0,980,2.74,19)
    for sign in [-1,1]: box(verm,0,deck,sign*9.66,980,3.74,1.06)
for s in [-1,1]:
    box(0x8c938f,s*255,1,0,34,16,42)
    for side in [-1,1]:
        z=side*10.2
        box(0xb0aaa1,s*255,31,z,13,49,11)
        box(0xa12d1e,s*255,82,z,6,65,5)
        for j in range(24):
            def truss(k,upper):
                t=k/12
                x=s*(255*t if t<1 else 255+235*(t-1))
                y=68+47*(1-abs(1-t))**2.2 if upper else 52
                return (x,y,z)
            a,b,c,d=truss(j,1),truss(j+1,1),truss(j,0),truss(j+1,0)
            bar(verm,a,b,2.35)
            bar(verm,c,d,1.9)
            bar(verm,a,c,1.32)
            bar(verm,a if j%2 else b,d if j%2 else c,1.89)
            if side==1: bar(verm,a,(a[0],a[1],-z),1.54)
    box(0xbeb6a5,s*485,23,0,9,58,21)
emit('Minato')
# S-curve across Shirinashi River. +X to the south.
def road(t,z):
    return (t*781,4+27*(1-abs(t)**2),62*sin(t*4.6)+z)
for i in range(60):
    a,b=i/30-1,(i+1)/30-1
    face(0x666964,road(a,-8),road(b,-8),road(b,8),road(a,8))
    for z in [-7,7]:
        bar(0xc3c8c1,road(a,z),road(b,z),2.4)
        p,q=road(a,z*.74),road(b,z*.74)
        bar(0x698792,(p[0],p[1]-2.25,p[2]),(q[0],q[1]-2.25,q[2]),4.35)
    if i%4==0 and abs(i-30)>3:
        x,y,z=road(a,0)
        box(0xaca8a0,x,(y-6)/2,z,4.8,y+2,7)
        box(0xbebdb5,x,y-4,z,6,2.41,14)
emit('Namihaya')
# Original interpretation of the steel coaster and sound stages.
for i in range(110):
    def track(t,s=0):
        a=t*tau/110
        return (124*cos(a),22+11*sin(a*3)+6*sin(a*5+.2),51*sin(a)+16*sin(a*3)+s)
    for s in [-.92,.92]: bar(cream,track(i,s),track(i+1,s),.64)
    bar(0x384655,track(i,-1.2),track(i,1.2),.47)
    x,y,z=track(i)
    if i%5==0:
        for side in [-1,1]:bar(0x849c9f,(x,y-.3,z),(x+side*3,-2,z+side*6),.88,6)
emit('Coaster')
box(0xc0b7a5,0,9,0,72,18,43)
box(0x78898c,0,18,0,74,1.4,45)
box(0x89969b,0,19.45,-5,46,2.4,12)
for s in [-1,1]:
    for i in range(-4,5):
        h=14+(i%3)*3
        box([0x93583c,0xc59864,0xe8d3a2,0xa96447][i%4],i*8,h/2,22*s,7.98,h,5.9)
        box(cream,i*8,h-.21,22*s,8.1,.64,6.46)
        for k in range(3):
            box(glass,i*8,3.8+k*3.9,25*s,5.2,2,.38)
emit('SoundStage')
# Raised waterfront apron with piles, edge strip, fenders, bollards.
box(0xbeb9a9,0,.89,0,95,2.96,13)
box(0x6d7372,0,.69,6.6,95,3.4,.53)
box(yellow,0,2.39,5.61,95,.05,.34)
for j in range(-4,5):
    x=j*10.55
    box(tyre,x,.56,7.15,1.75,3.3,.84)
    box(tyre,x,2.38,4.5,1.13,.25,.93)
    bar(steel,(x,2.5,4.5),(x,3.08,4.5),.51,8)
    box(yellow,x,3.03,4.5,.86,.22,.65)
emit('Quay')
# Ferry, cruise ship and loaded container ship. +X forward.
for name,n,w,l in [('RiverFerry',1,6.2,20),('CoastalPassenger',6,24,152),('CoastalContainer',0,28,173)]:
    h=l*.052+1
    def section(x,k=1):
        return (x*l,h*k,w*.5)
    shape=[(-.5,.77),(-.44,1),(.33,1),(.44,.78),(.496,.31),(.5,0)]
    for (a,u),(b,vv) in zip(shape,shape[1:]):
        for s in [-1,1]:
            face(0x224563 if not n else white,(a*l,h,s*u*w/2),(b*l,h,s*vv*w/2),(b*l*.93,-1,s*.38*vv*w),(a*l*.93,-1,s*.38*u*w))
        face(0x8e9c93,(a*l,h,u*w/2),(b*l,h,vv*w/2),(b*l,h,-vv*w/2),(a*l,h,-u*w/2))
    box(steel,-.49*l,h*.5,0,l*.02,h,w*.76)
    for j in range(max(n,1)):
        k=.77-.049*j if n else .12
        x=-.045*l if n else -.31*l
        y=h+1.65+j*3.2
        box(white,x,y,0,k*l,3.28,w*.92)
        box(glass,x,y+.33,0,k*l+.15,1.21,w*.93)
        box(cream,x,y+1.51,0,k*l+.78,.42,w*.96)
        if n and n>1:
            for z in [-.48*w,.48*w]:
                for i in range(-9,10):
                    box(white,x+i*k*l/19,y,z,.44,3.2,1)
    if n==6:
        box(sky,-26,31,0,15,7,11)
        box(tyre,-26,34,0,15.3,1.94,11.24)
        for j in range(6):
            for z in [-12,12]:box(0xef8e31,j*11-44,16,z,8,2.1,2.1)
    elif n==1:
        box(blue,0,h+3.39,0,l*.84,.57,w*.95)
        bar(white,(3,h+3.39,0),(3,h+5.78,0),.15)
    else:
        box(white,-52,18,0,14,17,17)
        box(glass,-52,25,0,16,2.1,26)
        box(white,-52,26.34,0,17,.77,26)
        for i in range(-3,6):
            for j in range(-4,5):
                box([0xaf4332,0xb97f49,0x576459,0x487784,0xb4afa0][(i*2+j)%5],i*12,h+4,j*2.77,11.8,8,2.58)
    emit(name)
# Port administration offices, warehouses and Sakishima observation tower
box(0x9da8a5,0,8,0,55,16,23)
box(0x586e74,0,16.2,0,56,1.3,24)
for s in [-1,1]:
    for i in range(4):
        box(glass,0,2.5+i*3.88,s*11.6,53,1.9,.52)
    for j in range(-8,9):
        box(cream,3.12*j,8,11.9*s,.62,16,.58)
box(white,-16,18.5,3,12,4.2,12)
emit('Office')
box(0xb9bcb5,0,6,0,67,12,29)
for s in [-1,1]:
    face(0x858e8c,(-35,12,15*s),(35,12,15*s),(35,16,0),(-35,16,0))
    face(0xb8bbb3,(33.5*s,12,-15),(33.5*s,12,15),(33.5*s,16,0))
    for j in range(-3,4):
        box(0x637682,j*9,4.7,s*14.53,7,9,.33)
        box(white,j*9,9.8,s*15,8,.32,3.42)
emit('Shed')
box(0x4a697b,0,111,0,47,222,43)
for s in [-1,1]:
    for j in range(-4,5):
        box(0x9caaaa,j*5.5,114,21.6*s,.61,224,.63)
        box(0x9caaaa,23.6*s,114,j*5,.74,224,.6)
    for q in range(49):
        box(0x84989d,0,8+q*4.3,0,47.6,.68,43.78)
    box(0xc3d1d1,0,224,0,50,7,47.6)
    box(0x557288,0,231,0,50,7,47.6)
    bar(white,(s*24,234,-22),(0,256,0),2.6)
    bar(white,(s*24,234,22),(0,256,0),2.6)
emit('Sakishima')
# Unbranded cranes, green belt and light signal house
for s in [-1,1]:
    for z in [-13,13]:
        bar(verm,(s*9,.1,z),(s*8,40,z*.68),2.5)
    box(verm,8*s,54,-16,2.3,28,2)
    box(cream,8*s,40,7,2.6,2.84,81)
    bar(verm,(8*s,66,-16),(8*s,41,45),.78)
    bar(verm,(8*s,66,-16),(8*s,41,-32),.78)
    box(verm,0,42,s*14,22,3,3)
box(white,0,44,-24,17,8,14)
box(yellow,0,30,28,9,2,3)
for s in [-1,1]:bar(tyre,(s*4,31,28),(s*4,40,28),.39)
emit('PortCrane')
import random
rng=random.Random(74)
box(0x6e8c4b,0,-1.3,0,103,4,58)
for j in range(55):
    x,z=rng.uniform(-49,49),rng.uniform(-25,25)
    h=rng.uniform(5,13)
    bar(0x70503c,(x,0,z),(x,h*.61,z),.58)
    c=rng.choice([0x3b7041,0x3e6434,0x507a39,0x578442])
    ring(c,x,h*.34,z,.42,h*.37,h*.36,7)
    ring(c,x,h*.7,z,h*.37,.31,h*.35,7)
emit('Park')
bar(white,(0,-3,0),(0,24,0),2.3,10)
box(steel,0,24,0,6,1.3,6)
box(tyre,0,28,0,5,7,5)
emit('Signal')
for s in [-1,1]:
    box(white,-1.17*s,0,2.52*s,.54,4.74,.12)
    for y in [0,2.1]: box(white,0,y,2.52*s,2.9,.55,.12)
emit('FreeMark')
# Building outlines and the ornamental lagoons of the amusement park.
# Derived from GSI optimal_bvmap-v1, z16. Local offsets in metres.
import json
shapes=json.loads((Path(__file__).with_name('osaka-shapes.json')).read_text())
anchors=[(-78,105),(-148,-29),(87,125),(141,259),(-64,250),(-230,205),(-329,5)]
for r in shapes['buildings']:
    x,z=[sum(axis)/len(axis) for axis in zip(*r)]
    if any((x-a)**2+(z-b)**2<39**2 for a,b in anchors):continue
    h=rng.uniform(6,14)
    c=rng.choice([0xbb9871,0xbbb5a3,0x979488,0xb78b68,0xaa7662])
    for (a,b),(u,vv) in zip(r,r[1:]+r[:1]):
        face(c,(a,-4,b),(a,h,b),(u,h,vv),(u,-4,vv))
        if (a-u)**2+(b-vv)**2>114:bar(cream,(a,h,b),(u,h,vv),.56)
    face(rng.choice([0x777c80,0x9c9a8d,0x85817b]),*[(a,h,b) for a,b in r])
for r in shapes['pools']:
    for (a,b),(u,vv) in zip(r,r[1:]+r[:1]):
        bar(0x897969,(a,2.6,b),(u,2.6,vv),.89)
    face(0x4b929f,*[(a,2.43,b) for a,b in r])
emit('Lagoon')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
