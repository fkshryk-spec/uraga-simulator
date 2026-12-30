"""Unbranded support vessels, generic silhouettes. Blender 4.5, metres. Forward -Z.
blender --background --factory-startup --python-exit-code 1 --python scripts/alongside_models.py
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


hull, house, top, deck, stripe = 0x9aaab4, 0xb7c2c7, 0xd4dcdc, 0x697e8b, 0x414f5b

def build(key,L,B,H):
    small=key=='msc'
    tender=key=='mst'
    W=B/2
    sections=[(-.5,.012,1.28),(-.46,.31,1.22),(-.38,.703,1.10),(-.31,.89,1.02),
            (-.245,1,1),(.32,1,1),(.447,.96,1),(.50,.86,1)]
    def cross(f,beam,h):
        r=W*beam
        return [(x,y,f*L) for x,y in [(-r,.39),(-r,H*h),(r,H*h),(r,.39),
            (.995*r,-.05),(.88*r,-1.15),(-.88*r,-1.15),(-.995*r,-.05)]]
    sections=[cross(*s) for s in sections]
    for a,b in zip(sections,sections[1:]):
        for i,c in enumerate((hull,deck,hull,stripe,0x954839,0x71433a,0x954839,stripe)):
            j=(i+1)%8
            face(c,a[i],b[i],b[j],a[j])
        for i in (1,2):bar(top,a[i],b[i],.1)
    face(hull,*sections[0])
    face(hull,*reversed(sections[-1]))
    for side in (-1,1):
        for a,b in zip(sections,sections[1:]):
            ea=a[1 if side<0 else 2]
            eb=b[1 if side<0 else 2]
            # Two lifelines and stanchions, following the actual sheer.
            count=max(1,round(abs(ea[2]-eb[2])/3.8))
            for i in range(count):
                p=Vector(ea).lerp(Vector(eb),i/count)
                bar(shade,p,p+Vector((0,.94,0)),.051)
            for rise in (.48,.92):
                v=Vector((0,rise,0))
                bar(top,Vector(ea)+v,Vector(eb)+v,.045)
        for f in (-.325,.33):
            for t in (-.31,.31):
                x,z=side*(W*.81-.28),L*f+t
                bar(stripe,(x,H,z),(x,H+.48,z),.24,8)
                box(steel,x,H+.47,z,.34,.08,.34)
        for n in range(10):
            box(stripe,side*(W-.021),H-.75,L*(n*.044-.234),.055,.32,.43)

    def room(z,w,d,y,height,windows=True):
        box(house,0,y+height*.5,z,w,height,d)
        box(steel,0,y+height-.21,z,w+.18,.14,d+.2)
        box(top,0,y+height,z,w+.41,.16,d+.47)
        for side in (-1,1):
            for i in range(round(d/2)-1):
                z1=z-d/2+1.1+i*2
                if windows:
                    box(steel,side*(w/2+.015),y+.66*height,z1,.055,.96,1.21)
                    box(glass,side*(w/2+.054),y+.663*height,z1,.048,.78,1.05)
                else:
                    box(shade,side*w/2,y+.5*height,z1,.11,height*.9,.13)
            box(shade,side*(w/2+.023),y+1,z+d/2-1,.075,2.05,1)
            box(steel,side*(w/2+.069),y+1.49,z+d/2-1,.041,.4,.38)
        return y+height
    bridge=-.204*L
    y=room(-L*.072,.74*B,L*.328,H,2.8)
    if not small:y=room(-L*.155,.63*B,L*.147,y,2.65)
    y=room(bridge,B*.86,5.7,y,2.62)
    n=int(B*.70)
    for i in range(n):
        x=(i+.5-n/2)*B*.78/n
        box(glass,x,y-1.05,bridge-2.87,B*.69/n,1.21,.13)
        box(0x41677a,x,y-.63,bridge-2.94,B*.69/n,.31,.051)
    for side in (-1,1):
        box(deck,side*B*.434,y-2.66,bridge,B*.116,.25,6.8)
        box(shade,side*B*.486,y-2.18,bridge,.11,.9,6.7)
        bar(top,(side*.31*B,y,bridge),(side*.31*B,y+4.4,bridge),.072)
    z=-.103*L
    apex=y+(8.5 if small else 18)
    for side in (-1,1):
        for q in (-1,1):
            bar(shade,(side*B*.11,y-3,z+q*B*.095),(side*.24,apex-1,z+q*.24),.24)
    for f in range(4):
        h=y+(apex-y)*(.17+.21*f)
        box(house,0,h,z,B*(.57-.11*f),.23,1.4)
        for side in (-1,1):
            bar(steel,(side*B*.07,h,z),(side*B*.16,h+2,z),.11)
    bar(steel,(0,y-2,z),(0,apex+3,z),.2,8)
    box(top,0,apex,z,2.3,.44,.58)
    if not small:
        # Survey domes and a contrasting, high-sided shelter silhouette.
        for side in (-1,1):
            x=side*.28*B
            for i in range(4):
                r=1.3
                ring(top,x,y+i*.37,z+3,r*cos(i*tau/16),r*cos((i+1)*tau/16),.37,10)
        room(.221*L,B*.77,L*.161,H,6.3 if tender else 4.3,False)
        box(steel,0,H+2.03,.302*L,.60*B,3.97,.16)
        for i in range(11):box(shade,0,H+.28+i*.33,.303*L,.57*B,.088,.21)
        for n in range(24):
            a,b=n*tau/24,(n+1)*tau/24
            def p(t):return (B*.30*cos(t),H+.025,.404*L+B*.30*sin(t))
            bar(white,p(a),p(b),.13)
        box(yellow,0,H+.025,.40*L,.17*B,.046,.16)
        for x in (-.087,.087):box(yellow,B*x,H+.024,.40*L,.16,.044,B*.17)
    for side in (-1,1):
        x=side*B*.128
        base=H+(4.85 if small else 9.83)
        box(shade,x,(base+H)/2,.061*L,B*.19,base-H,.06*L)
        box(stripe,x,base,.061*L,B*.204,1.12,.061*L)
        for j in range(5):box(steel,side*.223*B,base-1.43+j*.2,.061*L,.08,.12,.05*L)
        # A davit-launched utility boat, support frame and flotation collar.
        x,z=side*.324*B,.123*L
        box(steel,x,H+.35,z,B*.141,.68,4.5)
        box(0xca6f34,x,H+.9,z,B*.153,.87,4.51)
        box(house,x,H+1.4,z,B*.093,.31,3.43)
        for d in (-1.5,1.5):
            bar(shade,(x-side*.83,H,z+d),(x-side*.83,H+2.88,z+d),.14)
            bar(top,(x-side*.83,H+2.88,z+d),(x,H+3.22,z+d),.12)
    if small:
        for d in (-1,1):
            bar(shade,(d*W*.72,H,L*.337),(d*W*.58,H+4.67,L*.374),.28)
            bar(steel,(d*W*.72,H,L*.44),(d*W*.58,H+4.67,L*.374),.18)
            box(0xd28c46,d*W*.56,H+.59,L*.253,1.67,1.22,2.7)
        bar(house,(-W*.58,H+4.67,L*.374),(W*.58,H+4.67,L*.374),.38)
    emit(key)
    out=dest/(key+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
        export_texcoords=False,export_normals=True,export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)


    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete()

for args in (('msc',60,10.1,2.4),('ase',151,17.3,5.2),('mst',141,22,8.6)):
    build(*args)
