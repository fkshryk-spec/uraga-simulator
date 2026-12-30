"""Build unbranded surface meshes in Blender 4.5.9. World axes in the source are Y-up.
Run from the repo via blender -b --factory-startup -t 1 -P scripts/surface_forms.py.
"""
from pathlib import Path
from math import tau, sin, cos
import bpy

out = Path(__file__).resolve().parents[1] / 'assets' / 'surfaces'
out.mkdir(parents=True, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)


def mesh(name, vertices, faces, colors=None, smooth=True):
    m = bpy.data.meshes.new(name)
    m.from_pydata([(x, -z, y) for x, y, z in vertices], [], faces)
    m.update()
    if colors:
        rgb = m.color_attributes.new(name='Color', type='BYTE_COLOR', domain='POINT')
        for value, tint in zip(rgb.data, colors):
            value.color = (*tint, 1.)
    for p in m.polygons:
        p.use_smooth = smooth
    ob = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(ob)


def export(name):
    bpy.ops.export_scene.gltf(filepath=str(out / (name+'.glb')), export_format='GLB',
        export_yup=True, export_normals=True, export_texcoords=False,
        export_materials='NONE', export_vertex_color='ACTIVE', export_all_vertex_colors=True,
        export_animations=False, export_cameras=False, export_lights=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)


def grid(name, n, height=lambda i,j: 0):
    vertices = [(i, height(i,j), j) for j in range(n+1) for i in range(n+1)]
    faces = []
    for i in range(n):
        for j in range(n):
            a = i*(n+1)+j
            b = a+n+1
            # The SW–NE diagonal is also used by the original terrain sampler.
            faces.extend(((a,b,a+1),(b,b+1,a+1)))
    mesh(name, vertices, faces)


def rnd(i, j):
    return sin(i*12.98+j*78.23)*43758.545 % 1


def earth(i, j):
    u, v = i*tau/32, j*tau/32
    return .40*sin(u+v)*cos(u*3-v)+.35*sin(u*3+v*2)+.15*cos(u*8-v*3)


def grit(i, j):
    return .55*(rnd(i%32, j%32)-.5)+.32*earth(i,j)


# Repeatable fields. Sample their height variations on the irregular charts so
# no new edges cut through fairway geometry, ramps or the existing terrain.
grid('Grass', 32, lambda i,j: round((earth(i,j)+grit(i,j))*32)/32)
grid('Asphalt', 32, lambda i,j: round((grit(i,j)+.22*cos(j*tau/8))*32)/32)
grid('Concrete', 32, lambda i,j: round((grit(i,j)*.63-(.67 if i%16==0 or j%16==0 else 0))*32)/32)
grid('Snow', 32, lambda i,j: round((.39*earth(i,j)+.28*sin((j*4+i)*tau/32))*32)/32)
grid('Relief', 12)
grid('AtlasTile', 64)
mesh('CoastFace', [(0,1,0),(1,1,0),(1,0,0),(0,0,0)], [(0,1,2),(0,2,3)])
export('landform')

# Open drift-ice packs. The base is submerged and darker. Translucent blue
# fracture edges turn white towards the top. The seventh floe is a ridge.
for j in range(7):
    n = 14+2*j
    verts, colors, faces = [], [], []
    for k in range(4):
        for i in range(n):
            a = (i+rnd(j,i)*.54)*tau/n
            r = (.56+rnd(i,j+1)*.36+.16*abs(cos(a*3+j)))*[1.03,1,.93,.62][k]
            y = [-1,.17+rnd(i,j)*.19,.42+rnd(j,i)*.18,.49+rnd(i,j+3)*.1][k]
            if j==6 and k==3:
                y += .96*max(0,1-abs(sin(a)*3))
            verts.append((r*cos(a),y,r*sin(a)))
            colors.append([(.11,.38,.48),(.48,.75,.86),(.88,.94,.98),(.96,.98,1)][k])
            if k<3:
                f, b = k*n+i, k*n+(i+1)%n
                faces.extend(((f,f+n,b),(b,f+n,b+n)))
    verts.append((.2,2.1 if j==6 else .55,0))
    colors.append((.99,1,1))
    for i in range(n):
        faces.append((4*n,3*n+(i+1)%n,3*n+i))
    mesh('Floe'+str(j), verts, faces, colors)

# Flat-topped and eroded Antarctic icebergs with wind-carved shelves.
profile = [(-.3,1,(.042,.18,.33)),(.04,1,(.07,.43,.59)),(.14,.94,(.29,.7,.86)),
           (.78,.83,(.55,.76,.83)),(.93,.80,(.76,.89,.94)),(1,.68,(.9,.95,.99)),
           (1.02,.38,(.81,.91,.97)),(1.01,.01,(.88,.94,1.))]
for seed in range(1,6):
    verts, colors, faces = [], [], []
    n = 37
    for layer, (h,r,color) in enumerate(profile):
        for i in range(n):
            a, k = i*tau/n, rnd(i,seed)
            d = r*(.82+k*.13+.12*sin(3*a+seed)+rnd(i*12,seed+layer)*.07)
            rise = 1+.025*sin(3*a)+k*.022 if seed%2 else 1+.36*cos(3*a)+.14*sin(9*a+seed)+k*.16
            verts.append((d*cos(a),h*rise,d*sin(a)))
            colors.append(tuple(v*(.98 if layer>4 else .79+.21*k) for v in color))
            if layer:
                f=(layer-1)*n+i
                t=(layer-1)*n+(i+1)%n
                faces.extend(((f,f+n,t+n),(f,t+n,t)))
    faces.append(tuple(reversed(range(7*n,8*n))))
    mesh('Berg'+str(seed-1), verts, faces, colors)

# Boat-relative displacement and fractures stay in the ocean shader.
mesh('FastIce', [(-11000,11000,0),(11000,11000,0),(-11000,-11000,0),(11000,-11000,0)],
     [(0,2,1),(2,3,1)])
chip = [(-.93,-.72,-.33),(-.3,-.94,-.86),(.82,-.65,-.4),(.77,-.66,.5),(-.38,-.93,.55),
        (-.84,.7,-.36),(-.31,.93,-.73),(.54,.51,-.45),(.81,.12,.33),(-.42,.55,.69)]
mesh('Brash',chip,[(4,3,2,1,0),(9,8,7,6,5)] +
     [(i,i+5,(i+1)%5+5,(i+1)%5) for i in range(5)], smooth=False)
export('iceform')
