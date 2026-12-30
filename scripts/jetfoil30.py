"""Original 30 m class hydrofoil. Metres, x starboard, y up, -z bow.
blender --background --factory-startup --threads 1 --python-exit-code 1 --python scripts/jetfoil30.py
See JETFOIL30-MODEL.md for sources and approximations.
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


def handrail(a, b, h=.86):
    a, b = Vector(a), Vector(b)
    for height in (h*.5, h):
        dy = Vector((0, height, 0))
        rod(fog, a+dy, b+dy, .026)
    count = ceil((b-a).length/1.2)
    for i in range(count+1):
        foot = a.lerp(b, i/count)
        rod(alloy, foot, foot+Vector((0, h, 0)), .027)


# Fine entry, tapered transom and broad hard chines. The coloured belt
# follows the foredeck sheer instead of wrapping a rectangular cabin.
stations = [
    (-13.70, .08, 2.45, 1.85), (-13.06, 1.19, 2.23, .42),
    (-12.31, 2.08, 2.04, -.58), (-11.1, 2.93, 1.88, -1.03),
    (-9.64, 3.64, 1.69, -1.28), (-8.2, 4.03, 1.55, -1.46),
    (-6.1, 4.23, 1.43, -1.5), (-3.1, 4.25, 1.4, -1.5),
    (5.49, 4.25, 1.4, -1.5), (9.45, 4.20, 1.4, -1.45),
    (11.35, 4.05, 1.39, -1.31), (12.75, 3.63, 1.35, -1.03)]
for side in sides:
    last = None
    for z, w, y, bottom in stations:
        top = y-bottom
        profile = [
            (0, 0, deep), (.45, .044, deep), (.78, .19, deep),
            (.88, .32, blue), (.92, .45, blue), (.94, .50, sky),
            (.963, .548, white), (.975, .64, blue), (.985, .80, blue),
            (.993, .84, amber), (1, .92, blue), (.998, .975, rubber),
            (.986, 1, fog), (0, 1, deck)]
        ring = [(side*w*frac, bottom+top*f, z) for frac, f, _ in profile]
        if last:
            for j in range(1, len(profile)):
                quad = (last[j-1], last[j], ring[j], ring[j-1])
                face(profile[j][2], *quad[::side])
        else:
            face(blue, *ring[::side])
        last = ring
    face(blue, *last[::-side])

# Main saloon, raked front windows and single continuous brow.
loft([(1.31, .96, 8.2, 21.83, 1.72, blue), (1.89, 1.02, 8.17, 21.72, 1.70, white),
      (2.00, 1.02, 8.13, 21.67, 1.70, deep), (2.25, 1.07, 8.09, 21.52, 1.68, glass),
      (2.98, 1.19, 7.97, 21.18, 1.64, horizon), (3.18, 1.21, 7.94, 21.11, 1.63, glass),
      (3.59, 1.25, 7.9, 21.02, 1.60, white), (3.73, 1.25, 7.92, 21.09, 1.62, deep),
      (3.83, 1.25, 7.85, 21.0, 1.62, white)])

# Upper saloon and wheelhouse, with rounded shoulders and set-back screen.
loft([(3.81, -1.43, 7.42, 15.16, 1.19, white), (4.45, -1.48, 7.3, 14.96, 1.10, white),
      (4.56, -1.48, 7.29, 14.94, 1.1, deep), (4.85, -1.38, 7.2, 14.74, 1.1, glass),
      (5.48, -1.12, 7.01, 14.22, 1.12, horizon), (5.68, -1.04, 6.95, 14.05, 1.12, glass),
      (5.88, -1.01, 6.92, 14.01, 1.11, deep), (6.00, -1.04, 7.01, 14.09, 1.14, white),
      (6.13, -.98, 6.78, 13.84, 1.06, fog)])
for i in range(-3, 4):
    rod(white, (.67*i, 1.94, -9.86), (.64*i, 3.29, -9.32), .052)
    rod(deep, (.70*i, 4.46, -8.99), (.69*i, 5.76, -8.06), .047)
for side in sides:
    for j in range(15):
        z = -8.16+1.26*j
        rod(white, (side*4.078, 1.93, z), (side*3.97, 3.21, z+.16), .069 if j % 4 else .126)
    for j in range(11):
        z = -7.89+1.23*j
        rod(deep, (side*3.66, 4.52, z), (side*3.48, 5.70, z+.5), .065 if j != 2 else .235)
    rod(sky, (side*3.68, 4.23, -7.73), (side*3.68, 4.23, 4.81), .085, 6)
    # Recessed boarding portal, hinged side doors and non-slip sill.
    for z in (-6.9, 8.23):
        box(deep, side*4.07, 2.51, z, .11, 2.1, 1.34)
        box(white, side*4.133, 2.49, z, .06, 2.0, 1.22)
        box(glass, side*4.172, 2.7, z, .03, .91, .86)
        box(alloy, side*4.18, 2.10, z-.40, .046, .065, .22)
        box(amber, side*4.18, 1.496, z, .126, .082, 1.24)
    for z in (-4.6, -.8, 3.53, 6.55, 9.72):
        x = 4.1 if z < 8 else 4.04
        rod(rubber, (side*x, .47, z), (side*x, 1.52, z), .147, 8)
    # Forward rail with stanchions following the sheer.
    fore = [(side*w*.929, y, z) for z, w, y, _ in stations[:6]]
    for a, b in zip(fore, fore[1:]):
        handrail(a, b, .68)
    for z in (-11.36, 11.96):
        x, y = (side*2.15, 1.96) if z < 0 else (side*3.06, 1.47)
        box(alloy, x, y, z, .51, .12, .79)
        for d in (-.19, .19):
            rod(steel, (x, y, z+d), (x, y+.24, z+d), .105, 8)
            rod(alloy, (x, y+.24, z+d), (x, y+.28, z+d), .13, 8)
    # Port and starboard turbine intakes, roof louvers and twin aft nozzles.
    x = 2.06*side
    loft([(3.81, 8.41, 2.57, 4.82, .32, white), (4.15, 8.46, 2.47, 4.59, .32, blue),
          (5.16, 8.90, 2.31, 3.35, .25, blue), (5.23, 8.90, 2.33, 3.37, .25, sky),
          (5.39, 8.95, 2.16, 3.11, .22, deep)], x)
    box(rubber, x, 5.4, 8.97, 1.83, .07, 2.71)
    for i in range(11):
        box(steel, x, 5.46, 7.68+i*.255, 1.87, .075, .114)
    box(rubber, x, 4.60, 10.692, 1.92, .80, .11)
    for k in range(5):
        box(alloy, x, 4.28+.165*k, 10.77, 1.89, .052, .15)
    box(white, x, 2.10, 11.92, 2.36, 2.44, .19)
    for i in range(7):
        box(steel, x, 2.29+.123*i, 12.026, 1.64, .072, .04)
    rod(steel, (x, .13, 12.25), (x, .12, 13.45), .565, 12, .46)
    rod(alloy, (x, .12, 13.37), (x, .12, 13.56), .487, 12)
    rod(rubber, (x, .12, 13.55), (x, .12, 13.59), .409, 12)
    for i in (-1, 1):
        rod(alloy, (x+i*.55, .58, 12.31), (x+i*.47, .38, 13.45), .063, 6)
    # Life raft canisters, retaining straps and outboard safety rails.
    for z in (-3.65, .31, 3.48):
        x = side*2.67
        box(steel, x, 6.18, z, .68, .12, 1.45)
        rod(white, (x, 6.53, z-.703), (x, 6.53, z+.703), .345, 10)
        for q in (-.45, .45):
            rod(alloy, (x, 6.53, z+q-.041), (x, 6.53, z+q+.041), .358, 10)
    handrail((side*3.65, 3.84, 5.41), (side*3.65, 3.84, 10.06))
    handrail((side*3.65, 3.84, 10.06), (side*2.9, 3.84, 11.33))
    handrail((side*2.9, 3.84, 11.33), (side*2.07, 3.84, 11.68))
    handrail((side*2.07, 3.84, 11.68), (side*.03, 3.84, 11.68))
    # Side navigation light housings.
    box(white, side*3.7, 4.4, -6.29, .32, .42, .59)
    box(0x20b68e if side > 0 else 0xd74339, side*3.844, 4.46, -6.43, .13, .185, .29)

# Roof hatches, de-icing cowls, radome, mast and horn.
for z in (-5.72, .09, 4.64):
    loft([(6.11, z, 1.76, 1.32, .13, steel), (6.27, z, 1.66, 1.22, .13, white)])
for side in sides:
    rod(white, (side*.79, 6.04, -3.92), (0, 8.71, -3.07), .094, 7, .055)
    rod(white, (side*.44, 6.08, -2.05), (0, 8.71, -3.07), .066)
    rod(white, (side*1.49, 6.11, -4.45), (side*1.54, 8.63, -4.30), .031)
    rod(white, (side*1.1, 6.32, -6.34), (side*1.1, 6.32, -6.9), .071, 8, .16)
    box(alloy, side*1.1, 6.20, -6.4, .23, .21, .18)
    rod(fog, (side*.86, 6.08, 1.83), (side*.86, 6.67, 1.83), .29, 9)
    rod(white, (side*.86, 6.67, 1.83), (side*.86, 6.91, 1.83), .29, 9, .19)
box(white, 0, 7.58, -3.83, 1.81, .16, .90)
box(steel, 0, 7.82, -3.92, .46, .29, .56)
box(white, 0, 8.04, -3.92, 2.58, .17, .19)
box(white, 0, 8.73, -3.07, 1.83, .16, .29)
rod(alloy, (0, 8.67, -3.07), (0, 9.30, -3.07), .079, 8)
rod(white, (0, 9.28, -3.07), (0, 9.5, -3.07), .124, 8)

# Fixed seawater pickup and bearing housings. One fore strut, three aft.
loft([(-2.2, 8.97, .44, 2.09, .16, steel), (-1.07, 9.2, .86, 2.32, .26, deep)])
for x, z, y in [(0, -10.6, .6), (-2.53, 9.8, .45), (0, 9.8, .45), (2.53, 9.8, .45)]:
    rod(steel, (x-.41, y, z), (x+.41, y, z), .34, 12)


def hydrofoil(z, y, span, chord):
    # A cambered leading edge with separate trailing flap colour.
    last = None
    for t in (-1, -.90, -.66, -.32, 0, .32, .66, .90, 1):
        f = 1-.36*abs(t)**3
        ring = [(span*.5*t, y+.12+dy*f, z+chord*(dz*f+.12*abs(t)))
                for dy, dz in [(0, -.49), (-.083, -.39), (-.12, -.1), (-.033, .47),
                               (.013, .48), (.084, -.08), (.078, -.35)]]
        if last:
            for i in range(len(ring)):
                face(steel if i in (3, 4) else alloy, last[i-1], last[i], ring[i], ring[i-1])
        else:
            face(steel, *ring[::-1])
        last = ring
    face(steel, *last)


# _HINGE is retained as a glTF vertex attribute for instance-local motion.
hinge = 1
loft([(-3.88, -10.6, .19, .85, .06, steel), (-1.11, -10.6, .32, 1.1, .09, steel),
      (.61, -10.60, .44, 1.22, .16, alloy)])
hydrofoil(-10.60, -3.95, 6.3, 1.5)
hinge = -1
for x in (-2.53, 0, 2.53):
    thick = .48 if not x else .27
    loft([(-4.82, 9.8, thick, 1.02, .09, steel), (-3.13, 9.8, thick+.07, 1.17, .12, steel),
          (.49, 9.8, thick+.22, 1.24, .14, alloy)], x)
hydrofoil(9.8, -4.9, 8.49, 1.2)
rod(steel, (0, -4.54, 9.13), (0, -4.54, 10.24), .247, 10, .18)
rod(rubber, (0, -4.54, 9.11), (0, -4.54, 9.18), .196, 10)

mesh = bpy.data.meshes.new('Island-saloon')
mesh.from_pydata(points, [], faces)
assert not mesh.validate(verbose=True)
mesh.update()
obj = bpy.data.objects.new('Hydrofoil-30', mesh)
bpy.context.collection.objects.link(obj)
attr = mesh.attributes.new('_HINGE', 'FLOAT', 'POINT')
attr.data.foreach_set('value', hinges)
paint = mesh.color_attributes.new(name='COLOR_0', type='BYTE_COLOR', domain='POINT')
tree = BVHTree.FromPolygons(points, faces, all_triangles=True)
directions = [Vector(v).normalized() for v in [(1, .57, .52), (-1, -.57, .52), (-.41, 1, .66),
                                                (.41, -1, .66), (.07, .06, 1)]]
for i, v in enumerate(mesh.vertices):
    occlusion = weight = 0
    if v.co.z > -.1:
        for ray in directions:
            k = v.normal.dot(ray)
            if k < .05:
                continue
            weight += k
            hit = tree.ray_cast(v.co+v.normal*.014, ray, 1.1)[3]
            if hit is not None:
                occlusion += k*(1-hit/1.1)
    brightness = 1-.245*occlusion/max(.05, weight)
    paint.data[i].color_srgb = [brightness*((colors[i] >> b) & 255)/255 for b in (16, 8, 0)]+[1]
target = Path(__file__).resolve().parents[1]/'assets'/'fleet'/'jetfoil30.glb'
bpy.ops.export_scene.gltf(filepath=str(target), export_format='GLB', export_yup=True,
                          export_attributes=True, export_texcoords=False, export_normals=True,
                          export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True,
                          export_animations=False, export_cameras=False, export_lights=False)
print('Hydrofoil:', len(faces), 'faces,', target.stat().st_size, 'B')
