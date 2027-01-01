"""Civil display-only OPV, without armament, names or pennant numbers.
blender -b --factory-startup --threads 2 -noaudio --python-exit-code 1 -P scripts/opv90.py -- --preview IMG.png
Use --atlas instead of --preview IMG.png to render just the selection image.
Sources: existing harbour mesh, angular grey scheme confirmed by the operator
https://www.royalnavy.mod.uk/news/2023/february/21/230221-hms-spey-and-qm2
https://www.royalnavy.mod.uk/news/2021/june/18/210618-spey-commissioned
Detail dimensions, opposite-side patches and deck fittings are illustrative.
Metres in simulator coordinates x starboard, y up, z aft.
"""
from math import cos, sin, tau, ceil
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
white, fog, alloy, steel, rubber = 0xf5f5ee, 0xc6d4d8, 0xa2b3ba, 0x4c6773, 0x192836
blue, deep, sky, amber = 0x046995, 0x093954, 0x33c5c3, 0xff9d27
glass, horizon, seal, deck = 0x12354c, 0x436878, 0x142736, 0x708c92
sides = (-1, 1)
points, faces, colors, hinges = [], [], [], []
cache, seen = {}, set()
hinge = 0


def face(col, *verts):
    # Duplicate at colour and hinge boundaries, not per triangle.
    ids = []
    for x, y, z in verts:
        pt = x, -z, y
        key = pt, col, hinge
        if key not in cache:
            cache[key] = len(points)
            points.append(pt)
            colors.append(col)
            hinges.append(hinge)
        ids.append(cache[key])
    for n in range(2, len(ids)):
        tri = ids[0], ids[n-1], ids[n]
        indices = tuple(sorted(tri))
        if len(set(tri)) == 3 and indices not in seen:
            faces.append(tri)
            seen.add(indices)


def connect(col, a, b):
    for i in range(len(a)):
        face(col, a[i-1], a[i], b[i], b[i-1])


def loft(rows, x=0):
    # Height, centred z, width, length, corner chamfer, colour below.
    last = None
    for y, z, w, length, c, col in rows:
        w *= .5
        d = length*.5
        ring = [(x+u, y, z+v) for u, v in [
            (-w, c-d), (-w, d-c), (c-w, d), (w-c, d),
            (w, d-c), (w, c-d), (w-c, -d), (c-w, -d)]]
        if last is None:
            face(col, *ring[::-1])
        else:
            connect(col, last, ring)
        last = ring
    face(col, *last)


def box(col, x, y, z, w, h, d):
    a, b = x-w*.5, x+w*.5
    p, q = z-d*.5, z+d*.5
    lo = [(a, y-h*.5, p), (a, y-h*.5, q), (b, y-h*.5, q), (b, y-h*.5, p)]
    hi = [(i, j+h, k) for i, j, k in lo]
    face(col, *lo[::-1])
    face(col, *hi)
    connect(col, lo, hi)


def rod(col, a, b, r, n=5, end=None):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    dirs = [u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    lo, hi = [a+r*t for t in dirs], [b+(end or r)*t for t in dirs]
    connect(col, lo, hi)
    if n > 5:
        face(col, *lo[::-1])
        face(col, *hi)


import sys
root=Path(__file__).resolve().parents[1]
bpy.ops.import_scene.gltf(filepath=str(root/'assets/harbor/visit-fleet.glb'))
source=bpy.data.objects['spey'].data
paint=source.color_attributes[0]

grey,plating,pale,dark,navy=0x858f98,0x75818c,0xb1bbc4,0x373f47,0x1b2c3a
# Import the actual ship from the visit pack. Cut out its two identifier
# meshes by their original paint, and remove the complete forecastle mount.
numbers=weapon=0
for poly in source.polygons:
    vs=[source.vertices[k].co for k in poly.vertices]
    coords=[(x,h,-y) for x,y,h in vs]
    x,y,z=map(lambda v:sum(v)/len(v),zip(*coords))
    rgb=tuple(round(c**(1/2.2)*255) for c in paint.data[poly.vertices[0] if paint.domain=='POINT' else poly.loop_start].color[:3])
    col=rgb[0]*65536+rgb[1]*256+rgb[2]
    if any(lo<z<hi and max(abs(c-((ref>>shift)&255)) for c,shift in zip(rgb,(16,8,0)))<3
           for lo,hi,ref in [(-33,-27,0x29313b),(33,40,0x222931)]):
        numbers+=1
        continue
    if -34.5<z<-28.2 and abs(x)<1.32 and y>6.8 and max(abs(a) for a,b,c in coords)<1.35 and col in (0x5e686e,0x80878d,0x9ca7af):
        weapon+=1
        continue
    # Discard flat glass painted outside the old front and side walls.
    if 15.6<y<16.9 and -20.3<z<-15.8 and col==0x28373f:
        continue
    face(col,*coords)
    # The unseen side was unpainted in the port-only pack. Mirror paint
    # geometry for this generic civilian-facing variant, not historical fact.
    if x>0 and col in (0x525e6b,0xa5b3bf,0x9caeb9,0x4d555d,0x242a30,0x545f69,0x606e7a):
        face(col,*[(-a,b,c) for a,b,c in reversed(coords)])
print('removed',numbers,weapon,flush=True)
assert numbers and weapon
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
# Forward-sloping bridge glazing, individual transoms and sun visor.
loft([(15.23,-16.75,11.03,6.3,.83,grey),(15.62,-16.75,11.07,6.35,.86,pale),
      (16.83,-16.83,11.32,6.78,.85,navy),(17.04,-16.83,11.49,6.95,.86,pale)])
for i in range(-5,6):
    rod(plating,(i*.936,15.6,-19.95),(i*.958,16.87,-20.25),.078,6)
for i in range(-4,6):
    x=(i-.5)*.946
    rod(dark,(x-.14,15.66,-20.0),(x+.22,16.6,-20.25),.025)
    rod(dark,(x-.04,16.25,-20.17),(x+.38,16.63,-20.27),.023)
def rail(a,b,h=.93):
    a,b=Vector(a),Vector(b)
    for offset in [.48,h]:
        d=Vector((0,offset,0))
        rod(pale,a+d,b+d,.028)
    steps=ceil((a-b).length/1.6)
    for i in range(steps+1):
        v=a+(b-a)*i/steps
        rod(grey,v,v+Vector((0,h,0)),.042)
def tire(x,y,z,r,col):
    for i in range(12):
        def rim(t):return x,y+r*cos(t*tau/12),z+r*sin(t*tau/12)
        rod(col,rim(i),rim(i+1),r*.19)
for s in sides:
    for j in range(6):
        rod(pale,(s*5.56,15.62,-19.04+j*.9),(s*5.68,16.84,-19.34+j*1.02),.07,6)
    # Bridge wing, rail and signal lamp.
    box(plating,s*5.71,15.13,-16.8,1.43,.26,4.76)
    rail((s*6.35,15.24,-19.09),(s*6.35,15.24,-14.51))
    rail((s*5.58,15.24,-19.1),(s*6.35,15.24,-19.1))
    rod(0x136945 if s>0 else 0xb72b1c,(s*6.11,16.19,-18.94),(s*6.11,16.42,-18.94),.136,8)
    # Access ladder, raised doors, ventilation on the side of the bridge.
    for z in (-15.37,-14.56):
        rod(pale,(s*5.98,6.24,z),(s*5.20,11.32,z),.052)
    for i in range(14):
        x=s*(5.95-.054*i)
        rod(grey,(x,6.4+i*.35,-15.37),(x,6.4+i*.35,-14.56),.044)
    for j in range(5):
        box(dark,s*5.79,9.28+j*.22,-19.92,.11,.136,2.33)
    box(plating,s*5.0,12.8,-12.7,.18,2.17,1.18)
    box(navy,s*5.12,13.11,-12.7,.062,.48,.65)
    tire(s*5.79,12.74,-9.8,.38,0xd66b40)
    # Cradle brackets and enclosed life-raft pods.
    for z in (-.92,3.8):
        rod(plating,(s*4.13,5.49,z),(s*5.51,7.6,z),.148)
        rod(dark,(s*3.75,7.52,z),(s*5.6,7.52,z),.12)
    for z in (-1,1,3):
        rod(0x23313e,(s*5.72,8.1,z-.94),(s*5.72,8.1,z+.94),.215,8)
    for i in range(4):
        z=-10.88+i*.92
        rod(fog,(s*4.55,12.23,z),(s*5.48,12.23,z),.33,9)
        rod(steel,(s*5.03,12.23,z),(s*5.14,12.23,z),.346,9)
    # Twin intake grills, exhaust trunk, flight deck safety net.
    for i in range(12):
        y=8.35+i*.31
        box(dark,s*(2.43-.04*i),y,7.62,.18,.19,2.78)
    for j in range(3):
        x=s*(.7+j*.94)
        rod(dark,(x,15.41,8.3),(x,15.84,8.44),.4,10)
        rod(rubber,(x,15.83,8.44),(x,15.86,8.44),.32,10)
    for i in range(9):
        z=18+2.7*i
        x=s*(6.4-.014*i*i)
        box(pale,x,5.19,z,.33,.075,1.41)
    # Bow ground tackle, fairleads and transverse hatches.
    rod(plating,(s*1.26,7.38,-36.1),(s*1.26,8.05,-36.1),.52,12)
    rod(dark,(s*1.26,7.84,-36.1),(s*.78,8.1,-40.48),.105,7)
    rod(pale,(s*.82,7.93,-40.48),(s*.82,8.22,-40.48),.31,8)
    for z in (-29,-31):
        loft([(6.51,z,1.19,1.38,.16,plating),(7.18,z,1.1,1.29,.14,grey)],s*1.58)
    for i in range(11):
        z=-6+i*2.17
        rod(navy,(s*6.44,3.57,z),(s*6.62,3.57,z),.17,9)
    for i in range(7):
        z=19.1+3.1*i
        x=s*(6.44-.019*i*i)
        box(dark,x,4.18,z,.24,.53,1.06)
        box(pale,x,4.46,z,.25,.071,1.15)
# Terminal changes are made on the single imported ship, including deck gear.
rod(pale,(-1.76,17.92,-17.59),(1.76,17.92,-17.59),.085)
rod(grey,(0,17.14,-17.59),(0,17.92,-17.59),.14,8)
for z,y in [(-6.19,25.92),(-6.19,29.03)]:
    rod(pale,(0,y,z),(0,y+.93,z),.22,8)
    box(pale,0,y+.97,z,4.14,.29,.54)

for s in sides:box(0xd8d8bc,s*1.15,5.13,29.55,.32,.035,3.04)
box(0xd8d8bc,0,5.13,29.55,2.3,.035,.32)

# Preserve one shared, centered vertex-color mesh, metres and Y-up export.
mn=min(p[0] for p in points)
mx=max(p[0] for p in points)
points=[((x-(mx+mn)/2)*13.5/(mx-mn),y,z) for x,y,z in points]
mesh=bpy.data.meshes.new('opv90')
mesh.from_pydata(points,[],faces)
mesh.validate()
mesh.update()
obj=bpy.data.objects.new('opv90',mesh)
bpy.context.collection.objects.link(obj)
paint=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
for i,col in enumerate(colors):
    paint.data[i].color_srgb=[((col>>b)&255)/255 for b in (16,8,0)]+[1]
atlas='--atlas' in sys.argv
if not atlas:
    target=root/'assets/fleet/opv90.glb'
    bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_yup=True,
        export_attributes=False,export_texcoords=False,export_normals=True,
        export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print('OPV:',len(faces),target.stat().st_size,flush=True)
if atlas or '--preview' in sys.argv:
    out=root/'assets/atlas/opv90.webp' if atlas else Path(sys.argv[sys.argv.index('--preview')+1]).resolve()

    material=bpy.data.materials.new('proof-vertex-colour')
    material.use_nodes=True
    vertex=material.node_tree.nodes.new('ShaderNodeVertexColor')
    vertex.layer_name='COLOR_0'
    bsdf=material.node_tree.nodes.get('Principled BSDF')
    material.node_tree.links.new(vertex.outputs['Color'],bsdf.inputs['Base Color'])
    bsdf.inputs['Roughness'].default_value=.53
    obj.data.materials.append(material)
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.device='CPU'
    scene.cycles.samples=12 if atlas else 5
    scene.cycles.use_denoising=True
    scene.render.resolution_x=640 if atlas else 1440
    scene.render.resolution_y=360 if atlas else 810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='WEBP' if atlas else 'PNG'
    if atlas:
        scene.render.image_settings.color_mode='RGB'
        scene.render.image_settings.quality=93
    scene.view_settings.view_transform='AgX'
    bpy.ops.object.light_add(type='SUN',location=(12,16,24))
    sun=bpy.context.object
    sun.data.energy=2.3
    sun.rotation_euler=(Vector((0,0,0))-sun.location).to_track_quat('-Z','Y').to_euler()
    sun.data.angle=.18
    world=bpy.data.worlds.new('Cool sky')
    scene.world=world
    world.color=(.28,.37,.5)
    bpy.ops.object.camera_add()
    camera=bpy.context.object
    scene.camera=camera
    camera.data.type='ORTHO'
    camera.data.ortho_scale=102
    camera.location=(85,43,36)
    camera.rotation_euler=(Vector((0,0,13))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(out)
    bpy.ops.render.render(write_still=True)
