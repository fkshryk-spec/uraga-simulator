"""Original waterside landscape in metres. See VERNY.md for survey limits.
Blender 4.5, --background --factory-startup --python scripts/verny.py
"""
import bpy
import random
from math import sin,cos,tau,atan2,hypot
from mathutils import Vector
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'assets'/'harbor'/'verny.glb'
random.seed(117)
rr=random.uniform
choice=random.choice
V,F,C=[],[],[]
mat=bpy.data.materials.new('ParkPaint')
def face(c,*points):
    F.append(tuple(range(len(V),len(V)+len(points))))
    V.extend((round(x,2),-round(z,2),round(y,2)) for x,y,z in points)
    C.append(c)
def emit(name):
    m=bpy.data.meshes.new(name)
    # Share exact endpoints and smooth only organic surfaces. Preserve hard
    # edges at the cornices and at every change of paving material.
    ids={}
    vertex=[ids.setdefault(p,len(ids)) for p in V]
    m.from_pydata(list(ids),[],[tuple(vertex[k] for k in f) for f in F])
    if name!='Park':
        shade={}
        for i,(col,poly) in enumerate(zip(C,F)):
            if not isinstance(col,tuple):continue
            m.polygons[i].use_smooth=True
            for j,k in enumerate(poly):shade.setdefault(vertex[k],[]).append(col[1][j])
        shade={k:round(sum(v)/len(v)*16)/16 for k,v in shade.items()}
        for i,(col,poly) in enumerate(zip(C,F)):
            if isinstance(col,tuple):
                C[i]=(col[0],[shade[vertex[k]] for k in poly])
    m.update()
    cols=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(m.polygons,C):
        light=.87+.13*f.normal.z-.055*f.normal.x
        mult=None
        if isinstance(c,tuple):
            c,mult=c
            light=1.
        rgb=tuple(((c>>s)&255)*light for s in (16,8,0))
        for j,i in enumerate(f.loop_indices):
            gain=mult[j] if mult else 1
            cols.data[i].color_srgb=tuple(min(255,round(c*gain))/255 for c in rgb)+(1,)
    m.materials.append(mat)
    bpy.context.collection.objects.link(bpy.data.objects.new(name,m))
    print(name,sum(len(f)-2 for f in F),'triangles')
    V.clear();F.clear();C.clear()
def rot(x,z,a,u,v):
    return x+u*cos(a)-v*sin(a),z+u*sin(a)+v*cos(a)
def lift(p,h):return (p[0],h,p[1])
# Bake footprint-scale soft shade, stone mottling and lawn tone into the
# existing paving polygons. Clipping avoids transparent shadow decals and
# depth-fighting (visible from both elevated and pedestrian views).
from math import floor,ceil
shades={}
def cast(x,z,rx,rz,density):
    for i in range(floor((x-2*rx)/8),ceil((x+2*rx)/8)):
        for j in range(floor((z-2*rz)/8),ceil((z+2*rz)/8)):
            shades.setdefault((i,j),[]).append((x,z,1/rx**2,1/rz**2,density))

def groundColor(x,z):
    noise=.044*sin(x*1.46-z*.47)*cos(z*1.05+x*.68)+.039*sin(.38*x-.29*z)+.018*cos(.37*z-.61*x)
    shadow=0
    for tx,tz,k,l,d in shades.get((floor(x/8),floor(z/8)),()):
        r=(x-tx)**2*k+(z-tz)**2*l
        shadow=max(shadow,d*max(0,1-r*.6)**1.7)
    return round(min(1.08,max(.33,1+noise-shadow))*64)/64

def clip(poly,k,limit,s):
    keep=[]
    for i,b in enumerate(poly):
        a=poly[i-1]
        da,db=(a[k]-limit)*s,(b[k]-limit)*s
        if da*db<0:
            t=da/(da-db)
            keep.append((a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])))
        if db>=0:keep.append(b)
    return keep

ground=[]
def paving(c,poly,y,step=2.1):
    xmin,xmax=min(p[0] for p in poly),max(p[0] for p in poly)
    for ix in range(floor(xmin/step),ceil(xmax/step)):
        slab=clip(clip(poly,0,ix*step,1),0,(ix+1)*step,-1)
        if not slab:continue
        for iz in range(floor(min(p[1] for p in slab)/step),ceil(max(p[1] for p in slab)/step)):
            p=clip(clip(slab,1,iz*step,1),1,(iz+1)*step,-1)
            p=list(dict.fromkeys((round(x,2),round(z,2)) for x,z in p))
            if len(p)<3:continue
            col=(c,[groundColor(x,z) for x,z in reversed(p)])
            face(col,*[(x,y,z) for x,z in reversed(p)])

leaf=random.Random(4831)
def bough(c,x,z,y,r,h,n=6):
    # Two staggered, asymmetric latitudes, branching lobes and a broad cap.
    # Radially tinted foliage keeps shade on the underside.
    offset=leaf.uniform(0,6)
    def row(t,w,a):
        pts=[]
        for u,v in ring(0,0,r*w,n,a):
            k=leaf.uniform(.81,1.19)
            pts.append((x+u*k,y+h*(t+leaf.uniform(-.16,.16)),z+v*k))
        return pts
    lo=row(-.24,.95,offset)
    hi=row(.53,.77,offset+.32)
    top=(x+r*.15,y+h*.97,z-r*.18)
    bot=(x-r*.12,y-h*.73,z+r*.21)
    for i in range(n):
        j=i-1
        w=leaf.uniform(.92,1.1)
        face((c,[.54,.69,.68]),bot,lo[j],lo[i])
        face((c,[.7,.95*w,.99*w,.75]),lo[j],hi[j],hi[i],lo[i])
        face((c,[1.1*w,1.03,.97]),top,hi[i],hi[j])

def blossom(c,x,z,y,r,h):
    # Rounded and scattered petal clusters over the green canopy.
    p=[]
    a=leaf.uniform(0,6.28)
    for i,(u,v) in enumerate(ring(0,0,r,5,a)):
        k=leaf.uniform(.79,1.14)
        p.append((x+u*k,y+leaf.uniform(-.09,.09),z+v*k))
    for i in range(5):
        face((c,[1.17,.9,1]),(x-.08,y+.43*h,z+.08),p[i],p[i-1])
        face((c,[.63,.75,.81]),(x+.09,y-.85*h,z),p[i-1],p[i])

def deck(c,pts,y):
    if y>=0 and y<.24 and c in (0xd7c6aa,grass,lawn,path,0xbfa282,0xd1b9a0,0x6c8344,0x95aa5d):
        ground.append((c,pts,y))
        return
    face(c,*(lift(p,y) for p in reversed(pts)))
def ring(x,z,r,n=12,a=0):
    return [(x+r*cos(a+i*tau/n),z+r*sin(a+i*tau/n)) for i in range(n)]
def terrace(c,pts,y,h=0,new=None):
    new=new or pts
    for i,p in enumerate(pts):
        face(c,lift(pts[i-1],y),lift(new[i-1],y+h),lift(new[i],y+h),lift(p,y))
    deck(c,new,y+h)
def plate(c,x,z,y,w,d,h=0,a=0):
    p=[rot(x,z,a,u*w*.5,v*d*.5) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]]
    if h:terrace(c,p,y,h)
    else:deck(c,p,y)
def post(c,x,z,y,d,h,n=8):
    terrace(c,ring(x,z,d*.5,n),y,h)
def rod(c,p,q,d):
    a,b=Vector(p),Vector(q)
    u=(b-a).normalized()
    v=u.cross(Vector((0,0,1)) if abs(u.z)<.86 else Vector((0,1,0))).normalized()*d*.5
    w=u.cross(v)
    for x,y in ((v,w),(w,-v),(-v,-w),(-w,v)):
        face(c,a+x+y,a-x+y,b-x+y,b+x+y)
def band(c,p,q,y,d,h=0):
    x,z=p;dx,dz=q[0]-x,q[1]-z
    plate(c,x+dx/2,z+dz/2,y,hypot(dx,dz)+.035,d,h,atan2(dz,dx))
def crown(c,x,z,y,r,h,n=7):
    pts=ring(x,z,r,n,rr(0,3.14))
    for i,p in enumerate(pts):
        face(c,(x,y+h,z),lift(p,y),lift(pts[i-1],y))
        face(c,(x,y-.58*h,z),lift(pts[i-1],y),lift(p,y))
stone,cream,iron,sea,slate=0xc5b79f,0xfff6df,0x374b51,0x255463,0x425567
grass,lawn,path=0x849b54,0x95a95e,0xe6d8bf
# East is X, South is Z. Waterline, west to east.
shore=[(0,0),(71,-4),(71,-6),(180,-7),(194,-18),(296,108),(353,130),(357,120),(364,123),(361,133),(454,166),(501,198),(510,208),(525,203),(551,254)]
edge=[(521,291),(446,238),(352,189),(281,142),(221,95),(149,49),(79,22),(0,25)]
terrace(0x958c7c,shore+edge,-4,3.94)
deck(0xd7c6aa,shore+edge,0)
deck(grass,[(4,12),(147,6),(183,9),(206,64),(145,44),(78,20),(6,23)],.03)
deck(lawn,[(304,121),(409,157),(453,171),(500,215),(516,269),(445,233),(351,184),(293,145)],.035)
for a,b in zip(edge,edge[1:]):
    band(0xac9b85,a,b,.04,2.5)
band(path,(12,13),(167,9),.06,4.2)
band(path,(304,126),(462,182),.06,5)
band(path,(362,174),(496,242),.07,4)
for x,z,r in [(185,6,10),(274,119,22),(363,183,20),(450,225,10),(527,249,16)]:
    for j,c in enumerate((0xbfa282,path,0xd1b9a0,path)):
        deck(c,ring(x,z,r*(1-j*.18),24),.08+j*.012)
basePark=V,F,C
V,F,C=[],[],[]
# Timber plank promenade, chamfered changes of direction and seaside railings.
lamps=[]
def bench(x,z,a):
    cast(x,z,2.2,1.21,.42)
    for u in (-.83,.83):
        plate(iron,*rot(x,z,a,u,0),.18,.12,.56,.43,a)
    for v in (-.19,.04,.27):
        plate(0xa56136,*rot(x,z,a,0,v),.59,2.15,.19,.08,a)
    for h in (.76,.97):
        plate(0x975434,*rot(x,z,a,0,.3),h,2.15,.085,.175,a)
    for u in (-.87,.87):
        plate(iron,*rot(x,z,a,u,.35),.6,.08,.08,.53,a)
for j,((x,z),(ex,ez)) in enumerate(zip(shore,shore[1:])):
    L=hypot(ex-x,ez-z);a=atan2(ez-z,ex-x)
    def loc(t,v):return rot(x,z,a,t,v)
    d=6 if L>14 else 3.1
    band(0x674f42,loc(0,d*.5),loc(L,d*.5),0,d,.157)
    for k in range(10):
        band(choice([0xa37c5c,0xaf8865,0xb18e6a,0xad805e]),loc(0,(k+.5)*d*.1),loc(L,(k+.5)*d*.1),.168+j*.001,d*.098)
    for y in (.47,.86,1.22):
        band(iron if y<1 else 0x906747,loc(0,.3),loc(L,.3),y,.09,.08)
    for k in range(max(1,round(L/3.6))):
        plate(iron,*loc(k*L/max(1,round(L/3.6)),.3),.17,.13,.13,1.1,a)
    for t in range(9,int(L)-4,17):
        if t%2:bench(*loc(t,4.85),a)
        xx,zz=loc(t,1.4)
        post(iron,xx,zz,.17,.43,.54,6)
        post(iron,xx,zz,.7,.155,3.91,6)
        post(iron,xx,zz,4.45,.69,.14)
        lamps.append((xx,zz))
        post(iron,xx,zz,5.2,.77,.14)
        crown(iron,xx,zz,5.34,.39,.3)
emit('Boardwalk')
for x,z in lamps:post(0xffdfa2,x,z,4.59,.54,.61)
emit('Lanterns')
# Pavilions have actual roof ridges, veranda columns, shadowed recessed windows.
def house(x,z,a,L,W,H,R,wall,roof,porch=0,hip=.02):
    cast(x+H*.57,z+H*.71,L*.92,W*1.04,.6)
    cast(x,z,L*.86,W*.81,.48)
    def pt(u,v):return rot(x,z,a,u,v)
    def block(c,u,v,y,l,w,h):
        plate(c,*pt(u,v),y,l,w,h,a)
    block(0x8e897e,0,0,.03,L+.9,W+1,.52)
    block(wall,0,0,.51,L,W,H-.51)
    block(0x686858,0,0,H-.24,L+1,W+1,.26)
    block(cream,0,0,H,L+1.2,W+1.2,.21)
    if porch:
        block(0xc2b699,0,-(W+porch)/2,.08,L+.7,porch,.46)
        block(cream,0,-(W+porch)/2,H-.35,L+1,porch+1,.55)
    front=-W*.5-porch-.66
    back=W*.5+.66; mid=(front+back)/2
    base=[lift(pt(s*(L*.5+.65),v),H+.2) for s,v in [(-1,front),(1,front),(1,back),(-1,back)]]
    ridge=[lift(pt(s*(L*.5-hip),mid),H+R) for s in (-1,1)]
    for i in range(4):
        j=(i+1)%4
        if i%2:face(roof if hip>1 else wall,base[i],ridge[0 if i==3 else 1],base[j])
        else:face(roof,base[i],ridge[i//2],ridge[1-i//2],base[j])
    rod(slate,ridge[0],ridge[1],.31)
    for i,v in enumerate(base):rod(roof,v,ridge[1 if i in (1,2) else 0],.25)
    for s in (-1,1):
        for j in range(-int(L/5),int(L/5)+1):
            t=j*2.25
            block(cream,t,s*(W*.5+.06),1,1.75,.18,H-1.67)
            block(sea,t,s*(W*.5+.16),1.19,1.51,.09,H-2.03)
            block(cream,t,s*(W*.5+.229),1.19,.09,.075,H-1.98)
            block(cream,t,s*(W*.5+.229),H-1.56,1.57,.08,.09)
            if porch and s<0:
                block(cream,t+1,-W*.5-porch,.53,.21,.22,H-.75)
                block(0xbca181,t+1,-W*.5-porch,.55,.37,.42,.45)
                block(0xc1ae8a,t+1,-W*.5-porch,H-.77,.45,.45,.41)
    for s in (-1,1):
        for j in (-1,0,1):
            block(cream,s*(L*.5+.08),j*W*.26,1,.22,1.9,H-1.58)
            block(sea,s*(L*.5+.2),j*W*.26,1.22,.09,1.7,H-2.1)
# Station side stone museum, sheltered workspace, historic villa and restaurant.
house(19,8,-.04,16,12,5.8,7.5,0xc8bba5,slate)
house(178,26,.88,14,12,4.85,3.9,cream,0x444e53,1.4,4)
house(402,182,.55,23,17,4.8,5.27,0xf8efd9,0x485866,3.1,8.9)
house(430,187,.42,15,8,4.1,3,cream,slate,1.7,3)
house(462,202,1.53,32,18.5,7.1,4.15,0xeee5ce,0x475867,2.1,7)
for x,z,a in [(402,182,.55),(462,202,1.53)]:
    for s in (-1,1):
        plate(0xe5d5ba,*rot(x,z,a,s*6,1),6,1.17,.76,3.5,a)
# Octagonal belvedere, open sides and finial.
x,z=362,182
cast(x+1.6,z+2.1,6,6,.59)
cast(x,z,5.2,5.2,.5)
post(stone,x,z,.13,8.6,.4)
post(cream,x,z,.53,7.9,.2)
for px,pz in ring(x,z,3.36,8):
    post(cream,px,pz,.73,.28,3.3)
    post(stone,px,pz,.75,.46,.42)
post(cream,x,z,3.95,8.65,.41)
crown(0x326464,x,z,4.4,4.46,2.8,8)
post(cream,x,z,6.88,.32,1)
crown(0xa67c42,x,z,7.9,.3,.37)
# Pair of small bronze busts on stone plinths at the inland side of the plaza.
for i in (-1,1):
    x,z=rot(264,130,.86,i*2,0)
    plate(stone,x,z,.12,1.54,1.6,1.84,.86)
    crown(0x456760,x,z,2.16,.68,.69)
    crown(0x456760,x,z,2.99,.34,.5)
emit('Heritage')
# Circular fountain with a middle bowl, ring of arcs and reflections.
x,z=236,71
cast(x+1,z+1,8,8,.57)
for r,c,h in [(10.49,cream,.13),(9.98,path,.16),(6.8,stone,.33),(6.39,cream,.59),(6,0x56a4a9,.62),(2.25,stone,.87),(1.4,cream,1.4),(.69,0xb09878,2.6)]:
    post(c,x,z,.10,r*2,h,24)
terrace(0xd7c8aa,ring(x,z,.59),2.6,.56,ring(x,z,2.04))
post(cream,x,z,3.13,4.25,.18,16)
for j in range(12):
    a=j*tau/12
    for i in range(5):
        def jet(k):return lift(rot(x,z,a,4.95-k*.62,0),.73+.47*k+.90*sin(k*tau/10))
        rod(0xc8eded,jet(i),jet(i+1),.094)
for i in range(4):
    a=i*tau/4
    rod(0xd4f6f8,(x,3.27,z),lift(rot(x,z,a,.49,0),4.78),.115)
blooms=[]
def rose(x,z,r):
    h=rr(.55,.85)
    cast(x+.25,z+.24,1.55,1.49,.51)
    bough(choice([0x538548,0x729337,0x7f9e51,0x528546]),x,z,h-.09,r,h*.86,5)
    blooms.append((x,z,h+r*.34,r))
a=atan2(126,102)
def f(u,v):return rot(236,71,a,u,v)
for s in (-1,1):
    for t in (-1,1):
        pts=[f(s*u,t*v) for u,v in [(4,10),(9,5),(30,5),(32,6),(32,14),(30,16),(4,16)]]
        if s*t<0:pts.reverse()
        terrace(0x6c8344,pts,.06,.13)
        deck(0x95aa5d,[f(s*u,t*v) for u,v in ([(8,11),(12,6),(30,6),(31,15),(8,15)] if s*t>0 else [(8,15),(31,15),(30,6),(12,6),(8,11)])],.21)
        for p,q in zip(pts,[*pts[1:],pts[0]]):
            band(0x536f31,p,q,.18,.49,.45)
        for u in range(10,32,2):
            for v in (6,14):rose(*f(s*u,t*v),1.15)
        for u in (13,20,27):
            pos=f(s*u,t*10)
            post(0x485a2d,*pos,.18,5,.3,10)
            for pt in ring(*pos,1.6,7):rose(*pt,.97)
            bough(0x467541,*pos,1.41,.94,1.08)
for s in (-1,1):
    for t in range(-41,42,2):
        if abs(t)>11:rose(*f(t,17.6*s),1.05)
for j,(p,q) in enumerate([((305,119),(444,169)),((302,125),(353,169)),((363,170),(381,147)),((311,145),(350,174)),((367,198),(443,228)),((387,194),(375,185)),((45,7),(157,1)),((338,136),(382,152))]):
    band(0x506e39,p,q,.16,2.99,.22)
    d=hypot(q[0]-p[0],q[1]-p[1]);a=atan2(q[1]-p[1],q[0]-p[0])
    for k in range(1,int(d),2):
        for s in (-1,1):rose(*rot(*p,a,k,s*.68),1.09)
emit('Garden')
# A few coarse clusters per bed read from a ship without alpha cutouts.
for name,colors,freq in [('RosesCore',[0xd22855,0xff8fa3,0xffce70,0xffede4],.45),
                         ('RosesSpring',[0xff97ae,0xffc9ce,0xf86288,0xfdf3db,0xf73454],1),
                         ('RosesAutumn',[0xc2123d,0xd54b3b,0xf88444,0xfaaa72],.75)]:
    for j,(x,z,h,r) in enumerate(blooms):
        if random.random()>freq:continue
        c=colors[(j//7)%len(colors)]
        for k in range(2 if name=='RosesSpring' else 1):
            blossom(c,x+rr(-.52,.52),z+rr(-.52,.52),h+rr(.035,.21),rr(.28,.5),rr(.18,.31))
    emit(name)
def tree(x,z,h):
    r=rr(.22,.4)*h
    q=rr(.23,.36)*h
    colour=choice([0x538347,0x72964a,0x78994e,0x7c9142,0x507a47,0x69853e])
    tilt=rr(-.58,.58)
    cast(x+1.46,z+1.7,r*1.28,r*1.2,.46)
    cast(x,z,1.69,1.84,.68)
    rod(0x69513f,(x,0,z),(x+tilt,h*.58,z),h*.05)
    bough(colour,x+tilt,z,h*.76,r*.84,q)
    for xx,zz in ring(x+tilt,z,r*.63,choice([4,5,6]),rr(0,2)):
        yy=h*rr(.49,.79)
        rod(0x5b4f36,(x+tilt*.53,h*.32,z),(xx,yy,zz),h*.025)
        c=choice([colour,colour,0x779747,0x658440])
        bough(c,xx,zz,yy,r*rr(.45,.73),q*rr(.52,.83))
        bough(c,xx+rr(-.6,.6),zz+rr(-.6,.6),yy+.16*h,r*rr(.31,.48),q*rr(.35,.65),5)
for p,q in zip(edge[1:],edge[2:]):
    d=hypot(q[0]-p[0],q[1]-p[1]);a=atan2(q[1]-p[1],q[0]-p[0])
    for k in range(6,int(d),8):
        tree(*rot(*p,a,k+rr(-2.2,2.2),rr(3,7.5)),rr(5.5,10))
for x,z in [(151,11),(169,12),(184,8),(196,38),(177,40),(146,29),(323,167),(447,180),(480,208),(509,226),(525,244)]:
    tree(x,z,rr(6.8,11))
emit('Trees')
V,F,C=basePark
for c,pts,y in ground:paving(c,pts,y,2.73 if y<.08 else 1.29)
emit('Park')
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
