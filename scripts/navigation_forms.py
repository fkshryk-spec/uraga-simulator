"""Offline conversion of existing aid profiles and day signals to Blender 4.5 GLB.
node scripts/navigation-source.mjs <scratch.json>
blender -b --factory-startup -t 1 -P scripts/navigation_forms.py -- <scratch.json>
"""
from pathlib import Path
from math import cos, sin, tau
import sys
import json
import bpy

out = Path(__file__).resolve().parents[1] / 'assets' / 'surfaces' / 'navigation.glb'
bpy.ops.wm.read_factory_settings(use_empty=True)
source = json.loads(Path(sys.argv[sys.argv.index('--')+1]).read_text(encoding='utf-8-sig'))
all_models = source
steel = (.38, .46, .51)


def metal_ring(y, radius, thickness, color, n=12):
    # Midrail under the existing upper handrail, clear of the light.
    start = len(points)
    for floor in (y, y+thickness):
        for i in range(n):
            a = tau*i/n
            points.append((radius*cos(a), -radius*sin(a), floor))
            tints.append(color)
    for i in range(n):
        a, b = start+i, start+(i+1)%n
        faces.extend(((a,a+n,b),(b,a+n,b+n)))


def rung(y, radius, w, h, d, color):
    start = len(points)
    for z in (y,y+h):
        for u,v in ((-1,-1),(-1,1),(1,1),(1,-1)):
            points.append((radius+u*d, w*v, z))
            tints.append(color)
    for quad in ((0,1,2,3),(4,7,6,5),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)):
        faces.append(tuple(start+j for j in quad))


def embellish(row):
    name, light = row['id'], row['lamp']['height']
    if row.get('gallery'):
        y, radius = row['gallery']['y'], row['gallery']['scale']*2.18
        metal_ring(y+.445,radius*.95,.043,steel)
        metal_ring(y-.215,radius+.009,.054,(.31,.38,.42))
        # Weathering underside and lantern lintel. No changes at focal height.
        if name.startswith('tower-'):
            metal_ring(12.58,1.21,.073,steel,10)
    elif name=='timber':
        metal_ring(7.35,1.92,.04,steel)
        metal_ring(6.72,1.965,.036,(.42,.055,.04),24)
    else:
        y = light-.96
        fixed = name.startswith('post-')
        r = 2.12 if fixed else 1.52
        metal_ring(y+.43,r*.95,.05,steel)
        # An access ladder attached to the shaft at its widest generator.
        if not name.endswith('-bay'):
            low = 2.39 if fixed else 1.78
            radius = 1.27 if fixed else (2.73 if 'striped' in name else 1.94)*.52
            top = .9 if fixed else radius*.37/.52
            for i in range(int((y-low-.3)/.44)):
                h = low+.44*i
                at = radius+(top-radius)*(h-low)/(y-low)
                rung(h,at+.036,.26,.046,.053,steel)
        if not fixed:
            radius = 2.73 if 'striped' in name else 1.94
            metal_ring(.69,radius+.02,.088,(.082,.105,.115))


for family,filename in [('navigation','navigation'),('navigationWest','navigation-west'),('navigationWorld','navigation-world')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    source=[row for row in all_models if family in row['groups']]
    cache, groups = {}, {}
    for row in source:
        row.pop('paint',None)
        groups.setdefault(tuple(row['vertices']),[]).append(row)
    for seq,row in enumerate(source):
        v, cols = row['vertices'], row['colors']
        key = tuple(v)
        variants = groups[key]
        palettes = len(variants)>1
        if key in cache:
            m = cache[key]
        else:
            lookup, points, tints, faces = {}, [], [], []
            slots={}
            if palettes:
                for var in variants:
                    var['paint']=[]
            for i in range(0,len(v),9):
                triangle = []
                for j in (i,i+3,i+6):
                    x,y,z = v[j:j+3]
                    color = cols[j:j+3] if cols else [1,1,1]
                    shadow = 1.
                    if cols:
                        if y<.25:
                            shadow=.80
                        elif row.get('gallery') and abs(y-row['gallery']['y']+.25)<.021:
                            shadow=.85
                    if palettes:
                        label = tuple(tuple(var['colors'][j:j+3]) for var in variants)+(shadow,)
                        if label not in slots:
                            slots[label]=len(slots)
                            for var,tone in zip(variants,label):
                                var['paint'].extend([c*shadow for c in tone])
                        slot=slots[label]
                    else:
                        slot=-1
                    ident = (x,-z,y,*color,slot)
                    if ident not in lookup:
                        lookup[ident]=len(points)
                        points.append((x,-z,y))
                        tints.append((*[c*shadow for c in color],slot))
                    triangle.append(lookup[ident])
                if len(set(triangle))==3:
                    faces.append(tuple(triangle))
            if cols:
                embellish(row)
            m = bpy.data.meshes.new('Beacon%03d'%seq)
            m.from_pydata(points,[],faces)
            m.update()
            # Keep lattice members and rectangular walls flat. Continuous round
            # shafts are shaded together, retaining their original day colours.
            smooth = (row['id'].startswith(('tower-16','buoy-','post-','coast-')) and
                      not row['id'].endswith('-true'))
            for face in m.polygons:
                face.use_smooth = smooth and abs(face.normal.z)<.43
            if cols:
                rgb=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
                for dst, tint in zip(rgb.data,tints):
                    # A is a palette index. Preserve the default RGB for source previews.
                    slot=tint[3] if len(tint)>3 else -1
                    assert slot<254
                    dst.color=(*tint[:3],1-(slot+1)/255)
            cache[key]=m
        ob=bpy.data.objects.new('Aid%03d'%seq,m)
        ob['navKey']=row['id']
        for k in ('lamp','gallery','paint'):
            if k in row:
                ob[k]=row[k]
        bpy.context.scene.collection.objects.link(ob)

    bpy.ops.export_scene.gltf(filepath=str(out.with_name(filename+'.glb')),export_format='GLB',export_yup=True,
        export_materials='NONE',export_extras=True,export_texcoords=False,export_normals=True,
        export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
    print(len(source),'profiles,',len(cache),'unique shapes')
