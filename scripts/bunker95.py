"""Original, unmarked 95 m dual-fuel bunkering ship and loose hose. Metres, bow -Z.
blender --background --factory-startup --threads 1 --python scripts/bunker95.py
Reference dimensions from https://www.jttri.or.jp/sympo230328_09.pdf#page=17
Shape, paint, equipment, working heights and all deck arrangements are estimates.
"""
from pathlib import Path
from math import tau, cos, sin
from mathutils import Vector
import bpy

ROOT = Path(__file__).resolve().parents[1] / 'assets'
bpy.ops.wm.read_factory_settings(use_empty=True)
v, faces, tint = [], [], []
white, mist, dark, panel, window = 0xf4f7f5, 0xc7d8dc, 0x23323c, 0x4d6778, 0x21455c
rubber, gold, red, steel = 0x1e292e, 0xf1ad33, 0xcc4628, 0x9fb7c0
hull, sky, keel = 0x127ec1, 0x29a1d5, 0x993d32
green, mint, deck = 0x328963, 0x71c490, 0x337864
sides = (-1,1)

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



def face(c,*p):
    k=len(v)
    v.extend((x,-z,y) for x,y,z in p)
    faces.append(tuple(range(k,k+len(p))))
    tint.append(c)


def emit(name,folder='fleet',bundle=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,tint):
        # Keep vertical sides bright in the white daylight, shade undersides.
        fac=.955+.045*max(f.normal.z,0)+.18*min(f.normal.z,0)
        rgb=tuple(round(((c>>s)&255)*fac)/255 for s in (16,8,0))+(1,)
        for i in f.loop_indices:
            attr.data[i].color_srgb=rgb
    ob=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(ob)
    mesh.materials.append(bpy.data.materials.new(name))
    bpy.context.view_layer.update()
    print(name,tuple(round(q,3) for q in ob.dimensions),sum(len(f)-2 for f in faces),'tris')
    v.clear();faces.clear();tint.clear()
    if bundle is False:return
    out=ROOT/folder/f'{bundle or name}.glb'
    out.parent.mkdir(parents=True,exist_ok=True)
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
        export_texcoords=False,export_normals=True,export_materials='EXPORT',
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    bpy.data.objects.remove(ob,do_unlink=True)
    bpy.data.meshes.remove(mesh)


def post(c,x,y,z,w,h,n=8):
    bar(c,(x,y,z),(x,y+h,z),w,n)


def loft(x,layers):
    """Each level is y, z, width, length, corner bevel, side colour."""
    prev=None
    for y,z,w,d,r,c in layers:
        a=x-w/2;b=x+w/2;f=z-d/2;t=z+d/2
        p=[(a+r,y,f),(b-r,y,f),(b,y,f+r),(b,y,t-r),
           (b-r,y,t),(a+r,y,t),(a,y,t-r),(a,y,f+r)]
        if prev:
            for i in range(8):
                face(c,prev[i-1],p[i-1],p[i],prev[i])
        else:
            face(c,*p)
        prev=p
    face(c,*reversed(p))


def casing(c,x,y,z,w,h,d,r=.2):
    loft(x,[(y,z,w,d,r,c),(y+h,z,w,d,r,c)])


def rail(c,a,b,count,h=.92):
    a,b=Vector(a),Vector(b)
    for y in (h*.48,h):
        dy=Vector((0,y,0))
        bar(c,a+dy,b+dy,.048)
    for i in range(count+1):
        p=a.lerp(b,i/count)
        bar(c,p,p+Vector((0,h,0)),.058)


def line(c,points,w,n=6):
    for a,b in zip(points,points[1:]):
        bar(c,a,b,w,n)


def collar(x,y,z,r,w,col):
    bar(col,(x-w/2,y,z),(x+w/2,y,z),r,12)


def shell(stations,depth,body,cap,stripe,top,deck_col):
    """Sheer line defined in lengthwise stations. All levels are above WL."""
    first,last=None,None
    for z,b,h,rake in stations:
        # Raised foredeck over a flared, swept bow.
        ring=[(b*.62,-depth,z+rake*1.05),(b*.87,-depth*.82,z+rake),
              (b*.964,-.48,z+rake*.69),(b*.968,.22,z+rake*.58),
              (b*.97,.48,z+rake*.52),(b*.987,h-.28,z),(b,h-.1,z),(b,h,z)]
        col=[keel,keel,keel,dark,body,stripe,cap]
        if last:
            for s in sides:
                def edge(u):
                    return (s*u[0],u[1],u[2])
                for i,c in enumerate(col):
                    face(c,*[edge(p) for p in (last[i],last[i+1],ring[i+1],ring[i])][::s])
            for i,c,side in ((0,keel,-1),(-1,deck_col,1)):
                a,q,u=last[i];b,r,t=ring[i]
                face(c,*[(-a,q,u),(-b,r,t),(b,r,t),(a,q,u)][::side])
        else:
            first=ring
        last=ring
    for end,s in ((first,-1),(last,1)):
        for i,c in enumerate(col):
            b,y,z=end[i];q,h,t=end[i+1]
            face(c,*[(-b,y,z),(b,y,z),(q,h,t),(-q,h,t)][::s])


def tyre(x,y,z):
    # Vertical black tire in the YZ plane, with an open hub and hangers.
    for i in range(12):
        a,b=i*tau/12,(i+1)*tau/12
        def pt(a,r,h):
            return x+h,y+cos(a)*r,z+sin(a)*r
        profile=[(.28,-.155),(.57,-.155),(.64,-.08),(.64,.08),(.57,.155),(.28,.155)]
        for j in range(len(profile)):
            l,u=profile[j-1],profile[j]
            face(dark if j in (2,4) else rubber,pt(a,*l),pt(a,*u),pt(b,*u),pt(b,*l))
    for s in sides:
        bar(panel,(x,y+.28,z+.28*s),(x,3.35,z+.47*s),.062)


def bit(x,y,z):
    box(panel,x,y+.05,z,.77,.1,1.56)
    for dz in (-.39,.39):
        post(dark,x,y+.1,z+dz,.31,.49)
        post(steel,x,y+.59,z+dz,.38,.08)


def mast(x,y,z,h):
    post(mist,x,y,z,.26,h*.62)
    post(white,x,y+h*.62,z,.13,h*.38)
    for s in sides:
        bar(mist,(x+s*1.2,y,z),(x,y+h*.58,z),.14)
    for p,w in ((.44,5.1),(.67,3.6),(.8,2.6)):
        box(white,x,y+h*p,z,w,.14,.25)
        for s in sides:
            post(dark,x+s*w*.44,y+h*p,z,.09,1,4)
    post(gold,x,y+h-.25,z,.2,.25)


def ladder(x,y,z,h,run):
    n=round(h/.26)
    for s in sides:
        bar(steel,(x+s*.47,y,z),(x+s*.47,y+h,z+run),.106)
        bar(white,(x+s*.47,y+.82,z),(x+s*.47,y+h+.82,z+run),.06)
        for f in (0,.5,1):
            post(white,x+s*.47,y+f*h,z+f*run,.061,.82,4)
    for i in range(n):
        f=(i+.5)/n
        box(mist,x,y+f*h,z+f*run,.95,.08,abs(run)/n+.01)


def hose():
    # Original 190 mm hose. Retain 32 uniform stations for bending in Three.
    profile=[(0,.167,steel),(.017,.167,steel),(.018,.139,dark),(.039,.135,steel),(.042,.117,gold),(.06,.117,gold),(.061,.095,rubber)]
    nodes=profile+[(i/32,.095,0x232e32 if i%4 else rubber) for i in range(2,31)]+[(1-x,r,c) for x,r,c in reversed(profile)]
    for i,(x,r,c) in enumerate(nodes):
        p=[(x,cos(j*tau/12)*r,sin(j*tau/12)*r) for j in range(12)]
        if i==0:
            face(panel,*reversed(p))
        else:
            for j in range(12):
                face(c,last[j-1],last[j],p[j],p[j-1])
        last=p
    face(panel,*last)
    emit('bunker','crew',False)

def inlet():
    # Companion receiving station. Hull plating is the plane x=0.
    # The open door and well sit inside a 2.0 m x 1.5 m envelope.
    border=0x465760
    box(mist,.021,0,0,.042,1.5,2)
    box(border,.044,0,0,.02,1.404,1.915)
    box(dark,.059,0,0,.024,1.286,1.818)
    for s in sides:
        box(white,.104,s*.689,0,.145,.064,1.929)
        box(mist,.104,0,s*.936,.149,1.356,.062)
        box(steel,.165,s*.616,0,.031,.088,1.74)
        # Folded metal doors with recessed panels.
        box(mist,.16,0,s*.819,.18,1.219,.162)
        box(steel,.256,0,s*.819,.018,1.06,.131)
        for y in (-.462,.462):
            post(panel,.234,y-.062,s*.925,.053,.124)
            box(white,.212,y,s*.806,.076,.043,.218)
        for t in sides:
            box(gold,.197,s*.687,t*.762,.049,.077,.214)
    for z,c in ((-.536,mint),(.547,steel)):
        line(c,[(.141,-.56,z),(.141,.011,z),(.141,.031,z*.84),
                (.141,.031,z*.27)],.12,8)
        for y in (-.406,-.275):post(steel,.141,y,z,.154,.05)
        post(c,.141,.031,z*.66,.073,.316)
        post(red,.141,.322,z*.66,.201,.043)
        box(steel,.137,-.357,z,.11,.039,.214)
    collar(.148,0,0,.249,.176,panel)
    collar(.242,0,0,.264,.108,steel)
    collar(.3,0,0,.397,.06,mist)
    collar(.332,0,0,.233,.016,rubber)
    for i in range(8):
        a=(i+.5)*tau/8
        collar(.335,.157*cos(a),.157*sin(a),.038,.01,dark)
    emit('inlet','crew','bunker')


def bunkership():
    D=3.4
    stations=[
        (-47.8,.055,6.45,4.8),(-46,2.2,6.07,3.4),(-43,4.26,5.78,2),
        (-39,5.92,5.62,1.16),(-35,6.94,5.5,.35),(-32,7.38,5.5,.1),
        (-31.7,7.4,D,0),(-27,7.79,D,0),(-23,7.9,D,0),(30,7.9,D,0),
        (38,7.75,D,-.2),(43,7.39,D,-.78),(46,6.77,D,-2.3),(47.8,5.97,D,-4)]
    shell(stations,4.4,hull,mist,sky,white,deck)
    # Forecastle, raised anchor pockets, mooring gear and sea rail.
    for s in sides:
        for (z,b,y,_),(zz,bb,yy,_) in zip(stations[:5],stations[1:6]):
            bar(white,((b-.05)*s,y+.25,z),((bb-.05)*s,yy+.25,zz),.15)
            bar(mist,((b-.05)*s,y,z),((b-.05)*s,y+.29,z),.093)
        bar(hull,(s*5.47,4.79,-39.7),(s*5.98,4.13,-38.35),.56,8)
        bar(dark,(s*5.26,4.83,-40),(s*6.02,3.81,-37.95),.26)
        bar(dark,(s*6.14,3.79,-37.7),(s*6.47,4.25,-37.08),.24)
        bit(4.1*s,5.65,-37.93)
        bit(6.3*s,3.4,41.95)
        box(panel,s*2,5.7,-35.5,2.49,.37,1.5)
        collar(s*2,6.18,-35.5,.91,2.1,green)
        for t in sides:collar(s*2+t*.73,6.18,-35.5,1.12,.12,mint)
        bar(dark,(s*2,5.9,-35.5),(s*2.3,6.05,-42.8),.16)
        ladder(5.6*s,D,-29.2,2.1,-2.9)
        rail(white,(s*7.23,D,-31.58),(s*7.59,D,-25),4)
        for a,b in ((-25,-2.28),(2.28,29.55)):
            rail(mist,(s*7.59,D,a),(s*7.59,D,b),11)
        rail(mist,(s*7.59,D,29.55),(s*7.35,D,41.8),5)
        rail(mist,(s*7.35,D,41.8),(s*5.76,D,47.7),4)
        for z in (-21,-9.5,12,25):tyre(s*7.745,2.0,z)
        for z in (-22,14,25):bit(s*6.86,3.4,z)
    rail(mist,(-5.76,D,47.7),(5.76,D,47.7),5)
    mast(.74,5.52,-33.4,9.7)
    # Partially exposed transverse section of the insulated tank.
    box(panel,0,3.65,-17,10.65,.53,24.8)
    for i in range(12):
        a,b=tau*i/24,tau*(i+1)/24
        def arc(r,t,z):
            return r*cos(t),3.8+r*.68*sin(t),z
        for z0,z1,r,q,c in ((-29.3,-28.5,3.64,4.72,mist),(-28.5,-27.45,4.72,5.1,white),
                             (-27.45,-6.55,5.1,5.1,white),(-6.55,-5.5,5.1,4.72,white),
                             (-5.5,-4.7,4.72,3.64,mist)):
            face(c,arc(r,a,z0),arc(r,b,z0),arc(q,b,z1),arc(q,a,z1))
        for z in (-26.8,-21.9,-17,-12.1,-7.2):
            face(steel,arc(5.14,a,z),arc(5.14,b,z),arc(5.14,b,z+.18),arc(5.14,a,z+.18))
        for z,s in ((-29.3,-1),(-4.7,1)):
            face(mist,*[(0,3.8,z),arc(3.64,a,z),arc(3.64,b,z)][::s])
    for s in sides:
        box(mist,2.55*s,3.66,-17,5.1,.43,22)
        for z in (-25,-16,-9):
            bar(steel,(s*4.9,D,z),(s*4.42,5.46,z),.18)
        bar(green,(s*5.29,4.05,-27.5),(s*5.29,4.05,-3),.31,8)
        bar(mint,(s*5.29,4.47,-27.5),(s*5.29,4.47,-3),.19,6)
        for z in (-26,-20,-14,-8):
            box(steel,s*5.28,4,z,.43,1.24,.14)
        rail(steel,(s*.76,7.4,-27.25),(s*.76,7.4,-6.82),9,.82)
    box(mist,0,7.32,-17,1.56,.17,20.68)
    for z in (-25,-10):
        post(green,0,7.4,z,.91,.62)
        post(mint,0,8.01,z,1.12,.1)
    # A recessed manifold on each beam. Coupling centre (±7.72,4.70,0).
    for s in sides:
        box(panel,s*5.53,3.56,0,4.28,.26,4.15)
        for j,z in enumerate((-1.19,0,1.19)):
            c=[mint,green,mist][j]
            x=1.26+j*.7
            line(c,[(s*x,4.14,21.71),(s*x,4.14,z+.62),(s*(x+.52),4.7,z),(s*7.46,4.7,z)],.285)
            for pt in (3.46,5.44,7.29):
                collar(s*pt,4.7,z,.398,.12,steel)
            collar(s*7.54,4.7,z,.29,.22,panel)
            collar(s*7.685,4.7,z,.38,.07,mist)
            post(green,s*5.42,4.79,z,.18,.52)
            post(red,s*5.42,5.3,z,.39,.08)
        for x in (4,6.7):
            box(steel,s*x,4.42,0,.18,.16,3.2)
            for z in (-1.39,1.39):post(steel,s*x,3.48,z,.14,.93,4)
        # Stored hose, stand, blocking and tag line.
        for z in (7.25,9.75,12.25,14.75,17.25):
            for x in (3.38,4.82):post(mist,s*x,D,z,.105,1.8,4)
            for y in (3.88,4.49,5.1):box(mint,s*4.1,y,z,1.49,.11,.15)
        for y in (4.08,4.69,5.3):
            for x in (3.82,4.3):
                bar(rubber,(s*x,y,6.59),(s*x,y,17.93),.24,8)
                for z in (6.75,17.79):bar(steel,(s*x,y,z-.11),(s*x,y,z+.11),.31,8)
        for z in (3.16,8.22,13.6,18.55):
            box(steel,s*1.95,3.86,z,2.28,.16,.2)
            for x in (1,2.9):post(steel,s*x,D,z,.16,.42,4)
        rail(white,(s*.61,5.32,-2.34),(s*.61,5.32,18.4),9)
    for z in (-1,4,9,14,17):box(panel,0,4.33,z,1.1,1.85,.12)
    box(steel,0,5.25,8,1.32,.18,20.84)
    ladder(0,D,20.99,1.92,-2.62)
    # Central hose crane with a luffing cylinder, steel cables and hook.
    x=4.16
    post(white,x,D,3.15,1.18,3.31,12)
    post(panel,x,6.7,3.15,1.36,.26,12)
    casing(green,x,6.95,3.3,1.36,1.74,2.18)
    box(mist,x+.84,7.73,3.45,.98,1.58,1.4)
    box(window,x+.85,8,3.45,1,.66,1.45)
    extrusion(mint,(x,8.35,3.3),(x,10.12,-6.55),.84,.96)
    extrusion(green,(x,10.12,-6.55),(x,9.71,-10.6),.68,.75)
    bar(panel,(x,7.26,2.47),(x,8.83,-3.26),.24,8)
    bar(steel,(x,8.83,-3.26),(x,9.47,-4.42),.16,8)
    for d in (-.07,.07):bar(dark,(x+d,9.69,-10.6),(x+d,7.56,-10.6),.04)
    box(gold,x,7.42,-10.6,.33,.48,.46)
    for x,z in ((-4,3.21),(4,20.6)):
        post(white,x,D,z,.8,2.2)
        post(mint,x,5.57,z,.97,.35)
        post(steel,x,5.9,z,.81,.16)
    # Three levels with overhanging decks, glazing, bridge wings and stack.
    for j,(y,w,d) in enumerate(((3.4,12.5,16.5),(6.15,11.53,13.85),(8.9,10.34,11.74))):
        z=23.24+j*.61+d/2
        casing(white,0,y,z,w,2.65,d,.43)
        for s in sides:
            for i in range(5):
                zz=z-d*.354+i*(d*.165)
                box(panel,s*(w*.5+.025),y+1.46,zz,.08,.77,.71)
                box(window,s*(w*.5+.05),y+1.46,zz,.08,.59,.56)
            box(steel,s*(w/2+.03),y+1.16,z+d*.35,.12,1.81,.95)
            box(white,s*(w/2+.09),y+1.16,z+d*.35,.06,1.62,.79)
            rail(mist,(s*(w/2+.76),y+2.76,z-d*.5),(s*(w/2+.76),y+2.76,z+d*.5),6)
            for i in range(3):
                box(window,s*(.92+1.39*i),y+1.48,z-d*.5-.043,.83,.72,.09)
        casing(mist,0,y+2.57,z,w+1.72,.18,d+1.4,.39)
        casing(deck,0,y+2.745,z,w+1.65,.04,d+1.36,.37)
        ladder(-w/2-.48,y,z+1.2,2.79,-3.85)
    casing(white,0,11.44,27.07,15.52,.31,5.2,.41)
    casing(deck,0,11.75,27.07,15.4,.05,5.1,.38)
    loft(0,[(11.72,27.41,10.5,5,.91,white),(12.58,27.41,10.5,5,.91,white),
            (13.86,27.18,11.15,5.46,.93,window),(14.13,27.18,11.15,5.46,.93,white)])
    for s in sides:
        for i in range(5):
            bar(white,(s*(.45+i*.95),12.58,24.88),(s*(.49+i*1.025),13.94,24.42),.113)
        for i in range(4):
            bar(white,(s*5.26,12.58,25.78+i*1.06),(s*5.58,13.94,25.35+i*1.17),.123)
        box(white,s*6.54,12.21,24.64,2.16,.94,.15)
        rail(mist,(s*7.6,11.8,24.95),(s*7.6,11.8,29.34),3)
        box(red if s<0 else mint,s*7.63,12.58,25.63,.27,.3,.76)
    casing(white,0,14.12,27.22,11.82,.24,6.07,.85)
    mast(0,14.36,28.4,11.44)
    for s in sides:
        post(steel,s*3.73,14.36,27.3,.39,1.4)
        post(white,s*3.73,15.64,27.3,1.08,1.07,12)
    casing(white,0,6.18,38.61,4.72,6.62,4.85,.57)
    casing(mint,0,12.8,38.61,4.72,2.46,4.85,.57)
    casing(dark,0,15.26,38.61,4.72,.83,4.85,.57)
    for s in sides:
        post(panel,s*.89,16.09,38.7,.95,.47)
        # Orange rescue craft on davits
        for z in (35.1,38.54):
            bar(white,(s*5.48,6.15,z),(s*6.51,9.71,z),.2)
            bar(white,(s*6.51,9.71,z),(s*7.21,9.71,z),.18)
        loft(6.63*s,[(6.73,36.79,.78,4.54,.3,red),(7.45,36.79,2.1,5.78,.67,red),
                    (7.76,36.79,2.05,5.58,.69,white),(8.51,36.83,1.43,3.44,.48,0xf68a28)])
        bit(3.45*s,D,45.37)
        casing(mist,s*3.46,D,42.96,2.41,1.44,1.83)
        for i in range(4):box(panel,s*3.46,3.8+.2*i,43.89,1.96,.1,.1)
    # Keep railing tips within the nominal fore and aft envelope.
    v[:]=[(x,max(-47.8,min(47.8,t)),h) for x,t,h in v]
    emit('bunker95')


if __name__=='__main__':
    bunkership()
    hose()
    inlet()
