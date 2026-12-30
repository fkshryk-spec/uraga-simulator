"""Procedural, unbranded working craft, terminal and coastal landmarks. Blender 4.5, metres. Sea is -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/supply_models.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'supply.glb'
v, faces, tint = [], [], []
steel, tyre, white, shade, glass, yellow = 0x4e6471, 0x23333c, 0xf1efe3, 0x98a8ae, 0x254756, 0xf0b23f
paint, rust, blue = 0x468caa, 0xa84c36, 0x355b78
mat = bpy.data.materials.new('Harbour')


def extrusion(c, a, b, w, d, n=4):
    a, b = Vector(a), Vector(b)
    axis = (b-a).normalized()
    ex = axis.cross(Vector((0, 0, 1)) if abs(axis.z)<.92 else Vector((0, 1, 0))).normalized()
    ey = axis.cross(ex)
    contour = [(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(i*tau/n),sin(i*tau/n)) for i in range(n)]
    start = len(v)
    for p in a,b:
        for x,y in contour:
            pt = p+ex*(x*w*.5)+ey*(y*d*.5)
            v.append((pt.x,-pt.z,pt.y))
    faces.append(tuple(range(start+n-1,start-1,-1)))
    faces.append(tuple(range(start+n,start+2*n)))
    for i in range(n):
        j=start+i
        k=start+(i+1)%n
        faces.append((j,k,k+n,j+n))
    tint.extend([c]*(2+n))


def box(c,x,y,z,w,h,d):
    extrusion(c,(x,y-h/2,z),(x,y+h/2,z),w,d)


def bar(c,a,b,d,n=4):
    extrusion(c,a,b,d,d,n)


def emit(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    cols=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,tint):
        fac=.87+.13*f.normal.z
        rgb=tuple(round(((c>>s)&255)*fac)/255 for s in (16,8,0))+(1,)
        for i in f.loop_indices:
            cols.data[i].color_srgb=rgb
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    print(name,sum(len(f)-2 for f in faces),'triangles')
    v.clear()
    faces.clear()
    tint.clear()


def face(c,*p):
    k=len(v)
    v.extend((x,-z,y) for x,y,z in p)
    faces.append(tuple(range(k,k+len(p))))
    tint.append(c)
def ring(c,x,y,z,low,high,h,n=12):
    for i in range(n):
        a,b=i*tau/n,(i+1)*tau/n
        face(c,(x+low*cos(b),y,z+low*sin(b)),(x+low*cos(a),y,z+low*sin(a)),
            (x+high*cos(a),y+h,z+high*sin(a)),(x+high*cos(b),y+h,z+high*sin(b)))
# Coastal resupply barge, accompanied by a small workboat. Waterline Y=0.
box(0x333c43,0,.22,0,42,2.5,12)
box(0x964a34,0,1.42,0,42.2,.41,12.2)
box(0x646054,0,1.73,0,41.4,.25,11.8)
for x in (-16,16):
    for z in (-5,5):
        box(tyre,x,2,z,1.9,.36,.83)
        for off in [-.5,.5]:
            bar(steel,(x+off,1.9,z),(x+off,2.6,z),.35,8)
for i,x in enumerate([-9.9,-3.54,2.82]):
    for j,z in enumerate([-3.82,-1.26,1.29,3.85]):
        col=[0x933b2a,0xaca792,0x38758b,0x396076,0x86958d][(i+2*j)%5]
        box(col,x,3.16,z,6.06,2.59,2.44)
        box(col,x,4.46,z,6.12,.13,2.49)
        if j in [0,3]:
            for n in range(18):
                box(col,x-2.82+n*.33,3.16,z+(-1 if j==0 else 1)*1.235,.095,2.47,.13)
        if i==2:
            for off in (-.83,-.26,.26,.83):
                box(shade,x+3.08,3.16,z+off,.11,2.34,.068)
for z in (-4.6,-1.5,1.5,4.6):
    bar(yellow,(14,1.95,z),(14,2.42,z),2.51,10)
    bar(0xaab5b5,(14,2.43,z),(14,5.28,z),2.46,12)
    bar(steel,(14,5.28,z),(14,5.39,z),2.57,12)
for x in (-17,9):
    for z in [-4,-2,0,2,4]:
        box(0xb68955,x,2.54,z,2.9,1.3,1.8)
        for off in [-1,1]:
            box(tyre,x+off,2.54,z,.072,1.33,1.87)
# powered tender and tow-post
box(tyre,-26,.22,0,9,1.9,5.55)
box(0xbd673c,-26,1.04,0,9.1,.28,5.7)
box(white,-27,1.91,0,4.36,1.72,4.38)
box(white,-27,3.61,0,3.86,1.71,4.28)
box(glass,-27,3.97,0,3.92,.82,4.34)
for x in [-28.86,-27.91,-26.47,-25.14]:
    for z in [-2.18,2.18]:
        box(white,x,3.97,z,.11,.84,.13)
box(blue,-27,4.5,0,4.26,.25,4.62)
bar(white,(-27,4.6,0),(-27,7.8,0),.17)
bar(steel,(-27,6,1),(-27,6,-1),.18)
for z in [-1.52,1.52]:
    box(tyre,-21.26,1.01,z,.5,1.4,1.62)
    bar(0xe1c49b,(-23,1.36,z),(-18.3,2.12,z),.097)
emit('SupplyBarge')

# Timber motor dhow. Bow is +X.
wood,trim,hull=0xb16b32,0xfcdea0,0x733e27
profile=[(-10,1.39,4.56),(-9.45,2.73,4),(-6,3.07,3.23),(-2,3.2,2.87),(3,2.96,2.81),(8,2.19,3.35),(12,.08,5.18)]
for a,b in zip(profile,profile[1:]):
    x,w,h=a
    X,W,H=b
    for s in [-1,1]:
        def side(t):
            return ((x*t+(x*.69)*(1-t),-1+(h+1)*t,w*s*(.46+.54*t)),(X*t+(X*.69)*(1-t),-1+(H+1)*t,W*s*(.46+.54*t)))
        for i in range(8):
            p,q=side(i/8)
            r,u=side((i+1)/8)
            face([tyre,hull,0x91422c,0x8d4931,0xb05d32,0xb66f3e,wood,0x664131][i],p,q,u,r)
        for t in (.62,.94,1):
            bar(trim if t!=.94 else blue,*side(t),.14)
    face(wood,(x,h,-w),(x,h,w),(X,H,W),(X,H,-W))
for x,w,h in [profile[0],profile[-1]]:
    face(hull,(x,h,-w),(x,h,w),(.69*x,-1,.46*w),(.69*x,-1,-.46*w))
bar(hull,(10,3.31,0),(13,6.53,0),.4)
box(white,-5.2,4,0,5.65,2.15,5.2)
box(wood,-5.2,5,0,5.88,.35,5.43)
box(glass,-5.2,5.84,0,4.93,1.42,4.53)
box(white,-5.2,6.62,0,5.34,.32,4.99)
box(blue,-5.2,6.84,0,5.47,.2,5.1)
for i in [-1,1]:
    for j in range(5):
        box(hull,-7.64+1.22*j,5.84,i*2.28,.1,1.37,.14)
        box(glass,-7.45+1.13*j,4.24,i*2.62,.48,.73,.1)
    for j in range(4):
        box(wood,-5.2+i*2.46,5.84,-2.21+1.47*j,.17,1.47,.15)
    bar(wood,(.7,3.2,i*2.32),(.7,13.69,0),.061)
    bar(tyre,(.7,12.45,0),(9.12,3.94,i*1.36),.046)
    bar(tyre,(.7,11.8,0),(-8,4.1,i*2.6),.061)
bar(wood,(.7,2.8,0),(.7,15,0),.25,8)
bar(wood,(7.1,5.12,0),(-5,14.72,0),.22,8)
bar(0xdfc49d,(6.2,5.52,0),(-4.2,13.8,0),.45,8)
for j in range(9):
    x=6-j*1.23
    y=5.62+j*.98
    bar(hull,(x-.22,y-.25,0),(x+.21,y+.24,0),.08)
box(0x518f9e,4,3.62,0,4,1.61,3.26)
emit('TimberDhow')

# Gas flare with cantilevered maintenance platform
box(0x999486,0,-1.6,0,15,6,15)
for i in range(9):
    h=2+i*7
    r=5-i*.38
    for a in [-1,1]:
        for b in [-1,1]:
            p=(a*r,h,b*r)
            q=(a*(r-.38),h+7,b*(r-.38))
            bar(rust if i%2 else white,p,q,.47)
            bar(steel,p,(-q[0],q[1],q[2]),.21)
            bar(steel,p,(q[0],q[1],-q[2]),.21)
            if b>0: bar(shade,p,(a*r,h,-r),.26)
            if a>0: bar(shade,p,(-r,h,b*r),.26)
bar(tyre,(0,1,0),(0,71,0),1.1,10)
box(steel,0,65,0,5.2,.48,5.2)
for s in [-1,1]:
    for x in [-2.6,0,2.6]:
        bar(yellow,(x,65,s*2.6),(x,66.4,s*2.6),.13)
        bar(yellow,(s*2.6,65,x),(s*2.6,66.4,x),.13)
    box(yellow,0,66.4,s*2.6,5.28,.12,.12)
    box(yellow,s*2.6,66.4,0,.12,.12,5.28)
emit('FlareTower')
ring(0xffc96f,0,0,0,.49,1.2,2)
ring(0xff8026,0,2,0,1.2,.04,4)
ring(0xe75923,.66,1,0,.54,.02,3.78,7)
emit('GasFlame')
# Layered sandstone table, volcanic ridge and Cape Point promontory.
import random
rng=random.Random(1587)
def mountain(name,w,d,h,table):
    cols=[]
    n=62
    for i in range(n):
        a=tau*i/n
        k=.98+rng.random()*.065
        dx,dz=w*cos(a)*k,d*sin(a)*k
        level=.988+rng.random()*.012 if table else .89+.11*sin(a*3)
        ridge=[]
        for radius,alt in ([(1,-.1),(.87,.33),(.67,.68),(.62,.73),(.59,.87),(.565,.94),(.54,.98),(.53,1),(.35,.993)] if table else
                           [(1,-.13),(.84,.21),(.72,.38),(.63,.52),(.45,.7),(.31,.79),(.21,.87),(.12,.95),(.055,.99)]):
            q=radius*(.98+rng.random()*.04)
            ridge.append((dx*q,h*alt*level,dz*q))
        cols.append(ridge)
    for a,b in zip(cols,cols[1:]+cols[:1]):
        for i,palette in enumerate(([0x776c58,0x7a7850,0x878253],[0x736b58,0x716852,0x706a4f],[0x786a61,0x797155],
             [0xbda896,0x9b8c80,0x84776a],[0x9d8877,0x908071,0xa49480],[0xb3a38f,0xc3b1a2],[0xaf997e,0x9b8d76],[0x898053,0x79804d])):
            c=rng.choice(palette if table or i<2 else [0x3f6240,0x415739,0x54673a])
            face(c,a[i],a[i+1],b[i+1],b[i])
        face(0x787648 if table else 0x304c2b,a[-1],(0,h,0),b[-1])
    emit(name)
mountain('TableMassif',2560,1620,1085,True)
mountain('DianaPeak',1450,1210,823,False)
# Narrow ravine, axis +Z points inland. Valley mouth left open.
for s in [-1,1]:
    sections=[]
    for j in range(27):
        z=81*j
        r=rng.uniform(.86,1.17)
        x=s*(131+39*sin(j*.45)+z*.06)
        y=240+z*.12
        sections.append([(x,-21,z),(x+s*60*r,y*.34,z),(x+s*121*r,y*.73*r,z),(x+s*171*r,y*r,z),
                         (x+s*385,y*.91*r,z),(x+s*631,y*.64,z),(x+s*761,-15,z)])
    for a,b in zip(sections,sections[1:]):
        for i in range(len(a)-1):
            c=rng.choice([0x8d6655,0x6f4b3c,0x804c38,0x91624a] if i<3 else [0x957455,0x88724a,0x836240])
            face(c,a[i],a[i+1],b[i+1],b[i])
    face(0x745444,*sections[0])
    face(0x72594a,*sections[-1])
emit('Ravine')
# Historic buildings with shutters, raised plinth and hipped roofs
def house(x,z,w,d,storeys,roof):
    h=3*storeys
    box(0x7a6650,x,-1,z,w+.92,2.8,d+.74)
    box(0xebe3c8,x,h/2,z,w,h,d)
    x0,x1=x-w/2-.5,x+w/2+.5
    a,b,c,e=(x0,h,z-d*.5-.45),(x1,h,z-d*.5-.45),(x1,h,z+d*.5+.45),(x0,h,z+d*.5+.45)
    l,r=(x0+2,h+2,z),(x1-2,h+2,z)
    for polygon in [(b,a,l,r),(e,c,r,l),(a,e,l),(b,r,c)]:
        face(roof,*polygon)
    count=max(3,round(w/2.7))
    for s in [-1,1]:
        for i in range(count):
            dx=x+((i+.5)/count-.5)*w
            for j in range(storeys):
                door=i==count//2 and j==0
                box(0x42513f,dx,1.25 if door else 1.7+3*j,z+s*.5*d,1.3 if door else 1.53,2.52 if door else 1.51,.21)
                if not door:box(glass,dx,1.7+3*j,z+s*(.5*d+.12),.96,1.52,.105)
    box(white,x-w*.3,h+1.87,z+.88,1.14,3,.94)
def tree(x,z,h):
    bar(0x6b4d35,(x,-1,z),(x,h*.74,z),.3,6)
    ring(0x3c5534,x,h*.27,z,h*.1,h*.19,h*.39,7)
    ring(0x446634,x,h*.66,z,h*.19,.09,h*.34,7)
house(0,0,23,9,1,0x5e6458)
house(-8,-10,12,12,1,0x645f52)
house(9,-11,10,16,1,0x605f55)
box(0x657061,0,2.93,5.72,24,.31,2.74)
for i in range(-5,6): box(white,i*2.26,1.46,6.9,.15,2.9,.15)
for s in [-1,1]:
    for i in range(6):
        tree(s*(22+rng.uniform(-3,2)),i*7-17,7+rng.random()*3)
emit('Longwood')
# St Helena memorial, enclosed stone slabs and greenery. No inscription.
box(0x749154,0,-.42,0,12,.96,10)
for i in range(3):
    box(0xbcb7a7,0,.28+i*.21,0,4.6-i*.41,.22,3.4-i*.44)
for s in [-1,1]:
    for i in range(-10,11):
        bar(tyre,(i*.38,0,2.65*s),(i*.38,1.3,2.65*s),.059)
    for i in range(-7,8):
        bar(tyre,(s*3.8,0,i*.38),(s*3.8,1.3,i*.38),.059)
    for y in [.34,1.2]:
        box(tyre,0,y,2.65*s,7.7,.067,.074)
        box(tyre,3.8*s,y,0,.075,.066,5.39)
    for i in [-1,0,1]: tree(s*6,i*4.55,9+rng.random()*3)
emit('GardenTomb')
for i in range(5):
    house((i-2)*12,rng.random()*2,11,8,(i%2)+1,[0xb97253,0x8c8e88,0xa05441][i%3])
emit('JamesTown')
# Two Cape Point towers, older circular and current square.
bar(white,(0,-3,0),(0,7,0),5,16)
bar(tyre,(0,6.8,0),(0,7.2,0),6.23,16)
bar(glass,(0,7.2,0),(0,8.85,0),3.61,14)
ring(rust,0,8.85,0,2.17,.13,1.5,16)
emit('CapeOld')
box(white,0,2.58,0,6.13,8.2,5.3)
box(steel,0,6.64,0,6.77,.32,6)
box(glass,0,7.73,0,3.37,2.2,3.24)
ring(white,0,8.76,0,2.64,.14,1.27,10)
emit('CapeNew')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
