"""A nameless 330 m crude carrier for the ocean simulator.
Run with Blender 4.5 --background --factory-startup --threads 1 --python scripts/crude330.py
All outlines, colours, heights and fittings are original approximations.
Base dimensions: the game's existing 330 x 60 m VLCC, 20 m loaded draft.
Z runs toward the stern. The loaded waterline is at Y=0.
"""
import sys,math
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (box,bar,casing,loft,post,rail,emit,face,line,Vector,sides,
                      sin,cos,tau,ROOT,v,faces)
grey=0xb1b1aa
white=0xeeeae2
pale=0xd6d5cc
shadow=0x687277
trim=0x8b9292
ink=0x161c23
black=0x10161c
gold=0xc58d45
window=0x1b3038
red=0xaa3726
paint=0x9e3328
teak=0xab977c
deck=0x9fa2a0
zinc=0xc2c1b9
piping=0xdad9ca
D=13

# Round, full shoulders, a submerged bulb, straight cargo section, raked transom.
outline=[(-165,.32,14.6,3),(-164.7,3.35,14.58,3),(-163.6,6.46,14.55,3.8),
 (-161.7,9.85,14.5,4.4),(-159,13.3,14.43,4.7),(-155,17.2,14.32,4.1),
 (-150,20.94,14.15,3.4),(-144,24.51,13.87,2.7),(-137,27.1,13.55,2.1),
 (-128,28.9,13.21,1.3),(-118,29.72,13.06,.6),(-108,30,D,0),
 (-97,30,D,0),(-80,30,D,0),(-58,30,D,0),(-39,30,D,0),(-17,30,D,0),
 (0,30,D,0),(21,30,D,0),(42,30,D,0),(63,30,D,0),(85,30,D,0),(104,30,D,0),
 (118,29.91,D,-.71),(130,29.72,D,-1.88),(143,29.1,13,-4.45),
 (153,28.1,13,-7.91),(159,26.92,13,-9.4),(163,25.53,13,-11.52),
 (164.6,23,13,-12.61),(165,18,13,-12.83)]
def hull():
    prev=None
    for i,(z,b,h,rake) in enumerate(outline):
        r=max(0,(abs(z)-115)/50)
        ring=[(b*(.78-.30*r),-20,z+rake),(b*(.94-.25*r),-18,z+rake*.85),
              (b*(.997-.16*r),-12,z+rake*.73),(b*(.999-.089*r),-3,z+rake*.6),
              (b*(.999-.05*r),.94,z+rake*.49),(b*(.999-.049*r),1.39,z+rake*.44),
              (b*(.999-.006*r),h-.5,z+rake*.04),(b,h-.16,z),(b,h,z)]
        colours=[0x572924,0x772924,0x90291f,0xb53322,0xb34229,
                 (0x161c22,0x171d22,0x181e24,0x171d24)[i%4],black,shadow]
        if prev:
            for s in sides:
                def end(u):return (s*u[0],u[1],u[2])
                for j,col in enumerate(colours):
                    face(col,*[end(p) for p in (prev[j],prev[j+1],ring[j+1],ring[j])][::s])
                a,y,x=prev[-1]
                rail(trim,(s*(a-.14),y,x),(s*(b-.14),h,z),max(1,round((z-x)/4)),.99)
            for j,c,t in ((0,0x762d26,-1),(-1,deck,1)):
                q,y,x=prev[j];w,u,r=ring[j]
                face(c,*[(-q,y,x),(-w,u,r),(w,u,r),(q,y,x)][::t])
        else:first=ring
        prev=ring
    for end,s in ((first,-1),(prev,1)):
        for j,c in enumerate(colours):
            b,y,z=end[j];q,h,t=end[j+1]
            face(c,*[(-b,y,z),(b,y,z),(q,h,t),(-q,h,t)][::s])
    for s in sides:
        # Recessed anchor pocket and stocks.
        line(black,[(s*9,11,-161.95),(s*10,8.8,-161.22),(s*11,6.84,-160.4)],2,10)
        bar(trim,(s*10,9.35,-162.35),(s*11,6.01,-160.92),.74,8)
        bar(black,(s*9.19,6.3,-161.95),(s*12.48,6.3,-160),.8,8)
        for z in [-101,-44,43,92]:
            box(pale,s*29.99,9.8,z,.034,.68,1.7)
            box(pale,s*29.99,8.97,z,.034,1.8,.29)
        for z in [-86,78]:
            for j in range(8):
                box(salt,s*29.99,1.81+j*.27,z,.035,.075,.46 if j%2 else .71)
        for z in [-71,0,71]:
            box(grey,s*29.93,12.76,z,.11,.3,2.6)
    rail(trim,(-18,D,164.85),(18,D,164.85),10)

def equipment():
    # Long central trunk and access walkway, segmented steam and cargo lines.
    for i,(x,col,dia) in enumerate([(-3.16,pale,.62),(-2.23,trim,.84),(-1.12,piping,.85),(0,shadow,.66),
                               (.91,piping,.74),(1.96,zinc,.84),(2.92,trim,.48)]):
        y=13.99+(i%2)*.19
        bar(col,(x,y,-124),(x,y,99),dia,8)
        for z in [-107,-81,-45,-12,22,48,77,94]:
            bar(shadow,(x,y,z),(x,y,z+.31),dia+.12,8)
        line(col,[(x,y,-124),(x,13.7,-126),(x,13.25,-126)],dia,8)
    for i in range(32):
        z=-121+i*7.1
        box(shadow,0,13.33,z,7.62,.48,.31)
        for s in sides:
            box(trim,s*1.03,14.65,z,.17,2.61,.27)
            if i%3==0:
                line(pale,[(s*3,14.03,z),(s*3.6,15.07,z),(s*5.42,15.07,z),(s*6.2,14,z),(s*6.2,13,z)],.24)
        box(zinc,0,15.96,z,2.42,.17,1)
    box(trim,0,15.97,-11,2.34,.16,230)
    for s in sides:
        rail(piping,(s*1.07,16,-126),(s*1.07,16,104),68,1.06)
        for i in range(16):
            z=-118+i*14.4
            box(pale,s*24.28,13.022,z,1.3,.04,14.3)
            if i%2==0:
                bar(shadow,(s*22.62,13.5,z-5.2),(s*22.62,13.5,z+8.5),.27,6)
            for u in [0,1]:
                post(trim,s*(14.5+5.98*u),13,z+.65*u,1.58,.29,10)
                post(zinc,s*(14.5+5.98*u),13.28,z+.65*u,1.63,.16,10)
            if i%3==0:
                x=s*8.52
                post(pale,x,D,z,.47,4.91)
                post(shadow,x,17.7,z,.86,.51)
                post(zinc,x,18.18,z,1.15,.21)
                line(shadow,[(x,14,z),(x,15,z+2),(x,15,z+3),(x,13,z+3)],.27)
        # Four manifold centres at z = +/-1.86 and +/-3.72.
        box(shadow,s*22.26,13.18,0,12.45,.34,11.2)
        box(zinc,s*22.26,13.41,0,12.22,.13,11)
        for j in [-2,-1,1,2]:
            z=j*1.86;y=14.9036
            bar(piping,(s*3,y,z),(s*27.1,y,z),.64,10)
            for x in (7.2,14.2,20.1,23.9,27.12):
                bar(trim if x<27 else ink,(s*(x-.09),y,z),(s*(x+.09),y,z),.9,10)
            post(red,s*22.28,y+.26,z,.2,.69)
            post(paint,s*22.28,y+.91,z,.64,.08)
        for u in sides:
            rail(pale,(s*16,13.5,u*5.32),(s*28.34,13.5,u*5.32),5)
        x=s*15
        post(pale,x,D,16,1.28,6.25)
        post(trim,x,19.1,16,1.62,.8)
        bar(pale,(x,19.8,16),(s*16,21.5,2.2),1.28)
        bar(shadow,(x,17.9,16),(s*15.6,20.3,7),.28,8)
        bar(ink,(s*16,21.5,2.2),(s*16,17.4,2.2),.085)
        post(gold,s*16,17,2.2,.48,.51)
    for z in [-88,62]:
        post(zinc,0,16,z,1.05,9.06)
        post(shadow,0,24.5,z,1.23,.51)
        post(cream,0,24.99,z,.31,2.64)
        rail(trim,(-1.45,22.55,z),(1.45,22.55,z),2)
        for s in sides:bar(trim,(0,21,z),(s*2,15,z+1),.16)
    for z in [-148,-140,-132,139,148,157]:
        y=14.15 if z<0 else 13
        for s in sides:
            box(shadow,s*12,y+.25,z,6.9,.44,4.95)
            for j in (0,1):
                x=s*(10+j*3)
                bar(iron,(x-.89,y+1.71,z),(x+1,y+1.71,z),1.72,12)
                for u in sides:
                    bar(trim,(x+u*.89,y+1.71,z),(x+u*1.06,y+1.71,z),2.43,12)
            if abs(z)<150:
                x=s*(20 if z<0 else 24)
                for dx in [-1,1]:
                    post(ink,x+dx,y,z,.83,1)
                    post(black,x+dx,y+1,z,1.16,.23)
    post(white,0,14.36,-155,.42,14.7)
    bar(cream,(-2.35,25,-155),(2.35,25,-155),.17)
    post(trim,0,28.94,-155,.69,.49)
    for s in sides:bar(pale,(s*3.68,14.25,-151),(0,22.41,-155),.23)
def bridge():
    # A narrow white house aft, continuous wing bar supported on twin braces.
    casing(shadow,0,13,114,24,1.13,26,1)
    casing(white,0,14,114,23,4.43,25,1)
    casing(pale,0,18.43,114,23.72,.4,25.6,1)
    for j in range(6):
        y=18.77+j*3.21;z=113+j*.28
        w=17.8-.27*j
        casing(white,0,y,z,w,3.27,17.4,.62)
        for s in sides:
            if j in (0,2,4):
                box(trim,0,y+.02,z-.12,w+1.5,.19,18)
                rail(pale,(s*(w/2+.56),y,z-8.58),(s*(w/2+.56),y,z+8.4),6,.93)
            for k in range(5):
                box(window,s*(w/2+.03),y+1.97,z-5.9+k*2.95,.12,.74,1.23)
            if j in (1,3,5):
                for k in range(3):box(shadow,s*(2.3+2*k),y+1.96,z-8.73,.95,.55,.1)
            bar(zinc,(s*(w/2+.54),y,z+(-1)**j*2.25),(s*(w/2+.54),y+3.21,z-(-1)**j*2.25),.63)
    for s in sides:
        box(white,s*27,25.82,108,1.18,25.64,2.4)
        box(pale,s*27,14,108,2.16,2,3.7)
        bar(white,(s*8.52,23.42,108),(s*23.68,38.82,108),1.72)
        bar(pale,(s*27.05,24.55,108),(s*27.05,13.61,114),.78)
        box(white,s*18.98,38.43,108,21.54,1.41,4.42)
        box(white,s*18.98,39.36,108,21.54,.67,4.71)
        box(pale,s*19.02,39.94,105.67,21.63,.93,.13)
        box(trim,s*19.02,40.43,105.62,21.72,.09,.14)
        box(white,s*28.42,40.08,108,2.76,1.06,4.71)
        for z in [106.3,109.9]:
            rail(white,(s*10,39.73,z),(s*28,39.73,z),7)
        # Stern deck stores, covered lifeboats and stair platforms.
        casing(white,s*12.8,13,121,5,4.66,12)
        for z in [117,125]:
            box(shadow,s*15.3,15.58,z,.23,1.47,1.61)
            bar(pale,(s*16,13,z),(s*18.92,20.7,z),.39)
            bar(pale,(s*18.92,20.7,z),(s*21.18,21.2,z),.29)
            bar(ink,(s*21.18,21.2,z),(s*21.18,17,z),.094)
        loft(s*21,[(15.47,121,2.41,8.2,1,0xc45525),(16.47,121,3.94,10.36,1.63,0xde5728),
                   (16.69,121,4.06,10.59,1.59,white),(17.63,121,3.24,9.3,1.47,0xf9832c),(18.2,121,2.73,6.2,1.04,0xe8732e)])
        bar(white,(s*22.3,13,127),(s*22.3,20,127),.42,8)
        bar(white,(s*22.3,19.67,127),(s*25.6,20.42,135.7),.37)
    casing(white,0,37.83,108.83,21.24,2.88,9.64,1.2)
    loft(0,[(40.65,108.83,21.24,9.64,1.2,window),(42.42,108.83,21.86,10.22,1.22,window)])
    casing(white,0,42.4,108.83,22.38,.5,10.85,1.1)
    for s in sides:
        for j in range(-7,8):
            bar(white,(j*1.31,40.65,108.83+s*4.87),(j*1.31,42.43,108.83+s*5.19),.123)
        for z in [-3,0,3]:
            bar(white,(s*10.67,40.65,108.83+z),(s*11,42.41,108.83+z),.14)
        rail(pale,(s*10,42.92,104.63),(s*10,42.92,113.23),4)
        post(cream,s*7.76,42.9,110,.36,2.09)
        post(white,s*7.76,44.87,110,1.74,1.22,12)
        post(trim,s*7.76,46.02,110,1.4,.29,12)
    rail(white,(-10,42.91,104.65),(10,42.91,104.65),9)
    # Unmarked buff uptake behind the wheelhouse, black cap and vents.
    casing(white,0,13,130,15,9,14,2)
    casing(pale,0,22,130,11.2,6.7,10,1)
    levels=[(28.6,130,9.76,9.87,1.2,gold),(38.56,131.7,8.94,8.72,1.4,0xd5a45f),
            (39.7,131.9,8.78,8.43,1.4,white),(42.7,132.42,8.6,8.24,1.31,ink)]
    loft(0,levels)
    for s in sides:
        post(ink,s*1.98,42.68,132.65,2.55,2.07,14)
        for j in range(8):box(shadow,s*5.58,24.41+j*.31,130,.14,.15,5.31)
        for j in range(3):post(steel,s*(5.8+.6*j),22,128,.41,11.8)
        post(pale,s*7.1,13,138,.65,11)
    for x in [-1.26,1.26]:
        bar(white,(x,42.9,109),(x*.32,53,111),.32,8)
    for y in [47.6,51.4]:
        box(white,0,y,110.33,8.8,.25,.56)
        bar(white,(-3.37,y,110),(0,y-2.18,110),.14)
        bar(white,(3.37,y,110),(0,y-2.18,110),.14)
        box(cream,0,y+.5,110,4.94,.24,.63)
    post(white,0,46,111,.25,11.98)
    post(cream,0,57.93,111,.53,.59)
    for s in sides:
        post(trim,s*4.5,43,111,.06,6.2)
        post(cream,s*2.3,43,108,.12,4.38)
    post(cream,0,13,163.5,.31,10)

cream=0xf5f1e5
steel=0x9caaad
iron=0x454e53
salt=0xdadcce
hull()
equipment()
bridge()
emit("crude330")
