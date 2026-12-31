"""Visual alignment only. Coordinates and limitations in tokyo-harbor-works.json."""
from pathlib import Path
import json, math
import bpy
root = Path(__file__).resolve().parents[1]
# Use the existing in-project Blender vertex paint and export helpers.
lib=(root/'scripts/shibaura.py').read_text(encoding='utf8')
exec(lib[lib.index('omni='):lib.index('def loc(')],globals())
from math import cos,sin,pi,hypot,atan2
from mathutils import Vector
folder=root/'assets/shibaura'
bpy.ops.wm.read_factory_settings(use_empty=True)
spec=json.loads((root/'data/tokyo-harbor-works.json').read_text(encoding='utf8'))
for name,cx,cz,area,L,floors in spec['sheds']:
    # Long axes run nearly north/south. The reported area is the first floor.
    D=area/L
    frame=(cx,-cz,2.65,-pi/2+.009)
    shell=0xd6d7d2 if name!='Shed3' else 0xc7c7bd
    box(0x7c817d,0,0,-1,L+2,D+2,4)
    box(shell,0,0,8.3,L,D,15)
    box(0xe5e7df,0,0,15.91,L+1,D+.92,.33)
    for s in (-1,1):
        box(0x9fa7a8,0,s*(D/2+.05),16.3,L,.39,.84)
        box(0xb9c0bc,s*(L/2+.04),0,16.3,.4,D,.84)
        box(0xb3babc,0,s*(D/2+1.48),5.91,L+1.35,3.56,.31)
        box(0x58626b,0,s*(D/2+3.24),5.83,L+1.35,.12,.26)
        box(0xbfc6be,0,s*(D/2+.65),1,L,1.56,.4)
        for h in (6.6,11.15):box(0xb1bbb9,0,s*(D/2+.11),h,L,.34,.39)
        count=round(L/10)
        for j in range(count):
            x=(j-.5*(count-1))*L/count
            wall=s*D*.5
            box(0x55616a,x,wall+s*.09,3.4,7.47,.24,4.44)
            box(0x9cabae,x,wall+s*.22,3.52,7,.11,4.21)
            for h in (1.8,2.5,3.2,3.9,4.6,5.3):
                box(0x778997,x,wall+s*.29,h,7,.05,.051)
            box(shell,x-4.2,wall+s*.27,8.29,.58,.64,14.68)
            box(0xd3a44c,x-4.2,wall+s*.62,1.92,.6,.13,1.38)
            for h in (9.2,13.71):
                box(0x425967,x,wall+s*.07,h,7.44,.21,1.31)
                for k in (-2.43,0,2.43):box(0xbac3bd,x+k,wall+s*.21,h,.165,.12,1.32)
            for h in (-1,1):
                box(0xc7ccc3,x,h*D*.31,16.3,1.48,1.6,.4)
        for j in range(4):
            y=(j-1.5)*D/4
            for h in (9.2,13.71):box(0x506371,s*(L/2+.04),y,h,.19,D/5,1.37)
        box(0xd1d1c9,s*(L/2-6),-D*.31,17.35,10,7.81,3.12)
        box(0xe2e6dc,s*(L/2-6),-D*.31,18.96,10.38,8.09,.16)
    bake(name)
for name,target,pts in spec['works']:
    if not pts:continue
    legs=[(b[0]-a[0],a[1]-b[1]) for a,b in zip(pts,pts[1:])]
    factor=target/sum(hypot(*p) for p in legs)
    assert abs(factor-1)<.092
    x,y=pts[0][0],-pts[0][1]
    print('TRACE',name,round(target/factor,2),target)
    for dx,dy in legs:
        span=hypot(dx,dy)*factor
        frame=(x,y,0,atan2(dy,dx))
        width=3.3 if name in ('Basin13','ShibauraWave') else 5.4
        box(0x586366,span*.5,0,-.7,span,width,4.22)
        box(0x82908e,span*.5,0,1.58,span,width,.54)
        count=max(1,round(span/11))
        for j in range(count):
            p=span*(j+.5)/count
            box([0xbdbab0,0xbab9b1,0xb7b9b4][j%3],p,0,2.04,span/count-.037,width+.11,.44)
            box(0xa1a5a1,p,-width*.31,2.48,span/count-.046,.86,.47)
        x+=dx*factor;y+=dy*factor
    bake(name)
export('tokyo-port')
