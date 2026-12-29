"""Blender 4.5 LTS: -b --factory-startup --python-exit-code 1 -P scripts/shibaura.py
Local metres east, north, up. See docs/shibaura.md for sources and estimates.
"""
import bpy, json, subprocess
from math import sin,cos,pi,hypot,atan2
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'assets'/'shibaura'
folder.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
path=json.loads(subprocess.check_output(['node',str(root/'scripts/shibaura-path.mjs')],cwd=root))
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
def bake(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(V,[],F);mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    pal={col:tuple(((col>>i)&255)/255 for i in (16,8,0))+(1,) for col in set(C)}
    for i,c in enumerate(C):
        attr.data[i].color_srgb=pal[c]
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

def loc(lon,lat):
    return (lon-139.7564)*91000,(lat-35.63735)*111000

# General road both sides of the moving rail layer. One continuous swept
# section per carriageway, without a second track or expressway in the loop.
stone=0xc9cac4
silver=0xb3c2cb
steel=0x688294
shade=0x465e70
white=0xe8eeea
dark=0x273c49
glass=0x254f65
first,last=path['first'],path['last']
def sample(s):return path['frames'][round(s)-first]
def roadway(s,d,h):
    x,y,z,r,sep=sample(s)
    off=side*(sep+1.875+d)
    return (x-off*sin(r),y+off*cos(r),z+h)
def span(col,a,b,d,h,e,k):
    quad=[roadway(a,d,h),roadway(b,d,h),roadway(b,e,k),roadway(a,e,k)]
    face(col,*(quad if side>0 else quad[::-1]))
for side in [-1,1]:
    # Painted curb, asphalt, fascia, parapet, box girder and steel underdeck.
    profile=[(-.06,-.46,0x525e67),(8.12,-.46,stone),(8.34,.39,white),
             (8.62,.39,0xd2d5d1),(8.62,-.93,silver),(8.4,-1.21,0x899aa0),
             (7.72,-1.21,0x91aab1),(6.86,-3.0,steel),(.96,-3.0,shade),
             (.15,-1.8,shade),(-.06,-1.8,shade)]
    for a in range(first,last,5):
        for (d,h,col),(e,k,_) in zip(profile,profile[1:]):
            span(col,a,a+5,d,h,e,k)
        for d in [.53,7.64]:
            span(0xdbded7,a,a+5,d,-.428,d+.14,-.428)
        if (a//5)%2==0:span(white,a,a+5,4,-.424,4.15,-.424)
        span(silver,a,a+5,8.61,.65,8.61,.82)
    for s in range(first,last,10):
        x,y,z,r,sep=sample(s)
        frame=(x,y,z,r)
        box(silver,0,side*(sep+10.41),.52,.135,.14,.64)
    frame=omni
for s in path['supports']:
    x,y,z,r,sep=sample(s)
    frame=(x,y,z,r)
    # Existing central columns receive a widened cap and tapered haunch.
    if abs(s-4440)>27:
        box(0x879aa2,0,0,-3.73,3.5,22.1,1.36)
        box(silver,0,0,-3.12,3.67,22.38,.22)
        for side in [-1,1]:
            tube(stone,(0,side*1.5,-8.2),(0,side*8.65,-4.48),1.03,8,1.25)
        box(stone,0,0,(-z-8.1)/2,3.8,4.56,z-5.6)
        box(0x9ca6a5,0,0,1.5-z,4.2,5.1,2.9)
    for side in [-1,1]:
        k=side*(sep+10.3)
        tube(silver,(0,k,.38),(0,k,7.48),.117,6,.076)
        tube(silver,(0,k,7.48),(0,k-side*1.46,8.15),.078)
        box(steel,0,k-side*1.75,8.12,.37,.95,.21)
        box(0xffecc6,0,k-side*1.75,7.974,.3,.87,.11)
# Cable anchorage. Two side blocks carry the cable saddles above the
# lower-deck opening. Bright edges distinguish the inspection galleries.
frame=(*loc(139.7591234,35.6379666),0,-21.64*pi/180)
box(0x898e8c,-20,0,2.3,47,53,4.9)
box(0xbcc0be,-20,0,26.4,45.6,50,46.7)
box(0xa7b0b0,-20,0,50.3,46.2,50.5,1.5)
for side in [-1,1]:
    k=side*20.21
    box(0xc6c9c4,-20,k,54.2,45.4,9.6,7.16)
    box(white,-20,k,57.9,46.14,9.99,.45)
    box(0xb7c0ba,-9,k,58.67,14.24,5.64,1.55)
    for dz in [6,24,47]:
        box(0x8d999a,-20,side*25.12,dz,45.65,.28,.4)
    for dx in [-41,-33,-25,-17,-9,-1]:
        box(0xd0d3cd,dx,side*25.12,27.2,.76,.45,41.5)
    for x in [-33,-29,-14,-10]:
        box(0x5f7476,x,side*25.13,44.6,2.41,.18,1.5)
    box(silver,-19,side*25.56,52,46,.89,.42)
    tube(white,(-42,side*25.97,53.06),(4,side*25.97,53.06),.085)
    for dx in range(-42,5,4):
        cyl(white,dx,side*25.97,52.12,.066,1)
    tube(0x61767d,(-15,side*17.3,55.54),(0,side*15,62),.9,8)
    tube(white,(-14,side*17.3,56.88),(1,side*15,62.4),.37,8)
    box(0xa6b6b7,-26,side*22.93,59.72,8.94,3.67,3.14)
    box(white,-26,side*22.93,61.34,9.45,4,.22)
    for xi in [-40,-4]:
        box(0x677883,xi,side*22,57.17,2.88,1.56,1.88)
    for z in [5.82,48.76]:
        box(0xd4d5cb,2.97,side*15,z,.72,18.6,1.8)
# Pier caps stay below the running surfaces and leave the raised approach
# roads open to view from underneath.
frame=omni
bake('Loop')

# Generic waterfront building at the address block. No signs or logos.
frame=(*loc(139.753314,35.636407),0,-22*pi/180)
box(0x9b9c94,0,0,1.69,23,31,3.4)
box(0xe7deca,0,0,5.48,21.7,29.8,8.05)
box(0x788486,0,0,4.14,21.8,29.9,1.42)
for sign in [-1,1]:
    for y in range(-14,15,4):
        box(0xabb1a7,sign*10.91,y,7,.25,.2,5.35)
    for y in range(-12,14,4):
        box(glass,sign*10.9,y,7.64,.12,3.17,1.52)
        box(white,sign*11.02,y,7.64,.12,.072,1.52)
        box(0xbcb8a7,sign*11.06,y,6.81,.44,3.33,.15)
    for x in [-6.42,0,6.42]:
        box(0x667982,x,sign*14.97,5.5,5.25,.19,4.27)
        for k in range(5):
            box(0x879b9a,x,sign*15.08,3.8+.69*k,5.14,.095,.09)
    face(0xd4c7ad,(-10.85,sign*14.9,9.47),(10.85,sign*14.9,9.47),(0,sign*14.9,11.56))
    face(0xa5573c,(0,-15.44,11.58),(sign*11.41,-15.44,9.46),(sign*11.41,15.44,9.46),(0,15.44,11.58))
    tube(0xa69080,(sign*11.39,-15.46,9.45),(sign*11.39,15.46,9.45),.135)
    for x in range(-15,16,2):
        tube(0xc1734e,(0,x,11.6),(sign*11.42,x,9.49),.046,4)
for y in [-8,7]:
    box(0xb9bdb4,0,y,11.69,2.63,3.15,.96)
    box(white,0,y,12.23,2.86,3.4,.18)
bake('Office')

# Floating landing and berthed hydrofoil move with the water surface.
a,b=loc(139.753749,35.636808),loc(139.754570,35.636551)
L=hypot(b[0]-a[0],b[1]-a[1])
frame=(*a,0,atan2(b[1]-a[1],b[0]-a[0]))
box(0x36444d,L/2,0,.46,L,7.92,1.62)
box(0xb9beb9,L/2,0,1.43,L+.12,8.18,.35)
for s in range(3,round(L),7):
    for side in [-1,1]:
        box(0x23323e,s,side*4.12,.88,1.44,.52,1.36)
        cyl(0x2c383f,s,side*3.58,1.61,.18,.36,8)
        cyl(0xdca04c,s,side*3.58,1.97,.224,.09,8)
for s in [9,L-3]:
    cyl(steel,s,3.52,-.5,.55,4.83)
    cyl(white,s,3.52,4.33,.58,.32)
for side in [-1,1]:
    tube(stone,(-6,side*1.25,3.28),(10,side*1.25,1.61),.19)
    tube(white,(-6,side*1.25,4.38),(10,side*1.25,2.71),.058)
    for i in range(9):
        x=-6+i*2;z=3.28-i*.20875
        cyl(silver,x,side*1.25,z,.059,1.1,6)
face(0x8b9290,(-6,-1.25,3.28),(10,-1.25,1.61),(10,1.25,1.61),(-6,1.25,3.28))
hooks=[pt(x,-3.58,1.92) for x in [38,round(L)-5]]
bake('Pontoon')

frame=(*loc(139.7543013,35.6364982),0,68*pi/180) # +Y points towards 292 degrees
# Curved upper bow, hard chine, two passenger decks, raked glazing.
def ring(half,front,back,z):
    return [(half*x,back+(front-back)*y,z) for x,y in
        [(-.88,0),(0,0),(.88,0),(1,.05),(1,.63),(.88,.8),(.64,.93),(.3,.99),(0,1),
         (-.3,.99),(-.64,.93),(-.88,.8),(-1,.63),(-1,.05)]]
def shell(rows):
    prev=None
    for half,front,back,z,col in rows:
        rr=ring(half,front,back,z)
        if prev:join(col,prev,rr)
        prev=rr
    face(white,*prev)
shell([(3.2,9.2,-12,-1,0),(3.8,12.5,-13.52,.52,0x1b485b),
       (4.22,13.1,-13.68,1.45,0x138c99),(4.265,13.68,-13.68,2.4,white),
       (4.14,13.55,-13.54,2.63,0xef9b45)])
shell([(3.95,10.5,-12.5,2.63,0),(3.9,10.1,-12.32,3.22,white),
       (3.75,8.5,-12.1,4.39,glass),(3.85,8.26,-12.3,4.88,white)])
shell([(3.47,7.3,-10,4.88,0),(3.41,6.87,-9.8,5.56,white),
       (3.32,5.6,-9.6,6.61,dark),(3.45,5.8,-9.91,6.92,white)])
for sign in [-1,1]:
    for s in range(-10,4,2):
        tube(white,(3.91*sign,s,3.19),(3.76*sign,s-.26,4.41),.068)
    for s in range(-8,2,2):
        tube(white,(3.42*sign,s,5.55),(3.33*sign,s-.24,6.63),.079)
    box(steel,sign*2.9,-13.41,1.57,.47,1.1,4.31)
box(white,0,2.3,7.54,5.32,4.35,1.21)
box(glass,0,2.46,8.28,5.56,4.28,1.05)
box(white,0,2.46,8.92,5.84,4.6,.27)
tube(silver,(0,-1.5,6.9),(0,-2.46,11.54),.17)
box(white,0,-2.53,11.69,2.8,.37,.34)
for sign in [-1,1]:
    tube(steel,(0,10.88,5.4),(sign*2.06,10.58,6.34),.19)
tube(steel,(0,12.31,2.58),(0,10.88,5.4),.27)
lines=[pt(2.7,s,2.7) for s in [10,-11.6]]
frame=omni
for a,b in zip(hooks,lines):tube(0xc9b287,a,b,.036)
bake('Hydrofoil')
export('loop')
