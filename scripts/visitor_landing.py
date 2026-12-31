"""Visitor landing, west waterfront. Blender 4.5 background.
Use -- <private-review-directory> to also save an editable blend and render.
Local X along quay, Y seaward, Z up. Metres inferred from projected ratios.
No place names, photos, hidden construction or navigation data embedded.
"""
import sys, bpy, math, random
from mathutils import Vector
from pathlib import Path
from math import pi, sin, cos
bpy.ops.wm.read_factory_settings(use_empty=True)
project=Path(__file__).resolve().parents[1]
rng=random.Random(37)
steel=0x303136
ink=0x21242b
white=0xf2f2ed
alloy=0xadb3b8
zinc=0xa4a7aa
charcoal=0x393a40
timber=0x96765e
rope=0xe7e2cc
v=[];f=[];colors=[]
mat=bpy.data.materials.new('Landing finishes')
mat.use_nodes=True
nt=mat.node_tree
surface=nt.nodes.get('Principled BSDF')
surface.inputs['Roughness'].default_value=.68
attr=nt.nodes.new('ShaderNodeVertexColor')
attr.layer_name='COLOR_0'
nt.links.new(attr.outputs['Color'],surface.inputs['Base Color'])
def face(col,*pts):
    f.append(tuple(range(len(v),len(v)+len(pts))))
    v.extend(tuple(p) for p in pts)
    colors.append(col)
def emit(name,origin=(0,0,0)):
    ids={}
    m=bpy.data.meshes.new(name)
    q=[ids.setdefault(tuple(round(x-a,5) for x,a in zip(p,origin)),len(ids)) for p in v]
    m.from_pydata(list(ids),[],[tuple(q[i] for i in g) for g in f])
    m.update()
    col=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for p,c in zip(m.polygons,colors):
        gain=.92+.08*p.normal.z-.035*p.normal.x
        rgb=tuple(min(1,gain*((c>>s)&255)/255) for s in (16,8,0))+(1,)
        for j in p.loop_indices:col.data[j].color_srgb=rgb
    m.materials.append(mat)
    o=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(o)
    o.location=origin
    v.clear();f.clear();colors.clear()
    return o
def block(c,x,y,z,a,b,h):
    p=[(x+i*a/2,y+j*b/2,z+k*h/2) for k in (-1,1) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for ix in [(3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:face(c,*(p[i] for i in ix))
def tube(c,start,end,r,R=None,n=8):
    a,b=Vector(start),Vector(end)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1) if abs(axis.z)<.97 else (1,0,0))).normalized()
    d=axis.cross(u)
    w=[u*cos(2*pi*j/n)+d*sin(2*pi*j/n) for j in range(n)]
    i=[a+e*r for e in w]; o=[b+e*(r if R is None else R) for e in w]
    for j in range(n):face(c,i[j-1],i[j],o[j],o[j-1])
    face(c,*reversed(i));face(c,*o)
def curve(c,pts,r,n=6):
    for a,b in zip(pts,pts[1:]):tube(c,a,b,r,n=n)
def line(x1,y1,h1,x2,y2,h2,sag,r,col=rope):
    curve(col,[(x1+(x2-x1)*t,y1+(y2-y1)*t,h1+(h2-h1)*t-4*sag*t*(1-t)) for t in (i/16 for i in range(17))],r)
def post(x,y,z,h,r=.042,c=steel):
    tube(c,(x,y,z),(x,y,z+h),r)
def globe(x,y,z,a,b,h,c):
    for i in range(8):
        def point(j,k):
            t=pi*((i+k+.02)/8.04-.5)
            return (x+a*cos(t)*cos(pi*j/8),y+b*cos(t)*sin(pi*j/8),z+h*sin(t))
        for j in range(16):face(c,point(j,0),point(j+1,0),point(j+1,1),point(j,1))
# Matched pairs and pile caps. The thin seam winds around the exposed steel.
for y in [10.1,35.4]:
    for x in [-1.46,1.46]:
        tube(0x1a2026,(x,y,-1.7),(x,y,1.76),.498,n=28)
        tube(ink,(x,y,1.76),(x,y,6.32),.498,n=28)
        tube(white,(x,y,6.32),(x,y,6.62),.52,n=28)
        tube(0xffffff,(x,y,6.62),(x,y,7.48),.52,.008,28)
        curve(0x393b41,[(x+.499*cos(i*pi/15),y+.499*sin(i*pi/15),i*.07+.44) for i in range(84)],.009,4)
    block(steel,0,y,6.06,2,.23,.22)
emit('FixedPiles')
# Fixed edge, tide stain, exposed panel joints, stepped coping, fence and canopy.
for i in range(15):
    x=4*i-26
    c=rng.choice([0xa29e96,0xa8a59e,0x9c9893,0xaaa49b])
    block(0x464636,x,-.13,-.18,3.994,.30,1.6)
    block(0x635f51,x,-.13,.78,3.992,.32,.32)
    block(c,x,-.13,1.46,3.986,.34,1.04)
    block(0x66625d,x,-.10,2.01,3.994,.34,.07)
    block(0xb6b1aa,x,-.36,2.15,3.99,.93,.21)
    for j in range(7):
        a=x+rng.uniform(-1.9,1.62)
        face(rng.choice([0x5a574a,0x666352,0x4b4a40]),(a,.044,.45),(a+.29,.044,.45),(a+.26,.044,rng.uniform(.69,1.07)),(a,.044,rng.uniform(.48,.91)))
    block(0x89796b,x,-2.46,2.19,3.995,4.10,.13)
    for j in range(14):
        block(0x736557,x+j*.28-1.86,-2.44,2.257,.011,3.86,.005)
for a,b in [(-28,-1.19),(1.19,32)]:
    for h in (2.41,2.96,3.31):tube(0x514441,(a,-.23,h),(b,-.23,h),.031)
    for j in range(192):post(a+j*(b-a)/192,-.23,2.41,.54,.009,0x635754)
    for i in range(16):post(a+i*(b-a)/15,-.23,2.25,1.1,.046,0x453e3c)
# Side walkway has repeated cantilever panels, separate from the floating roof.
for j in range(14):
    x=-5+2.44*j
    block(ink,x,-2,3.60,.13,.13,2.94)
    block(steel,x,-1.11,5.055,.11,2.04,.14)
    block(0xafb2b3,x+1.21,-1.11,5.104,2.32,1.98,.06)
    block(ink,x+1.21,-.1,5.06,2.44,.075,.10)
    block(steel,x,-2,2.29,.26,.26,.09)
for x in (-10,-7.3):
    post(x,-2.2,2.25,2.87,.053)
    globe(x,-2.2,5.24,.22,.22,.23,white)
for x in (28.5,29.5,30.5,31.5):
    post(x,-.67,2.25,.82,.034)
    tube(0x1a3f3c,(x,-.67,3.07),(x,-.67,4.28),.079,.139)
    tube(0x204540,(x,-.67,4.28),(x,-.67,4.44),.139,.017)
emit('Promenade')
# Landing and visible deck surface. No assumptions about compartments underneath.
for side in (-1,1):
    block(0x171d20,side*2.37,22.75,-.19,.23,23.4,.96)
    block(0x28292d,side*2.37,22.75,.588,.23,23.4,.60)
    for j in range(8):
        y=11.15+3.24*j
        block(0x4c4743,side*2.49,y,.59,.03,.05,.57)
    block(zinc,side*2.45,22.75,.907,.09,23.4,.055)
for y in (11.05,34.45):
    block(ink,0,y,.10,4.76,.18,1.56)
block(0x918c83,0,22.75,.86,4.9,23.4,.092)
for j in range(105):
    y=13.2+j*.183
    block(rng.choice([0x9e8068,0x9d7d61,0xa78668]) if y<16 or y>29 else 0x775f4e,0,y,.922,3.23,.178,.032)
for y in (10.1,35.4):
    for x in (-1.46,1.46):
        for dx in [-.66,.66]:
            block(steel,x+dx,y,.81,.107,2.08,.21)
        for dy in [-.8,.8]:
            block(ink,x,y+dy,.83,1.34,.1,.2)
        for dx in [-.56,.56]:
            tube(0x4c5055,(x+dx,y-.22,.90),(x+dx,y+.22,.90),.10)
        for dx in [-.63,.63]:
            for dy in [-.79,.79]:post(x+dx,y+dy,.92,.035,.031,zinc)
        globe(x*2.08,y,.34,.39,.39,.47,0xe7e4d6)
        line(x*1.38,y,1,x*2.08,y,.77,.08,.029)
# Thin folded steel roof, flashing and bolted ribs.
for side in (-1,1):
    for y in [16.64,20.72,24.8,28.88]:
        block(ink,side*1.84,y,2.22,.14,.14,2.63)
        block(steel,side*1.84,y,.973,.27,.22,.12)
        block(ink,0,y,3.48,4.47,.10,.13)
    block(ink,side*2.23,22.76,3.56,.09,12.48,.16)
    for j in range(30):
        y=16.6+j*.414
        for a,b,u,w in [(0,.062,.065,0),(.062,.353,0,0),(.353,.414,0,.065)]:
            face(0xa9aeb5,(0,y+a,3.68+u),(2.22,y+a,3.61+u),(2.22,y+b,3.61+w),(0,y+b,3.68+w)) if side>0 else face(0xb2b7bf,(-2.22,y+a,3.61+u),(0,y+a,3.68+u),(0,y+b,3.68+w),(-2.22,y+b,3.61+w))
        # Raised seams and rows of fastener heads on the visible roof pitch.
        tube(0xd9dce0,(0,y,3.745),(side*2.22,y,3.675),.014,n=5)
        for x in (.45,1.72):
            post(side*x,y,3.735-.07*x/2.22,.052,.018,0x66686a)
for y in (16.58,29.04):block(ink,0,y,3.57,4.58,.08,.14)
block(steel,0,22.78,3.735,.133,12.50,.075)
for y in (11.73,16.64,28.88,33.72):
    for x in (-2.12,2.12):
        block(0xacadb0,x,y,.943,.265,.28,.065)
        post(x,y,.96,.29,.078,0xc8c6bd)
        post(x,y,1.245,.038,.102,white)
        tube(0xc9c7bf,(x,y-.144,1.144),(x,y+.144,1.144),.031)
# Visible loose bight, two coiled lines, and dark chains between stanchions.
line(2.50,19.8,.94,2.53,22.05,.94,.56,.029)
for j in range(2):
    curve(rope,[(1.72+(.18+i*.001)*cos(i*pi/10),32.94-j*.65+(.145+i*.001)*sin(i*pi/10),.943+.00021*i) for i in range(81)],.021,5)
for y in (16.64,28.88):
    for x in (-1.55,0,1.55):
        post(x,y,.94,.83,.033)
        tube(ink,(x,y,.94),(x,y,1.04),.125,.04)
    for x in (-1.55,0):
        for h in (1.44,1.73):line(x,y,h,x+1.55,y,h,.156,.015,steel)
for j in range(5):
    tube(0x567da3,(1.81,30.24+j*.21,1.053),(2.41,30.24+j*.21,1.053),.10)
for x in (1.87,2.34):
    curve(rope,[(x,30.12,.94),(x,30.12,1.10),(x,30.21,1.16),(x,31.12,1.16),(x,31.21,1.10),(x,31.21,.94)],.018)
for y in (30.26,30.68,31.06):
    curve(rope,[(1.78,y,.94),(1.78,y,1.16),(2.44,y,1.16),(2.44,y,.94)],.016)
def ring(i):
    return (1.55+.248*cos(pi*i/16),28.96,1.65+.248*sin(pi*i/16))
for j in range(32):
    tube(white if j%8<2 else 0xbf3934,ring(j),ring(j+1),.061,n=8)
for j in range(4):
    line(*ring(8*j),*ring(8*j+8),.07,.013)
block(0x85898b,1.12,31.83,1.40,1.02,.34,.87)
for j in range(12):
    block(0xafb0af,.68+j*.08,32.005,1.4,.013,.015,.84)
for x in (.72,1.52):
    block(0x717575,x,31.83,.946,.15,.49,.079)
for a in [-1,1]:
    post(a*1.73,28.82,1.08,.55,.04)
emit('Float', (0,22.75,0))
# Hinge at land end. Geometry is a flat truss; the simulator updates its slope.
for side in (-1,1):
    x=.89*side
    for z in (2.26,2.55,2.87,3.2,3.39):
        tube(alloy,(x,0,z),(x,12.4,z),.034 if z!=3.39 else .045)
    for j in range(10):
        tube(0xc2c8ca,(x,1.24*j,2.26+1.13*(j%2)),(x,1.24*(j+1),2.26+1.13*((j+1)%2)),.037)
    block(zinc,x,6.2,2.21,.117,12.4,.14)
    for y in (0,12.4):
        tube(alloy,(x,y,2.25),(x,y,3.39),.04)
block(0x81838a,0,6.20,2.21,1.78,12.4,.10)
for j in range(31):block(0xa9a9a4,0,.22+j*.398,2.268,1.77,.018,.013)
hinge=emit('Gangway',(0,0,2.26))
hinge.rotation_euler.x=math.asin((.99-2.26)/12.4)
def light(kind,location,power):
    ld=bpy.data.lights.new(kind,kind)
    ld.energy=power
    ob=bpy.data.objects.new(kind,ld)
    bpy.context.collection.objects.link(ob)
    ob.location=location
    return ob
bpy.ops.export_scene.gltf(filepath=str(project/'assets'/'harbor'/'visitor-landing.glb'),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,
    export_cameras=False,export_lights=False)
if '--' in sys.argv:
    dest=Path(sys.argv[sys.argv.index('--')+1])
    dest.mkdir(exist_ok=True,parents=True)
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=6
    scene.cycles.max_bounces=3
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1280
    scene.render.resolution_y=800
    scene.render.resolution_percentage=100
    scene.render.use_stamp=False
    scene.world=bpy.data.worlds.new('Overcast')
    scene.world.color=(.41,.46,.52)
    sun=light('SUN',(7,4,25),2.55)
    sun.rotation_euler=(.63,-.35,.76)
    sun.data.angle=.18
    cam=bpy.data.objects.new('Inspection',bpy.data.cameras.new('Inspection'))
    bpy.context.collection.objects.link(cam)
    scene.camera=cam
    cam.data.type='ORTHO'
    for name,pos,target,scale in [('pier',(32,45,18),(0,18,2),40),('detail',(9,44,8),(0,32,2.7),13.7)]:
        cam.location=pos
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=scale
        scene.render.filepath='//'+name+'.png'
        if name=='pier':
            bpy.ops.wm.save_as_mainfile(filepath=str(dest/'visitor-landing.blend'))
        scene.render.filepath=str(dest/(name+'.png'))
        bpy.ops.render.render(write_still=True)
