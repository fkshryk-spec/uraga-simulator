"""Winter woodland, illustration. Geometry in metres, Blender Z up.
Background execution: blender -b -t 2 -P scripts/visit_wood.py -- <local proof dir>
"""
import bpy,sys,random
from mathutils import Vector
from pathlib import Path
from math import pi,cos,sin
bpy.ops.wm.read_factory_settings(use_empty=True)
root=Path(__file__).resolve().parents[1]
rng=random.Random(618253)
r=rng.uniform
mat=bpy.data.materials.new('winter bark and leaves')
mat.use_nodes=True
tree=mat.node_tree
source=tree.nodes.new('ShaderNodeVertexColor')
source.layer_name='COLOR_0'
tree.links.new(source.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
def ring(p,rad,n,axis,phi=0):
    axis=Vector(axis).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    return [p+rad*(cos(phi+2*pi*i/n)*u+sin(phi+2*pi*i/n)*v) for i in range(n)]
def insert(points,c):
    idx=len(vertices)
    vertices.extend(tuple(p) for p in points)
    tones.extend(c)
    return list(range(idx,len(vertices)))
def bark(a,b,w,h,n=3):
    c=[(.262,.201,.169)]*n
    lo=insert(ring(a,w,n,b-a),c)
    hi=insert(ring(b,h,n,b-a),[(.392,.333,.262)]*n)
    for i in range(n):faces.append([lo[i-1],lo[i],hi[i],hi[i-1]])
def offset(g,d,h):
    return Vector((d*cos(g),d*sin(g),h))
def leafcluster(origin,width,height,tone,n):
    co=Vector(tone)
    def loop(t,rad,shift):
        colors=[];points=[]
        for i in range(n):
            p=shift+2*pi*(i+r(-.12,.12))/n
            points.append(origin+offset(p,rad*width*r(.72,1.23),height*(t+r(-.16,.16))))
            colors.append(tuple(co*(.85+.32*t)*r(.85,1.08)))
        return insert(points,colors)
    a=loop(-.36,.92,0)
    b=loop(.37,.84,.86*pi/n)
    top=insert([origin+offset(r(0,6),width*.27,height)],[tuple(co*1.28)])[0]
    bottom=insert([origin-offset(r(0,6),width*.22,height*.88)],[tuple(co*.39)])[0]
    for i in range(n):
        faces.extend([[bottom,a[i],a[i-1]],[a[i-1],a[i],b[i-1]],[b[i-1],a[i],b[i]],[b[i-1],b[i],top]])
models=[]
for kind in ['Oak','Laurel','Russet','Elm','Grove','Brush']:
    vertices=[];faces=[];tones=[]
    start=Vector((0,0,-.95))
    neck=Vector((r(-.46,.46),r(-.52,.52),r(2.05,3.01)))
    bark(start,neck,.275,.16,4)
    if kind=='Elm':
        # Fine branch fans above the evergreen cover.
        for i in range(6):
            g=i*2.399
            elbow=neck+offset(g,r(.7,2.22),r(1.6,3.7))
            bark(neck,elbow,.155,.104)
            for j in range(2):
                phi=g+(.6 if j else -.68)
                twig=elbow+offset(phi,r(.76,2),r(1.4,3.2))
                bark(elbow,twig,.105,.060)
                for k in range(2):
                    tip=twig+offset(phi+(.84 if k else -.65),r(.58,1.57),r(.68,2.1))
                    bark(twig,tip,.062,.017)
    elif kind=='Grove' or kind=='Brush':
        # Low cost distant crowns and foothill thickets.
        color=(.323,.338,.235) if kind=='Grove' else (.425,.376,.244)
        for j in range(4):
            a=offset(j*2.41,2.7 if j else .1,r(4.3,6.2) if j else 7.3)
            leafcluster(a,3.86 if j else 4.18,r(3.0,3.9),color,4)
    else:
        color={'Oak':(.327,.341,.217),'Laurel':(.232,.288,.198),'Russet':(.47,.343,.202)}[kind]
        for j in range(8):
            g=2.39996*j
            a=offset(g,(r(2.1,3.68) if j<5 else r(.13,1.93)),r(4.1,6.85) if j<5 else r(6.5,8.87))
            bark(neck,a,.127,.045)
            leafcluster(a,r(2.15,3.32),r(2.03,3.43),tuple(Vector(color)*r(.86,1.13)),5)
    mesh=bpy.data.meshes.new(kind)
    mesh.from_pydata(vertices,[],faces)
    mesh.update()
    c=mesh.color_attributes.new('COLOR_0','BYTE_COLOR','POINT')
    for i,t in enumerate(tones):c.data[i].color_srgb=(*t,1.)
    mesh.materials.append(mat)
    for p in mesh.polygons:p.use_smooth=True
    obj=bpy.data.objects.new('Wood'+kind,mesh)
    bpy.context.collection.objects.link(obj)
    models.append(obj)
    print(kind,len(vertices),sum(len(p.vertices)-2 for p in mesh.polygons))
if '--preview-only' not in sys.argv:
    bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'harbor'/'visit-wood.glb'),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE',
    export_all_vertex_colors=True,export_animations=False)
if '--' in sys.argv:
    out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    out.mkdir(parents=True,exist_ok=True)
    # Match the mottling and broken silhouette used by the browser shader
    # for proof renders. Only the GLB geometry and base colours are shared.
    bsdf=tree.nodes.get('Principled BSDF')
    bsdf.inputs['Roughness'].default_value=.94
    tex=tree.nodes.new('ShaderNodeTexCoord')
    noise=tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=2.1
    noise.inputs['Detail'].default_value=3.
    tree.links.new(tex.outputs['Object'],noise.inputs['Vector'])
    scale=tree.nodes.new('ShaderNodeMath')
    scale.operation='MULTIPLY_ADD'
    scale.inputs[1].default_value=5.5
    scale.inputs[2].default_value=-1.73
    tree.links.new(noise.outputs['Fac'],scale.inputs[0])
    mul=tree.nodes.new('ShaderNodeVectorMath')
    mul.operation='SCALE'
    tree.links.new(source.outputs['Color'],mul.inputs[0])
    tree.links.new(scale.outputs[0],mul.inputs['Scale'])
    tree.links.new(mul.outputs['Vector'],bsdf.inputs['Base Color'])
    blend=tree.nodes.new('ShaderNodeMath')
    blend.operation='GREATER_THAN'
    blend.inputs[1].default_value=.43
    tree.links.new(noise.outputs['Fac'],blend.inputs[0])
    for m in models:
        leaves=m.data.attributes.new('twigmask','FLOAT','POINT')
        cols=m.data.color_attributes['COLOR_0'].data
        for i,item in enumerate(leaves.data):
            rgb=Vector(cols[i].color_srgb[:3])
            item.value=float(min((rgb-Vector(c)).length for c in ((.262,.201,.169),(.392,.333,.262)))<.022)
    branch=tree.nodes.new('ShaderNodeAttribute')
    branch.attribute_name='twigmask'
    cover=tree.nodes.new('ShaderNodeMath')
    cover.operation='MAXIMUM'
    tree.links.new(branch.outputs['Fac'],cover.inputs[0])
    tree.links.new(blend.outputs[0],cover.inputs[1])
    tree.links.new(cover.outputs[0],bsdf.inputs['Alpha'])
    for i,m in enumerate(models):
        m.location=((i%3-1)*13,(i//3)*22,0)
        if i==5:m.scale.z=.5
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=5
    scene.render.resolution_x=1080
    scene.render.resolution_y=720
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Light');scene.world.color=(.57,.63,.75)
    bpy.ops.object.light_add(type='SUN',location=(0,0,18))
    bpy.context.object.data.energy=2.52
    bpy.context.object.rotation_euler=(.51,-.49,.15)
    bpy.ops.object.camera_add(location=(4,-43,38))
    cam=bpy.context.object
    scene.camera=cam
    cam.data.type='ORTHO'
    cam.data.ortho_scale=47
    cam.rotation_euler=(Vector((0,11,4.8))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.use_stamp=False
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'wood.blend'))
    scene.render.filepath=str(out/'wood.png')
    bpy.ops.render.render(write_still=True)
