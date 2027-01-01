"""Blender 4.5 -b -t 2 --factory-startup --python-exit-code 1 -P scripts/yoshinobu.py
Exterior study in metres. Local axes east, north, up. See VISUAL-SOURCES.md.
No photograph or GIS image is mapped onto the model.
"""
import bpy,math,random
from mathutils import Vector
from math import pi,cos,sin
from pathlib import Path

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete()
rng=random.Random(724)
V,F,C=[],[],[]
frame=0,0,0,0
def place(x,z,h,angle=0):
    global frame
    frame=x,-z,h,math.radians(angle)

def face(color,*points):
    i=len(V)
    a,b,h,r=frame
    for x,y,z in points:
        V.append((a+x*cos(r)-y*sin(r),b+y*cos(r)+x*sin(r),h+z))
        C.append(color)
    F.append(tuple(range(i,i+len(points))))

def shell(color,low,high):
    for i,p in enumerate(low):
        face(color,low[i-1],p,high[i],high[i-1])

def box(color,x,y,z,w,d,h):
    def ring(t):
        return [(x+i*w*.5,y+j*d*.5,t) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))]
    base,top=ring(z),ring(z+h)
    shell(color,base,top)
    face(color,*top)
    face(color,*base[::-1])

def bar(color,p,q,r,n=4):
    a,b=Vector(p),Vector(q)
    v=(b-a).normalized()
    s=v.orthogonal().normalized()
    t=v.cross(s)
    def ring(pt):
        return [tuple(pt+r*(s*cos(j*2*pi/n)+t*sin(j*2*pi/n))) for j in range(n)]
    shell(color,ring(a),ring(b))
    if n>5:face(color,*ring(b))

def save(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(V,[],F)
    mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    palette={c:tuple(((c>>k)&255)/255 for k in (16,8,0))+(1,) for c in set(C)}
    for i,c in enumerate(C):attr.data[i].color_srgb=palette[c]
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    obj.select_set(True)
    print(name,len(V),sum(len(f)-2 for f in F))
    if name=='Canopy':
        for p in mesh.polygons:p.use_smooth=True
    V.clear()
    F.clear()
    C.clear()

steel,grey,light,white,red,stone=0x505b64,0x8b989c,0xc0c9cb,0xe7e8e4,0xc63725,0xa79982
# Assembly building, paired tall door openings on the apron side.
place(-154,-400,18.5,56)
# A single skin with cut-outs. Coplanar black door backing showed through
# pale panels with the existing short bridge near-plane at kilometre ranges.
def panel(x1,x2,z1,z2,col,depth=-17.25):
    face(col,(x1,depth,z1),(x2,depth,z1),(x2,depth,z2),(x1,depth,z2))
panel(-32,32,-1.3,80,0xc0c9ca,17.25)
panel(-32,32,67.46,80,0xdbdeda)
panel(-1.125,1.125,-1.3,67.46,0x87979e)
for wall in (-32,32):
    face(0xc5cfd0,(wall,-17.25,-1.3),(wall,17.25,-1.3),(wall,17.25,80),(wall,-17.25,80))
box(0x889396,0,0,80,64,34.5,1)
for side in (-1,1):
    x=side*14.6
    left=x-13.475
    for j in range(9):
        for n in range(4):
            a=left+n*26.95/4
            b=a+26.95/4
            z=67.46*j/9
            end=67.46*(j+1)/9
            panel(a,b-.19,z,end-.21,(0xdce2e2,0xd1d9db,0xd8dedd,0xd4dcdf)[(j+n)%4])
            panel(a,b-.19,end-.21,end,0x9caab0)
            panel(b-.19,b,z,end,0x87939b if n==1 or n==3 else 0xb6c3c8)
    box(0xbac7c8,side*30.0375,-17.35,0,3.925,2.8,69.2)
    box(0x91a4ab,side*32,0,1,.22,34.5,5)
    for j in range(6):
        box(0xc4cbca,side*32,12-j*5.45,6,.3,.43,72.9)
    for j in range(8):
        box(steel,side*32.2,12,9+8.3*j,.32,3,1.2)
    box(0x7b898e,0,side*17.9,76.7,64,1.3,1.25)
    box(light,side*31.9,0,78.3,.65,35,1.8)
    for j in (-1,1):bar(grey,(side*31,j*16,79),(side*31,j*16,81),.17)
box(light,0,-18,68.4,63,2.5,1.5)
box(0xb3b9bd,0,20,0,43,7,47)
box(grey,0,20,47,43,7,1.25)
box(0xb0b5b3,0,24,0,39,7,15)
box(0x68757b,0,28,10,33,.2,1.2)
save('VehicleHall')

def tower(x,z,angle,side,height,offset,levels):
    place(x,z,18.5,angle)
    base=offset*side
    box(stone,base,0,-3,15,14,6.6)
    if not levels:return
    def node(j,k):
        t=j/14
        a,b=((-1,-1),(1,-1),(1,1),(-1,1))[k%4]
        return (base-side*6.3*t+a*(2.05+4.4*(1-t)**2),b*(1.95+3.4*(1-t)**2),3.6+(height-3.85)*t)
    for j in range(levels):
        c=red if j//2%2==0 else white
        for k in range(4):
            bar(c,node(j,k),node(j+1,k),.40-j*.009)
            bar(c,node(j,k),node(j,k+1),.23)
            bar(c,node(j,k),node(j+1,k+1),.19)
            if j<8:bar(c,node(j,k+1),node(j+1,k),.19)
        p=node(j,0);q=node(j+1,0)
        xa,xb=(p[0]+node(j,1)[0])/2,(q[0]+node(j+1,1)[0])/2
        bar(c,(xa,(-1)**j*1.4,p[2]),(xb,-(-1)**j*1.4,q[2]),.43)
        if j%2==0:box(c,xa,0,p[2],4,3,.34)
    if levels==14:
        box(red,base-side*6.3,0,height-.45,4.5,4.4,.45)
    else:
        for k in range(4):bar(white,node(levels,k),node(levels,k+1),.22)

# Approximate inert apron, in between launches. No vehicle, launch or effects.
# Alternative LP1 silhouettes share a single transform. No completion date
# or exact height for the partially dismantled structure has been observed.
for name,x,z,a,h,levels in [('Pad1',246,-100,56,74.5,14),('Strip1',246,-100,56,74.5,9),
                             ('Base1',246,-100,56,74.5,0),('Pad2',45,-106,51,75.5,14)]:
    for side in (-1,1):
        tower(x,z,a,side,h,26 if name!='Pad2' else (30 if side>0 else 24),levels)
    place(x,z,18.5,a)
    box(stone,0,0,-4,65,26,4.16)
    box(0x393936,0,-6,.18,17,13,.22)
    box(0x92938b,0,0,.3,22,11,3.5)
    box(steel,0,0,3.8,26,13,1.35)
    for t in (-1,1):
        box(light,t*10,-1,5,2,6,5.2)
        box(0xa6a69a,t*11,-1,10.2,3,7,.62)
        for j in range(3):box(0x707779,t*10,-4.05,6+j*1.3,1.7,.2,.35)
    for j in range(5):
        for s in (-1,1):
            u=-39+s*3
            bar(grey,(u,-3,j*4.4),(u,-3,(j+1)*4.4),.39)
            bar(grey,(u,2,j*4.4),(u,2,(j+1)*4.4),.39)
            bar(grey,(u,-3,j*4.4),(-39-s*3,-3,(j+1)*4.4),.27)
            bar(grey,(u,-3,j*4.4),(u,2,(j+1)*4.4),.24)
    box(steel,-39,0,22,9,9,1)
    save(name)

for x,z,r in [(-205,-349,10.6),(-44,-393,6.8),(-12,-376,5.8),(-120,-280,5.9)]:
    place(x,z,18.4)
    box(grey,0,0,-2,r*2,r*2,2)
    for j in range(8):
        a=j*pi/4
        bar(grey,(.79*r*cos(a),.79*r*sin(a),0),(.69*r*cos(a),.69*r*sin(a),r),.39)
    def latitude(j):
        a=(j/8-.5)*pi
        return [(r*cos(a)*cos(k*pi/7),r*cos(a)*sin(k*pi/7),r*(1.3+sin(a))) for k in range(14)]
    for j in range(8):shell(white if j>1 else light,latitude(j),latitude(j+1))
    box(grey,0,0,r*2.3,r*.35,r*.35,1)
for x,z in [(-73,-381),(-62,-369),(-55,-362),(-148,-296)]:
    place(x,z,18.5)
    bar(light,(0,0,-1),(0,0,10),4.2,12)
    for h in (1,8.9):bar(grey,(0,0,h),(0,0,h+.25),4.4,12)
for i,(x,z,h,w,d,b) in enumerate([(-231,-371,18,18,11,10),(-273,-365,17,26,15,12),(-318,-438,18,27,13,9),(-104,-307,18,37,16,13),(-90,-268,18,22,13,9),(-52,-403,18,21,12,8),(36,-390,12,18,9,8),(143,-255,13,24,11,9),(156,-276,13,16,8,7),(-458,-216,14,36,18,11)]):
    place(x,z,h,-34)
    box(rng.choice((light,0xdddcd6,0xb7c1c2)),0,0,-4,w,d,b+4)
    box(steel,0,0,b-.45,w+.44,d+.54,.54)
    box(0xa3aaab,0,0,b,w,d,.39)
    for j in (-1,1):
        box(steel,0,j*d*.5,b*.65,w*.79,.36,1.32)
        box(grey,j*w*.26,0,b+.3,w*.16,d*.25,1.48)
# Estimated working strips and transport corridors. Flat profile is
# restricted to the cut plateau (no harbour or navigation surface changes).
place(0,0,18.5)
for a,b,w in [((-154,400),(-5,294),25),((-5,294),(245,100),23),((-5,294),(9,150),17),((9,150),(45,106),17)]:
    x,y=a
    dx,dy=b[0]-x,b[1]-y
    place(x+dx/2,-y-dy/2,18.5,math.degrees(math.atan2(dy,dx)))
    length=math.hypot(dx,dy)
    box(0xbfb6a4,0,0,-2,length,w,2.37)
    for side in (-1,1):
        box(0x80827c,0,w*.30*side,.37,length,2,.05)
save('CoastalSheds')

# Two original low-poly prototypes for instancing; broadleaf crowns, layered rock.
place(0,0,0)
for j in range(2):
    sides=6 if not j else 8
    def edge(z,r):
        return [(r*cos(2*k*pi/sides)*(1+.25*rng.uniform(-1,1)),r*sin(2*k*pi/sides)*(1+.22*rng.uniform(-1,1)),z+rng.uniform(-.06,.06)) for k in range(sides)]
    if not j:
        a,b,c=edge(-.64,.8),edge(.31,1.),edge(.78,.75)
        shell(0x35482d,a,b)
        for i in range(sides):
            face(rng.choice([0x455c36,0x52683f,0x475e36]),b[i-1],b[i],c[i],c[i-1])
            face(rng.choice([0x405635,0x556c36,0x51653c]),c[i-1],c[i],(.18,-.12,1.04))
        save('Canopy')
    else:
        a=edge(-1,1.14)
        for z,r,c in [(.05,1,0x645d52),(.36,.97,0x9c8167),(.42,.94,0x796858),(.76,.85,0xa68e73),(.91,.64,0xb09a84)]:
            b=[(u,v,k+.27*u+.08*v) for u,v,k in edge(z,r)]
            shell(c,a,b)
            a=b
        for i in range(8):face(0x9d846a,a[i-1],a[i],(.05,-.2,1.05))
        save('Cliff')

bpy.ops.export_scene.gltf(filepath=str(Path(__file__).resolve().parents[1]/'assets/ryukyu/yoshinobu.glb'),
    export_format='GLB',use_selection=True,export_yup=True,export_texcoords=False,export_normals=True,
    export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,export_cameras=False,export_lights=False)
