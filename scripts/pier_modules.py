"""Original commercial waterfront. Blender 4.5, generated in metres.
Run in background with -P scripts/pier_modules.py, Node available on PATH.
The input describes the existing decorative sites in quay-local coordinates.
"""
import subprocess, json
from pathlib import Path
from math import tau, sin, cos
from mathutils import Vector
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'harbor' / 'pier.glb'
v, faces, tint = [], [], []


def surface(c, *p):
    faces.append(tuple(range(len(v), len(v)+len(p))))
    v.extend((x,-z,y) for x,y,z in p)
    tint.append(c)


def bar(c, a, b, w, d=None, n=4):
    a,b=Vector(a),Vector(b)
    axis=(b-a).normalized()
    u=axis.cross(Vector((0,0,1)) if abs(axis.z)<.9 else Vector((0,1,0))).normalized()
    h=axis.cross(u)
    pairs=[(-1,-1),(1,-1),(1,1),(-1,1)] if n==4 else [(cos(tau*i/n),sin(tau*i/n)) for i in range(n)]
    loop=[a+u*(x*w/2)+h*(y*(d or w)/2) for x,y in pairs]
    end=[p+b-a for p in loop]
    surface(c,*reversed(loop))
    surface(c,*end)
    for i in range(n):
        surface(c,loop[i-1],loop[i],end[i],end[i-1])


def box(c,x,y,z,w,h,d):
    bar(c,(x,y-h/2,z),(x,y+h/2,z),w,d)



mat=bpy.data.materials.new('Dock materials')
def finish(name,dimensions=None):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    colors=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for face,c in zip(mesh.polygons,tint):
        f=.92+.08*max(face.normal.z,0)
        rgb=tuple(((c>>s)&255)*f/255 for s in (16,8,0))+(1,)
        for i in face.loop_indices:
            colors.data[i].color_srgb=rgb
    # Blend the highlights of each crown without rounding the stone courses.
    if name=='Grove':
        import bmesh
        b=bmesh.new()
        b.from_mesh(mesh)
        bmesh.ops.remove_doubles(b,verts=list(b.verts),dist=.00001)
        for face in b.faces:
            face.smooth=True
        b.to_mesh(mesh)
        b.free()
        mesh.update()
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    bpy.context.view_layer.update()
    sizes=list(obj.dimensions)
    actual=[sizes[0],sizes[2],sizes[1]]
    print(name,actual,sum(len(f)-2 for f in faces),'triangles')
    if dimensions: assert all(abs(a-b)<.001 for a,b in zip(actual,dimensions))
    v.clear();faces.clear();tint.clear()


layout=json.loads(subprocess.check_output(['node','scripts/pier_layout.mjs'],cwd=out.parents[2],
  creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0)))
black,edge,yellow,alum=0x253242,0x435964,0xf0ac39,0xbac8cf
def beam(c,x,y,z,w,h,d,angle):
    dz,dy=d*cos(angle)/2,-d*sin(angle)/2
    # Entries with a pitch describe diagonal structural members.
    if abs(angle)<1e-7:
        box(c,x,y,z,w,h,d)
    else:
        bar(c,(x,y-dy,z-dz),(x,y+dy,z+dz),w,h)

def skin(c,f):
    return sum(min(255,int(((c>>i)&255)*f))<<i for i in (0,8,16))

for name,items in layout.items():
    for kind,c,x,y,z,w,h,*extra in items:
        if kind=='d':
            bar(c,(x,y-h/2,z),(x,y+h/2,z),w*2,n=24)
            if h==16:
                for k in (2.8,6.3,9.8,13.3):
                    bar(0x9aa2a1,(x,k,z),(x,k+.086,z),w*2+.045,n=24)
                # Access stairs tangential to the shell, with a safety rail
                for k in range(24):
                    a=.067*k
                    xx=x+9.87*cos(a);zz=9.87*sin(a)
                    box(edge,xx,1+k*.623,zz,.93,.12,.86)
                    bar(alum,(xx,1+k*.623,zz),(xx,2+k*.623,zz),.073,n=5)
                for k in range(23):
                    a=.067*k;b=.067*(k+1)
                    bar(yellow,(x+9.87*cos(a),2+k*.623,9.87*sin(a)),
                        (x+9.87*cos(b),2+(k+1)*.623,9.87*sin(b)),.073,n=6)
            continue
        d,angle=extra
        beam(c,x,y,z,w,h,d,angle)
        if name.startswith('containers') and w==12.16:
            # Corrugations are visible only on the two exposed long faces.
            if abs(z)>4:
                side=1 if z>0 else -1
                for i in range(20):
                    box(skin(c,.68),x-5.66+i*.595,y,z+side*1.231,.135,2.28,.043)
                for dy in (-1.18,1.18):
                    box(skin(c,1.18),x,y+dy,z+side*1.239,12,.112,.066)
            if abs(x)>17:
                s=1 if x>0 else -1
                for i in (-.85,-.31,.31,.85):
                    box(alum,x+s*6.11,y,z+i,.071,2.32,.064)
                box(black,x+s*6.091,y,z,.045,2.49,.044)
                for v0 in (-1.13,1.13):
                    box(edge,x+s*6.095,y+v0,z,.048,.115,2.32)
            box(skin(c,.75),x,y+1.298,z,11.9,.035,2.29)
        if name.startswith('ferryApron') and w==13:
            for s in (-1,1):
                for dx in (-7.7,-5.83,3.61,4.74,5.87):
                    bar(black,(x+dx,.55,z+s*1),(x+dx,.55,z+s*1.29),.81,n=9)
                    bar(alum,(x+dx,.55,z+s*1.29),(x+dx,.55,z+s*1.33),.34,n=7)
                box(yellow,x,1.18,z+s*1.22,12.6,.079,.054)
    if name.startswith('gantry'):
        for s in (-1,1):
            for k in range(15):
                box(yellow,4.79*s,42.63,16.7+.91*k,.115,1.15,.113)
            for e in (-1,1):
                for k in range(4):
                    bar(black,(s*10-.55,1,e*9+k-1.5),(s*10+.55,1,e*9+k-1.5),2,n=8)
            box(0x42667b,s*2.15,44.32,24,1.22,1.28,3.4)
            for k in range(9):
                box(alum,s*2.74,44.26,22.7+.31*k,.21,.087,2.87)
    finish(name)


# Dimensionless parts for sites whose lengths are determined by shoreline
# samples, supporting frames and the open data building footprints.
def shell(name,levels,corner=.03,mid=False):
    ring=[]
    for y,r in levels:
        a=r-corner
        pts=[(-a,-r),(a,-r),(r,-a),(r,a),(a,r),(-a,r),(-r,a),(-r,-a)]
        if mid:
            pts=[pt for i,p in enumerate(pts) for pt in ([p,((p[0]+pts[(i+1)%8][0])/2,(p[1]+pts[(i+1)%8][1])/2)] if i%2==0 else [p])]
        col=0xffffff if y>0 else 0xe5e8e8
        new=[(x,y,z) for x,z in pts]
        if not ring: surface(col,*new)
        else:
            for i in range(len(new)):
                surface(col,ring[i-1],new[i-1],new[i],ring[i])
        ring=new
    if mid:
        for i in range(len(new)):surface(0xffffff,new[i],new[i-1],(0,.5,0))
    else:surface(col,*reversed(ring))
    finish(name)
shell('Masonry',[(-.5,.496),(-.446,.5),(.398,.5),(.415,.485),(.45,.5),(.5,.5)],.016,True)
shell('Plate',[(-.5,.5),(.5,.5)],.008)
shell('PierCap',[(-.5,.482),(-.34,.492),(.32,.492),(.35,.5),(.48,.5),(.5,.49)],.014)
shell('Steel',[(-.5,.5),(.5,.5)],.052)
shell('Cabinet',[(-.5,.48),(-.46,.5),(.46,.5),(.5,.48)],.041)
shell('LowRise',[(-.5,.5),(.45,.5),(.46,.488),(.475,.5),(.5,.5)],.012)
shell('Lens',[(-.5,.463),(-.22,.5),(.33,.5),(.5,.452)],.04)
# Cylinder radius and taper are driven from the original placement.
for name,levels,n in [('Tube',[(-.5,1),(.5,1)],12),('Post',[(-.5,1),(-.44,1),(-.43,.97),(.39,.97),(.41,1),(.5,1)],12),
  ('Reservoir',[(-.5,1),(-.45,1),(-.445,.982),(.31,.982),(.32,1),(.345,1),(.35,.982),(.46,.982),(.47,1),(.5,1)],24),
  ('Cable',[(-.5,1),(.5,1)],6)]:
    old=[]
    for y,r in levels:
        ring=[(r*cos(tau*i/n),y,r*sin(tau*i/n)) for i in range(n)]
        if not old:surface(0xc6ced2,*ring)
        else:
            for i in range(n):surface(0xffffff,old[i-1],ring[i-1],ring[i],old[i])
        old=ring
    surface(0xffffff,*reversed(ring))
    finish(name)
for name,count,rings in [('Globe',14,8),('Dome',20,5),('Canopy',9,5),('Rock',8,4)]:
    prev=[]
    for j in range(rings+1):
        a=(j/rings-.5)*tau/2 if name!='Dome' else j/rings*tau/4
        row=[]
        for i in range(count):
            t=i*tau/count
            r=cos(a)*(1-.13*((i+j)%3)/2 if name=='Canopy' else 1-.18*((i*3+j*7)%5)/4 if name=='Rock' else 1)
            row.append((r*cos(t),sin(a),r*sin(t)))
        if prev:
            for i in range(count):
                coords=[prev[i-1],row[i-1],row[i],prev[i]]
                if j==rings:del coords[1]
                if j==1 and name!='Dome':del coords[0]
                surface(0xf6f9f7,*coords)
        prev=row
    finish(name)
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from littoral_forms import coastal_parts
coastal_parts(surface,box,bar,finish)
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
