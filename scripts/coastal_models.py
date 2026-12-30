"""Japanese working harbours, metres, sea on -Z. Run under Blender 4.5."""
from pathlib import Path
lib=Path(__file__).with_name('atlantic_models.py')
exec(compile(lib.read_text(encoding='utf8').split('# Quayside gantry')[0],str(lib),'exec'))
out=out.with_name('coastal.glb')
cream=0xe5daca
for length,name,h,col in [(575,'RedSpan',28,0xb94332),(124,'BronzeSpan',5,0x87765d),(252,'BlueSpan',43,0x5b928d)]:
    box(0x7d8183,0,h,0,length,.9,11)
    n=6 if h>6 else 5
    unit=length/n
    for sign in (-1,1):
        z=sign*5.3
        box(col,0,h-.84,z,length,.95,.56)
        for i in range(n):
            x=-length/2+i*unit
            if h>6:
                for k in range(6):
                    a=x+unit*k/6
                    b=a+unit/6
                    y=h-3-4*(2*k/6-1)**2
                    Y=h-3-4*(2*(k+1)/6-1)**2
                    bar(col,(a,y,z),(b,Y,z),.87)
                    bar(col,(a,y,z),(b,h-1,z),.42)
                    bar(col,(a,y,z),(a,h-1,z),.36)
            if i and sign==1:
                box(0x959692,x,(h-6)/2-2,0,4.4,h-1,11)
                box(cream,x,h-6 if h>6 else h-1.6,0,6.5,2,12)
            for k in range(4):
                x1=x+k*unit/4+2
                box(steel,x1,h+1,z,.18,1.6,.18)
                if k==0:
                    box(steel,x1,h+3.2,z,.18,6.4,.18)
                    box(cream,x1,h+6.4,z-sign*.7,.39,.21,1.6)
        box(white,0,h+1.6,z,length,.14,.14)
    emit(name)
# Masonry lantern room, balcony, watch house
for y1,y2,d,c in [(-1,1,6,shade),(1,14,4.8,white),(14,14.9,6.3,cream),(14.9,15.6,5,white),(15.6,18.4,3.5,glass),(18.4,19.3,4.4,steel),(19.3,20,2.8,white)]:
    bar(c,(0,y1,0),(0,y2,0),d,18)
for j in range(18):
    a=tau*j/18;b=a+tau/18
    pt=lambda t:(3*cos(t),16,3*sin(t))
    bar(steel,pt(a),pt(b),.09)
    bar(steel,pt(a),(3*cos(a),14.7,3*sin(a)),.09)
    bar(white,(1.76*cos(a),15.5,1.76*sin(a)),(1.76*cos(a),18.7,1.76*sin(a)),.09)
box(white,4,2.45,0,8,5,6)
box(steel,4,5,0,8.8,.3,6.8)
emit('LightTower')
# Dock with travelling crane and open keel blocks
for sign in (-1,1):
    box(0x757578,sign*20,.12,0,8,2,136)
    for i in range(4):
        box(0x999285,sign*(19-i),-i*.6,0,2,.8,136)
    for z in (-12,12):
        bar(yellow,(sign*21,0,z),(sign*21,35,0),2.1)
        bar(rust,(sign*21,1,z),(sign*21,2,z),4,8)
    box(steel,sign*21,12,0,2,1,16)
box(blue,0,-1.9,0,32,.6,136)
box(yellow,0,36,0,58,3.5,5)
box(paint,7,39,0,8,3.1,5)
for x in (5,8):
    box(steel,x,30,0,.21,12,.19)
box(rust,6.5,24,0,5,2,3)
emit('Yard')
# Grain elevator and enclosed conveyor
for i in range(6):
    for z in (-6,6):
        x=(i-2.5)*12
        bar(cream,(x,0,z),(x,28,z),11.8,16)
        bar(shade,(x,28,z),(x,29.2,z),10.8,16)
        box(blue,x,29.8,z,3,1.2,2)
        box(steel,x,13.9,z-5.97,.21,27,.2)
for z in (-6,6):box(paint,0,31,z,73,2.7,3)
box(0xc6c6c3,31,19,0,8,38,10)
box(blue,31,36,-5.1,7,1,.19)
bar(0xd9d4bf,(31,30,-6),(31,19,-57),2.7)
emit('Silos')
for fish in (False,True):
    w=45 if fish else 34
    box(0xb8a183 if not fish else cream,0,4,0,w,8,15)
    for sign in (-1,1):
        extrusion(0x485863 if not fish else paint,(0,8,sign*8),(0,10,0),w+2,.5)
        for i in range(-3,4):
            box(glass,5*i,5.45,sign*7.58,3.9,1.34,.12)
            box(white,5*i,5.45,sign*7.66,.12,1.37,.12)
            box(steel,5*i,2.1,sign*7.58,3.76,3.92,.14)
            box(0xa37353,5*i+2.28,4,sign*7.57,.5,8,.4)
    if fish:
        box(blue,0,5,-10,46,.5,6)
        for i in range(-5,6):
            box(shade,4*i,2.6,-12,.27,5,.27)
            for j in range(3):box((yellow,paint,white)[j],4*i+1,.32+j*.57,-11,1.87,.54,1.4)
    emit('Market' if fish else 'CanalStore')
for k in range(3):
    x=k*16-16
    h=7+k*3
    box((cream,0xb28873,0xebe4ca)[k],x,h/2,0,14,h,9)
    box(steel,x,h+.1,0,15,.45,10)
    for j in range(3+k):
        for i in range(5):box(glass,x-5+i*2.5,1.56+2.33*j,-4.6,1.93,1.15,.22)
    box(paint,x,h+1.3,0,4,2.2,3)
emit('SeasideTown')
box(0x8a8885,0,.14,0,16,.6,28)
for x in (-7,7):
    box(0x395f83,x,5,0,1.3,10,3)
    bar(white,(x,9,0),(x,1,-12),.19)
    bar(white,(x,9,0),(x,1,12),.19)
    box(yellow,x,1,0,.74,.8,27)
box(paint,0,10,0,16,1,3)
emit('CarRamp')

exec(compile("bpy.ops.export_scene.gltf("+lib.read_text(encoding="utf8").split("bpy.ops.export_scene.gltf(")[-1],str(lib),'exec'))
