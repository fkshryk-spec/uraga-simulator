"""Run with Blender 4.5.9 -b --factory-startup -t 1 -P scripts/site_forms.py -- scratch.json
Generate the JSON first with node scripts/site-source.mjs scratch.json.
All embellishments are aesthetic approximations, not navigation data.
"""
import bpy
from math import sin, cos, tau, hypot
from pathlib import Path
import json, sys

source=json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text(encoding='utf-8-sig'))
out=Path(__file__).resolve().parents[1]/'assets'/'surfaces'
out.mkdir(parents=True,exist_ok=True)
steel=(.43,.48,.52)
trim=(.65,.68,.65)
dark=(.08,.13,.15)
bronze=(.085,.23,.20)


def box(x,y,z,w,h,d,c=steel):
    base=len(points)
    for dy in [-.5,.5]:
        for dx,dz in [(-.5,-.5),(-.5,.5),(.5,.5),(.5,-.5)]:
            points.append((x+w*dx,-z-d*dz,y+h*dy))
            colors.append(tuple(v*(1 if dy>0 else .66) for v in c))
    for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:
        faces.append(tuple(i+base for i in f))


def ring(x,y,z,r,w,h,c=steel,n=24):
    base=len(points)
    for i in range(n):
        a=tau*i/n
        for k,j in [(0,0),(0,1),(1,1),(1,0)]:
            points.append((x+(r-w*k)*cos(a),-z-(r-w*k)*sin(a),y+h*j))
            colors.append(tuple(v*(1 if j else .72) for v in c))
    for i in range(n):
        a=base+4*i
        b=base+4*((i+1)%n)
        for k in range(4):
            j=(k+1)%4
            faces.append((a+k,a+j,b+j,b+k))


def detail(name,row):
    kind=row.get('kind')
    if name.startswith('Lead'):
        # Below the existing rail. Keep both the luminous centre and the dayboard clear.
        ring(0,-1.69,0,1.97,.073,.055,trim,12)
        ring(0,-2.48,0,2.13,.17,.105,steel,12)
    if name=='yume':
        ring(0,132.98,0,8.54,.18,.25,trim)
        for i in range(24):
            a=i*tau/24
            box(8.1*cos(a),132.9,8.1*sin(a),.17,1.7,.17)
    if name=='retro':
        ring(0,119.55,0,10.2,.24,.29,trim)
        ring(0,124.55,0,10.2,.24,.29,trim)
    if name=='karato':
        for s in [-1,1]:
            box(0,.55,s*40.6,81,.36,2.35)
            for x in range(-37,38,4):
                box(x,-3.4,s*41.58,.18,2.2,.21,trim)
    if name=='aquarium':
        for i in range(1,6):
            box(-8,5.9,i*2.65-8,28,.27,.5,trim)
    if name=='Hall':
        ring(0,13.08,0,12.06,.38,.36,bronze)
        for i in range(24):
            a=i*tau/24
            box(12.0*cos(a),11.78,12.0*sin(a),.25,1.9,.25,trim)
    if name in ('Pier0','Pier1'):
        for s in [-1,1]:
            box(1.9*s,3.65,0,.14,.13,65,trim)
            box(1.9*s,3.20,0,.14,.09,65)
            box(2.52*s,5.25,0,.2,.29,65,dark)
    if name=='Crane':
        for side in [-1,1]:
            box(-8,35,side*5.03,8,1.9,.17,dark)
            box(-8,36.2,side*5.3,10,.21,.82)
            for x in (-11,-9,-7,-5):
                box(x,35,side*5.17,.19,2,.2,trim)
        box(60,37.7,0,.46,1.55,.46,dark)
    if name=='Roof':
        for x in range(-66,67,6):
            box(x,3.24,0,.18,1.42,4.74)
    if name.startswith('bridge'):
        h=row['soffit']
        top=h+(4 if kind in ('truss','centre') else 10)
        w={'truss':24,'centre':38}.get(kind,32)
        length=760 if kind=='truss' else row['height']
        for side in [-1,1]:
            box(0,top+.48,side*(w/2-.29),length,.95,.45,trim)
            box(0,top-1.94,side*(w/2+.06),length,.25,.23,dark)
            box(side*row['span']/2,3.66,0,20.36,.42,46.38,dark)
    if kind in ('tower','office','diamond'):
        w=65 if kind=='tower' else 14 if kind=='diamond' else 46
        d=62 if kind=='tower' else .8*w
        for s in [-1,1]:
            for j in range(6,int(row['height']*.92),8):
                box(0,j,s*d*.5,w*.86,.54,.44,steel)
                box(s*w*.5,j,0,.44,.54,d*.86,steel)
    if kind=='island':
        for s in [-1,1]:
            for x in range(-174,94,12):
                box(x,16.8,s*35.6,.52,15.5,.7,trim)
    if kind=='wheel':
        for j in range(60):
            a=tau*j/60
            for s in [-1,1]:
                box(50*cos(a),61+50*sin(a),s*1.52,1.74,1.23,.105,dark)
    if name.startswith('stack'):
        r=max((abs(p[0]) for p in points if p[2]>row['height']*.99),default=3.)
        ring(0,row['height']-.62,0,r+.18,.53,.53,steel,16)
    if name.startswith('Gantry'):
        # Lower wheelsets, service platform, rear window bands. The main
        # trolley and working cables retain the original close-up LOD.
        for side in [-1,1]:
            for z in (8,35):
                for j in (-2,-1,0,1,2):
                    box(11*side+j*1.34,.71,z,.97,1.26,4.23,dark)
                box(11*side,2.9,z,7.3,.25,4.6,steel)
            box(6.58*side,50.79,43,1.3,.28,18,steel)
            for j in range(5):
                box(7.05*side,51.68,36.92+j*2.94,.2,1.62,2.17,dark)
            for j in range(6):
                box(9.44*side,43.7,11.9+3.54*j,.33,3.1,.34,trim)
            box(9.44*side,45.24,20.7,.4,.35,18.49,steel)
            for j in range(18):
                box(11*side,11.1+1.75*j,10.46+j*.13,.72,.17,.26,trim)
            for s in [-1,1]:
                box(11*side+s*.38,26,11.6,.11,31,.16,steel)
    if name=='Airport':
        x,z=row['cx'],row['cz']
        for y,r in ((112,15.5),(121.5,18.12)):
            ring(x,y,z,r,.65,.6,steel)
        for j in range(16):
            a=tau*j/16
            for k in range(3):
                r=15.43+k
                box(x+r*cos(a),113.74+k*3.28,z+r*sin(a),.44,3.52,.44,trim)


for area,objects in source.items():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for name,row in objects.items():
        points,colors,faces=[],[],[]
        indices,cache=[],{}
        for j in range(0,len(row['xyz']),3):
            x,y,z=row['xyz'][j:j+3]
            c=tuple(row['rgb'][j:j+3])
            k=(x,y,z,*c)
            if k not in cache:
                cache[k]=len(points)
                points.append((x,-z,y))
                colors.append(c)
            indices.append(cache[k])
        for j in range(0,len(row['faces']),3):
            face=tuple(indices[k] for k in row['faces'][j:j+3])
            if len(set(face))==3:
                faces.append(face)
        detail(name,row)
        m=bpy.data.meshes.new(name+'Mesh')
        m.from_pydata(points,[],faces)
        m.update()
        color=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
        for v,c in zip(color.data,colors):
            v.color=(*c,1)
        ob=bpy.data.objects.new(name,m)
        bpy.context.scene.collection.objects.link(ob)
    bpy.ops.export_scene.gltf(filepath=str(out/(area+'-scenes.glb')),export_format='GLB',export_yup=True,
        export_materials='NONE',export_texcoords=False,export_normals=True,
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print(area,len(objects),'Blender objects')
