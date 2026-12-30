"""Two passenger terminals for the local crossing. Original visual models.
Coordinates use the end of the vehicle apron as (x,z)=(0,0), +Y up from
water level and +Z inland. Mesh dimensions and layouts are illustrative,
including the ferry interface. No bathymetry, collision or sailing geometry.
Public reference for boarding floors (2 and 3) and the island-side pay gates:
https://www.city.kagoshima.lg.jp/sakurajima-ferry/howtouse/hajimete.html
https://www.city.kagoshima.lg.jp/senpaku/spsoumu/sakurajimako-taterminal.html
https://www.city.kagoshima.lg.jp/sakurajima-ferry/gaiyo/documents/sakurajima-f80thbook.pdf
https://www.tojo-aa.co.jp/results/type/traffic/2201 (vaulted terminal roof)
Parking context, approximate designed lots rather than mapped slots:
https://www.city.kagoshima.lg.jp/sakurajima-ferry/access/noriba-akusesu.html
https://www.city.kagoshima.lg.jp/senpaku/spsoumu/sakurajimako-parking-lot.html
Source photographs have not been embedded. All detail colours are vertex paint.
"""
from pathlib import Path
from math import sin,cos,tau,pi,hypot,atan2
import sys,random
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (bar,box,face,post,emit,casing,loft,rail,bit,v,
                      white,mist,dark,steel,rubber,red,gold,sides)

stone=0xa8a697
quay=0x898a82
tide=0x536362
tile=0xd5caba
drain=0x545c5e
road=0x72787a
rub=0x23282d
trim=0x607886
bay=0x39748b
window=0x274f61
grid=0x4e6d78
chalk=0xf4f1e3
pearl=0xe8e8da
paper=0xfff7df
indigo=0x2d6784
glints=(0x467484,0x477889,0x37687c,0x2d5468,0x517783)
aqua=0x40998e
mint=0x66bbaf
iron=0x29655e
cherry=0xbc4232
moss=0x4d7546
black=rub
slate=0x526875
grip=dark
glass=window
orange=0xe56328
cream=0xebece0
alloy=0xc3d3db
Y=3.0
W=53
D=16.
R=2.
pick=random.choice

def slab(c,x,z,w,d,y):
    a,b=x-w/2,x+w/2
    f,t=z-d/2,z+d/2
    face(c,(a,y,f),(a,y,t),(b,y,t),(b,y,f))

def ribbon(c,x,z,u,t,w,y):
    ang=atan2(t-z,u-x)
    a,b=sin(ang)*w*.5,-cos(ang)*w*.5
    face(c,(x+a,y,z+b),(x-a,y,z-b),(u-a,y,t-b),(u+a,y,t+b))

def front(c,x,y,z,w,h):
    a,b=x-w/2,x+w/2
    face(c,(a,y,z),(a,y+h,z),(b,y+h,z),(b,y,z))

def wall(c,x,y,z,w,h,d):
    box(c,x,y+.5*h,z,w,h,d)

def beam(c,a,b,d=.085):
    bar(c,a,b,d)

def shade(x,z,w,d,h=3.041):
    slab(0x60696a,x+.218,z+.208,w+.46,d+.46,h)
    slab(0x525c60,x+.108,z+.118,w+.16,d+.16,h+.003)

def lamp(x,z,h=7.8,facing=1):
    wall(quay,x,Y,z,.49,.58,.46)
    post(trim,x,Y+.33,z,.146,h-.38,7)
    bar(trim,(x,Y+h-.36,z),(x+.92*facing,Y+h+.28,z),.098)
    wall(slate,x+facing,Y+h+.194,z,.77,.195,.389)
    bulbs.append((x+facing,Y+h+.152,z,.665,.085,.316))

def bollard(x,z):
    wall(slate,x,Y,z,.683,.102,1.1)
    for k in sides:
        post(rub,x,Y+.077,z+k*.256,.271,.475,8)
        post(gold,x,Y+.538,z+k*.256,.375,.098,8)

def pad(x,z,s):
    # Inner face of the side floats. Flat black facing, backing plate and bolts.
    wall(trim,x,.09,z,.21,2.63,2.028)
    for h in (.622,2.172):
        bar(rubber,(x,h,z),(x+.396*s,h,z),.85,10)
    wall(rub,x+.442*s,.154,z,.172,2.48,1.737)
    for k in sides:
        for h in (.419,1.343,2.436):
            wall(steel,x+.546*s,h,z+k*.615,.038,.078,.088)

def apron():
    # Follow the seaward corners of the existing shoreline in local space.
    # At the city berth the bridge has its own narrow landing head. Retain
    # the setback behind it, rather than extending the entire quay to Z16.
    cuts=([(-53,17.7),(-48.25,15.28),(-17,15.69),(15,15.79),(50.2,16.11),(53,19.75)]
        if island else [(-53,27.45),(-50.49,26.7),(-23,26.61),(-15.136,16),
                        (15.26,16),(23,27.03),(49.662,28.0),(53,30.07)])
    for (x,z),(u,t) in zip(cuts,cuts[1:]):
        face(quay,(x,Y,z),(x,Y,108),(u,Y,108),(u,Y,t))
        L=hypot(u-x,t-z)
        n=max(1,round(L/4.064))
        dx,dz=(u-x)/n,(t-z)/n
        for j in range(n):
            a,b=x+dx*j,z+dz*j
            def p(f,y,r=0):
                return a+dx*f+dz*n*r/L,y,b+dz*f-dx*n*r/L
            def edge(c,y,H,l,r,left=0,right=1):
                face(c,p(left,y,l),p(left,H,r),p(right,H,r),p(right,y,l))
            edge(tide,-2.65,.523,.602,.508)
            edge(0x596465,.523,2.844,.508,0)
            edge(pick((0x8f8e84,0x818682,0x94958a)),.697,2.742,.436,.094,.008,.992)
            edge(0x485459,2.523,2.702,.178,.165)
            edge(0xafb0a4,2.702,3.012,.228,.228)
            face(stone,p(0,3.012,.228),p(0,3.012,-.429),p(1,3.012,-.429),p(1,3.012,.228))
            if abs(a+dx*.5)<17:continue
            face(gold,p(.031,3.023,-.247),p(.031,3.023,-.409),p(.969,3.023,-.409),p(.969,3.023,-.247))
            if j%2==1:
                X,_,Z=p(.5,1.391,.476)
                wall(rub,X,.32,Z,1.268,2.281,.75)
                for off in (-.481,.481):
                    wall(dark,X+off,.527,Z-.411,.105,1.808,.133)
            else:
                X,_,Z=p(.5,3,-1.093)
                bollard(X,Z)
    for side in sides:
        a=cuts[0 if side<0 else -1][1]
        x=W*side
        # Solid return wall with sloping, salted toe. Tie the apron into the
        # surrounding road datum with a soft fall at the shoulders and back.
        f=33 if island else 43
        for z,t in [(a,f),(f,108)]:
            d=.514 if z==a else 2.62
            face(quay,(x,-2.4,z),(x,-2.4,t),(x,Y,t),(x,Y,z))
            face(0x626966,(x,Y,z),(x,Y,t),(x+side*d,1.75,t),(x+side*d,1.75,z))
            beam(stone,(x,2.964,z),(x,2.964,t),.181)
        wall(tide,x,-1.694,(a+f)*.5,.321,3.674,f-a)
        if not island:
            # Low sloping skirt at the acute eastern seawall corner.
            face(0x7b7e74,(x,3.0,a),(x,2.99,f),(x+side*1.56,2.19,f),(x+side*.42,2.09,a))
    for x,u in [(-53,-22),(-22,22),(22,53)]:
        face(road if x==-22 else 0x858682,(x,Y,108),(x,2.107,117.91),
             (u,2.107,117.91),(u,Y,108))
    for x in (-16.87,-12.50,-8.13,-3.76,.61,4.98,9.44):
        face(cream,(x,3.03,108),(x,2.231,117.673),(x+.126,2.231,117.673),(x+.126,3.03,108))

def coast():
    apron()
    # The two fixed piers stay clear of the approach corridor.
    for s in sides:
        z0=-24 if s>0 else -13.8
        width=4.63 if s>0 else 3.22
        x=s*(8.624+width/2)
        depth=D-z0
        center=(D+z0)*.5
        wall(tide,x,-1.9,center,width-.46,3.42,depth-.08)
        wall(quay,x,1.47,center,width-.191,1.231,depth)
        wall(stone,x,2.66,center,width,.34,depth)
        for j in range(8):
            z=z0+depth*(j+.5)/8
            slab(pick((0xb6b3a7,0xc6c4b7,0xbfc0b3)),x,z,width-.128,depth/8-.048,Y+.016)
        slab(gold,s*8.978,center,.16,depth-.44,Y+.04)
        for j in range(6 if s>0 else 5):
            z=z0+1.78+j*6.88
            pad(s*8.661,z,-s)
            bollard(s*9.305,z+1.26)
        for u in (-.185,.185):
            bar(gold,(s*8.46,.05,z0+4.14+u),(s*8.46,3.435,z0+4.14+u),.064)
            beam(gold,(s*8.46,3.434,z0+4.14+u),(s*8.937,3.434,z0+4.14+u),.059)
        for j in range(10):
            beam(gold,(s*8.46,.313*j+.191,z0+3.924),(s*8.46,.313*j+.191,z0+4.355),.052)
        rail(mist,(x+s*(width*.5-.31),Y,z0+.66),(x+s*(width*.5-.31),Y,D),12,1.021)
        for j in range(9):
            xx=s*(8.984+j*(width-.759)/8)
            wall(gold if j%2 else dark,xx,2.104,z0-.01,(width-.724)/8,.605,.072)
        lamp(x+s*(width/2-.573),z0+1.045,5.52,-s)
        lamp(x+s*(width/2-.573),11.158,6.86,-s)

def ramp():
    def level(z):return R+(Y-R)*z/D
    def lane(c,x,z,u,t,h):
        face(c,(x,level(z)+h,z),(x,level(t)+h,t),(u,level(t)+h,t),(u,level(z)+h,z))
    # Hinged, reinforced transfer platform with transverse anti-slip ribs.
    lane(0x536567,-5,0,5,D,0)
    for j in range(16):
        for k in range(4):
            x=-4.908+2.454*k
            lane(0x748383 if (j+k)%3 else 0x7a8785,x,j+.026,x+2.431,j+.986,.016)
    for x in (-4.722,-3.238,-1.622,1.622,3.238,4.722):
        lane(0x68797a,x-.181,.028,x+.181,D,.021)
    for x in (-4.741,0,4.741):
        lane(gold if x else chalk,x-.073,0,x+.073,D,.042)
    for j in range(51):
        z=.188+j*.311
        for s in sides:
            x0=1.141*s
            lane(steel,x0,z,x0+2.687*s,z+.044,.038)
    for k in range(16):
        wall(gold if k%2 else dark,-4.6875+k*.625,R-.25,.094,.625,.271,.227)
    for s in sides:
        X=4.978*s
        for x in (X,s*4.222,s*2.85):
            beam(iron,(x,R-.233,.214),(x,Y-.244,D),.44)
        # Plate girder lattice, ram housing, hinges, guide and counterweight.
        for dy in (.17,1.15):
            beam(mint,(X,R+dy,.13),(X,Y+dy,D),.159)
        for j in range(10):
            z=.142+1.55*j
            h=level(z)
            beam(aqua,(X,h+.05,z),(X,h+1.182,z),.089)
            beam(aqua,(X,h+(.219 if j%2 else 1.123),z),
                        (X,level(z+1.55)+(1.123 if j%2 else .219),z+1.55),.103)
        for z in (1.69,8.97,14.48):
            bar(steel,(X-.478,level(z)-.18,z),(X+.478,level(z)-.18,z),.357,10)
        for z in (2.05,8.48):
            x=s*6.516
            wall(tide,x,-1.858,z,2.773,4.607,2.665)
            wall(stone,x,2.667,z,2.856,.346,2.786)
            wall(iron,x,3.013,z,1.165,.499,1.363)
            wall(aqua,x,3.512,z,.742,7.267,1.034)
            for a in (-.42,.42):
                wall(mint,x+s*a,3.413,z,.111,7.565,1.264)
            for y in (4.5,7.294,10.556):
                wall(iron,x,y,z,1.036,.193,1.303)
            wall(mist,x,10.819,z,1.467,.376,1.536)
            wall(grip,x,11.177,z,.594,.123,.463)
            bulbs.append((x,11.357,z,.226,.234,.212))
            bar(steel,(s*5.649,10.314,z),(s*5.27,level(z)+.421,z),.126,7)
            bar(iron,(s*5.649,10.314,z),(s*5.482,6.711,z),.287,9)
            beam(aqua,(s*6.53,10.485,z),(s*5.202,10.485,z),.34)
        z=2.05
        for y in (7.427,10.441):beam(mint,(s*6.523,y,z),(s*6.523,y,8.48),.294)
        for k in range(3):
            beam(aqua,(s*6.52,7.52+2.838*(k%2),2.05+k*2.14),
                      (s*6.52,10.358-2.838*(k%2),4.19+k*2.14),.228)
        # Side service deck and railing.
        wall(iron,s*7.827,2.661,8.89,1.862,.34,14.216)
        rail(mist,(s*8.159,Y,1.116),(s*8.159,Y,15.99),7,1.05)
        for z in (2.096,8.475):
            wall(grip,s*6.584,4.689,z-.774,.603,1.18,.273)
            for j in range(3):bar([0xb6311f,0xf5af31,0x69b666][j],(s*6.584,5.632-j*.346,z-.911),
                                    (s*6.584,5.632-j*.346,z-.984),.267,9)

def gallery(x,z,t,b,e,span,col,pillars=True):
    # Sheltered passenger gangway, raised clear of the vehicle boarding deck.
    n=max(2,round((t-z)/3.34))
    step=(t-z)/n
    def y(j):return b+(e-b)*j/n
    a=x-span*.5
    r=x+span*.5
    face(tile,(a,b,z),(a,e,t),(r,e,t),(r,b,z))
    for j in range(n):
        p=z+step*j
        h,g=y(j),y(j+1)
        beam(col,(a,h-.216,p),(r,h-.216,p),.328)
        for s in sides:
            X=x+s*span*.48
            beam(col,(X,h-.146,p),(X,g-.146,p+step),.303)
            beam(col,(X,h,p),(X,h+2.652,p),.171)
            beam(col,(X,h+2.674,p),(X,g+2.674,p+step),.231)
            beam(col,(X,h+.189+(j%2)*2.261,p),(X,g+.189+(1-j%2)*2.261,p+step),.141)
            for dy in (.347,.763,1.062):
                beam(alloy,(X-s*.104,h+dy,p),(X-s*.104,g+dy,p+step),.051)
            cover=[(X+s*.25,h+2.764,p),(X+s*.25,g+2.764,p+step),
                   (x,g+3.031,p+step),(x,h+3.031,p)]
            face(mist if j%2 else pearl,*cover[::-s])
            if pillars and not j%3:
                X=x+s*span*.365
                wall(quay,X,Y,p,.398,h-Y-.11,.408)
                wall(stone,X,Y,p,.734,.366,.734)
                beam(stone,(X,h-.981,p),(X,g-.249,p+1.064),.262)
        if not j%2:bulbs.append((x,h+2.733,p+.35,1.261,.094,.236))
    for s in sides:beam(col,(x+s*.48*span,e,t),(x+s*.48*span,e+2.652,t),.173)

def passenger():
    col=0x377f88 if island else cherry
    base=7.05
    end=11.11 if island else 8.667
    gallery(11.129,-14.662,37.628,base,end,3.717,col)
    wall(trim,10.169,base-.317,-15.736,4.301,.337,2.281)
    wall(mist,8.572,base-.316,-15.736,1.185,.352,2.487)
    for j in range(5):slab(slate,8.181+j*.387,-15.734,.063,2.307,base+.04)
    for s in sides:
        z=-15.736+1.174*s
        wall(col,10.253,base+2.405,z,4.315,.212,.118)
        for y in (.206,1.02):
            beam(mist,(7.997,base+y,z),(10.018,base+y,z),.053)
        for x in (8.081,9.913,12.21):post(col,x,base,z,.117,2.529,6)
    wall(mist,10.211,base+2.62,-15.736,4.384,.156,2.643)
    wall(col,12.194,base,-15.736,.116,1.043,2.28)
    for z in (-10.4,4.224,14.127):
        X=12.992
        wall(col,X,3.012,z,.172,6.056,.183)
        wall(col,X,9.068,z,1.046,.083,.178)
        bulbs.append((X+.43,8.972,z,.345,.12,.223))

def car(x,z,tone,van=False):
    shade(x,z,1.954,4.613,3.042)
    if van:
        wall(tone,x,Y+.268,z,1.957,.883,4.812)
        wall(glass,x,Y+1.124,z+.142,1.912,.724,4.305)
        wall(tone,x,Y+1.809,z+.142,1.992,.14,4.433)
    else:
        wall(tone,x,Y+.278,z,1.87,.622,4.416)
        a=z-1.428
        b=z+1.753
        loft(x,[(Y+.891,z+.164,1.768,3.181,.143,glass),(Y+1.51,z+.358,1.467,2.154,.155,glass)])
        wall(tone,x,Y+1.504,z+.358,1.536,.075,2.197)
    f=z-(2.427 if van else 2.225)
    wall(rubber,x,3.394,f,1.639,.236,.065)
    for s in sides:
        for q in (-1.38,1.362):
            X=x+.873*s
            bar(rub,(X-.128,3.362,z+q),(X+.128,3.362,z+q),.584,7)
            bar(steel,(X+.126*s,3.362,z+q),(X+.152*s,3.362,z+q),.327,7)
        wall(paper,x+.694*s,3.648,f,.339,.108,.054)
        wall(red,x+.711*s,3.648,2*z-f,.25,.099,.042)
        wall(tone,x+s*(.968 if van else .812),3.899,z+.142,.075,.943 if van else .624,.102)

def bus(x,z):
    shade(x,z,2.5,10.611)
    wall(cream,x,3.352,z,2.42,2.857,10.561)
    wall(indigo,x,3.859,z,2.465,.33,10.621)
    wall(window,x,4.443,z,2.456,1.389,10.619)
    wall(chalk,x,6.168,z,2.427,.118,10.567)
    wall(steel,x,6.29,z+1.179,1.598,.249,4.429)
    wall(dark,x,3.508,z-5.339,2.198,.237,.141)
    for s in sides:
        for i in range(6):wall(trim,x+s*1.244,4.388,z-3.811+1.451*i,.049,1.484,.111)
        for u in (-3.06,3.36):
            bar(black,(x+1.016*s,3.524,z+u),(x+1.312*s,3.524,z+u),.983,10)
            bar(steel,(x+1.301*s,3.524,z+u),(x+1.341*s,3.524,z+u),.634,8)
        wall(paper,x+s*.865,3.897,z-5.344,.367,.173,.115)

def gate():
    # Ticket collection is on the island only; the city side has a lane canopy.
    z=83 if island else 76
    for i in range(6):
        x=-16.87+4.37*i
        wall(stone,x,3.048,z,.903,.233,8.625)
        for t in sides:
            wall(gold,x,3.29,z+t*3.978,.611,.799,.417)
            wall(trim,x,3.245,z+t*2.598,.258,4.289,.237)
        if island:
            wall(0xddcfb7,x,3.236,z,1.154,1.11,3.898)
            wall(window,x,4.318,z,1.193,1.256,3.905)
            for h in (-1.764,-.315,1.386):wall(slate,x,4.343,z+h,1.239,1.234,.082)
            wall(mist,x,5.553,z,1.437,.204,4.316)
            if i<5:
                wall(red,x+.541,3.344,z-2.659,.385,.834,.389)
                beam(chalk,(x+.541,4.089,z-2.658),(x+3.837,4.165,z-2.657),.101)
                for k in range(4):wall(red,x+.851+k*.798,4.05+k*.02,z-2.658,.274,.124,.125)
        if i<5:
            wall(grip,x+2.18,6.868,z-4.349,1.319,.76,.312)
            bulbs.append((x+2.18,7.243,z-4.551,.316,.284,.115))
    x=-5.944
    wall(trim,x,7.479,z,23.821,.27,8.323)
    wall(0xd9dfd8,x,7.746,z,24.071,.339,8.539)
    wall(cherry if island else aqua,x,7.575,z-4.312,23.939,.391,.153)
    for j in range(12):slab(mist,x-10.976+j*2,z,.053,8.514,8.107)

def traffic():
    # Split inbound, boarding and disembarkation lanes. Taper at the steel lip.
    slab(road,0,68,43.99,79.976,Y+.021)
    face(road,(-14.311,3.021,16.023),(-21.995,3.021,28.013),
              (21.995,3.021,28.013),(14.311,3.021,16.023))
    # Darker weathered contact strips under the terminal concourse.
    if not island:
        slab(0x5a6467,1.58,44.119,36.634,21.098,3.022)
    else:
        slab(0x5d6666,6.33,49.13,20.202,23.71,3.022)
    for i in range(6):
        x=-16.87+i*4.37
        ribbon(chalk,x,35,-4.932+1.971*i,16.1,.138,3.029)
        for j in range(5):
            slab(chalk,x,41.312+j*14.21,.121,12.599,3.032)
        if i==1:slab(gold,x-.234,70.332,.168,72.08,3.032)
    for i in range(2):
        x=5.074+4.37*i
        ribbon(chalk,x,35,3.244+1.657*i,16.388,.149,3.039)
        slab(chalk,x,70,.155,69.934,3.039)
    for i in range(6):
        x=-14.685+i*4.37
        zn=34.128+1.813*(i%3)
        slab(chalk,x,zn,3.985,.288,3.037)
        slab(chalk,x,zn-2.153,.193,2.193,3.041)
        for s in sides:ribbon(chalk,x,zn-3.246,x+s*.559,zn-2.593,.189,3.037)
    for j in range(19):slab(chalk,-17.199+j*1.374,65.335,.639,4.218,3.041)
    for i in range(4):
        for j in range((4,3,2,3)[i]):
            car(-14.685+i*4.37,39.09+j*6.21+i%2,
                pick((0xd7d9d3,0xc3ced4,0x909da2,0xd16a49,0x576887,0x346e85,0xe0dece,0x8da681)),(i+j)%4==0)
    bus(-14.685,93.657)
    gate()
    for i in range(7):
        x=-19.062
        z=23.21+i*2.426
        post(orange,x,3.04,z,.26,.52,6)
        post(white,x,3.328,z,.277,.113,6)
    for x in (-16.59,15.173):
        for z in (20.5,68.572,94.815):lamp(x,z,8.672,1 if x<0 else -1)

def curtain(x,z,y,w,h,d,n,steps):
    # Recessed facade, deep eaves, vertical sunshade blades and alternating
    # glazing. Preserve uninterrupted glass between the structural columns.
    f=z-d*.5
    wall(paper,x,y,z,w-.362,h,d-.572)
    for s in sides:
        wall(grid,x+s*(w/2-.114),y+.364,z,.132,h-.812,d-.596)
        wall(slate,x,y+.352,z+s*(d/2-.152),w-.24,h-.657,.178)
        for j in range(steps):
            Z=z-d*.5+(j+.5)*d/steps
            wall(pick(glints),x+s*(w/2-.059),y+.528,Z,.128,h-.995,d/steps-.143)
            if j%3==0:
                wall(chalk,x+s*(w/2+.122),y+.098,Z-d/steps*.5,.374,h-.168,.138)
    for j in range(n):
        X=x-w/2+(j+.5)*w/n
        c=pick(glints)
        front(c,X,y+.54,f-.036,w/n-.148,h-1.171)
        front(window,X,y+.588,f-.053,w/n-.189,.335)
        front(0x739399,X,y+h-.864,f-.043,w/n-.184,.165)
        front(0x517e8b,X,y+.585+h*.252,f-.068,w/n-.186,.132)
        if not j%4:
            wall(mist,X-w/n*.5,y+.232,f-.321,.206,h-.392,.682)
        if j%5==1:
            bulbs.append((X,y+h-.913,f-.094,w/n-.38,.112,.057))
    wall(chalk,x,y-.16,z,w+.907,.566,d+1.03)
    wall(slate,x,y+h-.629,z,w+.814,.211,d+.862)
    wall(pearl,x,y+h-.432,z,w+1.643,.431,d+1.673)
    wall(mist,x,y+.379,f-.127,w+.374,.152,.518)
    wall(slate,x,y+.382+h*.282,f-.133,w+.044,.072,.194)
    for j in range(n+1):
        X=x-w*.5+j*w/n
        wall(steel,X,y+.425,f-.079,.069,h-.984,.152)

def roof_arc(x,z,w,d,y,h,tone):
    # Ribbed barrel roof with discrete fascia shadow and raised seams.
    n=14
    def p(j):return x+w*(j/n-.5),y+h*(1-(2*j/n-1)**2)
    a,b=z-.5*d,z+.5*d
    for j in range(n):
        t,r=p(j)
        u,q=p(j+1)
        face(tone if j%4 else 0xd2dcdf,(t,r,a),(t,r,b),(u,q,b),(u,q,a))
        beam(mist,(t,r+.022,a),(t,r+.022,b),.069)
        for f in (a,b):
            beam(pearl,(t,r-.109,f),(u,q-.109,f),.273)
            beam(slate,(t,r-.406,f),(u,q-.406,f),.283)
            if j not in (0,n-1):
                face(0x6b8a91,(t,y-.071,f),(t,r-.258,f),(u,q-.258,f),(u,y-.071,f))
        if not j%2:beam(pearl,(t,y-.03,a-.024),(t,r-.057,a-.024),.116)

def stairs(x,z,h,run,side=1):
    # Accessible stair flight and a glazed lift tower at the landward end.
    n=max(8,int(h/.22))
    for i in range(n):
        y=Y+h*i/n
        t=z+run*((i+.5)/n)
        wall(stone,x,y,t,3.112,h/n,abs(run)/n+.017)
        slab(chalk,x,t-run*.442/n,3.064,.074,y+h/n+.022)
    for s in sides:
        X=x+s*1.585
        beam(slate,(X,Y,z),(X,Y+h,z+run),.27)
        rail(mist,(X,Y,z),(X,Y+h,z+run),9,.96)
    wall(pearl,x+side*3.685,Y,z+run-1.46,3.556,h+3.363,4.316)
    for j in range(4):
        front(window,x+side*3.685,Y+.37+j*(h+2.679)/4,z+run-3.646,2.671,(h+2.679)/4-.131)
    wall(slate,x+side*3.685,Y+h+3.179,z+run-1.46,4.064,.286,4.624)

def station():
    if island:
        x,z=20,49
        y=11.11
        # The ferry side has a passenger hall over the bus-level floor,
        # a recessed middle storey, long shade blades and an outside terrace.
        wall(stone,30.01,Y,49,26.624,7.869,22.19)
        curtain(30.21,49,3.221,27.195,3.657,22.98,14,9)
        curtain(30.21,49,6.878,27.195,3.927,22.98,14,9)
        curtain(x,z,y,48,4.379,24,24,9)
        for X in (.537,7.355,15.862):
            for Z in (38.881,49.348,59.561):
                wall(stone,X,Y,Z,.742,y-Y-.155,1.054)
                wall(quay,X,Y,Z,1.012,.727,1.348)
                beam(mist,(X,y-2.227,Z),(X+2.218,y-.329,Z),.493)
        wall(trim,x,10.515,z,48.338,.442,24.073)
        wall(mist,x,15.438,z,49.819,.334,25.864)
        wall(0x8e9b9b,x,15.769,z,48.6,.027,24.428)
        # Vary the metal roofing with standing seams, skylight cowls, rim
        # flashing and duct runs. None of these are surveyed installations.
        for i in range(15):
            X=-2.34+i*3.2
            slab((0x969e9c,0xa7b2b3,0x98a8aa,0xa0aeb0)[i%4],X,z,3.11,23.96,15.814)
            wall(steel,X+1.58,15.805,z,.075,.101,23.84)
        for s in sides:
            wall(pearl,x+s*24.429,15.802,z,.235,.411,24.62)
            wall(pearl,x,15.802,z+s*12.191,48.72,.411,.223)
        for j in range(4):
            X=5.17+j*4.271
            wall(trim,X,15.817,42.265,3.58,.366,2.315)
            wall(0x627f89,X,16.182,42.26,3.393,.091,2.076)
            wall(mist,X,16.252,42.26,.123,.094,2.163)
        wall(slate,16.251,15.829,54.464,15.72,.487,.666)
        wall(steel,16.251,16.302,54.464,15.947,.143,.731)
        wall(chalk,29.117,15.821,50.223,9.583,2.006,6.25)
        wall(slate,29.117,17.783,50.223,9.962,.235,6.679)
        for k in range(6):
            X=9.21+2.274*k
            wall(steel,X,15.8,53.11,1.785,1.026,2.041)
            post(grid,X,16.81,53.11,1.118,.084,8)
        wall(pearl,27.447,10.764,33.712,29.028,.322,6.983)
        rail(slate,(13.116,11.091,30.412),(41.698,11.091,30.412),14,1.029)
        for X in (17.497,24.072,31.391,39.874):
            wall(mist,X,Y,31.981,.413,7.837,.675)
            beam(steel,(X,9.158,31.981),(X,10.615,30.441),.246)
        for k in range(15):
            X=15.87+1.836*k
            wall(0xc2a378,X,11.175,36.111,.111,3.651,1.331)
        wall(paper,30.118,6.682,35.391,28.556,.283,4.923)
        # Outdoor slope with landings. Surface only, no route interaction.
        for x0,z0,z1,a,b in [(45.881,84.664,49.5,3.071,7.012),(49.22,49.5,84.664,7.012,11.11)]:
            face(tile,(x0-1.589,a,z0),(x0-1.589,b,z1),(x0+1.589,b,z1),(x0+1.589,a,z0))
            for s in sides:
                X=x0+s*1.431
                rail(steel,(X,a,z0),(X,b,z1),12,.97)
                beam(quay,(X,a-.163,z0),(X,b-.163,z1),.352)
            for j in range(1,6):
                wall(stone,x0,Y,z0+(z1-z0)*j/6,.586,a+(b-a)*j/6-Y,1.006)
        wall(stone,47.546,6.631,48.321,6.521,.381,2.624)
        gallery(42.451,59.672,84.827,11.11,11.11,3.316,steel)
        wall(pearl,45.914,10.772,85.988,9.725,.341,2.708)
        stairs(19.099,77.0,8.11,-16.344)
    else:
        x,z=9,44
        y=8.667
        # White wave roofs and red diagonal supports above the vehicle lanes.
        for X in (-16.87,-8.13,.559,9.131,17.82,25.55,32.46):
            for Z in (34.781,44.532,53.77):
                wall(quay,X,Y,Z,.737,1.021,1.089)
                wall(cream,X,4.012,Z,.628,y-4.174,.917)
                for dx in sides:
                    beam(cherry,(X,6.206,Z),(X+dx*1.597,8.222,Z),.252)
        wall(trim,x,8.066,z,52.698,.414,22.124)
        curtain(x,z,y,52,4.518,22,27,11)
        for j in range(3):
            X=x+(j-1)*17.929
            roof_arc(X,z,17.989,25.756,13.624,2.522,0xe1e8e7)
            for s in sides:
                beam(cherry,(X,12.823,32.398),(X+s*6.366,9.163,32.398),.226)
                beam(white,(X+s*8.806,8.462,32.153),(X+s*8.806,13.759,32.153),.224)
        curtain(26.311,44,3.131,14.098,4.883,20.267,6,8)
        wall(pearl,25.894,7.045,31.917,14.928,.248,5.173)
        stairs(35.298,31.069,5.667,11.012)
        gallery(-15.466,53.432,71.231,y,y,3.023,cherry,False)
        for Z in (58.832,66.652,71.0):
            wall(stone,-16.87,Y,Z,.511,y-Y-.302,.541)
            wall(chalk,-15.466,y-.363,Z,3.288,.224,.488)
        wall(pearl,-16.816,y-.297,71.417,5.933,.29,2.591)
        stairs(-19.72,60.405,5.667,11.012,-1)

def block(x,z,w,d,n,tone):
    h=3.086*n
    f=z-d/2
    shade(x,z,w,d)
    wall(tone,x,Y,z,w,h,d)
    wall(slate,x,Y+h,z,w+.212,.12,d+.144)
    wall(pearl,x,Y+h+.1,z,w+.328,.231,d+.545)
    slab(0x898e8a,x,z,w-.713,d-.63,Y+h+.334)
    for k in range(1,7):
        wall(mist,x+w*(k/7-.5),Y+h+.336,z,.11,.095,d-.76)
    wall(tone,x+w*.218,Y+h+.297,z+2.311,4.032,2.153,5.125)
    for k in range(3):
        X=x-w*.29+k*2.044
        wall(mist,X,Y+h+.301,z-2.233,1.766,.823,1.994)
        post(trim,X,Y+h+1.121,z-2.233,1.255,.112,9)
    count=int(w//2.925)
    for j in range(n):
        y=Y+3.086*j
        wall(stone,x,y+2.723,z,w+.157,.281,d+.173)
        for k in range(count):
            X=x-w/2+(k+.5)*w/count
            front(pick(glints),X,y+.822,f-.046,w/count-.579,1.565)
            front(slate,X,y+.941,f-.085,w/count-.596,.162)
            front(steel,X,y+.823,f-.101,.088,1.538)
            if j%2 and k%4==1:bulbs.append((X,y+2.21,f-.132,w/count-.738,.11,.053))
        for s in sides:
            wall(window,x+s*w*.5,y+.924,z,.073,1.385,d-3.262)
            for k in range(4):
                wall(tone,x+s*w*.5,y+.839,z+.186*d*(k-1.5),.11,1.496,1.139)
        if j and not island:
            wall(pearl,x,y,f-.67,w-.936,.22,1.445)
            wall(0x9baead,x,y+.181,f-1.331,w-.936,.734,.11)
            beam(chalk,(x-w*.5+.414,y+1.011,f-1.332),(x+w*.5-.414,y+1.011,f-1.332),.09)
    wall(slate,x,Y+2.854,f-.975,w+.441,.285,2.438)
    wall(aqua if island else cream,x,Y+2.719,f-2.125,w+.493,.433,.18)
    for s in sides:wall(stone,x+s*w*.364,Y,f-1.442,.272,2.854,.269)
    wall(trim,x,Y,f-.138,3.222,2.643,.331)
    for s in sides:front(glints[0],x+s*.72,Y+.194,f-.341,1.382,2.223)

def palm(x,z,h):
    slab(0x597244,x,z,3.44,3.116,3.038)
    a,b=x+.24,z+.15
    bar(0x8d795e,(x,3.02,z),(a,h+3,b),.436,7)
    for i in range(13):
        v=tau*i/13
        r=random.uniform(2.144,3.233)
        h0=random.uniform(.23,1.36)
        dx,dz=cos(v),sin(v)
        center=(a+dx*r*.51,3+h+h0,b+dz*r*.51)
        start=(a,3+h,b)
        end=(a+dx*r,3+h+h0-r*.518,b+dz*r)
        for s in sides:
            edge=(center[0]+s*dz*.426,center[1]-.279,center[2]-s*dx*.426)
            c=pick((0x678650,0x487644,0x40653d,0x657f4a,0x849e52))
            for p in [(start,center,edge),(center,end,edge)]:
                tri=p if s>0 else p[::-1]
                face(c,*tri)
                face(moss,*tri[::-1])


def crown(x,y,z,r,h):
    # Irregular, interlocking crowns with shaded lower foliage.
    base=random.randrange(3)
    p=()
    phase=random.random()*6.283
    for j,(height,radius) in enumerate(((0,.58),(.39,1),(.77,.819),(1,.19))):
        ring=[]
        for i in range(6):
            a=phase+(i+.26*j)*tau/6
            d=random.uniform(.82,1.154)*r*radius
            ring.append((x+cos(a)*d,y+h*(height+random.uniform(-.07,.07)),z+sin(a)*d))
        if p:
            palette=((0x295139,0x354e2e,0x364d32,0x3f5c3d),
                     (0x476937,0x457143,0x496339,0x507044),
                     (0x63834c,0x5a7a3e,0x678644,0x5c7643))[j-1]
            for i in range(6):
                face(palette[(base+random.randint(0,2))%4],p[i-1],ring[i-1],ring[i],p[i])
        else:face(0x28442a,*ring)
        p=ring
    face(0x78934b,*reversed(p))

def garden(x,z,w,d,n,y=3.029,lush=False):
    # Curb, inset bed and soil under a continuous hedge. Lower boughs and
    # foliage shadows hide the roots where these meet the terrain.
    wall(stone,x,y-.343,z,w,.503,d)
    slab(pick((0x658143,0x66753e,0x71834a,0x627744)),x,z,w-.311,d-.311,y+.176)
    short=min(w,d)
    m=round(max(w,d)/min(3.25,short))
    for j in range(m):
        t=(j+.5)/m-.5
        X,Z=(x+w*t,z) if w>d else (x,z+d*t)
        r=min(1.504,short*.418)*random.uniform(.77,1.177)
        if j%3==1:continue
        crown(X,y+.112,Z,r,r*.714)
    for j in range(n):
        t=(j+.51)/n-.5
        X,Z=(x+w*t,z) if w>d else (x,z+d*t)
        h=random.uniform(4.361,7.281)
        slab(0x475932,X,Z,short*.768,short*.768,y+.19)
        bar(0x6d5943,(X,y,Z),(X+.138,y+h*.623,Z),.31,6)
        for k in range(3 if lush else 2):
            a=k*2.1+random.uniform(-.38,.38)
            r=h*(.238 if k else .099)
            X1,Z1=X+cos(a)*r,Z+sin(a)*r
            bar(0x705944,(X,y+1.773,Z),(X1,y+h*.697,Z1),.129)
            crown(X1,y+h*(.412 if k else .511),Z1,h*random.uniform(.248,.408),h*(.448 if k else .585))

def lot(x,z,n,rows,y=2.174):
    # Adjacent parking and service yards are estimates. Simplified parked
    # vehicles only, no brands, signs, registration or navigation geometry.
    span=n*2.691
    w=span+2.164
    d=rows*12.778
    wall(0x787d79,x,y-.291,z,w,.276,d)
    for side in sides:
        wall(stone,x+side*(w*.5-.32),y-.061,z,.341,.251,d)
        for k in range(rows):
            slab(drain,x+side*(w*.5-.75),z+(k+.5-rows*.5)*12.778,.397,.88,y+.023)
    for j in range(rows):
        Z=z+(j-(rows-1)/2)*12.778
        # Resurfaced lane patches, wear from wheels, short yield markings.
        if j:
            slab(0x6f7576 if j%2 else 0x777a78,x,Z-6.39,span,6.66,y+.006)
            for k in range(2):
                for s in sides:
                    slab(0x656d6c,x,Z-4.751-k*3.27+s*.786,span*.81,.22,y+.017)
            for k in range(0,n,2):
                slab(0xe1d6b4,x+(k+.69)*2.691-span*.5,Z-6.39,2.13,.101,y+.02)
        slab(0x636b6b if j%2 else 0x6c706e,x,Z,span,5.721,y+.001)
        for i in range(n+1):
            X=x+(i-n*.5)*2.691
            slab(0xd6cec3,X,Z,.118,5.397,y+.027)
            if i==n:continue
            X+=1.3455
            if j==0 and i<2 and island:
                slab(0x5d858d,X,Z,2.433,5.093,y+.008)
            if random.random()<.42:continue
            slab(0x454d50,X,Z,2.119,4.779,y+.038)
            c=pick((0x99abb4,0xe2e3da,0x435b69,0x9da6a3,0xbc695b,0xddd9c6,0x436589,0x91908c))
            wall(rub,X,y+.044,Z,1.71,.282,3.386)
            wall(c,X,y+.287,Z,1.855,.683,4.422)
            wall(0x3e555e,X,y+.949,Z+.096,1.592,.543,2.711)
            wall(c,X,y+1.483,Z+.096,1.611,.115,2.718)
        slab(chalk,x,Z+2.622,span,.112,y+.024)

def shed(x,z,w,d,h):
    # Pitched-roof service shed, raised ribs, dark roller shutters and eaves.
    f=z-.5*d
    shade(x,z,w,d)
    wall(0xb3b5a9,x,Y,z,w,h,d)
    wall(quay,x,Y,z,w+.124,.746,d+.087)
    H=Y+h
    for s in sides:
        a=x+(w*.5+.57)*s
        panel=[(x,H+1.77,f-.81),(x,H+1.77,f+d+.81),(a,H,f+d+.81),(a,H,f-.81)]
        face(trim,*panel[::s])
        for k in range(12):
            Z=f-.757+k*(d+1.508)/11
            beam(steel,(x,H+1.784,Z),(a,H+.025,Z),.086)
        beam(cream,(a,H-.041,f-.823),(a,H-.041,f+d+.819),.234)
        wall(steel,x+s*w*.5,H-1.912,z,.151,1.096,d*.91)
        for j in range(9):
            X=x+s*(.097+w*.5)
            wall(trim,X,H-1.892,z-d*(j/10-.4),.089,1.041,d*.076)
    face(mist,(x-w/2,H,f),(x,H+1.731,f),(x+w/2,H,f))
    for j in range(3):
        X=x+w*(j-1)*.318
        front(0x46545c,X,3.082,f-.066,w*.276,4.297)
        for k in range(11):
            front(0x889695 if k%2 else 0x84918e,X,3.099+k*.364,f-.088,w*.257,.331)
        wall(pearl,X,7.444,f-.518,w*.309,.237,1.506)
        bulbs.append((X,7.368,f-.939,1.428,.097,.178))

def connect(s,z,offset,w):
    # Transition to adjoining GSI road ends at a lower elevation.
    a,b=47*s,(61 if island else 64)*s
    def span(y0,y1,t,u,c):
        vertices=[(a,y0,z+t),(b,y1,offset+t),(b,y1,offset+u),(a,y0,z+u)]
        face(c,*vertices[::-s])
    span(3.044,2.284,-w/2,w/2,0x686f70)
    for t in (-w*.46,0,w*.46):span(3.068,2.311,t,t+.117,cream)

def aquarium():
    # Simplified GSI building outline, local east/south frame.
    # All roof heights, curves, glazing and entrance details are estimates.
    # The large overhanging roof was conceived as a swimming ray.
    # https://www.taisei.co.jp/corp/ayumi/pdf/150th_light.pdf#page=366
    # https://ioworld.jp/aqua/wp-content/uploads/2025/02/leaflet.jp_.2025.pdf
    # https://www.pref.kagoshima.jp/ah15/documents/96688_20220211170320-1.pdf#page=6
    # Geography: GSI optimal_bvmap-v1, BldA. Artwork is original.
    start=len(v)
    first_bulb=len(bulbs)
    points=[(-14,-18),(-15,-13),(-12,-8),(-7,-6),(-8,1),(-40,2),(-47,9),(-46,20),
            (-62,23),(-62,30),(-46,32),(-46,41),(-5,39),(-5,35),(4,42),(9,40),
            (12,35),(13,39),(39,39),(38,17),(61,17),(59,-43),(-9,-41),(-14,-31),(-8,-21)]
    fog=0xb1bdbe
    sand=0xcacbc2
    silver=0xdce1df
    for i,(x,z) in enumerate(points):
        u,t=points[i-1]
        face(0x706f69,(u,1.48,t),(u,3.36,t),(x,3.36,z),(x,1.48,z))
        face(sand,(u,3.36,t),(u,7.754,t),(x,7.754,z),(x,3.36,z))
        beam(steel,(u,7.432,t),(x,7.432,z),.323)
        if i in (22,23,24):continue
        k=max(1,int(hypot(u-x,t-z)/2.796))
        for j in range(k):
            p=(u+(x-u)*(j+.04)/k,t+(z-t)*(j+.04)/k)
            q=(u+(x-u)*(j+.96)/k,t+(z-t)*(j+.96)/k)
            beam(pick(glints),(p[0],5.257,p[1]),(q[0],5.257,q[1]),.354)
            if not j%3:beam(chalk,(p[0],3.124,p[1]),(p[0],7.535,p[1]),.25)
    face(fog,*[(x,7.754,z) for x,z in points])
    # Stepped west wing with glazed entrance platform and awning.
    curtain(-25.182,21.674,7.811,38.754,5.207,34.262,14,9)
    wall(trim,-51.037,8.018,26.47,22.178,.268,9.611)
    for X in (-60,-55,-50):
        for z in (22.138,30.785):
            post(silver,X,2.101,z,.385,5.961,7)
    wall(fog,-25.397,13.053,20.168,35.74,.337,32.619)
    for j in range(5):
        X=-35.68+j*3.278
        wall(steel,X,13.391,27.136,2.887,1.712,5.77)
        for z in (25.701,28.454):post(trim,X,15.114,z,1.963,.237,9)
    wall(chalk,16.84,7.628,29.71,39.634,1.746,17.98)
    wall(fog,16.84,9.351,29.71,39.62,.291,17.942)
    for j in range(16):
        X=-1.9+j*2.482
        front(pick(glints),X,7.713,38.631,2.285,1.174)
    # Main exhibition hall, tapered sweep from a high point above the
    # observation gallery into the lower side eaves. Curved standing seams.
    wall(0xc7cfcd,24.826,7.679,-11.752,66.723,4.167,56.18)
    peak=26.195
    def r(f,t):
        # f +/-1 at east/west eaves, t north to south
        return (24.814+f*(35.992-.729*t),11.991+(peak-11.991)*(1-abs(f))**1.416
                +1.111*sin(pi*t)-.657*cos(t*pi)*f,-41.882+61.36*t+(2*t-1)*3.513*(1-f*f))
    for j in range(28):
        f=j/14-1
        g=(j+1)/14-1
        for k in range(7):
            t=k/7
            s=(k+1)/7
            a,b,c,d=r(f,t),r(f,s),r(g,s),r(g,t)
            face((0xd4ddda,0xced8d8,0xdde3df,0xd1d9d8)[j%4],a,b,c,d)
            beam(silver,a,b,.125)
            if j in (0,27):
                p,q=(a,b) if not j else (d,c)
                beam(pearl,p,q,.899)
                beam(trim,(p[0],p[1]-.725,p[2]),(q[0],q[1]-.725,q[2]),.617)
        for t in (0,1):
            p,q=r(f,t),r(g,t)
            beam(chalk,p,q,.827)
            beam(trim,(p[0],p[1]-.625,p[2]),(q[0],q[1]-.625,q[2]),.473)
            # Down-turned northern facade, glazed south observation wall.
            def gridpt(v,a):
                x,y,z=v
                return (x,8.213+a*(y-8.59),z+(1-2*t)*1.512)
            for k in range(6):
                a,b=k/6,(k+1)/6
                c=pick(glints) if t or (abs(f)<.341 and k>=4) else sand
                pane=(gridpt(p,a),gridpt(p,b),gridpt(q,b),gridpt(q,a))
                face(c,*pane[::1-2*t])
                beam(steel,gridpt(p,a),gridpt(q,a),.156)
            beam(silver,gridpt(p,0),gridpt(p,1),.207)
            if not j%4:
                beam(white,gridpt(p,0),p,.393)
    # Sunny sea-facing horizontal glazing with vertical sun shades.
    for s in sides:
        x=24.8+s*33.409
        wall(trim,x,8.828,-11.837,.224,2.231,54.633)
        for j in range(21):
            z=-37.817+j*2.581
            wall(pick(glints),x+.189*s,9.089,z,.17,1.759,2.367)
            wall(mist,x+.213*s,8.637,z+1.189,.493,2.588,.123)
    # Rounded projecting service stair towers, plus two inset roof lights.
    for x,z in [(-8.577,-30.891),(-9.228,-13.578)]:
        post(sand,x,7.678,z,10.85,7.254,16)
        for h in (9.411,12.463,14.723): post(silver,x,h,z,11.033,.331,16)
        post(trim,x,14.981,z,10.512,.236,16)
    for i in range(1,6):beam(pearl,r(0,(i-1)/5),r(0,i/5),.639)
    a=52*pi/180
    for i in range(first_bulb,len(bulbs)):
        x,y,z,w,h,d=bulbs[i]
        bulbs[i]=(147.28+x*cos(a)+z*sin(a),y,-15.51-x*sin(a)+z*cos(a),.38,h,.38)
    for i in range(start,len(v)):
        x,mz,y=v[i]
        v[i]=(147.28+x*cos(a)-mz*sin(a),15.51+x*sin(a)+mz*cos(a),y)

def verge():
    # Deliberately irregular plots inside the extracted shoreline.
    # The real road ribbons, heights and further buildings load separately.
    if island:
        lot(87.33,63.011,19,4)
        lot(-75.256,49.39,11,3)
        garden(-69.312,29.554,23.33,3.864,4,2.193,True)
        garden(-83.757,68.117,49,2.741,7,2.207)
        garden(87.412,36.985,56.48,4.821,7,2.192,True)
        garden(92.621,88.517,45.77,3.712,6,2.193)
        garden(116.364,59.229,3.295,39.47,6,2.192,True)
        garden(-66.002,86.366,17,4.701,3,2.192)
        garden(-88.896,90.27,19.5,7.237,4,2.192,True)
        connect(-1,74.99,75.6,9.9)
        connect(1,95.59,95.9,9.9)
        garden(18,120.109,37,3.293,5,2.198)
    else:
        lot(-80.593,-89.7,11,10)
        lot(-70.259,43.966,6,6)
        lot(26.864,135.144,18,3)
        aquarium()
        garden(100.291,-39.41,4.302,56.83,6,2.192)
        garden(116.69,10.92,3.518,19.18,3,2.192)
        garden(-62.81,-82.736,3.513,151.9,13,2.192)
        garden(-59.516,43.164,3.818,83.113,9,2.194)
        garden(-80.1,86.577,26.26,3.925,3,2.192)
        garden(58.862,52.587,3.544,42.897,6,2.192)
        garden(16.1,157.154,58.433,3.884,6,2.192)
        garden(-28.112,140.719,46.613,9.236,6,2.192)
        connect(-1,99.051,99.2,15.4)
        connect(1,98.052,98.1,15.4)

def service_yard():
    # Illustrative finishes only. Sampled the shoreline and relief in landing
    # coordinates. The quay-side strips below use the local +2.1 m apron.
    y=2.274
    def patch(c,outline,top=y):
        p=[(x,top,z) for x,z in outline]
        face(c,*p)
        for a,b in zip(p,p[1:]+p[:1]):
            face(0x6b6961,a,(a[0],1.8,a[2]),(b[0],1.8,b[2]),b)
    def standard(x,z):
        wall(steel,x,y,z,.54,.46,.54)
        post(trim,x,y+.32,z,.141,6.59,6)
        bar(trim,(x,y+6.89,z),(x+.86,y+7.11,z),.084)
        wall(slate,x+.98,y+7.07,z,.66,.138,.365)
        bulbs.append((x+.98,y+7.052,z,.597,.058,.314))
    if island:
        # Tapered pad behind the eastern breakwater, with a clear aisle for
        # maintenance vehicles. The sea-side edge is set back a further 4 m.
        patch(0x868680,[(-56,-136),(-60,-136),(-83,-109),(-84,-62),(-58,-62)])
        for i in range(6):
            for j in range(4):
                slab(pick((0x999b94,0xa4a196,0x989990,0x9d9b93)),-61.63-j*6.21,-66.28-i*7.62,6.08,7.48,y+.012)
        ribbon(gold,-58.94,-63,-56.98,-134,.234,y+.032)
        ribbon(cream,-66.01,-64,-64.05,-127,.2,y+.035)
        for i in range(10):
            slab(drain,-59.74,-67-i*4.32,.49,1.33,y+.035)
        for i in range(7):
            slab(cream,-75.22,-66-i*5.28,14.36,.177,y+.033)
        for i in range(2):
            # Slatted spare timber and stacks of steel tubes on timber skids.
            z=-69.1-i*5.27
            for x in (-79,-72):
                wall(0x957351,x,y,z,.34,.212,2.99)
            for k in range(5):
                bar(0x566f74 if i else 0xab9273,(-80.73,y+.451,z+k*.53-1.06),(-70.52,y+.451,z+k*.53-1.06),.504,8)
            for k in range(4):
                bar(0x738184 if i else 0x927863,(-80.61,y+.875,z+k*.53-.795),(-70.51,y+.875,z+k*.53-.795),.504,8)
        for i in (0,1,3):
            x,z=-77,-84.84-i*5.32
            wall((0x567d87,0x89644a,0,0x778887)[i],x,y,z,9.84,2.34,2.51)
            for k in range(13):
                wall(0x999992,x-4.45+k*.732,y+2.32,z,.087,.064,2.39)
                wall(0x434f50,x-4.45+k*.732,y+.06,z-1.274,.068,2.18,.067)
        for x,z in [(-59,-122),(-60,-83),(-82,-64)]:
            standard(x,z)
        # Expansion joints and repair bands stay landward of the quay lip.
        for i in range(13):
            z=-62-i*5.92
            x=-56.33+i*.15
            ribbon(0x74776f,x,z,x+.13,z-5.92,2.78,y-.116)
            ribbon(0xc0bdad,x,z-.14,x+.13,z-5.73,2.64,y-.102)
        return
    # Road-facing buffer beside the long mainland car park.
    patch(0x686f70,[(-116,-153),(-112,-62),(-104,-22),(-98,-22),(-98,-153)])
    for i in range(7):
        z=-146+i*13.39
        slab(0x87908b,-107.34,z,8.58,12.87,y+.012)
        slab(chalk,-107.34,z-6.44,8.58,.143,y+.031)
        if i%2==0:
            wall(0x69766f,-108.51,y+.017,z,3.33,.231,10.01)
            for j in (-3,0,3):
                post(0x716051,-108.51,y+.203,z+j,.21,2.72,6)
                crown(-108.51,y+2.83,z+j,1.67,2.74)
        else:
            for j in range(6):
                ribbon(0xdbd0ae,-110.9,z+j*1.65-5.9,-104.2,z+j*1.65-3.02,.115,y+.038)
    for z in (-142,-89,-39):
        standard(-99.69,z)
    ribbon(chalk,-100.2,-152,-100.2,-24,.182,y+.034)
    for i in range(16):
        slab(drain,-98.49,-150+i*8.24,.306,1.15,y+.034)
    # Apron behind the terminal gates and crossing to the short-stay lot.
    patch(0x767979,[(-52,118),(-50,133),(-1,133),(-1,118)])
    for j in range(5):
        slab(chalk,-43+j*9.26,124.64,4.31,.164,y+.027)
    for j in range(9):
        slab(cream,-31.21,119.45+j*1.23,3.92,.601,y+.031)
    for x in (-47.6,-3.6):
        standard(x,131.1)



def background():
    # Weathered pavers, curb channel, drain inlets, contrasted pedestrian
    # crossings and bus lane. The access road stays visually continuous.
    f=20.2 if island else 30.43
    for side in sides:
        x=37.522*side
        slab(0x858379,x,(108+f)*.5,30.911,107.92-f,3.012)
        n=round((108-f)/5.456)
        step=(108-f)/n
        for j in range(n):
            t=f+(j+.5)*step
            for k in range(5):
                col=pick((0xada99b,0xa5a598,0xaaa899,0xa6a194,0xa9a597))
                slab(col,(25.573+k*6.06)*side,t,6.016,step-.052,3.019)
            slab(drain,side*21.693,t,.292,.87,3.049)
        wall(stone,side*22.063,3.013,52.153,.219,.122,38.479)
        slab(0x8d8273,side*23.434,(107+f)*.5,2.276,106.92-f,3.032)
        slab(0xd5b965,side*22.879,52.153,.281,38.49,3.047)
    for x in (-46,-36,-26,27,44):
        palm(x,22.63 if island else 31.97,random.uniform(4.284,7.265))
    for z in (35.188,56.14,89.776):lamp(-23.182,z)
    # Coach bay with drop-off markings.
    if island:
        slab(0x727577,32.113,77.148,17.117,29.526,3.037)
        bus(29.911,78.299)
        for x in (28.178,31.74,35.22):
            slab(chalk,x,78.332,.115,11.497,3.055)
        garden(32.161,25.6,26.9,3.321,4)
        garden(-37.744,26.2,26.1,4.118,5,3.027,True)
        garden(-50.026,51.771,3.218,39.249,5)
        lot(-35.979,49.346,8,3,3.066)
        slab(road,-26.283,75.461,45.696,9.814,3.042)
        garden(-35.577,85.537,26.876,4.117,3)
        shed(-36.123,98.414,20.372,14.512,5.576)
        garden(49.983,99.622,3.144,11.811,2)
    else:
        garden(-37.138,35.147,25.52,3.818,5)
        garden(48.781,52.736,4.041,36.74,5)
        shed(-37.868,50.547,21.849,15.687,5.963)
        block(-37.144,77.148,21.893,19.218,3,0xbfbbb0)
        slab(0x717577,34.117,60.447,19.339,12.092,3.034)
        bus(30.064,60.741)
        for x in (28.391,31.797,35.203):
            slab(chalk,x,60.497,.1,11.288,3.069)
        garden(46.771,79.757,5.987,15.118,2)
        garden(33.486,80.641,18.652,7.017,3)
        for side in sides:slab(0x686e6e,side*31.134,98.68,33.542,15.276,3.046)
    for j in range(6):
        x=24.012+j*2.998
        slab(chalk,x-1.509,68.968,.094,5.929,3.046)
        if j not in (2,4):car(x,69.28,pick((pearl,0xa44938,0x6282a1,0x96a395)),not j)
    verge()

# Mesh prototypes share a 20 x 10 m footprint and a 10 m nominal roof line.
# Adapted in the renderer to the mapped dimensions and long-axis bearings.
def street_house(kind):
    roof=[0x484f58,0x8e5741,0x62778b,0x476965][kind]
    plaster=[0xe6dac5,0xe1dace,0xc8c8be,0xc8cdca][kind]
    wall(plaster,0,-3,0,19.36,10.6,8.45)
    wall(0x777975,0,-3,0,19.44,4.03,8.51)
    for s in sides:
        width=4.12 if kind==2 else 3.38
        for i in range(4):
            X=-6.79+i*4.536
            front((window,grid,0x475761,0x697c7c)[(i+kind)%4],X,1.49,s*4.25,width,4.27)
            front(0x363f41,X,5.38,s*4.29,width,.39)
            front(pearl,X,1.49,s*4.299,.116,4.24)
        face(grid,(s*9.71,2,-2.1),(s*9.71,2,2.1),(s*9.71,5.01,2.1),(s*9.71,5.01,-2.1))
        # Hip, gable, sawtooth shed and paired cross-gable.
        h=10.13 if kind!=2 else 9.31
        a=6.21 if kind==0 else 10.045
        face(roof,(a,h,0),(-a,h,0),(-10.045,7.49,s*4.72),(10.045,7.49,s*4.72))
        face(roof if not kind else plaster,(s*10.045,7.49,-4.72),(s*a,h,0),(s*10.045,7.49,4.72))
        front(0x52585b,0,7.152,s*4.729,20.091,.337)
        if kind==2:
            for i in range(5):
                X=3.79*(i-2)
                face(0x96b3bd,(X-.78,8.01,s*3.456),(X+.78,8.01,s*3.456),
                     (X+.78,8.864,s*1.263),(X-.78,8.864,s*1.263))
    if kind==3:
        wall(0xbebdb3,-4,.822,4.271,7.63,5.317,1.234)
        for s in sides:
            face(roof,(-4,9.71,.421),(-4,9.71,5),(-4+s*4.166,6.1,5),(-4+s*4.166,6.1,.421))
        face(mist,(-8.166,6.1,4.935),(.166,6.1,4.935),(-4,9.71,4.935))
        front(window,-4,1,4.917,5.28,4.31)
    elif kind==1:
        wall(0xb88257,2.1,5.915,4.201,9.68,.622,1.596)
        front(0x524834,2.1,.717,4.343,2.719,4.911)
        wall(trim,-4.414,8.306,.814,1.324,2.366,1.018)

def street_block(kind):
    n=(2,3,5,7)[kind]
    tone=(0xe1d3be,0xc8c2b2,0xd2c7bf,0xcfd7d5)[kind]
    step=9.5/n
    wall(tone,0,-1.5,0,19.34,11,8.61)
    wall(slate,0,-1.53,0,19.4,1.95,8.67)
    for j in range(n):
        y=.29+j*step
        for s in sides:
            front(0x354751,0,y+step*.12,s*4.322,18.811,step*.68)
            for k in range(5):
                X=(k-2)*3.698
                front(glints[(k+j+kind)%5],X,y+step*.134,s*4.34,3.495,step*.537)
                front(tone,X+1.7,y+step*.115,s*4.367,.394,step*.691)
            face(grid,(s*9.698,y,-2.128),(s*9.698,y,1.37),(s*9.698,y+step*.61,1.37),(s*9.698,y+step*.61,-2.128))
            if s<0 or kind==3:continue
            wall(mist,0,y-.13,4.57,18.96,.147,.843)
            front(0x758d94,0,y,4.986,18.953,step*.294)
    wall(tone,-7.1,0,-4.27,3.395,9.96,1.37)
    wall(pearl,2.273,step*.879,-4.214,6.627,.158,1.45)
    wall(tone,0,9.436,0,19.931,.252,9.901)
    slab(0x808584,0,0,18.95,8.878,9.701)
    wall(0xadb1b2,-6.496,9.687,-2.671,3.525,.942,3.054)
    for i in range(3):
        wall(mist,4.29+1.37*i,9.707,2.491,1.234,.426,1.337)
        slab(drain,4.29+1.37*i,2.491,.818,.739,10.144)
    for i in range(5):
        slab(stone,0,1.394*(i-2),18.949,.114,9.721)

def caisson():
    # A weathered caisson with a battered tidal skirt and recessed joints.
    # Pieces sit entirely inside the chart width, using 14 x 8 m units.
    wall(0x42504d,0,-3,0,14,5.864,6.9)
    for s in sides:
        for i in range(4):
            X=(i-1.5)*3.495
            a,b=X-1.721,X+1.721
            face(0x57635e,(a,-3,s*4),(a,.57,s*3.812),(b,.57,s*3.812),(b,-3,s*4))
            face((0x82847d,0x7c827b,0x858987,0x758079)[i],
                 (a,.57,s*3.812),(a,2.762,s*3.526),(b,2.762,s*3.526),(b,.57,s*3.812))
            wall(0xa5a59c,X,2.712,s*3.437,3.451,.377,.842)
            front(0x53605f,X+.347,1.731,s*3.718,.354,.246)
            # Faceted basalt shore armour at the waterline.
            z=s*3.745
            for j in range(2):
                u=X-.852+j*1.68
                peak=(u-.102,.654+.169*((i+j)%3),z)
                face((0x636763,0x485555)[j],(u-.843,-.421,4*s),peak,(u+.834,-.421,4*s))
                face(0x777870,(u+.834,-.421,4*s),peak,(u+.856,.701,z))
    wall(stone,0,2.796,0,13.937,.271,6.62)
    for i in range(4):
        X=(i-1.5)*3.49
        wall((0xb6b5a8,0xa19f96,0xb6b5ab,0x999990)[i],X,3.048,0,3.393,.749,1.395)
        wall(0x556060,X-1.71,3.049,0,.108,.656,1.286)
        slab(0x777972,X-1.44,0,.112,1.388,3.802)
        for s in sides:
            slab((0x999990,0x8f9288,0x97978d,0x949389)[i],X,s*1.991,3.34,2.427,3.077)
            slab(0x505858,X-1.699,s*1.991,.151,2.417,3.083)
            slab(0xcdc3a8,X,s*2.944,3.259,.19,3.085)

for i in range(4):
    street_house(i)
    emit('BayHouse'+str(i),'harbor',False)
    street_block(i)
    emit('BayBlock'+str(i),'harbor',False)
caisson()
emit('BayCaisson','harbor',False)

for name,island in [('Kagoshima',False),('Sakurajima',True)]:
    random.seed(3921 if island else 7287)
    bulbs=[]
    coast()
    ramp()
    passenger()
    station()
    traffic()
    background()
    service_yard()
    emit(name,'harbor',False)
    for x,y,z,w,h,d in bulbs:box(0xffedb4,x,y,z,w,h,d)
    emit(name+'Light','harbor','sakura-ports' if island else False)
