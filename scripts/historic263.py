"""Blender 4.5, headless. +Y forward, Z=0 at model waterline.
An original static late-period interpretation, with a lightweight startup
mesh from the same Blender station geometry. See HISTORIC-263.md.
"""
import bpy, math, sys, json
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
project=Path(__file__).resolve().parents[1]
dst=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else None
if dst:dst.mkdir(exist_ok=True,parents=True)
P=[]; F=[]; cols=[]; ids={}
steel=0x727e85; iron=0x4f5b66; navy=0x2b3742; black=0x172027
light=0x939c9e; grey=0x69747c; red=0x85392d; deck=0xc59d6b
trim=0xad8b5e; glass=0x193541; gold=0xd4ac51; white=0xe7e6d8
def pt(a):
    x,y,h=a
    # Keep the last stanchion and mast caps inside the simulation envelope.
    z=(round(x,4),round(max(-131.5,min(131.5,y)),4),round(min(43.7,h),4))
    if z not in ids:ids[z]=len(P);P.append(z)
    return ids[z]
def face(c,*xyz):
    inds=tuple(dict.fromkeys(pt(x) for x in xyz))
    if len(inds)>2:F.append(inds);cols.append(c)
def join(c,a,b):
    for i in range(len(a)):face(c,a[i-1],a[i],b[i],b[i-1])
def prism(c,a,b):
    face(c,*reversed(a));join(c,a,b);face(c,*b)
def rect(x,y,z,w,l,d=0):
    a=w/2;b=l/2
    return [(x+u,y+v,z) for u,v in ((-a+d,-b),(a-d,-b),(a,-b+d),(a,b-d),(a-d,b),(-a+d,b),(-a,b-d),(-a,-b+d))] if d else [(x-a,y-b,z),(x+a,y-b,z),(x+a,y+b,z),(x-a,y+b,z)]
def box(c,x,y,z,w,l,h,d=0):
    prism(c,rect(x,y,z-h/2,w,l,d),rect(x,y,z+h/2,w,l,d))
def tube(c,a,b,r,n=6,R=None,caps=True):
    a,b=Vector(a),Vector(b);axis=(b-a).normalized()
    v=axis.cross(Vector((1,0,0) if abs(axis.z)>.97 else (0,0,1))).normalized()
    w=axis.cross(v)
    ring=[v*cos(i*2*pi/n)+w*sin(i*2*pi/n) for i in range(n)]
    (prism if caps else join)(c,[a+r*u for u in ring],[b+(R if R!=None else r)*u for u in ring])
def drum(c,x,y,z,h,r,n=12,R=None):
    tube(c,(x,y,z),(x,y,z+h),r,n,R)
def rod(a,b,r=.057,c=iron):
    tube(c,a,b,r,4,caps=False)
def cage(a,b,c=iron,r=.065):
    for i in range(len(a)):
        rod(a[i],b[i],r,c);rod(a[i],b[i-1],r*.75,c);rod(a[i-1],a[i],r,c)
# Stem, bulb, sheer and broad lower bulges. Width is maximum beam,
# not the width of the planked surface. X-section coordinates in metres.
# y, deck half-width, waterline half-width, below-water half-width, sheer, keel
stations=[
 (-131.5,.1,.02,.01,6.45,-.05),(-130.5,4.5,.04,.02,6.55,-.08),(-128,7.5,1.4,.14,6.61,-.32),
 (-124,9.6,4.8,.48,6.65,-.72),(-119,10.9,6.6,.8,6.7,-1.38),(-112,12.3,8.6,2.6,6.77,-2.36),
 (-103,13.65,10.9,5.65,6.79,-4.12),(-92,15.06,13.56,10.02,6.8,-7.55),
 (-82,16.18,15.36,13.6,6.83,-9.19),(-77,16.53,16.08,15.25,6.85,-9.82),
 (-69,17.03,17.45,17.67,7,-10.4),(-58,17.58,18.46,18.94,7.2,-10.4),
 (-43,17.9,18.94,19.45,7.55,-10.4),(-12,17.98,18.96,19.45,8.02,-10.4),
 (24,17.9,18.95,19.45,8.16,-10.4),(44,17.56,18.31,18.86,8.05,-10.4),
 (60,16.72,16.88,17.32,7.8,-10.4),(72,15.8,15.43,15.67,7.5,-10.4),
 (80,14.97,14.08,13.65,7.45,-10.24),(88,13.83,12.38,11.47,7.76,-9.97),
 (96,12.33,10.48,8.92,8.47,-9.57),(105,10.21,7.68,6.46,9.35,-9.33),
 (114,7.65,4.61,4.14,10.54,-9.1),(120,5.39,2.51,3.18,11.29,-8.99),
 (125,3.28,.65,2.65,11.92,-8.84),(127,2.38,.18,2.11,12.1,-8.39),
 (129,1.4,.11,.97,12.3,-7.47),(131.5,.12,.015,.02,12.56,-6.54)]
def section(s,sign):
    y,w,b,u,h,k=s
    # Middle stem recess between the flared bow and the immersed bulb.
    retreat=max(0,y-125)*.66
    return [(x*sign,y-cut*retreat,z) for x,z,cut in (
        (0,k,0),(.57*u,k,0),(.91*u,k*.85,0),(u,k*.61,0),
        ((u+b)*.5,k*.24,.43),(b,0,1),(.96*b+.04*w,.48,.95),
        (.47*b+.53*w,h*.62,.58),(w*.997,h-.23,.03),(w,h,0))]
for a,b in zip(stations,stations[1:]):
    for s in [-1,1]:
        left,right=section(a,s),section(b,s)
        for i,c in enumerate([red,red,0x913c35,red,0x6e362e,navy,iron,grey,steel]):
            pts=(left[i],right[i],right[i+1],left[i+1])
            face(c,*(pts if s>0 else reversed(pts)))
    y,w,_,_,z,_=a;t,u,_,_,v,_=b
    face(steel if y<-77 or y>=105 else deck,(-w,y,z),(w,y,z),(u,t,v),(-u,t,v))
for a in [stations[0],stations[-1]]:
    pts=section(a,1)+section(a,-1)[::-1]
    for l,r in zip(pts,pts[1:]):face(grey,l,r,(0,a[0],1))
def dims(y):
    for a,b in zip(stations,stations[1:]):
        if a[0]<=y<=b[0]:
            t=(y-a[0])/(b[0]-a[0])
            return [(1-t)*a[j]+t*b[j] for j in (1,4)]
# Three fixed main turrets. No action or weapon state.
def turret(y,d,h):
    drum(iron,0,y,h-1.1,2.65,6.94,20)
    q=[(-6.2,-9.1),(6.2,-9.1),(7.49,-7.25),(7.45,2.2),(5.55,7.05),(-5.55,7.05),(-7.45,2.2),(-7.49,-7.25)]
    def ring(z,m,ys):return [(d*x*m,y+d*(v*m+ys),z) for x,v in q]
    prism(grey,ring(h+1.23,1,.2),ring(h+5.77,.84,-.97))
    prism(steel,ring(h+5.77,.84,-.97),ring(h+5.92,.85,-.97))
    for x in [-3.3,0,3.3]:
        tube(steel,(x,y+d*5.1,h+3.08),(x,y+d*22.55,h+4.42),.64,10,.39)
for a in [(78,1,7.64),(52,1,10.46),(-61,-1,7.9)]:turret(*a)
# Armour deckhouses, stepped bridge, inclined funnel and aft conning tower.
box(iron,0,-3,9,21,82,3,2.8)
box(grey,0,-4,11.89,16.6,70,3.09,2.2)
box(grey,0,19,18,10.3,11.32,12,2.4)
box(steel,0,19,27.35,8.3,9.5,7.53,1.65)
box(iron,0,18.75,32.66,8.3,8.85,3.41,1.84)
drum(steel,0,19.2,34.14,3.52,2.94,14)
box(grey,0,19,37.6,15,2.3,1.45,.55)
tube(iron,(0,-2.8,12.2),(0,-10,28),4.79,22,3.44)
tube(black,(0,-10,28),(0,-10.9,30.2),3.52,22,3.36)
box(steel,0,-31,17,8.27,9,11,1.96)
drum(iron,0,-32,22.5,4.7,2.49)
rod((0,-20,12),(0,-29,43.7),.21)
drum(iron,0,19,37.9,3.85,.13)
# Generate a second, small static mesh for the period before a GLB arrives.
# Its triangles are stored as indexed Blender vertices, not a second design.
def build(name):
    m=bpy.data.meshes.new(name);m.from_pydata(P,[],F);m.update()
    return m
fallback=build('Loading silhouette')
fallback.calc_loop_triangles()
proxy={'v':[[round(x*100),round(z*100),round(-y*100)] for x,y,z in P],
       't':[[cols[t.polygon_index],*t.vertices] for t in fallback.loop_triangles]}
# Use one paint for each consecutive run of coplanar faces.
grouped={}
for c,*v in proxy['t']:grouped.setdefault(c,[]).extend(v)
proxy['t']=list(grouped.items())
(project/'data'/'historic263-proxy.json').write_text(json.dumps(proxy,separators=(',',':'))+'\n',encoding='utf-8')
bpy.data.meshes.remove(fallback)
# Four visible screw positions. Staggered outer and inner shafts, main
# centreline rudder behind the fixed auxiliary blade, both modelled neutral.
for s in [-1,1]:
    for x,y,h,root in ((10.2,-96.5,-6.12,-73),(5.2,-106,-6.83,-80)):
        q=x*s
        tube(0x73372b,(s*x*.78,root,h+.88),(q,y,h),.45,9,.35)
        tube(gold,(q,y+1.34,h),(q,y-1.31,h),.71,10,.26)
        tube(red,(q,y+2.5,h),(q+s*1.35,y+3.54,-1),.31,6)
        tube(red,(q,y+2.5,h),(q-s*2.6,y+3.54,-1),.31,6)
        for j in range(3):
            a=2*pi*j/3
            def blade(u,v,r):return (q+u*cos(a)+v*sin(a),y+r,h+v*cos(a)-u*sin(a))
            outline=[(-.35,.28,-.12),(-.68,1.46,-.33),(-.4,2.28,-.24),(.17,2.49,0),(.83,2.14,.29),(.78,1.23,.27),(.23,.4,.13)]
            prism(gold,[blade(u,v,r) for u,v,r in outline],[blade(u,v,r+.10) for u,v,r in outline])
for y,l,h in ((-119,6.8,-1.32),(-104,3.62,-3.75)):
    drum(red,0,y,h-2.25,2.84,.49)
    prism(red,rect(0,y-.73,-9.8,.49,l-.4,.15),rect(0,y,h-.24,.94,l,.19))
# Railings, hull fittings, teak seams, recessed stern openings and chains.
for a,b in zip(stations,stations[1:]):
    y,w,_,_,z,_=a;t,u,_,_,v,_=b
    steps=math.ceil((t-y)/3.3)
    for s in (-1,1):
        for f in (0,.51,1):
            rod((s*(w-.17),y,z+f),(s*(u-.17),t,v+f),.041,light)
        for j in range(steps):
            g=j/steps
            r=s*((1-g)*w+g*u-.17);e=(1-g)*y+g*t;h=z*(1-g)+v*g
            rod((r,e,h),(r,e,h+1.01),.043,light)
            if abs(y)<118:
                tube(navy,(r-.1*s,e,h-1.18),(r+.24*s,e,h-1.18),.177,6)
    if -77<=y<105:
        n=math.floor(min(w,u)/.71)
        for i in range(-n,n+1):
            x=i*.71;face(trim,(x,y,z+.024),(x+.056,y,z+.024),(x+.056,t,v+.024),(x,t,v+.024))
for s in [-1,1]:
    for y in (-114,-103,-88,-69,-47,-23,0,24,48,83,102,112):
        w,h=dims(y)
        for j in (-.59,.59):
            drum(iron,s*(w-1.6),y+j,h-.036,.62,.243,8)
            drum(light,s*(w-1.6),y+j,h+.584,.1,.3,8)
    for y in [-116,-107,-98,-89]:
        w,h=dims(y)
        a=(s*(w-.6),y,h-1.4)
        box(navy,*a,.34,4,1.75)
        tube(steel,(a[0],y-2,a[2]-.91),(a[0],y+2,a[2]-.91),.135,5)
    chain=[(s*.85,128,12.46),(s*2.2,120,11.46),(s*3.9,110,10.1),(s*4.22,105,9.61),(s*4.45,98,8.90)]
    for p,q in zip(chain,chain[1:]):tube(navy,p,q,.17)
    for y in [101,108]:
        h=dims(y)[1]
        drum(iron,s*4.23,y,h,.98,.71)
        drum(steel,s*4.23,y,h+.94,.18,.82)
    tube(iron,(s*4.35,120,9.6),(s*4.97,120,9.6),1.03,12)
    tube(navy,(s*4.94,120,9.6),(s*5.06,120,9.6),.66,12)
tube(gold,(0,130.95,11.62),(0,131.5,11.62),.81,16)
# Visually fixed rangefinders, mantlets, muzzles and blast bags.
for y,d,h in [(78,1,7.64),(52,1,10.46),(-61,-1,7.9)]:
    for s in (-1,1):
        box(steel,s*7,y-d*4.18,h+4.6,2.9,1.85,1.95,.34)
        box(navy,s*7.53,y-d*3.2,h+4.68,1.17,.17,.87)
        drum(grey,s*3.88,y-d*3.4,h+5.81,.66,.79)
    for x in [-3.3,0,3.3]:
        tube(white,(x,y+d*4.63,h+3.08),(x,y+d*7.2,h+3.23),1.09,10,.75)
        tube(iron,(x,y+d*7.18,h+3.23),(x,y+d*11.1,h+3.54),.77,10,.68)
        tube(black,(x,y+d*22.51,h+4.42),(x,y+d*22.58,h+4.42),.268,10)
for y,d in ((35,1),(-44,-1)):
    drum(steel,0,y,8.4,6.21,4.2,16)
    box(iron,0,y,15.94,8.91,9.2,3.2,1.34)
    for x in (-1.7,0,1.7):
        tube(steel,(x,y,15.67),(x,y+d*11.1,16.31),.27)
# Layered galleries and dark glazing, optics and ends of the rangefinder.
for x,y,z,w,l in [(0,18,14,14.8,14.6),(0,18,17.3,13.1,13.2),(0,19,20.7,12.6,13),
                   (0,19,24.8,12,12.3),(0,19,27.2,11.7,12.3),(0,19,30.3,10.7,11.2),
                   (0,19,33.38,9.6,9.7),(0,-31,20.14,12.8,10),(0,-31,23.8,10.2,10)]:
    box(iron,x,y,z-.34,w,l,.57,1.6)
    box(steel,x,y,z,w+.2,l+.2,.2,1.73)
    if z>23:
        box(glass,x,y,z+.76,w-1.2,l-.84,1.31,1.64)
        box(grey,x,y,z+1.51,w-.65,l-.31,.24,1.83)
        for j in range(9):
            u=(j-4)*(w-4.5)/8
            box(light,u,y+l*.5-.39,z+.78,.10,.135,1.26)
    for s in [-1,1]:
        for j in (-1,1):
            rod((x+s*(w*.5-.34),y+j*2,z),(x+s*(w*.5-2.25),y+j*2,z-2),.138,grey)
for s in [-1,1]:
    drum(grey,s*6.49,19,36.48,2.5,1.37,12)
    box(iron,s*6.49,19,39.85,4.83,.36,2.57)
    for n in range(7):
        box(light,s*6.49+(n-3)*.78,19.21,39.85,.061,.12,2.57)
    for n in range(5):
        box(light,s*6.49,19.21,39.85+(n-2)*.6,4.83,.12,.058)
    for z in (17,23.4,29.18):
        box(iron,s*6.96,17.54,z,4.79,3.56,.58,.72)
        drum(grey,s*7.14,17.54,z+.23,2,1.55,10,.99)
        tube(navy,(s*7.14,18.42,z+1.55),(s*7.14,19.11,z+1.55),.45,8)
    # Funnel pipes and the rake of the aft tripod.
    for x in [3.44,4.11]:
        tube(steel,(s*x,-2.53,13.15),(s*x,-9.4,27.23),.38,7)
    tube(iron,(s*5.2,-15,12.25),(0,-26.43,35.1),.35,7)
    for h in [26,31,34.22,38]:
        y=-20-(h-12)*.284
        tube(iron,(0,y,h),(s*9.64,y,h),.152,6,.067)
        rod((s*9.64,y,h),(0,y-.97,h+3.48),.04)
    rod((s*9.64,-26,34.22),(s*4,15.4,35.71),.045,navy)
    rod((s*7.8,-25,31),(s*10,-51,9),.044,navy)
    rod((0,-29,43.56),(s*6,-101,8),.036,iron)
    rod((0,19,41.7),(s*6,92,9),.047,iron)
drum(black,0,-10.88,30.16,.13,3.14,22)
for j in range(-3,4):
    l=math.sqrt(3.19**2-(j*.79)**2)
    rod((j*.79,-10.9-l,30.4),(j*.79,-10.9+l,30.4),.085,iron)
box(grey,0,-32,27.33,10.74,1.92,1.5,.5)
# Raised side sponsons and small deck fittings. Count and layout illustrative.
for s in (-1,1):
    for i,y in enumerate((15.5,5,-5.5,-16,-26.5,-36.75)):
        x=s*(12.7 if y>-28 else 11.92)
        drum(iron,x,y,8,3.24,3.91,10)
        drum(light,x,y,11.25,.41,4.11,10)
        drum(grey,x,y,11.66,2.83,3.02,10,2.36)
        for d in (-1,1):
            tube(steel,(x,y+d*.7,13.24),(x+s*6.13,y+d*.7+1.47,15.37),.171,6)
    for i,y in enumerate((-73,-55,-43,-32,-25,-19,-12,-5,2,9,16,23,30,46,60,75,89)):
        w,z=dims(y)
        x=s*(w-2.29)
        if -40<y<31:
            x=s*9.6;z=14.45
            box(iron,x,y,13.74,5.1,4.8,1.8,.83)
        drum(steel,x,y,z,1.34,1.7,9)
        drum(iron,x,y,z+1.34,.58,1.19,9,1)
        for j in [-1,0,1]:
            rod((x,y+j*.44,z+1.64),(x+s*2.39,y+j*.44+.84,z+2.65),.095,navy)
# Stern handling deck, rails, twin truss catapults and crane.
for s in (-1,1):
    for u in [1.21,2.26,4.94,5.99]:
        rod((s*u,-120,6.76),(s*u,-78,7),.103,iron)
    for i in range(12):
        y=-110.8+2*i
        x=s*(6.85+i*.83)
        a=rect(x,y,7.72,.88,.81);b=rect(x,y,8.68,.88,.81)
        cage(a,b);cage(b,[tuple(v+.07 if j==2 else v for j,v in enumerate(t)) for t in b])
        if i:
            for j in range(4):
                rod(a[j] if j<2 else b[j],prev[j],.09,steel)
        prev=[a[0],a[1],b[2],b[3]]
    drum(steel,s*10.99,-101,6.4,1.43,1.4)
for i in range(6):
    a=rect(0,-119,6.6+2*i,2.03-i*.17,1.98-i*.17)
    b=rect(0,-119,8.6+2*i,1.86-i*.17,1.81-i*.17)
    cage(a,b,r=.111)
for i in range(7):
    a=rect(0,-119+2.8*i,16.52+i*.98,1.12,1.32)
    b=rect(0,-119+2.8*(i+1),17.5+i*.98,1.12,1.32)
    cage(a,b,r=.09)
rod((0,-99.44,23.4),(0,-99.44,12.73),.049)
rod((0,-124,8),(0,-119,18.6),.063)
m=build('Historical 263 m')
attr=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
for poly,c in zip(m.polygons,cols):
    gain=.967+.033*poly.normal.z-.016*poly.normal.x
    rgb=tuple(min(1,gain*((c>>s)&255)/255) for s in (16,8,0))+(1,)
    for j in poly.loop_indices:attr.data[j].color_srgb=rgb
for p in m.polygons:p.use_smooth=False
mat=bpy.data.materials.new('Hull paint')
mat.use_nodes=True;mat.use_backface_culling=False
nt=mat.node_tree
shader=nt.nodes.get('Principled BSDF');shader.inputs['Roughness'].default_value=.64
elem=nt.nodes.new('ShaderNodeVertexColor');elem.layer_name='COLOR_0'
nt.links.new(elem.outputs['Color'],shader.inputs['Base Color'])
m.materials.append(mat)
ob=bpy.data.objects.new('Historical 263 m',m)
bpy.context.collection.objects.link(ob)
m.calc_loop_triangles()
print('TRIANGLES',len(m.loop_triangles))
print('BOUNDS',[(min(t[j] for t in P),max(t[j] for t in P)) for j in range(3)])
bpy.ops.export_scene.gltf(filepath=str(project/'assets'/'fleet'/'historic263.glb'),export_format='GLB',
    export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,
    export_cameras=False,export_lights=False)
if dst:
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=5
    scene.cycles.max_bounces=2;scene.cycles.use_denoising=True
    scene.render.resolution_x=1400;scene.render.resolution_y=765
    scene.render.resolution_percentage=100;scene.render.use_stamp=False
    scene.world=bpy.data.worlds.new('Daylight');scene.world.color=(.52,.6,.73)
    data=bpy.data.lights.new('Sun','SUN');data.energy=2.65;data.angle=.106
    sun=bpy.data.objects.new('Sun',data);bpy.context.collection.objects.link(sun)
    sun.rotation_euler=(.85,.17,.53)
    cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'))
    bpy.context.collection.objects.link(cam);scene.camera=cam
    cam.data.type='ORTHO'
    for point,aim,scale,name in [((181,236,124),(0,0,7),205,'historic263'),((260,0,31),(0,0,10),282,'profile'),((82,-189,-36),(0,-104,-.7),82,'screws')]:
        cam.location=point;cam.data.ortho_scale=scale
        cam.rotation_euler=(Vector(aim)-Vector(point)).to_track_quat('-Z','Y').to_euler()
        if name=='historic263':bpy.ops.wm.save_as_mainfile(filepath=str(dst/'historic263.blend'))
        scene.render.filepath=str(dst/(name+'.png'))
        bpy.ops.render.render(write_still=True)
