"""Open motor launch. Blender 4.5 background, run with -- <preview directory>.
Metres in +Y forward, +Z up. glTF export +Y up, -Z forward. Water at z=0.
Grey sheer, pale rubbing strake, short spray rail, pointed stem and raked
transom are traced from the available side and quarter views. No unit ID.
The operating figure and wheel are stylised game indicators. Approximations
inside the coaming are plain surfaces, not an asserted equipment layout.
"""
import bpy
import math,sys
from math import pi,sin,cos
from pathlib import Path
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
root=Path(__file__).resolve().parents[1]
surface=bpy.data.materials.new('Paint')
surface.use_nodes=True
attr=surface.node_tree.nodes.new('ShaderNodeVertexColor')
attr.layer_name='COLOR_0'
bsdf=surface.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Roughness'].default_value=.68
surface.node_tree.links.new(attr.outputs['Color'],bsdf.inputs['Base Color'])
V=[];F=[];P=[];weld={}
def face(c,*points):
    ids=[]
    for p in points:
        p=tuple(round(v,5) for v in p)
        if p not in weld:weld[p]=len(V);V.append(p)
        if weld[p] not in ids: ids.append(weld[p])
    if len(ids)>2:F.append(ids);P.append(c)
def rod(c,p,q,r,r2=None,n=8):
    p,q=Vector(p),Vector(q)
    w=(q-p).normalized()
    u=w.cross(Vector((1,0,0) if abs(w.z)>.96 else (0,0,1))).normalized()
    v=w.cross(u)
    a=[u*cos(i*2*pi/n)+v*sin(i*2*pi/n) for i in range(n)]
    b=[p+s*r for s in a];t=[q+s*(r2 or r) for s in a]
    for i in range(n):face(c,b[i-1],b[i],t[i],t[i-1])
    face(c,*reversed(b));face(c,*t)
def cable(c,path,r,n=7):
    for a,b in zip(path,path[1:]):rod(c,a,b,r,n=n)
def oval(c,p,x,y,z,start=-pi/2,end=pi/2,n=12):
    def point(t,s):
        a=s*2*pi/n
        return (p[0]+x*cos(a)*cos(t),p[1]+y*sin(a)*cos(t),p[2]+z*sin(t))
    for i in range(6):
        f=start+(end-start)*i/6;t=start+(end-start)*(i+1)/6
        for j in range(n):face(c,point(f,j),point(f,j+1),point(t,j+1),point(t,j))
def loft(c,rows,closed=False):
    for a,b in zip(rows,rows[1:]):
        for ix in range(0 if closed else 1,len(a)):
            face(c,a[ix-1],a[ix],b[ix],b[ix-1])
# Section offsets. Each vertical band has its own rake, flare and deadrise.
# Approx 450 by 99 pixel side elevation, depth to length about 0.22.
profiles=[ # y  half-beam  rail  keel  chine  keel-setback  chine-setback
 (-3.86,1.121,1.005,-.280,.114,0,0),
 (-3.36,1.166,.950,-.356,.079,0,0),
 (-2.72,1.226,.896,-.455,.036,0,0),
 (-2.02,1.287,.865,-.535,-.013,0,0),
 (-1.27,1.344,.844,-.602,-.059,0,0),
 (-.52,1.369,.841,-.635,-.082,0,0),
 (.17,1.37,.848,-.642,-.095,0,0),
 (.86,1.322,.871,-.630,-.094,0,0),
 (1.39,1.235,.904,-.611,-.051,.021,.005),
 (1.93,1.088,.946,-.587,.010,.038,.009),
 (2.34,.94,.982,-.563,.065,.057,.022),
 (2.74,.750,1.023,-.509,.126,.112,.041),
 (3.11,.535,1.067,-.422,.192,.156,.071),
 (3.38,.362,1.106,-.292,.243,.245,.110),
 (3.64,.204,1.150,-.024,.351,.299,.145),
 (3.792,.098,1.181,.284,.507,.341,.171),
 (3.89,0.,1.204,.525,.678,.273,.196)]
navy=0x283039;gray=0x858e98;inside=0x697782;edge=0xf4f2e6
def section(p,s):
    y,x,h,k,g,r,t=p
    return [(0,y-r,k),(s*x*.272,y-r*.94,.73*k+.27*g),(s*x*.64,y-t*.6-r*.4,.6*g+.4*k),
            (s*x*.888,y-t,g),(s*x*.94,y-t*.54,g*.53+h*.47),(s*x*.987,y,h-.068),
            (s*x,y,h),(s*x*.869,y,h-.023),(s*x*.826,y,.59*h+.113),(s*x*.749,y,.201+.035*h),
            (0,y,.201+.035*h)]
for s in (-1,1):
    side=[section(p,s) for p in profiles]
    for j in (7,8,9,10):
        x,y,z=side[0][j];side[0][j]=(x,y+.076,z)
    for j,c in enumerate([0x404a55,0x505c66,0x5c6872,0x84909a,gray,0x39414a,0xabb2b7,inside,inside,0x4c565e]):
        edgepath=[row[j:j+2][::-s] for row in (side[:10] if j>=7 else side)]
        loft(c,edgepath)
    # Gray transom remains above the shadow line of the bottom.
    transom=side[0]
    face(gray,*transom[:7][::s],(0,-3.86,1.005))
    face(inside,*transom[6:][::s],(0,-3.86,1.005))
    cable(edge,[row[6] for row in side],.047)
    # Short external rub rail terminates well before the stem.
    cable(edge,[(row[4][0]+s*.008,row[4][1],row[4][2]+.045) for row in side[4:13]],.039)
    # Small near-horizontal shoulder along the turn of the bilge.
    cable(0x57636d,[row[3] for row in side[:14]],.014,5)
    # Joined forward lip over the narrow part of the sheer.
    loft(0x939ba2,[[row[7],(0,row[7][1],row[7][2]+.018)][::-s] for row in side[9:]])
    face(inside,(0,side[9][7][1],side[9][7][2]+.018),*side[9][7:][::-s])
rod(edge,(-1.12,-3.86,1.005),(1.12,-3.86,1.005),.047)
# Narrow coaming, with dark recessed panels. Rear end entirely open.
for s in (-1,1):
    rod(0xbfc6cc,(s*.67,2.032,.924),(s*.67,2.032,1.394),.018)
    rod(0xbfc6cc,(s*.67,2.032,1.394),(s*.67,2.48,1.402),.018)
    rod(0xbfc6cc,(s*.67,2.48,1.402),(s*.67,2.48,.951),.018)
    rod(0xc4cbd0,(s*1.145,-2.57,.847),(s*1.145,-2.57,1.125),.033)
# Low covered central housing. Do not imply a cabin or a roof where none is visible.
def shell(path):
    rows=[]
    for z,w,y1,y2 in path:
        rr=.096
        rows.append([(w-rr,y1,z),(w,y1+rr,z),(w,y2-rr,z),(w-rr,y2,z),
                     (-w+rr,y2,z),(-w,y2-rr,z),(-w,y1+rr,z),(-w+rr,y1,z)])
    for j,(a,b) in enumerate(zip(rows,rows[1:])):loft((inside,0x4e545b,0x69717b)[min(j,2)],[a,b],True)
    face(0x666f77,*rows[-1])
shell([(.20,.578,-.623,1.073),(.791,.563,-.561,1.055),(.882,.583,-.568,1.064),
       (1.054,.551,-.444,.776),(1.102,.507,-.413,.720)])
# Steering position is a game symbol. It carries a seated figure rather than any identifying detail.
rod(0x525d6a,(0,-.39,.774),(0,-.645,1.328),.115,.068)
rod(0x383c43,(0,-.645,1.297),(0,-.791,1.381),.035)
def ring(a):return (.219*cos(a),-.791+.08*sin(a),1.381+.204*sin(a))
cable(navy,[ring(2*pi*i/18) for i in range(19)],.019)
for i in range(3):rod(0xb7bfc7,(0,-.791,1.381),ring(i*2*pi/3),.014)
rod(0x4c5760,(0,-1.365,.222),(0,-1.365,.571),.093)
oval(navy,(0,-1.353,.610),.326,.298,.092)
jacket=0x374958;life=0xe6873d;skin=0xcda684
for s in (-1,1):
    rod(jacket,(s*.131,-1.325,.719),(s*.156,-.897,.734),.119,.096)
    rod(jacket,(s*.156,-.897,.734),(s*.151,-.943,.320),.096,.07)
    oval(navy,(s*.151,-.86,.301),.091,.175,.068)
rod(jacket,(0,-1.356,.691),(0,-1.291,1.261),.171,.208,n=12)
oval(life,(0,-1.314,1.141),.258,.221,.337)
rod(0xf5dfb3,(0,-1.321,1.081),(0,-1.314,1.132),.25,.254,12)
for s in (-1,1):
    rod(jacket,(s*.208,-1.254,1.312),(s*.314,-1.103,1.144),.089,.071)
    rod(jacket,(s*.314,-1.103,1.144),(s*.215,-.817,1.373),.071,.054)
    oval(skin,(s*.215,-.817,1.373),.059,.052,.072)
    rod(0xf5dbb0,(s*.125,-1.484,1.184),(s*.135,-1.429,1.352),.041)
oval(skin,(0,-1.284,1.577),.151,.149,.183)
oval(0x3d3630,(0,-1.356,1.592),.149,.125,.158)
for s in (-1,1):oval(0x3d3630,(s*.057,-1.143,1.567),.014,.011,.019,n=8)
oval(0xecebdd,(0,-1.284,1.634),.182,.176,.158,0,pi*.5)
rod(0xf6f4ed,(0,-1.266,1.613),(0,-1.266,1.643),.201,.2,16)
m=bpy.data.meshes.new('VisitLaunch')
m.from_pydata(V,[],F)
m.validate();m.update()
assert len(P)==len(m.polygons)
co=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
for p,c in zip(m.polygons,P):
    value=tuple(((c>>s)&255)/255 for s in [16,8,0])+(1.,)
    for i in p.loop_indices:co.data[i].color_srgb=value
m.materials.append(surface)
o=bpy.data.objects.new('VisitLaunch',m)
bpy.context.collection.objects.link(o)
bpy.context.view_layer.update()
print('MODEL',tuple(round(t,3) for t in o.dimensions),len(m.vertices),sum(len(p.vertices)-2 for p in m.polygons))
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'harbor'/'visit-launch.glb'),export_format='GLB',
    export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False)
if '--' in sys.argv:
    out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
    scene=bpy.context.scene
    scene.render.engine='CYCLES'
    scene.cycles.samples=4
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1060;scene.render.resolution_y=528
    scene.render.resolution_percentage=100
    scene.world=bpy.data.worlds.new('Studio');scene.world.color=(.31,.42,.53)
    bpy.ops.object.light_add(type='SUN',location=(0,0,18))
    bpy.context.object.data.energy=2.83
    bpy.context.object.rotation_euler=(.44,-.65,.2)
    bpy.ops.object.camera_add(location=(-19,10,7))
    cam=bpy.context.object
    scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=9.36
    for view,p in [('profile',(-24,1,1.55)),('launch',(-20,10,7.7)),('quarter',(18,-12,8))]:
        cam.location=p
        cam.rotation_euler=(Vector((0,0,.53))-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath='//results/'+view+'.png';scene.render.use_stamp=False
        if view=='launch':bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'launch.blend'))
        scene.render.filepath=str(out/(view+'.png'));bpy.ops.render.render(write_still=True)
