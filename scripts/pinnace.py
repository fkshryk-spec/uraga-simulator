"""Build the original 9.3 m pulling/sailing pinnace in Blender 4.5.
    blender -b --factory-startup -t 2 --python scripts/pinnace.py
    append -- <private directory> to render the bare model for inspection.
Historical principal dimensions and projected sail areas from JINA 17 (1957)
p.62, doi:10.9749/jina.17.0_61. Shape and equipment are interpretations,
not recovered plans. +X starboard, +Y up, +Z aft, metres from waterline.
No external textures. The crew, oars and rudder are animated in the viewer.
"""
import bpy, math, sys
from math import pi, sin, cos, sqrt
from mathutils import Vector
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
mat=bpy.data.materials.new('Wood, enamel and canvas')
mat.use_nodes=True
tree=mat.node_tree
attr=tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='COLOR_0'
tree.links.new(attr.outputs['Color'],tree.nodes['Principled BSDF'].inputs['Base Color'])
tree.nodes['Principled BSDF'].inputs['Roughness'].default_value=.78
sides=(-1,1)
chalk=0xfaf9ee
fog=0xc8d0cb
teak=0xbc773d
oak=0x995523
gold=0xd1924e
iron=0x30383b
hemp=0x736048
tan=0xbaa37d
ivory=0xfffae8
rope=0xcdb98e
ash=0x78796f
black=0x1e2326
v=[];f=[];colour=[];tris=0

def xyz(p): return p[0],-p[2],p[1]
def point(p):
    v.append(xyz(p))
    return len(v)-1
def face(c,*ids):
    f.append(ids)
    colour.append(c)
def plane(c,*pts):
    face(c,*(point(p) for p in pts))
def bar(c,a,b,r,n=6,tip=None):
    a,b=Vector(a),Vector(b)
    if (a-b).length<1e-6:return
    axis=(b-a).normalized()
    dx=axis.orthogonal().normalized()
    dz=axis.cross(dx)
    u,w=([point(p+(dx*cos(i*2*pi/n)+dz*sin(i*2*pi/n))*size) for i in range(n)]
         for p,size in ((a,r),(b,r if tip is None else tip)))
    for i in range(n):face(c,u[i-1],u[i],w[i],w[i-1])
    if r>.021:
        face(c,*reversed(u));face(c,*w)
def tube(c,pts,r,n=4):
    for a,b in zip(pts,pts[1:]):bar(c,a,b,r,n)
def box(c,x,y,z,w,h,l):
    j=[point((x+i*w*.5,y+b*h*.5,z+k*l*.5)) for b in sides for i,k in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    face(c,*j[:4]);face(c,*reversed(j[4:]))
    for i in range(4):face(c,j[i],j[i+4],j[(i+1)%4+4],j[(i+1)%4])
def node(name,base=(0,0,0)):
    global tris
    # Local origin on the tack. Every moving part is its own solid.
    mesh=bpy.data.meshes.new(name)
    x,y,z=xyz(base)
    mesh.from_pydata([(a-x,b-y,c-z) for a,b,c in v],[],f)
    mesh.update()
    assert v and len(f)==len(colour) and not mesh.validate(verbose=True),name
    vc=mesh.color_attributes.new('COLOR_0','BYTE_COLOR','CORNER')
    for poly,rgb in zip(mesh.polygons,colour):
        srgb=tuple((rgb>>k&255)/255 for k in (16,8,0))+(1,)
        for i in poly.loop_indices:vc.data[i].color_srgb=srgb
    mesh.materials.append(mat)
    obj=bpy.data.objects.new(name,mesh)
    obj.location=(x,y,z)
    scene.collection.objects.link(obj)
    tris+=sum(len(t)-2 for t in f)
    f.clear();v.clear();colour.clear()
    return obj

# Hull stations. Sheer, wooden rail, lapstrake seams, open interior.
frames=[
 (-4.65,.028,.98,.23),(-4.46,.241,.933,-.053),(-4.14,.49,.87,-.282),
 (-3.72,.742,.818,-.437),(-3.22,.931,.773,-.511),(-2.55,1.095,.721,-.551),
 (-1.9,1.205,.686,-.565),(-1.12,1.265,.663,-.563),(-.28,1.29,.654,-.558),
 (.55,1.284,.658,-.548),(1.32,1.25,.675,-.527),(2.12,1.19,.704,-.482),
 (2.9,1.105,.74,-.41),(3.55,1.005,.777,-.311),(4.03,.894,.818,-.187),
 (4.35,.809,.857,-.079),(4.65,.70,.899,.018)]
def station(z):
    for a,b in zip(frames,frames[1:]):
        if a[0]<=z<=b[0]:
            t=(z-a[0])/(b[0]-a[0])
            return tuple(x+(y-x)*t for x,y in zip(a,b))
    raise ValueError(z)
def rib(a,s,t,inset=0):
    z,w,h,k=a
    return s*max(0,w*sqrt(t*(2-t))*(.813+.187*t)-inset),k+t*(h-k),z
levels=[0,.09,.21,.34,.46,.57,.666,.755,.839,.91,.979,1]
for s in sides:
    for i,(a,b) in enumerate(zip(frames,frames[1:])):
        for j,(l,h) in enumerate(zip(levels,levels[1:])):
            p,q=rib(a,s,h,.012),rib(b,s,h,.012)
            c=[0x384743,0x43575a,0x5b706d,0xb2c4c0,0xdfebe9,0xf6f7ed,0xfcfbf5,0xf8f8ed,0xf8f7ee,teak,oak][j]
            plane(c,rib(a,s,l),rib(b,s,l),q,p)
            plane(0xabbab8 if j<9 else gold,p,q,rib(b,s,h),rib(a,s,h))
            if l>.33 and i>0:
                plane(0xeae5d7 if j<9 else oak,rib(a,s,l,.043),rib(a,s,h,.043),
                      rib(b,s,h,.043),rib(b,s,l,.043))
            if i==len(frames)-2:
                plane(c,rib(b,s,l),rib(b,s,h),(0,q[1],q[2]),(0,rib(b,s,l)[1],q[2]))
        plane(gold,rib(a,s,1),rib(b,s,1),rib(b,s,1,.102),rib(a,s,1,.102))
        bar(oak,rib(a,s,.93),rib(b,s,.93),.018)
        bar(iron,rib(a,s,.903),rib(b,s,.903),.011)
        bar(gold,rib(a,s,.982),rib(b,s,.982),.013)
        if i>1:
            tube(0x95816b,[rib(a,s,t,.068) for t in [.37,.52,.79,.995]],.026)
    for z in [-3.42,-1.14,1.69,3.64]:
        a=station(z)
        x,y,_=rib(a,s,.899)
        bar(iron,(x,y,z),(x+s*.026,y,z),.056,10)
        bar(rope,(x+s*.036,y,z),(x+s*.008,y+.05,z),.012)
# Thwarts, brass oarlocks and internal battens match the runtime stations.
for i in range(-6,7):
    a,b=-3.69+.043*i*i,4.4-.019*i*i
    box(0xb3895b if i%2 else 0xb98858,i*.117,.013,(a+b)/2,.113,.041,b-a)
for j in range(7):
    seat=-2.94+j*.912
    w=station(seat)[1]
    box(teak,0,.258,seat,1.68*w-.108,.083,.269)
    box(0xe2b581,0,.303,seat,1.68*w-.116,.022,.261)
    z=seat+.346
    _,w,h,_=station(z)
    for s in sides:
        x=(w-.047)*s
        box(iron,x,h+.014,z,.094,.027,.175)
        for side in sides:bar(0xa68755,(x,h,z+.063*side),(x,h+.14,z+.063*side),.018)
        box(oak,s*.586,.137,seat,.04,.249,.119)
        box(iron,s*.65,.316,seat,.032,.006,.042)
bar(0x5c4131,(0,-.55,-2.86),(0,-.489,1.92),.05)
bar(fog,(0,.032,-4.52),(0,.97,-4.65),.043,8)
bar(gold,(0,.89,-4.63),(0,1.17,-4.63),.048)
box(teak,0,.859,4.588,1.39,.09,.12)
for z in [-3.93,4.318]:
    for i in range(3):
        zz=z+.116*(i-1)
        box(teak if i%2 else gold,0,.742,zz,station(zz)[1]*1.84,.06,.111)
# Stem and transom lashings, bronze row plates, bow fairlead
for z in [-3.96,3.916]:
    for s in sides:
        _,w,h,_=station(z)
        x=(w-.049)*s
        bar(iron,(x,h,z),(x,h+.082,z),.027)
        bar(iron,(x,h+.08,z-.09),(x,h+.08,z+.09),.024)
bar(oak,(0,.8,-3.27),(0,1.45,-6.55),.08,10,.042)
bar(iron,(0,.02,-4.51),(0,1.44,-6.5),.014,5)
for z in [-6.515,-6.407,-5.73,-4.77,-4.66,-4.56,-3.28]:
    y=.8+.65*(-3.27-z)/3.28
    bar(iron if z< -6.2 else tan,(0,y,z),(0,y+.011,z-.052),.048+.011*(z+6.55),8)
for s in sides:
    bar(hemp,(s*.69,.74,-3.75),(0,1.436,-6.5),.012)
node('PinHull')

# Two slightly aft-raked masts. The sail heads extend above them on yards.
for name,z,h in [('Fore',-2.48,7.20),('Main',1.245,7.40)]:
    def mast(y):return (0,y,z+.024*(y-.07))
    cap=h+.07
    bar(teak,mast(.07),mast(cap),.085,12,.049)
    for yy in [.20,.66,.81,cap-1.12,cap-.25,cap-.12]:
        bar(iron,mast(yy),mast(yy+.06),.09 if yy<1 else .062,9)
    bar(gold,mast(cap),mast(cap+.067),.065,8)
    bar(chalk,mast(cap-.72),mast(cap-.3),.058,10)
    for s in sides:
        for gap in [.24,.95]:
            _,w,k,_=station(z+gap)
            chain=(s*(w-.018),k+.09,z+gap)
            end=Vector(chain).lerp(Vector(mast(cap-.29)),.057)
            bar(iron,(s*(w-.038),k-.132,z+gap),chain,.022)
            bar(tan,chain,end,.019)
            bar(hemp,end,mast(cap-.29),.009)
            bar(iron,chain,Vector(chain).lerp(end,.21),.032)
        bar(rope,(s*.08,1.14,z-.017),(.054*s,cap-.06,z+.159),.008)
    node('PinMast'+name)
bar(hemp,(0,1.45,-6.50),(0,7.26,-2.38),.012)
bar(hemp,(0,1.10,-4.56),(0,6.98,-2.41),.011)
bar(tan,(0,7.13,-2.302),(0,7.447,1.416),.009)
node('PinStays')
def sail(label,area,a,by,c,d=None):
    jib=d is None
    if jib:d=a
    az,ay=a;cz,cy=c;dz,dy=d
    # Solve the clew for the historical flat sail area, before adding draught.
    bz=dz+(2*area-(cz-az)*(dy-by))/(cy-ay)
    if jib:
        # A-B-C with the luff A-C, upper section collapses to the head.
        dz,dy=cz,cy
    origin=(0,ay,az)
    A,B,C,D=[Vector((0,y,z)) for z,y in [(az,ay),(bz,by),(cz,cy),(dz,dy)]]
    print(label,'m2',round(.5*((B-A).cross(C-A).length+(C-A).cross(D-A).length),3),
          'clew',round(bz,4),by,flush=True)
    # Draft lies a little forward of mid-chord. Strain tapers towards edges.
    def pointOn(u,t):
        lead=A.lerp(D,t);end=B.lerp(C,t)
        p=lead.lerp(end,u)
        sag=sin(pi*u)
        p.y-=.037*sag*(1-t)
        p.x=(.075*sin(pi*u+.23*sag)*(.71+.29*sin(pi*t))+.0028*sin(5*pi*t+3*u)*sag)*(end-lead).length
        return p
    U,V=(9,9) if jib else (13,12)
    rows=[]
    for j in range(V+1):
        rows.append([point(pointOn(i/U,j/V)) for i in range(U+1)] if j<V or not jib
                    else [point(C)]*(U+1))
    for j in range(V):
        lo,hi=rows[j],rows[j+1]
        for i in range(U):
            paper=[0xfff8e7,0xfbf4e1,0xfffbea,0xfaf1dc][(i//2)%4]
            if hi[i+1]==hi[i]:face(paper,lo[i],lo[i+1],hi[i])
            else:face(paper,lo[i],lo[i+1],hi[i+1],hi[i])
    for i in [0,1]:
        tube(0xb2a792,[pointOn(i,j/V) for j in range(V+1)],.012)
    tube(tan,[pointOn(i/U,0) for i in range(U+1)],.016)
    if not jib:
        tube(rope,[pointOn(i/U,1) for i in range(U+1)],.017)
        # Gunter yard and its grip at the throat.
        bar(teak,D.lerp(C,-.038),D.lerp(C,1.018),.046,7,.025)
        bar(iron,D.lerp(C,.005),D.lerp(C,.045),.05)
        bar(oak,D.lerp(C,.982),D.lerp(C,1.01),.034)
        for k in (1,2,3,4,5,6,7):
            p=pointOn(0,k/8)
            bar(rope,p,p+Vector((0,0,-.145)),.014)
    for j in range(2,V,2):
        tube(0xd5cbb6,[pointOn(i/U,j/V) for i in range(U+1)],.006)
    for u,t in ([(0,0),(1,0),(0,1)] if jib else [(0,0),(1,0),(1,1),(0,1)]):
        a0=pointOn(u,t)
        a1=pointOn(.12+.76*u,t)
        a2=pointOn(u,.14+.72*t)
        if not (jib and t):tube(rope,[a1,a0,a2],.014)
    if not jib:
        for u in (.17,.33,.49,.65,.82):
            p=pointOn(u, .235)
            bar(ash,p,p+Vector((.012,-.112,.026)),.007)
            bar(ash,p,p+Vector((-.012,-.09,-.02)),.006)
        if label=='Main':
            # Narrow chafe patch, no lettering or emblem.
            plane(0x9d8c72,*[pointOn(x,y)+Vector((.004,0,0)) for x,y in
                                    [(.386,.64),(.409,.64),(.409,.722),(.386,.722)]])
    node('PinSail'+label,origin)
    if not jib:
        end=A.lerp(B,1.085)
        bar(oak,A.lerp(B,-.016),end,.051,9,.037)
        for t in [.044,.816,1.061]:
            bar(iron,A.lerp(B,t),A.lerp(B,t+.02),.051)
        node('PinBoom'+label,origin)
        for j in range(8):
            p=pointOn(j/8,0);q=pointOn((j+1)/8,0)
            p.x=q.x=0
            p.y+=.083;q.y+=.083
            bar(0xe9ddc1,p,q,.081,7,.09)
            bar(hemp,p,p.lerp(q,.055),.092,8)
        node('PinRoll'+label,origin)

sail('Jib',4.65,(-6.50,1.45),1.76,(-2.38,7.26))
sail('Stay',6.10,(-4.56,1.10),1.30,(-2.41,6.98))
sail('Fore',16.85,(-2.38,1.52),1.71,(-.27,8.83),(-2.255,6.32))
sail('Main',17.30,(1.34,1.77),2.03,(2.66,9.03),(1.46,6.56))

bpy.context.view_layer.update()
path=ROOT/'assets'/'cadets'/'pinnace.glb'
path.parent.mkdir(parents=True,exist_ok=True)
bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
print('WROTE',path.name,path.stat().st_size,'triangles',tris,flush=True)
if '--' in sys.argv:
    proof=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    proof.mkdir(parents=True,exist_ok=True)
    scene.render.engine='CYCLES'
    scene.cycles.samples=4
    scene.cycles.use_denoising=True
    scene.render.resolution_percentage=100
    scene.render.resolution_x=1260
    scene.render.resolution_y=1008
    scene.world=bpy.data.worlds.new('Soft sky')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.56,.68,.83,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value=.86
    cam=bpy.data.cameras.new('Lens')
    o=bpy.data.objects.new('Lens',cam)
    scene.collection.objects.link(o);scene.camera=o
    cam.type='ORTHO'
    for i,(sx,sy,sz) in enumerate([(13,3,15),(-19,13,6)]):
        light=bpy.data.lights.new('Light','SUN')
        light.energy=[2.1,1.05][i]
        light.angle=.20
        ob=bpy.data.objects.new('Light',light)
        scene.collection.objects.link(ob)
        ob.rotation_euler=Vector((-sx,-sy,-sz)).to_track_quat('-Z','Y').to_euler()
    for label,pivot,target,span in [
       ('side',(29,5,-.4),(0,4.16,-.42),13.86),
       ('rig',(-25,10,-14),(0,4.06,-.3),14.6),
       ('interior',(13,13,7),(0,.52,0),10.45)]:
        cam.ortho_scale=span
        o.location=xyz(pivot)
        o.rotation_euler=(Vector(xyz(target))-o.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(proof/(label+'.png'))
        bpy.ops.render.render(write_still=True)
