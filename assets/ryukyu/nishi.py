"""Blender 4.5 -b --factory-startup --python nishi.py -- output-folder [--export]
Nishinoomote passenger berth. Geographic sources in TANE-PORTS.md.
Source geometry in east/north metres on the simulator's 32-degree plane.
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
# City facility table 6-3: C-5-1, 40 m x 2 berthing faces on one float.
# https://www.city.nishinoomote.lg.jp/material/files/group/3/1-3_shiryou_1-7syusei.pdf#page=63
# Plan: https://www.pref.kagoshima.jp/ah09/infra/port/minato/cruising/documents/10642_20230113112231-1.pdf
# Footprints and roof colours estimated from GSI seamlessphoto at z18:
# 226455/107537, 226455/107536 and 226456/107536. Heights, deck fittings,
# supports and roof profiles are illustrative. No copied textures or logos.
def rod(a,b,w,col):
 # A small rectangular member along a 3-D line, cross-section normal to it.
 d=(b-a).normalized()
 if abs(d.z)>.999: u=Vector((w/2,0,0))
 else: u=Vector((-d.y,d.x,0)).normalized()*w/2
 v=d.cross(u); j=len(verts)
 for q in [a,b]:
  for p in [q-u-v,q+u-v,q+u+v,q-u+v]:
   verts.append(tuple(p));cols.append([((col>>t)&255)/255 for t in (16,8,0)]+[1])
 for i in range(4):
  k=j+(i+1)%4;faces.append((j+i,k,k+4,j+i+4))
 faces.append((j+3,j+2,j+1,j));faces.append((j+4,j+5,j+6,j+7))
def at(q,h):return Vector((q.x,q.y,h))
def roof(a,b,w,h0,h1,rise,tint):
 # Several longitudinal facets give the canopy a shallow crown and eaves.
 t=(b-a).normalized();r=Vector((t.y,-t.x))
 for i in range(6):
  u=i/3-1;v=(i+1)/3-1
  j=len(verts)
  for q,z in [(a,h0),(b,h1)]:
   for s in [u,v]:
    for hh in [z+rise*(1-s*s),z+rise*(1-s*s)-.14]:
     verts.append((*list(q+r*(w*.5*s)),hh))
     c=tint if hh>z+rise*(1-s*s)-.07 else 0xb3b9b9
     cols.append([((c>>t)&255)/255 for t in (16,8,0)]+[1])
  for face in [(0,2,6,4),(5,7,3,1),(1,3,2,0),(4,6,7,5),(0,4,5,1),(3,7,6,2)]:
   faces.append(tuple(j+i for i in face))
def walkway(a,b,w,h0,h1,span=5):
 t=(b-a).normalized();r=Vector((t.y,-t.x))
 n=max(2,math.ceil((b-a).length/span))
 # Bridge slab inclines between floating deck and land. Prism levels here
 # follow the two ends of the bridge rather than a level floor.
 j=len(verts)
 for q,z in [(a,h0),(b,h1)]:
  for pt,ht in [(q-r*w/2,z),(q+r*w/2,z),(q+r*w/2,z-.42),(q-r*w/2,z-.42)]:
   verts.append((*pt,ht));cols.append([.63,.68,.69,1])
 for face in [(0,1,5,4),(7,6,2,3),(0,3,2,1),(4,5,6,7),(0,4,7,3),(1,2,6,5)]:
  faces.append(tuple(j+i for i in face))
 for side in (-1,1):
  shift=r*((w*.5-.13)*side)
  for i in range(n+1):
   q=a.lerp(b,i/n)+shift;h=h0+(h1-h0)*i/n
   taper(q,.085,.085,h-.04,h+2.74,0xf1f0e9,6)
  for up in [.15,.62,1.1,2.64]:
   rod(at(a+shift,h0+up),at(b+shift,h1+up),.085,0xe6e4d8)
  rod(at(a+shift,h0-.37),at(b+shift,h1-.37),.26,0x607285)
 roof(a,b,w+.43,h0+2.72,h1+2.72,.34,0xeeeae0)
 # Fixed, estimated guide piles; floating height is a static game datum.
 for q,h in [(a,h0),(b,h1)]:
  for side in (-1,1):taper(q+r*(side*(w/2-.42)),.28,.28,-1,h-.36,coal,8)

# Preserve both contact endpoints, not a yaw derived from the normal of the old quay.
front=[[130.989491,30.730857],[130.989690,30.731171]]
a,b=(proj(*q) for q in front)
along=(b-a).normalized();right=Vector((along.y,-along.x))
L=(b-a).length;W=11
def pier(s,u):return a+along*s+right*u
outlines.append([*front,ll(pier(L,W)),ll(pier(0,W)),front[0]])
bar(pier(0,5.5),pier(L,5.5),11,-1.25,.84,0x354852)
bar(pier(0,5.5),pier(L,5.5),10.9,.84,1.27,0xb1b7b7)
bar(pier(0,5.5),pier(L,5.5),10.8,1.27,1.41,0xd5cdb7)
for side in (0,1):
 u=side*W;sign=1-2*side
 bar(pier(0,u+.2*sign),pier(L,u+.2*sign),.39,.86,1.35,0x54606b)
 bar(pier(.25,u+.71*sign),pier(L-.25,u+.71*sign),.14,1.41,1.425,0xf1bf46)
 for i in range(10):
  s=(i+.5)*L/10
  bar(pier(s-.48,u+.19*sign),pier(s+.48,u+.19*sign),.38,.06,1.4,0x20272a)
 for s in [1.3,8.1,L-8.1,L-1.3]:
  q=pier(s,u+.48*sign);taper(q,.24,.19,1.41,1.84,0x31393a,8)
  taper(q,.24,.24,1.84,1.89,0xf8b529,8)
 for i in range(9):
  q=pier(1.05+i*(L-2.10)/8,u+1.45*sign)
  taper(q,.104,.104,1.41,4.28,0xebeae3,8)
  taper(q,.17,.17,1.41,1.56,coal,8)
 bar(pier(.56,u+1.45*sign),pier(L-.56,u+1.45*sign),.17,4.13,4.31,0x859197)
for s in [1.1,L-1.1]:
 for u in [1.5,W-1.5]:
  taper(pier(s,u),.31,.31,-1.1,5.25,coal,10)
  taper(pier(s,u),.32,.12,5.25,5.57,0xe1ded2,10)
roof(pier(.32,5.5),pier(L-.28,5.5),9.55,4.24,4.24,.64,0xe6e2d7)
for s in [.71,L-.68]:
 bar(pier(s,1.42),pier(s,9.58),.17,4.03,4.25,0xb9c1c1)
for i in range(7):
 q=pier(.28,1.5+i*8/6)
 taper(q,.065,.065,1.4,2.47,0xd3dbde,6)
for h in (1.9,2.43):bar(pier(.28,1.5),pier(.28,9.5),.08,h,h+.07,0xe9efed)
# The gangway leaves the landward end towards the NE then turns north.
r0=pier(L,5.5);r1=proj(130.989883,30.731406);r2=proj(130.989883,30.731678)
walkway(r0,r1,5,1.41,2.39)
walkway(r1,r2,5,2.39,3.36)
for q,h in [(r1,2.39),(r2,3.36)]:
 taper(q,3.04,3.04,h-.41,h,0xa3acaf,10)
 taper(q,3.09,3.09,h+2.71,h+3.08,0xeae9e5,10)
def perpendicular(a,b):
 d=(b-a).normalized();return Vector((-d.y,d.x))
r01=perpendicular(r0,r1);r12=perpendicular(r1,r2)
def edge(k):
 return [r0+r01*k,r1+(r01+r12)*(k/(1+r01.dot(r12))),r2+r12*k]
corners=edge(-2.5)+list(reversed(edge(2.5)))
outlines.append([ll(q) for q in corners+corners[:1]])
group('Float')
meta[-1].update(face=front,length=L,width=W,bearing=math.degrees(atan2(along.x,along.y)),bridge=[ll(q) for q in [r0,r1,r2]])
# Covered link running from the ramp dog-leg to the low terminal buildings.
t0=proj(130.990028,30.731457)
axis=(proj(130.991364,30.73196)-t0).normalized();land=Vector((-axis.y,axis.x))
def yard(s,u):return t0+axis*s+land*u
walkway(r2,yard(73,23),4.15,3.36,3.36,6)
for start,end,h,shade in [(4,24,9.05,0x82af9e),(24.5,44,8.54,0x6da596),(45,67,9.37,0x77848b)]:
 center=(start+end)/2
 bar(yard(start,13),yard(end,13),17,-1,3.36,0xbcbab2)
 bar(yard(start,13),yard(end,13),16,3.36,h,0xdbdbc9)
 bar(yard(start,13),yard(end,13),16.3,3.36,3.83,0x748482)
 for side in (5,21):
  bar(yard(start+.48,side),yard(end-.48,side),.2,4.17,h-.95,0x3b5861)
  for i in range(10):
   q=yard(start+.48+i*(end-start-.96)/9,side)
   bar(q-axis*.08,q+axis*.08,.36,3.8,h-.85,0xedece5)
  bar(yard(start-.23,side),yard(end+.23,side),1.4,h-.93,h-.72,0xa3b5aa)
 # Transverse windows and shaded fascia.
 bar(yard(start,7),yard(start,19),.18,4.26,h-1,0x436471)
 for u in range(7,20,2):
  bar(yard(start-.13,u),yard(start+.13,u),.16,3.8,h-.87,0xe1e4d6)
 roof(yard(start-.15,13),yard(end+.15,13),17.52,h,h,1.21,shade)
 bar(yard(start,13),yard(end,13),.24,h+1.13,h+1.29,0xd4dedb)
 for u in [4.35,21.65]:bar(yard(start,u),yard(end,u),.17,h-.32,h+.10,0xe4e7e2)
 for s in [start+2.55,end-2.55]:
  bar(yard(s,9.75),yard(s,11.3),1.5,h+.48,h+1.63,0xc5cecc)
  bar(yard(s,9.65),yard(s,11.4),1.62,h+1.63,h+1.75,0x839497)
group('FerryTerminal')
dest.mkdir(parents=True,exist_ok=True)
if '--export' not in sys.argv:
 bpy.ops.wm.save_as_mainfile(filepath=str(dest/'kari.blend'),compress=True)
else:
 bpy.ops.export_scene.gltf(filepath=str(here/'nishi.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_extras=False)
raw=aids.read_text(encoding='utf8')
marks=json.loads(raw)
old=marks['nishi']['outlines']
assert len(old)==len(outlines)==9 and old[:7]==outlines[:7]
encode=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
marks['nishi']['outlines']=outlines
if '--export' in sys.argv:
 assert raw.count(encode(old))==1
 aids.write_text(raw.replace(encode(old),encode(outlines)),encoding='utf8')
(dest/'geometry.json').write_text(json.dumps(dict(groups=meta,**marks['nishi']),indent=1),encoding='utf8')
