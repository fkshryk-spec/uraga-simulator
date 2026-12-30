"""Low-poly, logo-free port furniture in metres, x east, y north, z up.
Blender 4.5: -b --factory-startup --python-exit-code 1 -P scripts/nagoya.py
Location and dimension notes in IRAGO-LAND.md. Separate instancing from modelling.
"""
import bpy
from math import cos, sin, pi
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
folder=Path(__file__).resolve().parents[1]/'assets'/'nagoya'
folder.mkdir(exist_ok=True)
vertices, faces, colours=[], [], []
def face(c,*ps):
    i=len(vertices)
    vertices.extend(ps)
    faces.append(tuple(range(i,i+len(ps))))
    colours.extend([c]*len(ps))
def shell(c,a,b):
    for i in range(len(a)):
        face(c,a[i-1],a[i],b[i],b[i-1])
    face(c,*a[::-1])
    face(c,*b)
def box(c,x,y,z,w,d,h):
    def ring(s): return [(x+i*w/2,y+j*d/2,z+s*h/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    shell(c,ring(-1),ring(1))
def rod(c,a,b,r,r2=None,n=6):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    def ring(p,r): return [tuple(p+r*(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))) for i in range(n)]
    shell(c,ring(a,r),ring(b,r2 if r2 is not None else r))
def bake(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces); mesh.update()
    colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    pal={c:tuple(((c>>i)&255)/255 for i in [16,8,0])+(1,) for c in set(colours)}
    for i,c in enumerate(colours):colors.data[i].color_srgb=pal[c]
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    print('model',name,len(mesh.polygons))
    vertices.clear();faces.clear();colours.clear()
white,glass,steel,black,red,concrete,amber=0xf3f4ef,0x354854,0x818f98,0x293136,0xcc4438,0xb1b2ac,0xffca66
# One compact car and a separate silhouette for distant parked vehicles.
def car(near):
    box(white,0,0,.64,1.82,4.49,.87)
    def top(w,d,y,z):return [(i*w/2,y+j*d/2,z) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    shell(glass,top(1.8,3.45,-.15,1.07),top(1.5,2.18,-.32,1.49))
    face(white,*top(1.54,2.21,-.32,1.5))
    if not near:return
    for side in [-1,1]:
        for y in [-1.43,1.44]:
            rod(black,(side*.7,y,.34),(side*.95,y,.34),.335,n=8)
            rod(steel,(side*.95,y,.34),(side*.963,y,.34),.179,n=8)
        box(red,side*.64,-2.254,.81,.44,.04,.17)
        box(0xd4e4f2,side*.59,2.251,.81,.55,.04,.15)
        rod(black,(side*.916,-.1,1.06),(side*.75,-.1,1.49),.049,n=4)
    box(black,0,2.258,.49,.89,.03,.29)
    box(black,0,0,.143,1.63,3.95,.19)
car(True);bake('Auto')
car(False);bake('DistantAuto')
# Approximate overview of the tricolour cable-stayed crossing. Two narrow
# parallel bridges to the west, a full-width deck at the centre and east.
def bridge(name,col,L,H,span,w,clearance):
    y=w/2
    d=clearance+2
    box(0x667983,0,0,d,L,w,4)
    box(0x374853,0,0,d+2,L,w-.8,.22)
    for side in [-1,1]:
        box(0xd3d6d4,0,side*y,d+1,L,.9,3.4)
        for s in [-1,1]:
            x=s*span/2
            box(concrete,x,0,1.4,28,w+35,8)
            box(0x545d5e,x,0,5.8,26,w+32,1)
            box(concrete,s*(L*.5-5),side*y*.7,d/2-1,9,10,d+5)
            lo=side*(y+12)
            hi=side*1.8
            rod(col,(x,lo,5),(x,hi,H),7.2,4.9,4)
            rod(col,(x,side*(y+4),d-4),(x,0,d-4),6.5,n=4)
            rod(col,(x,side*8,H*.76),(x,0,H*.76),3,n=4)
            for arm in [-1,1]:
                dist=span/2-14 if arm==-s else (L-span)/2-13
                for j in range(1,18):
                    t=j/17
                    h=H*(.612+.36*t)
                    rod(0xbcc5c6,(x,lo+(hi-lo)*(h-5)/(H-5),h),(x+arm*(29+(dist-29)*t),side*(y-.42),d+1),.54,n=4)
        for j in range(1,20):
            x=L*(j/20-.5)
            box(steel,x,side*(y-.45),d+6,.37,.37,10)
            box(amber,x,side*(y-1.46),d+11,.66,2.74,.52)
    bake(name)
bridge('West',0xcf4239,758,127,405,15,39)
bridge('Central',0xf6f6f1,1170,195,590,33,55)
bridge('East',0x317fbe,700,130,410,33,41)
# Modular deck between bridge endpoints.
box(0x71868c,0,0,0,100,34,4)
for s in [-1,1]:
    box(white,0,s*17,1.4,100,.75,2.9)
    box(concrete,0,s*9,-31,8,8,60)
bake('Viaduct')
# Semi-raised quayside gantry, contrasting cable diagonals legible from the channel.
for s in [-1,1]:
    for t in [-1,1]:
        x,y=s*9,t*14
        box(black,x,y,.65,10,2.4,2.4)
        rod(red,(x,y,1),(s*6,t*12,37),2.2,n=4)
        rod(white,(x,y,9),(-x,y,34),.63,n=4)
        rod(red,(x,y,30),(s*5,-8,64),1.34,n=4)
        rod(steel,(s*5,-8,64),(x,43,37),.33,n=4)
        rod(steel,(s*5,-8,64),(x,-57,66),.29,n=4)
    box(red,s*9,15,37,2,59,3)
    rod(red,(s*9,-14,37),(s*9,-57,66),1.52,n=4)
    rod(white,(s*9,-50,61.3),(s*9,-57,66.2),1.58,n=4)
    box(white,0,s*14,18,19,2.1,2.4)
box(white,0,24,41,14,14,6);box(red,0,-8,64,14,3,2)
for y in [-16,-29,-41,-54]:box(red,0,y,37+(abs(y)-14)*.675,19,1.3,1.4)
bake('Crane')
# Multi-course tanks, stacks and mast lighting. Actual heights are mostly unknown.
rod(0xdfe0d6,(0,0,-1),(0,0,16),20,n=20)
rod(0x9da8a4,(0,0,16),(0,0,17.6),20,5,20)
for h in [1,15.5]:rod(steel,(0,0,h),(0,0,h+.6),20.2,n=20)
box(steel,20.06,0,8,1.35,1.8,17)
bake('Tank')
rod(0xafb3ae,(0,0,-3),(0,0,96),7,3.6,10)
for i in range(5):
    z=55+i*8
    rod(red if i%2==0 else white,(0,0,z),(0,0,z+8),5.4-.33*i,5.2-.33*i,10)
rod(black,(0,0,96),(0,0,96.5),3.3,n=10)
bake('Stack')
rod(steel,(0,0,-1),(0,0,24),.35,.19)
box(steel,0,0,24,4,1,.8);box(amber,0,0,23.48,3.9,.89,.52)
bake('Flood')
# Weathered concrete seawall module with a toe, parapet and caisson joints.
box(0x797d7e,0,0,1,20,8,6.2)
box(0xacaba2,0,0,4.36,20,8.3,.6)
box(0xc6c2b7,0,-3.1,5.55,20,2,2.1)
box(0x5d6262,-9.93,0,2.17,.13,8.11,3.8)
box(0x5e675e,0,0,.13,20,8.23,1.66)
bake('Seawall')
box(concrete,0,0,.5,20,1.3,4.5)
box(0x85817a,0,0,.32,20,1.44,1.35)
box(amber,0,0,2.78,20,.43,.11)
for x in [-9,1]:
    box(black,x,-.81,1.36,1.4,.77,2.5)
    rod(black,(x,0,2.7),(x,0,3.32),.31,n=8)
    rod(0xdaa852,(x,0,3.32),(x,0,3.54),.44,n=8)
bake('Wharf')
# Runway and terminal. Tower crown height from the airport operator.
box(0x6e736f,0,0,.03,60,3500,.06)
for i in range(-29,30):box(white,0,i*58,.08,1.5,28,.05)
for s in [-1,1]:
    box(white,s*28,0,.08,.9,3500,.05)
    for i in range(-6,7):box(white,i*3.6,s*1690,.08,1.9,48,.05)
bake('Runway')
rod(0xd2d4d1,(0,0,-1),(0,0,72),9,6,12)
rod(white,(0,0,71),(0,0,76),6,12,12)
rod(glass,(0,0,76),(0,0,82),12,14,12)
rod(white,(0,0,82),(0,0,83.5),14.5,n=12)
rod(steel,(0,0,83.5),(0,0,86.75),1)
bake('Tower')
box(0xc3cccc,0,0,6,92,30,13)
box(glass,0,0,15,93,31,6)
box(white,0,0,18.5,99,34,1.7)
for j in range(-4,5):
    box(white,j*10,0,14,1.3,31.3,9)
bake('Terminal')
box(white,0,0,0,1,1,1);bake('Slab')
bpy.ops.export_scene.gltf(filepath=str(folder/'harbor.glb'),export_format='GLB',
    use_selection=True,export_yup=True,export_texcoords=False,export_normals=False,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
