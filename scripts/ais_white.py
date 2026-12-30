"""Four illustrative domestic traffic models. Coordinates in metres, bow -Z.
The silhouettes, equipment, colours and heights are estimates, not individual
vessels. No lettering, insignia, identifying numbers or armament.
"""
from pathlib import Path
from math import tau,sin,cos
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (bar,box,face,post,emit,loft,casing,
                      bit,white,mist,steel,panel,dark,rubber,red,gold,sides,v)

blue=0x1166ac
azure=0x218fd1
glazing=0x173c54
glass2=0x285e72
cream=0xf5f6ef
teal=0x567b79
slate=0x586b73
tread=0x879998
bright=0xf6fcff
orange=0xf26823
keel=0x8a3f37

def cabin(x,y,z,w,h,d,r=.22,mat=white):
    casing(mat,x,y,z,w,h,d,min(r,.32*w,.32*d))

def draw_hull():
    """Loft keel, waterline, longitudinal blue strake and the flared bow."""
    global sheer
    first=last=None
    sheer=[]
    flare=.32 if large else .385
    for p,beam,free,rake in [(-.500,.021,1+flare,1),(-.467,.339,1+.73*flare,.652),
             (-.421,.586,1+.42*flare,.36),(-.361,.801,1+.192*flare,.16),
             (-.281,.948,1+.08*flare,.035),(-.223,.99,1,0),(-.134,1,1,0),
             (.184,1,1,0),(.332,.989,1,0),(.438,.951,1,0),(.500,.88,1,-.11)]:
        z=p*L
        b=beam*B*.5
        h=free*H
        f=rake*L*.061
        wall=[(.62*b,-draft,z+f),(.88*b,-draft*.77,z+f*.923),
              (.96*b,-.185,z+f*.821),(.966*b,.105,z+f*.735),
              (.97*b,.236,z+f*.719),(.981*b,.49*h,z+f*.428),
              (.989*b,.63*h,z+f*.328),(.991*b,.673*h,z+f*.275),
              (.998*b,h-.155,z),(b,h,z)]
        paint=[keel,keel,dark,white,white,blue,azure,white,steel if large else dark]
        if last:
            for i,c in enumerate(paint):
                for s in sides:
                    face(c,*[(s*x,y,t) for x,y,t in [last[i],last[i+1],wall[i+1],wall[i]]][::s])
            for i,c,s in ((0,keel,-1),(-1,tread,1)):
                a,r,u=last[i];b,h,z=wall[i]
                face(c,*[(-a,r,u),(-b,h,z),(b,h,z),(a,r,u)][::s])
        else:first=wall
        last=wall
        sheer.append(wall[-1])
    for ring,s in [(first,-1),(last,1)]:
        for i,c in enumerate(paint):
            x,h,z=ring[i];u,y,t=ring[i+1]
            face(c,*[(-x,h,z),(x,h,z),(u,y,t),(-u,y,t)][::s])
    for s in sides:
        # Short raised bulwarks transition into open rails.
        for j in range(1,len(sheer)):
            a,h,u=sheer[j-1];b,y,t=sheer[j]
            if j<=4:
                face(cream,*[(s*a,h,u),(s*a,h+.57,u),(s*b,y+.57,t),(s*b,y,t)][::s])
                bar(slate,(s*a*.971,h+.57,u+.027),(s*b*.971,y+.57,t+.027),.079)
            else:
                guard((s*a*.982,h,u),(s*b*.982,y,t-.04),max(2,round((t-u)/3.25)),.893)
            if j>=6 and j<=9:
                for q in range(max(1,round((t-u)/5))):
                    w=(q+.5)/max(1,round((t-u)/5))
                    X=(a*(1-w)+b*w)*.994
                    Z=u*(1-w)+t*w
                    box(glazing,s*X,H*.813,Z,.018,H*.057,.414 if large else .245)
        for r in (-.185,.327,.423):
            x=.437*B if r<.38 else .403*B
            if large:bit(s*x,H,r*L)
            else:
                box(slate,s*x,H+.05,r*L,.326,.093,.512)
                for z in (r*L-.145,r*L+.145):post(dark,s*x,H+.09,z,.137,.226,6)
        # Recessed diagonal anchor pocket.
        x,y,z=sheer[3]
        for tone,f,w in [(slate,.983,.71),(dark,.992,.5)]:
            bar(tone,(s*x*f,H*.935,z+.19),(s*(x*f+.061),H*.935,z+.19),w*(1 if large else .63),8)
    # The ship model dimensions are defined by the hull itself.
    assert abs(max(abs(p[0]) for p in v)-B*.5)<.001

def guard(start,end,n,h=.92):
    x,y,z=start
    X,Y,Z=end
    for k in (h,h*.51):
        bar(mist,(x,y+k,z),(X,Y+k,Z),.049)
    for j in range(n+1):
        t=j/n
        post(steel,x+(X-x)*t,y+(Y-y)*t,z+(Z-z)*t,.047,h,4)

def foredeck():
    # Mooring winches, hatches, fairleads and gently sloping deck edge.
    sx=B*.129
    lift=H*.07
    cabin(0,H,-L*.308,B*.431,lift+.112,L*.094,mat=slate)
    for s in sides:
        z=-.324*L
        x=sx*s
        y=H+lift+.105
        bar(grip,(x,y+.169,z),(s*.101*B,H*1.14,-L*.394),.111 if large else .068)
        post(panel,x,y,z,.77 if large else .446,.31)
        post(dark,x,y+.31,z,.87 if large else .52,.12)
        post(steel,x,y+.43,z,.61 if large else .342,.215)
        bar(steel,(x,y+.075,z+.38),(x,y+.075,z+.051*L),.117)
    cabin(0,H,-L*.256,B*.29,.347,.031*L,mat=mist)
    cabin(0,H+.347,-L*.256,B*.313,.097,.034*L,mat=teal)
    post(steel,0,H*1.251,-L*.463,.089,1.76 if large else 1.11)
    post(gold,0,H*1.251+(1.76 if large else 1.11),-L*.463,.13,.125)

def floor(z,w,d,y,h,n):
    # Glazing and inset doors alternate with blank areas. Each deck has a
    # narrow shadow strip and an overhanging cap in a second paint tone.
    cabin(0,y,z,w,h,d,.61 if large else .32)
    cabin(0,y+h-.212,z,w+.171,.157,d+.146,mat=slate)
    cabin(0,y+h-.056,z,w+.437,.196,d+.529,mat=cream)
    for s in sides:
        for i in range(n):
            Z=z+d*((i+.5)/n-.5)*.919
            if i==n//2:
                box(steel,s*w*.501,y+h*.427,Z,.079,h*.788,min(.923,d/n*.698))
                box(glazing,s*(w*.5+.047),y+h*.561,Z,.028,h*.208,min(.443,d/n*.51))
            elif i%5!=4:
                box(glazing if i%3 else glass2,s*w*.501,y+h*.561,Z,.041,h*.292,min(1.21,d/n*.609))
        for i in (-1,0,1):
            box(glazing,s*.353*w*i,y+h*.536,z-s*d*.5,w*.184,h*.31,.06)
        guard((s*(w*.5+.131),y+h+.158,z-d*.456),
              (s*(w*.5+.131),y+h+.158,z+d*.456),max(3,round(d/3.2)),.793)
        if large:
            for i in (-1,1):
                X=s*(w*.5+.08)
                post(mist,X,y+.188,z+d*.398*i,.106,h-.256,6)

def bridge(z,w,d,y,h,n):
    # Raked forward panoramic glazing, solid corner posts, shaded visor,
    # sheltered wings and one central roof antenna foundation.
    r=min(w*.1,d*.17)
    loft(0,[(y,z,w*.915,d*.899,r,white),
            (y+h*.365,z,w*.969,d*.949,r,cream),
            (y+h*.426,z,w*.979,d*.96,r,slate),
            (y+h*.848,z-.107,w,d,r,glazing),
            (y+h*.921,z-.109,w+.166,d+.154,r,slate),
            (y+h,z-.12,w+.384,d+.365,r,white)])
    for s in sides:
        for j in range(n+1):
            x=(w*.5-r)*(2*j/n-1)
            bar(mist,(x*.966,y+h*.383,z+s*d*.481),(x,y+h*.889,z+s*d*.5-.106),.077)
        for j in range(4):
            t=(d*.5-r)*(2*j/3-1)
            bar(mist,(s*w*.485,y+h*.382,z+t*.962),(s*w*.501,y+h*.877,z+t-.107),.072)
        if large:
            X=s*B*.397
            box(white,X,y+.142,z,.15*B,.301,d*.768)
            box(cream,s*.461*B,y+.652,z,.281,.841,d*.696)
            box(glazing,s*.463*B,y+1.168,z,.214,.198,d*.675)
            post(panel,X,y+.292,z-.337,.209,.89)
            post(mist,X,y+1.163,z-.337,.336,.17)
        box(dark,s*w*.394,y+h+.064,z+.265,.391,.135,.728)
        post(0x1b975c if s>0 else red,s*w*.394,y+h+.135,z+.265,.167,.221,7)
    cabin(0,y+h,z+d*.17,w*.479,.336,d*.393,.185,mist)

def antenna(z,base,h,wide):
    # Open lattice with observation platforms, scanner bars and a white dome.
    for s in sides:
        x=wide*s*.218
        bar(mist,(x,base,z-.248),(x*.12,base+h*.76,z+.51),.124 if large else .083)
        bar(steel,(x,base,z+.921),(x*.125,base+h*.76,z+.515),.107 if large else .068)
        for i in range(3):
            p=i/4
            bar(steel,(x*(1-p*1.14),base+h*p,z-.236+p),
                (-x*(1-(p+.25)*1.14),base+h*(p+.25),z+.014+p),.077 if large else .046)
    post(mist,0,base,z+.481,.169 if large else .111,h)
    for k,t in enumerate((.376,.635,.843)):
        y=base+h*t
        box(slate,0,y,z+.431,wide*(1-.298*k),.11,.595)
        if k==0:
            post(steel,0,y,z-.386,.288,.547)
            box(white,0,y+.57,z-.36,wide*.599,.198,.349)
        if k==1:
            for s in sides:post(dark,s*wide*.28,y+.04,z+.489,.049,h*.181)
    post(white,0,base+h-.196,z+.481,.179,.196)
    post(gold,0,base+h,z+.481,.174,.139)

def dome(x,y,z,R):
    post(mist,x,y,z,R,.74*R)
    for h,r in ((.73,1.31),(.88,1.65),(1.21,1.492),(1.51,1.048)):
        post(white,x,y+h*R,z,r*R,(.34 if h!=1.51 else .243)*R,10)

def exhaust(x,y,z,w,d,h):
    loft(x,[(y,z,w,d,.242,steel),
            (y+h*.52,z+.303,w*.941,d*.96,.27,white),
            (y+h*.71,z+.363,w*.931,d*.926,.25,blue),
            (y+h*.851,z+.459,w*.89,d*.891,.238,mist),
            (y+h,z+.476,w*.902,d*.905,.248,dark)])
    for s in sides:
        X=x+s*w*.483
        for k in range(4):box(panel,X,y+h*.249+.146*k,z+.116,.067,.072,d*.687)
        post(black,x+s*w*.186,y+h,z+.492,w*.19,.19,8)
def rescue(x,z,y,l,crane):
    # Rigid inflatable with a pointed bow, open cockpit and twin cradles.
    for s in sides:
        X=x+s*.158*l
        box(slate,x,y+.179,z+s*l*.208,l*.357,.377,.183)
        bow=(x,y+.694,z-.488*l)
        knee=(X,y+.594,z-.263*l)
        end=(X,y+.594,z+.42*l)
        for a,b in ((bow,knee),(knee,end)):
            bar(orange,a,b,.064*l,8)
            bar(rubber,(a[0]+s*.026*l,a[1],a[2]),(b[0]+s*.026*l,b[1],b[2]),.021*l,6)
        if crane:
            bar(slate,(X,y+.377,z+.218*l),(X,y+1.461,z+.217*l),.064)
    cabin(x,y+.299,z+.037*l,.288*l,.254,.726*l,.213,panel)
    cabin(x,y+.557,z-.117*l,.161*l,.534,.106*l,.119,cream)
    box(glazing,x,y+1.123,z-.146*l,.168*l,.29,.056)
    box(black,x,y+.697,z+.401*l,.17*l,.738,.141*l)
    if crane:
        bar(mist,(x-.156*l,y+1.418,z+.219*l),(x+.156*l,y+1.418,z+.219*l),.066)
        X=x*.699
        for s in sides:
            Z=z+s*.294*l
            bar(steel,(X,y,Z),(X,y+2.04,Z),.236)
            bar(white,(X,y+2.04,Z),(x,y+2.482,Z),.248)
            bar(black,(x,y+2.479,Z),(x,y+.631,Z),.041)

def circle(z,y,r):
    for i in range(36):
        a=tau*i/36
        b=tau*(i+1)/36
        face(cream,(r*cos(a),y,z+r*sin(a)),(r*cos(b),y,z+r*sin(b)),
             ((r+.213)*cos(b),y,z+(r+.213)*sin(b)),((r+.213)*cos(a),y,z+(r+.213)*sin(a)))

def stern_deck(z,d):
    w=B*.801
    cabin(0,H+.012,z,w,.141,d,.74,teal)
    for s in sides:
        box(mist,s*(w*.5-.387),H+.165,z,.144,.022,d-1.64)
        for i in range(8):
            box(gold,s*(w*.5-.106),H+.169,z+(i-3.5)*d*.105,.138,.035,.564)
        box(mist,0,H+.165,z+s*(d*.5-.8),w-.81,.021,.145)
    circle(z,H+.173,w*.317)

def large_ship():
    if name=='coast145':
        floor(-.038*L,11.93,49,H,2.52,16)
        floor(-.096*L,10.72,28,H+2.68,2.49,9)
        floor(-.121*L,9.69,18,H+5.334,2.4,6)
        bridge(-.138*L,12.66,9.2,H+7.87,3.173,9)
        antenna(-.081*L,H+7.91,12.1,7.31)
        dome(0,H+11.331,-.121*L,.94)
        # Large aerially visible landing deck and tall enclosed boat shed.
        cabin(0,H,.168*L,13.08,5.461,15.94,.51)
        cabin(0,H+5.421,.168*L,13.538,.257,16.28,.55,mist)
        Z=.168*L+7.992
        box(panel,0,H+2.47,Z,10.795,4.931,.142)
        for i in range(10):box(steel,0,H+.22+.462*i,Z+.108,10.355,.411,.081)
        for s in sides:
            exhaust(s*4.129,H+2.546,.041*L,2.937,6.645,6.432)
            dome(s*4.48,H+5.68,.142*L,.796)
            rescue(s*6.625,-.021*L,H+2.836,7.778,True)
            box(white,s*6.45,H+2.629,-.021*L,3.241,.329,10.361)
            for dz in (-3.418,3.418):
                bar(mist,(s*5.934,H+.023,-.021*L+dz),(s*7.719,H+2.514,-.021*L+dz),.243)
            for k in range(6):
                box(slate,s*6.562,H+3.034+k*.157,.162*L,.059,.088,5.903)
        stern_deck(.353*L,L*.224)
    else:
        floor(-.063*L,9.364,32,H,2.35,10)
        floor(-.106*L,8.539,17,H+2.512,2.38,6)
        bridge(-.134*L,10.258,6.74,H+5.014,2.86,7)
        antenna(-.052*L,H+5.024,9.972,5.68)
        dome(0,H+8.201,-.125*L,.817)
        exhaust(0,H+2.51,.043*L,4.656,6.013,5.221)
        for s in sides:
            rescue(s*4.781,.149*L,H,7.419,True)
            cage=s*3.613
            post(white,cage,H+.13,.226*L,.319,2.982)
            bar(white,(cage,H+3.081,.226*L),(s*5.728,H+4.162,.204*L),.242)
            for i in range(3):
                Z=.215*L+i*.784
                bar(cream,(s*5.06,H+.665,Z),(s*6.253,H+.665,Z),.744,9)
        cabin(0,H,.153*L,3.785,1.766,7.832,.371,steel)
        for i in range(7):box(slate,0,H+1.795,.128*L+.743*i,3.052,.085,.482)
        stern_deck(.366*L,.213*L)
    for s in sides:
        for i in range(4):
            z=-.172*L+2.35*i
            box(dark,s*.416*B,H+.189,z,1.056,.297,1.487)
            bar(cream,(s*.416*B,H+.693,z-.738),(s*.416*B,H+.693,z+.738),.835,9)
            for r in (-.417,.417):box(steel,s*.416*B,H+.674,z+r,.867,.886,.057)

def short_ship():
    if name=='coast46':
        floor(-.055*L,5.814,14.863,H,2.13,6)
        bridge(-.106*L,5.733,4.647,H+2.29,2.227,5)
        antenna(.018*L,H+2.29,5.622,3.92)
        dome(0,H+4.845,-.095*L,.419)
        exhaust(0,H,.167*L,2.131,2.514,3.26)
        rescue(-1.253,.327*L,H,5.742,False)
        post(mist,1.89,H,.274*L,.362,2.815)
        bar(steel,(1.89,H+2.56,.274*L),(-.847,H+3.773,.333*L),.244)
        bar(mist,(1.89,H+1.717,.274*L),(.154,H+3.231,.309*L),.153,7)
        bar(grip,(-.847,H+3.775,.333*L),(-.847,H+1.504,.333*L),.042)
        for s in sides:
            for i in range(3):
                Z=.058*L+1.201*i
                bar(mist,(s*2.639,H+.462,Z),(s*2.639,H+.462,Z+1.091),.593,9)
    else:
        cabin(0,H,-.002*L,4.151,.811,11.641,.638)
        bridge(-.086*L,4.116,5.75,H+.806,2.183,5)
        antenna(-.058*L,H+3.026,3.863,2.554)
        cabin(0,H+.692,.094*L,3.91,1.119,4.785,.415,white)
        cabin(0,H+1.785,.094*L,4.136,.193,5.095,.393,mist)
        for s in sides:
            box(glazing,s*1.956,H+1.343,.099*L,.067,.448,3.689)
            for j in range(3):
                box(white,s*1.981,H+1.334,.045*L+1.119*j,.066,.496,.084)
            bar(steel,(s*1.773,H+.09,.204*L),(s*1.773,H+2.424,.186*L),.102)
            bar(cream,(s*1.773,H+2.424,.186*L),(s*1.773,H+2.943,-.003*L),.126)
            box(panel,s*.926,H+.498,.33*L,.95,.57,1.91)
            box(steel,s*.926,H+.802,.33*L,.979,.082,1.971)
        # Narrow side rubbing rails below the white coaming.
        for s in sides:
            for j in range(2,len(sheer)):
                x,y,z=sheer[j-1]
                a,b,c=sheer[j]
                bar(rubber,(s*x*.976,y-.205,z),(s*a*.976,b-.205,c-.051),.12,7)
        cabin(0,H+.173,.435*L,3.116,.237,.80,.117,slate)
    for s in sides:
        for i in range(2):
            post(dark,s*B*.358,H+.122,L*.399+i*.336,.157,.317)
    guard((-.394*B,H,.492*L),(.394*B,H,.492*L),5,.863)

def distant():
    """Simplified slab sides share the same sheer and blue trim at distance."""
    prev=None
    for f,w,r in [(-.5,.018,1.318),(-.395,.72,1.063),(-.222,1,1),(.296,1,1),(.5,.88,1)]:
        z=f*L
        h=r*H
        x=w*.5*B
        path=[(x*.91,-.152,z),(x*.95,h*.417,z),(x*.981,h*.7,z),(x,h,z)]
        if prev:
            for i,c in enumerate((white,blue,white)):
                for s in sides:
                    face(c,*[(s*a,b,d) for a,b,d in (prev[i],prev[i+1],path[i+1],path[i])][::s])
            X,Y,Z=prev[-1]
            face(teal,(-X,Y,Z),(-x,h,z),(x,h,z),(X,Y,Z))
        prev=path
    face(steel,(-x,-.152,z),(x,-.152,z),(x,h,z),(-x,h,z))
    top={145:7.87,105:5.014,46:2.29,30:.806}[L]
    glass={145:3.173,105:2.86,46:2.227,30:2.183}[L]
    box(cream,0,H+top*.5,-L*.05,B*.707,top,L*.324)
    box(white,0,H+top+glass*.244,-L*.123,B*.74,glass*.498,L*.104)
    box(glazing,0,H+top+glass*.665,-L*.123,B*.75,glass*.386,L*.105)
    box(mist,0,H+top+glass*.935,-L*.123,B*.785,glass*.161,L*.116)
    if L==145:box(white,0,H+2.819,L*.169,13.13,5.64,16.05)
    if L==30:box(white,0,H+.92,.103*L,3.926,1.84,4.812)
    else:
        for s in (sides if L==145 else (0,)):
            X=s*4.129
            h=8.93 if L==145 else 7.67 if L==105 else 3.235
            Z=L*(.043 if L>80 else .161)
            box(mist,X,H+h*.462,Z,B*.2,h*.924,L*.047)
            box(dark,X,H+h*.94,Z,B*.208,h*.126,L*.048)
    a=H+top+glass
    h=12.1 if L==145 else 9.972 if L==105 else 5.622 if L==46 else 3.863
    box(steel,0,a+h*.215,-L*.08,B*.038,h*.451,.316)
    box(bright,0,a+h*.321,-L*.08,B*.353,.214,.361)

black=0x172028
grip=0x233239
for name,L,B,H,draft in [
    ('coast145',145,17,5.51,5.21),
    ('coast105',105,14,4.74,4.27),
    ('coast46',46,7.5,2.77,2.03),
    ('coast30',30,5.5,1.92,1.59)]:
    large=L>80
    draw_hull()
    foredeck()
    if large:large_ship()
    else:short_ship()
    emit(name,'harbor',False)
    distant()
    emit(name+'Far','harbor','ais-white' if name=='coast30' else False)
