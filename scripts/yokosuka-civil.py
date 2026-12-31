"""Public coastal facilities. See YOKOSUKA-CIVIL.md. Dimensions in metres."""
import bpy,sys,json
from math import atan2,hypot,sin,cos,tau,radians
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

        bpy.ops.wm.save_as_mainfile(filepath=str(evidence/(name+('-kari.blend' if draft else '.blend'))))
    if not draft:
        bpy.ops.export_scene.gltf(filepath=str(out/('civil-'+name+'.glb')),export_format='GLB',export_yup=True,
            export_texcoords=False,export_normals=True,export_materials='EXPORT',export_vertex_color='ACTIVE',
            export_all_vertex_colors=True,export_animations=False,export_cameras=False,export_lights=False)
    bpy.data.objects.remove(obj,do_unlink=True)
    v.clear();f.clear();c.clear()
draft=False
sites=json.loads((root/'data'/'yokosuka-civil.json').read_text(encoding='utf-8'))
rail,cap,water,dry,amber,black=0xe2e5de,0xb0b0a8,0x35423e,0x868680,0xf8bb42,0x283137
def segments(site,origin):
    p=[((u-139.75)*91000-origin[0],(w-35.25)*111000+origin[1]) for u,w in site['points']]
    for (x,y),(a,b) in zip(p,p[1:]):
        t=atan2(b-y,a-x)
        def part(u,v,z,l,w,h,col):
            box(x+u*cos(t)-v*sin(t),y+v*cos(t)+u*sin(t),z,l,w,h,col,t)
        yield part,hypot(b-y,a-x),site['width']
for i,site in enumerate(sites[:2]):
    for b,l,w in segments(site,(-5210,-3910)):
        z=1.47 if not i else 1.51
        b(l/2,0,z-.33,l,w,.33,0x697276)
        b(l/2,0,z,l,w,.08,cap)
        n=round(l/2)
        for j in range(1,n):
            b(l*j/n,0,z+.08,.04,w,.008,0x818583)
        for s in (1,-1):
            d=s*(w/2-.22)
            b(l/2,d,z+.081,l,.13,.01,amber)
            if i or s==1:
                for level in (.56,1.14):
                    b(l/2,d,z+level,l,.075,.075,rail)
                for j in range(n+1):b(j*l/n,d,z,.09,.09,1.18,rail)
        if not i:
            b(l/2,0,-1,l,w-.12,2.12,0x435970)
            b(l/2,0,1.1,l,w+.05,.12,0xf0e4c6)
            for j in range(8):
                u=(j+.5)*l/8
                b(u,-w/2-.08,-.12,.72,.27,1.5,black)
                b(u,-w/2-.25,.12,.39,.15,1.08,0x181f25)
                b(u,w/2-.54,1.55,.28,.28,.31,black)
                b(u,w/2-.54,1.86,.46,.35,.09,amber)
            for u in [1.5,l-1.5]:
                for s in [-1,1]:
                    b(u,s*2.9,-1,.55,.55,4.4,black)
                    b(u,s*2.9,3.4,.57,.57,.24,rail)
            for u in [3,l-3]:
                b(u,2.8,1.55,.13,.14,1.58,rail)
                b(u,2.8,2.27,.95,.4,.74,0xe5652b)
                b(u,2.58,2.46,.48,.06,.36,rail)
        else:
            for j in range(9):
                u=(j+.5)*l/9
                for s in [-1,1]:
                    b(u,s*(w/2-.4),-1,.46,.46,2.17,water)
                b(u,0,.87,.61,w+.26,.34,dry)
emit("saru",0,125,2)
for i,site in enumerate(sites[2:]):
    for j,(b,l,w) in enumerate(segments(site,(-1490,-1520))):
        b(l/2,0,-1,l+w*.58,w,2.02,water)
        b(l/2,0,.72,l+w*.58,w,1.58,dry)
        side=-1 if i==0 else 1
        n=max(1,round(l/7))
        for k in range(n):
            u=l*(k+.5)/n
            b(u,0,2.3,l/n-.075,w+.12,.32,[cap,0xa4a6a2,0xb8b7ae,0xbdbfb4][k%4])
            if j or k:
                b(u,side*(w/2-.55),2.62,l/n-.05,.94,.74,0x979992)
                b(u,side*(w/2-.55),3.36,l/n-.05,.99,.08,cap)
            b(u,0,.6,.11,w+.05,1.7,0x717270)
            if k%6==3:
                y=-side*(w/2+.23)
                for x in (-.36,.36):
                    b(u+x,y,-.4,.087,.087,3.65,0xd7922c)
                    b(u+x,y+side*.32,3.25,.087,.72,.09,amber)
                    b(u+x,y+side*.63,2.62,.087,.087,.63,amber)
                for step in range(9):b(u,y,step*.31,.79,.07,.07,amber)
        if not j:
            b(0,0,-1,7.95,7.37,2.2,water)
            b(0,0,1.2,7.95,7.37,1.47,dry)
            b(0,0,2.67,8,7.44,.15,cap)
            if i==0:
                for k in range(4):b(0,0,2.82+k*.37,6.5-k*.59,6.3-k*.59,.37,cap if k%2 else dry)
emit("run",0,285,2)
