"""Background Blender 4.5. Rebuild the north finger on its existing chart footprint.
Only comparative dimensions from the head-on and quarter views are available.
Coordinates are model metres. No photos or identifying marks in the asset.
"""
from pathlib import Path
from mathutils import Vector
from math import sin, cos, pi, atan2, hypot
import bpy, bmesh, math, sys, random
project=Path(__file__).resolve().parents[1]
out=project/'assets'/'harbor'
proof=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else None
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.import_scene.gltf(filepath=str(out/'winter-tools.glb'))
# Keep the south pier and the unmodified lamps. Do not put another deck over the old one.
for ob in list(bpy.context.scene.objects):
    if ob.name not in ('Y-1-Y-2-Y-3-Y-4','pier-luminaires'):
        bpy.data.objects.remove(ob,do_unlink=True)
        continue
    bm=bmesh.new()
    bm.from_mesh(ob.data)
    bmesh.ops.delete(bm,geom=[v for v in bm.verts if v.co.x < -100],context='VERTS')
    bm.to_mesh(ob.data)
    bm.free()
    ob.name='Pier12' if ob.name.startswith('Y-') else 'Light12'
source=Path(__file__).with_name('visitor_landing.py').read_text(encoding='utf8')
exec(source[source.index('steel='):source.index('# Matched pairs')])
rng=random.Random(25)
# The outer face is the local Y axis. PortLayout retained, including the small taper.
L=hypot(89.82,156.5)
s,c=89.82/L,156.5/L
def proj(x,z):
    dx,dz=x+9049.63,z+4434.66
    return (dx*c+dz*s,dx*s-dz*c)
u0,y0=proj(-9032.7,-4427.1)
u1,y1=proj(-8944.3,-4584.3)
def edge(y):
    return u0+(u1-u0)*((y-y0)/(y1-y0))
W=edge(L)
wet=0x343b39
def slab(y,a,z,b,col):
    corners=[(0,y),(edge(y),y),(edge(a),a),(0,a)]
    for (x1,d1),(x2,d2) in zip(corners,corners[1:]+corners[:1]):
        face(col,(x1,d1,z),(x2,d2,z),(x2,d2,b),(x1,d1,b))
    face(col,*[(x,d,b) for x,d in corners])
    face(wet,*[(x,d,z) for x,d in corners[::-1]])
# Deck thickness and open bays from the exposed edge. Top and waterline datum unchanged.
slab(0,L,2.30,3.10,0x898178)
n=12
for i in range(n):
    y=L-i*(L/n)
    slab(y-L/n+.018,y,3.10,3.20,rng.choice([0xa39e93,0xada799,0xa49e93,0xaea799]))
    for side in (-1,1):
        x=0 if side<0 else edge(y)
        q=x-side*.95
        # Pile, crosshead, wet band, projecting rubbing frame and dark twin liners.
        for j in (0,1):
            post(q-side*j*1.58,y-1.05,-1.55,2.06,.57,0x323a37)
            post(q-side*j*1.58,y-1.05,.51,1.48,.56,0x625e56)
        block(0x686255,q-side*1.06,y-1.05,1.99,4,1.8,.68)
        block(0x847869,q,y-1.05,1.43,1.8,2.07,2.51)
        block(wet,q,y-1.05,.06,1.84,2.10,.97)
        for j in (-1,1):
            block(0x292d2b,x+side*.135,y-1.05+j*.71,1.38,.44,.26,2.93)
            block(0x534438,x+side*.355,y-1.05+j*.71,1.54,.12,.092,2.73)
        block(0x343435,x+side*.08,y-1.05,1.48,.25,1.32,2.61)
        # Capped steel bollard and foot. Pale upper flange, dark throat.
        x-=side*1.23
        block(0x605e58,x,y-1.07,3.242,.93,.97,.084)
        tube(0x807869,(x,y-1.07,3.28),(x,y-1.07,3.46),.39,.21,14)
        tube(0x83796b,(x,y-1.07,3.46),(x+side*.076,y-1.07,3.68),.21,.25,14)
        tube(0xe5dfcf,(x+side*.076,y-1.07,3.68),(x+side*.076,y-1.07,3.78),.35,.31,16)
        for j in range(5):
            x1=0 if side<0 else edge(y-j*3)
            block(rng.choice([0x716658,0x948b7a,0x978b7c]),x1-side*.06,y-j*3-1.4,2.965,.16,2.79,.32)
# P0025: opening between two end cheeks, dark central stain and capped corner stacks.
block(0x776f62,W/2,L-.21,2.10,W,.45,2.10)
block(0x5b564e,W/2,L+.022,1.19,W,.03,.28)
for i in range(6):
    x=.98+(W-1.96)*i/5
    post(x,L-.87,-1.50,2.76,.54,0x333a38)
for i in range(70):
    x=rng.uniform(.3,W-.3)
    h=rng.uniform(.04,.67)
    block(rng.choice([0x685f55,0x7a7367,0x70695e]),x,L+.021,3.12-h/2,rng.uniform(.015,.16),.015,h)
for x in (1.15,W-1.15):
    block(0x60584c,x,L-.13,1.47,2.29,.51,2.9)
    for z in (.28,1.04,1.80,2.56):
        tube(0x1c2021,(x-.94,L+.19,z),(x+.94,L+.19,z),.35,.35,14)
        for j in (-1,1):
            tube(0x353836,(x+j*.78,L+.19,z),(x+j*.91,L+.19,z),.38,.38,14)
for x in (W*.33,W*.66):
    block(0x735f46,x,L-.87,3.25,1,.76,.10)
    post(x,L-.87,3.30,.26,.218,0x6b6762)
    post(x,L-.87,3.56,.10,.307,0xdedcd4)
# A narrow pole and two rising branches visible against the ship in the end view.
for y in (L-9.3,L-62,L-119,L-172):
    x=edge(y)/2
    post(x,y,3.2,.61,.25,0x726e63)
    post(x,y,3.81,6.48,.095,0x8e9193)
    for side in [-1,1]:
        curve(0xb2afaa,[(x+side*1.82*(1-cos(t*pi/2)),y,10.29+1.45*sin(t*pi/2)) for t in [i/8 for i in range(9)]],.059)
        block(0x6d7077,x+side*1.82,y,11.76,.79,.26,.18)
        block(0xded5bf,x+side*1.82,y,11.64,.72,.25,.06)
pier=emit('Pier34')
bpy.ops.export_scene.gltf(filepath=str(out/'visit-quay.glb'),export_format='GLB',export_vertex_color='ACTIVE',export_texcoords=False,export_animations=False,export_yup=True)
print('deck',L,W,'meshes',[(o.name,len(o.data.vertices)) for o in bpy.context.scene.objects])
if proof:
    proof.mkdir(parents=True,exist_ok=True)
    scene=bpy.context.scene
    for o in scene.objects:o.hide_render=o!=pier
    scene.world=bpy.data.worlds.new('sky');scene.world.color=(.38,.48,.61)
    scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
    scene.render.resolution_x=1280;scene.render.resolution_y=720;scene.render.resolution_percentage=100
    bpy.ops.object.light_add(type='SUN',location=(-20,L+15,45));bpy.context.object.data.energy=2.5;bpy.context.object.rotation_euler=(-.44,-.85,.17)
    bpy.ops.object.camera_add(location=(-23,L+26,9.7));cam=bpy.context.object;scene.camera=cam
    cam.rotation_euler=(Vector((7,L-6,3))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens=47;cam.data.clip_end=800
    bpy.ops.wm.save_as_mainfile(filepath=str(proof/'pier.blend'))
    scene.render.filepath=str(proof/'pier.png');bpy.ops.render.render(write_still=True)
