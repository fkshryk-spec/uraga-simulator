"""Unmarked profile studies, Blender 4.5. No operating armament or animations.
blender -b --factory-startup -t 1 -P scripts/period-extra.py
Bow -Z, levels above water in metres. Main measurements use the corresponding
ship ledger. Reference silhouettes, not measurements:
https://cgsc.contentdm.oclc.org/digital/api/collection/p4013coll8/id/4661/download
https://www.history.navy.mil/research/histories/naval-aviation-history/naval-aviation-news/back-issues/1960/1962/october.html
https://en.wikipedia.org/wiki/Japanese_aircraft_carrier_Akagi
https://en.wikipedia.org/wiki/Japanese_aircraft_carrier_Kaga
Cross-sections, colours, heights, boat stowage, spars, outboard recovery booms
and deck arrangements are illustrative, not a survey of fittings on a date.
"""
from math import sin,cos,tau,hypot
import sys,json
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
import bpy
assert bpy.app.background
from bunker95 import face,box,bar,casing,post,loft,rail,sides,emit,extrusion
frames=json.loads((Path(__file__).resolve().parents[1]/'data/period-extra.json').read_text())
black,glass,iron,steel,light,red,ivory,wood=0x22282e,0x243b47,0x40484e,0x737e83,0x9eaaa9,0x904234,0xded7bf,0xa28c70

# Forebody fullness, afterbody fullness, bridge breadth/depth and profile,
# uptake positions as length fractions, diameters, height and rake.
shapes={
 'kongo':(.732,.83,13,14,'pagoda',[(-.067,5.97,17,1.7),(.018,6.37,17,1.2)]),
 'akagi':(.627,.723,5.4,13,'port',[]),
 'kaga':(.821,.86,5.3,11,'stbd',[]),
 'ashigara':(.63,.77,8.95,10,'stepped',[(-.062,4.68,12,3.4),(.031,4.06,11.8,.77)]),
 'atago':(.711,.791,11.45,12,'high',[(-.052,5.16,13.2,4.6),(.016,3.72,12.95,.59)]),
 'maya':(.711,.791,10.52,11,'rebuilt',[(-.052,4.99,13.2,4.6),(.016,3.82,12.9,.59)]),
 'suzuya':(.673,.751,7.74,9.1,'compact',[(-.041,5.49,13.2,5.8)]),
 'naka':(.563,.702,5.95,7,'four',[(-.102,2.71,11.3,.84),(-.043,2.46,11.27,.82),(.021,2.5,11.22,.81),(.084,2.47,11.26,.85)]),
 'abukuma':(.542,.675,6.15,8.23,'three',[(-.104,3.21,11.53,1.32),(-.031,3.32,11.68,1.33),(.047,3.24,11.57,1.34)]),
 'agano':(.598,.742,7.06,8,'single',[(-.04,4.6,12.27,4.36)]),
 'akizuki':(.532,.632,5.35,6.45,'tall',[(-.04,3.611,9.57,3.25)]),
 'fubuki':(.485,.586,4.98,5.65,'low',[(-.061,2.83,8.55,1.63),(.033,2.49,8.56,1.25)])
}

def interp(q,rows):
    for (u,a),(v,b) in zip(rows,rows[1:]):
        if q<=v:return a+(b-a)*(q-u)/(v-u)
    return rows[-1][1]

def outer(q):
    return interp(q,[(0,.009),(.018,.07),(.064,F*.402),(.15,F),(.236,.412+F*.69),
      (.341,1),(.633,1),(.753,.43+A*.664),(.843,A),(.944,A*.59),(.989,A*.279),(1,.059)])

def level(q):
    if carrier:return H+.9*max(0,1-q/.18)
    sheer=2.87*max(0,1-q/.221)**2
    if short or narrow:sheer+=1.15*max(0,min(1,(.359-q)/.032))
    return H+sheer-.48*max(0,(q-.84)/.16)

def hull():
    prev=None
    for i in range(65):
        q=i/64
        sec=[]
        for h,w,r,c in [(-d,W*.378,.137,red),(-d*.889,W*.689,.082,red),(-d*.481,W*.962,.031,red),
             (-.47,W*.997,.012,red),(0,W,.008,black),(.35,W,.008,iron),(.68*H,B*.984,.004,base),(level(q),B,0,base)]:
            sec.append((outer(q)*w/2,h,(q-.5)*L+r*L*(1-2*q)**3,c))
        if prev:
            for s in sides:
                for j in range(1,len(sec)):
                    pts=[(s*x,y,z) for x,y,z,c in [prev[j-1],prev[j],sec[j],sec[j-1]]]
                    face(sec[j][3],*(pts if s>0 else reversed(pts)))
                if not carrier and i>3 and i<63:
                    a,b,e,c=prev[-1];x,y,z,c=sec[-1]
                    rail(steel,(s*a,b,e),(s*x,y,z),2 if L>180 else 1,.791)
            for j,colour in [(0,red),(-1,planks)]:
                a,b,e,c=prev[j];x,y,z,c=sec[j]
                face(colour,(-a,b,e),(-x,y,z),(x,y,z),(a,b,e))
        if i in (0,64):
            face(base,*[(s*x,y,z) for s in sides for x,y,z,c in (sec if s<0 else reversed(sec))])
        prev=sec
    for s in sides:
        for i in range(int(L/3)-6):
            z=-L/2+9.11+3*i;q=.5+z/L;x=s*outer(q)*B/2
            bar(black,(x-.169*s,H*.808,z),(x+.034*s,H*.808,z),.29,6)
            if i%5==2 and .15<q<.91:bar(iron,(x-.157*s,H*.524,z),(x+.046*s,H*.524,z),.321,7)
        for q in (.048,.074,.886,.94):
            x=s*outer(q)*B*.337;z=L*(q-.5);y=level(q)
            post(iron,x,y,z,.447,.567)
            box(steel,x,y+.602,z,.719,.153,.635)
        z=-L*.446;x=s*outer(.054)*B*.5
        bar(iron,(x-.216*s,level(.054)-1.14,z),(x+.167*s,level(.054)-1.14,z),.926,9)
        bar(black,(x,level(.054)-1.14,z),(x+.236*s,level(.054)-1.14,z),.586,8)
        # Chain on forecastle and capstan.
        bar(iron,(x*.61,level(.054)+.113,z),(s*1.63,level(.125)+.112,-L*.375),.145,5)
        post(steel,s*1.632,level(.125),-L*.375,.993,.714,9)

def shipboat(x,z,y,w):
    loft(x,[(y,z,w*.483,w*3.51,w*.163,iron),(y+.686,z,w,w*3.97,w*.401,light)])
    casing(wood,x,y+.688,z,w*.841,.067,w*3.74,w*.359)
    for s in sides:
        bar(steel,(x*.84,H,z+s*w*1.31),(x,y+1.34,z+s*w*1.31),.169)
        bar(iron,(x-w*.363,y+.826,z+s*w*1.37),(x+w*.367,y+.826,z+s*w*1.37),.156)

def mast(x,z,a,h,b):
    post(steel,x,a,z,.297 if narrow else .43,h-a,8)
    for s in sides:
        bar(base,(x+s*b*.454,a,z+1.892),(x,h-4.417,z),.243)
        for y,r in ((h-2.861,b*.68),(h-6.01,b),(h-9.337,b*.867)):
            if y<a+1.58:continue
            bar(steel,(x-r*s,y,z),(x,y,z),.146)
            bar(iron,(x-r*s,y,z),(x,y+1.741,z),.046)
            bar(iron,(x-r*s,y,z),(x+.76*s,a,z+1.37),.037)
        if key in ('maya','atago','kongo','akizuki'):
            for k in range(-4,5):
                box(steel,x+k*.351,h-2.684,z-.461,.061,1.692,.052)
            for k in range(4):box(steel,x,h-1.901-k*.502,z-.461,2.81,.068,.079)

def bridge():
    x=X;z=-forward+1.36+bz/2;a=Y if carrier else H
    n={'pagoda':7,'high':4,'rebuilt':4,'stepped':4,'compact':3,'tall':3,'four':2,'three':3}.get(style,2)
    zh=(eye-a-1.18)/n
    for i in range(n):
        q=i/n
        w=bx*(1.052-.296*q)
        h=a+zh*i
        u=z+q*.31
        r=min(1.45,w*.183)
        casing(base,x,h,u,w,zh,bz,r)
        casing(steel,x,h+zh-.344,u,w+1.04,.344,bz+.813,r)
        for s in sides:
            for j in range(4):box(iron,x+s*(w*.5+.044),h+zh*.561,u+(j-1.5)*bz*.179,.11,.413,.419)
            if style in ('high','rebuilt','pagoda'):
                bar(iron,(x+s*w*.336,h,u+1),(x+s*w*.53,h+zh-.374,u+1),.252)
    casing(base,x,eye-1.312,z,bx,2.23,bz,1.13)
    casing(steel,x,eye-.992,z,bx+.94,.338,bz+.62,1.28)
    casing(light,x,eye+.846,z,bx+.63,.372,bz+.447,1.13)
    for j in range(7):box(glass,x+(j-3)*(bx-2.344)/7,eye,z-bz/2-.036,(bx-2.344)/7*.821,.914,.108)
    for s in sides:
        for j in range(5):box(glass,x+s*(bx/2+.029),eye,z+(j-2)*(bz-2.4)/5,.103,.96,.776*(bz-2.4)/5)
        rail(steel,(x+s*(bx/2+.318),eye-.69,z-bz*.31),(x+s*(bx/2+.318),eye-.69,z+bz*.31),4,.711)
    casing(base,x,eye+1.191,z,bx*.645,1.787,bz*.593,.696)
    if style=='pagoda':
        for i in range(4):
            y=eye+2.612+2.321*i;w=bx*(.59-.064*i)
            casing(base,x,y,z,w,2.35,6.177,.722)
            casing(steel,x,y+2.218,z,w+1.88,.264,7.03,.749)
    cap=eye+(12.11 if style=='pagoda' else 2.911)
    post(steel,x,cap,z,2.417,1.465,12)
    bar(steel,(x-bx*.515,cap+1.216,z),(x+bx*.515,cap+1.216,z),.63,7)
    mast(x,z+bz*.407,eye+.432,top,min(6.74,bx*.687))

def markings():
    for j in range(-21,22):
        box(0x786c59,j*D/53,Y+.013,0,.032,.022,R*.875)
    for s in sides:
        box(ivory,s*D*.318,Y+.051,0,.24,.042,R*.946)
    for j in range(-10,11):box(ivory,0,Y+.048,j*R*.044,.291,.033,R*.028)
    for q in [-.273,-.016,.274]:
        z=R*q
        box(black,0,Y+.025,z,13.726,.051,13.521)
        box(wood,0,Y+.057,z,13.341,.031,13.162)
        box(ivory,0,Y+.074,z,.293,.034,13.196)
    for j in range(-8,9):box(ivory if j%2 else red,j*.947,Y+.081,R*.478,.935,.046,7.164)
    for j in range(7):box(black,0,Y+.109,R*.136+j*3.39,D*.74,.059,.113)

def carrierbody():
    port=style=='port'
    maxw=26.78 if port else 28.31
    hang=181 if port else 194.6
    dz=1 if port else -2.861
    loft(0,[(H-.431,dz,maxw*.866,hang-5,4,base),(H+1.2,dz,maxw,hang,5,base),
      (Y-1.918,dz,maxw,hang+1,4.22,base),(Y-1.026,dz,maxw+1.87,hang+2,5,steel)])
    for a,b in [(-.5,-.385),(-.385,.352),(.352,.5)]:
        w=D*(.781 if a==-.5 else 1);u=D*(.88 if b==.5 else 1)
        for y,c in [(Y,0xb49b78),(Y-1.11,iron)]:
            face(c,(-w/2,y,R*a),(-u/2,y,R*b),(u/2,y,R*b),(w/2,y,R*a))
        for s in sides:
            face(steel,(s*w/2,Y,R*a),(s*u/2,Y,R*b),(s*u/2,Y-1.11,R*b),(s*w/2,Y-1.11,R*a))
            if abs(a)<.4 and abs(b)<.4:rail(steel,(s*D*.5,Y-1.1,R*a),(s*D*.5,Y-1.1,R*b),38)
    for s in sides:
        for t in sides:
            v=R*.5*t
            box(steel,0,Y-.537,v-t*.07,D*(.781 if t<0 else .88),1.11,.14)
            for j in range(5):
                z=t*(hang/2+3.917+j*5.084);x=s*(10-j*.671)
                bar(steel,(x*.616,H-.31,z),(x,Y-1.087,z),.827,6)
                box(base,0,Y-1.337,z,abs(2*x)+.69,.527,.576)
                if j<4:bar(steel,(x*.616,H+.732,z),(x,Y-1.181,z+t*5.084),.213)
        for i in range(14):
            z=dz+(i-6.5)*11.345
            box(iron,s*(maxw*.5+.017),Y-6.716,z,.258,5.281,8.813)
            for j in range(-1,2):box(base,s*(maxw*.5+.164),Y-6.726,z+j*2.69,.211,5.044,2.388)
            bar(steel,(s*maxw*.5,H,z+4.315),(s*D*.5,Y-1.318,z+4.315),.466)
        for z in (-76,-49,-22,22,49,76):
            casing(steel,s*D*.492,Y-3.24,z,3.829,1.241,9.81,1.161)
            casing(iron,s*D*.492,Y-1.999,z,3.541,.13,9.37,1.028)
        for z in (45,57,69):shipboat(s*(maxw*.5+.981),z,H+1.567,2.163)
    # Curved starboard side outlet offset from the small island.
    for z,size in ([(-15.16,11.507),(-2.48,4.384)] if port else [(-16.71,14.731)]):
        path=[(D*.355,Y-4.18),(D*.486,Y-3.45),(D*.602,Y-4.231),(D*.685,Y-6.306),(D*.725,Y-8.757)]
        for i,((x,y),(u,v)) in enumerate(zip(path,path[1:])):
            extrusion(iron if i==3 else base,(x,y,z),(u,v,z),3.756,size,14)
        extrusion(black,(u,v,z),(u+.156,v-.371,z),3.381,size*.91,14)
    markings()

# Fixed closed deck housings, no firing, aiming or interactive components.
def housing(z,h,r):
    post(iron,0,h,z,1.535*r,1.29,12)
    loft(0,[(h+1.14,z,2*r,2.173*r,.621,base),(h+1.26+.71*r,z,1.812*r,1.927*r,.666,steel)])
    box(steel,0,h+1.306+.71*r,z,r*1.43,.143,1.61*r)

def recovery():
    x,y,z=plane
    # Display rail height follows the separate animation's contact plane.
    casing(steel,x,H-.071,z,5.633,y-H-.366,13.994,.611)
    for s in sides:
        box(iron,x+s*1.577,y-.233,z,.237,.466,13.49)
        for j in range(-4,5):box(steel,x,y-.41,z+j*1.321,4.326,.202,.198)
    # Outboard pedestal and lattice jib. The end corresponds to the simulator
    # hook point, not a claim that an actual vessel carried this boom.
    # Offset the foot aft; the wing passes beside the mast on the narrow decks.
    u=-B*.5+1.132;v=-B*.5-8.8;foot=z+5.3
    post(base,u,H-.214,foot,1.46,3.926,12)
    casing(iron,u,H+3.271,foot,1.812,1.39,1.961,.391)
    for s in sides:
        bar(steel,(u,H+4.42,foot+.503*s),(v,H+10,z),.248)
        bar(steel,(u,H+4.42,foot+.503*s),(u+.21,H+8.983,foot),.216)
    for j in range(1,10):
        q=j/10
        box(steel,u+q*(v-u),H+4.42+5.58*q,foot+q*(z-foot),.128,.136,1.006*(1-q))
    bar(iron,(u+.21,H+8.983,foot),(v,H+10,z),.077)
    post(steel,v,H+9.829,z,.391,.266)

def uppers():
    # Squared and rounded casing changes, individual uptake silhouettes.
    span=L*(.294 if short else .343)
    casing(base,0,H-.165,-.043*L,B*.607,1.442,span,1.337)
    for z,w,h,rake in funnels:
        u=z*L;y=H+1.03;size=w*(1.41 if style not in ('single','compact') else 1.765)
        for j,(a,b) in enumerate([(0,.228),(.228,.432),(.432,.92),(.92,1)]):
            extrusion(black if j==3 else base,(0,y+a*h,u+rake*a),(0,y+b*h,u+rake*b),w,size,16)
        for a in [.415,.79]:
            extrusion(iron,(0,y+a*h,u+rake*a),(0,y+a*h+.152,u+rake*a+.03),w+.171,size+.156,16)
        for s in sides:bar(steel,(s*w*.488,y,u-.412),(s*w*.49,y+h-.285,u+rake-.421),.227,6)
    if style in ('single','compact','tall'):
        for q in [-1,1]:
            z,w,h,rake=funnels[0]
            extrusion(base,(0,H+.914,z*L+q*w*1.474),(0,H+h*.58,z*L+rake*.562),w*.882,w*.997,11)
    if style=='rebuilt':
        for s in sides:
            for z in [-37,-19,-7,9]:
                post(steel,s*B*.341,H,z,4.75,2.376,10)
                post(iron,s*B*.341,H+2.376,z,4.04,.095,10)
    if style=='pagoda':
        casing(base,0,H-.116,23,13.153,7.35,13.96,1.436)
        for s in sides:
            for z in range(-39,39,9):
                post(steel,s*10.83,H,z,3.769,2.96,10)
    aft=L*(.089 if key not in ('naka','kongo','fubuki','akizuki') else .133)
    mast(0,aft,H+.034,H+(top-H)*.645,min(B*.319,5.393))
    for s in sides:
        for i in range(1 if short else 2):
            shipboat(s*B*.377,(-.066+.097*i)*L,H+.441,min(2.46,B*.134))
    # Differences in the visible housings and raised forward deck.
    if style=='pagoda':sites=[(-.346,0),(-.258,3.33),(.17,0),(.346,0)]
    elif style=='low':sites=[(-.327,1.17),(.269,1.7),(.344,0)]
    elif style=='tall':sites=[(-.352,1.17),(-.279,2.92),(.253,1.91),(.327,0)]
    elif narrow:sites=[(-.347,1.17),(-.285,2.283),(.334,0)]
    else:sites=[(-.34,0),(-.269,2.301),(.261,2.006),(.34,0)]+([] if style=='rebuilt' else [(-.202,0)])
    for q,raiseBy in sites:
        r=4.97 if key=='kongo' else 1.839 if short else 2.071 if narrow else 2.986
        if raiseBy:post(base,0,H,L*q,1.541*r,raiseBy,12)
        housing(L*q,H+raiseBy,r)
    if plane:recovery()

for key,(L,B,W,d,R,D,Y,forward,eye,X,top,plane) in frames.items():
    F,A,bx,bz,style,funnels=shapes[key]
    carrier=key in ('akagi','kaga')
    short=B<13
    narrow=B<16
    planks=wood if key=='kongo' or carrier else 0x77594b if not short else 0x6d5c53
    base={'kongo':0x626d77,'maya':0x5d666c,'akagi':0x636e77,'abukuma':0x667077}.get(key,0x596670)
    H=Y if not carrier else (7.88 if style=='port' else 8.55)
    hull()
    if carrier:carrierbody()
    else:uppers()
    bridge()
    emit('Fleet-'+key,'fleet',key)
