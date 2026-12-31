"""Blender relief for the low waterfront. Coordinates inherited from coastal-buildings.
Roof details and palette interpret the local photographic survey, not measured elevations.
Run Blender background mode with -- <private preview folder> for the inspection view.
"""
import bpy, json, math, random, sys
from pathlib import Path
from mathutils import Vector
from math import hypot
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
root=Path(__file__).resolve().parents[1]
def read(name):
 return json.loads((root/'data'/(name+'.json')).read_text(encoding='utf-8'))
# A fitted oriented rectangle per site. Skip roof patches of the adjoining annexes.
addresses={
 (-8902,-5319):'hatch',(-8894,-5297):'office',(-8902,-5443):'hut',
 (-9086,-5421):'gable',(-9099,-5423):'three',(-9065,-5429):'hut',
 (-9026,-5509):'cream',(-9015,-5484):'gable',(-9019,-5496):'hut',
 (-8995,-5465):'office',(-9057,-5539):'hut',(-9038,-5560):'gable',(-9064,-5591):'cream',
 (-9075,-5111):'office',(-9066,-5101):'cream',(-9053,-5116):'hut',(-9303,-5102):'three',
 (-8685,-5568):'hut',(-8679,-5591):'green',(-8686,-5586):'hut',(-8660,-5604):'office',
 (-8632,-5622):'rust',(-8595,-5691):'three',(-8534,-5743):'cream',
 (-8739,-5613):'hut',(-8818,-5597):'hut',(-8822,-5603):'hut'
}
terrain=read('terrain')
p=terrain['positions'];F=terrain['indices']
patch=[]
for i in range(0,len(F),3):
 a,b,c=[3*n for n in F[i:i+3]]
 if not -9700<p[a]<-8100 or not -6200<p[a+2]<-4600:continue
 u,v=p[b]-p[a],p[b+2]-p[a+2]
 r,t=p[c]-p[a],p[c+2]-p[a+2]
 det=u*t-v*r
 if abs(det)>1e-8:patch.append((a,b,c,u,v,r,t,det))
def land(x,z):
 for a,b,c,u,v,r,t,det in patch:
  dx,dz=x-p[a],z-p[a+2]
  m,n=(dx*t-dz*r)/det,(dz*u-dx*v)/det
  if min(m,n,1-m-n)>=-1.e-7:return 2.1+1.48*((1-m-n)*p[a+1]+m*p[b+1]+n*p[c+1])
 return 2.1

material=bpy.data.materials.new('Coast')
material.use_nodes=True
attr=material.node_tree.nodes.new('ShaderNodeVertexColor');attr.layer_name='COLOR_0'
bs=material.node_tree.nodes.get('Principled BSDF')
material.node_tree.links.new(attr.outputs['Color'],bs.inputs['Base Color'])
material.use_backface_culling=False
rng=random.Random(771)
dark=0x4d4b49
trim=0xbfb8a6
def make(row):
 h,ox,oz,*verts=row
 kind=addresses[ox,oz]
 ring=list(zip(verts[::2],verts[1::2]))
 def footprint(a,b):
  dx,dz=b[0]-a[0],b[1]-a[1]
  length=hypot(dx,dz)
  dx,dz=dx/length,dz/length
  x0,x1=minmax([(x*dx+z*dz)/2 for x,z in ring])
  z0,z1=minmax([(z*dx-x*dz)/2 for x,z in ring])
  return ((x1-x0)*(z1-z0),ox+dx*(x1+x0)/2-dz*(z1+z0)/2,oz+dz*(x1+x0)/2+dx*(z1+z0)/2,x1-x0,z1-z0,dx,dz)
 def minmax(v):return min(v),max(v)
 _,cx,cz,L,W,ax,az=min(footprint(a,b) for a,b in zip(ring,ring[1:]+ring[:1]) if a!=b)
 if L<W:ax,az,L,W=-az,ax,W,L
 if az<0:ax,az=-ax,-az
 # Stay clear of irregular attached lots.
 L*=.955;W*=.944
 if kind=='three' and W>22:W*=.92
 def xy(x,z):return cx+x*ax-z*az,cz+x*az+z*ax
 Hs=[land(*xy(x*L/4,z*W/4)) for z in range(-2,3) for x in range(-2,3)]
 base=max(Hs)+.09
 skirt=min(Hs)-base-.42
 V=[];pts={};polys=[];colors=[]
 def face(col,*P):
  ids=[]
  for u,v,y in P:
   x,z=xy(u,v)
   key=tuple(round(a,4) for a in [x+8900,-z-5400,y+base])
   if key not in pts:pts[key]=len(V);V.append(key)
   ids.append(pts[key])
  polys.append(ids);colors.append(col)
 def block(x,z,y,l,w,ht,c):
  x0=x-l/2;x1=x+l/2;z0=z-w/2;z1=z+w/2
  r=[(x0,z0),(x0,z1),(x1,z1),(x1,z0)]
  for a,b in zip(r,r[1:]+r[:1]):face(c,(*a,y),(*b,y),(*b,y+ht),(*a,y+ht))
  face(c,*[(*a,y+ht) for a in r])
 def hood(x,z,y,l,w,c):
  block(x,z,y-.12,l,w,.13,c)
  block(x,z,y-.22,l,w*.65,.105,dark)
 def sash(x,z,y,l,ht):
  front=-1 if z<0 else 1
  face(0x47545b,(x-l/2,z,y),(x+l/2,z,y),(x+l/2,z,y+ht),(x-l/2,z,y+ht))
  for k in range(1,max(2,int(l/1.2))):
   u=x-l/2+l*k/max(2,int(l/1.2))
   face(0x9e9a8e,(u-.04,z+front*.03,y),(u+.04,z+front*.03,y),(u+.04,z+front*.03,y+ht),(u-.04,z+front*.03,y+ht))
  block(x,z,y-.09,l+.15,.19,.09,trim)
 off=kind=='office'
 bays=3 if kind=='three' else 1
 pitch=0 if kind in ('hut','hatch') else min(h*.285,W/bays*.205)
 eave=h-pitch
 wall=0xe4decc if kind in ('hatch','cream') else 0xd3d2c6 if off else 0xc8c3b5
 cap=0x90858a if kind in ('three','cream') else 0x86756a
 block(0,0,skirt,L,W,.36-skirt,0x81786e)
 block(0,0,.36,L,W,eave-.36,wall)
 if kind=='green':wall=0x548468;cap=0x527459
 for j in range(bays):
  mid=(j+.5-bays/2)*W/bays
  w=W/(2*bays)
  if pitch:
   for sign in [-1,1]:
    u=sign*L/2
    face(wall,(u,mid-w,eave),(u,mid+w,eave),(u,mid,h))
    q=mid+sign*(w+.18)
    end=L/2+.35
    face(cap,(-end,mid,h),(-end,q,eave-.075),(end,q,eave-.075),(end,mid,h))
    face(0x453b37,(-end,q,eave-.075),(end,q,eave-.075),(end,q,eave-.25),(-end,q,eave-.25))
    for s in [-1,1]:
     face(0x543c34,(s*end,mid,h),(s*end,q,eave-.075),(s*end,q,eave-.26),(s*end,mid,h-.19))
    for k in range(1,max(2,int(L/1.37))):
     x=-end+k*end*2/max(2,int(L/1.37))
     width=rng.uniform(.05,.14)
     color=rng.choice((0x998e88,0x756c67,0xa49c91))
     if kind=='rust':color=rng.choice((0x975332,0x845038,0xbb8c65));width=rng.uniform(.4,1.1)
     face(color,(x,mid,h+.02),(x,q,eave-.055),(x+width,q,eave-.055),(x+width,mid,h+.02))
    # Deep door recess, fascia and louver on both short ends.
    door=min(4,w*1.04)
    top=min(3.4,eave-.29)
    block(u,mid,.32,.09,door,top-.32,0x777470)
    block(u+sign*.06,mid,.35,.07,door-.28,top-.6,0xa59e94)
    hood(u+sign*.31,mid,top,.82,door+.45,0x767166)
    block(u+sign*.04,mid,eave-.33,.14,w*.44,.63,0x69655b)
    for k in (-1,0,1):block(u+sign*.115,mid,eave-.26+.22*k,.06,w*.45,.048,trim)
   block(0,mid,h,L+.72,.31,.082,trim)
  else:
   hood(0,mid,h+.12,L+.52,W+.54,0xbfbdb1)
   for k in range(1+int(L/8)):
    x=-L/2+(k+.5)*L/(1+int(L/8))
    block(x,mid,h+.1,1.37,1.15,.65,trim)
    block(x,mid,h+.45,1.63,1.32,.18,0x877e76)
 for sign in (-1,1):
  z=sign*W/2
  panels=max(2,round(L/4.8))
  for j in range(panels+1):
   x=-L/2+L*j/panels
   block(x,z,.25,.2,.32,eave-.3,0xaaa597)
   if j==panels:continue
   x+=L/(2*panels)
   if kind=='hatch' or (not off and j%4==1):
    block(x,z,.4,L/panels*.73,.14,eave-.92,0x928e82)
    hood(x,z+sign*.43,eave-.53,L/panels*.9,1,0x8d8276)
   else:
    sash(x,z+sign*.05,.97,L/panels*.62,1)
    if off:sash(x,z+sign*.05,eave-.9,L/panels*.72,.71)
  if off:hood(0,z+sign*.3,2.4,L+.2,.81,0xa1988a)
 m=bpy.data.meshes.new('Wharf');m.from_pydata(V,[],polys)
 m.update();m.validate()
 assert len(colors)==len(m.polygons)
 co=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
 for p,c in zip(m.polygons,colors):
  rgba=tuple(((c>>s)&255)/255 for s in [16,8,0])+(1.,)
  for i in p.loop_indices:co.data[i].color_srgb=rgba
 m.materials.append(material)
 o=bpy.data.objects.new('Coast_%s_%s'%(-ox,-oz),m)
 bpy.context.collection.objects.link(o)
 print('STRUCTURE',ox,oz,kind,round(L,1),round(W,1),round(base,2),round(skirt,2),len(m.polygons))

for row in read('coastal-buildings')['roofs']:
 if tuple(row[1:3]) in addresses:make(row)
assert len(addresses)==len(bpy.context.scene.objects)
bpy.context.view_layer.update()
bpy.ops.export_scene.gltf(filepath=str(root/'assets'/'harbor'/'visit-buildings.glb'),export_format='GLB',
    export_yup=True,export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False)
if '--' in sys.argv:
 out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
 scene=bpy.context.scene
 scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=True
 scene.render.resolution_x=1080;scene.render.resolution_y=640;scene.render.resolution_percentage=100
 scene.world=bpy.data.worlds.new('Studio');scene.world.color=(.46,.52,.63)
 bpy.ops.object.light_add(type='SUN',location=(0,0,18));bpy.context.object.data.energy=3.27
 bpy.context.object.rotation_euler=(.47,-.55,.2)
 bpy.ops.object.camera_add(location=(-106,-61,69))
 cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=78
 cam.rotation_euler=(Vector((-192,22,21))-cam.location).to_track_quat('-Z','Y').to_euler()
 scene.render.use_stamp=False
 bpy.ops.wm.save_as_mainfile(filepath=str(out/'banks.blend'))
 scene.render.filepath=str(out/'banks.png');bpy.ops.render.render(write_still=True)
