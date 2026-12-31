"""Blender 4.5 background. X follows shore, Y faces water. Section sizes are estimates.
Coast geometry uses the simulator's existing line. No photographic textures."""
import sys, bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import pi, sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
project=Path(__file__).resolve().parents[1]
proof=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else None
rng=random.Random(67)
source=Path(__file__).with_name('visitor_landing.py').read_text(encoding='utf8')
exec(source[source.index('steel='):source.index('# Matched pairs')])
mat.name='Harbour colours'
dry=0xb7afa3
lime=0xdbd4bf
iron=0x393831
alga=0x53503d
wet=0x3e3d36
rust=0x805e47
# Concrete courses and a fine galvanized screen. Cast shadow at coping.
def net():
    for x in (.038,3.04):
        block(0x969a98,x,-.22,3.33,.089,.089,2.13)
        tube(0xaeafa6,(x,-.22,4.35),(x,.04,4.76),.034,n=4)
    for y,z in [(-.22,2.46),(-.22,4.34),(.04,4.74)]:
        block(0xacb0ae,3,y,z,6,.052,.055)
    for i in range(27):
        a=i*.22
        for u,b in [(a,a+.49),(a+.49,a)]:
            face(0x888985,(u,-.228,2.45),(u+.016,-.228,2.45),(b+.016,-.228,4.34),(b,-.228,4.34))
def stem(c,h=1.68):
    block(wet,3,-.36,-.66,6.006,1.18,2.64)
    block(c,3,-.34,(.66+h)/2,5.984,1.24,h-.66)
    block(0x534e45,3,-.31,h+.045,6,1.23,.094)
    block(dry,3,-.27,(2.24+h)/2,5.994,1.39,2.24-h)
    block(0xd2cabb,3,-.26,2.287,5.985,1.48,.096)
    block(0x787369,3,-1.52,2.124,6,1.36,.105)
    for n in range(18):
        x=n/3
        y=.286
        face(rng.choice([0x6f6954,0x615c48,0x827b60,0x898067]),(x,y,.46),(x+.338,y,.46),(x+.338,y,.7+rng.random()*.17),(x,y,.81+rng.random()*.15))
        if n%3==1:
            face(0x817766,(x,.294,h-.02),(x+.155,.294,h-.02),(x+.12,.294,h-.21-rng.random()*.62))
for name in ['Salt','Pile','Spout','Drain']:
    pile=name=='Pile'
    stem(0xbdb5a0 if not pile else iron,1.54 if pile else 1.96)
    if pile:
        for i in range(9):
            x=(i+.5)/1.5
            col=rng.choice([0x514c43,0x474943,0x41423c])
            for z0,z1,c in [(-1.44,.51,0x33342d),(.51,1.54,col)]:
                for a,b in [((-.305,.29),(-.218,.394)),((-.218,.394),(.214,.394)),((.214,.394),(.305,.29))]:
                    face(c,(x+a[0],a[1],z1),(x+b[0],b[1],z1),(x+b[0],b[1],z0),(x+a[0],a[1],z0))
            face(rust,(x+.15,.399,1.52),(x+.208,.399,1.52),(x+.18,.399,.55+rng.random()*.65))
    if name=='Spout':
        for x in (1.6,4.44):
            block(0x504f49,x,.33,.4,.196,.16,2.48)
        for i in range(14):
            a,b=2*pi*i/14,2*pi*(i+1)/14
            tube(0x242423,(3+cos(a)*.37,.42,1.35+sin(a)*.37),(3+cos(b)*.37,.42,1.35+sin(b)*.37),.114,n=6)
    if name=='Drain':
        block(0x67605a,3,.32,1.38,1.48,.11,1.14)
        block(0x232623,3,.39,1.36,1.21,.08,.86)
        block(dry,3,.49,1.92,1.62,.49,.18)
    net()
    emit(name)
# Alternating exposed ledges below the woodland.
for j in range(2):
    for i,col in enumerate([wet,alga,0x90816a,0xcab88e,0xaf9a79,0xb7aa8e,0x89816c]):
        p=[]
        for k in range(9):
            p.append((k*.75,(2.22-i*.214)+rng.uniform(-.18,.15),[-.36,.48,.85,1.12,1.43,1.97,2.38][i]+.13*sin(k*.66+j)+rng.random()*.09))
        if i:
            for k in range(8):
                face(col,p[k],p[k+1],last[k+1],last[k])
        else:
            for k in range(8):face(wet,p[k],p[k+1],((k+1)*.75,2,-2),(k*.75,2,-2))
        last=p
    for k in range(8):
        face(0x767253,p[k],p[k+1],((k+1)*.75,-.6,2.14),(k*.75,-.6,2.14))
    emit('Ledge'+str(j))
# Short pier and a sloping deck at the cut, on discrete posts.
for x in (-1.27,1.27):
    for y in (1.7,5.5,9.3,13.1):
        tube(0x454338,(x,y,-2),(x,y,2.21-y*.086),.173,n=8)
        tube(0x716f62,(x,y,.76),(x,y,2.23-y*.086),.168,n=8)
    tube(0x797772,(x,0,2.13),(x,13.65,.954),.19,n=4)
for i in range(23):
    y=.3+i*.59
    block(0x867f73 if i%3 else 0x959186,0,y,2.268-y*.086,3.32,.605,.166)
emit('Slip')
# 10 m marine sections. Submerged spans keep the historic dips and dark waterline.
for name,top,w in [('Stone',.57,8),('Drowned',-.44,8),('Crown',2.1,13)]:
    block(0x4e4c43,5,0,(top-3.5)/2,10.03,w,top+3.5)
    for i in range(5):
        block(0x857f71 if i%2 else 0x7a7870,1+2*i,0,top+.09,1.967,w-.27,.19)
    if name=='Crown':
        block(0x8d877d,5,w*.39,top+.47,10,.85,.92)
        block(0xaea79b,5,w*.39,top+.965,9.98,1.15,.11)
        for sign in (-1,1):
            block(0x938d80,5,sign*(w/2-.02),1.54,9.93,.17,1.15)
            block(0x413e37,5,sign*(w/2+.015),.4,9.95,.045,.66)
    emit(name)
# Harbour lights. Platform details are schematic. Existing focus heights and rhythms retained.
for number,h,base in [(2087,20,2.5),(2073,13,3.1),(2088,10,1.6)]:
    red=0xc33127 if number!=2088 else 0xdbd9ce
    trim=0xdc4a37 if number!=2088 else 0xf0efec
    w={2087:17.8,2073:12,2088:9}[number]
    block(wet,0,0,-1.19,w,w,3.62)
    block(0xb1afa1,0,0,(base+.34)/2,w+.12,w+.12,base-.90)
    block(0xd4d1bf,0,0,base-.14,w+.46,w+.46,.28)
    for side in (-1,1):
        for i in range(8):
            x=w*(i/8-.5)
            post(x,side*w/2,base,.98,.052,0x99988e)
            post(side*w/2,x,base,.98,.052,0x99988e)
        for z in (base+.54,base+1):
            block(0xbab9ae,0,side*w/2,z,w,.063,.065)
            block(0xbab9ae,side*w/2,0,z,.063,w,.065)
    if number==2087:
        block(0xe3dbcb,0,0,base+1.38,8.9,8.76,2.86)
        block(0xa89c91,0,0,base+2.91,9.06,8.96,.21)
        for sign in (-1,1):
            for x in (-2,0,2):
                block(steel,x,sign*4.435,base+1.59,1.15,.14,1.02)
        for i in range(4):
            z=base+2.95+i*2.94
            width=5.3-i*.32
            block(red,0,0,z+1.46,width,width,2.96)
            for sign in (-1,1):
                block(0x5c4141,0,sign*(width/2+.01),z+1.2,.72,.085,1.12)
                block(0x5c4141,sign*(width/2+.01),0,z+1.2,.085,.72,1.12)
        block(trim,0,0,17.92,4.5,4.5,1.16)
    else:
        tube(red,(0,0,base),(0,0,h-1.2),1.91,1.12,24)
        block(steel,0,1.79,base+1,.98,.14,2.02)
        tube(trim,(0,0,base+.17),(0,0,base+.36),2.03,n=24)
    y=h-(1.61 if number==2087 else 1.16)
    r=3.25 if number==2087 else 2.02
    tube(trim,(0,0,y-.31),(0,0,y),r-.32,r,24)
    for i in range(18):
        a,b=i*pi/9,(i+1)*pi/9
        x,d=.95*r*cos(a),.95*r*sin(a)
        post(x,d,y,1,.049,trim)
        for z in [y+.5,y+1]:tube(trim,(x,d,z),(.95*r*cos(b),.95*r*sin(b),z),.039,n=5)
    tube(red,(0,0,y),(0,0,h-.32),r*.38,n=18)
    tube(0x485961,(0,0,h-.32),(0,0,h+.48),r*.33,n=18)
    tube(trim,(0,0,h+.48),(0,0,h+.97),r*.44,.14,18)
    post(0,0,h+.97,.69,.048,steel)
    emit('Aid'+str(number))
dest=project/'assets/harbor/visit-edges.glb'
print('EDGE_ASSET',len(bpy.context.scene.objects),sum(len(o.data.polygons) for o in bpy.context.scene.objects))
bpy.ops.export_scene.gltf(filepath=str(dest),export_format='GLB',export_vertex_color='ACTIVE',export_materials='EXPORT',export_cameras=False,export_lights=False)
if proof:
    scene=bpy.context.scene
    for i,name in enumerate(['Salt','Pile','Spout','Drain','Ledge0','Ledge1','Slip','Stone','Drowned','Crown','Aid2087','Aid2073','Aid2088']):
        obj=bpy.data.objects[name]
        obj.location=[(i*6,0,0) if i<6 else ((6,0,0) if i==6 else ((14*(i-7),-11,0) if i<10 else ((17*(i-10),-26,0))))][0]
    scene.world=bpy.data.worlds.new('sky')
    scene.world.color=(.4,.5,.58)
    scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=True
    scene.render.resolution_x=1100;scene.render.resolution_y=680;scene.render.resolution_percentage=100
    bpy.ops.object.light_add(type='SUN',location=(15,7,24))
    bpy.context.object.data.energy=2.85;bpy.context.object.rotation_euler=(.54,.42,.04)
    bpy.ops.object.camera_add(location=(42,60,28))
    cam=bpy.context.object;scene.camera=cam
    cam.rotation_euler=(Vector((17,-10,7.3))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=44
    bpy.ops.wm.save_as_mainfile(filepath=str(proof/'edges.blend'))
    scene.render.filepath=str(proof/'edges.png');bpy.ops.render.render(write_still=True)
