"""Streamed middle- and long-range civilian silhouettes, original geometry.
blender --background --factory-startup --threads 1 --python scripts/traffic_models.py
Same per-design frame as boats.js. No lettering, alpha maps or animated parts.
"""
import sys
from pathlib import Path
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).resolve().parent))
from bunker95 import (
    bar, box, dark, deck, emit, face, gold, mist, panel, red, steel, sides, v, white, window
)

palette=(0xbf603d,0x319694,0x5585ae,0xd3994c,0xc7d1ca,0xa74943,0x388373)
def hull(L,B,D,color,work=panel,blunt=False):
    # Waterline skirts hide the gap when a small swell passes under the bow.
    prev=None
    for z,r,y in ((-.5,.17 if blunt else .003,1.24),(-.397,.43,1.11),(-.279,.5,1),
                  (.37,.5,1),(.5,.417,1)):
        b,h,t=B*r,D*y,L*z
        row=[(-b*.94,-D*.21,t),(-b,h,t),(b,h,t),(b*.94,-D*.21,t)]
        if prev:
            for i,c in enumerate((color,work,color)):
                face(c,prev[i],prev[i+1],row[i+1],row[i])
        else:face(color,*row)
        prev=row
    face(color,*reversed(row))


def block(c,x,y,z,w,h,d):
    # Omit hidden coplanar bottoms.
    p=[(x+s*w/2,y,z+t*d/2) for s,t in ((-1,-1),(1,-1),(1,1),(-1,1))]
    q=[(a,b+h,u) for a,b,u in p]
    face(c,*reversed(q))
    for j in range(4):face(c,p[j-1],q[j-1],q[j],p[j])


def wheel(L,B,D,H,eye,front):
    dz=L*.076
    z=front+dz*.5
    block(white,0,D,z+dz*.25,B*.696,eye-D-.9,dz*1.42)
    block(mist,0,eye-.91,z,B*.94,.56,dz)
    block(window,0,eye-.35,z,B*.725,.92,dz*.82)
    block(white,0,eye+.57,z,B*.82,.43,dz*.97)
    block(white,0,eye+1,z,.011*B,H-eye-1,.013*B)
    block(red,0,D,front+L*.139,B*.23,eye-D+1.63,L*.034)


def stacks(L,B,D,big):
    tiers=[4,6,6,7,7,8,8,8,9,10,10,11,11,10,10,11,10,11,10,9,9,8,9,8,7] if L>380 else (
        [5,6,7,7,8,8,8,8,9,9,9,8,8,9,9,8,9,8,8,7,7,6,5] if big else [3,4,4,4,5,5,5,5,4,4,4,3])
    for j,t in enumerate(tiers):
        if L>380:z=-164+j*12.85 if j<8 else -45+(j-8)*13.15 if j<21 else 147+(j-21)*12.85
        elif big:z=-146+j*12.85 if j<7 else -37+(j-7)*12.85 if j<19 else 133+(j-19)*12.85
        else:z=-73+j*12.85 if j<10 else 77.45+(j-10)*12.88
        w=B*(.716 if j==0 else .82 if big and j<3 else .961)
        h=t*2.63+1.27
        block(palette[(j*3+2)%7],0,D,z,w,h,12.49)
        # Continuous panels at middle distance instead of subpixel ribs.
        for s in sides:
            x=s*(w*.5+.015)
            for i in range(2):
                y=D+i*h*.34
                face(palette[(3*j+i+3)%7],*[(x,y,z-6.24),(x,y+h*.34,z-6.24),
                    (x,y+h*.34,z+6.24),(x,y,z+6.24)][::s])


def distant():
    for k,col,d in [('cargo',0x2b5a4e,5.5),('tanker',0x625557,4.6),('container',0x245e86,5),
                    ('ferry',0xe9f0ef,6),('tug',0x18394e,7),('fishing',0x1b6b7f,7),('generic',0x667884,6)]:
        hull(100,16,d,col,blunt=k=='tug')
        if k in ('cargo','tanker','container'):
            block(white,0,d,32,13.5,9.8,13)
            block(red,0,d,41,5,11.2,4)
            if k=='container':
                for i,t in enumerate((5,8,7,5)):
                    block(palette[i],0,d,-31+16*i,14,t,15.73)
            if k=='tanker':
                block(mist,0,d,-8,2,1.36,67)
                block(mist,0,d+1,-5,14,.86,2.35)
            if k=='cargo':
                block(0x9d6e4e,0,d,-7,11,1.34,62)
                for z in (-24,9):block(gold,0,d,z,2.75,7.5,2.8)
        elif k=='ferry':
            block(white,0,d,3,15.6,8.84,78)
            block(window,0,d+4.15,3,15.8,2.3,79)
            block(0x164373,0,d+8.84,17,7.2,4.64,10)
        elif k=='tug':
            block(mist,0,d,-7,11,6,36)
            block(gold,0,d+6,-9,10,6,27)
            block(window,0,d+12,-9,10.7,4,28)
            block(dark,0,d,-44,9,6,8)
        else:
            block(white if k=='fishing' else steel,0,d,-8,12,8,33)
            block(mist,0,d+8,-8,1.4,10,1.5)
            if k=='fishing':
                for s in sides:block(gold,s*5.9,d,32,.95,12,1.6)
                block(gold,0,d+12,32,14,1.5,2)
        emit('traffic-'+k,'vehicles',False)
    hull(189.99,32.26,8.2,0x284151,0x73534a)
    wheel(189.99,32.26,8.2,26.58,21.16,54)
    for i in range(5):
        block(0xab6b42,0,8.2,-52+21.9*i,23.24,1.53,18.74)
        if i:
            bar(gold,(0,8.24,-62.95+21.9*i),(0,20.7,-62.95+21.9*i),1.25)
            bar(gold,(0,20.54,-62.95+21.9*i),(0,20.89,-47.46+21.9*i),.76)
    emit('traffic-bulk','vehicles',False)
    hull(180,30,10,0x215368)
    block(white,0,10,3,29.9,14.1,171)
    block(mist,0,24.1,-63,24,2.81,10)
    block(window,0,26.14,-63,28,.93,10.3)
    block(panel,0,24.1,56,9.3,6.7,10)
    block(steel,0,11.42,89.3,12.1,11.63,.71)
    emit('traffic-vehicle','vehicles',False)
    # Dedicated alternatives for generic shapes lacking named Mid/Far keys.
    hull(100,16,5.2,0x194a5b)
    block(white,0,5.2,32,13,9.3,14)
    for i in range(4):
        z=-31+i*15.62
        bar(mist,(0,5.71,z-5.67),(0,5.71,z+5.67),13.5,8)
    emit('traffic-gas','vehicles',False)
    hull(100,16,4.3,0xecf1ee)
    block(white,0,4.3,3,12.2,3.8,49)
    block(steel,0,8.1,-4,.58,48,.67)
    face(mist,(0,8.3,-3),(0,55,-3),(0,8.3,29))
    face(white,(0,8.3,-5),(0,51,-5),(0,8.3,-43))
    emit('traffic-sail','vehicles',False)
    hull(100,16,6.7,0xce5f28)
    block(white,0,6.7,-8,13.73,8.4,48)
    block(window,0,15.1,-24,15.74,1.45,9)
    block(red,0,15.1,9,7.6,4.6,6)
    block(mist,0,15.1,-9,1,10.3,1)
    emit('traffic-ice','vehicles',False)


def intermediate():
    for name,L,B,D,H,E,Z,c in (
        ('cargoFar',200,32,9.3,44.91,29.8,55,0x245e86),
        ('jpFeederFar',200,32,9.3,44.91,29.8,55,0x256869),
        ('container364Far',364,51,13.7,60.72,44.3,-61.4,0x466278),
        ('container400Far',400,61.3,16.5,68.22,50.3,-67.4,0x315c6a)):
        hull(L,B,D,c,deck if name=='jpFeederFar' else panel)
        stacks(L,B,D,L>300)
        if L>300:
            block(white,0,D,Z+B*.115,B*.545,E-D,B*.23)
            block(window,0,E,Z+B*.115,B*.85,1.12,B*.245)
            block(mist,0,E+1.12,Z+B*.115,B*.89,.57,B*.26)
            block(mist,0,E+1.69,Z+B*.115,.52,H-E-1.69,.52)
            block(mist,0,D,.326*L,.52*B,E*.65,.04*L)
            block(0x358998,0,D+E*.65,.326*L,.35*B,E*.186,.031*L)
        else:wheel(L,B,D,H,E,Z)
        emit(name,'vehicles',False)
    for name,L,B,D,H,E,Z,col,layout in (
        ('jpTankerMid',180,29,8,36.105,24.5,50.7,0x7f4a41,'oil'),
        ('jpCoasterMid',180,29,9,38.105,24.9,50.7,0x235572,'hold'),
        ('jpGrabMid',180,29,9,38.105,24.9,50.7,0x326962,'grab'),
        ('box499Mid',77.5,12.5,2.35,21.4,14,21.65,0x213d66,'box'),
        ('coastal499Mid',75,12,2.15,18.8,11.4,20.9,0x16565e,'hold'),
        ('oil499Mid',63,10,1.83,18.3,10.9,17.2,0xa74230,'oil'),
        ('cement499Mid',75,12,2.25,19.5,12.1,20.9,0x697981,'cement')):
        hull(L,B,D,col,deck)
        wheel(L,B,D,H,E,Z)
        if layout=='box':
            for i in range(4):
                block(palette[i],0,D,-19.8+i*11.4,B*.81,4.98 if i else 2.84,L*.14)
        elif layout=='oil':
            for s in sides:
                block(mist,B*.085*s,D,-.04*L,.052*B,.061*B,L*.602)
                for i in range(4):
                    block(steel,s*B*.236,D,(i*.134-.247)*L,.099*B,.036*B,.1*B)
            block(white,0,D+.061*B,0,B*.93,B*.048,.032*L)
        elif layout=='cement':
            block(white,0,D,-.05*L,B*.69,B*.165,L*.54)
            block(mist,0,D,-.05*L,B*.146,B*.247,L*.62)
            block(white,0,D,-.324*L,B*.17,B*.426,.04*L)
        else:
            block(panel,0,D,-.046*L,B*.837,B*.128,L*.585)
            for j in range(6):
                block(mist,0,D+.127*B,(j*.095-.283)*L,.795*B,.27,L*.091)
            if layout=='grab':
                for x in sides:
                    block(gold,x*B*.39,D,0,.92,.46*B,1.59)
                block(gold,0,D+B*.45,0,B*.92,1.63,2.86)
                bar(gold,(0,D+B*.45,0),(0,D+B*.77,-L*.126),1.41)
        emit(name,'vehicles','traffic' if layout=='cement' else False)


distant()
intermediate()
