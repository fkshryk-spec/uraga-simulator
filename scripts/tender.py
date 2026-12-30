"""Decorative ship's boats. Metres above the water plane, bow -Z.
Generic hulls and deck fittings, including crew poses, are illustrative.
Run together with tender_rig.py to export the combined Blender asset.
"""
from pathlib import Path
from math import sin,cos,tau,hypot
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (bar,box,emit,face,sides,post,mist,dark,steel,rubber,
                      white,gold,window,red,sky,loft,casing,v)

amber=0xff7623
orange=0xf45511
slate=0x496371
grip=0x26363a
black=0x172229
alloy=0xc5ccd0
sea=0x316276
jade=0x3c8178
chrome=0xd4e4e7
lime=0xe5ed74

def strip(c,a,b,reverse=False):
    pts=(*a,*reversed(b))
    face(c,*(reversed(pts) if reverse else pts))

def loop(c,xyz,R,wire,n=12,axis='z'):
    """Round bend in XY, or horizontal XZ for the lifebuoy."""
    x,y,z=xyz
    for j in range(n+1):
        a=tau*j/n
        p=[]
        for k in range(6):
            u=tau*k/6
            h=(R+wire*cos(u))*sin(a)
            t=wire*sin(u)
            p.append((x+(R+wire*cos(u))*cos(a),y+(h if axis=='z' else t),z+(t if axis=='z' else h)))
        if j:
            tone=white if c==orange and j%4==0 else c
            for k in range(6):strip(tone,(p[k-1],p[k]),(last[k-1],last[k]),axis!='z')
        last=p

def lifting_eyes(L,deck):
    # All seven upper crowns have a centre-line vertex at y=1.10.
    for s in sides:
        z=.29*L*s
        box(steel,0,(deck+.907)/2,z,.112,.907-deck,.11)
        box(dark,0,deck+.03,z,.35,.06,.28)
        box(gold,0,.906,z,.219,.044,.14)
        for t in sides:
            bar(slate,(t*.231,deck+.02,z),(t*.047,.861,z),.038)
        loop(gold,(0,1.004,z),.079,.017)
        assert any(abs(x)<1e-6 and abs(h-1.1)<1e-6 and abs(y+z)<1e-6 for x,y,h in v)

def wheel(x,y,z):
    loop(black,(x,y,z),.159,.018)
    bar(steel,(x,y,z+.035),(x,y,z-.155),.061,8)
    for k in range(3):
        a=tau*k/3+.524
        bar(alloy,(x,y,z),(x+.158*cos(a),y+.158*sin(a),z),.019)

def crew(x,d,z,driver,skin,helmet,cloth):
    """Seated posture. Knuckles line up with wheel or rest on thighs."""
    q=d+.45
    # Cushioned seat and sculpted shell, with a separate dark base.
    post(slate,x,d,z,.16,.36,6)
    casing(black,x,d+.338,z,.458,.094,.441,.065)
    casing(0x627583,x,d+.427,z,.437,.056,.412,.05)
    box(black,x,q+.186,z+.207,.399,.423,.084)
    box(slate,x,q+.416,z+.204,.387,.068,.106)
    loft(x,[(q+.016,z,.348,.295,.059,cloth),
            (q+.233,z-.026,.308,.246,.053,cloth),
            (q+.518,z-.082,.428,.285,.084,orange),
            (q+.564,z-.085,.352,.282,.085,amber)])
    box(grip,x,q+.285,z-.026,.357,.053,.303)
    box(chrome,x,q+.289,z-.181,.07,.037,.016)
    for s in sides:
        X=x+s*.11
        hip=(X,q+.075,z-.018)
        knee=(X+s*.042,q+.034,z-.392)
        ankle=(X+s*.05,d+.103,z-.449)
        bar(cloth,hip,knee,.18,7)
        bar(cloth,knee,ankle,.139,7)
        casing(black,X+s*.05,d+.009,z-.489,.143,.113,.259,.043)
        box(amber,X,q+.454,z-.159,.113,.21,.091)
        box(lime,X,q+.467,z-.16,.092,.046,.11)
        box(mist,X,q+.445,z+.051,.053,.128,.026)
        shoulder=(x+s*.191,q+.478,z-.074)
        elbow=(x+s*.249,q+.294,z-(.173 if driver else .12))
        hand=(x+s*(.156 if driver else .145),q+(.399 if driver else .141),z-(.447 if driver else .316))
        bar(cloth,shoulder,elbow,.128,7)
        bar(cloth,elbow,hand,.105,7)
        bar(black,hand,(hand[0],hand[1]-.027,hand[2]-.078),.094,7)
    # Helmet brim, eye shield and ear guards; no insignia.
    post(skin,x,q+.533,z-.085,.108,.101)
    post(skin,x,q+.596,z-.117,.201,.152,9)
    post(black,x,q+.678,z-.127,.222,.068,10)
    post(helmet,x,q+.741,z-.114,.262,.045,10)
    bar(helmet,(x,q+.779,z-.114),(x,q+.811,z-.114),.237,10)
    post(helmet,x,q+.808,z-.114,.175,.028,10)
    for s in sides:box(slate,x+s*.106,q+.675,z-.098,.037,.096,.071)

def helm(width,d,pilot,front,col):
    # The crew member's wheel centre is 45 cm forward of the seat axis.
    y=d+.847
    rear=front-.568
    mx=pilot-.214
    loft(mx,[(d, rear-.244,width-.095,.395,.048,slate),
         (d+.562,rear-.225,width,.49,.06,col),
         (d+.723,rear-.217,width,.464,.067,col),
         (d+.864,rear-.29,width-.034,.319,.051,grip)])
    wheel(pilot,y,front-.452)
    box(black,pilot-.31,y+.1,rear-.129,.212,.181,.103)
    box(0x469bac,pilot-.31,y+.104,rear-.074,.17,.118,.013)
    for j in (-1,0,1):
        X=pilot+.092*j
        bar(steel,(X,y+.089,rear-.163),(X,y+.089,rear-.108),.081,9)
        bar(black,(X,y+.089,rear-.107),(X,y+.089,rear-.095),.066,9)
        box(white,X,y+.102,rear-.09,.009,.025,.012)
    bar(black,(pilot+.224,y-.129,rear),(pilot+.224,y+.074,rear-.062),.031,6)
    box(red,pilot+.224,y+.077,rear-.062,.076,.065,.064)
    for s in sides:
        x=mx+s*width*.493
        bar(chrome,(x,y-.087,rear-.38),(x,y+.428,rear-.237),.029,6)
        bar(chrome,(x,y+.428,rear-.237),(x,y+.253,rear+.035),.028,6)
        bar(chrome,(x,y+.253,rear+.035),(x,y-.068,rear+.036),.027,6)
    for j in range(2):
        lo=mx-width*(.492-.501*j)
        hi=lo+.482*width
        strip(0x457989,[(lo,y+.041,rear-.387),(lo,y+.401,rear-.286)],
                        [(hi,y+.041,rear-.387),(hi,y+.401,rear-.286)])
    bar(alloy,(mx-width*.5,y+.424,rear-.244),(mx+width*.5,y+.424,rear-.244),.029,6)

def shell(L,w,d,skin,end,tube,single=False):
    # Starboard profile follows the chine, side, gunwale and inside coaming.
    top=d+(.205 if tube else .315)
    stations=[(-.5,.04,.31),(-.466,.361,.19),(-.39,.732,.08),
              (-.282,.912,.028),(-.143,1,.0),(.15,1,0),(.29,.99,.002),(end,.933,.01)]
    for s in sides:
        last=None
        for r,f,lift in stations:
            t=f*w*s
            z=r*L
            y=top+lift
            keel=-.39+lift*1.49
            p=[(0,keel,z),(t*.742,-.125+lift,z),(t*.91,.022+lift,z),
               (t*.951,.105+lift,z),(t*.986,y-.075,z),(t,y,z),
               (t*.891,y,z),(t*.805,d+.01,z),(0,d+.01,z)]
            if last:
                for i,c in enumerate([0x61372c,rubber,skin,skin,dark,mist,slate,grip]):
                    strip(c,last[i:i+2],p[i:i+2],s<0)
                if not tube:
                    bar(black,last[4],p[4],.091,8)
                    bar(mist,last[5],p[5],.042,6)
            else:face(skin,*(reversed(p) if s>0 else p))
            last=p
        face(skin,*(p if s>0 else reversed(p)))
    # Divided, textured nonslip floor and a raised bow locker clear of the eyes.
    for j in range(10):
        dz=L*(end+.292)*.1
        box(0x647678 if j%2 else 0x586d73,0,d+.022,-.292*L+(j+.5)*dz,w*1.437,.021,dz-.021)
    casing(slate,0,d+.014,-.352*L,w*1.027,.162,.1*L,.127)
    casing(mist,0,d+.176,-.352*L,w*1.07,.047,.105*L,.142)
    box(black,0,d+.221,-.338*L,.19,.022,.045)
    for s in sides:box(gold,s*w*.431,d+.222,-.369*L,.069,.018,.076)
    if not single:
        lifting_eyes(L,d+.04)
    else:
        # Single suspended arch. Keel -0.39, crown +1.97; feet on the
        # reinforced deck outboard of both seats. Centreline at z=0.
        for side in sides:
            x=side*.68
            box(steel,x,d+.048,0,.151,.035,.89)
            for z in (-.36,.36):
                bar(slate,(x,d+.08,z),(side*.64,1.52,0),.082,8)
                box(gold,x,d+.093,z,.114,.04,.084)
            bar(steel,(side*.64,1.52,0),(side*.49,1.802,0),.079,8)
            bar(amber,(side*.49,1.802,0),(0,1.802,0),.088,8)
        box(dark,0,1.838,0,.286,.035,.123)
        loop(gold,(0,1.90,0),.053,.017)

def fender(L,B,d,tone,fast):
    # Continuous inflatable collar. Raised bow, reinforced underside, black
    # wear band, contrasting patches and tapered cone at the stern.
    R=.107*B
    w=B*.5-R-.013
    curve=[(-.492,.00,.31,.83),(-.476,.372,.234,.91),(-.433,.694,.137,.98),
           (-.367,.89,.063,1),(-.28,.98,.029,1),(-.17,1,.012,1),
           (-.04,1,0,1),(.10,1,0,1),(.25,.995,0,1),(.36,.988,.014,1),
           (.412,.977,.032,.93),(.48,.955,.062,.18),(.49,.952,.068,.096)]
    for s in sides:
        def point(k,angle,expand=0):
            z,f,r,a=curve[k]
            # Bow rises smoothly towards the nose. Use the tangent to join
            # both runs there, with the same cross-section and no seam.
            prev=curve[max(0,k-1)]
            nxt=curve[min(len(curve)-1,k+1)]
            u=(nxt[1]-prev[1])*w
            t=(nxt[0]-prev[0])*(L-2*R) if k else 0
            norm=hypot(u,t) or 1
            x=(a*R+expand)*cos(angle)
            return (s*(f*w+t*x/norm),d+.112+r+(a*R+expand)*sin(angle),
                    z*(L-2*R)-x*u/norm+(k/12)**4*R*.86)
        for i in range(1,len(curve)):
            for j in range(12):
                a,b=(j-.5)*tau/12,(j+.5)*tau/12
                if j in (0,6):c=black
                elif i==12:c=grip
                elif j in (7,8,9,10,11):c=0xcc4111 if tone in (orange,amber) else grip
                else:c=tone
                strip(c,[point(i-1,a),point(i-1,b)],[point(i,a),point(i,b)],s<0)
            if i in (4,6,8,10):
                # Webbing around the collar; reflective marker on the outer face.
                for j in range(6):
                    a,b=(j+.4)*tau/12,(j+1.4)*tau/12
                    l,r=point(i,a,.005),point(i,b,.005)
                    strip(chrome if j<2 else dark,[l,r],
                          [(l[0],l[1],l[2]+.044),(r[0],r[1],r[2]+.044)],s<0)
        face(black,*[point(12,s*j*tau/12) for j in range(12)])
        prev=None
        for i in range(2,11):
            x,y,z=point(i,1.021,.014)
            box(black,x,y,z,.11,.048,.131)
            if prev:
                a,h,u=prev
                mid=((x+a)/2,.5*(y+h)-.065,.5*(z+u))
                for b,e in ((prev,mid),(mid,(x,y,z))):bar(gold if fast else mist,b,e,.022,5)
            prev=(x,y,z)
def outboard(x,L,large):
    z=.5*L-.348
    box(steel,x,.32,z-.357,.29,.328,.315)
    bar(black,(x,.584,z-.15),(x,-.238,z+.071),.21,7)
    box(black,x,-.18,z+.098,.276,.063,.388)
    bar(steel,(x,-.248,z-.194),(x,-.248,z+.202),.136,8)
    for s in sides:
        bar(grip,(x,-.251,z+.142),(x+s*.133,-.241-.093*s,z+.143),.047)
    d=.644 if large else .547
    w=.496 if large else .425
    loft(x,[(.377,z,w*.61,d*.79,.085,grip),(.516,z,w,d,.12,black),
            (.698,z,w,d,.124,0x2a3944),(.743,z,w,d,.125,steel),
            (.887,z-.022,w*.941,d*.903,.143,slate),
            (.954,z-.039,w*.768,d*.731,.098,black)])
    for n in range(3):box(grip,x,.833+.027*n,z+d*.442-.021,w*.391,.013,.022)
    bar(black,(x+.101,.53,z-.23),(x+.172,.42,z-.594),.042,5)

def safety_arch(L,w,d,c,high,single=False):
    # Tubular aft guard with lights, folding navigation staff and whip.
    z=L*.254
    h=d+(1.43 if single else 1.673 if high else 1.568)
    for s in sides:
        x=s*w
        bar(steel,(x,d+.036,z-.222),(x,h-.147,z),.061,6)
        bar(chrome,(x,d+.036,z+.242),(x,h-.147,z),.054,6)
        bar(steel,(x,h-.147,z),(x*.785,h,z),.061,6)
        box(grip,x,d+.161,z,.096,.236,.482)
        post(black,x*.72,h+.011,z,.122,.062,7)
        post(red if s<0 else 0x29865b,x*.72,h+.07,z,.088,.097,7)
        bar(steel,(x*.41,h,z),(x*.463,h+.358,z),.021)
    bar(chrome,(-w*.786,h,z),(w*.786,h,z),.071,8)
    box(c,0,h-.043,z,.671,.13,.112)
    post(slate,0,h+.011,z,.065,.146)
    post(gold,0,h+.136,z,.127,.093)
    box(mist,0,h+.239,z,.156,.035,.179)

def rib(L,B,col,fast,civil):
    d=.252 if not fast else .282
    w=B*.405
    shell(L,w,d,slate if civil else col,.374,True,fast and civil)
    fender(L,B,d,col,fast)
    x=.278 if B<=2.5 else .312
    seat=.047*L
    helm(.976,d+.042,x,seat,0xf7b454 if civil else 0x819a9a)
    for s in sides:
        crew(s*x,d+.042,seat+.03*(s-1),s>0,0xbb7951 if s>0 else 0xdf9d6d,
             gold if s<0 else white,0x1d4757 if civil else 0x29405a)
    # Step to aft bench and storage locker. Mooring eyes stay clear.
    casing(slate,0,d+.033,L*.18,B*.405,.307,.49,.066)
    casing(grip,0,d+.334,L*.18,B*.429,.092,.492,.077)
    for x in (-.281,.281):box(gold,x,d+.248,L*.18+.25,.088,.078,.018)
    if civil:
        loop(orange,(-B*.209,d+.168,L*.235),.222,.056,16,'x')
        box(gold,B*.197,d+.114,L*.248,.25,.181,.289)
        box(red,B*.197,d+.212,L*.248,.156,.031,.173)
    else:
        for s in sides:bar(mist,(B*.19*s,d+.222,L*.127),(B*.19*s,d+.24,L*.219),.045,6)
    if fast:
        # Additional forward kneeling pads and an independent grab frame.
        for s in sides:
            X=B*.143*s
            casing(grip,X,d+.045,-.204*L,.29,.106,.438,.057)
            for t in (-.147,.147):post(chrome,X,d+.035,-.18*L+t,.031,.381,6)
            bar(steel,(X,d+.417,-.18*L-.147),(X,d+.417,-.18*L+.147),.035,6)
    safety_arch(L,B*.224,d,amber if civil else dark,fast,fast and civil)
    box(grip,0,d+.111,.372*L,w*1.58,.34,.124)
    for x in ((-.317,.317) if fast else (0,)):outboard(x,L,fast)

def railings(L,w,d,end):
    for s in sides:
        prev=None
        for k,(f,r,dy) in enumerate([(.08,-.48,.25),(.583,-.428,.15),(.862,-.345,.076),(.96,-.212,0),
                                      (.96,-.034,0),(.96,.139,0),(.92,.274,0),(.834,.433,0)]):
            h=d+.31+dy
            x=s*w*f
            z=r*L
            if r>end:break
            if k>0:post(alloy,x,h,z,.038,.51,6)
            if prev:
                a,b,c=prev
                for u in (.24,.51):bar(mist,(a,b+u,c),(x,h+u,z),.033,5)
            prev=x,h,z
        for r in (-.254,.012,.257):
            # Two eye straps on each dark rubber fender.
            X=s*w*(.951 if abs(r)>.1 else .967)
            bar(black,(X,d+.524,L*r),(X,d+.122,L*r),.035)
            post(black,X,d-.288,L*r,.211,.555,9)
            for y in (d-.147,d+.114):post(steel,X,y,L*r,.218,.046,9)

def cabin(L,B,d,kind):
    tender=kind=='shuttle'
    utility=kind=='work'
    c=orange if tender else 0x7495a5 if utility else 0x637a84
    w=B*(.348 if tender else .314 if utility else .283)
    back=L*(.226 if tender else .094 if utility else .118)
    front=-L*(.225 if utility else .212)
    h=d+(1.734 if utility else 1.652 if tender else 1.564)
    seat=front+1.236
    x=.315 if not tender else .359
    helm(1.047,d+.037,x,seat,jade if not tender else 0xe16e24)
    for s in sides:
        crew(s*x,d+.041,seat,s>0,0xdb9367 if s>0 else 0xb87453,gold if s<0 else white,0x314967)
    # Window openings leave a view of the coxswain, coamings and console.
    across=2*w
    for s in sides:
        m=s*w
        bar(chrome,(m,d+.053,front+.071),(m,h,front-.111),.067)
        bar(grip,(m,d+.286,front+.071),(m,d+.086,back),.07)
        bar(alloy,(m,d+.432,front+.026),(m,d+.432,back),.066)
        for z in [back,.71*back+.29*front]:
            post(slate,m,d+.061,z,.068,h-d-.06,6)
        box(c,m,d+.233,(back+front)*.5,.073,.378,back-front)
        if tender or utility:
            z0=seat+.358
            n=4 if tender else 2
            for i in range(n):
                dz=(back-z0)/n
                box(0x3f687b,m,d+.947,z0+dz*(i+.5),.046,.813,dz-.077)
                post(mist,m,d+.44,z0+dz*i,.081,h-d-.44,6)
            box(mist,m,d+1.407,(back+z0)/2,.073,.143,back-z0)
        if tender:
            for i in range(3):
                z=seat+.815+.76*i
                casing(grip,s*.783,d+.161,z,.503,.262,.601,.071)
                box(0x426776,s*.78,d+.614,z+.23,.518,.443,.109)
    box(c,0,d+.293,front,w*2,.522,.114)
    box(black,0,d+.527,front-.018,w*2,.048,.142)
    for j in range(3):
        X=(j-1)*across/3
        bar(mist,(X-w/3,d+.552,front+.021),(X-w/3,h,front-.104),.047)
        if tender or j!=1:
            bar(black,(X-.078,d+.548,front-.051),(X+.119,d+.848,front-.069),.023)
            box(0x376277,X,d+.715,front-.038,across/3-.061,.298,.031)
            box(0x6b8992,X,h-.158,front-.102,across/3-.065,.187,.041)
    mid=(front+back)/2
    length=back-front
    casing(dark,0,h-.069,mid,across+.205,.089,length+.356,.15)
    casing(c,0,h+.008,mid,across+.227,.105,length+.389,.148)
    casing(white if tender else mist,0,h+.113,mid,across+.166,.05,length+.316,.136)
    for s in sides:
        bar(steel,(s*w*.74,h+.208,front+.296),(s*w*.74,h+.208,back-.21),.049)
        for z in (front+.296,back-.21):post(steel,s*w*.74,h+.149,z,.043,.059)
    post(slate,0,h+.162,mid,.079,.52)
    box(mist,0,h+.467,mid,.762,.063,.096)
    for s in sides:
        post(red if s<0 else 0x49a064,s*.317,h+.505,mid,.098,.116)
    post(chrome,0,h+.661,mid,.135,.086)
    if utility:
        # Winch and folded two-link work boom on the port quarter.
        X=-.823
        Z=L*.276
        post(dark,X,d+.04,Z,.42,.41,10)
        bar(gold,(X,d+.36,Z),(X,d+1.17,Z+.458),.163)
        bar(0xd48728,(X,d+1.17,Z+.46),(X,d+.881,Z-.837),.118)
        bar(steel,(X+.091,d+.412,Z+.022),(X+.091,d+1.077,Z+.417),.076,6)
        bar(black,(X,d+.855,Z-.809),(X,d+.546,Z-.809),.025,5)
        for i in range(6):bar(grip,(.41+i*.051,d+.263,Z),(.453+i*.051,d+.263,Z),.339,9)
        for x in (.394,.738):bar(gold,(x-.032,d+.263,Z),(x+.037,d+.263,Z),.418,10)
        casing(jade,.61,d+.022,Z,.591,.106,.671,.058)
    elif tender:
        for s in sides:casing(c,s*.871,d+.031,L*.331,.586,.414,1.279,.127)
        for i in range(4):box(mist,0,d+.031,.363*L+i*.309,.878,.031,.261)
    else:
        for s in sides:
            casing(c,s*.691,d+.025,L*.273,.384,.289,1.55,.088)
            casing(grip,s*.691,d+.302,L*.273,.404,.098,1.59,.074)
    box(c,0,d+.193,.469*L,w*2,.333,.14)
    loop(orange,(0,d+.416,.482*L),.227,.057,16)

for name,L,B,col in [('launch',7.9,3,0x536d81),('work',11,3.4,0x466c7a),
                      ('rib',6.3,2.5,0x45636e),('fast',7.5,2.8,0x303d4a),
                      ('rescue',5.8,2.2,orange),('rapid',6.5,2.55,amber),
                      ('shuttle',10,3.6,0xe56832)]:
    if name in ('rib','fast','rescue','rapid'):
        rib(L,B,col,name in ('fast','rapid'),name in ('rapid','rescue'))
    else:
        w=B*.452
        d=.51 if name=='work' else .464 if name=='shuttle' else .436
        shell(L,w,d,col,.487,False)
        railings(L,w,d,.46)
        cabin(L,B,d,name)
    emit(name,'harbor',False)

from tender_rig import fittings
fittings()
