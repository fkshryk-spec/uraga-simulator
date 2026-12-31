"""Two bay landmarks. See MARTIS-SCENERY.md. Dimensions in metres."""
import bpy,sys
from math import sin,cos,tau,radians
from pathlib import Path
from mathutils import Vector
root=Path(__file__).resolve().parents[1]
out=root/'assets'/'harbor'
evidence=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else None
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.world=bpy.data.worlds.new('Sky')
scene.world.color=(.42,.52,.63)
scene.render.engine='CYCLES'
scene.cycles.samples=3
scene.cycles.use_denoising=False
scene.render.resolution_x=448
scene.render.resolution_y=400
scene.render.resolution_percentage=100
bpy.ops.object.light_add(type='SUN',rotation=(.38,-.5,-.7))
bpy.context.object.data.energy=2.8
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.type='ORTHO'
v,f,c=[],[],[]
def solid(loop,z0,z1,col,ratio=1):
    n=len(loop);a=len(v)
    v.extend((x,y,z0) for x,y in loop)
    v.extend((x*ratio,y*ratio,z1) for x,y in loop)
    f.extend([tuple(range(a+n-1,a-1,-1)),tuple(range(a+n,a+2*n))])
    f.extend((a+i,a+j,a+j+n,a+i+n) for i in range(n) for j in [(i+1)%n])
    c.extend([col]*(n+2))
def box(x,y,z,w,d,h,col,angle=0):
    solid([(x+u*cos(angle)-t*sin(angle),y+u*sin(angle)+t*cos(angle)) for u,t in
        [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]],z,z+h,col)
def drum(z,r,h,col,top=None,n=28):
    solid([(cos(tau*i/n)*r,sin(tau*i/n)*r) for i in range(n)],z,z+h,col,top/r if top else 1)
def emit(name,angle,dist,target):
    m=bpy.data.meshes.new(name);m.from_pydata(v,[],f);m.update()
    cols=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for poly,col in zip(m.polygons,c):
        rgb=tuple(((col>>s)&255)/255 for s in (16,8,0))+(1,)
        for i in poly.loop_indices:cols.data[i].color_srgb=rgb
    mat=bpy.data.materials.new(name);mat.use_nodes=True
    tree=mat.node_tree
    source=tree.nodes.new('ShaderNodeVertexColor');source.layer_name='COLOR_0'
    tree.links.new(source.outputs['Color'],tree.nodes.get('Principled BSDF').inputs['Base Color'])
    m.materials.append(mat)
    obj=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(obj)
    obj.rotation_euler.z=radians(angle)
    print(name,len(v),sum(len(a)-2 for a in f),min(t[2] for t in v),max(t[2] for t in v))
    if evidence:
        cam.location=(dist*.65,-dist,dist*.81)
        cam.rotation_euler=(Vector((0,0,target))-cam.location).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=dist
        scene.render.filepath=str(evidence/(name+('-block.png' if draft else '-model.png')))
        bpy.ops.render.render(write_still=True)
        bpy.ops.wm.save_as_mainfile(filepath=str(evidence/(name+('-kari.blend' if draft else '.blend'))))
    if not draft:
        bpy.ops.export_scene.gltf(filepath=str(out/('martis-'+name+'.glb')),export_format='GLB',export_yup=True,
            export_texcoords=False,export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE',
            export_all_vertex_colors=True,export_animations=False,export_cameras=False,export_lights=False)
    bpy.data.objects.remove(obj,do_unlink=True)
    v.clear();f.clear();c.clear()
draft='--block' in sys.argv
white=0xe5e6db;concrete=0xc5c6bf;sky=0x435967;metal=0x84898a;dark=0x334757
box(0,0,-11,28,20,19,white)
drum(7,4.7,20,white)
drum(27,4.7,3.4,concrete,9.3)
drum(30.4,9.3,4,sky,10.1)
drum(34.4,10.4,1,white)
if not draft:
    # Two lower storeys, inset windows and shallow hoods
    for side in [-1,1]:
        for level in [1.1,4.6]:
            box(0,side*10,level,25,.16,1.7,sky)
            for i in range(-5,6):
                box(i*2.37,side*10,level,.27,.24,1.72,white)
    for side in [-1,1]:
        for level in [1.1,4.6]:
            box(14*side,0,level,.16,14,1.7,sky)
            for i in range(-3,4):
                box(14*side,i*2.19,level,.24,.26,1.75,white)
    box(0,0,7.8,28.4,20.4,.51,concrete)
    box(-8,4,8,5,7,2.5,concrete)
    drum(29.9,9.8,.6,white)
    drum(34.2,10.65,.43,concrete)
    for i in range(28):
        a=tau*i/28
        box(9.36*cos(a),9.36*sin(a),30.38,.38,.18,4,white,a)
        box(10.2*cos(a),10.2*sin(a),35.2,.096,.096,1.1,metal,a)
        box(10.17*cos(a+tau/56),10.17*sin(a+tau/56),36.27,.095,2.33,.09,metal,a+tau/56)
    for j in range(4):
        for i in range(4):
            box(-1.15+i*.75,4.68,j*4.25+10,.5,.18,1.55,sky)
    drum(35.4,4.7,3.5,white)
    drum(38.9,5,.38,metal)
    drum(39.28,1.6,2.2,concrete)
    box(0,0,41.48,8.2,.77,.68,white,.32)
    for x,y,h in [(5,-3,8),(-6,3,6),(6,2,9),(-4,-6,6),(-6,-1,4.5)]:
        box(x,y,35.35,.29,.29,h,concrete)
        box(x,y,35.35+h,.112,.112,2.1,white)
        box(x,y,35.35,1.4,1.8,.66,metal)
    for y in [-1,1]:
        for i in range(3):
            box(0,y*4.73,18+i*2.6,1.15,.36,1.2,concrete)

emit('cape',-41,72,19)
brick=0x934638; trim=0xdccdb9
box(0,0,-5,67.52,52.58,24,concrete)
box(11,0,-5,46,63,24,concrete)
for sign in [-1,1]:
    box(15.5,sign*42.15,-5,49,23.7,24,brick)
box(0,0,19,67.52,52.58,83,white)
box(0,0,102,48,26,6.9,metal)
if not draft:
    for j in range(4):
        for side in [-1,1]:
            z=j*4.45
            box(34.06 if side==1 else -33.8,0,z+1,.17,48,3,sky)
            box(34.06 if side==1 else -33.8,0,z+4.1,.5,49,.4,trim)
    for i in range(-8,9):
        box(34.15,i*3,0,.47,.36,18.8,trim)
        box(-33.91,i*3,0,.47,.36,18.8,trim)
    box(36.7,0,5.2,5.3,30,.6,metal)
    for i in [-2,-1,1,2]:
        box(38.6,i*6,0,.48,.48,5.2,concrete)
    # Restored low wings; the office slab is set back on three sides.
    for s in [-1,1]:
        box(15.5,s*42.15,19,50.1,24.3,.8,trim)
        box(15.5,s*42.15,19.8,46.3,20,.43,metal)
        for j in range(4):
            z=j*4.45
            box(15.5,s*54,z+1,47,.24,3,sky)
            box(15.5,s*54,z+4.1,49,.6,.37,trim)
            box(40,s*42.15,z+1,.25,22,3,sky)
            box(40,s*42.15,z+4.1,.6,24,.37,trim)
        for i in range(14):
            x=-8+i*3.64
            box(x,s*54,0,.88,.94,18.6,brick)
            box(x,s*54,18,1.35,1.2,.89,trim)
        for i in range(7):
            box(40,s*(31+i*3.7),0,1,1,18.8,brick)
        # Office bands and slender mullions repeated at consistent bays
        for j in range(19):
            z=21+j*4.18
            col=[0x516571,0x496172,0x5d7481][j%3]
            box(0,s*26.31,z,63,.12,2.55,col)
            box(s*33.78,0,z,.12,48,2.55,col)
            box(0,s*26.31,z-.43,64,.32,.34,concrete)
            box(s*33.78,0,z-.43,.32,49,.34,concrete)
        for i in range(-10,11):
            box(i*3.08,s*26.32,19,.48,.48,82,white)
        for i in range(-8,9):
            box(s*33.78,i*2.91,19,.48,.48,82,white)
        box(0,s*26.31,100.2,67,.4,1.4,metal)
        box(0,s*13,103,42,.33,4.7,dark)
    for i in range(6):
        box(-22+i*8,0,102,1,26.7,6.9,concrete)

emit('civic',-32,175,47)
