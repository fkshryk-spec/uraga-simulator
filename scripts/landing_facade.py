"""Exterior cladding at the visitor landing, Blender 4.5.

Run in background with --factory-startup -P scripts/landing_facade.py.
Optional -- <review directory> saves the editable scene and a camera view.
Metres, +X along the quay, +Y towards the water, Z up from sea level.
The three-storey front, stepped terrace, glass gable and tower are estimates
from six oblique waterside photographs, not a measured architectural survey.
No lettering, photography, interior layout or navigation geometry included.
"""
import math
import random
import sys
from pathlib import Path
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
project = Path(__file__).resolve().parents[1]
rng = random.Random(207)
floor = 2.25
stone, white, cream = 0xacaaa2, 0xf9f8f2, 0xe6e2d8
frame, shade, rail = 0x2d3038, 0x1f232a, 0x49464a
tau = math.tau
mat = bpy.data.materials.new('Exterior finishes')
mat.use_nodes = True
nt = mat.node_tree
surface = nt.nodes.get('Principled BSDF')
surface.inputs['Roughness'].default_value = .75
attr = nt.nodes.new('ShaderNodeVertexColor')
attr.layer_name = 'COLOR_0'
nt.links.new(attr.outputs['Color'], surface.inputs['Base Color'])
points, faces, colors = {}, [], []
triangles = 0

def face(col, *p):
    f = tuple(points.setdefault(tuple(round(x, 4) for x in v), len(points)) for v in p)
    if len(set(f)) != len(f):
        raise ValueError('Degenerate face')
    faces.append(f)
    colors.append(col)

def emit(name):
    global triangles
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(list(points), [], faces)
    mesh.update()
    if mesh.validate(verbose=True):
        raise ValueError('Invalid geometry in '+name)
    layer = mesh.color_attributes.new(name='COLOR_0', type='BYTE_COLOR', domain='CORNER')
    for f, c in zip(mesh.polygons, colors):
        gain = .96 + f.normal.z * .04 - .045 * f.normal.x
        color = tuple(min(1., gain * ((c >> s) & 255) / 255.) for s in (16, 8, 0)) + (1.,)
        for i in f.loop_indices:
            layer.data[i].color_srgb = color
    mesh.materials.append(mat)
    bpy.context.collection.objects.link(bpy.data.objects.new(name, mesh))
    count = sum(len(f)-2 for f in faces)
    print(name, count, 'triangles')
    triangles += count
    faces.clear()
    colors.clear()
    points.clear()

def solid(c, a, b, back, front, base, top):
    p = [(x,y,z) for z in (base,top) for x,y in ((a,back),(b,back),(b,front),(a,front))]
    for row in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        face(c, *(p[i] for i in row))

def panel(c, a, b, y, bottom, top):
    face(c, (b,y,bottom), (a,y,bottom), (a,y,top), (b,y,top))

def beam(c, start, end, width):
    a, b = Vector(start), Vector(end)
    v = (b-a).normalized()
    r = v.cross(Vector((0,1,0) if abs(v.y)<.9 else (0,0,1))).normalized()*width*.5
    s = v.cross(r)
    corners = [r+s, s-r, -r-s, r-s]
    for j, u in enumerate(corners):
        w = corners[j-1]
        face(c, a+w, a+u, b+u, b+w)
    face(c, *(b+u for u in corners))
    face(c, *(a+u for u in reversed(corners)))

def windows(x0,x1,y,z0,z1,n,tones,split=.38):
    # Inset panes on a dark surround, a second reflected tone above each transom.
    panel(shade, x0, x1, y, z0, z1)
    pitch = (x1-x0)/n
    middle = z0+(z1-z0)*split
    for j in range(n):
        x = x0+j*pitch
        a, b = x+.065, x+pitch-.065
        panel(rng.choice(tones[:3]), a,b,y+.023,z0+.08,middle-.045)
        panel(rng.choice(tones[1:]), a,b,y+.023,middle+.045,z1-.075)
        if j%4 == 0:
            solid(frame, x-.07,x+.07,y-.03,y+.12,z0,z1)

def fence(x0,x1,y,z0,z1,count,first=0):
    for i in range(first,count+1):
        t = i/count
        x, z = x0+t*(x1-x0), z0+t*(z1-z0)
        beam(rail, (x,y,z), (x,y,z+1.07), .06)
    for h in (.36,.7,1.04):
        beam(rail, (x0,y,z0+h), (x1,y,z1+h), .052)

# Right-hand front. On the near-frontal view the width/height is 205/138.
# The two pale floor bands are separated by ~37 image pixels. Individual
# panes have a lower reflecting band, as seen in a closer oblique view.
a, b, y = -27.5, -1.8, -5.98
H = floor + (b-a)*138/205
solid(frame,a,b,-8.4,y,1.68,H)
for i, z in enumerate((floor,6.91,11.57)):
    windows(a+.23,b-.23,y+.025,z+.04,z+3.19,17,
            [0x4e5962,0x56626f,0x707e86,0x828e93,0x949792] if i else
            [0x30363d,0x37414a,0x4b5559,0x636769,0x505b65])
    if i<2:
        solid(white,a-.045,b+.045,y-.03,y+.18,z+3.71,z+4.66)
        solid(shade,a,b,y+.002,y+.095,z+3.52,z+3.71)
    for j in range(5):
        u = a+.18 + j*(b-a-.36)/4
        solid(frame,u-.095,u+.095,y,y+.18,z,z+3.58)
for j in range(5):
    v = H-4.17+j*.71
    panel((0xeeeefa,0xf2f2f0,0xf3f3f1,0xf4f3f1,0xf6f6f4)[j],a,b,y+.055,v,v+.71)
solid(rail,a-.09,b+.09,-8.43,y+.16,H-.23,H)
solid(0x949597,a+.25,b-.25,-8.23,y-.28,H,H+.025)
solid(shade,a-.02,b+.02,y,y+.06,floor-.08,floor+.1)
# The quay corner is glazed on its return faces too.
for z in (floor,6.91,11.57):
    for j in range(2):
        v = -8.38+1.19*j
        face(0x505860,(a-.02,v,z+.11),(a-.02,v,z+3.11),
             (a-.02,v+1.09,z+3.11),(a-.02,v+1.09,z+.11))
        face(0x57646b,(b+.02,v,z+.11),(b+.02,v+1.09,z+.11),
             (b+.02,v+1.09,z+3.11),(b+.02,v,z+3.11))
    if z<10:
        solid(white,a-.075,a,-8.4,y,z+3.71,z+4.66)
        solid(white,b,b+.075,-8.4,y,z+3.71,z+4.66)
solid(white,b,b+.052,-8.4,y,H-4.17,H-.68)
emit('Three storey waterfront')

# The oblique waterside view shows open black return stairs against a
# light wall. Only the visible exterior is modelled. Tread counts and
# spacing are inferred from the facade's floor bands.
iron=0x21232c
solid(frame,-3.42,b,-15.83,-8.4,1.88,H)
solid(0xebe8de,b,b+.025,-15.55,-9.9,2.26,H-.65)
for i in range(7):
    z=floor+2.33*i
    front=i%2==0
    p,q=(-9.37,-8.22) if front else (-13.035,-11.91)
    solid(iron,-1.79,.52,p,q,z-.22,z)
    lip=q-.04 if front else p+.04
    for x in (-1.68,-.64,.46):
        beam(iron,(x,lip,z),(x,lip,z+1.06),.053)
    for dh in (.53,1.04):
        beam(iron,(-1.7,lip,z+dh),(.48,lip,z+dh),.05)
        beam(iron,(.46,p,z+dh),(.46,q,z+dh),.05)
    u,v=(-9.37,-11.91) if front else (-11.91,-9.37)
    x0,x1=(.46,-.55) if front else (-.65,-1.68)
    for k in range(11):
        t=u+(v-u)*(k+.5)/11
        h=z+2.33*(k+.5)/11
        solid(0x353640,x1,x0,t-.113,t+.113,h-.067,h)
    for x in (x0,x1):
        beam(iron,(x,u,z-.08),(x,v,z+2.25),.127)
        for j in range(4):
            y=u+(v-u)*j/3
            s=z+2.33*j/3
            beam(iron,(x,y,s-.06),(x,y,s+1.055),.049)
        for dh in (.53,1.04):
            beam(iron,(x,u,z+dh),(x,v,z+2.33+dh),.05)
# The last visible half flight leads up to a small high landing.
solid(iron,-1.79,.52,-13.035,-11.91,18.34,18.56)
for t in (-12.99,-11.95):
    beam(iron,(.46,t,18.56),(.46,t,19.60),.05)
for h in (19.09,19.59):
    beam(iron,(.46,-13,h),(.46,-11.92,h),.05)
    beam(iron,(.46,-13,h),(-1.79,-13,h),.05)
emit('Exterior return stairs')

# In the upper silhouette three progressively deeper bays meet the glass gable.
# The depth limit comes from the toes of the existing city meshes. A small
# separation leaves the original buildings and the shoreline untouched.
for i,(a,b,y,h) in enumerate([(5.,24.,-22.9,35.6),(24.,35.3,-25.9,34.7),
                             (35.3,45.9,-28.5,33.4),(58.9,60.65,-24.1,33.)]):
    solid(cream,a,b,-38.7,y,1.79,h)
    solid(stone,a,b,-38.7,y-.11,h,h+.045)
    for z in (14.15,19.25,24.35,29.45,h-1.82):
        solid(rail,a-.014,b+.014,-38.75,y+.09,z,z+.41)
    for j in range(1,math.ceil((b-a)/3.2)):
        u=a+j*3.2
        panel(0xcac7c0,u-.018,u+.018,y+.02,19.77,h-.03)
    if i in (1,2):
        u=(a+b)*.5
        solid(0xc8c4bc,u-.5,u+.5,y,y+.05,26.,27.42)
        panel(0xe0dcd2,u-.4,u+.4,y+.06,26.09,27.33)
        panel(0x747679,u-.31,u-.21,y+.07,26.5,26.65)
    fence(a,b,y-.25,h,h,round((b-a)/2.5))
solid(white,59.5,59.84,-24.2,-23.78,2,33.1)

# The charcoal louvred tower remains unlettered. Broken vertical and
# horizontal profiles convey the screen without embedding any signage.
a,b,y=5.2,21.1,-21.8
solid(0x736d6a,a,b,-29.2,y,1.9,41.95)
for i in range(58):
    h = 19.64+i*.382
    panel(0x474546,a,b,y+.032,h,h+.118)
for i in range(10):
    x = a+i*(b-a)/9
    solid(0x807d78,x-.058,x+.058,y-.03,y+.12,19.48,42.05)
for z in (21.1,26.6,32.1,37.6):
    solid(0x38383d,a,b,y,y+.15,z,z+.46)
solid(0x88847f,a-.06,b+.06,-29.2,y+.135,41.93,42.07)
# Glazed clerestory with a shallow slope behind the low right wing.
solid(cream,-19.7,5.2,-38.5,-31.9,1.75,27.2)
for k in range(4):
    a=-19.7+6.225*k
    b=a+6.225
    windows(a+.24,b-.24,-31.78,21.5,27.19,6,
            [0x596366,0x58676c,0x707777,0x7c8382])
    for j in range(5):
        u=a+.01+j*1.245
        face(0x939694,(u,-36.6,29.55),(u+1.23,-36.6,29.55),
             (u+1.23,-31.84,27.2),(u,-31.84,27.2))
    beam(0xc7c7bd,(a,-36.6,29.55),(a,-31.84,27.2),.1)
solid(0xd3d1ca,-19.7,5.2,-38.5,-36.59,27.17,29.55)
face(cream,(-19.7,-36.6,27.16),(-19.7,-36.6,29.55),(-19.7,-31.84,27.2))
emit('Stepped elevation and screens')

# A pitched roof, ten bays, continuous dark mullions and two tones of
# reflected sky. At the closer angle glass width : peak-to-sill ~107:231.
a,b,y=45.9,58.9,-23.55
centre=(a+b)/2
sill=11.35
peak=sill+(b-a)*231/107
eave=peak-6.46
solid(frame,a,b,-38.7,y,1.8,eave)
for row in range(15):
    z = sill+(eave-sill)*row/15
    ht=(eave-sill)/15.
    if row in (4,9):
        panel(0x40454c,a,b,y+.08,z+.03,z+ht-.03)
    else:
        tones = ([0x515962,0x5a6466,0x646964,0x6c7877] if row<5 else
                 [0x6c7776,0x727b7d,0x727c7a,0x7d8586] if row<10 else
                 [0x899291,0x8f9999,0x848e8d,0x94a09c])
        for j in range(10):
            u=a+j*1.3
            c=rng.choice(tones)
            if row==13 and j in (2,4,6):
                c=0x3c4348
            panel(c,u+.065,u+1.235,y+.04,z+.054,z+ht-.051)
for j in range(11):
    u=a+j*1.3
    high=eave+6.46*(1-abs(j-5)/5)
    solid(frame,u-.055,u+.055,y+.06,y+.16,sill-.1,high)
face(0x97a3a3,(a,y,eave),(centre,y,peak),(b,y,eave))
face(cream,(b,-38.7,eave),(centre,-38.7,peak),(a,-38.7,eave))
face(0x777e81,(a,-38.7,eave),(centre,-38.7,peak),(centre,y,peak),(a,y,eave))
face(0x8a9091,(centre,-38.7,peak),(b,-38.7,eave),(b,y,eave),(centre,y,peak))
for i in range(5):
    h=eave+6.46*i/5
    solid(frame,a+1.3*i,b-1.3*i,y+.04,y+.16,h-.06,h+.06)
for x in (a,b):
    beam(frame,(x,y+.08,eave),(centre,y+.08,peak),.4)
    beam(frame,(x,y+.09,eave),(x,y+.09,sill),.34)
solid(frame,a-.9,b+.75,y-.1,y+1.4,6.85,sill+.25)
windows(a-.1,b+.3,y+1.42,7.64,9.61,9,[0x38404c,0x44535b,0x4c5b63,0x677876])
solid(0x272729,a-1.05,b+.93,y+1.42,y+2.8,9.6,9.82)
emit('Glazed entrance gable')

# The lower timber fronts step around a terrace. Shallow plank reveals,
# angular rooftop frames and handrails are visible in the source views.
for n,(a,b,y,h) in enumerate([(-1.8,6.4,-13.1,11.69),(6.4,22.4,-10.94,13.86),
                             (22.4,31.5,-13.,13.41),(31.5,40.3,-15.85,12.14)]):
    solid(0x80674e,a,b,-22.88,y,1.73,h)
    for j in range(21):
        z = h-6.08+j*.289
        panel(rng.choice([0xb69978,0xb39574,0xb89873,0xb19170,0xbfa080]),
              a,b,y+.018,z,z+.269)
    solid(0xc4ad90,a-.025,b+.025,y-.04,y+.14,h-.16,h)
    solid(0x999185,a,b,-22.89,y-.05,h,h+.06)
    top = [15.98,18.32,18.22,16.95][n]
    faceY=y-2.55
    solid(frame,a,b,-22.92,faceY,h+.03,top)
    solid(0x4c4e4f,a,b,-22.95,faceY+.19,top-.19,top)
    windows(a+.54,b-.55,faceY+.018,h+.39,top-1.79,max(4,round((b-a)/1.49)),
            [0x383938,0x444746,0x525755,0x676b67])
    fence(a,b,y-.22,h+.08,h+.08,math.ceil((b-a)/2))
    cells=4 if n==1 else 2
    gap=(b-a)/cells
    for k in range(cells):
        x0=a+.43+gap*k
        x1=a+gap*(k+1)-.43
        solid(shade,x0-.09,x1+.09,y+.017,y+.09,h-4.98,h-2.25)
        windows(x0,x1,y+.10,h-4.92,h-2.3,3,[0x312e2b,0x4d4239,0x554a41,0x655748])
        solid(rail,x0-.17,x1+.17,y+.04,y+.6,h-2.33,h-2.14)
    windows(a+.29,b-.28,y+.04,2.26,5.53,max(4,round((b-a)/1.35)),
            [0x292626,0x363233,0x454040,0x56504a])
    solid(frame,a,b,y-.1,y+.25,5.6,5.93)
for x,front in ((9.65,-13.85),(21.65,-15.92)):
    for dx in (-3.12,3.12):
        for yy in (front,front-5.13):
            beam(frame,(x+dx,yy,18.18),(x,front-2.565,21.50),.22)
emit('Terraced storefronts')

# Pale retaining wall at the promenade and sloping access to the glass hall.
# Water-side strip is left free for the landing walkway.
def terrace(a,b,y,back,lo,hi):
    bottom = 1.71
    face(white,(b,y,bottom),(a,y,bottom),(a,y,lo),(b,y,hi))
    face(0xaba494,(a,back,lo),(b,back,hi),(b,y,hi),(a,y,lo))
    face(stone,(a,back,bottom),(a,back,lo),(a,y,lo),(a,y,bottom))
    face(stone,(b,y,bottom),(b,y,hi),(b,back,hi),(b,back,bottom))
    beam(cream,(a,y,lo),(b,y,hi),.16)
    fence(a,b,y-.06,lo,hi,math.ceil((b-a)/2.2),first=int(a==40.45))
    fence(a,b,back+.16,lo,hi,math.ceil((b-a)/2.2))
terrace(13.2,40.45,-7.94,-10.06,2.45,7.64)
terrace(40.45,59.49,-7.94,-22.19,7.64,7.64)
solid(0x979189,36.2,40.51,-26.11,-16.01,1.85,7.61)
solid(0x979189,40.52,45.84,-28.51,-22.18,1.85,7.61)
for a,b in [(41.26,43.19),(46.95,49.52),(53.25,55.41)]:
    for i in range(3):
        x = a+(b-a)*i/2
        for j in range(4):
            theta = tau*j/4 + i*.58
            u,v=x+.69*math.cos(theta),-6.31+.61*math.sin(theta)
            h=3.31+rng.uniform(-.19,.49)
            poly=[(u+.92*math.cos(tau*k/6),v+.91*math.sin(tau*k/6),h) for k in range(6)]
            crown=[(u+.69*math.cos(tau*k/6),v+.66*math.sin(tau*k/6),
                    h+rng.uniform(.57,.82)) for k in range(6)]
            for k,p in enumerate(poly):
                face(rng.choice([0x32392a,0x394637,0x354236]),poly[k-1],p,crown[k],crown[k-1])
                face(rng.choice([0x414f37,0x495836,0x3d4e31,0x536742]),crown[k-1],crown[k],(u,v,h+.96))
                face(0x2b3929,p,poly[k-1],(u,v,2.38))
    solid(0x92877a,a-1.65,b+1.65,-7.81,-4.61,1.85,2.68)
for x in [10.05,20.75,31.45,39.5,50.72]:
    beam(rail,(x,-5.79,2.),(x,-5.79,6.82),.104)
    solid(rail,x-.135,x+.135,-5.93,-5.65,2.,2.78)
    solid(cream,x-.197,x+.197,-5.99,-5.59,6.77,7.21)
emit('Ramp and planting')

out = project/'assets'/'harbor'/'landing-facade.glb'
bpy.ops.export_scene.gltf(filepath=str(out), export_format='GLB', export_yup=True,
    export_texcoords=False, export_normals=True, export_materials='EXPORT',
    export_vertex_color='ACTIVE', export_all_vertex_colors=True,
    export_animations=False, export_cameras=False, export_lights=False)
print('Landing facade', triangles, 'triangles;', out.stat().st_size, 'bytes')
if '--' in sys.argv:
    dest = Path(sys.argv[sys.argv.index('--')+1]).resolve()
    dest.mkdir(parents=True, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.render.resolution_x, scene.render.resolution_y = 1440, 800
    scene.render.resolution_percentage = 100
    scene.render.use_stamp = False
    scene.world = bpy.data.worlds.new('Pale sky')
    scene.world.color = (.58,.65,.76)
    sun = bpy.data.objects.new('Sun',bpy.data.lights.new('Sun','SUN'))
    bpy.context.collection.objects.link(sun)
    sun.data.energy = 2.55
    sun.data.angle = .19
    sun.rotation_euler = (-.69,-.28,.43)
    cam = bpy.data.objects.new('Inspection',bpy.data.cameras.new('Inspection'))
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (5,95,8)
    cam.rotation_euler = (Vector((14,-19,21))-cam.location).to_track_quat('-Z','Y').to_euler()
    cam.data.lens = 41
    scene.render.filepath = '//landing-facade.png'
    bpy.context.preferences.filepaths.save_version = 0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'landing-facade.blend'))
    scene.render.filepath = str(dest/'landing-facade.png')
    bpy.ops.render.render(write_still=True)
