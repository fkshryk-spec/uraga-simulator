"""Blender 4.5.9 -b --factory-startup --python-exit-code 1 -P scripts/ryukyu.py.
All seven scenes are independent local ENU frames centred at the terminal.
Layout and shapes are schematic. No pictures, map textures or trademarks.
"""
import bpy,json
from math import sin,cos,radians,pi,hypot,atan2,ceil
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
folder=root/'assets'/'ryukyu'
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
    obj['foot']=[frame[0],-frame[1]]
    V.clear();F.clear();C.clear()
    print('model',name,'faces',len(mesh.polygons))
def export(name):
    bpy.ops.export_scene.gltf(filepath=str(folder/(name+'.glb')),export_format='GLB',
        use_selection=True,export_yup=True,export_texcoords=False,export_normals=False,
        export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    bpy.ops.object.select_all(action='DESELECT')

white=0xeceae1
rim=0xb6c8cc
shade=0x526976
dark=0x263744
teal=0x147586
glass=0x2a5b6e
yellow=0xe6aa4e
roofs=[0x718595,0x77958e,0xa96444,0x577985,0xc47652]
containers=[0x335b79,0xb7c9c0,0xc27b3e,0x6f8f8c,0xad5031,0xdad4c3]

def pitched(w,d,h,rise,col):
    for s in [-1,1]:
        face(col,(-w/2,0,h+rise),(w/2,0,h+rise),(w/2,s*d/2,h),(-w/2,s*d/2,h))
        box(rim,0,s*d/2,h,w,.14,.23)
        face(white,(s*w/2,-d/2,h),(s*w/2,d/2,h),(s*w/2,0,h+rise))

def hall(w,d,h,i):
    # Variants for the small waiting shelters, island terminals, and larger
    # urban passenger buildings. Low-glare glaze and deep eaves face the quay.
    base=[0xeee4cc,0xe2e5de,0xe6e2cc,0xe0ded3,0xd7ccab,0xe1dad4,0xc3cdcf][i]
    edge=[0x235675,0x158886,0x387c92,0x629481,0xa8583d,0x198ca2,0x696b87][i]
    box(base,0,0,h/2-1,w,d,h+2)
    box(edge,0,0,1.08,w+.15,d+.12,.82)
    box(rim,0,0,h-.18,w+.44,d+.43,.35)
    floors=1 if h<8 else 2 if h<13 else 3
    N=max(4,round(w/4.14))
    for s in [-1,1]:
        for f in range(floors):
            z=1.7+f*(h-1.2)/floors
            box(glass,0,s*(d*.5+.09),z,w-1.68,.17,2.25)
            for k in range(1,N):
                box(white,(k/N-.5)*w,s*(d*.5+.2),z,.28,.26,2.67)
            if f:
                box(white,0,s*(d*.5+.56),z-1.2,w+1.1,1.47,.26)
                box(edge,0,s*(d*.5+1.21),z-1.1,w+1.2,.19,.21)
            box(glass,s*(w/2+.1),0,z,.17,d-3.65,1.62)
            for k in range(-2,3):
                box(base,s*(w/2+.22),k*d*.14,z,.26,.5,1.87)
        box(white,0,s*(d*.5+1.77),3.58,w*.87,4.31,.37)
        box(edge,0,s*(d*.5+3.92),3.56,w*.87,.15,.44)
        for k in range(9):
            x=w*(k-4)/9.65
            cyl(white,x,s*(d*.5+3.48),-.6,.166,4.08,6)
    if i in [2,3,4,5]:
        # Shallow roof with overhanging eaves.
        pitched(w+2.6,d+2.36,h+.09,min(3.71,d*.11),edge if i!=2 else roofs[2])
        if i==5:
            for j in [-1,1]:
                box(white,w*j*.32,0,h+1.97,7.8,7.8,4.12)
                pitched_tower(w*j*.32,h+4.05)
    elif i in [0,1]:
        # Long skylight crossing the waiting room, flanked by service pods.
        box(white,0,0,h+.27,w*.94,d*.76,.56)
        for j in range(-4,4):
            def ptroof(k):
                a=k*pi/12
                return d*.29*sin(a),h+.63+(cos(a)-.5)*d*.19
            left,right=ptroof(j),ptroof(j+1)
            face(0x7babb3 if j%3==1 else 0x90b3bf,(-w*.34,*left),(w*.34,*left),(w*.34,*right),(-w*.34,*right))
        for s in [-1,1]:
            box(rim,s*w*.39,0,h+1.44,5.23,9.82,2.68)
            for q in range(-1,2):cyl(shade,s*w*.39,q*2.64,h+2.78,1.13,.26)
    else:
        for side in [-1,1]:
            box(white,side*w*.37,0,h+.71,w*.18,d*.75,1.51)
        box(edge,0,0,h+.09,w+1.3,d+1.3,.43)
        box(white,0,0,h+.99,w*.44,d*.55,1.64)
    # A few warm windows in the upper floor, visible after dark.
    for k in range(2,N,3):
        for s in [-1,1]:
            box(0xefd095,(k/N-.5)*w+1.6,s*(d*.5+.21),1.7+(floors-1)*(h-1.2)/floors,2.42,.06,1.99)

def pitched_tower(x,h):
    ring=[(x+4.75*a,4.75*b,h) for a,b in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    for q in range(4):face(roofs[2],ring[q-1],ring[q],(x,0,h+2.83))

def shed(w,d,h,n):
    color=[0xc1ccca,0xe0dcca,0xe2dbd1,0xb2bab2][n%4]
    box(color,0,0,h/2-1.35,w,d,h+2.71)
    pitched(w+.7,d+.71,h,min(3,d*.107),roofs[n%5])
    for s in [-1,1]:
        box(glass,0,s*d*.5,h-1.33,w*.91,.16,.73)
        for i in range(max(1,int(w/12))):
            x=(i+.5)*w/max(1,int(w/12))-w*.5
            box(shade,x,s*d*.5,2.25,6.38,.19,4.5)
            box(rim,x,s*(d*.5+.63),4.68,7.48,1.56,.29)

def tank(w,d,h):
    r=min(w,d)*.5
    cyl(0xd9dedb,0,0,-1.3,r,h+1.3,16)
    for f in [.18,.96]:
        cyl(0x939d9e,0,0,h*f,r+.12,.33,16)
    tube(0x97a5a5,(0,0,h),(0,0,h+.15*r),r,16,.43)
    for x in [-.45,.45]:cyl(yellow,x,r,-.3,.058,h+1.47,5)

def workyard(l,i):
    # x along berth, negative Y towards water. Static fenders on the quay.
    box(0x8d9598,0,6,-1.52,l,12,3.04)
    box(0x657778,0,.04,-1.69,l,.32,.99)
    box(0xb8b6aa,0,5.8,.055,l+.09,11.68,.14)
    for a in [-.46,-.2,.2,.46]:
        box(white,a*l,6,.15,.14,10.8,.04)
    count=ceil(l/13)
    for j in range(count):
        x=l*((j+.5)/count-.5)
        box(0x272e32,x,-.29,-.88,2.24,.69,1.81)
        box(0x303f48,x,-.72,-.9,2.4,.24,1.97)
        box(yellow,x,1.07,.25,.86,.84,.29)
        cyl(0x263d42,x,1.06,.39,.29,.53,8)
        cyl(yellow,x,1.06,.92,.36,.14,8)
        for k in range(3):
            box(yellow if k!=1 else dark,x+(k-1)*.84,.27,.18,.84,.45,.1)
    for side in [-1,1]:
        for j in range(3):
            x=l*(side*.414)+j*4.3
            a=2.16 if (i+j)%3 else 3.28
            box(containers[(i+j*3+side)%6],x,8.23,.16+a*.5,3.7,2.7,a)
            for y in [6.84,9.63]:
                for k in range(8):
                    box(containers[(i+j*3+side)%6],x-1.54+k*.44,y,.2+a*.5,.12,.13,a-.25)
        for j in [.19,.473]:
            x=l*j*side
            tube(shade,(x,10,.05),(x,10,15),.21,8,.11)
            box(rim,x,10,15,3.2,1.12,.38)
            box(0xffdf99,x,9.5,15.18,2.7,.26,.65)
    # Quayside handling vehicles, with a raised boom and suspended hook.
    x=-l*.31
    box(0x41646b,x,7,1.35,6.8,3.25,1.65)
    for k in [-2.42,2.42]:
        tube(dark,(x+k,5.2,.94),(x+k,8.8,.94),.86,8)
    cyl(yellow,x,7,2.16,1.6,1.74)
    box(0xdd9644,x-.56,7,4,3.61,2.82,2.05)
    box(glass,x-.56,7,4.54,3.63,2.84,.87)
    H=[18,15,12,11,8,11,17][i]
    tube(yellow,(x,7,4.9),(x+12,6,H),.59,6,.33)
    tube(dark,(x+12,6,H),(x+12,6,H-4.65),.06)
    cyl(0xe7ab43,x+12,6,H-5,.29,.55,6)

def build(site,i):
    global frame
    bpy.ops.wm.read_factory_settings(use_empty=True)
    key=site['key']
    lon,lat=site['terminal']
    def p(k):
        a,b=site[k]
        return ((a-lon)*111320*cos(radians(32)),(b-lat)*110950)
    (a,b),(c,d),(u,v)=p('a'),p('b'),p('sea')
    r=atan2(d-b,c-a)
    if (u-a)*(-sin(r))+(v-b)*cos(r)>0:r+=pi
    L=hypot(a-c,b-d)
    frame=((a+c)/2,(b+d)/2,0,r)
    workyard(L,i)
    bake('Quay')
    if key=='naze':
        # Approximate sky-deck and approach to the new No. 2 berth.
        frame=(-6,-47,0,pi*.5)
        box(rim,0,-47,7,93,4.71,.86)
        box(glass,0,-47,8.48,92.91,4.22,2.24)
        box(white,0,-47,9.7,93.34,4.54,.26)
        for x in range(-44,45,8):
            box(white,x,-47,8.39,.34,4.39,2.57)
            box(white,x,-47,3,.81,1.25,7.47)
        # Terminal to the west, boarding bridge to the east.
        for x,y,l in [(-5,-34.75,24.5),(-34,-64,34)]:
            box(glass,x,y,8.37,4.87,l,2.62)
            box(white,x,y,9.73,5.35,l+.2,.3)
            box(white,x,y,6.87,5.34,l+.2,.44)
        bake('Walk')
    items=list(site['buildings'])
    if not any(g[-1]=='candidate' for g in items):
        items.insert(0,[0,0,44,19,146,8.54,'candidate'])
    for n,(x,y,w,d,angle,h,kind) in enumerate(items):
        r=radians(angle)
        if n==0:
            w,d,h=[(68,31,13.9),(70,29,11.43),(56,20,9.62),(44,19,8.54),(24,19,5.84),(63,29,9.7),(90,28,10.27)][i]
            if key=='yoron':r=radians(135)
            if key in ('kagoshima','yoron'):x=y=0
            frame=(x,y,0,r)
            hall(w,d,h,i)
            bake('Terminal')
        else:
            frame=(x,y,0,r)
            if kind=='tank':tank(w,d,h)
            else:shed(w,d,h,n)
            bake(('Tank' if kind=='tank' else 'Store')+str(n))
    export(key)
for i,site in enumerate(json.loads((folder/'ports.json').read_bytes())):build(site,i)
