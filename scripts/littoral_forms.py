"""Decorative coastal kit. Axes in the simulator before Blender conversion:
X long side, Y vertical and Z transverse. Normalised to one surveyed envelope.
Only the footprint and the height come from the chart. Details are illustrative.
"""
from math import sin, cos, tau


def coastal_parts(surface, box, bar, finish):
    # Roof ridge orientation follows the longer edge. Eaves stay within the plot.
    for name, hip, shed, roof in [
        ('HarbourGable', 0, False, 0x455765),
        ('HarbourHip', .26, False, 0x684f46),
        ('HarbourBungalow', .155, False, 0x536663),
        ('HarbourShed', .035, True, 0x75848a)
    ]:
        single=name=='HarbourBungalow'
        eave = .23 if single else .285 if not shed else .35
        wall = 0xebe3d5 if not shed else 0xd4d9d9
        pane = 0x394854
        box(wall, 0, (eave-.5)/2, 0, .93, eave+.5, .91)
        box(0x9d9c93, 0, -.437, 0, .955, .126, .935)
        box(0x5b5750, 0, eave-.023, 0, .976, .042, .966)
        ends = .5-hip
        for side in [-1,1]:
            x = side*.5
            pitch=[(-.5,eave,x),(.5,eave,x),(ends,.49,0),(-ends,.49,0)]
            if side<0: pitch.reverse()
            surface(roof,*pitch)
            box(0xdedcd1,0,eave-.012,x*.987,1,.032,.013)
            gable=[(x,eave,-.5),(x,eave,.5),(side*ends,.49,0)]
            if side>0: gable.reverse()
            surface(roof if hip else wall,*gable)
            if not hip:
                box(0x635d56,side*.499,eave+.059,0,.002,.058,.117)
            # Window bands are broken by piers, a sill and a landing.
            for y in ([.14] if shed else [-.071] if single else [-.23,.092]):
                for i in range(5 if shed else 4):
                    xx=(-.34+i*(.17 if shed else .225))
                    box(pane,xx,y,side*.458,.134,.106 if shed else .268 if single else .158,.01)
                    if not shed:
                        box(0xd9d4cd,xx,y,side*.465,.011,.271 if single else .161,.009)
                if not shed:
                    for zz in [-.245,.245]:
                        box(pane,side*.469,y,zz,.011,.26 if single else .138,.225)
            if shed:
                for i in range(3):
                    xx=.296*(i-1)
                    box(0x6e7e83,xx,-.144,.463*side,.24,.46,.015)
                    box(0x455059,xx,.09,side*.466,.254,.041,.041)
                for i in range(4):
                    xx=(i-1.5)*.23
                    surface(0xe6e4da,*[(xx+u,.496-.28*z,z*side) for u,z in
                            [(-.061,.19),(-.061,.32),(.061,.32),(.061,.19)][::side]])
            else:
                box(0xa7a398,0,-.235 if single else -.051,side*.472,.91,.04,.048)
                box(0x515457,side*.469,-.127 if single else -.233,0,.022,.52 if single else .31,.14)
                box(0xe9e2d8,side*.481,.143 if single else -.069,0,.038,.044,.235)
        box(0x343b40,0,.49,0,2*ends,.02,.043)
        finish(name,(1,1,1))

    # Overlapping crowns with unequal heights. Keep the lower edges buried.
    def crag(x,y,z,w,h,d,phase,colors,n=6):
        low=(x,y-h,z)
        high=(x+.11*w,y+h,z-.09*d)
        last=None
        bands=[(1,-.26),(.8,.51)] if colors is not greens else [(1,-.12),(.71,.675)]
        for j,(r,l) in enumerate(bands):
            ring=[]
            for i in range(n):
                t=phase+tau*(i+.22*j)/n
                s=r*(.87+.13*sin(t*4+phase+2*j))
                rough=.085 if colors is greens else .205
                ring.append((x+s*w*cos(t),y+h*(l+rough*sin(3*t+.3*j)),z+s*d*sin(t)))
            for i in range(n):
                if last:
                    surface(colors[1+i%2],last[i-1],ring[i-1],ring[i],last[i])
                    surface(colors[3-i%2],ring[i-1],high,ring[i])
                else:
                    surface(colors[0],low,ring[i-1],ring[i])
            last=ring
    greens=[0x939c8d,0xc1c5b2,0xe2edd3,0xffffed]
    crag(0,-.04,.03,.87,1,.83,.41,greens)
    for i in range(2):
        a=i*2.7+.18
        crag(.48*cos(a),.13*i-.04,.45*sin(a),.64,.625+.075*i,.68,a+.34,greens,6)
    finish('Grove')
    stone=[0x777470,0xaaa79e,0xc1bdb7,0xe9e7e2]
    for i in range(3):
        crag((i-1)*.57,0,.12*cos(i*3),.57,.77+i*.12,.76,.07*i,stone,5)
    finish('Basalt')

    # One concrete unit. Four tapered legs, thick central joint, chamfered ends.
    for k,(x,y,z) in enumerate([(1,1,1),(-1,-1,1),(-1,1,-1),(1,-1,-1)]):
        parent=None
        from mathutils import Vector
        a=Vector((x,y,z)).normalized()
        u=a.cross(Vector((0,1,0))).normalized()
        v=a.cross(u)
        for dist,r in [(0,.228),(.582,.122),(.603,.105)]:
            ring=[a*dist+u*r*cos(i*tau/8)+v*r*sin(i*tau/8) for i in range(8)]
            if parent:
                for i in range(8):
                    surface(0xebe8e1 if dist<.6 else 0xbebdb7,parent[i-1],parent[i],ring[i],ring[i-1])
            parent=ring
        surface(0xfefdfb,*ring)
    finish('WaveArmour')
    # Retaining-wall panel. The ends step in at the joint. Normalised 1 x 1 x 1.
    box(0xb5b5ad,0,-.025,0,.993,.95,.935)
    box(0x8c9189,0,-.29,0,.995,.42,.956)
    box(0x73766e,0,.309,0,.996,.048,.962)
    box(0xfefdf7,0,.442,0,1,.116,1)
    for s in [-1,1]:
        for i in range(3):
            box(0x434746,(i-1)*.304,.125,s*.471,.046,.058,.014)
    finish('Revetment',(1,1,1))
