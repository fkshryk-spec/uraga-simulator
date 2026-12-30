"""Blender 4.5, local metric landmarks, without photos, logos or font meshes.
Run node scripts/landmark_profiles.mjs ../landmark_profiles.json
then blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/landmark_models.py
The optional first path after -- is the profile JSON (outside the repo).
"""
import bpy, sys, json
from functools import lru_cache
from pathlib import Path
from math import sin,cos,pi
from mathutils import Vector as V, Quaternion
import numpy as np

base=Path(__file__).resolve().parents[1]
path=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else base.parent/'landmark_profiles.json'
plans=json.loads(path.read_text(encoding='utf8'))
up=V((0,1,0))
unit=Quaternion((1,0,0,0))
def yaw(a):return Quaternion(up,a)

@lru_cache(None)
def paint(col,k):
    def to_linear(channel):
        x=channel/255
        return (x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4)*k
    return tuple(to_linear((col>>s)&255) for s in (16,8,0))+(1.,)

def ring(points):
    first=len(pos)
    pos.extend((x-ox,oz-z,y) for x,y,z in points)
    return list(range(first,len(pos)))
def surface(col,index,k=1):
    polys.append(index)
    rgb.extend([paint(col,k)]*len(index))

def extrusion(c,a,b,profile,tint):
    n=len(a)
    surface(c,a[::-1],.68)
    surface(c,b)
    for j in range(n):
        surface(c,[a[j-1],a[j],b[j],b[j-1]],tint if not profile or j%2 else min(1,tint+.072))
def block(x,y,z,w,h,d,c,ax=0,az=0,r=0,a=0,b=0):
    rail=key in ('Track','RailCar','GuidewayCar')
    origin=V((ax,0,az))+yaw(r)@V((x,y,z))
    q=yaw(r if rail else r+a)
    if rail:q=q@Quaternion((1,0,0),a)@Quaternion((0,0,1),b)
    cut=min(.19,min(w,d)*.08)
    bevel=((key=='Halls' and min(w,d)>7 and h>1) or
        (key.startswith('Arch') and min(w,d)>1.35 and h>2.4) or
        (key.endswith('Car') and min(w,d)>1.9) or
        (key=='Track' and h>4 and w>2 and d>2))
    l,t=w/2,d/2
    if bevel:
        outline=[(-l,t-cut),(-l+cut,t),(l-cut,t),(l,t-cut),
                 (l,-t+cut),(l-cut,-t),(-l+cut,-t),(-l,-t+cut)]
    else:outline=[(-l,t),(l,t),(l,-t),(-l,-t)]
    def plane(s):return ring(origin+q@V((u,s*h/2,v)) for u,v in outline)
    extrusion(c,plane(-1),plane(1),bevel,.9 if not key.startswith('Arch') else .96)
def brace(start,end,w,d,c,tube):
    u=V(start)
    v=V(end)
    q=up.rotation_difference((v-u).normalized())
    if tube:outline=[(w*.5*cos(i*pi/4),-d*.5*sin(i*pi/4)) for i in range(8)]
    else:outline=[(-w/2,d/2),(w/2,d/2),(w/2,-d/2),(-w/2,-d/2)]
    def plane(p):return ring(p+q@V((a,0,b)) for a,b in outline)
    extrusion(c,plane(u),plane(v),tube,.96)
    if tube:
        for p,tip in [(u,v),(v,u)]:
            delta=(tip-p).normalized()
            def sleeve(offset):
                return ring(p+delta*offset+q@V((1.46*a,0,1.46*b)) for a,b in outline)
            extrusion(0xB52D1C,sleeve(.05),sleeve(.48),False,.93)

def sweep(rings,colors,shade):
    last=None
    for r in rings:
        now=ring(r)
        if last:
            for j,c in enumerate(colors):
                n=(j+1)%4
                surface(c,[last[j],last[n],now[n],now[j]],shade[j])
        last=now
def viaduct(path,lo,hi,paint):
    def section(x,z,y,r,a,b):
        return [(x+sin(r)*t,k+y,z+cos(r)*t) for t,k in [(a,hi),(b,hi),(b,lo),(a,lo)]]
    sweep([section(*row) for row in path],[paint]*4,[1,.86,.59,.85])
def details():
    if key=='Halls':
        # Folded parapet edges and air intakes in shadow on the tower roof.
        for i in (-1,1):
            for j in (-1,1):
                x,z=i*23.5,j*23.5
                for s in (-1,1):
                    block(x+s*22.78,51.81,z,.35,.58,45.85,0xD9D4CA)
                    block(x,51.81,z+s*22.86,45.5,.58,.33,0xE4DFD3)
                for k in range(4):
                    for m in (-1,0,1):
                        block(x+i*12,53.865,z+j*(11-6*k)+m*.66,7.85,.073,.14,0x516068)
    if key.endswith('Car'):
        l,w=(8.52,2.48) if key=='GuidewayCar' else (19.58,2.90)
        for s in (-1,1):
            for j in (-1,1):
                block(s*(l/2-.09),2.41,j*w*.382,.32,1.11,.086,0xB7D0D2)
                for k in (-1,1):
                    block(s*l*.305+k*.49,.37,j*(w*.5-.114),.71,.552,.146,0x30393C)
            block(0,1.042,s*(w*.5+.013),l-.27,.105,.041,0x6C8291)
            for k in range(6):
                block((k-2.5)*.44,3.599,s*.34,.16,.033,.54,0x627A88)
    if key.startswith('Arch'):
        big=key=='Arch1'
        a,n,z,y=(146,32,9.5,39) if big else (58,20,3.27,23.5)
        for j in range(n+1):
            x=-a+2*a*j/n
            if not big and abs(x)<9:continue
            for s in (-1,1):
                block(x,y+.38,s*(z+(.568 if big else .26)),.32,.28,.051,0xBB3422)
                for i in (-1,1):
                    block(x+i*.083,y+.39,s*(z+(.599 if big else .291)),.055,.055,.026,0xF06042)

def model(name):
    global key,ox,oz,pos,polys,rgb
    key=name
    ox,oz=(4000,-42000) if key=='Track' else (0,0)
    pos=[];polys=[];rgb=[]
    for kind,*args in plans[key]:
        if kind=='block':block(*args)
        elif kind=='panel':surface(args[0],ring(args[1]))
        elif kind=='brace':brace(*args)
        elif kind=='span':sweep(*args,[1,1,1,1])
        elif kind=='viaduct':viaduct(*args)
        else:raise ValueError(kind)
    details()
    if key.startswith('Arch'):
        # Truncate only the ends of the inclined braces in the central
        # 60 m. A diagonal's lower corner may otherwise cross chart level.
        level=23.5 if key=='Arch0' else 39.
        for i,(x,z,y) in enumerate(pos):
            if abs(x)<30 and y<level:pos[i]=(x,z,level)
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(pos,[],polys)
    mesh.update()
    attr=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    attr.data.foreach_set('color',np.asarray(rgb,dtype='float32').ravel())
    obj=bpy.data.objects.new(name,mesh)
    mesh.materials.append(material)
    bpy.context.collection.objects.link(obj)
    print(key,len(mesh.vertices),sum(len(p)-2 for p in polys))
for output,groups in [('ondo',['Arch0','Arch1','Legend','Gables']),('ariake',['Halls','GuidewayCar','RailCar','Track','CruiseRoof','CanalRoof'])]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    material=bpy.data.materials.new('Coastal surfaces')
    for section in groups:model(section)
    bpy.ops.export_scene.gltf(filepath=str(base/'assets'/'harbor'/(output+'.glb')),
        export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,
        export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
