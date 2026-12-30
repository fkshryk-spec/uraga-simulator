"""Original generic mooring equipment for Blender 4.5, in metres.
Run blender -b --factory-startup -t 1 --python-exit-code 1 -P scripts/berth_fittings.py.
Y up, outboard toward +Z, an apron runs along X. No imagery or external materials.
"""
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
target=Path(__file__).resolve().parents[1]/"assets"/"crew"/"fittings.glb"
target.parent.mkdir(exist_ok=True,parents=True)
vertices,faces,tints=[],[],[]
def poly(col,*coords):
    faces.append(tuple(range(len(vertices),len(vertices)+len(coords))))
    vertices.extend((x,-z,y) for x,y,z in coords)
    tints.append(col)

def section(col,a,b,w,d=None,n=4,second=None):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    i=axis.cross(Vector((0,0,1)) if abs(axis.y)>.01 else Vector((0,1,0))).normalized()
    j=axis.cross(i)
    ring=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(tau*k/n),sin(tau*k/n)) for k in range(n)]
    points=[i*(x*w/2)+j*(y*(d or w)/2) for x,y in ring]
    start=[a+p for p in points]
    end=[b+p*(second/w if second!=None else 1.) for p in points]
    poly(col,*reversed(start))
    poly(col,*end)
    for k in range(n):poly(col,start[k-1],start[k],end[k],end[k-1])

def block(col,x,y,z,w,h,d):
    section(col,(x,y-h/2,z),(x,y+h/2,z),w,d)

def pin(col,x,y,z,d,h,n=8):
    section(col,(x,y,z),(x,y+h,z),d,n=n)

def profile(rows,n):
    # Faces share their ring stations. No interior caps between adjacent steps.
    def loop(y,d):
        return [(d/2*cos(tau*i/n),y,-d/2*sin(tau*i/n)) for i in range(n)]
    for j,(y,d,c) in enumerate(rows):
        top=loop(y,d)
        if j==0:poly(c,*reversed(top))
        else:
            for k in range(n):poly(c,base[k-1],base[k],top[k],top[k-1])
        base=top
    poly(c,*top)

material=bpy.data.materials.new("Dock paint")
def emit(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for face,col in zip(mesh.polygons,tints):
        f=.93+.07*face.normal.z
        rgb=tuple(((col>>s)&255)*f/255 for s in (16,8,0))+(1,)
        for j in face.loop_indices:attr.data[j].color_srgb=rgb
    obj=bpy.data.objects.new(name,mesh)
    mesh.materials.append(material)
    bpy.context.collection.objects.link(obj)
    print(name,sum(len(f)-2 for f in faces),'triangles')
    vertices.clear();faces.clear();tints.clear()

ink,steel,edge,bolt=0x242E36,0x42535F,0x748088,0x9B9C8A
rubber,dark,strip=0x283137,0x161F28,0x344049
yellow,orange,ivory=0xF4B236,0xBE7724,0xF1EAD1
stone,salt,dirt,algae=0x99958B,0xB9B6A8,0x6D716E,0x48564D
sides=(-1,1)

# The collar clears a 44 mm eye at 0.42 m above the coping.
block(ink,0,.031,0,.92,.062,.86)
block(steel,0,.094,0,.88,.067,.83)
profile([(.11,.65,ink),(.17,.62,steel),(.227,.462,ink),(.573,.454,0x293139),
         (.636,.492,ink),(.671,.636,orange),(.72,.703,yellow),(.799,.703,yellow),
         (.838,.647,0xE7A542),(.847,.51,0xFFC54C)],16)
for s in sides:
    for f in sides:
        x,z=s*.338,f*.307
        pin(ink,x,.126,z,.126,.017)
        pin(bolt,x,.143,z,.086,.052,6)
emit('ShorePost')

# Unit compact berth face for small piers. Origin at centre.
block(steel,0,0,-.425,1,1,.15)
block(rubber,0,0,-.17,.724,.865,.42)
block(ink,0,0,.171,.98,.97,.288)
for i in (-1,0,1):
    block(dark,i*.31,0,.403,.266,.893,.194)
    for s in sides:section(edge,(i*.31,s*.356,.491),(i*.31,s*.356,.5),.048,n=6)
block(orange,0,.459,.325,.924,.041,.02)
emit('PierPad')

# Cell fender. The visible strips agree with the existing hull-gap solver.
section(ink,(0,0,-.04),(0,0,.15),2.12,n=16)
section(rubber,(0,0,.15),(0,0,.585),1.76,n=16,second=1.29)
block(steel,0,0,.65,2.18,3.36,.21)
for x in (-.68,0,.68):
    block(dark,x,0,.8,.57,3.02,.11)
    for y in (-1.22,1.22):
        section(edge,(x,y,.848),(x,y,.855),.062,n=6)
for s in sides:
    block(yellow,s*.97,1.48,.765,.105,.328,.035)
    section(edge,(s*.89,1.65,.39),(s*1.12,1.76,0),.081,n=6)
emit('CellFender')

# V-shaped legs, replaceable head panel, straps and a recessed yellow crown.
for s in sides:
    block(steel,s*.614,0,.07,.43,3.12,.14)
    section(rubber,(s*.61,0,.08),(s*.22,0,.712),.285,3.14)
block(ink,0,0,.677,.93,3.14,.096)
block(dark,0,0,.805,.84,3.14,.17)
block(yellow,0,1.414,.802,.91,.16,.173)
for s in sides:
    for f in sides:section(steel,(s*.32,f*1.208,.869),(s*.32,f*1.208,.89),.058,n=6)
emit('ArchFender')

# Horizontal hollow rubber cylinder, open ends, two suspension lines.
for j in range(16):
    q=tau*j/16
    def point(x,r,i):return (x,r*cos(q+i*tau/16),.44+r*sin(q+i*tau/16))
    for a,b,r,c in ((-1.225,1.225,.47,rubber),(1.225,-1.225,.20,dark)):
        poly(c,point(a,r,0),point(a,r,1),point(b,r,1),point(b,r,0))
    for s in sides:
        x=s*1.225
        poly(strip,point(x,.2,0),point(x,.47,0),point(x,.47,s),point(x,.2,s))
section(steel,(-1.36,0,.44),(1.36,0,.44),.08,n=6)
for s in sides:
    section(edge,(s*1.32,0,.44),(s*1.11,1.52,.043),.052,n=6)
    block(bolt,s*1.11,1.52,.04,.26,.22,.08)
emit('RollFender')

# Vertical, diameter 1, axial extent 1. Used at floating and raft berths.
profile([(-.50,.105,steel),(-.466,.235,orange),(-.441,.261,ink),(-.408,.602,strip),
         (-.366,.832,rubber),(-.292,.922,rubber),(-.287,1,strip),(-.244,1,strip),(-.239,.932,ink),
         (-.012,.932,rubber),(.012,.936,strip),(.239,.932,rubber),(.244,1,ink),(.287,1,strip),
         (.292,.922,strip),(.366,.832,rubber),(.408,.602,rubber),(.441,.261,strip),(.466,.235,ink),(.50,.105,orange)],16)
for j in range(8):
    t=tau*j/8
    x,z=.46*sin(t),.46*cos(t)
    section(strip,(x,-.367,z),(x,.367,z),.039,n=5)
emit('AirFender')

# Line in local +Y, origin at the midpoint, diameter 1.
tones=(0xFBDE9D,0xDDC795,0xB7996C,0xEDD6AC)
for k in range(4):
    for i in range(12):
        def p(u,v):return (.5*cos(u*tau/12),v/4-.5,.5*sin(u*tau/12))
        poly(tones[(i-k)%4],p(i,k),p(i+1,k+1),p(i+1,k))
        poly(tones[(i-k-1)%4],p(i,k),p(i,k+1),p(i+1,k+1))
emit('BerthWarp')

# Safety ladder. Top lip coincides with the apron plane.
for x in (-.37,.37):
    block(yellow,x,-1.86,.234,.07,3.88,.082)
    for y in (-.16,-1.84,-3.66):block(steel,x,y,.112,.128,.084,.28)
for i in range(12):block(yellow,0,-.139-i*.31,.23,.72,.042,.067)
emit('PierLadder')

# 12 m coping model; exposed face at z=0, ground on negative Z.
block(stone,0,-.76,-1.57,12,1.296,3.14)
block(salt,0,-.056,-1.57,12,.112,3.14)
block(edge,0,-.18,-.013,12,.116,.039)
block(yellow,0,.002,-.196,11.84,.004,.113)
for x in (-5.973,0):
    block(dirt,x,-.69,.001,.032,1.38,.003)
    block(dirt,x,.0015,-1.57,.034,.003,3.14)
for x in (-4.1,-1.33,1.27,4.18):block(ink,x,-.438,.005,.216,.09,.018)
emit('EdgeCap')

# The top surface of a full pier sits at y=0, landward is +Z.
block(dirt,0,-2.64,34,24,4.72,67.89)
block(stone,0,-.16,34,24,.32,68)
block(salt,0,-.31,.11,24,.61,.29)
block(algae,0,-3.22,.025,24,1.04,.08)
block(yellow,0,.004,1.62,23.96,.008,.145)
for j in range(4):
    x=j*6-11.978
    block(ink,x,-2.58,-.015,.044,4.74,.06)
    block(dirt,x,.004,34,.042,.008,68)
    block(ink,x+2.7,-.76,-.024,.26,.136,.08)
    block(ivory,x+2.7,.008,7,.13,.016,5.2)
for z in (10,19,40,58):block(dirt,0,.004,z,24,.008,.04)
emit('ApronSection')

# Floating barge, 12 x 32 m, freeboard 2.45 m.
block(steel,0,-1.846,0,12,3.69,32)
block(0x77403A,0,-3.53,0,12,1.42,32.04)
block(stone,0,-.092,0,12,.184,32.09)
block(yellow,0,-.3,-16.031,12,.168,.07)
for x in (-5.52,-1.83,1.83,5.52):
    block(ink,x,-1.346,-16.012,.432,.185,.037)
    block(edge,x,-.926,-16.021,.83,.074,.062)
    block(dirt,x,.002,0,.036,.004,32)
emit('PontoonSection')

bpy.ops.export_scene.gltf(filepath=str(target),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
