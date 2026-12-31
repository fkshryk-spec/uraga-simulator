"""Blender 4.5 -b --factory-startup --python nishi.py -- output-folder [--export]
Draft only. Geographic sources and assumptions in TANE-PORTS.md.
"""
import bpy, pathlib, json, sys, math
from math import cos,sin,pi,atan2,hypot
from mathutils import Vector
from pathlib import Path
dest=Path(sys.argv[sys.argv.index('--')+1]).resolve()
here=Path(__file__).resolve().parent
aids=here.parent.parent/'data'/'ryukyu-aids.json'
origin=[130+58/60+57/3600,30+44/60+37/3600]
scale=111320*cos(pi*32/180)
def proj(x,y):return Vector(((x-origin[0])*scale,(y-origin[1])*110950))
def ll(q):return [round(origin[0]+q.x/scale,8),round(origin[1]+q.y/110950,8)]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
verts=[];faces=[];cols=[];outlines=[];meta=[]
def prism(low,high,z,h,color):
 n=len(low); base=len(verts)
 for ring,level in [(low,z),(high,h)]:
  for p in ring:
   verts.append((*p,level));cols.append([((color>>t)&255)/255 for t in (16,8,0)]+[1])
 for i in range(n):
  a=base+i;b=base+(i+1)%n;faces.append((a,b,b+n,a+n))
 faces.append(list(range(base+n,base+2*n)))
 faces.append(list(reversed(range(base,base+n))))
def bar(a,b,w,z,h,col,outline=False):
 d=b-a;v=Vector((-d.y,d.x)).normalized()*w/2
 ring=[a-v,b-v,b+v,a+v]
 if outline:outlines.append([ll(p) for p in ring+ring[:1]])
 prism(ring,ring,z,h,col)
def taper(q,r,s,z,h,col,n=16):
 def ring(r):return [q+Vector((cos(i*2*pi/n),sin(i*2*pi/n)))*r for i in range(n)]
 prism(ring(r),ring(s),z,h,col)
def group(name):
 m=bpy.data.meshes.new(name)
 m.from_pydata(verts,[],faces);m.update()
 ob=bpy.data.objects.new(name,m);bpy.context.collection.objects.link(ob)
 attr=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
 attr.data.foreach_set('color_srgb',[v for row in cols for v in row])
 mat=bpy.data.materials.new(name);mat.use_nodes=True
 nd=mat.node_tree.nodes.new('ShaderNodeVertexColor');nd.layer_name='Color'
 mat.node_tree.links.new(nd.outputs[0],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 m.materials.append(mat)
 meta.append(dict(name=name,faces=len(faces)))
 verts.clear();faces.clear();cols.clear()
red=0xbf2724; pale=0xdacfc1;coal=0x2d4049
for k,points,w,h in [
 ('Offshore',[origin,[130.982205,30.7429],[130.9819651,30.7323927],[130.9809351,30.7312307]],18,4.7),
 ('South',[[130.9825230,30.731489],[130.9819436,30.727136]],12,3.9),
 ('North',[[130.9850979,30.7406554],[130.9856987,30.7406554],[130.9870076,30.7411349]],18,4.1)]:
 pts=[proj(*p) for p in points];legs=[]
 for a,b in zip(pts,pts[1:]):
  d=(b-a).normalized();n=Vector((-d.y,d.x));shift=n*(-.38*w)
  bar(a-d*2,b+d*2,w,-3,h,0x99998f,True)
  bar(a+shift,b+shift,w*.19,h,h+.83,0xb7b4a9)
  legs.append([ll(a),ll(b),round((b-a).length,1),round(math.degrees(atan2(d.x,d.y))%360,1)])
 group(k);meta[-1].update(width=w,height=h,legs=legs)
q=Vector((0,0))
taper(q,8,8,-3,5.2,0xcbc6be)
outlines.append([ll(Vector((cos(i*pi/8),sin(i*pi/8)))*8) for i in range(17)])
taper(q,3.7,3.3,5.2,6.5,pale)
taper(q,1.72,1.47,6.5,15.2,red)
for dx in (-2.1,2.1):
 p=Vector((dx,0))
 taper(p,.71,.71,6.25,12.6,red)
 taper(p,.72,.02,12.6,14.4,red)
taper(q,1.56,2.18,14.8,15.4,red)
taper(q,2.22,2.22,15.4,15.65,red)
taper(q,1.19,1.19,15.65,16.62,red)
taper(q,.84,.84,16.62,17.38,0xeda588)
taper(q,1,.03,17.38,18.94,red)
group('Rocket')
# Central west quay and freight apron. Rendered at game tide datum.
p=proj(130.98737,30.73295);v=Vector((-.03,-1)).normalized()
bar(p+Vector((6,0)),p+Vector((6,0))+v*260,11,-2,3.1,0xaeaaa1)
bar(p+Vector((31,0)),p+Vector((31,0))+v*251,43,2.45,3.04,0x8e9694)
group('Central')
# Approximate pad and winch bridge for the passenger terminal.
p=proj(130.9897757,30.7309172); v=Vector((.9,.435)).normalized();n=Vector((-v.y,v.x))
bar(p-v*29,p+v*29,11,-1,1.27,coal,True)
bar(p-v*29,p+v*29,10.5,1.27,1.57,pale)
for i in [-22,-6,6,22]:
 taper(p+v*i-n*5.46,.63,.63,0,1.81,0x191e23,8)
 taper(p+v*i-n*4.62,.29,.29,1.57,2,0xe09c3b,8)
for i in [-22,22]:taper(p+v*i+n*4.4,.63,.63,-2.3,4.7,coal)
bar(p+n*4,p+n*40,5,1.48,2.98,0x93acbc,True)
group('Float')
a=p+n*61
bar(a-v*38,a+v*38,25,2.15,10.3,0xded8c9)
bar(a-v*37,a+v*37,25.4,6,8.7,0x456876)
bar(a-v*40,a+v*40,29,10.3,11.4,0x648596)
group('FerryTerminal')
dest.mkdir(parents=True,exist_ok=True)
if '--export' not in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'kari.blend'),compress=True)
else:
 bpy.ops.export_scene.gltf(filepath=str(here/'nishi.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_extras=False)
marks=json.loads(aids.read_text(encoding='utf8'))
marks['marks']=[m for m in marks['marks'] if m['name']!='西之表港沖防波堤北灯台']
marks['marks'].append(dict(name='西之表港沖防波堤北灯台',en='Nishinoomote Offshore Breakwater N',lon=origin[0],lat=origin[1],source='https://www.kaiho.mlit.go.jp/10kanku/toudai/toudai/nisiomotekita.html',type='lighthouse',color='red',character='Fl(2)',fixture=True,focusHeight=17,rangeListed=True,light=dict(period=6,tint='red',rangeNm=7,intervals=[[0,.5],[1.5,2]])))
marks['nishi']=dict(origin=origin,outlines=outlines)
if '--export' in sys.argv:aids.write_text(json.dumps(marks,ensure_ascii=False,separators=(',',':')),encoding='utf8')
(dest/'geometry.json').write_text(json.dumps(dict(groups=meta,**marks['nishi']),indent=1),encoding='utf8')
