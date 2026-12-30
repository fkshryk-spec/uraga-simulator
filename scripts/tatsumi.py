"""Blender 4.5 LTS: -b --factory-startup --python-exit-code 1 -P scripts/tatsumi.py

Local metres from the west end of the quay. X follows the quay east, Y goes
inland, Z is up. Stowage, parked vehicles and equipment are illustrative.
The water-facing wall, fenders and bollards belong to the game shoreline.
"""
from contextlib import contextmanager
from math import cos, sin, pi, tau
from pathlib import Path
from random import Random

import bpy
from mathutils import Vector


folder = Path(__file__).resolve().parents[1] / 'assets' / 'tatsumi'
folder.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
rng = Random(20261230)
vertices, faces, colors = [], [], []
origin = (0, 0, 0, 0)
length = 1127.09
white, zinc, steel, slate = 0xeaeae3, 0xbac2c2, 0x819299, 0x4b626e
ink, glass, tyre = 0x25343b, 0x244a60, 0x262d31
gold, safety, red = 0xf3b537, 0xe7822c, 0xb5513b
sides = (-1, 1)
crates = [0x577e96, 0x97b3bb, 0x3a8092, 0xc1c8c6, 0x586f88, 0xac614d, 0x829481]


def tint(c, f):
    return sum(min(255, round(((c >> i) & 255)*f)) << i for i in (16, 8, 0))


def point(x, y, z):
    a, b, c, angle = origin
    return a + x*cos(angle) - y*sin(angle), b + x*sin(angle) + y*cos(angle), c + z


@contextmanager
def place(x, y, z=0, angle=0):
    global origin
    saved = origin
    origin = (*point(x, y, z), saved[3]+angle)
    try:
        yield
    finally:
        origin = saved


def face(color, *ps):
    i = len(vertices)
    vertices.extend(point(*p) for p in ps)
    faces.append(tuple(range(i, len(vertices))))
    colors.extend([color]*len(ps))


def join(color, lo, hi):
    for i in range(len(lo)):
        face(color, lo[i-1], lo[i], hi[i], hi[i-1])


def rectangle(x, y, z, w, d):
    return [(x+i*w/2, y+j*d/2, z) for i, j in [(-1,-1), (1,-1), (1,1), (-1,1)]]


def paint(color, x, y, z, w, d):
    face(color, *rectangle(x, y, z, w, d))


def footprint(x, y, w, d):
    # Two-tone contact shade independent of the game's directional sun.
    paint(0x868a89, x, y, .047, w+.34, d+.33)
    paint(0x676e6f, x, y, .052, w, d)


def panel(color, x, y, z, w, h):
    face(color, (x-w/2,y,z), (x+w/2,y,z), (x+w/2,y,z+h), (x-w/2,y,z+h))


def block(color, x, y, z, w, d, h, bottom=False):
    # z is the base of the part. Omit undersides of parts resting on a surface.
    lo = rectangle(x, y, z, w, d)
    hi = rectangle(x, y, z+h, w, d)
    join(color, lo, hi)
    face(color, *hi)
    if bottom:
        face(color, *lo[::-1])


def bar(color, a, b, radius, n=6, end=None):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [u*cos(i*tau/n)+v*sin(i*tau/n) for i in range(n)]
    lo = [a+r*radius for r in ring]
    hi = [b+r*(end if end is not None else radius) for r in ring]
    join(color, lo, hi)
    if n > 4:
        face(color, *lo[::-1])
        face(color, *hi)


def bake(name):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    assert not mesh.validate(verbose=True), name
    attr = mesh.color_attributes.new(name='COLOR_0', type='BYTE_COLOR', domain='POINT')
    palette = {c:tuple(((c >> i) & 255)/255 for i in (16,8,0))+(1,) for c in set(colors)}
    for i, c in enumerate(colors):
        attr.data[i].color_srgb = palette[c]
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    print(name, sum(len(f)-2 for f in faces), 'triangles', flush=True)
    vertices.clear()
    faces.clear()
    colors.clear()


def container(color, detailed=False, width=3.48):
    # Short domestic freight box with reinforced corners and twin outward doors.
    r = width/2
    rim = tint(color, 1.21)
    if origin[2] == 0:
        footprint(0, 0, width+.05, 2.23)
    block(color, 0, 0, 0, width, 2.22, 2.25)
    paint(rim, 0, 0, 2.27, width+.08, 2.3)
    for s in sides:
        y = 1.14*s
        panel(rim, 0, y, 0, width+.06, .14)
        panel(rim, 0, y, 2.14, width+.06, .12)
        for x in (-r+.04, 0, r-.04):
            panel(rim, x, y, .14, .104, 2)
        if detailed:
            for i in range(1, 10):
                if i != 5:
                    panel(tint(color,.83), width*(i/10-.5), y, .24, .092, 1.77)
            for x in (-.61,.61):
                panel(ink, x, 1.155*s, .03, .27, .1)
    if detailed:
        with place(0, 0, 0, -pi/2):
            for x in (-.98, -.64, -.21, .21, .64, .98):
                panel(zinc, x, -r-.034, .12, .067, 2.03)
            panel(ink, 0, -r-.03, .04, .061, 2.16)
            for x in (-.39,.39):
                panel(white, x, -r-.054, .76, .45, .081)
            panel(white, .48, -r-.05, 1.56, .35, .25)


def pallet(kind):
    # Four-way pallet. Interleaved rows of market crates or wrapped cartons.
    if origin[2] == 0:
        paint(0x777972, 0, 0, .048, 1.22, 1.24)
    for x in (-.45,0,.45):
        block(0x966f48, x, 0, 0, .14, 1.12, .115)
    block(0xc49a69, 0, 0, .115, 1.12, 1.12, .061)
    if kind == 'empty':
        for i in range(4):
            block(0x9d7956, 0, 0, .176+i*.168, 1, 1.01, .106)
            block(0xc8a273, 0, 0, .282+i*.168, 1.12, 1.12, .061)
    elif kind == 'cases':
        c = rng.choice([0x42849d, 0xbb6a41, 0x83a585, 0xd7a950])
        for i in range(rng.choice([3,4,5])):
            block(c, 0, 0, .176+i*.262, 1.03, 1.03, .222)
            block(tint(c,1.2), 0, 0, .398+i*.262, 1.074, 1.074, .04)
            for s in sides:
                for x in (-.27,.27):
                    panel(ink, x, .532*s, .296+i*.262, .18, .055)
    else:
        c = rng.choice([0xd8c39e, 0xb49570, 0xd4d9d5, 0xd5ae83])
        block(c, 0, 0, .176, 1.08, 1.06, 1.13)
        for x in (-.32,.32):
            block(slate, x, 0, .176, .035, 1.093, 1.15)
        for s in sides:
            panel(white, 0, .545*s, .79, .35, .22)


def axle(x, offset, radius, depth=.29, color=zinc):
    for s in sides:
        y = s*offset
        bar(tyre, (x,y-s*depth,radius), (x,y,radius), radius, 8)
        bar(color, (x,y,radius), (x,y+s*.04,radius), radius*.55, 8)


def forklift(loaded=False):
    # Counterweight, open overhead guard, telescopic mast, forks and carriage.
    color = rng.choice([gold, safety, 0xde9132])
    footprint(-.12, 0, 2.69, 1.51)
    for x, r in [(-.89,.32), (.77,.4)]:
        axle(x, .72, r, .26, slate)
    block(slate, -.12, 0, .25, 2.55, .93, .44, True)
    block(color, -.91, 0, .63, 1.12, 1.28, .74)
    block(color, .39, 0, .67, 1.48, 1.37, .21)
    block(ink, -.08, 0, .91, .56, .56, .18)
    block(ink, -.34, 0, 1, .14, .54, .55)
    bar(slate, (.64,0,.84), (.38,0,1.3), .055)
    bar(ink, (.38,0,1.3), (.36,0,1.36), .18, 8)
    block(color, -.06, 0, 2.12, 1.67, 1.34, .132, True)
    block(gold, -.66, -.44, 2.252, .17, .17, .17)
    base = .37 if loaded else .08
    for s in sides:
        for x in (-.8,.67):
            block(ink, x, s*.58, .84, .091, .092, 1.29)
        block(ink, 1.14, s*.49, .17, .17, .14, 2.62)
        block(steel, 1.23, s*.43, base, .08, .08, 2.33)
        block(ink, 1.94, s*.295, base, 1.32, .138, .077, True)
        block(ink, 1.3, s*.295, base, .092, .14, .86)
    block(slate, 1.24, 0, base+.54, .17, 1.13, .27)
    block(ink, 1.14, 0, 2.67, .15, 1.12, .14)
    if loaded:
        with place(1.98, 0, base+.08, pi/2):
            pallet('cartons')


def truck(flatbed=False):
    # Cab-over truck, local +X forwards. Recess the wheels beneath the deck.
    cab = rng.choice([white, white, 0x3e8196, 0x6990aa, 0xd7ceb7])
    footprint(-.1,0,8.94,2.54)
    block(ink, 0, 0, .42, 8.36, 1.59, .48, True)
    for x in (-3.16,-2,3.12):
        axle(x, 1.18, .48, .39)
    block(cab, 3.29, 0, .93, 2.11, 2.29, 1.04)
    join(glass, rectangle(3.29,0,1.97,2.11,2.29), rectangle(3.14,0,2.88,1.81,2.23))
    block(cab, 3.14, 0, 2.88, 1.96, 2.34, .18)
    block(steel, 4.28, 0, .55, .25, 2.37, .38)
    block(ink, 4.36, 0, 1.05, .084, 1.49, .52)
    for h in [1.11,1.26,1.42]:
        block(zinc, 4.41, 0, h, .05, 1.37, .059)
    for s in sides:
        block(white, 4.37, s*.916, 1.1, .08, .32, .21)
        block(cab, 2.36, s*1.12, 1.96, .27, .07, .98)
        bar(cab, (4.34,s*1.13,1.96), (4.04,s*1.1,2.89), .078, 4)
        bar(ink, (4.06,s*1.12,2.3), (4.33,s*1.41,2.37), .041, 4)
        block(ink, 4.33, s*1.41, 2.21, .11, .17, .35)
        block(slate, -.11, s*1.09, .59, 2.78, .16, .29)
        block(red, -4.52, s*.9, .78, .14, .45, .19)
    block(slate, -1.24, 0, .97, 6.69, 2.46, .19, True)
    if flatbed:
        with place(-1.84,0,1.16):
            container(rng.choice(crates), True)
    else:
        block(0xd1d7d5, -1.24, 0, 1.16, 6.62, 2.41, 2.55)
        for s in sides:
            for h in (1.31,1.73,2.14,2.55,2.96,3.37):
                panel(zinc, -1.24, s*1.22, h, 6.56, .085)
            block(steel, -4.58, s*.57, 1.23, .065, .065, 2.36)
        block(white, -1.24, 0, 3.71, 6.7, 2.47, .09)


def paving():
    # Separate concrete aprons and asphalt carriageways, including the service
    # lane along the quay face. Leave the first 3.1 metres to the coastline.
    for a, b, c in [(3.12,6,0xb1afa7), (6,15,0x797e80), (15,50,0x9b9e9c),
                    (50,57,0x82878a), (57,91,0x949797), (91,104,0x74797e),
                    (104,120,0x989b99)]:
        for i in range(0,1127,31):
            w = min(length-i,31)
            paint(tint(c,rng.uniform(.972,1.027)), i+w/2, (a+b)/2, 0, w, b-a)
    for y in (5.68,15.35,91.43,103.64):
        paint(gold if y == 5.68 else 0xe0dfd6, length/2, y, .029, length, .165)
    for x in range(4,1127,9):
        paint(white, x, 97.5, .031, 3.77, .17)
        paint(0xc2bfb2, x, 10.5, .032, 1.6, .13)
    for x in (148,283,410,500,597,675,757,1064):
        paint(0x83878a, x, 53, .012, 7, 76)
        for s in sides:
            paint(white, x+3.31*s, 53, .036, .14, 73)
        for y in (17,89):
            paint(white, x, y, .034, 6.6, .37)
    for x in (278,395,465,753):
        for j in range(11):
            paint(white, x, 92.65+j*.98, .046, 2.76, .48)
    # Yard bays and spacing lines across the sorting and steel storage areas.
    for a, b, y, d, step in [(157,277,33,31,12), (158,276,73,29,12),
                              (415,451,34,32,3), (511,591,34,31,10),
                              (682,742,34,31,12), (772,922,34,31,15),
                              (937,1057,33,31,4), (1070,1110,73,28,4)]:
        for i in range(a,b+1,step):
            paint(0xd4d1be, i, y, .028, .121, d)
        paint(0xd4d1be, (a+b)/2, y+d/2, .028, b-a, .124)
    for x in (264,292,401,421):
        for k in range(8):
            with place(x,17+k*1.23,0,pi/4):
                paint(gold, 0, 0, .037, 2.52, .28)
    for x in (301,315,329,343,357,371,385):
        paint(white, x, 20.71, .032, .19, 9.84)
    # Rear service street below the second line of warehouse facades.
    paint(0x929999, 359.5, 210.5, 0, 371, 129)
    for x, w in [(280,10), (463,17)]:
        paint(0x71777b, x, 210.5, .017, w, 129)
        for i in range(14):
            paint(white, x, 150+i*9, .044, .19, 3.35)


def duct(x, y, z):
    block(slate, x, y, z, 3.4, 2.2, .38)
    block(zinc, x, y, z+.38, 3.26, 2.12, 1.18)
    block(white, x, y, z+1.56, 3.43, 2.32, .16)
    for s in sides:
        face(ink, *((x+.81*s+.62*cos(i*pi/4), y+.62*sin(i*pi/4), z+1.75) for i in range(8)))
        for i in range(3):
            panel(slate, x, y+1.077*s, z+.55+i*.33, 2.91, .133)


def freight_shed():
    # Approximate bounds of OSM way 491027914 in quay coordinates.
    # A blue sheet roof wraps the east end of the darker southern slope.
    blue, fascia, ivory = 0x559cc5, 0x327695, 0xdedfd6
    west, east, front, back = 297.5, 390.75, 29.05, 80.3
    x0, y0 = (west+east)/2, (front+back)/2
    w, d = east-west, back-front
    eave, ridge = 10.9, 13.35
    block(0x8e9696, x0, y0, 0, w, d, 1.04)
    block(ivory, x0, y0+1.1, 1.04, w, d-2.2, eave-1.04)
    for x in (west,east):
        face(ivory, (x,front,eave), (x,back,eave), (x,y0,ridge))
        for y in range(34,79,6):
            block(zinc, x, y, 1.01, .32, .41, 9.9)
            block(glass, x, y+2.45, 7.78, .14, 3.94, 1.22)
        for i in range(4):
            block(slate, x, y0, 11.23+i*.34, .14, 7.28, .15)
    for end in (front-.65, back+.65):
        face(blue, (west-.73,end,eave), (east+.73,end,eave),
             (east+.73,y0,ridge), (west-.73,y0,ridge))
        block(fascia, x0, end, 10.48, w+1.45, .37, .45)
        for i in range(32):
            x = west-.49+i*3.04
            bar(0x82b9d4, (x,end,eave+.03), (x,y0,ridge+.03), .066, 4)
    block(0xc0d3d5, x0, y0, ridge-.06, w+1.48, .58, .23)
    # Panel-like strips visible in the aerial imagery. Their function and
    # individual module sizes are not surveyed.
    def roof_point(x, y, lift=.14):
        return x, y, eave+(ridge-eave)*(y-front+.65)/(y0-front+.65)+lift
    for i in range(12):
        x = 299.6+i*5.29
        for j in range(6):
            y = 30.7+j*3.69
            face(0x445e74 if j%2 else 0x506d85, roof_point(x,y), roof_point(x+5.12,y),
                 roof_point(x+5.12,y+3.43), roof_point(x,y+3.43))
            bar(0x96adb8, roof_point(x,y), roof_point(x+5.12,y), .061, 4)
    # Recessed roller shutters behind a projecting transhipment platform.
    # A dark interior and shaded returns give the open bays real depth.
    with place(x0,front):
        block(0x90999b, 0, -1.32, 0, w, 2.64, 1.04)
        block(0x9b9e9c, 0, -1.32, 1.04, w+.14, 2.73, .13)
        paint(0x757977, 0, -2.95, .045, w, .83)
        block(0x7a858a, 0, -2.7, .53, w+.11, .1, .19)
        block(ivory, 0, 1.1, 6.23, w, 2.2, 4.67)
        block(fascia, 0, -.1, 9.84, w+.1, .29, .42)
        block(steel, 0, -2.27, 6.17, w+1, 4.95, .28, True)
        block(blue, 0, -4.79, 6.17, w+1, .16, .4)
        for j in range(11):
            x = (j-5)*w/11
            block(0x787e7e, x, 1.1, 1.04, w/11, 2.22, .12)
            for s in sides:
                block(0xc6c9c5, x+s*3.72, 1.1, 1.15, 1.035, 2.2, 5.08)
                block(tyre, x+s*2.98, -2.75, .26, .39, .24, .85)
                block(gold, x+s*3.42, -2.28, 1.16, .19, .19, 1.18)
                bar(zinc, (x+s*3.59,-.12,8.07), (x+s*3.59,-4.41,6.47), .085, 4)
            panel(ink, x, 2.14, 1.13, 6.46, 5.11)
            opening = (1.17,4.81,5.69,2.37,5.12,5.78,1.17,4.92,2.28,5.74,1.17)[j]
            block(0xacb9b9, x, .38, opening, 6.45, .27, 6.24-opening, True)
            for k in range(int((6.23-opening)/.48)):
                panel(steel, x, .215, opening+.13+k*.48, 6.45, .062)
            panel(glass, x, -.04, 7.88, 6.85, 1.34)
            for dx in (-1.71,0,1.71):
                panel(white, x+dx, -.075, 7.87, .11, 1.38)
            block(zinc, x, -.17, 7.73, 7.13, .44, .16)
            block(white, x, -3.41, 5.96, 2.91, .42, .22, True)
            if opening > 4:
                for k in (-1,1):
                    with place(x+k*1.33, .94, 1.16):
                        pallet('cartons' if k == 1 else 'cases')
        for i in range(12):
            x = (i-5.5)*w/11
            block(zinc, x, -.17, 1.15, .33, .36, 9.39)
            bar(steel, (x,-.51,1.15), (x,-.51,10.61), .12)
            for h in (1.3,2.05,2.8):
                block(gold, x, -.35, h, .41, .44, .39)
    for i in range(9):
        x = 303+i*10.1
        block(zinc, x, back, 1, 6.29, .23, 5.25)
        block(glass, x, back, 7.83, 7.33, .13, 1.39)
    block(blue, x0, back+1.21, 6.3, w, 3.43, .24, True)


def warehouse(x1, x2, y1, y2, h, color, roof):
    w, d = x2-x1, y2-y1
    with place((x1+x2)/2, (y1+y2)/2):
        block(0x8f9a9a, 0, 0, 0, w, d, 1.19)
        block(color, 0, 0, 1.19, w, d, h-1.19)
        block(roof, 0, 0, h, w+.7, d+.71, .41, True)
        block(tint(roof,.87), 0, 0, h+.41, w-1.2, d-1.2, .08)
        for i in range(max(1,round(d/22))):
            duct(w*.21, -d/2+8+i*20, h+.49)
        for i in range(1,round(d/7)):
            block(tint(color,.82), 0, i*7-d/2, 1.18, w+.45, .32, h-1.18)
        if h>10:
            for level in range(8, int(h)-1, 4):
                for y in range(4,int(d)-2,7):
                    block(slate, 0, y-d/2, level, w+.18, 4.21, 1.21)
        n = max(1,round(w/8))
        for i in range(n):
            x = (i+.5)*w/n-w/2
            panel(rng.choice([slate,steel,zinc]), x, -d/2-.051, 1.2, w/n*.71, min(4.13,h-1.53))
            for level in range(8, int(h)-1, 4):
                panel(glass, x, -d/2-.063, level, w/n*.79, 1.23)
        block(steel, 0, -d/2-1.07, min(h-.48,5.59), w+.08, 2.26, .33, True)


def mobile_crane():
    # Stabilised rough-terrain crane. The lowered hook stays above the yard.
    footprint(0,0,8.49,2.81)
    block(slate, 0, 0, .67, 8.2, 2.26, .72, True)
    for x in (-2.49,2.49):
        axle(x, 1.39, .62, .54)
    for x in (-3.66,3.66):
        block(steel, x, 0, .68, .43, 6.05, .43)
        for s in sides:
            bar(ink, (x,3*s,0), (x,3*s,.12), .42, 8)
            bar(zinc, (x,3*s,.12), (x,3*s,1.34), .19, 8)
    block(gold, 0, 0, 1.38, 8.87, 2.79, .39, True)
    bar(ink, (0,0,1.77), (0,0,2.18), 1.12, 12)
    block(safety, -1.56, 0, 2.11, 4.73, 2.76, 1.29, True)
    block(gold, 1.75, -1, 2.11, 2.61, 1.38, .65)
    block(glass, 1.75, -1, 2.76, 2.57, 1.31, 1.41)
    block(gold, 1.75, -1, 4.17, 2.72, 1.42, .16)
    for x in (.5,1.45,3):
        block(gold, x, -1.65, 2.76, .11, .11, 1.41)
    for i in range(4):
        panel(ink, -2.74, -1.41, 2.3+i*.27, 1.83, .136)
    for x, z, r, color in [(-2,3.43,.88,gold), (3.2,8.63,.68,safety), (7.2,12.63,.47,zinc)]:
        bar(color, (x,0,z), (x+5.32,0,z+5.32), r, 4)
    bar(slate, (1.52,0,2.68), (3.52,0,8.33), .37, 8)
    for s in sides:
        bar(ink, (12.4,.23*s,17.9), (12.4,.23*s,3.15), .046, 4)
    bar(slate, (12.4,-.5,17.88), (12.4,.5,17.88), .48, 8)
    block(gold, 12.4, 0, 2.74, .63, .69, .56, True)
    bar(ink, (12.4,0,2.74), (12.4,0,2.33), .091)
    bar(ink, (12.4,0,2.33), (12.64,0,2.52), .091)


def light():
    block(steel, 0, 0, 0, .91, .93, .69)
    bar(zinc, (0,0,.69), (0,0,13.55), .21, 8, .13)
    block(steel, 0, 0, 13.53, 3.24, .26, .21)
    for dx in (-1.23,0,1.23):
        block(slate, dx, -.26, 13.74, .91, .45, .72)
        panel(0xffecc9, dx, -.506, 13.81, .81, .57)


def steel_load(pipes):
    # Storage dunnage under parallel bundles of rolled sections and pipe.
    footprint(0,0,11.95,5.47)
    for x in (-4,0,4):
        block(0x806954, x, 0, 0, .33, 5.74, .38)
    color = rng.choice([0x684e46, 0x815b4e, 0x845f53, 0x635352, 0x685c59, 0x575657])
    if pipes:
        for i in range(6):
            y = (i-2.5)*.88
            bar(color, (-5.96,y,.814), (5.96,y,.814), .435, 8)
            for s in sides:
                face(ink, *((s*5.98,y+.349*sin(a*pi/4),.814+.349*cos(a*pi/4)) for a in range(8)))
        for i in range(4):
            y = (i-1.5)*.88
            bar(tint(color,1.09), (-5.94,y,1.67), (5.94,y,1.67), .435, 8)
    else:
        for i in range(6):
            y = (i-2.5)*.89
            block(color, 0, y, .38, 11.98, .81, .12)
            block(tint(color,.76), 0, y, .50, 11.98, .12, .98)
            block(tint(color,1.11), 0, y, 1.48, 11.98, .81, .12)
        for x in (-3.2,3.2):
            block(slate, x, 0, .34, .15, 5.38, 1.31)


def box_rows(x, y, columns, rows, palette, depth=2, width=3.48):
    for i in range(columns):
        for j in range(rows):
            if j and rng.random()<.13:
                continue
            for k in range(rng.randint(1,depth)):
                with place(x+i*(width+.39), y+j*2.58, 2.29*k):
                    container(rng.choice(palette), j == 0 or i == 0, width)


def pallet_rows(x, y, columns, rows):
    for i in range(columns):
        for j in range(rows):
            with place(x+i*1.36, y+j*1.33, 0, rng.uniform(-.04,.04)):
                pallet(rng.choice(['cases','cartons','cartons','empty']))


paving()
bake('Apron')
freight_shed()
warehouse(324.75,374,105.46,120.12,5.9, 0xe1e2dc, 0x559bbc)
bake('TransitShed')

# Five groups behind the berth, simplified from OSM ways 163068176,
# 163068178, 163068186, 211240337, 491027855/6, 491192751 and 491192752.
for outline in [(181.5,205.8,168.5,194.1,12), (207.8,227.8,170.9,199.5,15.5),
                (181,194.7,159.9,168.2,6.3), (212.7,227.9,152,168.5,9.6),
                (240.5,269.1,151.8,216,18.8), (314,384,151.7,234.5,24.5),
                (338,384,234.5,245.3,22), (396.8,435.5,158.8,249,19.5),
                (486.2,537.5,166.2,270,25)]:
    warehouse(*outline, rng.choice([0xd5d3c8,0xc8d3d5,0xcebfb3]), rng.choice([zinc,0xe2e5df,0xb4c4c7]))
bake('Warehouses')

# Island freight at the water-facing doors. Keep the drive-through lane clear.
for x,y,n,m in [(307.7,22.8,4,2), (324.6,19.5,4,3), (347,22.3,3,2),
                (365.6,18.8,5,2), (385.4,21.6,3,3), (292.2,29,2,5)]:
    pallet_rows(x,y,n,m)
for x,y,n in [(300,19.8,2),(335.4,23.8,2),(373.6,22,3),(394.2,35.3,3)]:
    box_rows(x,y,n,1,crates,1)
for x in [291.8,398.1,516.2,586.4,697.6,867.2,1018,186,125]:
    with place(x,16.2):
        light()
for x in [118,219,302,395,441,531,634,730,842,942,1081]:
    with place(x,89.1):
        light()
bake('IslandFreight')

# Mixed cargo west of the shed, refrigerated boxes and general cargo east.
for x,y,n in [(22,28,3),(73,42,3),(111,25,4),(184,68,3),(227,28,3),(440,43,4)]:
    pallet_rows(x,y,n,2)
for x,y,n,m in [(37,29,6,4),(94,32,4,4),(107,72,6,3),(163,34,3,5),
                (202,22,3,5),(236,34,4,4),(245,65,6,6),(172,76,5,3)]:
    box_rows(x,y,n,m,crates,1 if x<71 else 2)
for x,y in [(81,28),(125,37),(125,46),(189,28),(189,36),(224,40),(224,47),(217,65)]:
    with place(x,y):
        steel_load(x in (81,189,217))
bake('WestYard')
cool = [white,0xdce5e4,0x7097b5,0x4685ad,0x8fb3cd,0xd0d1cb]
for x,y,n,m in [(451,27,3,3),(478,42,3,3),(522,27,4,4),(544,24,5,5),
                (568,24,5,5),(554,41,7,3),(513,71,4,3),(540,61,6,5),
                (571,67,5,6),(627,73,6,4)]:
    box_rows(x,y,n,m,cool,2)
for x,y in [(420,22),(451,41),(482,30),(511,22),(531,44),(583,45),(525,59)]:
    pallet_rows(x,y,4,2)
bake('ColdStoreYard')

for x in (608,624,641,658,691,707,727,742,780,797,815,832,852,869,890,910):
    for i,y in enumerate((23,30,37,44,64,71,78)):
        if x<650 and y>=64 or rng.random()<.16:
            continue
        with place(x,y):
            steel_load((int(x)+i)%7 == 0)
bake('SteelYard')
for x,y,n in [(951,28,4),(991,28,4),(1029,28,4),(1081,28,4),
              (936,69,6),(975,69,6),(1016,69,6),(1078,69,5)]:
    box_rows(x,y,n,3,crates,2,6.05)
bake('EastYard')

for x,y,angle,load in [(302,23.3,.08,True),(316,19.6,1.42,False),
                       (331.6,21.8,-1.4,False),(343,21.9,.23,True),
                       (363.5,22.3,2.89,False),(380,17.6,3.05,True),
                       (295.6,35,-1.48,False),(404,24,.72,True),
                       (236,24,2.26,False),(484,25,-.14,True),(548,39,1.16,False)]:
    with place(x,y,0,angle):
        forklift(load)
for x,y,angle,flat in [(48,61,0,False),(132,73,pi/2,True),(165,24,0,True),
                       (212,80,pi,False),(251,28,pi/2,True),(319.7,21.6,-pi/2,False),
                       (355,21.6,-pi/2,True),(399,74,pi/2,False),(430,35,pi/2,False),
                       (436,35,pi/2,True),(591,78,-pi/2,False),(762,72,-pi/2,True),
                       (943,33,-pi/2,False),(983,33,pi/2,False),(1018,33,-pi/2,True),
                       (1081,46,pi,False),(1093,46,pi,True),(1105,46,pi,False)]:
    with place(x,y,0,angle):
        truck(flat)
for x,y,angle in [(267,23,-.21), (466,22,.14), (879,85,pi)]:
    with place(x,y,0,angle):
        mobile_crane()
bake('Vehicles')

bpy.ops.export_scene.gltf(filepath=str(folder/'quay.glb'), export_format='GLB',
    export_yup=True, export_texcoords=False, export_normals=False,
    export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True,
    export_animations=False, export_cameras=False, export_lights=False)
