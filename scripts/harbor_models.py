"""Create the generic waterfront models with Blender 4.5 LTS.

blender -b --factory-startup --python-exit-code 1 -P scripts/harbor_models.py
Local metres, Z up, street on negative Y. glTF exports Y up, street on +Z.
These are modular designs, not surveys of individual structures.
"""
import math
import random
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
vertices, faces, paint = [], [], []
rng = random.Random(2898)
frame = None
roof_sheets = set()
trim, ink, glass = 0xe7e5d8, 0x27323a, 0x3b5966
flashing, concrete, safety = 0xaab2b2, 0x908f88, 0xe2a345


def tint(c, f):
    return sum(min(255, round(((c >> s) & 255) * f)) << s for s in (16, 8, 0))


def wall(side=None, offset=0):
    """Local x goes right, positive y goes into the wall."""
    global frame
    frame = (side, offset)


def point(x, y, z):
    side, offset = frame
    r = offset - y
    if side == 0:
        return x, -r, z
    if side == 1:
        return r, x, z
    if side == 2:
        return -x, r, z
    if side == 3:
        return -r, -x, z
    return x, y, z


def face(color, *points):
    i = len(vertices)
    vertices.extend(point(*p) for p in points)
    faces.append(tuple(range(i, len(vertices))))
    paint.append(color)


def panel(c, left, right, bottom, top, y=0):
    face(c, (left, y, bottom), (right, y, bottom), (right, y, top), (left, y, top))


def block(c, x, y, z, w, d, h, *, back=True, floor=True):
    """Box with base at z. Suppress hidden surfaces embedded in walls."""
    a, b, u, v = x-w/2, x+w/2, y-d/2, y+d/2
    lo = [(a, u, z), (b, u, z), (b, v, z), (a, v, z)]
    hi = [(i, j, z+h) for i, j, _ in lo]
    for k in range(4):
        if k != 3 or back:
            face(c, lo[k-1], lo[k], hi[k], hi[k-1])
    face(c, *hi)
    if floor:
        face(c, *lo[::-1])


def strip(c, x, z, w, h, d=.18):
    block(c, x, -d/2, z, w, d, h, back=False)


def duct(x, roof):
    """Small weather hood on a ventilated ridge."""
    block(0x727d82, x, 0, roof-.48, 4.85, 2.68, 1.06, floor=False)
    block(0x36424b, x, 0, roof+.58, 4.76, 2.57, .69, floor=False)
    block(0x929e9e, x, 0, roof+1.27, 5.34, 3.03, .23)
    block(0xb6c0bd, x, 0, roof+1.5, 5.05, 2.95, .19, floor=False)


def opening(c, a, b, z0, z1, width, lo, hi, depth, center=None, arch=0):
    """Cut an actual recess with side returns and a flat or curved lintel."""
    mid = (a+b)/2 if center is None else center
    x, y = mid-width/2, mid+width/2
    assert a < x < y < b and z0 <= lo < hi <= z1
    panel(c, a, x, z0, z1)
    panel(c, y, b, z0, z1)
    if lo > z0:
        panel(c, x, y, z0, lo)
    path = [(x, 0, lo), (y, 0, lo)]
    for k in range(9 if arch else 2):
        t = k*math.pi/(8 if arch else 1)
        path.append((mid+math.cos(t)*width/2, 0, hi+arch*math.sin(t)))
    for p, q in zip(path[2:], path[3:]):
        face(c, q, p, (p[0], 0, z1), (q[0], 0, z1))
    recess = [(u, depth, z) for u, _, z in path]
    for k in range(len(path)):
        face(tint(c, .8), path[k-1], path[k], recess[k], recess[k-1])
    face(rng.choice([ink, 0x314956, glass, 0x425e66]), *recess)


def fan(x, y, z, w=3.6):
    block(0x656864, x, y, z, w+.28, 2.48, .22, floor=False)
    block(0xc1bfb5, x, y, z+.22, w, 2.16, 1.22, floor=False)
    block(0x899593, x, y, z+1.44, w+.16, 2.29, .13, floor=False)
    for dx in (-w*.23, w*.23):
        ring = [(x+dx+.67*math.cos(i*.25*math.pi), y+.67*math.sin(i*.25*math.pi), z+1.6)
                for i in range(8)]
        face(ink, *ring)
    for s in [-1, 1]:
        for h in [.55, .88, 1.21]:
            block(0x566364, x, y+s*1.08, z+h, w*.89, .1, .14, floor=False)


def warehouse(name, l, d, h, form, paintcolor, roofcolor, accent):
    # Heights at each roof pitch boundary. Sawtooth monitors face one way.
    pitches = [[(10, 14), (14, 10)], [(10, 15)]*3, [(10.7, 10.7)]][form]
    pitch = d/len(pitches)
    for side in range(4):
        short = side % 2
        w = d if short else l
        wall(side, (l if short else d)/2)
        n = round(w/10)
        top = 10
        if not short and form == 1 and side == 2:
            top = 13
        if short:
            for k, (lo, hi) in enumerate(pitches):
                a = k*pitch-d/2
                if side == 3:
                    a, lo, hi = -a-pitch, hi, lo
                seg = [(a, 0, 10), (a+pitch, 0, 10)]
                if hi > 10:
                    seg.append((a+pitch, 0, hi))
                if lo > 10:
                    seg.append((a, 0, lo))
                if len(seg) > 2:
                    face(tint(paintcolor, .96), *seg)
                    for j in range(4):
                        cx = a+pitch*(.76 if hi > lo else .24)
                        strip(ink, cx, 10.6+.29*j, 1.8, .14)
        if form == 2:
            top = 10.7
        # End bays and wider open loading bays. The canopy and rubber bumpers
        # are silhouettes, not transparent planes or coplanar hatch decals.
        for i in range(n):
            a, b = i*w/n-w/2, (i+1)*w/n-w/2
            x = (a+b)/2
            wallcolor = tint(paintcolor, rng.uniform(.935, 1.04))
            panel(concrete, a, b, 0, 1.02)
            if (i+side+form) % 4 == 0 or (short and i % 2 == 0):
                panel(wallcolor, a, b, 1.02, 6.8)
                if not i or i % 2:
                    strip(accent, x, 1.02, 1.5, 2.5)
                    strip(trim, x, 3.52, 2.5, .14, 1.03)
            else:
                opening(wallcolor, a, b, 1.02, 6.8, 5.1, 1.02, 5.86, .59)
                sh = rng.choice([1.04, 1.04, 1.04, 2.3, 4.15, 5.4])
                roll = tint(flashing if (i+form) % 4 else accent, rng.uniform(.86, 1.04))
                panel(roll, x-2.55, x+2.55, sh, 5.86, .25)
                for j in range(int((5.86-sh)/.53)):
                    panel(tint(roll, .79), x-2.55, x+2.55, sh+.53*j, sh+.53*j+.08, .20)
                for dx in (-2.68, 2.68):
                    block(ink, x+dx, -1.404, .27, .41, .26, .66)
                    strip(safety, x+dx, 1.02, .26, 1.58)
                block(0x888780, x, -.68, .12, 6.65, 1.38, .81, floor=False)
                block(0xb7b9ad, x, -.67, .93, 6.86, 1.54, .09)
                strip(0x788585, x, 6.04, 7.45, .12, 1.74)
                strip(accent, x, 6.16, 7.48, .19, 1.79)
            opening(wallcolor, a, b, 6.8, top, b-a-1.33, 7.29, 8.66, .25)
            for j in (-1, 0, 1):
                block(flashing, x+j*(b-a-1.33)/4, .09, 7.29, .13, .18, 1.37,
                      back=False, floor=False)
            strip(tint(wallcolor, .96), a+.16, 1.02, .31, top-1.02, .12)
            if i % 2 == 0:
                block(flashing, a+.17, -.215, .11, .17, .2, top-.11)
                for h0 in [1.52, 5.82, 8.94]:
                    strip(0x6c797c, a+.17, h0, .22, .083, .34)
        strip(accent, 0, 9.18, w, .53, .24)
        # Side gutters return along the metal eave.
        if not short:
            strip(0x647579, 0, top-.24, w+.4, .24, .38)
            block(0x859699, 0, -.346, top, w+.4, .084, .14, floor=False)
        elif form == 2:
            strip(0x647579, 0, top-.17, w, .17, .28)
    wall()
    # Each long roof pitch has its own weathering and raised standing seams.
    for k, (low, high) in enumerate(pitches):
        a = k*pitch-d/2
        def sheet(c, x, y, w, length, rise):
            zz = lambda p: low+(high-low)*(p-a)/pitch+rise
            roof_sheets.add(len(faces))
            face(c, (x, y, zz(y)), (x+w, y, zz(y)),
                 (x+w, y+length, zz(y+length)), (x, y+length, zz(y+length)))
        for i in range(int(l/4)):
            x = 4*i-l/2
            tile = tint(roofcolor, rng.uniform(.961, 1.035))
            sheet(tile, x+.19, a, 3.81, pitch, 0)
            sheet(tint(tile, .83), x, a, .19, pitch, 0)
            if form != 2 and i % 5 in (1, 2, 3):
                sheet(0x5c6b72, x+.44, a+pitch*.47, 3.15, 2.8, .097)
                sheet(0xacced0, x+.62, a+pitch*.47+.18, 2.79, 2.44, .155)
        if form == 1:
            y = a+pitch
            zb = 13 if k == len(pitches)-1 else 10
            face(glass, (l/2, y, zb), (-l/2, y, zb), (-l/2, y, 15), (l/2, y, 15))
            for i in range(int(l/5)):
                block(trim, l/2-i*5-.4, y+.10, zb, .29, .25, 15.05-zb, floor=False)
        y = a+(pitch if high >= low else 0)
        if form == 1 or k == 0:
            block(tint(roofcolor, 1.16), 0, y, max(low, high)-.08, l+.52, .48, .25)
    if form == 0:
        for x in (-24, 0, 24):
            duct(x, 14)
    if form == 2:
        for side in range(4):
            wall(side, (l if side%2 else d)/2)
            strip(flashing, 0, 10.52, (d if side%2 else l)+.05, .67, .22)
        wall()
        for x in (-28, -22, -16, 22, 28):
            fan(x, 8, 10.7)
        for x in range(-24, 25, 12):
            block(0x566465, x, -6, 10.68, 8.44, 3.9, .47, floor=False)
            block(0xb4c8c2, x, -6, 11.15, 8.14, 3.62, .05, floor=False)
    bake(name, l, d, h)


def office():
    for s in range(4):
        w, count = (18, 4) if s % 2 else (38, 8)
        wall(s, 19 if s % 2 else 9)
        panel(concrete, -w/2, w/2, 0, .51)
        for j in range(6):
            z = .51 + 3.6*j
            for i in range(count):
                a = -w/2+w*i/count
                b = a+w/count
                mid = (a+b)/2
                if i == 1:
                    panel(0x8e7767, a, b, z, z+3.6)
                    strip(0x455761, mid, z+.1, 1.41, 3.5)
                    strip(0x794e36, b-.2, z, .38, 3.6, .33)
                    continue
                bottom = z if not j else z+.74
                opening(0xe2dfce, a, b, z, z+3.6, b-a-.65, bottom, z+2.96, .44)
                block(flashing, mid, .13, bottom, .115, .26, z+2.96-bottom,
                      back=False, floor=False)
                if rng.random() > .63:
                    panel(rng.choice([0x809395, 0x91a3a0]), a+.34, b-.34,
                          z+rng.uniform(1.48, 2.61), z+2.96, .33)
            strip(0x8c9b97 if j else 0x607675, 0, z+3.1, w+.7, .26, .36 if j else .95)
            strip(trim, 0, z+3.36, w+.82, .24, .51 if j else 1.12)
        block(0xabb2a9, 0, .083, 22.11, w+.26, .4, .86, floor=False)
    wall()
    block(0x89847c, 0, 0, 22.01, 37.95, 17.95, .1, floor=False)
    block(0xbdbcb2, -11, 1, 22.11, 7, 11, 2.91, floor=False)
    block(trim, -11, 1, 25.02, 7.31, 11.31, .26, floor=False)
    for x in [4, 9, 14]:
        fan(x, 4, 22.11)
    bake('PortOffice', 38, 18, 24)


def casa():
    stucco, plaster, blue = 0xd29968, 0xffe5bc, 0x31736c
    for s in range(4):
        w, n = (14, 4) if s%2 else (20, 5)
        wall(s, 10 if s % 2 else 7)
        for i in range(n):
            a = i*w/n-w/2
            b = a+w/n
            x = (a+b)/2
            c = tint(stucco, rng.uniform(.92, 1.065))
            opening(plaster, a, b, 0, 4.61, w/n-1, 0, 2.78, .98, arch=1.36)
            strip(0xf5d2a5, a+.22, 0, .46, 2.85)
            strip(plaster, a+.22, 2.72, .69, .23, .3)
            for j in range(3):
                z = 4.61+3.52*j
                opening(c, a, b, z, z+3.52, 1.47, z+.26, z+2.76, .37)
                opened = rng.random() > .27
                for sign in [-1, 1]:
                    cx = x+(1.11 if opened else .365)*sign
                    strip(tint(blue, rng.uniform(.82, 1.12)), cx, z+.24, .7, 2.53, .094)
                    for h in (.45, 1.43, 2.43):
                        strip(0x47837a, cx, z+h, .71, .125, .16)
                strip(plaster, x, z+2.8, 2.03, .19, .22)
                strip(0xf5d2a5, x, z+.12, 1.88, .14, .15)
            strip(plaster, a+.09, 4.61, .21, 10.52)
        for j in range(3):
            z = 4.61+3.52*j
            # A deeper gallery faces the street. Side and rear rooms have
            # shorter balconies with the same cast iron uprights.
            length = w-.61 if s == 0 or j == 0 else w*.47
            strip(0xe3c59c, 0, z-.15, w+.42, .35, .38)
            strip(plaster, 0, z+.025, length, .2, 1.12)
            for h in (.48, 1.14):
                block(ink, 0, -1.04, z+h, length, .085, .075)
                for sign in (-1, 1):
                    block(ink, sign*(length/2-.04), -.49, z+h, .083, 1, .075)
            poles = int(length/.69)
            for k in range(poles+1):
                x = (k/poles-.5)*(length-.08)
                block(0x354342, x, -1.04, z+.225, .083, .083, .92, floor=False)
        strip(plaster, 0, 14.77, w+.92, .36, .47)
        block(0xf6d7a8, 0, .15, 15.13, w+.36, .43, .72, floor=False)
        block(plaster, 0, .15, 15.85, w+.44, .57, .16, floor=False)
    wall()
    block(0xb27758, 0, 0, 15, 20, 14, .13, floor=False)
    block(0xe8c79e, -5, 1.5, 15.13, 4, 6, 1.92, floor=False)
    block(0xf3d6ac, -5, 1.5, 17.05, 4.3, 6.3, .22, floor=False)
    bake('HabanaCasa', 20, 14, 15)


def loft():
    # A low two-storey workshop with separate pedestrian and freight entrances.
    wall()
    block(0x737879, 0, 0, 0, 26, 14, .85)
    for side in range(4):
        w = 14 if side % 2 else 26
        wall(side, 13 if side % 2 else 7)
        for i in range(3 if side % 2 else 5):
            n = 3 if side % 2 else 5
            a = -w/2+w*i/n
            b = a+w/n
            c = (a+b)/2
            if i == 1 and not side % 2:
                opening(0xd2c3ab, a, b, .85, 4.5, 3.9, .85, 4.1, .29)
                for h in [1.6, 2.4, 3.2]:
                    block(0x738f94, c, .26, h, 3.9, .08, .08)
                strip(0xd2d1bc, c, 4.24, 5, .2, 1.55)
            else:
                opening(0xd2c3ab, a, b, .85, 4.5, b-a-1.24, 1.95, 3.68, .27)
            opening(0xe7e0c9, a, b, 4.5, 7.4, b-a-.85, 5.05, 6.91, .32)
            strip(0x46706e, c, 4.83, b-a-.73, .24)
            strip(trim, c, 5, .12, 2, .09)
        strip(flashing, 0, 7.28, w+.48, .24, .51)
    wall()
    for s in [-1,1]:
        h = 9.02
        a,b = -13.45,13.45
        face(0x698484, *((x,y*s,z) for x,y,z in
             ([(a,0,h),(b,0,h),(b,7.4,7.46),(a,7.4,7.46)][::s])))
        wall(2+s, 13)
        face(0xdbd3bc,(-7,0,7.4),(7,0,7.4),(0,0,h))
        wall()
    block(0x97a7a6,0,0,8.97,27,.54,.17)
    bake('PortLoft',26,14,9)


def tower():
    wall()
    block(0x66747a,0,0,0,34,24,1.5)
    for side in range(4):
        w = 24 if side % 2 else 34
        wall(side,17 if side % 2 else 12)
        panel(0x364959,-w/2,w/2,1.5,42)
        for i in range(11):
            z=1.55+3.67*i
            strip(0xb7c0c1,0,z,w,.83,.35)
            strip(0xe0e1da,0,z+.82,w,.14,.7)
            if i%3==1:
                panel(0x627c8a,-w/2+1,w/2-1,z+1,z+3.53,-.04)
        for i in range(-4,5):
            strip(trim if i%4==0 else 0x8c999a, i*(w-.84)/8,1.5,
                  .78 if i%4==0 else .21,40.5,.85 if i%4==0 else .21)
        strip(0xe5dfca,0,41.8,w+1.56,.7,.82)
        if not side%2:
            strip(0xbfb3a3,0,4.76,12,.35,2.3)
    wall()
    block(0x969e9e,0,0,41.76,34,24,.39)
    block(0xa8aaaa,-6,1,42.15,10,8,3.7)
    block(trim,-6,1,45.85,10.5,8.5,.23)
    for y in [-5,0,5]:
        fan(6,y,42.15)
    bake('PortTower',34,24,46)


def span_hall():
    # Three parallel roof barrels. No name or fixed claims about function.
    wall()
    block(0x949590,0,0,0,110,58,1.1)
    for side in range(4):
        short = side%2
        w,n = (58,10) if short else (110,18)
        wall(side,55 if short else 29)
        for i in range(n):
            a=-w/2+w*i/n
            b=a+w/n
            x=(a+b)*.5
            opening(0xc0b6a1,a,b,1.1,8.2,b-a-.8,1.1,7.67,.65)
            opening(0xe1dfce,a,b,8.2,12,b-a-.42,8.61,11.64,.48)
            strip(trim,a,1, .52,11,.52)
            strip(0x8c9998,x,7.81,b-a,.38,3.3)
            if i%2==0: strip(0x988b69,x,1.1,.38,6.68,3.1)
    wall()
    for i in range(3):
        w=110/3
        x=-55+i*w
        for j in range(8):
            l=x+j*w/8
            r=l+w/8
            y=12+4.3*math.sin(math.pi*j/8)
            z=12+4.3*math.sin(math.pi*(j+1)/8)
            face(0xc7cec8 if j!=5 else 0x61808b,(l,-30,y),(r,-30,z),(r,30,z),(l,30,y))
            for s in [1,-1]:
                pts=[(l,-s*29,11.98),(r,-s*29,11.98),(r,-s*29,z),(l,-s*29,y)]
                face(0x80919a,*pts[::s])
    bake('SpanHall',110,58,16.3)


def bake(name, width, depth, height):
    """Fit all protrusions inside the footprint and bake neutral occlusion."""
    minimum = [min(q) for q in zip(*vertices)]
    extent = [max(q)-a for q, a in zip(zip(*vertices), minimum)]
    scale = [n/e for n, e in zip((width, depth, height), extent)]
    points = [tuple((v-a)*s-o for v, a, s, o in
                     zip(p, minimum, scale, (width/2, depth/2, 0))) for p in vertices]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    bvh = BVHTree.FromPolygons(points, faces)
    rgb = mesh.color_attributes.new(name='COLOR_0', type='BYTE_COLOR', domain='POINT')
    rays = [Vector((math.cos(i*math.pi/4), math.sin(i*math.pi/4), v)).normalized()
            for i in range(8) for v in (.34, 1.61)]
    for polygon, c in zip(mesh.polygons, paint):
        assert polygon.area > 1e-6, (name, polygon.index)
        n = polygon.normal
        local = [r for r in rays if n.dot(r) > .04]
        color = [((c >> s) & 255)/255 for s in (16, 8, 0)]
        for k in polygon.vertices:
            start = mesh.vertices[k].co.lerp(polygon.center, .05)+n*.018
            occlusion = 0
            for ray in local:
                dist = bvh.ray_cast(start, ray, 3)[3]
                if dist is not None:
                    occlusion += 1-dist/3
            strength = .076 if polygon.index in roof_sheets else .39
            shade = 1-strength*occlusion/max(1, len(local))
            shade *= .74+.26*min(1, start.z/1.94)
            shade *= 1-.15*max(0, -n.z)
            rgb.data[k].color_srgb = tuple(round(ch*shade*60)/60 for ch in color)+(1,)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(material)
    print(name, 'faces', len(faces), 'vertices', len(vertices))
    vertices.clear()
    faces.clear()
    paint.clear()
    roof_sheets.clear()


material = bpy.data.materials.new('HarborPaint')
material.use_nodes = True
bsdf = material.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value = .86
bsdf.inputs['Base Color'].default_value = (1, 1, 1, 1)
material.use_backface_culling = True
warehouse('WarehouseGable', 80, 36, 14, 0, 0xd1d1c5, 0x788f9c, 0x416582)
warehouse('WarehouseSaw', 96, 46, 15, 1, 0xcbab87, 0x996151, 0x794b3a)
warehouse('WarehouseFlat', 72, 32, 12, 2, 0xddded6, 0x979994, 0x447b76)
office()
casa()
loft()
tower()
span_hall()
bpy.ops.export_scene.gltf(filepath=str(out/'kit.glb'), export_format='GLB',
                          export_yup=True, export_texcoords=False, export_normals=True,
                          export_materials='EXPORT', export_vertex_color='ACTIVE',
                          export_all_vertex_colors=True, export_animations=False,
                          export_cameras=False, export_lights=False)
