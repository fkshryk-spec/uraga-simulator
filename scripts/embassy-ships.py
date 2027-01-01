"""Original visual models, not ship plans. See work/history1860/ships.md.
From work/bridge31 run Blender in background with --python scripts/embassy-ships.py.
Metres, -Z bow, +Y up. Hull always visible. Toggle Furled/Sails in the loader.
Wheels rotate around X, Screw around Z at their local origins.
"""
import sys
from math import tau, sin, cos, pi
from pathlib import Path
import bpy
from mathutils import Vector
assert bpy.app.background
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from bunker95 import box, bar, face, casing, post, loft, sides, emit

OUT = Path(__file__).resolve().parents[1]/'assets'/'embassy'
OUT.mkdir(parents=True, exist_ok=True)
# Hull reference length, beam (without wheel boxes), draught, deck above water,
# mast height from deck, paddle radius, wheel centre (fraction of length).
specs = {
    'paddle7732': (77.32, 13.716, 5.6388, 4.15, 38, 5.15, .003),
    'corvette4880': (48.8, 8.74, 3.6, 2.7, 26.5, 0, 0),
    'frigate7280': (72.8, 13.04, 6.2, 4.15, 40.85, 0, 0),
    'frigate8040': (80.4, 16.002, 7.1628, 5.15, 42, 0, 0),
    'frigate10023': (100.23, 16.87, 7.44, 5.3, 46.8, 0, 0),
    'paddle783336': (78.3336, 13.716, 6.2484, 4.25, 39, 5.4, -.008),
    'paddle697992': (69.7992, 12.192, 5.7912, 3.8, 36, 4.66, -.026),
    'benten': (32, 8.5, 2, 1.3, 26, 0, 0),
    'wasen': (11.7, 2.5, .55, .31, 5.3, 0, 0),
    'kobune': (3.6, .84, .18, .06, 0, 0, 0)
}
black, iron, ink = 0x111820, 0x38414b, 0x222932
pine, oak, teak, wood, gold = 0xe3ba81, 0x65391d, 0xb9763e, 0x82502b, 0xe6ad54
white, canvas, crease, blue, red = 0xfff7e4, 0xecdcb7, 0xd9c6a6, 0x203966, 0xb33028
copper, port = 0xa35433, 0x071320

def part(name, y=0., z=0.):
    emit(name, bundle=False)
    ob = bpy.data.objects[name]
    ob.location = (0, -z, y)
    mat = ob.data.materials[0]
    mat.diffuse_color = (1, 1, 1, 1)
    mat.use_backface_culling = False
    mat.roughness = .85

def strand(a, b, width=.055, c=ink):
    # Two crossed ribbons for fine standing rigging. Coincident ends are harmless.
    a, b = Vector(a), Vector(b)
    if (b-a).length < .001: return
    offset = (b-a).orthogonal().normalized() * (width/2)
    face(c, a-offset, a+offset, b+offset, b-offset)
    v = offset.cross((b-a).normalized())
    face(c, a-v, a+v, b+v, b-v)

def profile(t):
    # Half breadth, varying waterline and upward sheer at the ends.
    points = ([(-.5,.015),(-.4,.39),(-.26,.77),(-.08,.98),(.1,1),(.3,.92),(.44,.71),(.5,.63)] if jp else
              [(-.5,.015),(-.47,.32),(-.4,.68),(-.3,.89),(-.17,.98),(0,1),(.16,.985),(.27,.935),(.38,.8),(.45,.62),(.49,.44),(.5,.33)])
    for (a, x), (b, y) in zip(points, points[1:]):
        if a <= t <= b: return W*.5*(x+(y-x)*(t-a)/(b-a))
    return 0

def sheer(t):
    return deck + ((.36 if t<0 else .25)*W if jp else .075*W)*(2*t)**4

def hull():
    k = .09*W if not jp else W*.165
    ts = [-.5,-.4,-.26,-.08,.1,.3,.44,.5] if jp else [-.5,-.47,-.4,-.3,-.17,0,.16,.27,.38,.45,.49,.5]
    skin_colour = oak if jp else copper
    rows = []
    for t in ts:
        w, y, z = profile(t), sheer(t), t*L
        # Keel and waterline retract smoothly beneath the stem and stern.
        wl = z*(1-(.12 if jp else .032)*(t*2)**4)
        beam = w*(.80 if jp else .99)
        keel = wl*(1-(.11 if jp else .068)*(2*t)**4)
        rows.append([
            (.42*beam if jp else .045*beam,-D,keel),
            (.61*beam if jp else .62*beam,-.82*D,keel*.64+wl*.36),
            (.89*beam,-.48*D,keel*.2+wl*.8),
            (beam,0,wl),
            (.998*w,.33*y,wl*.6+z*.4),
            (w,.68*y,z),
            (w,.88*y,z),
            (w,y,z),
            (w,y+k,z),
            (.955*w,y+k,z),
            (.955*w,y,z)
        ])
    colors = [skin_colour, skin_colour, skin_colour, wood if jp else ink,
              teak if jp else black, wood if jp else belt, teak if jp else black,
              wood if jp else ink, pine if jp else gold, teak if jp else oak]
    def flip(p, s): return (s*p[0], p[1], p[2])
    for i, (a,b) in enumerate(zip(rows, rows[1:])):
        for s in sides:
            for j, c in enumerate(colors):
                pts = (flip(a[j],s),flip(a[j+1],s),flip(b[j+1],s),flip(b[j],s))
                face(c, *(pts if s==1 else pts[::-1]))
            for j in ([4,5,6,8] if jp else [5,8]):
                bar(oak if jp else (teak if j==8 else ink),flip(a[j],s),flip(b[j],s),W*.012)
        face(oak,flip(a[0],-1),flip(a[0],1),flip(b[0],1),flip(b[0],-1))
        face(pine if i%2 else 0xc99960,flip(a[-1],-1),flip(b[-1],-1),flip(b[-1],1),flip(a[-1],1))
    for row in [rows[0],rows[-1]]:
        for a,b in zip(row[:8],row[1:9]):
            face(wood if jp else ink,flip(a,-1),flip(a,1),flip(b,1),flip(b,-1))
    if jp: return
    # Paint on each station follows the curvature of the hull, no armament.
    for s in sides:
        count = int(L/3.18)
        for i in range(count):
            t = -.394+.79*i/(count-1)
            if radius and abs((t-wz)*L)<radius*1.45: continue
            half = .032*W/L
            for scale in ([.775,.453] if key=='frigate8040' else [.775]):
                def p(u,h): return (s*(profile(u)+.024),sheer(u)*scale+h,L*u)
                h=.021*W
                face(port,p(t-half,-h),p(t+half,-h),p(t+half,h),p(t-half,h))
        for t in (-.392,.36):
            x,z = s*.65*profile(t),L*t
            post(iron,x,sheer(t),z,W*.053,W*.14)
            post(gold,x,sheer(t)+W*.138,z,W*.068,W*.018)
    for j in range(-3,4):
        box(0x41606c,j*W*.044,deck*1.05,L*.501,W*.035,W*.048,.11)
    for y in [.92,1.166]:
        box(gold,0,deck*y,L*.501,W*.34,.084,.13)

def steam():
    # Single funnel between fore and main masts, stays and ventilator band.
    z = L*({'frigate10023':-.036,'corvette4880':-.075,'frigate7280':-.072}.get(key,-.063))
    h, w = W*(.67 if key!='corvette4880' else .60), W*(.19 if radius else .153)
    casing(wood,0,deck,z,w*1.72,w*.56,w*2.1,w*.22)
    bar(ink,(0,deck,z),(0,deck+h,z+h*.063),w,12)
    for q in (.3,.84,.96):
        post((gold if key in ('frigate7280','paddle783336') and q==.84 else iron),0,
             deck+h*q,z+h*.063*q,w*1.067,h*.037,12)
    for s in sides:
        for dz in (-.135,.135):
            strand((0,deck+h*.83,z+h*.054),(W*s*.37,deck,z+dz*L))
        for t in (-.23,.25):
            # Clinker launch, thwarts, davits.
            u=W*.48*s
            level=sheer(t)+.109*W
            loft(u,[(level,t*L,W*.074,W*.37,W*.036,ink),
                    (level+W*.049,t*L,W*.108,W*.43,W*.052,white),
                    (level+W*.058,t*L,W*.108,W*.43,W*.052,wood)])
            for i in (-1,0,1):
                box(pine,u,level+W*.059,t*L+i*.093*W,W*.11,.09,.158)
                if i:
                    foot=(s*W*.405,sheer(t),L*t+i*.127*W)
                    knee=(foot[0],level+W*.1,foot[2])
                    tip=(u,knee[1],knee[2])
                    bar(iron,foot,knee,.103)
                    bar(iron,knee,tip,.091)
                    strand(tip,(u,level+W*.04,knee[2]),.044)
        for t in (-.36,.36):
            casing(teak,W*.173*s,sheer(t),L*t,W*.2,W*.075,W*.208,W*.032)
            for j in range(-2,3):
                box(ink,W*.173*s,sheer(t)+W*.076,L*t+j*.032*W,W*.177,.058,.093)
    # Stern companionway, low deck gratings and a station for the wheel.
    x=0
    z=L*.395
    y=sheer(.419)
    w=W*(.44 if key in ('frigate7280','paddle7732','frigate8040') else .32)
    height=min(1.92,W*.145)
    casing(oak,x,y,z,w,height,w*.535,w*.05)
    casing(white,x,y+height,z,w*1.05,.111,w*.586,w*.058)
    for i in range(-2,3):
        box(iron,i*w*.16,y+height*.68,z-w*.27,w*.115,height*.39,.08)
    for s in sides:
        for i in range(-1,2):
            box(blue,w*.501*s,y+height*.68,z+i*w*.133,.073,height*.39,w*.086)
        for t in (-.151,.178):
            casing(wood,s*W*.212,deck+.04,L*t,.215*W,.048*W,.348*W,W*.014)
            for j in range(4):
                box(oak,s*W*.212,deck+.089+.048*W,L*t+W*.068*(j-1.5),.195*W,.06,.041*W)
        for a,b in ((-.393,-.284),(.291,.45)):
            for i in range(7):
                t=a+(b-a)*i/6
                x=s*profile(t)*.975
                post(iron,x,sheer(t)+.088*W,t*L,.079,.049*W,4)
                current=(x,sheer(t)+.137*W,t*L)
                if i: bar(wood,last,current,.087)
                last=current
    if not radius:
        bar(iron,(0,-D*.535,L*.428),(0,-D*.535,L*.484),.378,8)
        bar(oak,(0,-D*.897,L*.499),(0,deck*.377,L*.499),.285,6)
        box(wood,0,-D*.455,L*.506,.22,D*.864,L*.016)
    if radius:
        r,z = radius,L*wz
        trim = white if key=='paddle7732' else (0xd8bd89 if key=='paddle697992' else iron)
        for s in sides:
            # Hood outside shell and the inset radial screen leave moving lower paddles visible.
            a,b = W*s*.452,W*s*.714
            def arc(x, i, scale):
                t=pi*i/18
                return x,r*(.64+scale*sin(t)),z+r*scale*cos(t)
            for i in range(18):
                face(ink,arc(a,i,1.071),arc(b,i,1.071),arc(b,i+1,1.071),arc(a,i+1,1.071))
                for low, high, c in [(.90,1.075,trim),(.84,.90,teak),(.36,.84,trim if i%2 else ink),(.26,.36,trim)]:
                    face(c,arc(b,i,low),arc(b,i,high),arc(b,i+1,high),arc(b,i+1,low))
            bar(gold,(b,r*.64,z),(b+s*.12,r*.64,z),r*.56,14)
            for dz in (-1,1):
                casing(trim,s*W*.578,r*.615,z+dz*1.22*r,W*.274,.27*r,.38*r,.21)
            bar(ink,(b,r*.64,z-1.44*r),(b,r*.64,z+1.44*r),W*.023)

def rotating():
    if radius:
        r = radius
        bar(iron,(-W*.68,0,0),(W*.68,0,0),.73,10)
        for s in sides:
            x = W*s*.594
            def rim(x, i, q=1):
                a = i*tau/18
                return x,r*q*sin(a),r*q*cos(a)
            for i in range(18):
                for u in (x-W*.089,x+W*.089):
                    bar(wood,rim(u,i,0),rim(u,i),.142)
                    bar(ink,rim(u,i,.9),rim(u,i+1,.9),.166)
                a,b = x-W*.1,x+W*.1
                face(oak,rim(a,i),rim(b,i),rim(b,i,.807),rim(a,i,.807))
        part('Wheels',r*.64,wz*L)
    elif not jp:
        r=D*.353
        bar(gold,(0,0,-.66),(0,0,.38),r*.28,8)
        for i in range(2 if key=='corvette4880' else 4):
            a=i*tau/(2 if key=='corvette4880' else 4)
            def blade(x,y,z): return r*(x*cos(a)-y*sin(a)),r*(x*sin(a)+y*cos(a)),z*r
            face(0xbd8b44,blade(0,-.09,-.053),blade(.91,-.26,-.12),blade(1,.05,.045),
                 blade(.82,.26,.109),blade(0,.08,.039))
        part('Screw',-D*.535,L*.484)

def flag(y,z,japan=False):
    # A small waving ensign, no lettering. The stripe and star counts cue the period.
    size = .283*W
    def point(x,t,layer=0):
        return (.038*size*sin(tau*x*1.4)*x+layer,y-size*(t*.61+x*.098),z+x*size)
    def cloth(c, x1,x2,t1,t2):
        face(c,point(x1,t1),point(x2,t1),point(x2,t2),point(x1,t2))
    for i in range(6):
        if japan: cloth(white,i/6,(i+1)/6,0,1)
        else:
            for j in range(13):
                c = blue if i<3 and j<7 else (red if j%2==0 else white)
                cloth(c,i/6,(i+1)/6,j/13,(j+1)/13)
    if japan:
        for s in sides:
            for i in range(16):
                def arc(i):
                    a=i*tau/16
                    return point(.5+.17*cos(a),.5+.278*sin(a),.075*size*s)
                face(red,point(.5,.5,.075*size*s),arc(i),arc(i+1))
    else:
        for s in sides:
            # Small spots stand in for stars. Offset from the sail surface to avoid z-fighting.
            count = 31 if key in ('paddle783336','paddle697992') else 33
            for i in range(count):
                x, t = .045+.081*(i%6), .053+(i//6)*.089
                pts = [(x-.016,t),(x,t-.024),(x+.016,t),(x,t+.024)]
                face(white,*(point(u,v,s*.012*size) for u,v in pts))

def gaff(z, h, reach):
    y = deck+1.75
    a=(.07,y+h*.61,z+.21)
    b=(.07,y+h*.718,z+reach*.83)
    c=(.07,y+.7,z+reach)
    d=(.07,y,z+.18)
    bar(oak,a,b,W*.023,6)
    bar(wood,d,c,W*.027,6)
    strand(b,(0,deck+h,z),.055)
    strand(c,b,.047)
    sheets.append((a,b,c,d,'gaff'))

def squares(z,y,h,w,n,traditional=False):
    # Yards and sheets; each upper sail has a narrower foot.
    if traditional:
        levels=[(.95,.156,1.)]
    elif n==3:
        levels=[(.392,.091,1),(.694,.434,.82),(.919,.736,.597)]
    else:
        levels=[(.365,.093,1),(.609,.407,.84),(.789,.647,.683),(.935,.83,.477)]
    for j,(head,foot,scale) in enumerate(levels):
        top=y+head*h
        base=y+foot*h
        wid=w*scale
        a,b=(-wid*.497,top,z), (wid*.497,top,z)
        c,d=(wid*.552,base,z-.15),(-wid*.552,base,z-.15)
        if traditional:
            c,d=(wid*.497,base,z),(-wid*.497,base,z)
        bar(wood if traditional else oak,(-wid*.565,top,z),(wid*.565,top,z),max(wid*.015,.054),6)
        sheets.append((a,b,c,d,'wa' if traditional else 'square'))
        for s in sides:
            p=(wid*.538*s,top,z)
            strand((0,min(y+h,top+h*.145),z),p,min(.056,W*.007),wood if traditional else ink)
            # Braces lead aft, toward the belaying points.
            strand(p,(s*W*.36,deck+W*.1,min(L*.408,z+L*.158)),min(.042,W*.007),oak)
            if not traditional and j==0:
                strand(p,(s*W*.42,deck+W*.089,z-L*.042),.046)
                strand((s*c[0],base,z-.15),(s*.38*W,deck,z+.016*L),.041,oak)

def rig():
    # Position and proportions are visual estimates, not an exact spar plan.
    n=3 if key in ('corvette4880','paddle697992') else 4
    bz = -.5*L
    tip = (0,deck+W*.35,bz-L*.176)
    bar(wood,(0,deck+W*.097,-L*.42),tip,.041*W,8)
    bar(black,(0,sheer(-.5)-W*.03,bz),(0,deck-.06*W,bz-L*.034),.025*W)
    strand((0,deck-.06*W,bz-L*.034),tip,.089)
    for s in sides:
        strand(tip,(s*W*.281,deck,-.422*L),.068)
    mounts = [(-.31,.887),(.106,1),(.325,.736)]
    if key=='corvette4880': mounts=[(-.286,.866),(.093,1),(.304,.715)]
    if key=='frigate10023': mounts=[(-.303,.876),(.127,1),(.342,.756)]
    square_mizzen=key in ('paddle697992','frigate8040','frigate10023','frigate7280')
    for j,(t,k) in enumerate(mounts):
        z,h,w = L*t,H*k,W*(.047 if j==1 else .041)
        for bot,top,width,c in [(0,.429,1,teak),(.429,.74,.716,wood),(.74,1,.449,oak)]:
            post(c,0,deck+bot*h,z,w*width,h*(top-bot),8)
        for q in (.403,.714):
            breadth = w*(4.8 if q==.403 else 2.32)
            post(ink,0,deck+q*h,z,breadth,w*.313,10)
            post(gold,0,deck+q*h+w*.313,z,breadth,w*.101,10)
        for s in sides:
            ends=[]
            for i in range(4):
                foot=(s*.438*W,deck+.081*W,z+W*(i*.086-.033))
                head=(s*.079*W,deck+.403*h,z+W*(i*.028-.022))
                strand(foot,head,.066)
                ends.append((Vector(foot),Vector(head)))
            for i in range(1,14):
                def pt(u): return ends[u][0].lerp(ends[u][1],i/14)
                strand(pt(0),pt(-1),.038,wood)
            strand(ends[0][1],(0,deck+h*.74,z),.065)
            strand(ends[-1][0],(0,deck+h*.94,z),.059)
        if j<2:
            squares(z-W*.025,deck,h,W*(1.38 if j==0 else 1.6),n)
        else:
            gaff(z,h,L*.17)
            if square_mizzen: squares(z-W*.024,deck+h*.43,h*.55,W*.89,3)
        if j==0:
            for q,v in [(.703,-.541),(.857,-.601),(.965,-.674)]:
                strand((0,deck+q*h,z), (0,deck+.35*W*(abs(v)-.42)/.254,v*L),.076)
            # Two jibs between bowsprit and foremast.
            for q,v,end in [(.827,-.604,-.466),(.951,-.67,-.544)]:
                peak=(0,deck+q*h,z-.41)
                clew=(0,deck+.305*W,end*L)
                tack=(0,deck+.35*W*(abs(v)-.42)/.254,v*L)
                sheets.append((peak,peak,clew,tack,'jib'))
        else:
            strand((0,deck+h*.967,z),(0,deck+prev_h*.842,prev_z),.064)
            strand((0,deck+h*.743,z),(0,deck+prev_h*.425,prev_z),.063)
        prev_z,prev_h=z,h
    fz=L*.481
    post(wood,0,sheer(.481),fz,W*.015,W*.544)
    flag(sheer(.481)+W*.544,fz,key in ('corvette4880','frigate7280'))

def boats():
    # Timber craft: planking, foot boards, thwarts, oar locks and rudder.
    tset = [-.32,-.22,-.12,-.02,.08,.18,.28,.38]
    for i,t in enumerate(tset):
        w=profile(t)
        z=L*t
        for s in sides:
            bar(wood,(s*w*.88,sheer(t),z),(s*w,sheer(t)+W*.169,z),W*.027)
        if i%2 or key=='benten':
            box(teak,0,sheer(t)+W*.08,z,w*1.945,W*.038,W*.21)
    if key=='kobune':
        # One oar and no implied sailing or motor parts.
        bar(wood,(.15,.26,.42),(.75,.02,2.07),.054,6)
        bar(teak,(.75,.02,2.07),(.819,-.011,2.284),.09)
        return
    if key=='wasen':
        for j,t in enumerate([-.283,.018,.279]):
            h=H*[.793,1,.694][j]
            z=t*L
            post(wood,0,sheer(t),z,.113,h,7)
            squares(z,sheer(t),h,W*1.044,1,True)
        for i in range(7):
            t=-.235+i*.104
            z=t*L
            s=1 if i%2 else -1
            a=(.54*s,deck+.64,z)
            b=(2.81*s,-.056,z+.66)
            bar(oak,a,b,.07,6)
            bar(teak,Vector(a).lerp(Vector(b),.78),b,.138)
        return
    z=.066*L
    post(teak,0,deck,z,.594,H,9)
    squares(z,deck,H,15.85,1,True)
    # Raised stern cabin with graded eaves and heavy outboard steering oar.
    for s in sides:
        strand((s*.25,H+deck-.37,z),(s*.632,deck+3,-.47*L),.103,wood)
        strand((s*.25,H+deck-.37,z),(s*.27*W,deck+3,.44*L),.11,oak)
        for i in range(9):
            box(pine,s*2.28,deck+1.4,L*.348+.567*(i-4),.12,2,.117)
        for i in range(6):
            box(ink,s*W*.478,sheer(.037*i)+.79,.037*i*L,.074,.62,.76)
        bar(oak,(0,deck+1,-.402*L),(s*.188,deck+6.7,-.56*L),.393)
        bar(ink,(0,deck+.46,L*.427),(s*.44,deck+5,.553*L),.32)
    casing(wood,0,deck+.437,.35*L,4.5,2.04,4.9,.113)
    loft(0,[(deck+2.4,.35*L,5.24,5.39,.105,ink),(deck+2.96,.35*L,3.42,5.18,.105,iron)])
    bar(wood,(0,deck+4.36,.548*L),(0,-D*.8,.535*L),.577)
    box(oak,0,-.56,.546*L,.391,2.79,1.61)
    for i in range(6):
        box(ink,0,deck+.31,L*(-.29+.043*i),4.64,.165,.18)

def sails():
    for a,b,c,d,kind in sheets:
        if kind=='jib': continue
        if kind=='gaff': a,b=d,c
        a,b=Vector(a),Vector(b)
        r=(b-a).length*.021
        for j in range(5):
            def q(v):
                p=a.lerp(b,v)
                return p-Vector((0,r*(.52+.65*sin(pi*v)),0))
            bar(canvas,q(j/5),q((j+1)/5),r*(1.55 if j in (1,3) else 1.19),6)
            if j and j<5:
                m=q(j/5)
                bar(oak,m-Vector((0,r,.087*r)),m+Vector((0,r*.84,.087*r)),.195*r,4)
    part('Furled')
    for a,b,c,d,kind in sheets:
        a,b,c,d=map(Vector,(a,b,c,d))
        def pt(u,v):
            p=a.lerp(b,u).lerp(d.lerp(c,u),v)
            belly=(c-b).length*sin(pi*v)*(.068+.15*sin(pi*u))
            p.y -= sin(pi*u)*v*(c-d).length*.046
            if kind in ('gaff','jib'):
                p.x+=.66*belly
            else:
                p.z-=belly
            return p
        count=12 if kind=='wa' else 6
        for i in range(count):
            u,f=i/count,(i+1)/count
            for j in range(4):
                v,g=j/4,(j+1)/4
                pts=[pt(u,v),pt(f,v),pt(f,g),pt(u,g)]
                if kind=='jib' and j==0: pts.pop(0)
                face(canvas if i%2==0 else 0xf5e8ce,*pts)
                if i and kind=='wa':
                    strand(pts[0],pts[-1],min(W*.008,.048),crease)
            if kind not in ('jib','gaff'):
                strand(pt(u,1),pt(f,1),min(.054,W*.009),wood)
    part('Sails')

for key,(L,W,D,deck,H,radius,wz) in specs.items():
    jp = key in ('benten','wasen','kobune')
    belt = {'paddle7732':white,'corvette4880':0xe6d5b0,'frigate7280':white,'paddle783336':0xccc7b7,
            'frigate10023':0xab925e,'paddle697992':0xe6c989}.get(key, white)
    sheets=[]
    hull()
    if jp: boats()
    else:
        steam()
        rig()
    part('Hull')
    if sheets: sails()
    rotating()
    dest=OUT/(key+'.glb')
    bpy.ops.export_scene.gltf(filepath=str(dest), export_format='GLB', export_yup=True,
        export_texcoords=False, export_normals=True, export_materials='EXPORT',
        export_vertex_color='ACTIVE', export_all_vertex_colors=True,
        export_animations=False, export_cameras=False, export_lights=False)
    print('OK',key,dest.stat().st_size)
    for ob in list(bpy.context.scene.objects):
        mesh = ob.data
        material = mesh.materials[0]
        bpy.data.objects.remove(ob,do_unlink=True)
        bpy.data.meshes.remove(mesh)
        bpy.data.materials.remove(material)
