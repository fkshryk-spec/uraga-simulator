"""Additional original fleet geometries for distinct seagoing hulls.
Blender 4.5 --background --factory-startup --threads 1 --python scripts/special_fleet.py
All heights, paint, layouts and fittings are visual estimates. Dimensions come
from the game fleet, not a shipyard plan. No external mesh, lettering or marks.
"""
import json
import re
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (
    ROOT, Vector, bar, box, casing, deck, emit, face, gold, hull, loft, mast, mint, mist,
    panel, post, rail, red, rubber, shell, sides, steel, tau, v, white, window, dark, cos, sin
)

def davit(x,z,h,reach,color=gold):
    post(steel,x,D,z,.105*h,h*.57)
    post(color,x,D+h*.56,z,.14*h,h*.23)
    a=(x,D+.77*h,z)
    tip=(x,D+h,z+reach)
    bar(color,a,tip,.08*h)
    bar(dark,(x,D+h*.58,z),(x,D+.91*h,z+reach*.62),.037*h)
    bar(dark,tip,(x,D+.65*h,z+reach),.055)
    post(panel,x,D+.6*h,z+reach,.06*h,.07*h)


def levels(front,d,w,upper,count):
    height=(upper-D)/count
    for j in range(count):
        y=D+j*height
        W=w-j*min(.51,w*.041)
        depth=d-j*d*.075
        z=front+depth*.5+j*d*.02
        casing(white,0,y,z,W,height,depth,min(.49,W*.1))
        casing(mist,0,y+height*.92,z,W+.44,height*.08,depth+.38,.31)
        for s in sides:
            for i in range(3):
                box(window,s*W/2,y+height*.55,z+(i-1)*depth*.25,.11,min(.92,height*.33),depth*.112)
            for i in range(3):
                box(panel,s*(.07+i*.13)*W,y+height*.58,z-depth/2,W*.067,min(.84,height*.29),.12)


def superstructure():
    # The viewing point is deliberately ahead of both the brow and the glazing.
    q=min(1,B/10)
    depth=L*(.117 if Z>0 else .22)
    front=Z+max(.9,L*.008)
    ctr=front+.52*depth
    upper=E-q*1.38
    levels(front+.06*depth,.96*depth,B*.66,upper,max(1,min(7,round((upper-D)/3))))
    w=B*(.685 if Z>0 else .785)
    dz=depth*.46
    z=front+dz/2
    casing(mist,0,upper-.21*q,z,.969*B,.24*q,dz+.45,.27)
    casing(deck,0,upper+.029*q,z,.958*B,.04*q,dz+.42,.25)
    loft(0,[(upper,z,w*.92,dz*.87,.39,white),
            (E-.54*q,z,w*.92,dz*.87,.39,white),(E+.63*q,z,w,dz,.52,window),
            (E+.86*q,z,w,dz,.52,white)])
    casing(white,0,E+.85*q,z,w+.24,.21*q,dz+.26,.41)
    for s in sides:
        n=max(2,int(w/3))
        for i in range(n):
            x=s*w*(i+.5)*.433/n
            bar(white,(x*.92,E-.56*q,z-.437*dz),(x,E+.72*q,z-.506*dz),.08*q)
        for t in (-1,0,1):
            bar(white,(s*w*.46,E-.55*q,z+t*dz*.29),(s*w*.505,E+.72*q,z+t*dz*.33),.094*q)
        box(white,s*B*.423,upper+.41*q,front,B*.12,.83*q,.17)
        rail(mist,(s*B*.48,upper,front+.21),(s*B*.48,upper,front+dz-.21),3,.82*q)
        box(red if s<0 else mint,s*B*.48,upper+.81*q,front+.64,.13,.23,.31)
        # Small radomes and pedestal mounts
        post(steel,s*w*.32,E+q,z,.235*q,1.18*q)
        post(white,s*w*.32,E+q*2.1,z,.82*q,.71*q,8)
    casing(white,0,upper,ctr,w*.25,1.36*q,depth*.29,.15)
    mast(0,upper+1.35*q,ctr,H-upper-1.35*q)
    if layout in ('liner','ro','tour'):return
    # Funnel with rake and a contrasting cap.
    cx=B*.203 if Z<0 else 0
    width=B*.21
    dz=max(1.22,L*.039)
    z=front+depth*.87
    loft(cx,[(upper-.7,z,width,dz,.22,mist),(E+.44,z,width,dz,.28,mist),
             (E+.44+q*1.91,z+.16,width*.91,dz*.87,.22,ink),
             (E+.44+q*2.61,z+.23,width*.91,dz*.87,.22,dark)])
    post(panel,cx,E+.44+q*2.61,z+.25,width*.42,q*.39)
    if B>=12:
        for s in sides:
            x=B*.399*s
            deckY=D+(upper-D)*.26
            for dz1 in (-1,1):
                bar(steel,(s*B*.3,deckY,z+dz1*2.2),(x,deckY+3.3,z+dz1*2.2),.19)
            loft(x,[(deckY,z,.97,4.87,.28,red),(deckY+.98,z,2.2,5.9,.67,red),
                      (deckY+1.12,z,2.1,5.78,.61,white),(deckY+1.83,z,1.44,4,.46,0xf89731)])


def tankfield():
    clean=layout=='clean'
    lanes=4 if clean else 3
    k=.0117*B
    for i in range(lanes*2):
        x=k*(i+.5-lanes)*1.51
        c=[mist,mint,steel,white][i%4]
        bar(c,(x,D+k*1.51,-L*.316),(x,D+k*1.51,L*.267),k,6)
        for z in (-.305,-.072,.157,.246):
            bar(panel,(x,D+1.5*k,L*z),(x,D+1.5*k,L*z+k*.42),k*1.16,6)
    for j in range(12):
        zz=L*(j*.047-.295)
        box(steel,0,D+.68*k,zz,lanes*k*3.36,.9*k,.28)
        for s in sides:
            if j%2==0:
                xx=B*.264*s
                post(panel,xx,D,zz,k*3.95,k*.62)
                post(mist,xx,D+.59*k,zz,k*4.11,k*.34)
                # Vent riser over each pair of tanks
                post(white,xx*.64,D,zz,k*.48,k*5.82)
                post(steel,xx*.64,D+5.79*k,zz,k*1.08,k*.53)
            if j%2==1:
                box(mist,s*k*.98,D+1.6*k,zz,.13,k*3.14,.26)
    box(steel,0,D+3.14*k,-.037*L,k*2.2,.12,L*.583)
    for s in sides:
        rail(mist,(s*k,D+k*3.14,-L*.325),(s*k,D+k*3.14,L*.252),16)
        box(panel,s*B*.369,D+.21,0,.217*B,.42,B*.31)
        for j in range(8 if clean else 5):
            z=(j-3.5 if clean else j-2)*.031*B
            y=D+1.8*k+.64
            bar(white,(s*k*3,y,z),(s*B*.432,y,z),k*.96,6)
            bar(steel,(s*B*.42,y,z),(s*B*.454,y,z),k*1.34,8)
            post(red,s*B*.36,y,z,.31*k,.94*k)
            post(red,s*B*.36,y+.88*k,z,1.06*k,.21*k)
        xx=s*B*.236
        davit(xx,-s*L*.057,H*.245,s*L*.069,white if clean else gold)
    post(mist,B*.081,D,-.327*L,.47,.324*H)
    for i in (0,.15):box(steel,B*.081,D+H*(.312-i),-L*.327,B*.097,.27,.31)


def pressure_deck():
    # Capped LPG domes and paired pipe trunks. Membrane LNG uses a
    # trapezoidal trunk with pump towers and narrow access galleries.
    n=4
    for i in range(n):
        z=L*(-.267+i*.14)
        if layout=='gas':
            casing(mist,0,D,z,B*.72,1.52,L*.128,.77)
            post(white,0,D+1.52,z,B*.105,1.42,12)
            post(steel,0,D+2.94,z,B*.115,.26,12)
            for s in sides:
                rail(mist,(s*B*.342,D+1.54,z-.06*L),(s*B*.342,D+1.54,z+.06*L),7)
                post(panel,s*B*.24,D+1.52,z,B*.061,.57)
            h=D+3.2
        else:
            h=D+B*.162
            loft(0,[(D,z,.84*B,.127*L,1.4,steel),(D+1.4,z,.84*B,.127*L,1.4,mist),
                    (h-.36,z,.59*B,.121*L,1.3,white),(h,z,.59*B,.121*L,1.3,mist)])
            casing(mist,0,h,z,4.96,3.73,6.7,.64)
            for s in sides:post(white,s*1.21,h+3.72,z,.68,1.55)
    for s in sides:
        for x in (.086,.113,.14):
            bar(steel if x==.086 else white,(s*B*x,h+.33,-.32*L),(s*B*x,h+.33,.24*L),.61,6)
        for j in range(11):
            box(steel,s*B*.111,(D+h)/2,(j*.053-.31)*L,.074*B,h-D+.3,.27)
        davit(s*.386*B,s*.06*L,.23*H,-s*.08*L,white)
        for i in range(4):
            z=(i-1.5)*1.23
            bar(mist,(s*B*.29,h,z),(s*B*.461,h,z),.45,6)
            post(steel,s*B*.433,D,z,.25,h-D)
            post(red,s*B*.433,h,z,.42,.41)
    post(mist,B*.082,D,-.341*L,.47,H*.31)


def holds():
    count=5 if L>140 else 3 if L>=95 else 2
    for i in range(count):
        span=L*.59/count
        z=-.34*L+span*(i+.5)
        casing(panel,0,D,z,.74*B,1.15,span*.86,.26)
        casing(0x8c4f40 if L>105 else mist,0,D+1.14,z,.77*B,.24,span*.89,.21)
        for t in range(7):
            box(steel,0,D+1.4,z+(t-3)*span*.118,B*.75,.09,.1)
        for s in sides:
            for j in range(5):
                box(mist,s*B*.371,D+.58,z+(j-2)*span*.168,.16,.94,.14)
        if i and L>=92:
            davit(B*.09,z-span*.5,H*.267,span*.72)
    if layout=='reefer':
        for s in sides:
            for i in range(count):
                z=-.34*L+span*(i+.5)
                x=.386*B*s
                casing(mist,x,D,z,1.16,2.07,3.18,.19)
                for j in range(6):box(panel,x+s*.59,D+.43+j*.222,z,.12,.104,2.69)
                # Insulated box and refrigerant return lines.
                for h in (.86,1.52):
                    bar(white,(x,D+h,z+1.51),(x,D+h,z+span*.49),.21,6)
                box(white,0,D+1.43,z,.708*B,.16,span*.848)
    if L<92:
        bar(white,(0,D,-L*.342),(0,D+5.2,-L*.342),.21)
        davit(B*.404,-.273*L,H*.34,.28*L)


def containers():
    paint=(0xaf5940,0x336579,0xc2cccc,0x519083,0xd9ac52,0x416d94)
    for j in range(7):
        for i in range(8):
            levels=4 if i in (0,7) or j in (0,6) else 5
            for k in range(levels):
                x=(i-3.5)*2.54;z=j*12.55-47
                color=paint[(i+j*k+j*3+k*2)%len(paint)]
                box(color,x,D+1.28+k*2.65,z,2.44,2.55,12.18)
                if j in (0,6):
                    zz=z+(6.12 if j else -6.12)
                    for s in sides:box(steel,x+s*.81,D+1.28+k*2.65,zz,.11,2.36,.1)


def workboats():
    # Open afterdeck, raised shoulders and vessel-specific working equipment.
    r=B*.38
    if layout=='squid':
        # Suspended lamps and side rollers, no flashing or emissive discs.
        for s in sides:
            for a,b in ((-.358,.047),(.219,.394)):
                x=s*B*.424
                n=round((b-a)*L/1.29)
                for p in (a,(a+b)/2,b):
                    bar(steel,(x,D,L*p),(x,D+3.91,L*p),.119)
                    bar(white,(s*B*.313,D,L*p),(x,D+2.83,L*p),.087)
                bar(mist,(x,D+3.91,L*a),(x,D+3.91,L*b),.11)
                for i in range(n):
                    z=L*(a+(b-a)*(i+.5)/n)
                    post(steel,x,D+3.44,z,.099,.47,6)
                    post(panel,x,D+3.34,z,.38,.115,6)
                    post(0xffe7af,x,D+3.06,z,.32,.32,6)
                    bar(mint,(x,D+.49,z-.41),(x,D+.49,z+.41),.45,8)
                    box(panel,x,D+.21,z,.43,.44,.77)
        post(white,0,D,-.311*L,.175,6.68)
        bar(white,(-r,D+5.39,-.311*L),(r,D+5.39,-.311*L),.14)
        return
    if layout=='supply':
        for s in sides:
            for i in range(10):box(steel,s*r,D+1,.045*L+i*.044*L,.23,2,.23)
            box(mist,s*r,D+2,.234*L,.38,.19,.45*L)
            for i in range(3):casing((ink,mint,gold)[i],s*3,D,i*7+6,3.4,2.54,5.8,.1)
        for i in range(15):box(0xa89674,(i-7)*.68,D+.04,.25*L,.632,.09,.46*L)
        return
    if layout=='tuna':
        for s in sides:
            for i in range(7):
                z=-L*.328+L*i*.117
                bar(white,(s*B*.435,D,z),(s*B*.466,D+.68,z),.058)
                post(mist,s*B*.431,D,z,.16,.31)
            for t in sides:
                x=s*B*.19
                bar(white,(x,D+4,1.6),(s*B*.465,D+7.1,1.6+t*3),.076)
            for i in range(3):box(mist,s*.62,D+.14,5+2.2*i,1.1,.31,1.71)
        casing(mist,0,D,-5.44,2.16,.36,3.6)
        return
    tall=6.4 if layout=='trawl' else 9.1
    x=B*.344
    tip=L*.446
    for s in sides:
        bar(gold,(s*x,D,.38*L),(s*x,D+tall,tip),B*.033)
        bar(gold,(s*x,D,.464*L),(s*x,D+tall,tip),B*.025)
        bar(steel,(s*x,D+1,.38*L),(s*x,D+tall*.6,.429*L),B*.015)
        bar(dark,(s*x*.73,D+1,.28*L),(s*x*.73,D+tall,tip),.072)
        if layout=='trawl':
            bar(mist,(s*x,D,.05*L),(s*x,D+4.1,.117*L),.19)
            bar(mist,(s*x,D,.249*L),(s*x,D+4.1,.117*L),.19)
        else:
            davit(s*x,.091*L,tall*.76,.14*L)
            casing(mist,s*B*.12,D,L*.13,2.26,2.45,5.66,.16)
            for i in range(5):
                box(steel,s*B*.12,D+i*.31+.55,L*.13-2.84,1.73,.094,.08)
        x1=s*B*.21
        zz=L*.277
        bar(panel,(x1-.96,D+1,zz),(x1+.96,D+1,zz),1.26,10)
        for t in sides:
            bar(mist,(x1+t*.91,D+1,zz),(x1+t*1.03,D+1,zz),1.73,10)
            box(steel,x1+t*.91,D+.45,zz,.16,.96,1.5)
    bar(gold,(-x,D+tall,tip),(x,D+tall,tip),B*.04)
    if layout=='trawl':
        bar(mist,(-x,D+4.1,.117*L),(x,D+4.1,.117*L),.33)
        box(panel,0,D+.09,L*.422,B*.384,.17,L*.15)
    else:
        post(white,0,E+1.2,-.048*L,2.54,2.18,12)
        post(mist,0,E+1.26,-.048*L,2.63,.13,12)

def accommodation():
    if layout=='ro':
        casing(white,0,D,.067*L,.955*B,E*.54,.733*L,.95)
        casing(mint,0,D+E*.39,.067*L,.957*B,.8,.733*L,.91)
        for s in sides:
            for j in range(24):
                box(panel,s*.478*B,D+E*.455,L*(.03*j-.265),.13,.76,2.41)
            for z in (.19,.35):
                box(dark,s*.479*B,D+3.4,L*z,.13,6.73,10.4)
                box(mist,s*.481*B,D+3.4,L*z,.14,6.23,9.82)
                for i in range(6):
                    box(steel,s*.486*B,D+3.4,L*z+(i-2.5)*1.5,.19,5.93,.28)
        box(panel,0,D+4,.449*L,.65*B,8,.62)
        for i in range(9):
            box(steel,(i-4)*B*.07,D+4,.451*L,.015*B,7.5,.41)
    else:
        low=D+.73*(E-D)
        casing(white,0,D,.081*L,.938*B,low-D,.69*L,B*.064)
        n=1 if layout=='tour' else round((low-D)/3.1)
        step=(low-D)/n
        for j in range(n):
            length=L*.625
            w=.94*B
            for s in sides:
                box(window,s*w*.5,D+step*(j+.69),.069*L,.075,step*.45,length)
                for i in range(int(L*.163)):
                    zz=L*(-.245+i*.625/int(L*.163))
                    box(mist,s*(w*.5+.055),D+step*(j+.69),zz,.12,step*.49,.16 if L<100 else .27)
        for i in range(2 if layout=='tour' else 3):
            h=step*.66
            z=L*(.097-i*.013)
            w=B*(.814-i*.062)
            d=L*(.614-i*.056)
            casing(white,0,low+i*h,z,w,h,d,w*.08)
            casing(window,0,low+(i+.46)*h,z,w+.06,h*.424,d+.1,w*.08)
            for s in sides:
                rail(mist,(s*.48*w,low+h*(i+1),z-.461*d),(s*.48*w,low+h*(i+1),z+.461*d),9,.69)
        if layout=='tour':
            for s in sides:rail(mist,(s*.38*B,D,.42*L),(s*.34*B,D,.475*L),3)
            return
        for s in sides:
            for i in range(6 if L>205 else 4):
                z=L*(-.131+.067*i)
                x=s*.454*B
                y=D+.17*(E-D)
                w=B*.08;d=L*.061
                loft(x,[(y,z,.52*w,.84*d,.4,red),(y+.36*w,z,w,d,.48,red),
                        (y+.47*w,z,w,d,.51,white),(y+.86*w,z,w*.74,d*.75,.42,0xf67927)])
                for t in sides:
                    bar(steel,(s*.447*B,y,z+t*.489*d),(s*.493*B,y+w,z+t*.489*d),.18)
            post(mist,s*.186*B,E+1.1,-.057*L,B*.081,2.61)
            post(white,s*.186*B,E+3.71,-.057*L,B*.112,B*.107,12)
    z=L*.276
    top=E+H*.114
    loft(0,[(.72*E,z,B*.34,L*.083,.83,mist),
            (E,z,B*.34,L*.081,.83,white),(top,L*.291,B*.266,L*.063,.75,0x288792),
            (top+.85,L*.292,B*.262,L*.062,.75,panel)])
    for s in sides:post(dark,s*.06*B,top+.82,L*.29,.077*B,1.45)


def complete():
    # The bow is finer on the fishing vessels and fuller on the carriers.
    ice=key.startswith('ice') or key in ('research83','supply67')
    heavy=layout in ('membrane','crude','clean','gas','hold','boxes')
    forward=.326 if ice else .366 if heavy else .386
    outline=[(-.5,.005,1.45,.047),(-.478,.126,1.35,.037),(-.453,.219,1.25,.027),
             (-.415,.34,1.17,.014),(-forward,.441,1.14,0),(-.305,.483,1.09,0),
             (-.266,.5,1,0),(.278,.5,1,0),(.389,.49,1,-.008),(.46,.466,1,-.025),(.5,.42,1,-.046)]
    shell([(z*L,b*B,d*D,r*L) for z,b,d,r in outline],draft,ink,mist,gold if ice else steel,white,deck if heavy else panel)
    for s in sides:
        for a,b in zip(outline[:-1],outline[1:]):
            p=(s*a[1]*B,D*a[2],L*a[0])
            t=(s*b[1]*B,D*b[2],L*b[0])
            rail(mist,p,t,max(1,int((t[2]-p[2])/max(2,L*.029))),.84 if L>40 else .65)
        for z in (-.395,.433):
            y=D*(1.19 if z<0 else 1)
            post(steel,s*.212*B,y,z*L,B*.053,.12*B)
            post(mist,s*.212*B,y+.12*B,z*L,B*.062,.012*B)
        for z in (-.356,-.334,.405,.426):
            y=D*(1.155 if z<0 else 1)
            post(dark,s*.361*B,y,L*z,max(.24,.018*B),max(.41,.023*B))
        bar(dark,(s*.256*B,D*.91,-.44*L),(s*.294*B,D*.66,-.424*L),B*.032,6)
    if layout in ('crude','clean'):tankfield()
    elif layout in ('gas','membrane'):pressure_deck()
    elif layout in ('liner','tour','ro'):accommodation()
    elif layout in ('hold','reefer'):holds()
    elif layout=='boxes':containers()
    else:workboats()
    superstructure()
    # Respect the nominal air draft even on small vessels with aerial whips.
    v[:]=[(max(-B/2,min(B/2,x)),max(-L/2,min(L/2,t)),max(-draft,min(y,H))) for x,t,y in v]
    emit(key)


source=(ROOT.parent/'src'/'boats.js').read_text(encoding='utf-8')
rows=json.loads(re.search(r'const variantHulls=(\[.*?\n\]);',source,re.S)[1])
for key,base,L,B,draft,D,H,E,Z,layout,paint in rows:
    ink=int(paint,16)
    complete()
