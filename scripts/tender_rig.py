"""Side boarding station. Separate arm, ram and hook for each eye."""
from bunker95 import bar, box, emit, post, sides, mist, dark, steel, rubber, white, gold, window, panel, red
from math import sin, cos, pi

def segment(c, pts, width, n=6):
    for u,v in zip(pts,pts[1:]):
        bar(c,u,v,width,n)

def fittings():
    # Solid casing, recessed shell opening with sliding panel and dog handles.
    # Only the platform and rear bulkhead stretch along the length of the craft.
    box(mist,-.19,1.77,0,1.1,3.65,10.4)
    box(white,.34,3.58,0,.32,.19,10.55)
    for i in range(-4,5):
        box(steel,.38,1.8,i*1.12,.11,3.5,.09)
    # Open water between two narrow, separately braced cradle beams.
    # Just the inboard walkway and shell door sill form a continuous deck.
    box(dark,.72,-.135,0,1.52,.22,10.45)
    box(steel,.72,-.026,0,1.52,.06,10.42)
    box(mist,1.49,-.11,0,.08,.25,10.5)
    for k in range(-22,23):
        box(panel,1.02,.014,.225*k,.78,.017,.083)
    box(gold,1.399,.025,0,.064,.023,10.4)
    for k in (-4.65,-2,0,2,4.65):
        bar(mist,(-.35,-1.02,k),(1.44,-.19,k),.14)
    for side in sides:
        for i in range(2):
            post(white,.54+i*.88,0,side*5.16,.052,1.07)
        for h in (.52,1.06):
            bar(white,(.53,h,side*5.16),(1.42,h,side*5.16),.055,6)
            bar(white,(1.42,h,side*5.16),(1.42,h,side*4.56),.055,6)
        post(gold,1.42,0,side*4.56,.05,1.07)
    for s in sides:
        box(rubber,.57,1.22,s*2.95,.22,2.42,.22)
        box(panel,.56,2.59,s*3.56,.18,.73,1.02)
        for j in range(5):
            box(steel,.66,2.31+.126*j,s*3.56,.07,.043,.93)
        box(0x2a9979,.555,1.62,s*4.84,.07,.42,.48)
        box(white,.6,1.62,s*4.84,.04,.08,.32)
        box(white,.6,1.62,s*4.84,.04,.32,.08)
    post(dark,1.32,0,-4.87,.115,.39)
    post(steel,1.32,.39,-4.87,.18,.05)
    emit('shelf','harbor',False)
    bar(0xe6b268,(0,0,0),(0,1,0),.039,6)
    emit('painter','harbor',False)
    box(steel,.5,1.16,0,.21,2.36,1.75)
    box(0x101f29,.62,1.13,0,.05,2.14,1.49)
    box(gold,.71,.071,0,.29,.12,1.58)
    box(mist,.67,1.16,-1.41,.13,2.2,1.26)
    box(white,.755,1.17,-1.41,.06,2.02,1.1)
    for k in (.26,1.08,1.98):
        bar(panel,(.81,k,-1.96),(.81,k,-1.71),.063)
    for c,r,x in [(steel,.51,.8),(window,.41,.82)]:
        bar(c,(x,1.53,-1.41),(x+.032,1.53,-1.41),r,12)
    bar(panel,(.81,1,-.99),(.93,1,-.99),.045)
    bar(steel,(.93,1,-.99),(.93,1.2,-.99),.035)
    box(panel,.63,2.46,0,.28,.14,.92)
    box(0xffefc2,.76,2.445,0,.07,.083,.78)
    # Stowed boarding ladder beside door, operator podium and closure gate.
    for z in (-.26,.26):
        bar(rubber,(.84,.1,z+.49),(.84,1.07,z+.49),.039)
    for j in range(6):
        bar(gold,(.84,.14+.137*j,.23),(.84,.14+.137*j,.75),.047)
    for z in (-.41,.16):
        post(panel,1.31,0,z,.066,.89)
    box(steel,1.31,.91,-.125,.27,.11,.69)
    for z,c in ((-.27,red),(-.15,gold),(-.03,0x269568)):
        post(c,1.32,.968,z,.06,.043)
    emit('access','harbor',False)
    # A deck operator watches the boat, hands at the controls.
    suit=0x295184
    for z in (-.13,.13):
        box(rubber,.946,.061,z,.254,.12,.117)
        bar(suit,(.918,.102,z),(.985,.82,z),.167,7)
        bar(suit,(.958,1.252,z*1.63),(1.068,.986,z*1.91),.129,8)
        bar(suit,(1.068,.986,z*1.91),(1.264,1.044,z),.105,8)
        box(rubber,1.283,1.025,z,.11,.077,.097)
    box(suit,.964,.869,0,.231,.314,.324)
    box(0xf55a19,.967,1.162,0,.293,.407,.366)
    box(0xf8ee85,.969,1.253,0,.297,.069,.369)
    box(panel,.97,1.049,0,.303,.044,.383)
    post(0xc98455,1.01,1.366,0,.217,.219,10)
    post(dark,1.038,1.493,0,.221,.065,10)
    post(white,1.017,1.555,0,.281,.042,10)
    post(white,1.006,1.592,0,.227,.087,10)
    emit('operator','harbor',False)
    # One structural arm holds each end of the cradle. Two straps are
    # independent of the number of hooks and are released before lifting.
    box(steel,1.865,-.108,0,3.79,.236,.178)
    bar(mist,(-.135,-1.28,0),(3.624,-.18,0),.189)
    bar(panel,(1.958,-.568,0),(1.966,-.115,0),.103)
    box(white,2.89,.144,0,1.31,.291,.179)
    for s in sides:
        bar(rubber,(2.89,.29,0),(2.89+s*.71,.62,0),.115)
    emit('cradle','harbor',False)
    segment(gold,[(1.757,.02,0),(1.57,1.33,0),(1.91,1.55,0),(3.843,1.55,0),(4.164,1.27,0),(3.69,.01,0)],.04)
    box(steel,4.105,1.078,0,.083,.142,.106)
    emit('strap','harbor',False)
    # Fixed seats, inclined supports, foot and independent cable winch.
    box(panel,.77,.05,0,.92,.1,.85)
    box(white,.77,.49,0,.56,.83,.51)
    for s in sides:
        box(steel,.77,.95,s*.226,.51,.5,.096)
        bar(mist,(.77,.15,s*.32),(.77,.82,s*.19),.135)
    bar(dark,(.77,1,-.35),(.77,1,.35),.29,12)
    box(steel,.83,.24,.72,.76,.39,.6)
    bar(dark,(.81,.64,.42),(.81,.64,1.02),.4,12)
    for z in (.44,1):
        bar(gold,(.81,.64,z-.04),(.81,.64,z+.04),.58,12)
    for i in range(7):
        bar(panel,(.81,.64,.5+i*.066),(.81,.64,.538+i*.066),.43,12)
    box(dark,1.24,.45,.75,.17,.4,.34)
    for i in sides:
        post(gold,1.26,.63,.75+.097*i,.035,.19)
        post(red,1.26,.82,.75+.097*i,.069,.054)
    emit('davitBase','harbor',False)
    bar(steel,(0,0,0),(0,1,0),.129,10)
    bar(gold,(0,0,0),(0,.462,0),.209,10)
    emit('ram','harbor',False)
    # Paired cheeks, boom heel, return sheave and tip pin. Pivot (.77,1)
    # tip (2.12,4.8) relative to the rotating origin in tender.js.
    for side in sides:
        z=.119*side
        segment(white,[(0,0,z),(0,3.2,z),(.49,4.24,z),(1.19,4.78,z),(2.12,4.8,z)],.18,4)
        segment(mist,[(0,.45,z),(.41,3.16,z),(.84,4.09,z),(1.53,4.75,z)],.127,4)
        for k in (1,2,3):
            bar(steel,(0,k,z),(.13*k,k,z),.075)
    for x,y in ((0,0),(.5,4.25),(1.2,4.8),(2.12,4.8)):
        bar(dark,(x,y,-.13),(x,y,.13),.285,12)
        for side in sides:
            bar(gold,(x,y,side*.2),(x,y,side*.25),.21,12)
    segment(dark,[(-.16,0,0),(-.16,3.31,0),(.37,4.33,0),(1.14,4.94,0),(2.12,4.94,0)],.038)
    emit('jib','harbor',False)
    # Hook throat at the boat eye, with two visible cheeks and safety latch.
    for i in sides:
        box(gold,0,.4,.062*i,.225,.24,.045)
    bar(panel,(0,.4,-.103),(0,.4,.103),.121,10)
    bar(dark,(0,.27,0),(0,.17,0),.068,8)
    segment(gold,[(0,.2,0),(-.087,.12,0),(-.09,.036,0),(-.04,-.014,0),(.05,-.014,0),(.094,.063,0)],.043)
    bar(red,(.087,.067,0),(0,.15,0),.015)
    emit('hook','harbor',False)
    bar(0x263443,(0,0,0),(0,1,0),.041,8)
    emit('falls','harbor','tender')
