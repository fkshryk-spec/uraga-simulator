"""Aft-deck display detail, Blender 4.5, metres. Only affects the Y4 visit.
Start with winter-tools.glb. Export the replacement outfit and new fittings,
leaving the hull, lettering, waterline and the rest of the kit untouched.
Usage: blender -b -t 2 --python-exit-code 1 -P scripts/visit_stern.py [-- review-dir]
Public reference: https://commons.wikimedia.org/wiki/File:Stern_of_JMSDF_Destroyer_Hatakaze.JPG
Dimensions and colours are perspective estimates. No textures copied.
"""
from pathlib import Path
import bpy, bmesh, sys, math
from math import cos,sin,pi
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
dest=Path(__file__).resolve().parents[1]/'assets'/'harbor'
review=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else None
if review:review.mkdir(parents=True,exist_ok=True)
bpy.ops.import_scene.gltf(filepath=str(dest/'winter-tools.glb'),merge_vertices=False)
scene=bpy.context.scene
for o in list(scene.objects):
    if not o.name.startswith('Guest_'):bpy.data.objects.remove(o,do_unlink=True)
old=scene.objects['Guest_Deck fittings']
new=old.copy();new.data=old.data.copy()
old.name='Review_original'
new.name='Guest_Deck fittings';scene.collection.objects.link(new)
bm=bmesh.new();bm.from_mesh(new.data)
remove=[p for p in bm.verts if p.co.y<-66.9 and p.co.z>2.70]
assert len(remove)>600
bmesh.ops.delete(bm,geom=remove,context='VERTS')
# Retain the existing transom and lower deck face below the opening.
bmesh.ops.delete(bm,geom=[p for p in bm.verts if not p.link_faces],context='VERTS')
bm.to_mesh(new.data);bm.free()
v=[];f=[];colors=[]
steel=0x606e7d; dark=0x344152; grey=0x8e99a3; white=0xc9cfd1; shade=0x24303b
def face(c,*pts):
    f.append(tuple(range(len(v),len(v)+len(pts))))
    v.extend(tuple(p) for p in pts);colors.append(c)
def tube(c,a,b,r,R=None,n=7):
    a=Vector(a);b=Vector(b);axis=(b-a).normalized()
    u=axis.orthogonal().normalized();h=axis.cross(u)
    w=[u*cos(2*pi*j/n)+h*sin(2*pi*j/n) for j in range(n)]
    A=[a+q*r for q in w];B=[b+q*(r if R is None else R) for q in w]
    for j in range(n):face(c,A[j-1],A[j],B[j],B[j-1])
    face(c,*reversed(A));face(c,*B)
def panel(c,x,y,z,w,d,h):
    q=[(x+a*w/2,y+b*d/2,z+k*h/2) for k in (-1,1) for a,b in ((-1,-1),(1,-1),(1,1),(-1,1))]
    for i in ((3,2,1,0),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):
        face(c,*(q[j] for j in i))
def hoop(cx,cy,cz,r,w,c,reflect=False):
    def p(i,j):
        a=i*pi/16;b=j*pi/4
        return cx+(r+w*cos(b))*cos(a),cy+w*sin(b),cz+(r+w*cos(b))*sin(a)
    for i in range(32):
        for j in range(8):
            col=white if reflect and i%8 in (3,4) else c
            face(col,p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1))
def lattice(a,b):
    a,b=Vector(a),Vector(b);u=Vector((0,0,1));w=(b-a).length
    number=max(1,round(w/1.49))
    # Diamond mesh is clipped against the frame on all four edges.
    spacing=.195
    for i in range(number+1):
        p=a.lerp(b,i/number);tube(steel,p,p+u*1.08,.04)
        tube(dark,p-u*.06,p+u*.10,.065)
    for k in (.055,.925,1.07):tube(white,a+u*k,b+u*k,.027)
    for s in (-1,1):
        for i in range(-7,int(w/spacing)+9):
            t=i*spacing
            lo=max(0.,min(t,t+s));hi=min(w,max(t,t+s))
            if hi-lo<.015:continue
            def at(p):return a.lerp(b,p/w)+u*(.06+(p-t)*s)
            # Narrow two-sided ribbons for the mesh only. Main railings have tubes.
            p=at(lo);q=at(hi)
            face(0xb8c4cd,p,q,q+u*.021,p+u*.021)
    for i in range(round(w/.55)+1):
        p=a.lerp(b,i/max(1,round(w/.55)))
        tube(steel,p-u*.05,p+u*.09,.044,n=5)
# The photograph shows an open deck with a central removable stanchion and an asymmetric reel.
panel(shade,0,-72.12,3.795,11.85,.19,2.47)
panel(steel,0,-74.89,4.93,9.73,.12,.19)
for y in (-72.52,-73.34,-74.23):
    panel(dark,0,y,4.895,9.46,.19,.23)
for s in (-1,1):
    a=(0,-74.96,5.05);b=(s*4.86,-74.96,5.05)
    c=(s*5.72,-74.,5.05);d=(s*6.47,-67.,5.05)
    lattice(a,b);lattice(b,c);lattice(c,d)
    for x in [2.42,4.41]:
        panel(steel,s*x,-74.25,3.8,.23,.27,2.34)
        panel(grey,s*x,-74.395,3.8,.255,.026,2.33)
        panel(dark,s*x,-74.29,4.78,.33,.44,.15)
    # Following the actual angular opening and the foot rail below the working deck.
    spans=[((0,-75.013,2.67),(s*4.13,-75.013,2.67)),((s*4.88,-74.31,2.79),(s*5.83,-72.28,3.15))]
    if s<0:spans[:1]=[((0,-75.013,2.67),(-1.22,-75.013,2.67)),((-1.83,-75.013,2.67),(-4.13,-75.013,2.67))]
    for p,q in spans:
        p=Vector(p);q=Vector(q);u=Vector((0,0,.81))
        tube(grey,p,q,.051)
        count=max(1,round((q-p).length/1.35))
        for j in range(count+1):
            m=p.lerp(q,j/count);tube(steel,m,m+u,.024)
        for j in (.35,.64,1.):tube(grey,p+u*j,q+u*j,.016,n=5)
    # Aft mooring bitts and an outboard cast fairlead.
    for y in (-73.53,-74.16):
        tube(dark,(s*3.51,y,2.64),(s*3.51,y,3.13),.146)
        tube(grey,(s*3.51,y,3.13),(s*3.51,y,3.20),.178)
    tube(steel,(s*4.57,-74.73,2.66),(s*4.57,-74.73,2.93),.17)
    hoop(s*4.57,-74.84,2.98,.268,.076,grey)
    hoop(s*4.57,-74.65,2.98,.243,.055,steel)
    for i in range(16):
        def outer(a,r,y):
            return (s*4.57+r*cos(a*pi/8),y,2.98+r*sin(a*pi/8))
        face(steel,outer(i,.245,-74.65),outer(i+1,.245,-74.65),outer(i+1,.268,-74.84),outer(i,.268,-74.84))
# Foreground details visible at the aft face. Existing draft marks are retained.
tube(0x892932,(-4.11,-74.24,3.25),(-3.24,-74.24,3.25),.29,n=18)
for x in (-4.12,-3.68,-3.23):
    tube(0xa23a3c,(x-.026,-74.24,3.25),(x+.026,-74.24,3.25),.335,n=18)
for x in (-4.15,-3.19):
    for y in (-73.93,-74.52):
        tube(steel,(x,y,2.65),(x,-74.24,3.24),.036)
hoop(-2.17,-74.55,3.19,.321,.079,0xe35533,True)
hoop(-2.17,-74.56,3.19,.414,.009,0xcebb97)
hoop(-1.55,-74.92,2.88,.198,.055,dark)
for i in range(4):
    x=-1.17+i*.27
    tube(dark,(x,-74.74,2.65),(x,-74.74,2.77),.09,n=6)
    tube(grey,(x,-74.74,2.77),(x,-74.74,2.81),.12,n=6)
# Narrow centre hanger with two diagonal supports, observed from the starboard quarter.
for s in (-1,1):
    tube(grey,(s*.34,-74.37,2.71),(s*.34,-74.37,3.64),.048)
    tube(grey,(s*.34,-74.37,3.64),(0,-74.37,3.68),.05)
    tube(steel,(s*1.03,-74.29,4.82),(0,-74.37,4.33),.027)
tube(grey,(0,-74.37,3.65),(0,-74.37,4.78),.074,.039)
tube(dark,(0,-74.37,4.66),(0,-74.37,4.9),.093)
tube(steel,(0,-74.37,5.04),(0,-74.37,9.29),.077,.041,10)
tube(grey,(0,-74.37,9.29),(0,-74.37,9.36),.101,n=12)
tube(steel,(0,-74.3,6.77),(0,-73.54,5.03),.033)
m=bpy.data.meshes.new('Afterdeck')
ix={};idx=[ix.setdefault(tuple(round(x,6) for x in p),len(ix)) for p in v]
m.from_pydata(list(ix),[],[tuple(idx[i] for i in k) for k in f]);m.update()
color=m.color_attributes.new(name='COLOR_0',domain='CORNER',type='BYTE_COLOR')
for poly,c in zip(m.polygons,colors):
    rgb=tuple((c>>n&255)/255 for n in (16,8,0))+(1.,)
    for j in poly.loop_indices:color.data[j].color_srgb=rgb
mat=bpy.data.materials.new('After deck');mat.use_nodes=True
graph=mat.node_tree;vcol=graph.nodes.new('ShaderNodeVertexColor');vcol.layer_name='COLOR_0'
graph.links.new(vcol.outputs['Color'],graph.nodes.get('Principled BSDF').inputs['Base Color'])
m.materials.append(mat)
detail=bpy.data.objects.new('Guest_Transom',m);scene.collection.objects.link(detail)
bpy.ops.object.select_all(action='DESELECT');new.select_set(True);detail.select_set(True)
# The original display kit and its vertex-colour layers remain unmodified.
out=dest/'visit-stern.glb'
bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,use_selection=True,
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False,export_normals=True,export_texcoords=False)
print('New model',len(m.vertices),len(m.polygons),out.stat().st_size)
if review:
    scene.render.engine='CYCLES';scene.cycles.samples=5;scene.cycles.use_denoising=True
    scene.render.resolution_x=1120;scene.render.resolution_y=700;scene.render.resolution_percentage=100
    scene.render.use_stamp=False;scene.world=bpy.data.worlds.new('Waterfront');scene.world.color=(.53,.67,.81)
    bpy.ops.object.light_add(type='SUN',location=(0,0,41));bpy.context.object.data.energy=3.1;bpy.context.object.rotation_euler=(.83,.43,.45)
    bpy.ops.object.camera_add(location=(11.3,-91,3.55));cam=bpy.context.object;scene.camera=cam;cam.data.lens=52
    cam.rotation_euler=(Vector((0,-73.55,3.65))-cam.location).to_track_quat('-Z','Y').to_euler()
    for name in ('before','after'):
        old.hide_render=old.hide_viewport=name=='after'
        new.hide_render=detail.hide_render=name=='before'
        scene.render.filepath=str(review/(name+'.png'));bpy.ops.render.render(write_still=True)
    bpy.data.objects.remove(old,do_unlink=True)
    bpy.ops.wm.save_as_mainfile(filepath=str(review/'review.blend'),compress=True)
