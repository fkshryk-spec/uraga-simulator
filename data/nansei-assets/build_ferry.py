"""Original 145 m island ferry. Run: blender -b --factory-startup -P build_ferry.py
Blender X starboard, Y ahead, Z up. GLB X starboard, -Z ahead, Y up. All units metres.
"""
import bpy, math, sys, pathlib
from mathutils import Vector as V
from math import pi, radians, sin, cos
from collections import defaultdict
out=pathlib.Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.unit_settings.system='METRIC'
mats={}
def paint(key,h,metal=0,rough=.52):
    def c(x):return x/12.92 if x<.04045 else ((x+.055)/1.055)**2.4
    rgb=[c(int(h[i:i+2],16)/255) for i in (0,2,4)]+[1]
    m=bpy.data.materials.new(key)
    m.diffuse_color=rgb
    m.use_nodes=True
    b=m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value=rgb
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    mats[key]=m
for row in [
 ('chalk','F8F8EE',0,.42),('shade','C4D3D8'),('lip','9AB4BB',.2),
 ('blue','0D537C',.05,.36),('wave','28B0B9'),('ochre','F5BB57'),
 ('keel','913D34',.12),('boot','263740'),('steel','577680',.22),
 ('deck','59847E'),('teak','B59570'),('bronze','B7884A',.56),
 ('rubber','182934'),('port','F33827'),('stbd','1EA474'),
 ('safety','FF631F'),('glass','17354B',.08,.25),('refl','335F75',.08,.28)
]:paint(*row)
# Pack all geometry into one drawable per material. UVs are intentionally absent.
parts=defaultdict(lambda:[[],[],[]])
def surface(mat,points,polys,smooth=False):
    verts,faces,flags=parts[mat]
    n=len(verts)
    verts.extend(tuple(p) for p in points)
    for poly in polys:
        faces.append(tuple(i+n for i in poly))
        flags.append(smooth)
def face(m,*a):surface(m,a,[range(len(a))])
def bridge(m,p,q,smooth=False):
    assert len(p)==len(q)
    n=len(p)
    surface(m,p+q,[(i,(i+1)%n,(i+1)%n+n,i+n) for i in range(n)],smooth)
def solid(m,p,q,sm=False):
    bridge(m,p,q,sm)
    face(m,*reversed(p));face(m,*q)
def prism(m,shape,z0,z1):
    solid(m,[(x,y,z0) for x,y in shape],[(x,y,z1) for x,y in shape])
def box(m,x,y,z,w,l,h,yaw=0):
    c,s=cos(yaw),sin(yaw)
    prism(m,[(x+u*c-v*s,y+u*s+v*c) for u,v in [(-w/2,-l/2),(w/2,-l/2),(w/2,l/2),(-w/2,l/2)]],z-h/2,z+h/2)
def tube(m,p,q,r,n=8,endRadius=None):
    P,Q=V(p),V(q); a=(Q-P).normalized()
    if (Q-P).length < .0001:return
    u=a.cross(V((0,0,1)) if abs(a.z)<.84 else V((1,0,0))).normalized()
    v=a.cross(u)
    ring=[u*cos(2*pi*i/n)+v*sin(2*pi*i/n) for i in range(n)]
    e=endRadius if endRadius!=None else r
    solid(m,[P+d*r for d in ring],[Q+d*e for d in ring],True)
def post(m,x,y,z,r,h,n=10,e=None):tube(m,(x,y,z),(x,y,z+h),r,n,e)
def oval(m,x,y,z,w,l,h,n=12):
    rings=[]
    for f in (-.499,-.335,-.167,0,.167,.335,.499):
        rings.append([(x+w*.5*cos(2*pi*i/n)*cos(f*pi),y+l*.5*sin(2*pi*i/n)*cos(f*pi),z+h*.5*sin(f*pi)) for i in range(n)])
    surface(m,sum(rings,[]),[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(6) for i in range(n)],True)
def rail(a,b,spacing=2.85,top='chalk',height=1.04,mid=True):
    p,q=V(a),V(b)
    for dz in ([height*.49,height] if mid else [height]):
        d=V((0,0,dz))
        tube(top if dz==height else 'shade',p+d,q+d,.039 if dz==height else .026,5)
    steps=max(1,math.ceil((p-q).length/spacing))
    for i in range(steps+1):
        x,y,z=p.lerp(q,i/steps);post('chalk',x,y,z,.04,height,5)
def bar(p,q,m='chalk',r=.055):tube(m,p,q,r,6)
def symmetry(seq):return seq+[(-x,y,z) for x,y,z in seq[::-1]]
def section(w,y0,y1,aft=.75,fore=2.25):
    return [(w-aft,y0),(w,y0+aft),(w,y1-fore),(w-fore,y1),(-w+fore,y1),(-w,y1-fore),(-w,y0+aft),(-w+aft,y0)]
def cabin(m,w,y0,y1,z0,z1,aft=.75,fore=2.25):prism(m,section(w,y0,y1,aft,fore),z0,z1)
# Stations are longitudinal y, moulded half-beam and the rise of the foredeck.
stations=[(-72.5,9.65,0),(-71,10.68,0),(-66,11.55,0),(-61,11.98,0),(-56,12,0),
 (-40,12,0),(-22,12,0),(-4,12,0),(12,12,0),(26,12,0),(35,11.97,0),
 (42,11.8,.04),(48,11.48,.17),(52,11.05,.32),(56,10.28,.52),(60,9.03,.78),
 (63,7.55,1.06),(66,5.66,1.39),(68,4.03,1.64),(70,2.37,1.92),(72,.5,2.21),(72.5,.07,2.3)]
def side(y):
    for i,(a,w,h) in enumerate(stations[:-1]):
        b,t,k=stations[i+1]
        if y<=b:return (w+(t-w)*(y-a)/(b-a),h+(k-h)*(y-a)/(b-a))
    return .07,2.3
def frame(z,f,bow,stern,flare=0):
    result=[]
    for y,w,h in stations:
        t=max(0,(y-32)/40.5);u=max(0,(-y-41)/31.5)
        result.append((w*f*(1-bow*.046*t*t-stern*.047*u*u),y-bow*t*t+stern*u*u,z+h*flare))
    return result
def deck(m,s):
    for a,b in zip(s,s[1:]):
        x,y,z=a;w,u,v=b
        face(m,a,b,(-w,u,v),(-x,y,z))
def shell(m,a,b,sm=False):bridge(m,symmetry(a),symmetry(b),sm)
# Forefoot and raked bow, fine entrance, cruiser transom and rounded bilges.
levels=[(-6.3,.67,10,16.8),(-6.08,.804,9.4,15),(-5.52,.90,8.6,13.7),
        (-4.25,.966,7,11.9),(-3,.989,5.8,10.2),(-1.4,.997,4.6,8.25),
        (-.34,1,4.24,3.15),(.48,1,3.94,2.26),(1.5,1,3.5,1.3),
        (3.1,1,2.97,.5),(5.7,1,2.09,.1),(8.55,1,1.1,0)]
strakes=[frame(*l) for l in levels]
bands=[('keel',0,6),('boot',6,7),('blue',7,11)]
for m,lo,hi in bands:
    rings=[symmetry(s) for s in strakes[lo:hi+1]]
    n=len(rings[0])
    surface(m,sum(rings,[]),[(j*n+i,j*n+(i+1)%n,(j+1)*n+(i+1)%n,(j+1)*n+i) for j in range(hi-lo) for i in range(n)],True)
face('keel',*reversed(symmetry(strakes[0])))
# Twin long sweeps of colour underneath the white bulwarks. No lettering or marks.
def paintline(z,rise,leap):
    s=frame(z,1,max(0,10.35-z)*.45,0)
    return [(x,y,h+side(y)[1]*rise+leap*max(0,min(1,(y+34)/70))**1.5) for x,y,h in s]
last=strakes[-1]
for m,row in [('blue',paintline(8.98,.62,.39)),('ochre',paintline(9.11,.62,.39)),('wave',paintline(9.66,.72,.47)),('chalk',frame(10.74,1,0,0,1))]:
    shell(m,last,row,True);last=row
inside=[(x*.981,y*.997,z) for x,y,z in last]
lower=[(x*.981,y*.997,z-.95) for x,y,z in last]
shell('chalk',last,inside)
shell('shade',inside,lower);deck('deck',lower)
# Bulbous bow
oval('keel',0,65.5,-3.52,3.7,11.8,3.9,18)
# Waterline and bollards.
for s in (-1,1):
    for y in range(-52,45,4):
        x=side(y)[0]
        tube('rubber',(s*(x-.07),y,7.58),(s*(x+.008),y,7.58),.23,10)
    for y in (-57,-39,-22,0,22,37):
        for dz in (1.6,1.92,2.24,2.56):
            box('chalk',s*11.993,y,dz,.014,.14,.067)
    for y in (-67,-64,-61,54,57.4,60.5,63):
        w,h=side(y)
        y0=y-1.0;y1=y+1.0
        p,q=side(y0),side(y1)
        a,b=(s*(p[0]+.028),y0),(s*(q[0]+.028),y1)
        pts=[(*a,9.85+p[1]),(*b,9.85+q[1]),(*b,10.43+q[1]),(*a,10.43+p[1])]
        face('rubber',*(pts if s>0 else pts[::-1]))
        bar((*a,9.89+p[1]),(*b,9.89+q[1]),'steel',.078)
    for y in (-67,-64,54.2,57.4,60.5,63):
        w,h=side(y)
        for dy in (-.35,.35):
            post('rubber',s*(w-1.25),y+dy,9.6+h,.19,.8)
            post('steel',s*(w-1.25),y+dy,10.4+h,.255,.08)
    # Mooring winches, anchor windlass, chains
    for y in (56.5,62.8,-67.5):
        w,h=side(y);x=s*(w-3.76);z=9.78+h
        box('shade',x,y,z+.21,2.44,1.65,.52)
        for dx in (-.95,.95):box('steel',x+dx,y,z+.69,.3,1.16,.97)
        tube('rubber',(x-1.3,y,z+1.18),(x+1.3,y,z+1.18),.51,14)
        for dx in (-.73,.73):tube('blue',(x+dx-.07,y,z+1.18),(x+dx+.07,y,z+1.18),.68,16)
    bar((s*3.74,62.8,12),(s*2.2,67,11.3),'rubber',.16)
    # Dark recessed hawse and the flukes follow the prow.
    for xy in [(5.49,64.7,7.5),(5.17,65.2,5.5)]:
        x,y,z=xy
        if z>6:tube('rubber',(s*(x-.9),y-.86,z),(s*(x+.69),y+.65,z),.72,14)
    tube('steel',(s*6.29,65.35,7.65),(s*5.56,65.38,5.05),.225,7)
    for dx in (-1,1):
        tube('steel',(s*5.56,65.38,5.06),(s*(5.56+dx*.95),65.38-dx*.9,5.09),.24,7)
        tube('steel',(s*(5.56+dx*.95),65.38-dx*.9,5.09),(s*(5.68+dx*1.1),65.2-dx,5.85),.36,7,.045)
    # Interior bow-thruster grille. Its opening is painted, not a collision mesh.
    tube('rubber',(s*6.1,59,-2.28),(s*7.2,59.7,-2.28),1.04,18)
    for v in (-.65,-.325,0,.325,.65):
        a=math.sqrt(1.04**2-v*v)
        bar((s*(7.24-.64*v),59.7+v,-2.28-a),(s*(7.24-.64*v),59.7+v,-2.28+a),'steel',.053)

# The car deck, side loading door and sheltered aft ramp.
cabin('chalk',11.56,-61,46.8,9.3,13.54,2,3.7)
cabin('shade',11.69,-61.4,47.05,13.48,13.75,1.6,3.5)
cabin('chalk',11.28,-58,44.2,13.75,16.42,1.5,3)
cabin('chalk',11.68,-58.7,45.1,16.42,16.71,1.65,3)
cabin('deck',11.48,-58.46,44.82,16.71,16.75,1.65,3)
cabin('chalk',9.12,-52,46.85,16.75,19.57,2.5,2.25)
cabin('chalk',9.33,-52.4,47.08,19.57,19.87,2.5,2.25)
cabin('chalk',8.89,-43,47.05,19.87,22.45,1.5,2)
cabin('lip',9.2,-43.37,47.32,22.45,22.62)
cabin('deck',9.07,-43.25,47.2,22.62,22.69)
for s in (-1,1):
    # Continuous window ribbons set off the observation lounge.
    box('wave',s*11.582,-6.38,13.05,.044,101,.185)
    box('blue',s*11.309,-5.65,15.27,.058,94.7,1.52)
    for k,(a,b,mid,width,n) in enumerate([
        (-55.2,-45,11.83,1.74,5),(-36,-8,11.83,1.59,13),(-5,5.5,11.83,1.59,5),(9.7,37,11.83,1.59,13),
        (-51,-29,15.34,2,10),(-26.2,1.1,15.34,2.02,12),(3.3,19.7,15.34,1.83,8),(22,40,15.34,2.03,8),
        (-47.8,-23,18.38,1.35,11),(-15,14,18.38,1.34,13),(16,41,18.38,1.35,11),
        (-37.7,-25.7,21.23,1.37,6),(-10.1,16.8,21.23,1.22,12),(21.5,40.4,21.23,1.29,9)]):
        rim,ht=((11.56,.91) if mid==11.83 else (11.34,1.18) if mid==15.34 else (9.12,.94) if mid==18.38 else (8.89,.93))
        for j in range(n):
            y=a+(b-a)*(j+.5)/n
            # Forward and rear ends of the window run wrap the rounded corners.
            box('shade' if mid!=15.34 else 'lip',s*(rim+.022),y,mid,.045,width+.12,ht+.12)
            box('refl' if (j*11+k)%9 in (3,7) else 'glass',s*(rim+.061),y,mid,.054,width,ht)
            if mid==15.34:
                box('blue',s*(rim+.096),y,mid,.08,.072,ht)
    for y in (-40.3,7.4,40.35):
        box('shade',s*11.595,y,11.68,.08,1.68,2.6)
        box('chalk',s*11.653,y,11.67,.05,1.41,2.35)
        box('glass',s*11.696,y,12.08,.046,.61,.62)
        box('ochre',s*11.756,y+.43,11.42,.09,.19,.1)
    for y in (-50.9,25):
        # Louvered vent fields in the garage deck.
        box('steel',s*11.995,y,8.3,.025,5.39,1.12)
        for j in range(5):box('blue',s*11.973,y,7.87+.21*j,.13,5.42,.092)
    for y in (-42.5,-34,-23.9,-12,2.2,11.25,25,34,41.5):
        box('chalk',s*11.42,y,17.92,.15,.18,2.42)
        bar((s*11.42,y,19.12),(s*9.04,y,19.65),'chalk',.09)
    for a,b in [(-55.9,-43),(-30,-29),(-16.7,9.6),(21.4,39.9)]:
        rail((s*11.42,a,16.75),(s*11.42,b,16.75))
    for a,b in [(-41.6,-27.5),(-13,9),(9,32)]:
        rail((s*8.99,a,22.69),(s*8.99,b,22.69))
    for a,b in [(-55.8,-43),(-30,-29),(-16.7,9.6),(21.4,39.9)]:
        box('chalk',s*11.42,(b+a)/2,16.92,.16,b-a,.40)
    for y in (-53.6,-15,8.55,30,39.2):
        # Orange rescue rings on suspended promenade rails.
        for k in range(12):
            def loop(j):return (s*11.54,y+.34*cos(j*pi/6),17.41+.34*sin(j*pi/6))
            tube('chalk' if k%3==0 else 'safety',loop(k),loop(k+1),.076,5)
    # Enclosed orange lifeboats cradled in davits.
    for y in (-36.5,-23.3,15.5):
        cx=s*10.53
        profile=[(0,-4.8),(.8,-4.28),(1.24,-3.27),(1.29,2.75),(.92,3.99),(.14,4.94),(-.14,4.94),(-.92,3.99),(-1.29,2.75),(-1.24,-3.27),(-.8,-4.28)]
        def boat(scale,z):return [(cx+scale*u,y+v*(.72+.28*scale),z) for u,v in profile]
        r=boat(.4,17.12)
        face('chalk',*r[::-1])
        for m,sc,z in [('chalk',.95,17.94),('rubber',1,18.06),('safety',.97,18.39),('safety',.63,19.05)]:
            p=boat(sc,z);bridge(m,r,p,True);r=p
        face('safety',*r)
        for j in (-2.45,-1.16,.12,1.34,2.46):
            box('rubber',cx+s*1.04,y+j,18.56,.105,.66,.32)
        box('safety',cx,y+1.3,19.33,1.34,1.74,.73)
        box('glass',cx+s*.68,y+1.3,19.42,.08,1.21,.32)
        for offset in (-4.97,4.97):
            post('shade',s*9.66,y+offset,16.7,.153,3.71)
            bar((s*9.66,y+offset,20.38),(s*11.56,y+offset,20.87),'chalk',.15)
            bar((s*11.56,y+offset,20.87),(s*10.39,y+offset*.73,18.8),'rubber',.036)
            box('steel',s*10.3,y+offset*.5,16.98,1.45,.48,.51)
    # Inflatable liferafts in canisters.
    for y in (23.7,26,28.3,30.6,-48.8,-46.65):
        x=s*10.66
        box('steel',x,y,17.03,1.08,1.41,.46)
        tube('chalk',(x,y-.77,17.53),(x,y+.77,17.53),.43,10)
        for dy in (-.38,.38):tube('lip',(x,y+dy-.035,17.53),(x,y+dy+.035,17.53),.46,10)
    # Aft promenade steps
    for k in range(15):
        box('shade',s*7.8,-57.38+k*.361,16.8+k*.205,1.53,.37,.18)
    for offset in (-.76,.76):
        bar((s*7.8+offset,-57.4,17.8),(s*7.8+offset,-52.05,20.84))
    for y in (-63.4,63):
        w,h=side(y)
        # Small deck light on mast
        post('shade',s*(w-1.6),y,h+9.8,.059,2.78)
        box('chalk',s*(w-1.6),y,h+12.57,.46,.63,.14)
        box('ochre',s*(w-1.6),y,h+12.47,.45,.6,.065)
    # prop shafts, boss caps, five curved blades, rudders
    x=s*5.45
    tube('steel',(x,-54,-3.12),(x,-66.7,-3.62),.315,12)
    tube('bronze',(x,-65.75,-3.63),(x,-67.42,-3.63),.575,16,.27)
    for d in (-1,1):tube('keel',(x,-64.5,-3.54),(x+d*1.33,-63,-1.24),.2,7)
    for j in range(5):
        t=j*2*pi/5
        p=[(.31,-.23),(.96,-.36),(1.82,-.37),(2.1,-.02),(2.12,.33),(1.83,.78),(1.39,.78),(.83,.34),(.32,.2)]
        def blade(d):return [(x+u*cos(t)-s*v*sin(t),-66.48-v*.435+d,-3.63+u*sin(t)+s*v*cos(t)) for u,v in p]
        solid('bronze',blade(.055*s),blade(-.055*s))
    post('keel',x,-69.42,-5.42,.31,6.15)
    prism('keel',[(x+.21,-71.4),(x+.32,-68.54),(x,-67.96),(x-.32,-68.54),(x-.21,-71.4)],-5.93,-1)
rail((-9.62,-58.23,16.75),(9.62,-58.23,16.75))
rail((-6.53,-52.1,19.87),(6.53,-52.1,19.87))
rail((-7.9,-43.15,22.69),(7.9,-43.15,22.69))
for z,y,w,n in [(12,-61.08,8.8,10),(15.31,-58.08,9.25,12),(18.41,-52.08,6.5,8),(21.32,-43.08,6.63,8),(12,46.89,7.42,8),(15.31,44.29,7.42,8),(18.43,46.93,6.56,8),(21.26,47.13,6.5,8)]:
    for k in range(n):
        box('glass',w*((k+.5)/n*2-1),y,z,(2*w/n)-.36,.17,.94)
# Weather deck vent trunks and centreline aft stairs
for x in (-4.8,4.8):
    for y in (-55.4,-49.3,-46.33):
        z=16.75 if y<-52 else 19.87
        box('shade',x,y,z+.57,2.4,1.82,1.22)
        box('chalk',x,y,z+1.22,2.57,1.97,.16)
        for i in range(4):box('steel',x,y-.937,z+.235+.22*i,1.99,.073,.12)
# Vertical stern gate and tie rods. Side loading ramp forward.
box('rubber',0,-72.06,6.23,12.4,.4,7.24)
box('steel',0,-72.29,6.27,11.76,.21,7)
for i in range(-5,6):box('lip',i,-72.406,6.28,.16,.14,6.75)
for s in (-1,1):
    box('ochre',s*5.78,-72.408,6.27,.22,.16,7.09)
    tube('steel',(s*6,-72.25,9.6),(s*7.7,-65.52,11.8),.153,8)
    post('chalk',s*7.7,-65.52,9.55,.29,2.58)
box('rubber',11.84,40.69,6.31,.12,9.72,6.1,.031)
box('steel',11.875,40.69,6.31,.10,9.37,5.86,.031)
for i in range(-4,5):box('lip',11.951-.031*i,40.69+i,6.31,.105,.113,5.73)
for dz in (-2.83,2.83):box('ochre',11.937,40.69,6.31+dz,.105,9.38,.124,.031)

# Panoramic forward bridge with overhanging roof and angled bridge wings
foot=[(8.93,38.81),(9.25,41.64),(11.74,42.48),(11.74,46.11),
      (8.11,47.23),(6.95,48.88),(4.23,49.78),(0,50.09)]
def centerShape(line):return line+[(-u,v) for u,v in line[-2::-1]]
def bridgeRing(z,extra=0):
    return [(x*(1+.012*extra),y+extra*max(0,(y-41)/9),z) for x,y in centerShape(foot)]
solid('chalk',bridgeRing(22.44,.05),bridgeRing(22.83,.12))
solid('chalk',bridgeRing(22.83),bridgeRing(23.72))
winc=bridgeRing(23.72);wint=bridgeRing(25.31,.55)
bridge('glass',winc,wint)
for i in range(len(winc)):
    a,b=V(winc[i-1]),V(winc[i]);c,d=V(wint[i-1]),V(wint[i])
    count=max(1,round((b-a).length/1.46))
    for j in range(count):bar(a.lerp(b,j/count),c.lerp(d,j/count),'chalk',.089)
solid('chalk',bridgeRing(25.31,.73),bridgeRing(25.64,.78))
solid('deck',bridgeRing(25.64,.41),bridgeRing(25.72,.44))
for s in (-1,1):
    bar((s*8.44,44,19.47),(s*11.55,44,22.63),'shade',.285)
    box('blue',s*11.7,44.12,23.37,.26,3.08,.47)
    box('port' if s<0 else 'stbd',s*11.86,44.58,23.43,.17,.63,.36)
    rail((s*8.78,39.2,25.72),(s*9.08,41.67,25.72),1.25)
    rail((s*9.08,41.67,25.72),(s*11.61,42.52,25.72),1.28)
    post('shade',s*7.55,45.4,25.7,.212,.98)
    tube('chalk',(s*7.55,45.07,26.63),(s*7.55,45.95,26.63),.411,14)
    tube('refl',(s*7.55,45.93,26.63),(s*7.55,46.07,26.63),.343,14)
    post('shade',s*5.84,41.76,25.7,.42,.65)
    oval('chalk',s*5.84,41.76,26.88,1.55,1.55,1.61)
    for x in (3,6):
        post('shade',s*x,39.75,25.71,.077,3.2)
        post('chalk',s*x,39.75,28.9,.035,1.83)
    bar((s*3.3,40.14,25.65),(s*.36,44.3,31.19),'shade',.076)
    bar((s*5.74,47.9,25.65),(s*.18,44.3,33.25),'steel',.021)
rail((-8.66,39.02,25.72),(8.66,39.02,25.72))
# Mainmast, aerials and radars
post('chalk',0,44.3,25.58,.48,7.42,10,.19)
for z,length,y in [(28.03,6.91,46.7),(30.24,4.58,42.38)]:
    box('chalk',0,(44.3+y)/2,z,1.38,abs(44.3-y)+1.16,.18)
    bar((0,y,z),(0,44.3,z-1.85),'shade',.124)
    post('shade',0,y,z,.38,.54)
    box('chalk',0,y,z+.74,length,.36,.43,.08 if z<30 else -.45)
box('chalk',0,44.3,31.61,8.02,.3,.26)
for s in (-1,1):
    bar((3.72*s,44.3,31.6),(0,44.3,29.53),'shade',.085)
    post('chalk',3.77*s,44.3,31.7,.09,1.02)
    post('ochre',3.77*s,44.3,32.72,.12,.18)
post('chalk',0,44.3,33,.084,1.76)
post('ochre',0,44.3,34.76,.115,.24)
# Windswept funnel on a top-deck machinery trunk
cabin('chalk',4.16,-31.25,-12.64,22.6,24.18,1.3,1.22)
for s in (-1,1):
    for pos in (-27.5,-22,-16.5):
        box('rubber',s*4.17,pos,23.43,.06,4.58,.94)
        for k in range(5):box('lip',s*4.25,pos,23.04+.2*k,.14,4.65,.078)
def stack(z):
    d=z-24
    return [(cos(i*pi/10)*(3.55-d*.073),-19.57+sin(i*pi/10)*(6.34-d*.173)-d*.31,z) for i in range(20)]
r=stack(24.18)
for color,z in [('blue',26.58),('wave',27.83),('chalk',28.09),('ochre',28.63),('blue',30.3),('rubber',31.26)]:
    p=stack(z);bridge(color,r,p,True);r=p
face('rubber',*r)
for x in (-1.15,1.15):
    for y in (-23.5,-20.35):post('rubber',x,y,31.26,.72,.62,14)
# Ventilators and radomes
for y in (-36,-8.5,7,17.8,29.2):
    for s in (-1,1):
        x=s*(4.9 if y!=-36 else 3.42)
        box('shade',x,y,23.39,3.5,4.49,1.5)
        box('chalk',x,y,24.15,3.66,4.62,.16)
        for i in range(5):box('steel',x+s*1.78,y,22.99+i*.193,.1,3.75,.08)
        for v in (y-1.01,y+1.01):
            post('steel',x,v,24.255,.85,.08,16)
            post('shade',x,v,24.33,.35,.08,8)
            for j in range(3):box('lip',x,v,24.356,.118,1.52,.032,pi*j/3)
for y in (4,28):
    post('chalk',0,y,22.69,.75,1.7)
    post('shade',0,y,24.39,1.39,.23,18)
    oval('chalk',0,y,25.27,2.7,2.7,2.59,18)
for y,z,h in [(68,11.2,6.94),(-39.25,22.69,6.73)]:
    post('chalk',0,y,z,.2,h,10,.085)
    box('chalk',0,y,z+h*.7,4.51,.16,.15)
    post('ochre',0,y,z+h,.135,.3)
    for s in (-1,1):bar((s*1.76,y-1.64,z),(0,y,z+h*.58),'shade',.072)
# Peak particulars include guards: scale the transverse axis once and preserve Y/Z.
max_x=[max(abs(p[0]) for v,_,_ in parts.values() for p in v if (p[0]>0)==side) for side in (False,True)]
objects=[]
for m,(verts,polys,smooth) in parts.items():
    mesh=bpy.data.meshes.new(m)
    mesh.from_pydata([(x*12/max_x[x>0],y,z) for x,y,z in verts],[],polys)
    mesh.validate()
    mesh.materials.append(mats[m])
    for i,f in enumerate(mesh.polygons):f.use_smooth=smooth[i]
    mesh.update()
    obj=bpy.data.objects.new(m,mesh);objects.append(obj);scene.collection.objects.link(obj)
bounds=[(min(p[i] for o in objects for p in o.bound_box),max(p[i] for o in objects for p in o.bound_box)) for i in range(3)]
assert all(abs(x-a)<.001 and abs(y-b)<.001 for (x,y),(a,b) in zip(bounds,[(-12,12),(-72.5,72.5),(-6.3,35)])),bounds
print("BLENDER XYZ BOUNDS",bounds)
bpy.ops.export_scene.gltf(filepath=str(out/'ferry.glb'),export_format='GLB',export_yup=True,export_normals=True,
    export_texcoords=False,export_animations=False,export_cameras=False,export_lights=False,
    export_materials='EXPORT',export_extras=False)
print('SIZE', (out/'ferry.glb').stat().st_size, 'MATERIALS',len(objects),'TRIANGLES',sum(len(f.vertices)-2 for o in objects for f in o.data.polygons))
if '--preview' in sys.argv:
    scene.world=bpy.data.worlds.new('Harbor')
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes['Background']
    bg.inputs[0].default_value=(.52,.69,.85,1)
    bg.inputs[1].default_value=.97
    scene.render.engine='CYCLES';scene.cycles.samples=5
    scene.render.resolution_percentage=100
    scene.render.resolution_x=1140;scene.render.resolution_y=660
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.view_settings.exposure=.1
    bpy.ops.object.light_add(type='SUN',location=(0,0,120))
    sun=bpy.context.active_object;sun.data.energy=3.8;sun.data.angle=.24
    sun.rotation_euler=(radians(30),radians(38),radians(11))
    bpy.ops.object.camera_add(location=(174,140,81))
    cam=bpy.context.active_object;scene.camera=cam
    cam.data.type='ORTHO'
    for name,p,width,target in [('bow',(175,151,79),146,(0,0,11)),('aft',(-162,-86,41),158,(0,0,11)),('bridge',(60,80,42),48,(0,38,20)),('propellers',(30,-102,-18),29,(0,-67,-2))]:
        cam.location=p;cam.data.ortho_scale=width
        cam.rotation_euler=(V(target)-V(p)).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=str(out/(name+'.png'));bpy.ops.render.render(write_still=True)
