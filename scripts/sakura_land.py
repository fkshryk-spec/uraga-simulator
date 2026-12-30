"""Sakurajima natural forms in metres. Blender 4.5 --background --python scripts/sakura_land.py"""
import bpy
from random import Random
from math import cos, sin, tau
from pathlib import Path

bpy.ops.wm.read_factory_settings(use_empty=True)
out=Path(__file__).resolve().parents[1]/'assets'/'ryukyu'/'sakura-nature.glb'
rng=Random(8642)
mat=bpy.data.materials.new('Basalt and evergreen')
v=[]; faces=[]; colors=[]

def rock(pos,r,base,bands,n=7,tilt=.1):
    x,y,z=pos
    a,b,c=r
    phase=rng.random()*tau
    prev=None
    for height,rad,brightness in bands:
        now=[]
        for i in range(n):
            t=phase+tau*(i+rng.uniform(-.12,.12))/n
            d=rad*rng.uniform(.74,1.22)
            now.append(len(v))
            v.append((x+a*(d*cos(t)+tilt*height),-(z+c*d*sin(t)),y+b*(height+rng.uniform(-.06,.06))))
            value=brightness*rng.uniform(.8,1.13)
            colors.append(tuple(min(1,((base>>k)&255)*value/255) for k in (16,8,0))+(1,))
        if prev:
            for i in range(n):
                faces.append((prev[i-1],now[i-1],now[i],prev[i]))
        else: faces.append(tuple(now))
        prev=now
    faces.append(tuple(reversed(now)))

def finish(name):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(v,[],faces)
    mesh.update()
    col=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='POINT')
    for i,c in enumerate(colors):col.data[i].color_srgb=c
    obj=bpy.data.objects.new(name,mesh)
    bpy.context.collection.objects.link(obj)
    mesh.materials.append(mat)
    print(name,len(v),'vertices')
    faces.clear();v.clear();colors.clear()

for k in range(3):
    rock((0,-1,0),(.24,7,.22),0x675140,[(0,1,.6),(1,.45,1)],5,.24)
    for i in range(4):
        t=1.85*i+k
        d=(1.12 if k else .75)*(1-i/4)
        w=(2.8-.36*i) if not k else (2.3-.17*i)
        pos=(d*cos(t),1.5+i*1.47,d*sin(t))
        bands=[(0,.3,.47),(.22,1,.83),(.58,.69,1),(.97,.19,1.13)] if not k else [(0,.31,.48),(.36,1,.86),(.78,.86,1),(.95,.38,1.2)]
        rock(pos,(w,4.1 if not k else 3.6,w*.96),[0x37613e,0x557438,0x436139][k],bands,6,.18)
    finish(['Pine','Oak','Laurel'][k])

for k in range(2):
    for i in range(5):
        h=rng.uniform(.45,1.75)
        rock((rng.uniform(-1.5,1.5),-.6,rng.uniform(-1,1)),(h*.93,h*1.68,h),
             [0x534f48,0x665b50][k],[(0,.83,.47),(.41,1,.71),(.83,.7,1),(.97,.31,1.15)],6,.33)
    finish(['Lava','Scoria'][k])

bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
