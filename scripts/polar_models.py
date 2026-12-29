"""Blender 4.5 LTS: blender -b --factory-startup --python-exit-code 1 -P scripts/polar_models.py
Local metres, x east/starboard, y north/bow, Z up. Exported glTF faces -Z.
The footprint and elevation extract has a separate licence. See POLAR.md.
"""
import bpy, json, math, random
from math import sin,cos,pi,sqrt
from mathutils import Vector
from mathutils.geometry import delaunay_2d_cdt
from mathutils.bvhtree import BVHTree
from pathlib import Path
folder=Path(__file__).resolve().parents[1]/'assets'/'polar'
bpy.ops.wm.read_factory_settings(use_empty=True)
omni=(0,0,0,0)
frame=omni
V,F,C=[],[],[]
def pt(x,y,z):
    a,b,c,r=frame
    return (a+x*cos(r)-y*sin(r),b+x*sin(r)+y*cos(r),c+z)
def face(col,*ps):
    i=len(V)
    V.extend(pt(*p) for p in ps)
    F.append(tuple(range(i,i+len(ps))))
    C.extend([col]*len(ps))
def join(col,a,b):
    for i in range(len(a)):
        face(col,a[i-1],a[i],b[i],b[i-1])
def box(col,x,y,z,w,d,h,angle=0):
    def rect(v):return [(x+a*w*cos(angle)/2-b*d*sin(angle)/2,y+b*d*cos(angle)/2+a*w*sin(angle)/2,v) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    u,v=rect(z-h/2),rect(z+h/2)
    join(col,u,v);face(col,*v);face(col,*u[::-1])
def tube(col,a,b,r,n=6,r2=None):
    a,b=Vector(a),Vector(b)
    ax=(b-a).normalized()
    if ax.length<.5:return
    u=ax.orthogonal().normalized()
    v=ax.cross(u)
    def ring(c,r):return [tuple(c+r*(u*cos(i*2*pi/n)+v*sin(i*2*pi/n))) for i in range(n)]
    p,q=ring(a,r),ring(b,r if r2 is None else r2)
    join(col,p,q);face(col,*q);face(col,*p[::-1])
def cyl(col,x,y,z,r,h,n=12):
    tube(col,(x,y,z),(x,y,z+h),r,n)
def dome(col,x,y,z,r,scale=1):
    for i in range(7):
        a=-1.35+i*.41;b=a+.41
        tube(col,(x,y,z+scale*r*sin(a)),(x,y,z+scale*r*sin(b)),r*cos(a),14,r*cos(b))
def bake(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(V,[],F);mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    pal={col:tuple(((col>>i)&255)/255 for i in (16,8,0))+(1,) for col in set(C)}
    # Bake short-range ambient occlusion into the model. No moving sun is
    # assumed. All faces have their own vertices; sample both sides of thin
    # surfaces (railings and eaves) with the bright side out.
    ground=name=='Rock and snow'
    if not ground:
        bvh=BVHTree.FromPolygons(V,F)
        rays=[Vector(p).normalized() for p in [(1,0,.45),(-1,0,.45),(0,1,.45),(0,-1,.45),(.64,.64,1),(-.64,.64,1),(.64,-.64,1),(-.64,-.64,1),(0,0,1)]]
    for face in mesh.polygons:
        for i in face.vertices:
            c=pal[C[i]]
            if not ground:
                v=mesh.vertices[i].co.lerp(face.center,.07)
                occ=0
                for ray in rays:
                    loc,normal,k,d=bvh.ray_cast(v+ray*.027,ray,5)
                    if d!=None:occ+=max(0,1-d/5)
                shade=1-.3*occ/len(rays)
                c=tuple(round(k*shade*32)/32 for k in c[:3])+(1,)
            attr.data[i].color_srgb=c
    obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    V.clear();F.clear();C.clear()
    print('model',name,'faces',len(mesh.polygons))
def export(name):
    bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),export_format='GLB',
        use_selection=True,export_yup=True,export_texcoords=False,export_normals=False,
        export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    bpy.ops.object.select_all(action='DESELECT')
white=0xeeeae1
gray=0xafbfc7
coal=0x273742
dark=0x172837
steel=0x566773
glass=0x153e53
orange=0xec5523
gold=0xffb839
deck=0x586b70
# Curved ice bow, shoulders, raised forecastle, twin-colour boot topping.
stations=[(-69,10.3,7.7),(-66,12.8,7.7),(-57,13.85,7.7),(-42,14,7.7),(-22,14,7.7),
          (7,14,7.7),(20,14,8.0),(29,13.8,8.8),(38,13.5,9.6),(46,12.9,10),
          (52,11.6,10.3),(57,10.1,10.5),(62,7.4,10.9),(66,4.75,11.5),(68,2.45,11.9),(69,.32,12)]
def section(s):
    y,x,h=s
    return [(v*x,y-max(0,y-40)*r+max(0,-y-55)*r*.72,z) for v,z,r in
            [(.52,-9.2,.78),(.75,-8,.63),(.89,-5,.42),(.97,-1.2,.245),(.992,.36,.195),
             (1,.88,.17),(1,h-.35,.005),(1,h,0)]]
for a,b in zip(stations,stations[1:]):
    u=section(a);v=section(b)
    for sign in [-1,1]:
        f=lambda ring,i:(ring[i][0]*sign,*ring[i][1:])
        for j,clr in enumerate([0x742b29,0x98322b,0xaa3927,coal,0x353537,orange,0xff7633]):
            face(clr,f(u,j),f(v,j),f(v,j+1),f(u,j+1))
    for j,col in [(0,dark),(-1,deck)]:
        face(col,f(u,j),f(v,j),(-v[j][0],*v[j][1:]),(-u[j][0],*u[j][1:]))
for a in [stations[0],stations[-1]]:
    u=section(a)
    for j in range(7):
        face(orange if j>3 else coal,u[j],u[j+1],(-u[j+1][0],*u[j+1][1:]),(-u[j][0],*u[j][1:]))
# Stern landing pad with inset stripes and landing circle
box(steel,0,-45,7.98,26.6,44,.55)
box(0x52605e,0,-45,8.29,25.7,42,.12)
for x in (-11.8,11.8):box(white,x,-45,8.36,.26,39,.025)
for i in range(48):
    a=i*pi/24;box(white,8.8*cos(a),-50+8.8*sin(a),8.37,.33,1.18,.03,a)
for x in [-2,2]:box(gold,x,-50,8.39,.65,6,.04)
box(gold,0,-50,8.39,4,.65,.04)
for y in [-62,-38,-31]:box(white,0,y,8.37,23.8,.23,.025)
# Hangar, promenade decks, wheelhouse and overhanging glass.
for z,w,y,d,h in [(7.6,23,-.3,51,4.6),(12,21,-2,46,4),(15.8,19,2.7,33,3.2),(18.9,18,10.5,16.4,2.1)]:
    box(white,0,y,z+h/2,w,d,h)
    box(gray,0,y,z+h,w+1,d+.8,.25)
    box(deck,0,y,z+h+.16,w+.9,d+.74,.09)
    for i in range(int(w/1.62)):
        x=1.62*(i-(int(w/1.62)-1)/2)
        box(glass,x,y+d/2+.06,z+h*.55,.83,.16,.79)
    for side in [-1,1]:
        for i in range(int((d-1)/1.85)):
            yy=y-d/2+1.5+i*1.85
            if yy>-18:box(glass,side*(w/2+.03),yy,z+h*.54,.1,.86,.86)
        for yy in (y-d*.35,y+d*.34):
            box(steel,side*(w/2+.09),yy,z+1.25,.2,1.05,2.25)
for x in (-5.15,5.15):
    box(steel,x,-25.88,11.45,9.74,.25,6.9)
    for j in range(11):box(gray,x,-26.05,8.65+j*.55,9.25,.12,.42)
box(white,0,13.9,21.24,27.4,9.6,.44)
box(white,0,13.9,22.95,23,8,3.3)
for i in range(17):box(glass,(i-8)*1.315,17.98,22.98,1.19,.2,1.7)
for s in [-1,1]:
    for i in range(6):box(glass,s*11.53,10.65+i*1.3,22.98,.18,1.14,1.7)
    for y in [10.3,17.65]:box(white,s*12.4,y,21.85,2.25,.3,.98)
box(white,0,13.9,24.71,24,9.1,.48)
box(deck,0,13.9,24.98,23.65,8.8,.12)
# Ventilation grilles, exhausts, enclosed lifeboats, rail stanchions.
for s in [-1,1]:
    x=s*6.4
    box(0xdb8a32,x,-6,21.7,4,6,6.5)
    box(coal,x,-6,25.2,4.12,6.12,1.55)
    for i in range(3):cyl(dark,x,-8+2*i,25.7,.73,1.12)
    for i in range(6):box(coal,x+s*2.04,-6,21+i*.42,.2,4.68,.19)
    for y in [-14,3.1]:
        tube(orange,(s*11.95,y-3,13.3),(s*11.95,y+3,13.3),1.12,10)
        for k in [-1,1]:
            dome(orange,s*11.95,y+3*k,13.3,1.1)
            tube(gray,(s*10.4,y+k*2.45,15),(s*12.6,y+k*2.45,14.8),.18)
        box(white,s*11.95,y,14.17,1.85,3.8,.52)
    for y in range(-50,43,4):
        box(steel,s*13.85,y,6.21,.24,1.27,.64)
    for a,b in zip(stations,stations[1:]):
        for h in [.46,1.02]:tube(white,(s*(a[1]-.17),a[0],a[2]+h),(s*(b[1]-.17),b[0],b[2]+h),.055,4)
    for y in range(-66,36,3):
        z=7.72+max(0,y-18)*.1;cyl(white,s*13.63,y,z,.06,1.05,4)
    for y in [25,33,41]:
        box(0xad4d27,s*4.1,y,10.5,7.4,6.8,1.3)
        for x in range(7):box(orange,s*4.1-3+x,y,11.2,.8,6.54,.14)
    # Heavy derricks above holds.
    for y,z in [(25,11),(44,10)]:
        x=s*9.5
        cyl(gold,x,y,z,1,5)
        tube(gold,(x,y,z+4),(x-s*2,y+10,z+10),.51,6,.31)
        tube(coal,(x,y-1,z+6),(x-s*2,y+10,z+10),.065)
        tube(coal,(x-s*2,y+10,z+10),(x-s*2,y+10,z+6),.075)
    dome(white,s*7,12,26.42,1.39)
    cyl(white,s*10,11,24.9,.084,6,5)
    cyl(white,s*9,-18,16,.3,2)
    dome(white,s*9,-18,18.7,1.54)
    for y in [54,57]:cyl(dark,s*5,y,10.6,.76,.9)
    tube(steel,(s*1.6,6,19),(s*.44,6,33),.24,6,.12)
    tube(white,(s*1.8,6,27),(s*5,6,33),.1)
for z,w in [(27,9),(29.5,8),(32,6),(34,4)]:
    box(white,0,6,z,w,1,.22)
    box(coal,0,6,z+.25,w*.83,.32,.32)
cyl(white,0,6,21,.55,13)
cyl(steel,0,6,34,.16,5)
cyl(white,0,60,11,.21,8)
box(gray,0,60,17.7,4,.4,.25)
for s in (-1,1):
    for x,y,z,w in [(12,-1,12.4,44),(11,2,16.1,34),(9.7,9,19.3,15)]:
        for h in [.52,1.07]:tube(white,(s*x,y-w/2,z+h),(s*x,y+w/2,z+h),.048,4)
        for j in range(int(w/2)+1):cyl(white,s*x,y-w/2+j*2,z,.054,1.08,4)
    for a in [-1,1]:
        tube(white,(s*9.2,-15+a*1.7,16.2),(s*9.2,-9+a*1.7,19.3),.15,4)
        for j in range(11):
            box(steel,s*9.42,-15+a*1.7+j*.58,16.25+j*.29,1.1,.41,.11)
    for y in [-46,-25,16,39]:
        x=13.87 if y<25 else 13.32
        box(coal,s*x,y,5.93,.18,2.78,1.25)
        for j in [-1,1]:cyl(gray,s*x,y+j*.79,5.5,.13,1.01)
    for y in [29,48]:
        tube(steel,(s*8,y,10.82),(s*8,y+4,11.26),.18,5)
    for j in range(8):
        box(gray,s*8.2,-37-j*3,8.372,.25,1.36,.03)
    for j in (0,1):
        tube(white,(s*1.65,6,26+j*4),(s*4.3,6,29+j*4),.105,4)
    tube(dark,(s*1.45,6,34),(s*11.1,-13,16),.042,4)
    tube(white,(s*9.6,8.91,24.94),(s*11.15,8.91,30),.13,5)
    for j in [1,2,3]:box(coal,s*10.4,8.91,25.7+j,2.3,.31,.14)
bake('Polar vessel 138m')
export('icebreaker')

# East Ongul. Interpolate scattered OSM peak heights; blend to the OSM coast.
site=json.loads((folder/'site.json').read_text(encoding='utf-8'))
from mathutils.kdtree import KDTree
def index(points):
    t=KDTree(len(points))
    for i,p in enumerate(points):t.insert((p[0],p[1],0),i)
    t.balance();return t
coast=site['coast'][:-1];peaks=site['peaks']
rim=index(coast);tp=index(peaks)
def elev(x,y):
    p=(x,y,0)
    near=rim.find(p)[2]
    neigh=tp.find_n(p,5)
    w=[(peaks[i][2],1/(r*r+95)) for _,i,r in neigh]
    h=sum(v*q for v,q in w)/sum(q for v,q in w)
    return 1.65+min(near*.23,h*(.7+.3*min(1,near/160)))+min(1,near/50)*(.7*sin(x*.037)+.67*cos(y*.037))
random.seed(32)
source=[Vector(p) for p in coast]
for y in range(-1180,665,24):
    for x in range(-1260,810,24):
        source.append(Vector((x+random.uniform(-8,8),y+random.uniform(-8,8))))
source.extend(Vector(p[:2]) for p in peaks)
vs,edges,tri,_,__,___=delaunay_2d_cdt(source,[],[list(range(len(coast)))],1,.01)
verts=[(x,y,elev(x,y)) for x,y in vs]
for a,b,c in tri:
    ps=[verts[k] for k in [a,b,c]]
    face(0xd6e3ef,*ps)
for i,(x,y) in enumerate(coast):
    X,Y=coast[i-1];face(0x69625e,(X,Y,-1),(x,y,-1),(x,y,elev(x,y)),(X,Y,elev(X,Y)))
for path in site['paths']:
    if len(path)<2:continue
    for (x,y),(a,b) in zip(path,path[1:]):
        if x<-1250:continue
        ang=math.atan2(b-y,a-x)
        r=.24 if len(path)==2 else 2.26
        def ends(x,y):
            return [(x+s*r*sin(ang),y-s*r*cos(ang),elev(x,y)+(.66 if r<1 else .25)) for s in [-1,1]]
        face(0x4f5558 if r<1 else 0xa39589,*ends(x,y),*ends(a,b)[::-1])
bake('Rock and snow')
for i,(name,kind,x,y,L,B,r) in enumerate(site['objects']):
    frame=(x,y,elev(x,y),r)
    if kind=='hut':
        color=random.choice([0xcd592c,0xa64126,0x9a3a27,0xd8a458,0x459199,0x638c93,0x7c898e])
        levels=3 if name=='管理棟' else 2 if L>13 and B>9 else 1
        if '居住' in name or '発電棟' in name:color=0xc98143
        if name=='基本観測棟':color=0x477875
        if name=='管理棟':color=0xbc4630
        H=3.15*levels; floor=1.5 if L>9 else .74
        if L<1 or B<1:
            # Four very small mapped structures. Retain each footprint
            # without substituting the multi-storey module or inventing a use.
            box(steel,0,0,.45,L,B,2.25)
            box(white,0,0,1.63,L+.05,B+.05,.12)
            continue
        for s in [-1,1]:
            for j in [-1,1]:box(steel,L*.402*s,B*.353*j,-1,.42,.45,2*floor+4)
        box(coal,0,0,floor,L+.34,B+.34,.44)
        box(color,0,0,floor+H/2,L,B,H)
        if L>9:
            for side in [-1,1]:
                for lv in range(levels):
                    box(white,0,side*(B/2+.09),floor+lv*3.15+2.59,L+.18,.37,.11)
                for j in range(1,int(L/3)):
                    box(gray,3*j-L/2,side*(B/2+.045),floor+H/2,.108,.13,H)
                for j in [-1,1]:
                    box(white,side*L/2,j*B/2,H/2+floor,.16,.2,H+.22)
                    tube(gray,(side*L*.4,j*B*.36,-1),(side*L*.26,j*B*.36,floor),.128,4)
                for j in range(5):
                    box(steel,side*(L/2+1.53+j*.28),-.38,floor-.28*j,.38,1.24,.19)
                for j in [-1,1]:
                    tube(gold,(side*(L/2+1.43),-.38+j*.57,floor+1),(side*(L/2+2.83),-.38+j*.57,floor-.28),.071,4)
        box(gray,0,0,floor+H,L+.61,B+.48,.3)
        if levels==1 and B>4:
            for s in [-1,1]:
                face(0xabc2ca,(-L/2-.3,s*(B/2+.3),floor+H),(L/2+.3,s*(B/2+.3),floor+H),
                     (L/2+.3,0,floor+H+1.6),(-L/2-.3,0,floor+H+1.6))
                face(color,(s*L/2,-B/2,floor+H),(s*L/2,B/2,floor+H),(s*L/2,0,floor+H+1.6))
        if L>7:
            box(white,L*.23,0,floor+H+1.4,1.23,1.3,2.6)
            box(dark,L*.23,0,floor+H+2.74,1.45,1.5,.24)
            for s in [-1,1]:
                for lv in range(levels):
                    z=floor+lv*3.15+1.82
                    for j in range(max(1,int(L/2.6))):
                        box(glass,L/2-1.5-2.54*j,s*(B/2+.035),z,1.48,.12,1.18)
                    box(white,0,s*(B/2+.13),z-.72,L,.26,.14)
                box(dark,s*(L/2+.09),-.42,floor+1.18,.23,1.79,2.32)
                box(steel,s*(L/2+.8),-.42,floor,1.6,2.4,.31)
            if levels==3:
                box(white,0,0,H+floor+1.3,8,8,2.55)
                cyl(white,0,0,H+floor+2.5,.16,6)
                for j in range(4):box(white,0,0,H+floor+4+j*.92,4,.1,.13,j*.8)
    if kind=='tank':
        r=B*.49;h=max(4,min(11,L*.88))
        cyl(coal,0,0,-2,r+.34,3)
        cyl(0xc65b37,0,0,1,r,h,18)
        for v in [1.45,h*.4,h*.8,h+.96]:cyl(gray,0,0,v,r+.08,.15,18)
        tube(white,(0,0,h+1),(0,0,h+1.91),r,18,.68)
        for a in [-.43,.43]:box(white,a,-r,1+h*.5,.1,.16,h)
    if kind=='dish':
        rr=B/2
        cyl(steel,0,0,-3,rr*.78,rr+5,16)
        cyl(orange,0,0,rr+1,rr*.88,1,16)
        dome(white,0,0,rr*1.47+2,rr)
    if kind=='helipad':
        cyl(steel,0,0,-3,max(L,B)/2,3.44,12)
        for a in [-2,2]:box(white,a,0,.48,.75,5,.07)
        box(white,0,0,.48,4,.6,.07)
    if kind=='wind':
        tube(white,(0,0,-2),(0,0,17),.65,8,.25)
        box(white,0,0,17,2.7,1,1.1)
        for j in range(3):
            a=i+j*2*pi/3
            tube(white,(1.5,0,17),(1.5,7.8*cos(a),17+7.8*sin(a)),.48,4,.11)
    if kind=='pansy':
        for j in range(max(2,int(L/7))):
            for k in range(max(2,int(B/9))):
                u=j*7-L/2+3.5;v=k*9-B/2+4
                px,py,_=pt(u,v,0);h=elev(px,py)-frame[2]
                box(steel,u,v,h+1.23,.16,.17,3.3)
                for a in (0,pi/2):box(white,u,v,h+2.86,4.5,.14,.17,a)
frame=omni
for j in range(5):
    x,y=-556+j*21,-85+j*7
    z=elev(x,y)
    for k in range(4):box(0x213650,x+4*k,y,z+1.3,3.87,7,.75)
for j in range(12):
    x,y=-681+7*(j%5),-283+4*(j//5)
    box(random.choice([orange,gold,steel,0x2f7789]),x,y,elev(x,y)+1.17,6,2.5,2.52)
for j in range(4):
    x,y=-548+j*30,-35+j*9
    z=elev(x,y)
    tube(steel,(x,y,z),(x,y,z+29),.7,5,.2)
    for a in range(3):
        tube(gray,(x,y,z+25),(x+11*cos(2*pi*a/3),y+11*sin(2*pi*a/3),z),.08,4)
bake('Syowa research station')
export('syowa')
