"""Generic exercise aids. Metres, waterline Y=0, no incident imagery."""
from pathlib import Path
import sys
sys.dont_write_bytecode=True
sys.path.insert(0,str(Path(__file__).parent))
from bunker95 import bar,box,post,emit,face,cos,sin,tau,white,gold,rubber,steel,dark
orange=0xf76319
lime=0xefdf48
navy=0x1e4b61
def save(name):emit(name,'crew',False)
def ball(x,y,z,w,h,d,c,n=10):
    def p(a,b):return (x+w*cos(a)*cos(b),y+h*sin(b),z+d*sin(a)*cos(b))
    for i in range(n):
        for j in range(5):
            a=i*tau/n;b=(j/5-.25*2)*tau/2
            pts=[p(a,b),p(a,b+tau/10),p(a+tau/n,b+tau/10),p(a+tau/n,b)]
            face(c,*(pts[:-1] if j==0 else [pts[0],pts[1],pts[3]] if j==4 else pts))
# Cylindrical orange training dummy with contrasting webbing and retrieval loop.
bar(orange,(0,.16,-.67),(0,.13,.74),.45,12)
for z in (-.47,.47):bar(lime,(0,.16,z-.06),(0,.16,z+.06),.47,12)
bar(dark,(0,.16,-.707),(0,.16,-.669),.32,10)
bar(orange,(0,.13,.735),(0,.13,.87),.276,10)
for s in (-1,1):
    bar(navy,(s*.204,.24,-.32),(s*.204,.24,.36),.053)
    bar(dark,(s*.154,.31,-.43),(s*.153,.56,-.44),.039)
bar(dark,(-.153,.56,-.44),(.153,.56,-.44),.039)
save('FloatDummy')
for i in range(28):
    def pt(j):return (.396*cos(j*tau/28),.097,.396*sin(j*tau/28))
    bar(orange if i%7>1 else white,pt(i),pt(i+1),.157,8)
    bar(white,tuple(q*1.31 for q in pt(i)),tuple(q*1.31 for q in pt(i+1)),.019)
post(white,.545,.06,0,.142,.223)
save('FloatRing')
post(orange,0,-.19,0,.387,.59,12);post(white,0,.272,0,.405,.093,12)
post(navy,0,.382,0,.184,.12);post(orange,0,.479,0,.14,.32)
save('Marker')
post(steel,0,-1.8,0,.072,4.31)
face(0xffd44b,(0,2.36,0),(1.82,.54,0),(0,.54,0))
face(0xf34232,(0,2.36,0),(1.82,2.36,0),(1.82,.54,0))
save('Oscar')
for s in (-1,1):
    bar(navy,(s*.19,.1,0),(s*.1,.85,0),.168,8)
    box(rubber,s*.19,.078,-.023,.179,.122,.293)
post(navy,0,.77,0,.375,.653)
post(orange,0,.91,0,.454,.487)
post(lime,0,1.05,0,.47,.07)
post(dark,0,1.396,0,.234,.23)
post(gold,0,1.602,0,.338,.149)
bar(navy,(-.191,1.301,0),(-.357,1.08,-.21),.125)
bar(navy,(-.357,1.08,-.21),(-.226,1.293,-.44),.121)
bar(navy,(.178,1.34,0),(.143,1.399,-.628),.135)
bar(lime,(.143,1.399,-.628),(.143,1.409,-.842),.093)
save('Lookout')
ball(0,0,0,1,1,1,white)
save('Light')
for s in (-1,1):post(steel,s*.46,0,0,.077,1)
for i in range(14):bar(gold,(-.456,(i+.4)/14,0),(.456,(i+.4)/14,0),.054)
# Rungs use their own horizontal mesh when scaled at runtime.
save('Steps')
ball(0,0,0,1,.01,.74,white,16)
emit('Beam','crew','rescue')
