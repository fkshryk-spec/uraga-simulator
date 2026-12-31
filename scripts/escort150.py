"""150 m escort, static silhouette and deck fittings only. Blender 4.5, metres. Forward -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/escort150.py
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
dest = Path(__file__).resolve().parents[1] / 'assets' / 'fleet'
v, faces, tint = [], [], []
steel, tyre, white, shade, glass, yellow = 0x4e6471, 0x23333c, 0xf1efe3, 0x98a8ae, 0x254756, 0xf0b23f
paint, rust, blue = 0x468caa, 0xa84c36, 0x355b78
mat = bpy.data.materials.new('Escort finish')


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


hull, house, top, deck, stripe = 0x9aaab4, 0xb7c2c7, 0xd4dcdc, 0x697e8b, 0x414f5b


# All placements, contours and equipment envelopes are artistic estimates.
# The model is one fixed mesh. There are no moving parts, sockets or effects.
L, B, D, T = 150, 16.4, 9.8, 4.8
H = D - T
hull, house, deck, top = 0x96a5ad, 0xa7b6be, 0x687a84, 0xc1cacf
black, rail, rim, port = 0x222b33, 0xb1bfc4, 0x858f95, 0x344c59


def post(c,x,y,z,r,h,n=10):
    bar(c,(x,y,z),(x,y+h,z),r*2,n)


def chamfer(x,z,w,d,r):
    a,b=w/2,d/2
    return [(x+i,z+j) for i,j in [(-a+r,-b),(-a,-b+r),(-a,b-r),(-a+r,b),
                                  (a-r,b),(a,b-r),(a,-b+r),(a-r,-b)]]


def houseform(z,y,w,d,h,roof=1,r=.55,x=0,shift=0,c=house,cap=deck):
    a=[(i,y,k) for i,k in chamfer(x,z,w,d,r)]
    b=[(i,y+h,k) for i,k in chamfer(x,z+shift,w*roof,d*roof,r)]
    for j in range(8):
        face(c,a[j-1],a[j],b[j],b[j-1])
    face(cap,*b)
    face(deck,*reversed(a))


def guard(a,b,d=2.25):
    a,b=Vector(a),Vector(b)
    count=max(1,round((b-a).length/d))
    for i in range(count):
        p=a.lerp(b,i/count)
        bar(rim,p,p+Vector((0,.97,0)),.048)
    for rise in (.49,.95):
        up=Vector((0,rise,0))
        bar(rail,a+up,b+up,.035 if rise<.6 else .058)


def dome(x,y,z,r,c=top):
    post(steel,x,y,z,r*.79,.19)
    for j in range(4):
        lo,hi=j*tau/16,(j+1)*tau/16
        ring(c,x,y+.18+sin(lo)*r,z,r*cos(lo),max(.01,r*cos(hi)),r*(sin(hi)-sin(lo)),12)


# Fine, raked bow with a pronounced shield. Actual moulded depth and draft
# establish the midship freeboard. The waterline belt follows every frame.
stations=[
 (-75,.05,7.72,4.1),(-73,.89,7.54,3.48),(-69,2.51,7.19,2.25),
 (-64,4.09,6.87,1.6),(-59,5.29,6.55,1.1),(-54,6.20,6.29,.7),
 (-47,7.08,6.01,.5),(-39,7.7,5.68,.3),(-31,8.01,5.34,.1),
 (-21,8.16,5.1,0),(-12,B/2,H,0),(10,B/2,H,0),(28,8.16,H,0),
 (41,8.05,H,0),(54,7.82,H,0),(67,7.46,H,0),(75,7.02,H,-.33)]
sections=[]
for z,w,h,r in stations:
    cross=[(-w*.94,.41,z+r),(-w,h,z),(w,h,z),(w*.94,.41,z+r),
           (w*.93,-.28,z+r),(w*.78,-3.67,z+r*1.1),(w*.42,-T,z+r*1.2),
           (-w*.42,-T,z+r*1.2),(-w*.78,-3.67,z+r*1.1),(-w*.93,-.28,z+r)]
    sections.append(cross)
for index,(a,b) in enumerate(zip(sections,sections[1:])):
    for i,c in enumerate([hull,deck,hull,black,0x994437,0x883427,0x72352f,0x883427,0x994437,black]):
        j=(i+1)%10
        face(c,a[i],b[i],b[j],a[j])
    for k in [1,2]:
        ea,eb=Vector(a[k]),Vector(b[k])
        if index<6:
            rises=[2.2,2.25,2.14,1.96,1.59,1.23,.34]
            ha=ea+Vector((0,rises[index],0))
            hb=eb+Vector((0,rises[index+1],0))
            face(house,ea,eb,hb,ha)
            face(hull,eb,ea,ha,hb)
            bar(top,ha,hb,.115)
            for u in (.2,.6):
                p=ea.lerp(eb,u)
                bar(rim,p+Vector((.4 if k==1 else -.4,0,0)),ha.lerp(hb,u),.078)
        elif index<14:
            guard(ea,eb,2.75)
        else:
            bar(rim,ea,eb,.095)
        bar(rim,ea,eb,.115)
face(hull,*sections[0])
face(hull,*reversed(sections[-1]))
for side in (-1,1):
    for z in [-24,-21,-17,-14,-11,-8,-5,-2,3,9,12,18,27,30]:
        bar(port,(side*7.99,4.25,z),(side*8.16,4.25,z),.32,8)
    for x,y,z in [(4.2,6.9,-62),(5.1,6.53,-56),(6.37,5.73,-39),(6.6,5,44),(6.3,5,67)]:
        for i in (-.37,.37):
            post(stripe,x*side,y-.18,z+i,.18,.63,8)
            post(steel,x*side,y+.41,z+i,.23,.08,8)
    bar(0x45545d,(side*2.2,6.31,-68),(side*2.55,7.45,-63.9),.20,8)
    post(rim,side*1.67,6.98,-64.3,.49,.7,8)
    post(steel,side*1.67,7.51,-64.3,.63,.24,8)
    # Deep recesses, framed vents and access panels.
    for z in [-24,-15,1,7,17,29,34,43]:
        x=side*(5.76 if z<0 else 5.65)
        box(rim,x,6.21,z,.15,2.24,1.12)
        box(steel,x+side*.09,6.98,z,.05,.5,.52)

# Deck levels and fixed decorative mounts, forward to aft.
houseform(-8.25,4.93,11.76,40.5,3.19,.969,1.14)
houseform(-19.4,8.08,10.36,17.7,3.42,.97,.8)
houseform(-34.0,5.38,9.45,11.6,2.9,.99,.86)
houseform(-45.8,5.65,9.2,11.8,.66,.97,1.22)
houseform(30.9,4.96,11.3,31.6,3.15,.995,1.1)
houseform(19.2,4.96,9.45,17.3,3.15,.988,.9)
for z,y,r in [(-58.3,6.34,2.88),(-46.25,6.18,2.68),(49.94,4.99,2.67)]:
    post(rim,0,y,z,r,.61,16)
    post(steel,0,y+.6,z,r*.86,.15,16)
post(house,0,6.99,-58.3,.93,1.9,12)
box(steel,0,8.91,-58.3,1.1,1.1,1.62)
bar(house,(0,8.92,-56.8),(0,9.72,-59.7),.66,6)
bar(top,(0,8.78,-56.11),(0,9.94,-60.8),.19)
for z,y,s in [(-46.25,6.91,-1),(49.94,5.73,1)]:
    houseform(z,y,4.7,5.35,3.27,.83,.75,shift=-s*.21,cap=rim)
    box(port,0,y+1.66,z+2.22*s,1.2,1.69,.58)
    bar(steel,(0,y+1.64,z+s*2.04),(0,y+1.86,z+s*4.13),.49,10)
    bar(house,(0,y+1.86,z+s*4.12),(0,y+2.22,z+s*7.94),.29,8)
    bar(stripe,(0,y+2.22,z+s*7.94),(0,y+2.25,z+s*8.29),.3,8)
    for a in (-1,1):
        box(rim,a*1.33,y+3.31,z-s,.86,.18,1.2)
post(steel,0,8.28,-34.09,1.61,.45)
for i in range(4):
    for j in range(2):
        x,y=(i-1.5)*1.09,9.26+j*1.04
        box(house,x,y,-34.09,1.04,1,5.05)
        box(rim,x,y,-36.66,.93,.91,.11)
        box(deck,x,y,-36.73,.77,.71,.06)
        for z in (-35.94,-34,-32.1):box(top,x,y,z,1.08,1.028,.09)

# Overhanging navigation bridge with forward sloping glazing.
houseform(-24.2,11.35,11.04,7,2.73,1.074,.75,shift=-.13)
houseform(-24.3,14.04,12.18,7.94,.21,.99,1)
for i in range(-5,6):
    x=i*.9
    box(port,x,13.1,-28.03,.812,1.12,.12)
    box(0x588090,x,13.46,-28.115,.793,.25,.07)
    box(stripe,x,13.74,-28.13,.885,.12,.29)
for s in (-1,1):
    for i in range(5):
        z=-26.1+i*1.07
        box(port,5.88*s,13.08,z,.14,1.05,.965)
        box(0x588090,5.97*s,13.45,z,.07,.23,.96)
    box(deck,s*6.68,11.52,-24.21,2.34,.28,5.92)
    box(house,s*7.79,11.98,-24.21,.13,.97,5.93)
    box(house,s*6.69,11.98,-27.13,2.18,.97,.14)
    bar(rim,(s*4.4,8,-24.2),(s*7.55,11.46,-24.2),.21)
    post(house,s*7.21,11.62,-26.19,.28,1.24)
    bar(steel,(s*5,14.1,-26),(s*5,20.55,-25.55),.085)
    for i in range(7):
        z=-26.2+i*2.35
        box(steel,5.16*s,10.23,z,.12,.57,.91)
    guard((s*5.7,8.11,-26),(s*5.7,8.11,-10))
    box(rim,s*5.39,8.88,-23,.41,.73,.62)
    post(0x308e7b if s>0 else 0xc6544c,s*5.37,9.2,-23,.21,.33)

# Elevated bridge roof dishes and open lattice mast, fixed silhouette.
def dish(z,y,d):
    post(rim,0,y,z,1,1.25)
    box(steel,0,y+1.32,z,1.13,1.13,1)
    bar(house,(0,y+1.48,z),(0,y+1.82,z+.56*d),2.22,12)
    bar(rail,(0,y+1.85,z+.55*d),(0,y+1.93,z+.7*d),2.77,12)
    for side in (-1,1):
        bar(deck,(side*1.19,y+1.95,z+.7*d),(0,y+2.33,z+1.8*d),.058)
    bar(steel,(0,y+2.33,z+1.74*d),(0,y+2.42,z+2.1*d),.13,6)

dish(-25.5,14.25,-1)
houseform(-21.97,14.24,4.7,3.23,1.97,.9,.36)
dish(-21.97,16.21,-1)
def mast(z,base,height,size):
    def p(q,s,k):
        return (s*size*(1-.79*q),base+height*q,z+k*size*.76*(1-.79*q)+.9*q)
    for s in (-1,1):
        for k in (-1,1):
            bar(rim,p(0,s,k),p(1,s,k),.2)
            for step in range(6):
                a,b=step/6,(step+1)/6
                bar(rail,p(a,s,k),p(b,-s,k),.086)
                bar(rail,p(a,s,k),p(b,s,-k),.086)
    for step in range(1,7):
        f=step/6
        box(rim,0,base+height*f,z+f*.9,size*(2.34-1.4*f),.17,size*(2.04-1.13*f))
    for f,w in [(.34,4.5),(.56,4.2),(.79,3.12)]:
        y=base+height*f
        box(house,0,y,z+f*.9,w*2,.23,1.31)
        for s in (-1,1):
            bar(rim,(s*.5,y-2,z+.9*f),(s*w,y,z+.9*f),.142)
            post(rim,w*s,y,z+.9*f,.074,1.14,6)
    post(deck,0,base+height,z+.9,.14,3.7)
    return base+height
apex=mast(-15.3,11.46,19.84,2.64)
box(steel,0,apex+1.66,-14.34,4.99,3.45,.68)
box(black,0,apex+1.66,-14.71,4.81,3.22,.10)
for i in range(-4,5):
    box(deck,i*.51,apex+1.69,-14.79,.039,3.1,.06)
box(rim,0,apex-.09,-14.36,5.2,.16,1.27)
for i in [-1,1]:
    post(rim,i*1.89,apex-.1,-13.8,.055,5.8,6)
box(rail,0,25.48,-17.13,4.61,.39,.45)
bar(rim,(0,23.89,-14.4),(0,25.47,-17.16),.34)

# Broad single funnel, dark cap and vent panels. No insignia.
houseform(2.1,8.09,9.94,12.6,3.26,.89,1)
houseform(2.7,11.32,7.47,9.41,6.31,.92,1.1,shift=1.85)
houseform(4.43,17.54,7.02,8.8,1.53,.98,1,shift=.41,c=black,cap=black)
for side in [-1,1]:
    for z in (3.03,6.65):post(0x1a2225,side*1.58,18.97,z,1.35,.24)
    for z in (-.68,4.59):
        box(port,side*4.84,9.93,z,.07,1.87,3.2)
        for j in range(6):box(rim,side*4.9,9.24+j*.28,z,.1,.1,3.12)
    # Davit and utility cutter.
    x=side*6.43
    for z in (-7.65,-2.76):
        bar(house,(x-side*.88,6.47,z),(x-side*.88,10.81,z),.21)
        bar(house,(x-side*.88,10.78,z),(x+side*.49,11.25,z),.18)
        bar(steel,(x,8.67,z),(x,11.05,z),.051)
    houseform(-5.12,8.1,1.95,7.41,.88,1.05,.69,x=x,c=steel)
    houseform(-4.64,9,1.5,1.82,.9,.93,.22,x=x,c=top)
    box(glass,x+side*.77,9.46,-4.71,.05,.41,1.25)
    # Fixed triple tubes per beam.
    post(rim,side*6.79,5.04,12.76,.91,.55)
    for y,z in ((5.86,12.55),(5.86,13.04),(6.28,12.79)):
        bar(steel,(side*5.14,y,z),(side*7.98,y,z),.46,8)
        bar(house,(side*7.81,y,z),(side*8.10,y,z),.49,8)
        bar(black,(side*8.09,y,z),(side*8.14,y,z),.34,8)
    # Twin banks of fixed cylindrical canisters.
    box(deck,side*2.3,8.3,11.91,4.28,.51,4.89)
    for i in range(4):
        z=10.32+i*1.11
        a,b=Vector((side*.57,9.15,z)),Vector((side*4.88,11.67,z))
        bar(rim,a,b,.95,10)
        for f in (.15,.38,.78,.96):
            bar(rail,a.lerp(b,f),a.lerp(b,f+.029),1,10)
        bar(stripe,a.lerp(b,.998),b,.82,10)

# Raised aft house, lattice aftermast, paired white close-in housings.
houseform(29.1,8.09,8.29,24.41,3.17,.98,.66)
houseform(24.6,11.22,6.2,9.66,2.15,.91,.79)
y=mast(23.51,13.29,10.63,1.81)
box(rim,0,y+.48,24.4,4.29,.53,.76)
for side in (-1,1):
    dome(side*2.52,11.25,32.8,1.56)
    for i in range(6):
        box(steel,side*4.12,10.1,22+i*2.39,.11,.62,.94)
    for z in (26,29,34,39):
        bar(rim,(side*4.22,8.1,z),(side*4.84,14.92,z+.56),.068)
    x=side*5.51
    box(deck,x,9.84,37.24,3.91,.41,5.12)
    for z in (35.6,38.7):bar(rim,(side*4.7,8.1,z),(side*7.1,9.82,z),.2)
    post(steel,x,10,37.2,1.13,.61)
    box(house,x,11.27,37.21,1.28,1.55,1.64)
    post(white,x,11.87,37.22,.57,1.58)
    dome(x,13.29,37.22,.58,white)
    bar(black,(x,11.1,37.4),(x+side*1.81,11.35,39.12),.23,8)
    guard((side*5.38,8.11,16.5),(side*5.38,8.11,34.1))
    for z in (18.05,19.85,41.6,43.42):
        bar(top,(side*5.85,6.93,z-.73),(side*5.85,6.93,z+.73),.93,10)
        box(rim,side*5.85,6.32,z,.73,.49,1.35)
dish(39.11,11.26,1)

# Clear helicopter landing area, no hangar, restrained perimeter markings.
for i in range(40):
    def circle(j):return (5.59*cos(j*tau/40),H+.056,63.5+5.59*sin(j*tau/40))
    bar(white,circle(i),circle(i+1),.156)
for side in [-1,1]:
    box(white,side*1.24,5.043,63.5,.32,.04,3.58)
    box(white,side*6.2,5.043,63.22,.13,.04,19.38)
    for i in range(6):box(white,side*3.4,5.03,70.7+i*.51,.64,.04,.19)
box(white,0,5.041,63.5,2.45,.03,.36)
box(white,0,5.049,72.9,12.38,.05,.13)
box(white,0,5.049,53.54,12.38,.05,.13)
for x in [-5.6,-4.91,4.91,5.6]:
    post(stripe,x,5,73.85,.18,.48)
    post(rail,x,5.47,73.85,.2,.08)
# Keep the outside edges of the rails within the nominal silhouette.
v[:]=[(max(-B/2,min(B/2,x)),max(-L/2,min(L/2,y)),z) for x,y,z in v]
# Bow height ratio ~33 / 113 from NARA 6476240. Fore/aft placement,
# letter spacing and transom lettering are visual estimates.
def bow_paint(side, u, y, offset):
    z = -58.5 - side*u
    # Intersect the topside at the painted height, including the bow rake.
    edge = []
    for station, width, height, rake in stations[3:6]:
        t = (height-y)/(height-.41)
        edge.append((station+t*rake,width*(1-.06*t)))
    for (a,w),(b,q) in zip(edge,edge[1:]):
        if a <= z <= b:
            return side*(w+(q-w)*(z-a)/(b-a)+offset),y,z
    raise ValueError('paint outside bow')

one = [(-.26,.69),(-.02,.96),(.22,.96),(.22,-.96),(-.26,-.96)]
seven = [[(-.87,.96),(.87,.96),(.87,.60),(-.87,.60)],
         [(.37,.60),(.87,.60),(-.37,-.96),(-.87,-.96)]]
for side in [-1,1]:
    for color,dx,dy,lift in [(0x303841,.095,-.08,.036),(0xffffff,0,0,.056)]:
        for center,parts in [(-1.69,[one]),(0,seven),(1.69,[one])]:
            for shape in parts:
                face(color,*(bow_paint(side,center+dx+u,3.63+dy+y,lift) for u,y in reversed(shape)))

# Bake contours into the mesh, no font dependency at runtime.
font=bpy.data.fonts.load('C:/Windows/Fonts/msgothic.ttc')
for i,letter in enumerate('はたかぜ'):
    curve=bpy.data.curves.new('paint','FONT')
    curve.body=letter
    curve.align_x=curve.align_y='CENTER'
    curve.size=.86
    curve.font=font
    curve.resolution_u=3
    text=bpy.data.objects.new('paint',curve)
    bpy.context.collection.objects.link(text)
    bpy.context.view_layer.update()
    letters=text.to_mesh()
    letters.calc_loop_triangles()
    for tri in letters.loop_triangles:
        face(0xffffff,*(((i-1.5)*.90+letters.vertices[j].co.x,2.05+letters.vertices[j].co.y,75.015)
                        for j in tri.vertices))
    text.to_mesh_clear()
    bpy.data.objects.remove(text,do_unlink=True)
emit('escort150')
bpy.ops.export_scene.gltf(filepath=str(dest/'escort150.glb'),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
