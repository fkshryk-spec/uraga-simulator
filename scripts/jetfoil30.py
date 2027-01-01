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


# Geometry built in the sailing attitude. Units are metres. One saturated
# blue pigment is a mask for the optional red livery, including mullions.
blue, deep = 0x09589f, 0x0c467f
glass, glass2, glint, deck = 0x11252d, 0x172931, 0x324754, 0x96a4a7
cream = 0xfff8e9

# Waterline entrance, flared shoulders, double chine and flat transom.
# Station tuples: z, half breadth, topside y, keel y, bottom width factor.
stations = [
    (-13.70,.052,2.25,2.15,.01), (-13.52,.77,2.23,1.86,.08),
    (-13.24,1.35,2.20,1.57,.10), (-12.82,1.94,2.14,1.02,.15),
    (-12.35,2.43,2.05,.43,.19), (-11.78,2.89,1.95,-.21,.23),
    (-11.11,3.32,1.84,-.73,.28), (-10.5,3.62,1.76,-.98,.34),
    (-9.83,3.84,1.68,-1.13,.40), (-9.1,4.02,1.59,-1.24,.47),
    (-8.2,4.13,1.53,-1.34,.51), (-7.0,4.20,1.48,-1.42,.55),
    (-5.4,4.24,1.45,-1.48,.58), (-3.0,4.25,1.42,-1.55,.61),
    (0,4.25,1.4,-1.56,.63), (3,4.25,1.4,-1.56,.63),
    (6,4.235,1.4,-1.52,.62), (8.32,4.19,1.4,-1.46,.60),
    (10.3,4.1,1.4,-1.35,.57), (11.65,4.0,1.39,-1.15,.55),
    (12.65,3.89,1.39,-.93,.53), (13.06,3.76,1.39,-.8,.52)]
for side in sides:
    last = None
    for z,w,y,keel,b in stations:
        # Width of the chine decreases towards the bow. The break in the
        # upper hull is a real knuckle, with a narrow rub strip.
        lower = [
            (0, .00, steel), (b*.37, .044, alloy), (b*.77, .125, fog),
            (b, .195, fog), (b+.075,.228,white), (b+.134,.244,alloy),
            (b+.117,.27,fog), (b+.21,.47,white), (b+.271,.55,cream),
            (b+.29,.56,fog), (b+.277,.594,white),
            (.71+b*.39,.85,white), (.982,.924,white),
            (.992,.942,blue), (.998,.959,blue), (1,.968,rubber),
            (1,.985,white), (.997,1,white), (0,1,deck)]
        ring=[(side*w*a,keel+(y-keel)*f,z) for a,f,_ in lower]
        if last:
            for j in range(1,len(lower)):
                face(lower[j][2], *(last[j-1],last[j],ring[j],ring[j-1])[::side])
        else:
            face(white,*ring[::side])
        last=ring
    face(white,*last[::-side])

# Two individually raked saloons. The front wraps around each shoulder,
# transitioning from a nearly flat windscreen to the straight window bands.
def belt(y,front,rear,w,r,col):
    shape=[]
    for side in sides:
        q=[(side*w,y,rear-.27),(side*w,y,front+r)]
        for k in range(1,7):
            t=k*tau/24
            q.append((side*(w-r+r*cos(t)),y,front+r-r*sin(t)))
        shape.extend(q[::(-side)])
    return shape + [(w-.28,y,rear),(.26-w,y,rear)]

def house(levels):
    last=None
    for row in levels:
        ring=belt(*row)[::-1]
        if last:
            connect(row[-1],last,ring)
        else:
            face(row[-1],*ring[::-1])
        last=ring
    face(levels[-1][-1],*last)

def window(x,z0,z1,y0,y1,s,tilt=0):
    # Recessed glazing: clipped corner black gasket, facet reflections,
    # upper sash highlight and vertical post. Spacing is photo-estimated.
    def octagon(a,b,c,d,r,project):
        return [(s*(x+project-(y-y0)*.063),y,z+tilt*(y-y0))
            for z,y in [(a+r,c),(a,c+r),(a,d-r),(a+r,d),(b-r,d),(b,d-r),(b,c+r),(b-r,c)]]
    rim=octagon(z0,z1,y0,y1,.076,.035)
    pane=octagon(z0+.042,z1-.042,y0+.046,y1-.046,.051,.047)
    for i in range(8):
        face(glint if i==4 else seal,*(rim[i-1],rim[i],pane[i],pane[i-1])[::s])
    face(glass if int(z0*10)%3 else glass2,*pane[::s])
    rod(glint,pane[3],pane[4],.014,4)

# Winding is bottom-left, up, right as seen from starboard.
house([(1.36,-10.27,12.4,4.076,1.82,white),
       (1.70,-10.61,12.43,4.08,1.91,cream),
       (1.86,-10.72,12.43,4.08,1.93,white),
       (1.96,-10.72,12.43,4.074,1.93,blue),
       (3.05,-10.31,12.32,4.005,1.94,blue),
       (3.18,-10.24,12.25,3.995,1.93,blue),
       (3.48,-10.16,12.24,3.981,1.92,white),
       (3.54,-10.23,12.33,4.055,1.94,fog),
       (3.64,-10.23,12.33,4.055,1.94,white)])
house([(3.63,-9.43,10.70,3.555,1.29,white),
       (4.04,-9.30,10.63,3.54,1.24,white),
       (4.25,-9.27,10.61,3.54,1.24,blue),
       (5.36,-8.65,10.48,3.47,1.24,blue),
       (5.60,-8.52,10.46,3.45,1.24,blue),
       (5.77,-8.45,10.42,3.44,1.24,white),
       (5.84,-8.49,10.5,3.55,1.28,white),
       (5.95,-8.49,10.5,3.55,1.28,fog),
       (6.04,-8.4,10.4,3.42,1.23,white)])

def screen(y,z,w,r,n,rise,shift):
    bottom=belt(y,z,1,w,r,None)
    upper=belt(y+rise,z+shift,1,w-.063*rise,r,None)
    def piece(a,b,c,d):
        a,b,c,d=(Vector(q) for q in (a,b,c,d))
        for v in (a,b,c,d):
            v.x+=.026*(1 if v.x>0 else -1)
            v.z-=.023
        face(glass,d,c,b,a)
        rod(blue,a,d,.043)
        rod(deep,a,b,.027)
        rod(fog,d,c,.019)
    for k in [*range(1,7),*range(8,14)]:
        piece(bottom[k],bottom[k+1],upper[k+1],upper[k])
    for i in range(n):
        def sample(row,t):
            return Vector(row[7]).lerp(Vector(row[8]),t/n)
        a,b,c,d=sample(bottom,i),sample(bottom,i+1),sample(upper,i+1),sample(upper,i)
        piece(a,b,c,d)
        if i in (1,n-2):
            rod(rubber,a.lerp(b,.5)+Vector((0,0,-.064)),d.lerp(c,.19)+Vector((0,0,-.064)),.022)
screen(1.99,-10.72,4.073,1.94,5,.98,.368)
screen(4.32,-9.24,3.538,1.24,5,1.14,.634)

for side in sides:
    for i in range(13):
        window(4.067,-3.82+.81*i,-3.12+.81*i,2.04,2.99,side,.025)
    for i in range(3):
        window(4.067,-8.05+.83*i,-7.32+.83*i,2.04,2.99,side,.23)
    for i in range(14):
        window(3.54,-3.64+.878*i,-2.87+.878*i,4.34,5.40,side,.038)
    for i in range(3):
        window(3.54,-7.60+.955*i,-6.76+.955*i,4.32,5.44,side,.40)
    # Narrow boarded doors with inset windows, latches and yellow thresholds.
    for z in (-4.82,8.46):
        box(deep,4.071*side,2.48,z,.098,2.035,1.26)
        box(blue,4.125*side,2.56,z,.031,1.35,1.14)
        box(white,4.125*side,1.7,z,.038,.39,1.14)
        box(white,4.125*side,3.35,z,.038,.23,1.14)
        box(glass,4.15*side,2.72,z,.03,.76,.60)
        box(alloy,4.17*side,2.25,z-.4,.05,.062,.24)
        box(amber,4.17*side,1.485,z,.11,.057,1.26)
    # Stern access stairs and the angled transom bay, distinct from glazing.
    for k in range(9):
        box(fog,side*3.96,1.49+k*.25,9.04+k*.292,.45,.085,.27)
    for x in (3.72,4.2):
        for y in (0,.49,.97):
            rod(white,(x*side,1.44+y,8.95),(x*side,3.64+y,11.55),.033)
        for k in range(4):
            rod(white,(side*x,1.44+k*.73,8.95+k*.863),(side*x,2.41+k*.73,8.95+k*.863),.029)
    handrail((side*4.01,3.64,11.46),(side*3.8,3.64,12.18))
    handrail((side*3.8,3.64,12.18),(side*.03,3.64,12.18))
    # Foredeck, boarding rails, lifelines, winches, mooring bitts.
    fore=[(side*w*.945,y,z) for z,w,y,_,_ in stations[:10]]
    for a,b in zip(fore,fore[1:]):
        handrail(a,b,.62)
    rod(white,(side*.64,2.20,-13.35),(side*.64,3.31,-13.35),.042)
    box(rubber,side*.64,3.36,-13.35,.142,.113,.23)
    for z in (-11.2,12.69):
        x=side*(2.33 if z<0 else 3.17)
        y=1.88 if z<0 else 1.39
        box(alloy,x,y,z,.53,.14,.59)
        for shift in (-.155,.155):
            rod(steel,(x,y,z+shift),(x,y+.23,z+shift),.094,7)
            rod(alloy,(x,y+.23,z+shift),(x,y+.27,z+shift),.132,7)
    # External capsules on the walkway, retaining straps, saddles.
    for z in (-2.25,3.97):
        x=3.841*side
        box(deep,x,3.69,z,.49,.103,1.26)
        rod(white,(x,4.047,z-.67),(x,4.047,z+.67),.309,12)
        for t in (-.52,.52):
            rod(alloy,(x,4.047,z+t-.036),(x,4.047,z+t+.036),.324,10)
    for z0,z1 in ((-8.12,-3.02),(-1.45,3.21),(4.76,8.59)):
        handrail((side*3.969,3.64,z0),(side*3.969,3.64,z1),.78)
    box(white,side*3.77,4.31,-6.04,.38,.30,.51)
    box(0x15ac73 if side>0 else 0xd21921,side*3.96,4.34,-6.14,.106,.132,.28)
    # Twin striped ventilator heads sweep aft. Real depth in the inlet
    # fins, exhaust lips, stern radiator bays and waterjet buckets.
    x=side*2.13
    loft([(6.00,8.02,1.38,2.7,.19,white),(6.39,8.21,1.29,2.53,.18,blue),
          (6.59,8.30,1.29,2.47,.18,white),(6.84,8.42,1.25,2.39,.16,blue),
          (7.01,8.51,1.22,2.32,.15,white),(7.24,8.62,1.18,2.25,.15,blue)],x)
    box(rubber,x,7.246,8.62,.94,.047,1.98)
    for k in range(9):
        box(steel,x,7.28,7.75+k*.22,.97,.052,.069)
    for z in (10.50,12.37):
        y=4.89 if z<11 else 2.56
        box(rubber,x,y,z+.08,1.86,1.15,.15)
        for k in range(7):
            box(alloy,x,y-.48+.16*k,z+.16,1.86,.059,.09)
    box(amber,3.53*side,4.80,9.46,.084,1.25,1.88)
    for k in range(9):
        box(0xecba38,3.581*side,4.29+.13*k,9.46,.031,.036,1.75)
    rod(steel,(x,.13,12.60),(x,.12,13.48),.51,16,.43)
    rod(fog,(x,.12,13.35),(x,.12,13.55),.46,16)
    rod(rubber,(x,.12,13.54),(x,.12,13.59),.382,16)
    for a in (-1,1):
        rod(alloy,(x+.48*a,.63,12.43),(x+.445*a,.27,13.52),.055,6)
        box(steel,x+.45*a,.02,13.35,.084,.28,.381)
    rod(white,(x-.42,.57,13.37),(x+.42,.57,13.37),.066,8)
    # Angled boarding stair rails from foredeck.
    for x in (3.85,4.12):
        rod(fog,(x*side,1.54,-8.26),(x*side,3.64,-6.01),.036)
        rod(fog,(x*side,2.26,-8.26),(x*side,4.36,-6.01),.032)
        for i in range(4):
            z=-8.26+i*.75
            rod(white,(x*side,1.54+.7*i,z),(x*side,2.26+.7*i,z),.031)
    for i in range(8):
        box(fog,3.985*side,1.55+.27*i,-8.22+.28*i,.38,.08,.29)
    # Roof equipment and slim navigation antennas.
    rod(white,(1.32*side,6.02,-7.03),(1.32*side,6.33,-7.03),.102,7)
    rod(white,(1.32*side,6.3,-7.03),(1.32*side,6.3,-7.54),.079,10,.214)
    rod(glass,(1.32*side,6.30,-7.542),(1.32*side,6.30,-7.56),.16,10)
    rod(white,(side*.68,6.02,-4.08),(side*.68,6.60,-4.08),.28,10)
    rod(white,(side*.68,6.60,-4.08),(side*.68,6.88,-4.08),.28,10,.124)
    rod(alloy,(1.2*side,6.04,4.52),(0,7.68,5.0),.034)
    rod(white,(.84*side,6.0,-4.58),(0,7.22,-4.17),.056)

# Raked mast, navigation radar, white bands, two yardarms and rear stay.
for z in (-5.98,-.88,2.08):
    loft([(6.02,z,1.7,1.23,.12,alloy),(6.19,z,1.54,1.12,.112,white)])
for y0,y1,col in [(6.04,7.61,blue),(7.61,7.74,white),(7.74,7.92,blue),(7.92,8.04,white),(8.04,9.21,blue)]:
    rod(col,(0,y0,-4.58+(y0-6)*.24),(0,y1,-4.58+(y1-6)*.24),.13-(y0-6)*.017,10)
rod(white,(0,9.19,-3.81),(0,9.5,-3.81),.093,8)
rod(blue,(-.98,8.58,-3.96),(.98,8.58,-3.96),.052,7)
rod(fog,(0,6.11,4.61),(0,7.81,5.07),.079,7,.052)
rod(white,(-.79,7.64,5.03),(.79,7.64,5.03),.053,6)
box(white,0,6.84,-5.96,1.27,.14,.66)
rod(white,(0,6.11,-5.94),(0,7.26,-5.94),.126,8)
box(white,0,7.27,-5.94,2.55,.15,.23)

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

# Optional CPU-only proof renders from the same mesh. No change to GLB.
import sys
if '--preview' in sys.argv:
    out = Path(sys.argv[sys.argv.index('--preview')+1]).resolve()
    out.mkdir(parents=True,exist_ok=True)
    for i,col in enumerate(colors):
        if col in (blue,deep):
            rgba=paint.data[i].color
            factor=min(1,max(.48,rgba[2]/.347))
            paint.data[i].color=(.81*factor,.012*factor,.018*factor,1)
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
    scene.cycles.samples=10
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1440
    scene.render.resolution_y=810
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    bpy.ops.object.light_add(type='SUN',location=(-12,16,24))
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
    camera.data.ortho_scale=32
    for view,p in [('bow',(-44,14,11)),('stern',(31,-33,16))]:
        camera.location=p
        camera.rotation_euler=(Vector((0,0,2.3))-camera.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(out/('jetfoil-'+view+'.png'))
        bpy.ops.render.render(write_still=True)
