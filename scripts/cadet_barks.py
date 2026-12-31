"""Original twin four-masted barques. Run with Blender 4.5 -b -t 2
--python scripts/cadet_barks.py -- <private study directory>
Dimensions & twin shafts: https://www.jmets.ac.jp/ship/nipponmaru/index.html
https://www.jmets.ac.jp/ship/kaiwomaru/index.html
Markings and boats: https://wwwtb.mlit.go.jp/kobe/kaijikouhou2011_5.html
Sail count: https://www.port-of-nagoya.jp/_res/projects/default_project/_page_/001/001/343/20171006.pdf
Sail arrangement & wheels: https://qdat.jp/library/tetsu2001.pdf
Station offsets, hull lines, sail shapes, rigging, wheel, fittings, paint,
and mounting positions are illustrative. No third party mesh or artwork.
"""
from pathlib import Path
import sys, bpy
from mathutils import Vector
from math import sin, cos, pi, tau
root=Path(__file__).resolve().parents[1]
proof=Path(sys.argv[sys.argv.index('--')+1]).resolve() if '--' in sys.argv else None
sides=(-1,1)
pearl,white,light,blue,sky,deck,wood,teak=0xccd6d9,0xfffcf2,0xe9eeee,0x173985,0x437eb6,0xb98e61,0x703619,0x935930
ink,rope,cream,glass,bronze,red,grey,brass=0x15202a,0x373534,0xfff6d9,0x234554,0xca9d56,0xb32e21,0x647377,0xebbb56
spar,canvas,luff=0xd8ac66,0xfff8e6,0xcac2af
# Native runtime coordinates (starboard up aft) in metres.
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
def new(name,parent=None,origin=(0,0,0),empty=False):
    global tris
    m=None
    if not empty:
        m=bpy.data.meshes.new(name)
        m.from_pydata(verts,[],faces)
        m.update()
        assert not m.validate(verbose=True),name
        vc=m.color_attributes.new('COLOR_0','BYTE_COLOR','CORNER')
        for p,c in zip(m.polygons,colors):
            k=.95+.05*max(p.normal.z,0)+.055*min(p.normal.z,0)
            col=tuple(((c>>j)&255)*k/255. for j in (16,8,0))+(1.,)
            for i in p.loop_indices:vc.data[i].color_srgb=col
        m.materials.append(mat)
        tris+=sum(len(f)-2 for f in faces)
        begin()
    o=bpy.data.objects.new(name,m)
    if parent:o.parent=parent
    o.location=b(origin)
    scene.collection.objects.link(o)
    return o
def rail(points,h=1):
    for x,y,z in points:tube(pearl,(x,y,z),(x,y+h,z),.054,4)
    for j in (.47,1):
        run(white if j<1 else wood,[(x,y+h*j,z) for x,y,z in points],.042 if j<1 else .093,4)
def deckHeight(z):
    return 4.15+.45*(z/50)**2+.53*max(0,(-z-22)/17)**2
# Stern overhang, counter, cutwater, tumblehome and fining waterlines.
stations=[(-39.5,.05,3.3),(-38.6,.7,2.6),(-37.7,1.29,1.6),(-36.4,2.18,.6),
 (-35,2.96,.15),(-33,3.93,0),(-31,4.68,0),(-28,5.49,0),(-25,6.03,0),(-22,6.42,0),
 (-17,6.72,0),(-11,6.88,0),(-5,6.9,0),(3,6.9,0),(10,6.9,0),(17,6.9,0),
 (24,6.89,0),(29,6.84,0),(34,6.68,0),(38,6.43,0),(41,6.06,0),(44,5.62,0),
 (47,5.13,-.35),(49,4.78,-.93),(51,4.26,-1.68),(52.5,3.66,-2.5),
 (53.55,2.82,-3.3),(54.4,1.92,-4.),(54.92,.95,-4.4),(55.045,.03,-4.52)]
def beam(z):
    for (z0,w0,_),(z1,w1,_) in zip(stations,stations[1:]):
        if z<=z1:return w0+(w1-w0)*(z-z0)/(z1-z0)
    return .03
def shell(kai):
    depth=6.58 if kai else 6.57
    plating=[(1.,1.08,0x73302a),(.95,.86,0x802a25),(.71,.57,0x982c26),(.37,.16,0xaa3428),(.033,0,0x97261f)]
    bottom=[]
    for side in sides:
        prev=None
        for z,w,r in stations:
            h=deckHeight(z)
            fine=1-.65*max(0,(z-39)/16)-.087*max(0,(-z-15)/24)
            k=depth*(1-.54*max(0,(z-41)/14)**1.55-.33*max(0,(-z-34)/5.5))
            row=[(w*(1-t*t*.925)*fine,-t*k,z+r*(.77+.28*t),c) for t,_,c in plating]
            row += [(w*fine,.11,z+r*.75,ink),(.78*w+.21*w*fine,1.3,z+r*.24,pearl)]
            row+=[(.99*w,h+u,z,c) for u,c in ([(-1.9,white),(-1.74,sky),(-1.61,white),(-1.46,sky)] if kai else [(-1.88,white),(-1.47,blue)])]
            row += [(w*.99,h-.11,z,white),(w*.99,h,z,pearl),(.016*w,h,z,deck)]
            if side>0:
                bottom.append((row[0][0],-k,z+r*1.05))
                if z in (-39.5,55.045):
                    for prevrow,nextrow in zip(row,row[1:]):
                        x0,y0,z0,_=prevrow;x1,y1,z1,col=nextrow
                        face(col,(-x0,y0,z0),(x0,y0,z0),(x1,y1,z1),(-x1,y1,z1))
            path=[point((side*x,y,z0)) for x,y,z0,c in row]
            if prev:
                for i in range(1,len(path)):
                    p=[prev[i-1],prev[i],path[i],path[i-1]]
                    poly(row[i][-1],*(p if side>0 else p[::-1]))
            prev=path
        for z in range(-33,49,2):
            if z in [-31,-23,3,27,43]:continue
            x=side*beam(z)
            tube(ink,(x*.94,deckHeight(z)-1,z),(x*.998,deckHeight(z)-1,z),.405,8,True)
            tube(glass,(x*.998,deckHeight(z)-1,z),(x,deckHeight(z)-1,z),.304,8,True)
        rail([(side*(w-.15),deckHeight(z),z) for z,w,r in stations[1:-1]])
        run(wood,[(side*w*.99,deckHeight(z)+.035,min(54.98,z)) for z,w,r in stations],.109,5)
    for (x1,y1,z1),(x2,y2,z2) in zip(bottom,bottom[1:]):
        face(0x73302a,(-x1,y1,z1),(x1,y1,z1),(x2,y2,z2),(-x2,y2,z2))
    for (z,w,r),(nz,nw,nr) in zip(stations,stations[1:]):
        face(deck,(-.016*w,deckHeight(z),z),(-.016*nw,deckHeight(nz),nz),(.016*nw,deckHeight(nz),nz),(.016*w,deckHeight(z),z))
    for side in sides:
        x=side*2.18
        tube(grey,(x,-4.5,40),(x,-4.55,47.1),.46,7,True)
        tube(bronze,(x,-4.55,46.75),(x,-4.55,47.5),.73 if kai else .56,9,True)
        for j in range(4):
            p=tau*j/4
            def blade(rad,q,d):
                return x+rad*cos(p+q),-4.55+rad*sin(p+q),47.1+d
            face(bronze,blade(.25,-.35,-.1),blade(1.13,-.12,-.17),blade(1.56,.12,.06),
                 blade(1.35,.59,.15),blade(.3,.64,.13))
    box(red,0,-4.49,49,.26,3.75,2.55)
    # Recessed mooring eyes, anchor stocks and timber foredeck centre line.
    for s in sides:
        for z in [-35.7,-30.7,46,50]:
            x=s*beam(z)
            tube(ink,(x*.975,deckHeight(z)-.58,z),(x*1.009,deckHeight(z)-.58,z),.47,8,True)
        for z in [-35.7]+([] if kai else [50]):
            x=s*beam(z)
            run(ink,[(x*1.02,4.23,z),(x,2.64,z),(x,3.39,z-1.03)],.22,5)
            tube(ink,(x,2.64,z),(x,3.39,z+1.03),.22,5)
        for z in [-31,-26,-16,-9,11,23,31,43,49]:
            x=s*(beam(z)-.72);y=deckHeight(z)
            box(grey,x,y+.05,z,.52,.12,1.32)
            for a in [-.38,.38]:
                tube(ink,(x,y,z+a),(x,y+.51,z+a),.255,7,True)
                tube(grey,(x,y+.48,z+a),(x,y+.56,z+a),.37,7,True)
        for z in [-18,1.2,27]:
            for k in range(4):
                x=s*(5.81-k*.19)
                run(teak,[(x,deckHeight(z),z-.97),(x,deckHeight(z)+.84,z),(x,deckHeight(z),z+1.02)],.078)
        for z in [-13.4,12.9,30.3]:
            x=5.34*s
            c=white if kai else 0xed622a
            loft(x,z,[(5.33,.55,5.02,.24,grey),(5.77,1.71,6.06,.69,pearl),(6.3,2.22,6.89,1.,c),
                    (6.46,2.22,6.92,.94,0xff8c33 if kai else white),(6.92,1.69,5.76,.75,c)])
            for j in sides:
                zz=z+j*2.75
                run(pearl,[(s*4.03,4.19,zz),(s*4.08,7.33,zz),(x,7.89,zz),(x,6.73,zz)],.16,5)
                tube(rope,(s*4.06,6.02,zz),(x,7.8,zz),.045,3)
        for q in range(14):
            x=.365*s*(q+1)
            run(0x927656,[(x,deckHeight(z)+.014,z) for z in [36,40,44,48,50] if abs(x)<beam(z)-.2],.022)
    for z,w,l,h in [(-8,4.6,5,1.22),(5.7,5.6,6.4,1.32),(15,5,4,1.29),(31.3,5.3,5.8,1.27)]:
        loft(0,z,[(4.09,w,l,.38,pearl),(4.21+h,w,l,.38,white),(4.32+h,w+.18,l+.18,.44,teak)])
        for s in sides:
            for u in range(-1,2):
                box(glass,w*.503*s,4.93,z+u*1.13,.042,.54,.75)
        for i in [-1.4,1.4]:
            box(cream,i,4.45+h,z,1.07,.23,l*.7)
    # Wheelhouse, compass stand, skylights, navigation lamp housings and aft platform.
    loft(0,24.7,[(4.15,7.,5.,.5,grey),(6.,7.,5.,.48,white),(6.23,7.5,5.5,.61,teak),
                (6.36,7.44,5.43,.58,cream),(7.75,7.54,5.58,.54,glass),(7.95,8.1,6.,.55,white)])
    for i in range(-4,5):
        box(pearl,i*.8,7.02,21.9,.078,1.46,.12)
    for side in sides:
        wing=(5.7 if kai else 5.35)*side
        box(white,side*4.65,6.23,24.,abs(wing)-2.65,.2,3.5)
        rail([(wing,6.34,z) for z in (22.27,24,25.71)])
        for z in [23,24,25,26]:
            box(pearl,side*3.77,7.,z,.09,1.46,.1)
        box(white,wing,7.43,22.48,.34,.55,.68)
        box(0x0ba554 if side>0 else red,wing,7.44,22.13,.28,.25,.08)
        for z in [3.9,6.2,14.4,29.8,32]:
            tube(pearl,(2.85*side,4.4,z),(2.85*side,6.03,z),.36,7)
            tube(white,(2.85*side,5.76,z),(2.85*side,6.07,z),.57,9,True)
    box(deck,0,4.5,46.7,7.75,.34,7.67)
    for z in [44.55,45.76,46.24]:
        tube(wood,(0,4.66,z),(0,5.76,z),.47,8,True)
        tube(brass,(0,5.72,z-.23),(0,5.72,z+.23),.32,9,True)
    tube(brass,(0,5.67,44.55),(0,5.96,44.55),.73,12,True)
    tube(ink,(0,5.96,44.55),(0,6.02,44.55),.52,12,True)
    new('BarkHull')
    for z in [-.29,.29]:
        for i in range(24):
            def at(j,r):
                return r*cos(j*tau/24),r*sin(j*tau/24),z
            tube(teak,at(i,.805),at(i+1,.805),.103,6)
            if i%2==0:
                tube(wood,at(i,0),at(i,.96),.055,5,True)
                tube(bronze,at(i,.78),at(i,.836),.107,6)
                tube(brass,at(i,.91),at(i,.99),.072,6,True)
    tube(brass,(0,0,-.48),(0,0,.48),.262,9,True)
    new('BarkHelm',origin=(0,5.72,46))

# Fore, main, mizzen, jigger. All heights measured from the display waterline.
masts=[(-21.2,47.85),(-.9,50.),(19.65,47.7),(38.5,37.25)]
def stayed(kai):
    # Clip bowsprit and its bridle at the forward extent of the spar, not at the stem.
    tube(spar,(0,5.15,-32.8),(0,9.23,-55.00747),.78,10,True,.42)
    tube(ink,(0,5.72,-36.65),(0,1.06,-41.7),.262,6,True)
    run(rope,[(0,2.21,-38.2),(0,1.06,-41.7),(0,9.23,-54.95)],.09)
    for k in range(2):tube(rope,(0,1.06,-41.7),(0,6.44+1.14*k,-41.3-5.25*k),.075,4)
    for s in sides:
        for v in [43,48,54.65]:
            tube(rope,(s*4.16,3.2,-31.86),(.05*s,5.15+(v-32.8)*.183,-v),.073,4)
    for i,(z,h) in enumerate(masts):
        for lo,hi,d,a in [(4.03,h*.5,.91,.65),(h*.5,h*.79,.63,.46),(h*.79,h,.45,.22)]:
            tube(cream,(0,lo,z),(0,hi,z),d,10,True,a)
            for j in [.13,.67,.96]:
                y=lo+(hi-lo)*j
                tube(grey,(0,y,z),(0,y+.13,z),d+(a-d)*j+.05,8,True)
        for y,w in [(h*.495,3.7),(h*.79,2.58)]:
            box(wood,0,y,z,w,.17,1.76)
            box(cream,0,y-.15,z,w*.93,.19,1.48)
            rail([(x,y+.085,z+.8) for x in [-w*.47,0,w*.47]],.8)
        tube(brass,(0,h-.18,z),(0,h,z),.35,9,True)
        if i in [0,2]:
            box(white,0,14.7,z-.51,2.97,.26,.32)
            tube(white,(0,14.86,z-.51),(0,15.12,z-.51),.53,10,True)
        for s in sides:
            # Fans of standing rigging and ratlines.
            w=beam(z)-.23
            for lo,hi,x0,x1,l,r,step in [(4.33,h*.493,w,1.27,2.1,.37,.54),
                                      (h*.50,h*.79,1.7,.25,.72,.19,.74),(h*.79,h-.84,1.2,.15,.49,.09,1.12)]:
                def anchor(t,f):
                    return s*(x0+(x1-x0)*t),lo+(hi-lo)*t,z+f*(l+(r-l)*t)+max(0,1-t)*l*.49
                for j in range(-2,3):
                    tube(rope,anchor(0,j*.5),anchor(1,j*.5),.066 if j%2==0 else .044,3)
                for j in range(1,int((hi-lo)/step)):
                    a=j*step/(hi-lo)
                    tube(rope,anchor(a,-1),anchor(a,1),.033,3)
            for j in range(4):
                p=(s*(beam(z+4.6+j*.8)-.22),deckHeight(z+4.6+j*.8)+.04,z+4.6+j*.8)
                tube(rope,p,(.19*s,h*(.57+j*.13),z),.059,3)
                tube(ink,p,(p[0],p[1]+.54,p[2]),.14,5)
    # Jigger and spanker booms.
    for y,v,d in [(9,9.6,14.3),(16.4,18.7,13.85),(24.8,29,12.5)]:
        tube(spar,(0,y,38.5),(0,v,38.5+d),.39,7,True,.25)
        tube(rope,(0,v,38.5+d),(0,36.7,38.5),.06,3)
    for side in sides:
        tube(rope,(side*3.16,4.66,51.5),(0,9.6,52.8),.073,4)
    for i in [0,1,2]:
        f,h=masts[i]
        a,bz=masts[i+1]
        for n in range(3):tube(rope,(0,h*(.76+.108*n),f),(0,bz*(.66+.14*n),a),.062,3)
    # Fore-and-aft stay geometry: head, main, mizzen, jigger.
    triangles=[]
    for j in range(4):
        low=(0,6.53+(.9*j),-40.34-4.81*j)
        high=(0,23.96+6.28*j,-21.51)
        triangles.append((low,high,(0,7.84+j*4.24,-22.29)))
    for i in [1,2,3]:
        f,m=masts[i-1]
        a,h=masts[i]
        n=4 if i<3 else 3
        for j in range(n):
            bottom=8.+j*(8.14 if i<3 else 7.42)
            peak=h*(.483+.158*j) if i<3 else 18.91+8.21*j
            triangles.append(((0,bottom,f+.73),(0,peak,a-.4),(0,bottom+.43,a-.74)))
    for a,b,c in triangles:tube(rope,a,b,.055,3)
    new('BarkRig')
    # Individual fore-and-aft sails. Back faces are visible on both tacks.
    for j,(a,b,c) in enumerate(triangles):
        a,b,c=Vector(a),Vector(b),Vector(c)
        n=7
        # Hem and clew clearances along the stays.
        a=a.lerp(b,.065);c=c.lerp(a,.115);b=b.lerp(a,.07)
        for i in range(n):
            u=i/n;v=(i+1)/n
            p=a.lerp(b,u);q=a.lerp(b,v)
            r=c.lerp(b,u);s=c.lerp(b,v)
            tint=canvas if i%2 else 0xf5eada
            f=Vector((.69*(1-u),0,0));g=Vector((.69*(1-v),0,0))
            pts=[p,p.lerp(r,.5)+f,r];top=[q,q.lerp(s,.5)+g,s]
            for k in [0,1]:
                row=[pts[k],pts[k+1],top[k+1]]
                if i<n-1:row.append(top[k])
                face(tint,*row)
        run(luff,[a,c,b],.057)
        new('Stay%02d'%(j+1))
    for j in range(3):
        lo=[(9.24,9.84,14.08),(16.66,18.95,13.35),(25.02,29.15,12.28)][j]
        hi=[(16.24,18.53,13.51),(24.58,28.84,12.15),(36.08,36.,.35)][j]
        for i in range(10):
            def sample(u,w):
                y1,y2,d=[a+(b-a)*w for a,b in zip(lo,hi)]
                return .72*sin(pi*u),y1+(y2-y1)*u,38.8+d*u
            for k in range(3):
                pts=[sample((i+a)/10,(k+c)/3) for a,c in ((0,0),(1,0),(1,1),(0,1))]
                face(canvas if i%2 else 0xf4ecdd,*pts)
        new('Stay%02d'%(16+j))
def square():
    for i,(z,h) in enumerate(masts[:3],1):
        heights=[9.20,18.95,24.35,29.6,34.87,39.89,45.43]
        heights=[x*(h/50) for x in heights]
        for j in range(1,7):
            y=heights[j]
            a=[0,12.8,12.2,11.84,10.91,9.14,7.29][j]*(1. if i==2 else .972)
            key='%d_%d'%(i,j)
            parent=new('Yard'+key,origin=(0,y,z),empty=True)
            # All movable parts are authored relative to their yard pivot.
            tube(ink,(0,0,-1.01),(0,0,0),.39,7,True)
            for s in sides:
                width=.51-.038*j
                tube(spar,(0,0,-.82),(s*a,0,-.82),width,7,True,width*.58)
                tube(cream,(s*(a-.48),0,-.82),(s*a,0,-.82),width*.65,7,True)
                tube(rope,(s*(a-.31),.04,-.82),(0,(h-y)*.23+.53,0),.063,3)
                run(rope,[(s*(a-.16),0,-.62),(s*(a*.64),-.83,-.6),(s*1.18,-.69,-.58),(s*.58,0,-.59)],.04)
                for u in (.32,.65,.87):tube(rope,(s*a*u,0,-.63),(s*a*u,-.72,-.61),.033,3)
            new('Spar'+key,parent)
            for k in range(12):
                x=(k/6.-1)*(a-.41)
                nx=((k+1)/6.-1)*(a-.41)
                tube(cream,(x,.16,-.96),(nx,.16,-.96),.49-k%3*.055,6,True)
                tube(rope,(x,.16,-.96),(x+.082,.16,-.96),.535,6)
            new('Roll'+key,parent)
            span=heights[j]-heights[j-1]-.33
            upper=a-.62;lower=upper+(1.7 if j in [5,6] else .69)
            def pointS(u,t):
                belly=sin(t*pi)
                return (2*u-1)*(upper*(1-t)+lower*t-.38*belly),-t*span-.11+.36*sin(u*pi)*t*t,-.98-(1.1+.81*sin(u*pi))*belly
            for k in range(14):
                col=canvas if k%2 else 0xf6efde
                for l in range(6):
                    face(col,*[pointS((k+q)/14,(l+r)/6) for q,r in [(0,0),(1,0),(1,1),(0,1)]])
            for u in (0,1):run(luff,[pointS(u,t/6) for t in range(7)],.082)
            run(luff,[pointS(u/7,1) for u in range(8)],.068)
            new('Sail'+key,parent)

def exposed(state):
    for o in scene.objects:
        if o.name.startswith(('Stay','Sail','Roll')):
            o.hide_render=(o.name.startswith('Roll')==state)
            o.hide_set(o.hide_render)
def study(name,kai):
    proof.mkdir(parents=True,exist_ok=True)
    scene.render.engine='CYCLES';scene.cycles.samples=3
    scene.cycles.max_bounces=2;scene.cycles.use_denoising=True
    scene.render.resolution_x=1440;scene.render.resolution_y=900
    scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG';scene.render.use_stamp=False
    scene.world=bpy.data.worlds.new('Sky')
    scene.world.color=(.21,.30,.416)
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    for pos,e in [((40,30,61),4.4),((-25,-23,20),1.42)]:
        light=bpy.data.lights.new('Daylight','SUN')
        light.energy=e;light.angle=.12
        ob=bpy.data.objects.new('Daylight',light)
        scene.collection.objects.link(ob)
        ob.location=pos;ob.rotation_euler=(-Vector(pos)).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('Profile')
    cam=bpy.data.objects.new('Profile',data)
    scene.collection.objects.link(cam)
    scene.camera=cam;data.type='ORTHO'
    def view(pos,target,w):
        cam.location=pos
        cam.rotation_euler=(Vector(target)-cam.location).to_track_quat('-Z','Y').to_euler()
        data.ortho_scale=w
    def render(tag):
        scene.render.filepath=str(proof/(name+'-'+tag+'.png'))
        bpy.ops.render.render(write_still=True)
    view((151,51,43),(0,0,21.2),118.)
    exposed(False)
    bpy.ops.wm.save_as_mainfile(filepath=str(proof/(name+'.blend')),relative_remap=False)
    render('harbor')
    exposed(True)
    view((-147,61,32),(0,0,21.3),114.)
    render('sails')
    if not kai:
        view((4.6,-50.2,7.12),(0,-45.7,5.8),8.4)
        render('wheel')
for kai,name in enumerate(['cadetNippon','cadetKaiwo']):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    mat=bpy.data.materials.new('Paint and canvas')
    mat.use_backface_culling=False
    mat.use_nodes=True
    nt=mat.node_tree
    vc=nt.nodes.new('ShaderNodeVertexColor');vc.layer_name='COLOR_0'
    nt.links.new(vc.outputs['Color'],nt.nodes['Principled BSDF'].inputs['Base Color'])
    nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=.79
    tris=0
    begin()
    shell(kai);stayed(kai);square()
    bpy.context.view_layer.update()
    path=root/'assets'/'cadets'/(name+'.glb')
    path.parent.mkdir(parents=True,exist_ok=True)
    if '--proof-only' not in sys.argv:
        bpy.ops.export_scene.gltf(filepath=str(path),export_format='GLB',export_yup=True,export_texcoords=False,export_normals=True,
        export_materials='EXPORT',export_vertex_color='ACTIVE',export_all_vertex_colors=True,
        export_animations=False,export_cameras=False,export_lights=False)
        print('WROTE',path.name,path.stat().st_size,'triangles',tris,flush=True)
    if proof:study(name,kai)
