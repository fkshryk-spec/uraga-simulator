"""Unbranded 294.9 m LNG carrier. Blender 4.5 background export.
Scene coordinates in metres: X starboard, Y up, negative Z forward.
Run blender -b --factory-startup --python-exit-code 1 --python scripts/wind_lng.py.
"""
from math import sin,cos,tau
from pathlib import Path
import bpy

bpy.ops.wm.read_factory_settings(use_empty=True)
out = Path(__file__).resolve().parents[1] / 'assets' / 'polar' / 'wind-lng.glb'
v, faces, paint, smooth = [],[],[],[]
mat = bpy.data.materials.new('MarineCoat')
mat.use_backface_culling = False
white,ivory,pearl,silver = 0xfffef9,0xf1f1e7,0xd1dde0,0xafc3c8
teal,navy,grey,iron,rust,orange,glass = 0x157e82,0x143c56,0x628187,0x293943,0xa83f2b,0xef6524,0x10304a
yellow,deck=0xffbb37,0x368079

def face(c,verts,sm=False):
    faces.append(tuple(verts))
    paint.append(c)
    smooth.append(sm)

def loft(c,rings,shade=None,sm=False,ends=True):
    n=len(rings[0]); first=len(v)
    for i,ring in enumerate(rings):
        prev=len(v)-n
        v.extend((x,-z,y) for x,y,z in ring)
        if i:
            for j in range(n):
                a=prev+j;b=prev+(j+1)%n
                face(shade(i-1,j) if shade else c,(a,b,b+n,a+n),sm)
    if ends:
        face(c,range(first+n-1,first-1,-1))
        face(c,range(len(v)-n,len(v)))

def box(c,x,y,z,w,h,d):
    loft(c,[[(x+a*w/2,Y,z+b*d/2) for a,b in ((1,1),(1,-1),(-1,-1),(-1,1))] for Y in (y-h/2,y+h/2)])

def rod(c,x,y,z,r,h,n=10):
    loft(c,[[(x+r*cos(i*tau/n),Y,z-r*sin(i*tau/n)) for i in range(n)] for Y in (y,y+h)],sm=True)

def pipe(c,x,y,z,Z,r=.36):
    loft(c,[[(x+r*cos(i*tau/8),y+r*sin(i*tau/8),a) for i in range(8)] for a in (z,Z)],sm=True)

def emit(name):
    m=bpy.data.meshes.new(name)
    m.from_pydata(v,[],faces)
    m.update()
    a=m.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for p,c,sm in zip(m.polygons,paint,smooth):
        p.use_smooth=sm
        fac=1 if sm else .94+.06*p.normal.z
        rgb=tuple(((c>>b)&255)*fac/255 for b in (16,8,0))+(1,)
        for i in p.loop_indices:a.data[i].color_srgb=rgb
    o=bpy.data.objects.new(name,m)
    bpy.context.collection.objects.link(o)
    m.materials.append(mat)
    v.clear();faces.clear();paint.clear();smooth.clear()

# Watertight hull with bulb, flare, deck-edge and bootstrapping.
stations=[(-147.45,.27,18.2,6),(-145,4.7,18,3),(-136,11.4,17,1.4),(-122,17.5,16,0),
          (-110,20.1,15.5,0),(-91,22.6,15.2,0),(-67,23.2,15.2,0),(87,23.2,15.2,0),
          (116,23,15.2,0),(135,22.3,15.2,-1.3),(147.45,19.2,15.2,-4.6)]
section=[(0,-11.9),(.75,-11.9),(.94,-6),(.98,.7),(.984,1.4),(.995,10.8),(.998,11.15),(1,14.7),(1,15.2)]
section+=[(-x,y) for x,y in reversed(section[1:])]
colors=[rust,rust,rust,iron,navy,pearl,teal,ivory,deck]
loft(navy,[[(a*w,H-(15.2-y) if y>11.2 else y+.25*(H-15.2),z+offset*max(0,1-y/15)) for a,y in section] for z,w,H,offset in stations],lambda i,j:colors[min(j,16-j)])
# Four distinct membrane cofferdams with chamfered coamings.
for z,L,w in [(-85,36,18.7),(-41,46,20.3),(10,51,20.3),(61,46,20.3)]:
    sec=[(-w,15),(w,15),(w,19),(w-5,23),(-w+5,23),(-w,19)]
    loft(pearl,[[(x,y,Z) for x,y in sec]for Z in(z-L/2,z+L/2)],lambda i,j:[iron,silver,pearl,ivory,pearl,silver][j])
    for k in range(-2,3):
        for sign in (-1,1):
            box(grey,w*sign,17.3,z+k*6.5,.2,3.7,.25)
    box(silver,0,23.1,z,13,.2,L)
    box(iron,0,23.38,z,4.2,.58,L+.4)
    if z in (-41,61):
        rod(grey,0,23,z+6,2.25,1.3,14)
        rod(silver,0,24.3,z+6,2.44,.3,14)
    for s in (-1,1):
        box(silver,s*(w-5),23.23,z,.23,.46,L)
        box(white,s*(w-5),24.2,z,.12,.12,L)
        for k in range(-3,4):box(white,s*(w-5),23.75,z+k*5,.1,1,.1)
for z in (-75,36):
    box(iron,0,23.6,z,14,.8,14)
    rod(teal,0,23.91,z,5.9,.15,30)
for s in (-1,1):
    for x,r,c in [(3.1,.5,white),(4.35,.36,grey),(5.45,.37,pearl)]:
        pipe(c,s*x,24.1,-102,84,r)
    for z in (-102,-64,-16,36,84):
        box(iron,s*8.5,23.52,z,13,.44,.41)
    for z in (-99,-51,17,76):
        rod(ivory,s*10,23,z,.45,6.4)
        rod(iron,s*10,29.4,z,.66,.6)
    box(iron,s*19,16,0,6,1.7,22)
    for z in range(-8,9,4):
        box(silver,s*18.5,17.97,z,8.3,.9,.93)
        box(grey,s*22.2,17.97,z,.4,1.42,1.42)
    for z in (-120,-109,114,140):
        x=s*(10 if z<0 else 15)
        box(iron,x,16.1,z,6,.6,3)
        for dx in (-1.3,1.3):rod(teal,x+dx,16.35,z,.8,1.3)
    for z in (-95,-71,-30,30,70,96,128):
        x=s*(21 if z<0 else 22)
        rod(iron,x,15.2,z,.54,1.14)
        rod(grey,x,16.34,z,.67,.12)

# Deckhouse, twin ears of the wheelhouse, exterior passageways, service bridge.
box(ivory,0,25.6,109,30,21,25)
for h in (19,22.5,26,29.5,33,36.5):
    box(pearl,0,h,109,33,.5,29)
    for s in (-1,1):
        for k in range(-3,4):
            box(glass,s*15,h-1.65,109+k*3, .2,1.14,1.5)
        box(ivory,s*16.4,h+.95,109,.12,.13,29)
        box(ivory,s*16.1,h,95,.34,3.5,.3)
        for z in (96,120):box(teal,s*16,h+1.63,z,1.36,2.85,2)
    if h>23:
        for x in range(-12,13,3):box(glass,x,h-1.6,96.45,1.46,1.2,.13)
box(white,0,37.4,101,45,2.1,14)
box(glass,0,39.38,101,45.6,1.9,14.75)
for i in range(-10,11):
    box(ivory,i*2.18,39.38,93.6,.12,1.9,.4)
box(ivory,0,40.7,101,46,.86,15.5)
box(teal,0,41.17,101,46,.17,15.5)
for s in (-1,1):
    for z in range(95,109,2):box(white,22.8*s,39.38,z,.21,2.1,.14)
    box(white,19*s,24,113,3.6,1.6,16)
    box(orange,s*19,25.6,113,3.8,2.9,11.4)
    box(white,s*19,27.1,113,3.2,.5,8.2)
    box(iron,s*19,27.4,113,2.9,.4,1.5)
    for z in (108,118):box(pearl,s*21.23,25.38,z,.4,5,.7)
    box(teal,s*6.9,29,129,10,26,11.5)
    box(navy,s*6.9,42,129,10.2,2.4,11.7)
    for z in (126.5,131.5):rod(iron,s*6.9,43.2,z,1.84,2.8,12)
    rod(white,s*12,41,101,1,2.2)
    rod(white,s*12,43.2,101,1.61,1.8,16)
rod(white,0,41,101,.44,13.8)
for i,w in enumerate((15,11,6)):
    box(white,0,44.5+i*3,101,w,.27,.59)
    rod(grey,w/2,44.5+i*3,101,.24,.6)
    box(white,w/2,45.15+i*3,101,4,.19,.28)
rod(yellow,0,54.8,101,.23,.2)
box(pearl,0,18.4,-113,16,5.5,9)
box(glass,0,21.6,-113,17,1.36,9.25)
box(white,0,22.46,-113,17.6,.45,9.6)
rod(white,0,17,-133,.42,14)
box(ivory,0,28,-133,9,.42,.42)
rod(iron,0,31,-133,.18,1.2)
emit('MembraneHull')

# Three white hollow-looking wings nest at low air draft. The thick leading
# edge rounds into a narrower trailing edge. The base is separately slewed.
for n in range(3):
    width=15-1.06*n; thick=6.3-1.28*n; h=16.5 if n<2 else 17
    def section_at(y,scale=1):
        points=[]
        for i in range(36):
            t=i*tau/36
            points.append((thick*.5*scale*cos(t)*(1+.29*sin(t)),y,-width*.5*scale*sin(t)))
        return points
    def ring(c,base,ceiling,scale):
        loft(c,[section_at(base,scale),section_at(ceiling,scale)],sm=True)
    if n==0:
        rod(iron,0,0,0,4.6,.58,32)
        rod(silver,0,.58,0,4,.44,32)
        for i in range(12):
            a=i*tau/12
            rod(yellow,4.2*cos(a),.58,4.2*sin(a),.105,.14,7)
    base=1 if n==0 else 0
    ring(white,base,h-.3,1)
    ring(pearl,h-.31,h-.2,1.023)
    ring(white,h-.19,h,1.014)
    for t in (.36,.66):
        a=h*t
        ring(0xe1e8e7,a,a+.064,1.004)
    if n<2:
        ring(grey,h-.2,h-.12,1.022)
        for i in (-1,1):
            box(silver,i*thick/2,h-.36,0,.34,.8,.6)
    else:
        ring(0xf2ac42,h-.57,h-.35,1.015)
    emit('Wing'+str(n))

bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
    export_texcoords=False,export_normals=True,export_materials='EXPORT',
    export_vertex_color='ACTIVE',export_all_vertex_colors=True,
    export_animations=False,export_cameras=False,export_lights=False)
