"""Blender 4.5 -b --factory-startup -t 2 --python scripts/guard_small.py -- <output> [--study]
Anonymous game hulls from seven distinct vessel profiles. Source photos only viewed, no imported artwork.
Reference dimensions & silhouettes: https://www.kaiho.mlit.go.jp/soubi-yosan/sentei/ship.html
https://www.kaiho.mlit.go.jp/08kanku/vessel/hotaka.html
https://www.kaiho.mlit.go.jp/03kanku/equip/
All hull lines, drafts, heights, underwater gear and deck fittings are estimates.
The 50 m breadth is approximate. PC keys denote types, not LOA.
"""
import sys, bpy
from math import pi,tau,sin,cos
from pathlib import Path
from mathutils import Vector
out=Path(sys.argv[sys.argv.index('--')+1]).resolve()
out.mkdir(exist_ok=True,parents=True)
sides=(-1,1)
# length, beam, draft, air draft, bridge eye forward, eye height, signal yard (half, height, aft), aft deck, flare, water jets, screws
designs={
 'jpm56':(56,8.5,2.1,20.2,9.4,7.72,1.48,17.6,3.4,1.91,2.78,3,0),
 'jps46':(46,7.5,1.65,17.4,7.85,6.58,1.38,15,2.4,1.56,2.22,1,2),
 'jps50':(50,8.,1.8,21.8,8.8,7.18,1.4,19.2,2.4,1.76,2.5,3,0),
 'jpc35':(37,6.7,1.55,14.6,4.75,5.94,1.15,12.25,1.9,1.47,1.8,2,0),
 'jpc30':(32,6.5,1.32,13.8,6.05,5.46,1.1,11.6,1.55,1.36,1.74,2,0),
 'jpc23':(27,5.6,1.2,11.8,5.25,4.97,.98,10,.48,1.24,1.37,0,2),
 'jcl20':(20,4.5,1.05,9.95,3.92,4.02,.85,8.3,.48,1.05,1.11,0,2)}
white,cold,silver,rub,red=0xf6f6ed,0xd6e0e3,0xaabcc2,0x252d38,0xaa3c2f
ink=0x0c1e26
grey,mid,glass,sky,foam,rope,orange=0x546b76,0x7d969c,0x102630,0x1d485b,0xeaf1ef,0xefe1c3,0xf35424
def b(p):
    x,y,z=p
    return x,-z,y
def begin():
    global verts,faces,colors
    verts=[];faces=[];colors=[]
def point(p):
    verts.append(b(p))
    return len(verts)-1
def poly(c,*idx):
    faces.append(idx);colors.append(c)
def face(c,*p):
    poly(c,*(point(x) for x in p))
def tube(c,a,d,w,n=5,caps=False,tip=None):
    a,d=Vector(a),Vector(d)
    axis=(d-a).normalized()
    u=axis.orthogonal().normalized()
    v=axis.cross(u)
    rings=[]
    for o,r in ((a,w),(d,tip or w)):
        rings.append([point(o+(u*cos(tau*i/n)+v*sin(tau*i/n))*(r*.5)) for i in range(n)])
    a,d=rings
    if caps:
        poly(c,*reversed(a));poly(c,*d)
    for i in range(n):poly(c,a[i-1],a[i],d[i],d[i-1])
def run(c,pts,w,n=3):
    for a,d in zip(pts,pts[1:]):tube(c,a,d,w,n)
def loft(x,z,sections):
    prev=None
    for y,w,l,r,color in sections:
        e=w*.5;f=l*.5
        row=[point((x+u,y,z+v)) for u,v in [(-e+r,-f),(e-r,-f),(e,-f+r),(e,f-r),(e-r,f),(-e+r,f),(-e,f-r),(-e,-f+r)]]
        if prev:
            for i in range(8):poly(color,prev[i-1],row[i-1],row[i],prev[i])
        else:poly(color,*row)
        prev=row
    poly(color,*reversed(row))
def box(c,x,y,z,w,h,d):
    p=[point((x+i*w*.5,y+j*h*.5,z+k*d*.5)) for j in sides for i,k in ((-1,-1),(1,-1),(1,1),(-1,1))]
    poly(c,*p[:4]);poly(c,*reversed(p[4:]))
    for i in range(4):
        j=(i+1)%4
        poly(c,p[i],p[i+4],p[j+4],p[j])
def post(c,x,y,z,d,h,n=7):
    tube(c,(x,y,z),(x,y+h,z),d,n,True)
def rail(pts,h=.82):
    for x,y,z in pts:post(cold,x,y,z,.037,h,4)
    for f in [.46,1]:run(white,[(x,y+h*f,z) for x,y,z in pts],.038 if f==1 else .021)
def sheer(t):return deck+flare*max(0,1-t*2.45)**1.64
def beam(t):
    p=min(1,max(.001,t/.4))
    return .49998*B*(1-(1-p)**(1.52 if sharp else 1.94))*(1-.115*max(0,(t-.64)/.36)**2)
def longitudinal(t):return (t-.5)*L
def sideDot(side,c,x,y,z,d,h=.043):
    tube(c,(side*x,y,z),(side*(x+h),y,z),d,9,True)
def hull():
    sequence=[0,.012,.03,.05,.09,.13,.18,.23,.28,.34,.4,.48,.55,.64,.72,.80,.88,.94,.982,1]
    for s in sides:
        prev=None
        for t in sequence:
            a=beam(t);d=sheer(t);z=longitudinal(t)
            # Fine entries, flared stem, hard chine, hollow forefoot and cut-away stern.
            u=max(0,1-t/.22)**1.4
            v=max(0,(t-.86)/.14)
            q=1-.49*v
            row=[]
            for frac,y,off,color in [(0,-D*q,1.28,red),(.32,-.88*D*q,1.2,red),(.75,-.58*D*q,1.06,red),
                 (.91,-.17*D,.9,red),(.937,-.045,.84,red),(.945,.036,.81,rub),
                 (.976,.33*d,.57,cold),(.995,.39*d,.53,white),(.989,.43*d,.45,silver),
                 (1,d-.085,.04,white),(.985,d,0,cold),(0,d,0,mid)]:
                row.append(point((s*frac*a,y,z+off*(u*L*.075-v**3*.058*L))))
                if prev and len(row)>1:
                    i=len(row)-1
                    j=(prev[i-1],prev[i],row[i],row[i-1])
                    poly(color,*(j if s==1 else j[::-1]))
            if not prev:poly(white,*(row[::-1] if s==1 else row))
            prev=row
        poly(cold,*(prev if s==1 else prev[::-1]))
        for start,stop in ((.018,.278),(.28,.68),(.68,.983)):
            steps=int((stop-start)*L/1.65)+3
            seq=[start+i*(stop-start)/steps for i in range(steps+1)]
            rail([(s*beam(t)*.96,sheer(t),longitudinal(t)) for t in seq],.83 if L>=30 else .67)
        run(cold,[(s*beam(t)*.99,sheer(t)-.084,longitudinal(t)+.05) for t in sequence[1:-1]],.067)
        if L<33:
            run(rub,[(s*beam(t)*.977,sheer(t)*.86,longitudinal(t)+.1) for t in sequence[1:-1]],.091,5)
        # Fairleads, bollards and anchor recess.
        for t in [.094,.22,.69,.94]:
            x=beam(t)*.81
            box(mid,s*x,sheer(t)+.064,longitudinal(t),.31,.106,.71)
            for off in (-.185,.185):
                post(grey,s*x,sheer(t)+.078,longitudinal(t)+off,.114,.24)
                post(silver,s*x,sheer(t)+.31,longitudinal(t)+off,.174,.031)
        sideDot(s,rub,beam(.119),sheer(.119)*.57,longitudinal(.12),B*.078,.07)
        for j in (-1,1):
            tube(grey,(s*(beam(.119)+.09),sheer(.119)*.63,longitudinal(.12)),(s*(beam(.119)+.05),sheer(.119)*.38,longitudinal(.12)+j*.26),.082,4)
        for t in (.72,.775,.83,.885):
            box(grey,s*(beam(t)-.02),deck*.7,longitudinal(t),.058,.092,.32)
    rail([(f*B*.21,deck,longitudinal(.987)) for f in (-2,-1,0,1,2)],.78)
    for t in (.143,.92):
        post(cold,0,sheer(t),longitudinal(t),.54,.18,9)
        post(grey,0,sheer(t)+.17,longitudinal(t),.34,.32)
        post(silver,0,sheer(t)+.45,longitudinal(t),.51,.083)
    # Recessed waterjet outlets or propeller pairs below the counter.
    for i in range(jets):
        x=(i-(jets-1)/2)*B*.22
        tube(grey,(x,-.071,L*.42),(x,-.071,L*.488),B*.119,8,True,B*.095)
        tube(rub,(x,-.071,L*.487),(x,-.071,L*.49),B*.074,8,True)
    if props:
        for s in sides:
            x=s*B*.224
            tube(grey,(x,-D*.32,L*.28),(x,-D*.66,L*.415),.13,7,True)
            for a in range(4):
                tube(0xa1804f,(x,-D*.66,L*.406),(x+D*.29*cos(a*pi/2),-D*.66+D*.29*sin(a*pi/2),L*.411),D*.12,5,True)
            box(red,x,-D*.49,L*.446,.095,D*.77,.045*L)
def ring(s,x,y,z,d=.31):
    run(orange,[(s*x,y+d*cos(a*tau/12),z+d*sin(a*tau/12)) for a in range(13)],d*.31,5)
    for a in range(4):box(foam,s*x,y+d*cos(a*pi/2),z+d*sin(a*pi/2),.118,.114,.097)
def house():
    level=eye-1.38; roof=eye+.81
    nose=-fore+.31
    aft=zm+(1.23 if L>37 else -.28 if fire else .34)
    start=nose-(3 if big else 1 if fire else .48)
    end=L*(.175 if big else .193 if not tiny else .137)
    w=B*(.73 if big else .694)
    # Raised forecastle cabin and access passage.
    loft(0,(start+end)/2,[(deck-.06,w,end-start,.42,cold),(level-.22,w-.24,end-start-.6,.43,white),(level-.18,w-.24,end-start-.6,.42,cold)])
    loft(0,(start+end)/2,[(level-.18,w+.18,end-start-.12,.35,grey),(level-.044,w+.23,end-start-.1,.39,white),(level,w+.16,end-start-.2,.43,mid)])
    # Sloping pilothouse clerestory with wrap-around angular, individually glazed frames.
    width=B*(.79 if big else .749)
    z=(nose+aft)/2;l=aft-nose
    loft(0,z,[(level,width-.42,l-.41,.43,white),(eye-.54,width-.39,l-.37,.38,white),
        (eye-.475,width-.35,l-.34,.39,grey),(eye+.31,width,l,.48,glass),(eye+.43,width+.035,l+.07,.42,cold),
        (eye+.5,width+.23,l+.32,.45,white),(roof-.075,width+.21,l+.30,.45,white),(roof,width+.13,l+.22,.45,silver)])
    n=7 if big else 5
    for i in range(n+1):
        f=(i/n-.5)
        tube(white,(f*(width-1.1),eye-.55,nose+.15),(f*(width-.93),eye+.41,nose-.06),.086,4)
    for s in sides:
        for i in range(1+round((l-1)/1.16)):
            a=i/round((l-1)/1.16)
            tube(white,(s*(width/2-.163),eye-.52,nose+.53+a*(l-1.06)),(s*(width/2+.03),eye+.42,nose+.46+a*(l-.92)),.113,5)
        door=min(aft-1,nose+3.48)
        box(cold,s*(width/2-.033),level+1,door,.11,1.93,.86)
        box(ink,s*(width/2+.028),level+1.29,door,.04,.61,.54)
        box(silver,s*(width/2+.04),level+.95,door+.18,.044,.042,.23)
        ring(s,width/2+.047,level+.52,door+.99,.234 if tiny else .281)
        if big or fire:
            # Continuous wing coaming and support brackets.
            box(white,s*B*.427,level-.09,nose+l*.31,B*.138,.18,l*.51)
            rail([(s*B*.487,level,nose+l*f) for f in (.07,.17,.31,.43,.55)],.91)
            for f in (.12,.49):tube(cold,(s*B*.31,level-1.1,nose+l*f),(s*B*.476,level-.18,nose+l*f),.16,4)
        if big:
            # Access ladder and ventilation; differences between the two fast hulls.
            loc=end-1.21
            for f in (-1,1):post(cold,s*(w/2+.065),deck+.13,loc+.253*f,.052,level-deck+.58)
            for i in range(int((level-deck)/.291)):
                box(silver,s*(w/2+.074),deck+.18+i*.291,loc,.074,.047,.55)
            if name=='jps50':
                for j in range(12):box(grey,s*(w/2+.023),level-1.48+j*.084,end-3.54,.053,.056,1.85)
                post(white,s*B*.35,deck,.107*L,.3,level-deck)
            if name=='jps46':
                for f in (.28,.54,.66):
                    tube(rub,(s*beam(f)*.966,sheer(f)+.41,longitudinal(f)),(s*beam(f)*.961,sheer(f)-.88,longitudinal(f)),.224,6,True)
            for i in range(5):
                sideDot(s,grey,w/2-.083,level-1.16,start+2.25+i*2.15,.35)
                sideDot(s,glass,w/2-.04,level-1.16,start+2.25+i*2.15,.26)
            box(cold,s*(w/2-.008),deck+1.02,start+4.81,.137,2.04,1.06)
            sideDot(s,glass,w/2+.084,deck+1.54,start+4.81,.34)
        else:
            box(grey,s*(w/2-.052),deck+.48,end-1.4,.08,.51,1.95)
            for i in range(7):box(silver,s*(w/2-.012),deck+.24+i*.08,end-1.4,.036,.027,1.89)
        for i in range(2 if big else 1):
            box(cold,s*(width/2-.29),roof+.14,nose+.74+i*.43,.36,.29,.36)
        # Flexible antennae.
        h=(H-roof)*.53
        run(grey,[(s*width*.41,roof+h*f,nose+l*.54+.24*h*f*f) for f in (0,.25,.6,1)],.035,4)
        post(white,s*width*.41,roof,nose+l*.54,.117,.43)
    if not big and not fire:
        box(grey,0,level+.55,(aft+end)/2,w-.71,1.06,end-aft)
        box(white,0,level+1.11,(aft+end)/2,w-.59,.117,end-aft+.13)
        for s in sides:
            run(cold,[(s*(w-.73)/2,level,aft),(s*(w-.73)/2,eye+.35,aft),(s*(w-.73)/2,eye+.35,end),(s*(w-.73)/2,level,end)],.06,4)
        if tiny or name=='jpc23':
            for s in sides:
                box(rub,s*(w/2-.315),level+.67,(end+aft)/2,.088,.75,end-aft-.05)
                box(white,s*(w/2-.309),level+1.085,(end+aft)/2,.146,.103,end-aft+.07)
    else:
        for s in sides:
            rail([(s*(width*.5-.15),roof,nose+l*f) for f in (.06,.14,.27,.4,.52,.64,.78,.93)],.72)
    return roof

def mast(roof):
    # Different mast heads: two-level pylons, tall telescoping columns, forward radar mastlets.
    low=roof+.32*(H-roof)
    if fire:
        for s in sides:
            x=s*.78
            post(white,x,eye-1.35,zm+1.12,.72,low-eye+1.38)
            post(silver,x,low,zm+1.12,.49,1.23)
            post(orange,x,low+1.2,zm+1.12,.31,.44)
            tube(orange,(x,low+1.5,zm+1.12),(s*1.44,low+1.97,zm+.07),.16,6,True,.082)
    if big or fire:
        w=1.7 if big else 1.12
        loft(0,zm,[(eye-1.36,w,2.01,.26,cold),(roof+.22,w-.11,1.83,.23,white),
            (low,w*.51,.89,.145,cold),(low+.14,w*.54,.92,.15,white)])
        run(white,[(0,roof,zm-1.95),(0,low,zm-.2)],.173)
        for s in sides:
            x=.26*s
            post(mid,x,roof,zm+.97,.047,low-roof)
        for i in range(round((low-roof)*2.9)):box(mid,0,roof+.28+i*.34,zm+.975,.58,.042,.04)
        box(white,0,low,zm-.67,1.44,.14,2.73)
        post(white,0,low,zm-1.58,.35,.64)
        box(cold,0,low+.73,zm-1.58,2.04,.172,.185)
    else:
        tube(white,(0,eye-.89,zm-.61),(0,low+.08,zm),.18,6)
        for s in sides:tube(cold,(.64*s,eye+.03,zm+.31),(0,low,zm),.13,5)
    post(white,0,low-.07,zm,.155 if not big else .268,H-low-.15)
    post(cold,0,H-.22,zm,.086,.22)
    for k,f in enumerate((hy,hy-(1.64 if big else 1.11))):
        spread=yard if not k else yard*.79
        box(white,0,f,zm,spread*2,.104,.14)
        for s in sides:
            tube(silver,(0,f-.63,zm),(s*spread*.9,f-.03,zm),.061,4)
            post(white,s*spread,f,zm,.045,.49+.32*k,5)
            post(grey,s*spread,f+.45,zm,.071,.159,5)
            if big:run(grey,[(0,f-.13,zm),(s*spread,f,zm),(s*B*.22,roof+.12,zm-1.31)],.021)
    # White rotating radar scanner, search lamps and radio aerials.
    z=-fore+1.42
    post(silver,0,roof,z,.235,.91)
    post(cold,0,roof+.89,z,.41,.33)
    box(0x345787 if tiny else white,0,roof+1.25,z,1.69,.175,.207)
    for s in sides:
        x=B*.228*s
        post(cold,x,roof,z-.45,.142,.44)
        tube(cold,(x,roof+.58,z-.32),(x,roof+.58,z-.68),.299,8,True)
        tube(sky,(x,roof+.58,z-.681),(x,roof+.58,z-.695),.229,8,True)
def tender(y,z,length,off=0):
    # Fine bow inflatable, contrasting rubbing strakes, outboard and lifting arms.
    rings=[]
    for f,w in ((-.5,.05),(-.4,.25),(-.27,.354),(.26,.35),(.47,.333)):
        rings.append([point((off+s*w*length*.5,y,z+f*length)) for s in sides])
    for p,q in zip(rings,rings[1:]):poly(grey,p[0],q[0],q[1],p[1])
    for s in sides:
        run(rub,[(off+s*w*length*.5,y+.12,z+f*length) for f,w in ((-.5,.05),(-.4,.25),(-.27,.354),(.26,.35),(.47,.333))],length*.081,7)
        for f in (-.17,.25):
            box(cold,off+s*.119*length,y-.26,z+f*length,.175,.46,.21)
    box(cold,off,y+.29,z,.46,.58,.55)
    box(grey,off,y+.6,z-.19,.52,.24,.104)
    box(rub,off,y+.02,z+length*.48,.38,.85,.39)
def aft():
    if big:
        # Raised auxiliary station with distinct skiff and stern frame heights.
        z=L*(.25 if name=='jpm56' else .21)
        w=B*.566; l=L*.112
        loft(0,z,[(deck,w,l,.23,cold),(deck+2.64,w-.42,l-.47,.21,white),
            (deck+2.73,w+.2,l+.16,.24,white),(deck+2.83,w+.2,l+.16,.24,mid)])
        for s in sides:
            x=s*w*.47
            rail([(x,deck+2.83,z+l*f) for f in (-.45,-.1,.22,.45)])
            sideDot(s,glass,w*.499,deck+1.6,z-.34,.335)
            ring(s,w*.509,deck+1.3,z+.45)
            # Paired raft containers on the side platforms.
            for f in (.17,-.17):
                tube(cold,(x,deck+3.24,z+f*l-.55),(x,deck+3.24,z+f*l+.55),.68,9,True)
                for d in (-.33,.33):tube(mid,(x,deck+3.24,z+f*l+d),(x,deck+3.24,z+f*l+d+.052),.701,9)
        post(white,0,deck+2.82,z,.12,3.1)
        box(cold,0,deck+5.51,z,1.3,.095,.09)
        tender(deck+(1.18 if name=='jps46' else .72),L*.369,.132*L)
        for s in sides:
            x=s*.195*B
            run(white,[(x,deck,L*.394),(x,deck+1.91,L*.394),(x*.61,deck+2.32,L*.346)],.196,5)
            run(grey,[(x*.61,deck+2.32,L*.346),(x*.61,deck+1.27,L*.346)],.043)
        ladderZ=z-l*.48
        for j in range(9):
            box(silver,0,deck+.28+j*.301,ladderZ-.86+j*.092,1.04,.086,.338)
        for s in sides:
            run(white,[(s*.48,deck,ladderZ-1.13),(s*.48,deck+.92,ladderZ-1.13),(s*.48,deck+3.66,ladderZ),(s*.48,deck+2.69,ladderZ)],.061)
    elif fire or name=='jpc30':
        tender(deck+.49,.306*L,.153*L)
        post(cold,1.24,deck,.328*L,.45,1.81)
        run(silver,[(1.24,deck+1.62,.328*L),(1.36,deck+2.56,.271*L),(1.36,deck+2.35,.368*L)],.175,5)
        if fire:
            for s in sides:
                run(silver,[(s*1.67,deck+.19,L*.203),(s*1.67,deck+.19,L*.411),(s*1.71,deck+.56,L*.417)],.171,6)
                post(orange,s*1.71,deck+.56,L*.417,.248,.182)
            post(white,0,sheer(.17),-.33*L,.31,.96)
            post(orange,0,sheer(.17)+.89,-.33*L,.27,.24)
            tube(orange,(0,sheer(.17)+1.06,-.33*L),(0,sheer(.17)+1.39,-.35*L),.088,6,True)
    else:
        # Low survivor deck, canopy stanchions and rescue gear.
        z=L*.22
        for s in sides:
            x=s*.248*B
            post(cold,x,deck,z,.092,eye-deck+.27)
            run(white,[(x,eye+.27,z),(x,eye+.58,.046*L),(x,eye-1.38,.046*L)],.068,4)
            tube(foam,(x,deck+.43,z+.3),(x,deck+.43,z+1.39),.66,8,True)
            for d in (.47,1.22):tube(mid,(x,deck+.43,z+d),(x,deck+.43,z+d+.057),.68,8)
            ring(s,abs(x)+.25,deck+1.39,z,.26)
        box(white,0,eye+.27,z,B*.54,.07,.096)
        loft(0,L*.307,[(deck,B*.37,L*.118,.15,cold),(deck+.49,B*.31,L*.11,.14,white),(deck+.57,B*.34,L*.111,.125,mid)])
def make(name):
    begin()
    hull();roof=house();mast(roof);aft()
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces)
    mesh.update()
    assert not mesh.validate(verbose=True),name
    vc=mesh.color_attributes.new(name='COLOR_0',type='BYTE_COLOR',domain='CORNER')
    for f,c in zip(mesh.polygons,colors):
        k=.94+.06*max(0,f.normal.z)+.13*min(0,f.normal.z)
        col=tuple(round(((c>>j)&255)*k)/255 for j in (16,8,0))+(1.,)
        for i in f.loop_indices:vc.data[i].color_srgb=col
    obj=bpy.data.objects.new(name,mesh)
    scene.collection.objects.link(obj)
    mesh.materials.append(mat)
    bpy.context.view_layer.update()
    lo,hi=[list(map(f,zip(*verts))) for f in (min,max)]
    print('SIZE',name,lo,hi,flush=True)
    assert abs(hi[2]-H)<.0001 and abs(lo[2]+D)<.0001 and abs(hi[1]-lo[1]-L)<.05 and max(abs(hi[0]),abs(lo[0]))<B*.5+.036
    return obj
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
mat=bpy.data.materials.new('Maritime enamel')
mat.use_backface_culling=False
mat.use_nodes=True
nt=mat.node_tree
vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='COLOR_0'
nt.links.new(vc.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=.69
objects=[]
for name,(L,B,D,H,fore,eye,yard,hy,zm,deck,flare,jets,props) in designs.items():
    big=L>37;fire=name=='jpc35';sharp=name in ['jps50','jpc30','jps46'];tiny=L==20
    ob=make(name)
    objects.append(ob)
    bpy.ops.object.select_all(action='DESELECT')
    ob.select_set(True)
    bpy.context.view_layer.objects.active=ob
    if '--render-only' not in sys.argv:
        path=out/(name+'.glb')
        bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',use_selection=True,export_yup=True,
            export_texcoords=False,export_normals=True,export_materials='EXPORT',
            export_vertex_color='ACTIVE',export_all_vertex_colors=True,
            export_animations=False,export_cameras=False,export_lights=False)
        print('WROTE',path.name,path.stat().st_size,'triangles',sum(len(f)-2 for f in faces),flush=True)
if '--study' in sys.argv:
    scene.render.engine='CYCLES'
    scene.cycles.samples=4
    scene.cycles.max_bounces=2
    scene.cycles.use_denoising=True
    scene.render.resolution_x=1664
    scene.render.resolution_y=1860
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.render.use_stamp=False
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.24,.36,.48)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for pos,strength in [((36,36,48),4),((-32,-21,34),1.65)]:
        l=bpy.data.lights.new('Daylight','SUN')
        l.energy=strength;l.angle=.16
        sun=bpy.data.objects.new('Daylight',l)
        scene.collection.objects.link(sun)
        sun.location=pos
        sun.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    camera=bpy.data.cameras.new('Study')
    cam=bpy.data.objects.new('Study',camera)
    scene.collection.objects.link(cam);scene.camera=cam
    camera.type='ORTHO';camera.ortho_scale=125
    for tag,loc in [('bow',(106,49,28)),('aft',(-100,-48,42))]:
        cam.location=loc
        cam.rotation_euler=(-Vector(loc)).to_track_quat('-Z','Y').to_euler()
        for i,obj in enumerate(objects):
            size=designs[obj.name]
            y=[47,47,17,17,-13,-13,-43][i]
            x=0 if i==6 else -27.35 if i%2==0 else 27.35
            scalar=50./size[0]
            obj.scale=(scalar,)*3
            obj.location=cam.rotation_euler.to_matrix() @ Vector((x,y,0))-Vector((0,0,(size[3]-size[2])*.5*scalar))
        scene.render.filepath=str(out/('guard-'+tag+'.png'))
        bpy.ops.render.render(write_still=True)
    for i,obj in enumerate(objects):obj.scale=(1,)*3;obj.location=((i-3)*14,0,0)
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'small_craft.blend'),relative_remap=False)
