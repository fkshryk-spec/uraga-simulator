"""Blender 4.5, metres. Tokyo port aids. Signal states are never inferred.
The official table supplies type, paint, topmark, and three roof heights.
Details, widths, support heights and face orientation are display estimates.
"""
import bpy, math, sys
from math import pi,sin,cos
from pathlib import Path
from mathutils import Vector
project=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
# Reuse the project's offline vertex paint and low-poly drafting helpers.
source=(project/'scripts'/'visitor_landing.py').read_text('utf-8')
exec(source[source.index('steel='):source.index('# Matched pairs')])

def ring(y,r,col=steel):
    curve(col,[(r*cos(i*pi/9),r*sin(i*pi/9),y) for i in range(19)],.036,5)
def rail(y,r,col):
    ring(y+.37,r,col); ring(y+.79,r,col)
    for k in range(9):
        t=k*2*pi/9
        post(r*cos(t),r*sin(t),y,.79,.037,col)
for red,paint in [(True,0xf23927),(False,0x00ac59)]:
    for fixed in (False,True):
        y=9 if fixed else 5
        if fixed:
            tube(0x69635b,(0,0,-13),(0,0,1.86),1.97,1.82,16)
            tube(ink,(0,0,1.86),(0,0,2.22),1.86,n=16)
            tube(paint,(0,0,2.22),(0,0,y),1.17,n=18)
            tube(paint,(0,0,y-.84),(0,0,y-.12),1.17,2.04,16)
            for x in (-.23,.23):post(x,-1.2,2.28,6.55,.035,zinc)
            for i in range(15):block(zinc,0,-1.24,2.53+i*.38,.54,.052,.051)
            r=2.1
        else:
            tube(ink,(0,0,-1.3),(0,0,.18),1.46,1.96,18)
            tube(paint,(0,0,.18),(0,0,1.31),1.96,n=18)
            tube(paint,(0,0,1.31),(0,0,1.72),1.96,1.35,18)
            ring(.71,1.97)
            # Open trestle with opposing cross-bracing and platform.
            for i in range(4):
                a=pi*(.25+i/2)
                pt=lambda h,s=0:(cos(a+s*pi/2)*(1.3-.55*h),sin(a+s*pi/2)*(1.3-.55*h),1.72+(y-1.72)*h)
                tube(paint,pt(0),pt(1),.089)
                for k in [0,.5]:
                    for j in [0,1]:tube(paint,pt(k,j),pt(k+.5,1-j),.045,n=5)
            r=1.44
        tube(paint,(0,0,y-.16),(0,0,y),r,n=16)
        rail(y,r*.94,paint)
        post(0,0,y,.65,.38,ink)
        tube(paint,(0,0,y+.65),(0,0,y+1.27),.405,n=12)
        post(0,0,y+1.27,.63,.081,zinc)
        tube(paint,(0,0,y+1.9),(0,0,y+3.21),.62,.02 if red else .62,16)
        emit(('Pillar' if fixed else 'Trestle')+('Red' if red else 'Green'))

for key,h in [('OhiFlash',21),('NorthLetters',22.6),('SouthLetters',22.6),('LetterTower',0),('FlashTower',0)]:
    flash='Flash' in key
    if h:
        # Five storeys, simplified square plate from total floor area.
        w=({ 'OhiFlash':208.53,'NorthLetters':284.49,'SouthLetters':248 }[key]/5)**.5
        block(0xbbb9ac,0,0,h*.5-1,w,w,h+2)
        for i in range(5):
            block(0x989993,0,0,(i+1)*h/5,w+.38,w+.38,.28)
            for j in range(3):
                for a in [-1,1]:
                    block(0x354a5c,a*w/2,(j-1)*w*.29,(i+.56)*h/5,.14,w*.24,1.7)
                    block(0x354a5c,(j-1)*w*.29,a*w/2,(i+.56)*h/5,w*.24,.14,1.7)
        block(ink,w/2,0,1.2,.16,1.4,2.4)
    else:
        tube(0x817d76,(0,0,-4),(0,0,2.5),2.14,n=14)
        h=17.5
        for i in range(4):
            a=pi*(i/2+.25)
            pt=lambda j,s=0:(cos(a+s*pi/2)*(1.87-.12*j),sin(a+s*pi/2)*(1.87-.12*j),2.5+3*j)
            tube(white,pt(0),pt(5),.16)
            for j in range(5):
                tube(steel,pt(j),pt(j+1,1),.09,n=5)
                tube(steel,pt(j,1),pt(j+1),.09,n=5)
    tube(steel,(0,0,h),(0,0,h+.3),2.47,n=16)
    rail(h+.3,2.37,white)
    post(0,0,h+.3,5.2 if flash else .54,.41,alloy)
    if flash:
        for j in range(2):
            post(0,0,h+2.1+j*1.48,1.19,.91,0x454940)
            post(0,0,h+3.3+j*1.48,.14,.96,ink)
    else:
        # Dark LED grid. No live reading available, so no command is lit.
        block(0x454647,0,0,h+3,3.41,.58,4.52)
        for side in (-1,1):
            block(0x161b1e,0,side*.31,h+3,3.16,.085,4.3)
            for i in range(7):
                for j in range(9):
                    tube(0x635737,((i-3)*.41,side*.35,h+3+(j-4)*.466),((i-3)*.41,side*.391,h+3+(j-4)*.466),.136,n=6)
    post(0,0,h+5.49,1.32,.036,steel)
    emit(key)
output=project/'assets'/'surfaces'/'tokyo-signals.glb'
bpy.ops.export_scene.gltf(filepath=str(output),export_format='GLB',export_texcoords=False,export_normals=True,export_materials='NONE',export_vertex_color='ACTIVE',export_all_vertex_colors=True,export_animations=False)
if '--' in sys.argv:
    target=Path(sys.argv[sys.argv.index('--')+1])
    for i,o in enumerate(list(bpy.context.scene.objects)):
        o.location.x=(i-4)*7.8
    scene=bpy.context.scene
    scene.world=bpy.data.worlds.new('Studio');scene.world.color=(.58,.65,.72)
    scene.render.engine='CYCLES';scene.cycles.samples=3;scene.cycles.use_denoising=True
    scene.render.resolution_x=1380;scene.render.resolution_y=640;scene.render.resolution_percentage=100
    bpy.ops.object.light_add(type='SUN',location=(0,0,60));sun=bpy.context.object;sun.data.energy=2.8;sun.rotation_euler=(.46,-.46,-.13)
    bpy.ops.object.camera_add(location=(28,-145,31));cam=bpy.context.object;scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=79
    cam.rotation_euler=(Vector((0,0,13))-cam.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=str(target/'blender.png');bpy.ops.render.render(write_still=True)
