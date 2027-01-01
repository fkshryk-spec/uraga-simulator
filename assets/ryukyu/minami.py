"""Blender 4.5 -b --factory-startup --python minami.py -- output-folder [--export]

Kagoshima high-speed passenger landing. North edge and shore read approximately
from GSI seamless aerial imagery centred at 31.590664,130.563911 (zoom 18) and
Kagoshima Prefecture's Honko facilities plan. The published facility length
(80 m) is not a measured single float. Roof profile, heights, widths of ramps,
openings, fittings and colours are illustrative. No image textures or logos.
"""
import bpy
import json
import math
import sys
from pathlib import Path
from mathutils import Vector

dest = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
dest.mkdir(parents=True, exist_ok=True)
here = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version = 0
origin = [130.563911, 31.590664]
sx, sy = 111320 * math.cos(math.radians(32)), 110950

def xy(x, y):
    return Vector((x, y))

def project(lon, lat):
    return xy((lon-origin[0])*sx, (lat-origin[1])*sy)

def ll(q):
    return [round(origin[0]+q.x/sx, 8), round(origin[1]+q.y/sy, 8)]

west = project(130.563695, 31.590709)
east = project(130.564124, 31.590718)
along = (east-west).normalized()
north = xy(-along.y, along.x)
centre = (west+east)/2 - north*5.5
half = (east-west).length/2
shore = ((130.56358-origin[0])*sx - centre.x) / along.x

def site(x, y):
    return centre + along*x + north*y

def footprint(x0, x1, width):
    return [ll(site(x,y)) for x,y in [(x0,-width/2),(x1,-width/2),
            (x1,width/2),(x0,width/2),(x0,-width/2)]]

outlines = [footprint(-half, half, 11), footprint(shore, -half, 6)]
assert outlines[0][3] == ll(west) and outlines[0][2] == ll(east)
verts, faces, cols, groups = [], [], [], []

def solid(lower, upper, color):
    n, i = len(lower), len(verts)
    rgba = [((color >> s) & 255)/255 for s in (16, 8, 0)] + [1.]
    for x,y,h in lower+upper:
        verts.append((*site(x,y), h))
        cols.extend(rgba)
    for j in range(n):
        a,b = i+j, i+(j+1)%n
        faces.append((a,b,b+n,a+n))
    faces.append(tuple(reversed(range(i, i+n))))
    faces.append(tuple(range(i+n, i+n*2)))

def box(x0,x1,y0,y1,z0,z1,color):
    assert x0 < x1 and y0 < y1 and z0 < z1
    def ring(z):
        return [(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z)]
    solid(ring(z0), ring(z1), color)

def beam(a,b,width,depth,color):
    a,b = Vector(a), Vector(b)
    d = (b-a).normalized()
    u = Vector((-d.y,d.x,0)).normalized() if abs(d.z)<.999 else Vector((1,0,0))
    v = d.cross(u).normalized()*depth/2
    u *= width/2
    def end(q):
        return [q-u-v, q+u-v, q+u+v, q-u+v]
    solid(end(a),end(b),color)

def pole(x,y,r,z0,z1,c,steps=8):
    def ring(h):
        return [(x+r*math.cos(i*math.tau/steps),y+r*math.sin(i*math.tau/steps),h)
                for i in range(steps)]
    solid(ring(z0),ring(z1),c)

def finish(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    assert not mesh.validate()
    attr = mesh.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
    attr.data.foreach_set('color_srgb',cols)
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    base = nodes.get('Principled BSDF')
    base.inputs['Roughness'].default_value = .77
    col = nodes.new('ShaderNodeVertexColor')
    col.layer_name = 'Color'
    mat.node_tree.links.new(col.outputs[0],base.inputs['Base Color'])
    mesh.materials.append(mat)
    bpy.context.collection.objects.link(bpy.data.objects.new(name,mesh))
    groups.append(dict(name=name,faces=len(faces),triangles=sum(len(f)-2 for f in faces)))
    verts.clear()
    faces.clear()
    cols.clear()

iron, wet, rubber = 0x334957, 0x202f38, 0x202329
stone, deck, sand, wall = 0x918e86, 0xc4c0af, 0xedddba, 0xddd9ca
roof, steel, aqua, green = 0xf1f0e7, 0x778791, 0x699c9c, 0x487a70
window, sky, amber, lamp = 0x304d59, 0x5e8291, 0xd4a435, 0xffdf94

# Portray the outer plane of the fender strips at the contact line.
box(-half,half,-4.96,4.96,-1.8,.25,wet)
box(-half,half,-4.98,4.98,.25,1.34,iron)
box(-half,half,-5.12,5.12,1.34,1.59,deck)
box(-half,half,-2.05,2.05,1.59,1.61,0xacaaa3)
for side in (-1,1):
    def sidebox(x0,x1,a,b,z0,z1,c):
        box(x0,x1,*sorted((a*side,b*side)),z0,z1,c)
    sidebox(-half,half,4.54,4.66,1.59,1.615,amber)
    sidebox(-half,half,4.97,5.24,.44,1.05,rubber)
    for x in (-18.6,-14,-9.5,-5,0,5,9.5,14,18.6):
        sidebox(x-.49,x+.49,4.9,5.42,-.17,1.42,wet)
        sidebox(x-.36,x+.36,5.39,5.5,-.06,1.35,rubber)
        sidebox(x-.49,x+.49,4.8,5.12,1.59,1.64,amber)
    for x in (-17.6,-7,7,17.6):
        sidebox(x-.39,x+.39,3.97,4.53,1.59,1.7,iron)
        pole(x,4.26*side,.18,1.69,2.04,iron)
        pole(x,4.26*side,.26,2.04,2.17,amber)
    for a,b in [(-19.5,-16),(-11.8,-7.9),(-6.2,6.2),(7.9,11.8),(16,19.5)]:
        count = math.ceil((b-a)/2.3)
        for i in range(count+1):
            x = a+i*(b-a)/count
            sidebox(x-.05,x+.05,3.55,3.65,1.59,2.72,steel)
        for z in (2.11,2.69):
            sidebox(a,b,3.56,3.64,z,z+.08,wall)
for y in (-3.6,-1.8,0,1.8,3.6):
    pole(19.55,y,.07,1.59,2.72,steel)
for z in (2.11,2.69):
    box(19.51,19.59,-3.61,3.61,z,z+.08,wall)
finish('Float')

# White barrel canopy, open sides, lateral boarding gaps, ridge lighting.
for x in (-18,-12,-6,0,6,12,18):
    for side in (-1,1):
        y = 3.12*side
        pole(x,y,.115,1.59,5.04,wall)
        pole(x,y,.155,1.59,1.86,steel)
        beam((x,y,4),(x,y*.56,4.94),.115,.115,steel)
    box(x-.09,x+.09,-4.72,4.72,4.89,5.05,steel)
    box(x-.45,x+.45,-.18,.18,4.77,4.89,lamp)
for y in (-4.73,-3.13,3.13,4.73):
    box(-18.85,18.85,y-.08,y+.08,4.9,5.19,wall)
def arch(u):
    return (4.84*u,5.08+1.07*(1-u*u))
for i in range(-6,6):
    y0,z0 = arch(i/6)
    y1,z1 = arch((i+1)/6)
    def panel(h):
        return [(-18.85,y0,z0+h),(18.85,y0,z0+h),(18.85,y1,z1+h),(-18.85,y1,z1+h)]
    solid(panel(0),panel(.125),roof)
    for x in (-18.8,-12,-6,0,6,12,18.8):
        beam((x,y0,z0+.135),(x,y1,z1+.135),.09,.08,0xc4ccca)
for x in (-9,9):
    box(x-1.7,x+1.7,-.85,.85,1.6,2.06,green)
    box(x-1.7,x+1.7,-.11,.11,2.05,2.55,green)
finish('Canopy')

# Teal steel gangway. Its land and float hinges meet the two walking surfaces.
def ramp(t):
    return (shore+(-half-shore)*t,3.01-1.4*t)
def stringer(t0,t1,y0,y1,h0,h1,w,d,c):
    (a,z),(b,v) = ramp(t0),ramp(t1)
    beam((a,y0,z+h0),(b,y1,v+h1),w,d,c)
stringer(0,1,0,0,-.14,-.14,6,.28,deck)
for y in (-2.81,2.81):
    for h in (-.27,1.06,3.13):
        stringer(0,1,y,y,h,h,.24,.24,aqua)
    for i in range(5):
        x,z = ramp(i/4)
        pole(x,y,.136,z-.4,z+3.25,green)
        box(x-.08,x+.08,-2.9,2.9,z+3.02,z+3.24,green)
        if i < 4:
            stringer(i/4,(i+1)/4,y,y,.03,3.07,.13,.17,aqua)
            stringer(i/4,(i+1)/4,y,y,3.07,.03,.13,.17,aqua)
            stringer(i/4,(i+1)/4,y,-y,3.17,3.17,.13,.14,aqua)
finish('Gangway')

# Landward terminal. The photo shows an elongated flat roof and a green crown.
# The approximate local grade is +2.65 m. Extend foundations below it.
box(-65.8,shore,-59,4,1.7,2.99,stone)
box(-63,-40,-55,-7,2.95,3.44,sand)
box(-62.8,-40.2,-54.8,-7.2,3.44,9.88,wall)
box(-63.2,-39.8,-55.1,-6.8,9.88,10.35,stone)
for x,direction in [(-40.2,1),(-62.8,-1)]:
    def edge(y0,y1,h0,h1,out,c):
        box(*sorted((x-.03*direction,x+out*direction)),y0,y1,h0,h1,c)
    for i in range(14):
        y = -53.52+i*3.24
        edge(y,y+2.97,4.05,6.43,.1,window if i%4 else sky)
        edge(y,y+2.97,7.16,9.14,.11,sky if i%3 else window)
        edge(y+1.44,y+1.54,4.04,9.18,.18,wall)
    edge(-55,-7,6.46,6.82,.63,wall)
    for i in range(8):
        y = -54+i*6.47
        edge(y,y+.35,3.38,9.9,.35,sand)
for y in (-55,-7):
    for x in range(-62,-41,3):
        box(x,x+2.67,y-.26,y+.26,3.46,6.27,window)
        box(x,x+2.67,y-.26,y+.26,7.1,9.06,sky)
    box(-63,-40,y-.73,y+.73,6.36,6.74,sand)
for x in (-63,-40):
    box(x-.17,x+.17,-55,-7,10.34,10.77,wall)
for y in (-55,-7):
    box(-63,-40,y-.16,y+.16,10.34,10.77,wall)
box(-61,-42,-38,-24,10.32,11.24,window)
for sign in (-1,1):
    beam((-61.1,-31+8.8*sign,11.12),(-61.1,-31,15.1),.22,.2,wall)
    for i in range(9):
        x = -61.23+(i+.5)*2.16
        beam((x,-31+8.8*sign,11.08),(x,-31,15.07),2.16,.2,green if i%3 else 0x5e9186)
        beam((x+1,-31+8.8*sign,11.17),(x+1,-31,15.16),.1,.1,aqua)
    for x in (-61,-42):
        beam((x,-31+7*sign,11.04),(x,-31,14.26),.2,1.25,sky)
for x in (-57,-51,-45):
    for y in (-49,-15):
        box(x-1.8,x+1.8,y-1.24,y+1.24,10.33,11.61,wall)
        box(x-1.5,x+1.5,y-1,y+1,11.61,11.68,steel)
finish('Terminal')

# Covered approach and its curved return over the terminal forecourt.
def shelter(start,end,w):
    beam((*start,6.61),(*end,6.61),w,.31,roof)
    d = (end-start).normalized()
    n = xy(-d.y,d.x)
    for side in (1,-1):
        a = start + n*side*(w/2-.2)
        b = end + n*side*(w/2-.2)
        beam((*a,6.39),(*b,6.39),.17,.2,steel)
        pole(*a,.106,2.2,6.4,wall)
    beam((*start,6.4),(*end,6.4),.24,.09,lamp)
for i in range(5):
    a = xy(shore+(i/5)*(-65-shore),0)
    b = xy(shore+((i+1)/5)*(-65-shore),0)
    shelter(a,b,4.94)
    beam((*a,2.87),(*b,2.87),5,.26,deck)
path = [xy(-65,y) for y in range(-66,13,6)]
path += [xy(-65+22*(1-math.cos(i*.18)),12+22*math.sin(i*.18)) for i in range(1,7)]
for a,b in zip(path,path[1:]):
    shelter(a,b+(b-a).normalized()*.32,3.92)
    beam((*a,2.67),(*b,2.67),4.2,.58,stone)
for y in (-49,-27,-5,12):
    x = shore-4.5
    pole(x,y,.16,2.29,10.11,steel)
    box(x-1.1,x+.52,y-.28,y+.28,9.93,10.23,steel)
    box(x-1.05,x-.25,y-.25,y+.25,9.86,9.94,lamp)
finish('Walk')

if '--export' in sys.argv:
    bpy.ops.export_scene.gltf(filepath=str(here/'minami.glb'), export_format='GLB',
        export_yup=True, export_apply=True, export_animations=False, export_texcoords=False,
        export_vertex_color='ACTIVE', export_cameras=False, export_lights=False, export_extras=False)
else:
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'minami.blend'),compress=True)
report = dict(origin=origin,outlines=outlines,groups=groups,northFace=[ll(west),ll(east)],
    faceLengthM=round(half*2,3),widthM=11,bridgeWidthM=6,bridgeLengthM=round(-half-shore,3),
    bearing=round(math.degrees(math.atan2(along.x,along.y)),3),
    estimate='Aerial interpretation. Visual heights, fittings and roof profile estimated. No AIS fix.',
    sources=['https://maps.gsi.go.jp/#18/31.590664/130.563911/&base=seamlessphoto&ls=seamlessphoto&disp=1',
        'https://www.pref.kagoshima.jp/ah15/documents/125978_20260130092927-1.pdf#page=2',
        'https://www.pref.kagoshima.jp/ak16/infra/port/minato/kagoshima/honko/honkouku-page1.html'])
(dest/'geometry.json').write_text(json.dumps(report,indent=2),encoding='utf8')
