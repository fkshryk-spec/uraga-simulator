"""Blender 4.5.9 LTS. Additive, generic port details in metres.
Run blender -b --factory-startup --python-exit-code 1 -P scripts/equipment_models.py
Axes below follow Three.js. X along the quay, Y up, +Z out to sea.
Only the original simulation mesh controls lights, clearance and berthing.
"""
from math import sin, cos, tau
from pathlib import Path
import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'equipment'
out.mkdir(exist_ok=True, parents=True)
paint = bpy.data.materials.new('QuayMetal')
paint.use_nodes = True
paint.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .88
paint.use_backface_culling = True
verts, faces, colors = [], [], []
carbon, tyre, steel, zinc = 0x192029, 0x303940, 0x657884, 0xadb8b7
gold, sun, cream, glass = 0xdba23c, 0xf6c961, 0xe8e5d7, 0x304d5d
bronze, oxide, green = 0x936337, 0x974b38, 0x3b726f


def poly(c, *pts):
    i = len(verts)
    verts.extend((p[0], -p[2], p[1]) for p in pts)
    faces.append(tuple(range(i, len(verts))))
    colors.append(c)


def rod(c, a, b, w, d=None):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    ref = Vector((0,0,1)) if abs(axis.z)<.9 else Vector((0,1,0))
    u = axis.cross(ref).normalized()
    v = axis.cross(u)
    u, v = u*w/2, v*(w if d is None else d)/2
    p = [a-u-v, a+u-v, a+u+v, a-u+v]
    q = [pt+b-a for pt in p]
    poly(c, *p[::-1])
    poly(c, *q)
    for k in range(4):
        poly(c, p[k-1], p[k], q[k], q[k-1])


def box(c,x,y,z,w,h,d):
    rod(c,(x,y-h/2,z),(x,y+h/2,z),w,d)


def wheel(c,x,y,z,layers,count=16,axis=1,cap=False):
    prev = None
    for rise,r in layers:
        a = [i*tau/count for i in range(count)]
        if axis==1:
            row = [(x+r*cos(t),y+rise,z+r*sin(t)) for t in a]
        elif axis==0:
            row = [(x+rise,y-r*cos(t),z+r*sin(t)) for t in a]
        else:
            row = [(x+r*cos(t),y-r*sin(t),z+rise) for t in a]
        if prev:
            for k in range(count):
                poly(c,prev[k-1],row[k-1],row[k],prev[k])
        elif cap:
            poly(c,*row)
        prev = row
    if cap:
        poly(c,*row[::-1])


def ring(c,y,r,t,segments=16):
    wheel(c,0,y,0,[(-t/2,r-t/2),(-t/2,r+t/2),(t/2,r+t/2),(t/2,r-t/2),(-t/2,r-t/2)],segments)


def emit(name):
    geo = bpy.data.meshes.new(name)
    geo.from_pydata(verts, [], faces)
    geo.update()
    bvh = BVHTree.FromPolygons(verts,faces)
    rgb = geo.color_attributes.new(name='COLOR_0', type='BYTE_COLOR',domain='POINT')
    rays = [Vector((cos(i*tau/6),sin(i*tau/6),v)).normalized() for i in range(6) for v in (.33,1.65)]
    for p,c in zip(geo.polygons,colors):
        assert p.area>1.e-8, (name,p.index)
        n = p.normal
        near = [r for r in rays if n.dot(r)>.08]
        for k in p.vertices:
            pt = geo.vertices[k].co.lerp(p.center,.08)+n*.004
            shade = 0
            for r in near:
                dist = bvh.ray_cast(pt,r,.88)[3]
                if dist is not None:
                    shade += 1-dist/.88
            value = (1-.42*shade/max(1,len(near)))*(.89+.11*n.z)
            rgb.data[k].color_srgb = tuple(round(((c>>s)&255)*value/4)*4/255 for s in (16,8,0))+(1,)
    ob = bpy.data.objects.new(name,geo)
    bpy.context.collection.objects.link(ob)
    geo.materials.append(paint)
    print(name, 'triangles',sum(len(f)-2 for f in faces))
    faces.clear()
    verts.clear()
    colors.clear()


# Cast fillets, scuff ring and sun-faded top. Preserve the existing .46 m
# shaft and the diameter and y datum where the eye splice sits on it.
wheel(tyre,0,0,0,[(.159,.314),(.198,.311),(.218,.261),(.3,.228)],20)
wheel(steel,0,0,0,[(.536,.227),(.599,.249),(.646,.273)],20)
wheel(bronze,0,0,0,[(.612,.247),(.656,.325),(.682,.356)],20)
wheel(gold,0,0,0,[(.682,.355),(.714,.365),(.788,.365),(.83,.35)],20)
wheel(sun,0,0,0,[(.829,.352),(.852,.325),(.867,.186)],20,cap=True)
for side in (-1,1):
    for end in (-1,1):
        wheel(tyre,side*.32,.164,end*.3,[(0,.066),(.032,.066)],8,cap=True)
        wheel(steel,side*.32,.189,end*.3,[(0,.05),(.047,.05)],6,cap=True)
        wheel(zinc,side*.32,.23,end*.3,[(0,.027),(.018,.027)],6,cap=True)
emit('Bollard')

# Suspended cylinder. Match the two real support centres of the fallback.
for s in (-1,1):
    wheel(tyre,s*1.22,0,0,[(-.042,.471),(.042,.471),(.042,.251),(-.042,.251)],16,0)
    wheel(carbon,s*.9,0,0,[(-.054,.466),(-.044,.49),(.044,.49),(.054,.466)],16,0)
    for k in range(6):
        box(steel,s*.90,.53+k*.145,-.14,.112,.075,.34)
    box(zinc,s*.9,1.32,-.34,.22,.25,.28)
    rod(steel,(s*.9,1.31,-.33),(s*.9,1.1,.12),.08)
emit('Suspension')

# Three replaceable wear strips and their bolts. V and cell models deliberately
# keep the original contact surface, rubber legs and stand-off plates.
for pad in (True,False):
    half = 1.04 if pad else .46
    front = .858 if pad else .893
    for x in ((-.68,0,.68) if pad else (0,)):
        for side in (-1,1):
            for y in (-1.17,0,1.17):
                a=x+side*(.178 if pad else .28)
                wheel(carbon,a,y,front,[(0,.071),(.021,.071)],8,2,True)
                wheel(steel,a,y,front,[(.019,.037),(.032,.037)],6,2,True)
    for side in (-1,1):
        x = side*half
        box(steel,x,-.03,front-.08,.093,2.98,.116)
        box(gold,x,1.36,front-.038,.114,.32,.07)
        if pad:
            for sy in (-1,1):
                rod(tyre,(x*.86,sy*1.1,.62),(x*1.35,sy*1.57,.04),.072)
                box(zinc,x*1.35,sy*1.57,.04,.195,.184,.112)
    emit('CellPad' if pad else 'VPad')

# Compact ladder mounted between berth hardware.
for s in (-1,1):
    box(gold,s*.342,-1.3,.28,.082,3.82,.084)
    for y in (-2.69,-1.42,-.21):
        box(steel,s*.342,y,.105,.154,.176,.33)
    rod(gold,(s*.342,.58,.28),(s*.342,.4,-.315),.085)
    box(gold,s*.342,.17,-.313,.087,.48,.092)
for i in range(11):
    box(sun,0,-i*.292,.29,.64,.068,.074)
emit('Ladder')

# Models use local gallery deck as datum. The optic and the topmark are
# separate meshes so these parts never change the effective focal height.
for name,radius,legs in [('LightGallery',2.18,12),('BuoyBraces',1.52,8),('BeaconBraces',2.12,8)]:
    big = name=='LightGallery'
    ring(steel,.405,radius*.95,.053,12)
    ring(tyre,-.235,radius*.986,.082,12)
    for i in range(legs):
        a = (i+.5)*tau/legs
        x,z = cos(a)*radius,sin(a)*radius
        rod(zinc,(x*.47,-.97,z*.47),(x*.94,-.22,z*.94),.076)
        if big:
            box(steel,x*.87,.096,z*.87,.124,.192,.124)
    if big:
        emit('GalleryStruts')
        # Crisp moulding, gutters, louvres and roof stays below/above the
        # lens plane. Radius at lantern windows is 1.19 m.
        ring(zinc,1.066,1.235,.082)
        ring(tyre,3.369,1.38,.12)
        ring(zinc,3.45,1.46,.086)
        for i in range(8):
            a = i*tau/8
            x,z = cos(a),sin(a)
            rod(steel,(1.46*x,3.432,1.46*z),(.315*x,4.82,.315*z),.058)
        for y in (4.77,4.93):
            ring(steel,y,.34,.052,10)
    else:
        # Short access ladder and split handhold, away from the optic.
        for x in (-.26,.26):
            box(steel,x,-1.29,radius*.75,.062,2.94,.067)
            rod(steel,(x,-2.43,radius*.75),(x,-2.43,radius*.43),.065)
            rod(steel,(x,.13,radius*.75),(x,.14,radius*.94),.061)
        for y in range(8):
            box(zinc,0,-.465-y*.302,radius*.75,.57,.053,.07)
        ring(steel,.511,.505,.047,10)
    emit('LanternCrown' if big else name)

# Roof catwalk, stanchions and pressure-release hatches for cylindrical tanks.
for y in (.63,1.23):
    ring(zinc,y,8.58,.079,28)
for i in range(28):
    a=tau*i/28
    box(steel,8.58*cos(a),.592,8.58*sin(a),.098,1.34,.098)
box(steel,0,.286,-4.72,1.42,.25,7.29)
for x in (-.62,.62):
    for i in range(5):
        box(steel,x,.886,-1.17-1.83*i,.084,1.15,.084)
    box(zinc,x,1.4,-4.82,.094,.087,7.44)
for s in (-1,1):
    wheel(steel,4.2*s,0,1.84,[(0,.63),(.66,.63)],12,cap=True)
    wheel(cream,4.2*s,0,1.84,[(.61,.77),(.72,.77),(.89,.36)],12,cap=True)
emit('TankRail')

# Windshield framing, projecting drip cap and grating of a travelling cab.
box(cream,0,-.25,0,4.58,2.94,4.9)
box(tyre,0,-1.71,0,5.51,.27,5.86)
box(cream,0,1.67,0,4.92,.21,5.35)
for sign in (-1,1):
    box(zinc,sign*2.38,-.045,0,.16,3.43,5.26)
    box(glass,sign*2.475,.25,0,.05,1.96,4.87)
    for k in (-2.38,-.9,.9,2.38):
        box(cream,sign*2.52,.25,k,.057,2.1,.1)
    for k in range(7):
        box(steel,sign*2.68,-1.31,(k-3)*.89,.09,.91,.091)
    box(zinc,sign*2.68,-.897,0,.07,.08,5.49)
    box(cream,sign*2.23,.014,-2.52,.16,3.31,.17)
for side in (-2.52,2.52):
    box(glass,0,.2,side,4.5,1.95,.08)
    for k in (-1,1):
        box(zinc,k*.71,.196,side*1.02,.096,2.04,.084)
emit('CraneCab')

# Port terminal canopy and ticket booth. All posts stay inside existing
# boarding apron. No implied carrier branding or lettering.
for s in (-1,1):
    box(steel,s*6.05,5.08,0,.15,.53,11.96)
    box(cream,0,5.1,s*5.97,12.21,.52,.173)
    for i in range(6):
        box(steel,s*2.61,2.52,(i-2.5)*.312,.105,1.12,.075)
    box(steel,s*2.65,.41,0,.13,.89,1.99)
    box(cream,s*2.7,1.52,0,.18,.15,2.28)
    for k in (-1,1):
        rod(steel,(s*3.5,3.63,k*4.87),(s*5.17,4.89,k*4.87),.17)
        box(steel,s*3.5,1.95,k*4.87,.24,3.85,.24)
for j in range(-3,4):
    box(zinc,0,4.78,j*1.83,11.92,.233,.145)
emit('TerminalRoof')

# Pier-face inspection ledge. Body behind +Z, landing toward -Z.
box(steel,0,-.22,-.98,7.55,.35,2.17)
box(zinc,0,-.044,-1.07,7.39,.079,1.92)
for x in (-3.61,-1.83,0,1.83,3.61):
    box(steel,x,.56,-1.91,.118,1.18,.118)
    rod(steel,(x,-.23,-1.93),(x,-2.12,.26),.215)
    box(steel,x,-1.96,.014,.36,.92,.34)
for y in (.59,1.17):
    box(cream,0,y,-1.91,7.27,.1,.1)
    for x in (-3.6,3.6):
        box(cream,x,y,-1.01,.096,.096,1.88)
for x in (-.43,.43):
    box(gold,x,-2.94,-2.21,.121,6.54,.124)
    for y in (-2.11,-4.59):
        box(steel,x,y,-.94,.133,.15,2.63)
for i in range(19):
    box(sun,0,-.206-i*.322,-2.21,.86,.088,.092)
emit('PierLedge')

# Telescoping passenger bridge. The datum is the centreline of the
# waterside head at the surface of the cruise apron.
for s in (-1,1):
    box(zinc,s*3.9,9.02,0,.23,4.59,7.57)
    box(steel,s*3.11,9.1,3.972,.165,2.25,.142)
    box(cream,0,9.14+s*1.22,3.959,7.42,.16,.198)
    for j in range(6):
        box(zinc,s*2.84,10.47,-3.4-3.65*j,.112,4.68,.12)
    for y in (9.19,11.77):
        box(zinc,s*2.83,y,-13,.154,.147,20.94)
    box(cream,s*2.73,12.83,-13,.25,.38,21.2)
    box(steel,s*3.01,5.2,0,1.18,.38,5.8)
    for k in (-1,1):
        box(steel,s*3.02,2.11,k*1.45,1.11,.29,1.64)
        box(gold,s*3.01,1.62,k*1.45,1.17,.43,1.74)
    rod(zinc,(s*3,4.15,0),(s*1.04,6.69,0),.27)
for i in range(6):
    box(zinc,-3.08+1.23*i,9.14,3.991,.112,2.27,.138)
box(steel,0,6.61,0,8.18,.27,7.63)
box(cream,0,11.34,.05,8.43,.32,7.99)
box(steel,0,11.65,-.67,3.91,.72,2.34)
for x in (-.91,.91):
    wheel(tyre,x,11.96,-.67,[(0,.651),(.22,.651)],12,cap=True)
    for j in range(-2,3):
        box(zinc,x,.01+12.2,-.67+j*.201,1.29-.13*abs(j),.051,.045)
emit('PassengerLink')

bpy.ops.export_scene.gltf(filepath=str(out/'kit.glb'),export_format='GLB',export_yup=True,
                          export_texcoords=False,export_normals=True,export_materials='EXPORT',
                          export_vertex_color='ACTIVE',export_all_vertex_colors=True,
                          export_animations=False,export_cameras=False,export_lights=False)
