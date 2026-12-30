"""Visual models for a fictional harbour works exercise, in metres.
Blender 4.5, from the project: blender -b -t 1 -P scripts/work-fleet.py -- assets/fleet [local_blend_dir]
The hull stations, dimensions and machinery locations are estimates.
Reference: https://www.mlit.go.jp/kowan/nigori/pdf/02.PDF (pp. 1-4, 6-8)
"""
from pathlib import Path
import sys, math, bpy
from math import pi, sin, cos
from mathutils import Vector
from array import array
def rgb(col):return [(n/255)**2.2 for n in ((col>>16)&255,(col>>8)&255,col&255)]+[1.]
def skin(rings,color,top=None):
 offset=len(V);w=len(rings[0])
 for ring in rings:
  V.extend(tuple(p) for p in ring); K.extend(rgb(color)*w)
 F.append(tuple(reversed(range(offset,offset+w))))
 for r in range(len(rings)-1):
  i=offset+r*w
  for j in range(w):
   k=(j+1)%w;F.append((i+j,i+k,i+k+w,i+j+w))
 i=offset+(len(rings)-1)*w
 if top:i=len(V);V.extend(tuple(p) for p in rings[-1]);K.extend(rgb(top)*w)
 F.append(tuple(range(i,i+w)))
def panel(color,*verts):
 i=len(V);V.extend(verts);K.extend(rgb(color)*len(verts));F.append(tuple(range(i,i+len(verts))))
def ring(x,y,z,w,d,clip=0):
 u=w/2;l=d/2;t=clip
 return [(x+a,y,z+b) for a,b in ([(-u,-l+t),(-u,l-t),(-u+t,l),(u-t,l),(u,l-t),(u,-l+t),(u-t,-l),(-u+t,-l)] if t else [(-u,-l),(-u,l),(u,l),(u,-l)])]
def box(c,x,y,z,w,h,d,r=0,k=1,dz=0,top=None):
 skin([ring(x,y,z,w,d,r),ring(x,y+h,z+dz,w*k,d*k,r*k)],c,top)
def rod(c,a,b,r=.05,t=1,n=5):
 a=Vector(a);b=Vector(b);d=(b-a).normalized();p=d.orthogonal().normalized();q=d.cross(p)
 f=[(p*cos(2*pi*j/n)+q*sin(2*pi*j/n))*r for j in range(n)]
 skin([[a+v for v in f],[b+v*t for v in f]],c)
def post(c,x,y,z,h,r=.08,k=1,n=8):rod(c,(x,y,z),(x,y+h,z),r,k,n)
def rail(a,b,ht=.86,step=1.9,mesh=False):
 a=Vector(a);b=Vector(b);u=Vector((0,ht,0));n=math.ceil((b-a).length/step)
 for i in range(n+1):
  p=a.lerp(b,i/n);rod(G,p,p+u,.042)
 for r in (.33,.62,1.):rod(L,a+r*u,b+r*u,.024)
 if mesh:
  d=math.ceil((b-a).length/.21)
  for i in range(3,d+1):
   f=a.lerp(b,(i-3)/d);g=a.lerp(b,i/d);rod(G,f,g+u,.011,1,3);rod(G,f+u,g,.011,1,3)

D=0x293643;S=0x56646a;G=0x99a3a1;L=0xe4e6d9;W=0xf3f0db;B=0x213d4b;R=0xc44c2c
Y=0xf0ac29;O=0xe9742e;T=0x328882;F=0x2a706d;H=0x7c5245;A=0x95babf
sides=(-1,1)
# Model key, hull LOA and beam, freeboard, paint
frames=[["cutterDredger",66,16,1.95,12276018],["grabDredger",48,17,1.73,2315371],["trailingDredger",99,18,3.35,2514790],["bucketDredger",59,14,2.01,6637118],["backhoeDredger",43,15,1.75,2377311],["spoilBarge",53,13,1.98,7879474],["grabCoaster",71,13,2.95,1599084],["sheerCrane",72,26,2.63,1589348],["pileBarge",50,18,2.07,9254689],["workPontoon",38,13,1.43,4345430],["worksGuard",14,4,0.94,14641188],["worksCurtain",140,132,0.38,16748836]]
def lattice(a,b,w,h,n,c,square=False):
 a=Vector(a);b=Vector(b);v=(b-a).normalized()
 x=Vector((1,0,0)) if square else v.cross(Vector((0,1,0))).normalized()
 y=x.cross(v)
 for s in sides:
  for p in sides:
   off=x*s*w/2+y*p*h/2
   rod(c,a+off,b+off,.12 if max(w,h)>1 else .074)
   line=a+off
   for j in range(n):
    end=a.lerp(b,(j+1)/n)+x*s*w/2+y*p*h*(.5 if j%2 else -.5)
    rod(c,line,end,.067)
    line=end
   rod(c,a+off,a+off-y*p*h,.115)
   rod(c,b+off,b+off-y*p*h,.115)
 for s in sides:
  line=a+y*s*h/2-x*w/2
  for j in range(n):
   end=a.lerp(b,(j+1)/n)+y*s*h/2+x*w*(.5 if j%2==0 else -.5)
   rod(c,line,end,.058)
   line=end
def winch(x,z,y=None):
 y=d if y is None else y
 for s in sides:
  box(D,x+s*.86,y,z,.17,1.26,1.24,.08)
  rod(Y,(x+s*.68,y+.79,z),(x+s*.84,y+.79,z),.73,1,10)
 rod(S,(x-.72,y+.79,z),(x+.72,y+.79,z),.51,1,9)
def hull(bow=False):
 rows=[(-.5,.025,1.35),(-.44,.32,1.25),(-.32,.485,1.08),(-.23,.5,1),(.36,.5,1),(.49,.46,1),(.5,.4,1)] if bow else [(-.5,.41,1),(-.48,.5,1),(.48,.5,1),(.5,.41,1)]
 def outline(h,k):
  return [(s*w*k*b,h*m if h>=0 else h,z*l+(.049*l if h<0 and z==-.5 else 0)) for s in sides for z,w,m in (rows if s<0 else rows[::-1])]
 for col,h,H,k,K in ((0x68332c,-d*.95,.06,.78,.98),(D,.06,d*.24,.98,1),(paint,d*.24,d-.23,1,1),(D,d-.23,d,1,1)):
  skin([outline(h,k),outline(H,K)],col,0x536566 if H==d else None)
 if bow:
  box(paint,0,d,-.33*l,b*.88,.22*d,l*.19,.74,1,0,S)
 for s in sides:
  for i in range(6):
   z=l*(-.22+.13*i)
   box(D,s*.503*b,.33*d,z,.29,.67*d,1.32,.082)
   box(Y,s*.503*b,.76*d,z,.35,.09*d,1.34)
   if i in (0,2,5):
    x=s*(b*.46-.24);box(D,x,d,z,.72,.1,1.68)
    for p in sides:post(D,x,d+.09,z+p*.47,.56,.18);post(G,x,d+.64,z+p*.47,.07,.22)
  rail((s*b*.47,d+.04,-.23*l),(s*b*.47,d+.04,.417*l),.89,2.68)
  for z in (-.18*l,.274*l):winch(s*b*.396,z)
 # Anti-slip bollard strips along the barge's outboard corners.
 for i in range(-4,5):box(Y if i%2 else D,i*b*.075,d,.472*l,b*.075,.052,.29)
def cabin(x,y,z,width,depth,levels=1,c=W,mast=True):
 # Projecting visor, window mullions, bridge wings and outer gallery.
 ht=2.54 if width>3.8 else 2.1
 for i in range(levels):
  h=y+ht*i; w=width*(1 if i<levels-1 else .94)
  box(c,x,h,z,w,ht,depth,.37,.996,0,S)
  for s in sides:
   for q in range(int(w/1.26)):
    u=x+w*((q+.5)/int(w/1.26)-.5)*.91
    box(B,u,h+ht*.47,z+s*depth*.5,.93,.75,.11)
   for q in range(int(depth/1.48)):
    v=z+depth*((q+.5)/int(depth/1.48)-.5)*.87
    box(B,x+s*w*.5,h+ht*.47,v,.1,.75,.87)
  box(T if i==levels-1 else G,x,h+ht-.21,z,w+.61,.24,depth+.73,.4)
  if i>0:
   box(L,x,h,z,width+1.86,.15,depth+1.43,.47)
   rail((x-width*.5-.46,h+.15,z-depth*.5-.64),(x+width*.5+.46,h+.15,z-depth*.5-.64))
   for s in sides:rail((x+s*(width*.5+.91),h+.15,z-depth*.5-.41),(x+s*(width*.5+.91),h+.15,z+depth*.5+.37))
 y+=ht*levels
 if mast:
  post(L,x,y,z,4.22,.168,.48)
  rod(L,(x-width*.31,y+2.96,z),(x+width*.31,y+2.96,z),.087)
  box(L,x,y+4.12,z,2,.18,.31)
  for s in sides:
   post(D,x+s*width*.36,y,z+.91,1.62,.054)
   post(L,x+s*width*.36,y,z-.97,.41,.26)
def plant(x,z,w,depth,h=2.27,c=T):
 box(c,x,d,z,w,h,depth,.18,1,0,S)
 for s in sides:
  for i in range(6):box(D,x+s*w/2,d+.5+.19*i,z,.12,.11,depth*.54)
 post(S,x,d+h,z+depth*.27,.89,.27);post(D,x,d+h+.78,z+depth*.27,.22,.31)
def spud(x,z,size=16):
 box(S,x,-3,z,1.02,size+3,1.05,.13)
 box(Y,x,d,z,1.81,3.13,1.85,.19)
 for i in (0,1,2):box(D,x,size-.38-i*.59,z,1.08,.28,1.12)
 for i in range(4):box(S,x,d+.35+i*.78,z,1.9,.1,1.92)
def hold(z,depth):
 # Raised coamings and visibly heaped spoil, with dark inner faces.
 w=b*.69
 box(D,0,d,z,w,.08,depth)
 for s in sides:
  box(G,s*w/2,d,z,.46,1.6,depth)
  for i in range(9):box(H,s*(w/2+.31),d,z+depth*(i/9-.44),.34,1.54,.21,0,.52)
  box(G,0,d,z+s*depth*.5,w,1.6,.38)
 for i in range(5):
  x=.45*(-1)**i
  skin([ring(x,d+.1,z+depth*(i-2)*.178,w*.86,depth*.211,.73),ring(x*1.7,d+1.43+(i%3)*.52,z+depth*(i-2)*.178,w*.38,depth*.091,.58)],0x836854+i*0x020303,0xb79a70)

def mark(start,group):
 # A custom glTF vertex attribute keeps the working rig independent of
 # triangle order, welding and Meshopt. Static scenery uses the same GLB.
 if key!='grabCoaster':
  while len(groups)<len(V):groups.append(0)
  for i in range(start,len(V)):
   if not groups[i]:groups[i]=group
def grab(x,y,z,r=1.5):
 start=len(V)
 rod(D,(x,y,z),(x,y+2.8*r,z),.11*r)
 for s in sides:
  half=len(V)
  skin([ring(x+s*.59*r,y,z,1.11*r,1.77*r,.16*r),ring(x+s*.91*r,y+.33*r,z,1.54*r,1.77*r,.14*r),ring(x+s*.8*r,y+1.26*r,z,1.25*r,1.63*r,.13*r)],Y,O)
  for a in sides:
   rod(D,(x+a*.57*r,y+2.56*r,z),(x+s*1.14*r,y+1.14*r,z+a*.46*r),.081*r)
   rod(T,(x+s*.79*r,y+1.2*r,z+a*.61*r),(x,y+2*r,z+a*.61*r),.11*r)
  mark(half,13 if s<0 else 14)
 box(S,x,y+2.38*r,z,1.35*r,.56*r,.87*r)
 mark(start,11)
def grappleCrane(z,xh,zh,height,r):
 x=0
 post(D,x,d,z,.49,2.94,1,16);post(R,x,d+.45,z,.41,2.73,1,16)
 start=len(V)
 box(Y,x,d+.84,z,6.28,1.08,7.12,.6)
 cabin(1.72,d+1.92,z-.92,2.6,3.7,1,Y,False)
 box(O,-.8,d+1.92,z+1.66,4.5,2.26,3,.35)
 foot=(0,d+2.09,z-2.5);head=(xh,height,zh)
 lattice(foot,head,1.77,1.44,16,Y)
 for s in sides:
  knee=(s*1.58,d+8.63,z+1.68)
  for j in (-1,1):rod(Y,(s*2.52,d+1.6,z+2.85*j),knee,.221)
  rod(D,knee,(xh+.61*s,height+.39,zh),.063)
  wire=len(V)
  rod(D,(xh+.26*s,height,zh),(xh+.26*s,d+5.67+2.42*r,zh),.052)
  mark(wire,12)
 rod(O,(xh-1.1,height,zh),(xh+1.1,height,zh),.55,1,12)
 mark(start,10)
 grab(xh,d+5.67,zh,r)
def dredger():
 cabin(-3.2,d,5,6.25,11,2)
 plant(3.27,4.34,4.83,11.21,2.97)
 for s in sides:
  spud(s*5.68,29.61,22)
  winch(s*5.4,-21.35)
  rod(Y,(5.63*s,d,-26),(2.94*s,13,-28),.32)
  rod(Y,(5.63*s,d,-14),(2.94*s,13,-28),.32)
  rod(D,(2.94*s,13,-28),(s*1.23,.23,-38),.09)
 rod(Y,(-3.27,13,-28),(3.27,13,-28),.36)
 lattice((0,d+2.2,-20),(0,-.67,-40),2.27,1.09,14,O)
 rod(D,(0,d+3,-20),(0,.12,-40),.54,1,10)
 cutter=len(V)
 for i in range(6):
  a=i*pi/3
  rod(O,(1.36*cos(a),-.05+1.36*sin(a),-39),(.35*cos(a+.7),-.24+.35*sin(a+.7),-42),.31)
 rod(D,(0,-.15,-39),(0,-.3,-42),.6,.7,12)
 mark(cutter,1)
 for p,q in [((0,4,-20),(-1.4,3.3,-2)),((-1.4,3.3,-2),(0,3.2,17)),((0,3.2,17),(0,3.2,32)),((0,3.2,32),(3,.4,39)),((3,.4,39),(10,.4,51))]:
  rod(D,p,q,.49,1,10)
  for i in range(5):
   u=Vector(p).lerp(Vector(q),i/5)
   rod(Y,u,u+(Vector(q)-Vector(p)).normalized()*.16,.57,1,10)
 for i in range(5):box(O,3+i*1.7,-.17,39+2.94*i,3.47,.83,1.38,.36)
def trailing():
 cabin(0,d,-30,11.44,11.05,3)
 hold(-1,38)
 for s in sides:
  plant(s*3.76,31,5.23,8.31,4.9)
  box(R,s*3.76,d+4.84,31,3,4.21,4.52,.41,.8,1,T)
  post(D,s*3.76,d+8.86,32,1.18,.76)
 for z in (-19,-2,17):
  for dz in sides:
   rod(Y,(7.84,d,z+dz*2.68),(10.63,10.9,z),.31)
   rod(D,(10.63,10.9,z),(10.89,3.49-z*.071,z),.075)
  rod(Y,(7.81,d,z-2.5),(7.81,9.1,z-2.5),.31)
  rod(Y,(7.81,9.1,z-2.5),(10.63,10.9,z),.31)
 pts=[(7.48,5.2,-21),(10.89,4.86,-19),(10.89,3.5,-2),(10.89,2.18,17),(11.26,-.83,33)]
 for p,q in zip(pts,pts[1:]):
  rod(S,p,q,.69,1,12)
  for i in range(5):
   u=Vector(p).lerp(Vector(q),i/5)
   rod(O,u,u+(Vector(q)-Vector(p)).normalized()*.31,.78,1,12)
 box(O,11.23,-1.64,33,3.32,1.55,4,.51,.76)
def chain():
 cabin(-3.61,d,16.77,4.17,7.73,2)
 plant(3.08,16.68,4.21,8.06)
 p=(0,13.23,-3);q=(0,-1.72,-38)
 for s in sides:
  for a in (-16,3):rod(R,(4.5*s,d,a),(2.22*s,13.18,-3),.31)
  rod(R,(4.5*s,d,-27),(2.22*s,13.18,-28),.31)
  rod(R,(4.5*s,d,-17),(2.22*s,13.18,-28),.31)
  rod(S,(2.22*s,13.18,-28),(1.12*s,.68,-32),.086)
  rod(O,(2.13*s,12.68,-3),(11.72*s,4.2,2),1.04,1,5)
 rod(R,(-2.51,13.18,-28),(2.51,13.18,-28),.42)
 rod(S,(-2.53,13.19,-3),(2.53,13.19,-3),1.46,1,16)
 lattice(p,q,2.42,1.84,18,Y)
 for s in sides:
  for i in range(22):
   x,y,z=Vector(p).lerp(Vector(q),i/22)
   start=len(V)
   box(H,0,y+1.13*s-.5,z,2.1,1.09,1.18,.12,.69,-.39,S)
   mark(start,(100 if s==-1 else 122)+i)
 box(G,0,15.12,-3,8.25,.31,5.61,.33)
 for s in sides:rod(G,(s*3.97,d,-3),(s*3.97,15.12,-3),.12)
def backhoe():
 cabin(0,d,10.66,6.83,8,2)
 spud(0,19,13)
 for s in sides:spud(s*5.91,-15.39,16)
 post(S,0,d,-13,1.03,3.16,1,16)
 box(Y,0,d+.9,-12,6.4,2.23,7,.57)
 cabin(-1.99,d+3,-13.76,2.61,3.1,1,Y,False)
 box(R,0,d+3,-9.16,5.72,1.18,2,.31)
 arm=[(0,4.27,-14),(0,11.46,-19),(0,14.63,-26),(0,.82,-30)]
 start=len(V)
 for p,q in zip(arm,arm[1:]):
  rod(Y,p,q,1.14,.8,6)
  rod(S,(-1.18,p[1],p[2]),(1.18,p[1],p[2]),.59,1,10)
 for x in sides:
  for p,q in [((x,4,-15),(x,11,-21)),((x,12.41,-19),(x,15,-26)),((x,13.1,-26),(x,3,-29.9))]:
   rod(S,p,q,.133);rod(O,p,Vector(p).lerp(Vector(q),.54),.21)
 skin([ring(0,-.48,-29.31,3.14,4.1,.18),ring(0,1.6,-30.02,2.74,2.49,.18)],S,D)
 for i in range(5):box(Y,(i-2)*.56,-.31,-27.1,.36,.36,1.31)
 mark(start,2)

def sheer():
 cabin(6,d,21,7,12,2)
 plant(-5.41,20,7,13,3.57)
 for s in sides:
  p=(s*9.72,d+1,-21);q=(s*3.78,51,-48)
  lattice(p,q,3.11,3.11,17,O)
  a=(s*8.02,33,4)
  for z in (-10,12):lattice((s*9,d,z),a,1.79,1.79,10,Y)
  for j in (-1,0,1):
   rod(D,(a[0]+j*.44,a[1],4),(q[0]+j*.44,q[1],q[2]),.084)
   rod(S,(q[0]+j*.44,q[1],q[2]),(s*3.78+j*.33,19,-48),.072)
   rod(D,(a[0]+j*.39,33,4),(s*9+j*.39,d,30),.085)
  for j in range(6):box(D if j%2 else Y,s*3.78,18+j*.52,-48,2.11,.52,1.7,.23)
  for j in range(12):
   def u(k):return (s*3.78-.85*cos(k*pi/8),17.2-.85*sin(k*pi/8),-48)
   rod(S,u(j),u(j+1),.235)
  rod(D,(s*3.78,18.2,-48),u(0),.23)
  winch(9*s,29)
 rod(Y,(-8.02,33,4),(8.02,33,4),.61)
 for h in (.25,.5,.75,1):
  y=3.63+(51-3.63)*h;z=-21-27*h;w=9.72-5.94*h
  rod(O,(-w,y,z),(w,y,z),.53)
def pile():
 cabin(0,d,14.41,8,9.03,2)
 plant(-2.87,1.42,5.6,8)
 for s in sides:
  lattice((s*3.41,d,-19.8),(s*3.41,45,-20.3),2.07,2.18,18,Y)
  lattice((s*5.32,d,9.7),(s*3.41,37,-20),1.11,1.12,15,O)
  rod(S,(s*3.42,44,-20.3),(s*6.8,d,21),.092)
  post(G,s*1.89,d,-22,41,.18)
  spud(s*6.89,18.77,11)
 for j in range(10):rod(Y,(-3.41,4+j*4.52,-20),(3.41,4+j*4.52,-20),.16)
 post(H,0,-3,-22,26,1.27,1,14)
 for j in range(7):post(Y if j%2 else D,0,23+1.11*j,-22,1.11,1.86,1,10)
 for s in sides:rod(S,(s*.72,31,-22),(s*.72,45,-20),.11)
def pontoon():
 cabin(2.36,d,11,4.68,6.8,1)
 plant(-2.38,11.47,3.66,7.4)
 for j in (-8,2):box(H,0,d,j,8.6,.44,1.05)
 for layer in range(3):
  for i in range(6-layer):
   x=(i-2.5+layer*.5)*1.26;y=2.39+layer*1.07
   rod(0x824735,(x,y,-12),(x,y,5),.61,1,12)
   rod(0x2d353e,(x,y,-12.02),(x,y,-11.98),.52,1,12)
 for s in sides:
  for z in (-9,3):post(Y,s*3.98,d,z,3.59,.17)
def guard():
 box(W,0,d,0,3.11,1.44,8,.7,1,.14)
 cabin(0,d+1.27,.72,2.7,3.48,1,Y)
 panel(Y,(0,7.61,.72),(0,7.21,.72),(-.61,7.25,2.37))
def curtain():
 for s in sides:
  for x in (-66,66):
   z=s*70
   post(D,x,-.8,z,1.19,1.18,1,10)
   post(Y,x,.29,z,.57,1.14,.61,10)
   post(Y,x,.79,z,2.48,.33)
   for q in sides:rod(Y,(x+.73*q,.58,z),(x+.27*q,3,z),.081)
   for q in sides:rod(Y,(x+q*.79,4.89,z),(x-q*.79,3.39,z),.159)
   post(L,x,3.21,z,.3,.19)
 for x,z,u,v in [(-62,-66,62,-66),(62,-66,62,66),(62,66,-62,66),(-62,66,-62,-66)]:
  # The floating curtain has a dark lower skirt. Omit a middle section
  # on the outer side to leave space for the guard boat.
  for i in range(28):
   if z==v==66 and 11<=i<=16:continue
   a=Vector((x,.14,z)).lerp(Vector((u,.14,v)),i/28)
   g=Vector((x,.14,z)).lerp(Vector((u,.14,v)),(i+1)/28)
   rod(Y if i%3 else O,a,g,.38,1,7)
   rod(D,a,a.lerp(g,.062),.407,1,7)
   panel(0x437578,a,g,g-Vector((0,2.44,0)),a-Vector((0,2.44,0)))
def model():
 if key=='worksCurtain':curtain();return
 hull(key in ['trailingDredger','grabCoaster','worksGuard'])
 if key=='cutterDredger':dredger()
 if key=='grabDredger':
  grappleCrane(-7,-18,-18,27,1.61)
  cabin(3.46,d,12,6,10.45,2);plant(-3.5,12,5.61,11)
  for s in sides:spud(s*6.45,20.5,13.77)
 if key=='trailingDredger':trailing()
 if key=='bucketDredger':chain()
 if key=='backhoeDredger':backhoe()
 if key=='spoilBarge':hold(-3,35);cabin(0,d,19,6.5,6.7)
 if key=='grabCoaster':
  cabin(0,d,24,8,11,3)
  hold(-1,27)
  grappleCrane(-19,1,4,22,1.28)
 if key=='sheerCrane':sheer()
 if key=='pileBarge':pile()
 if key=='workPontoon':pontoon()
 if key=='worksGuard':guard()
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve()
out.mkdir(parents=True,exist_ok=True)
for key,l,b,d,paint in frames:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 bpy.context.preferences.filepaths.save_version=0
 V=[];F=[];K=[];groups=[]
 model()
 mesh=bpy.data.meshes.new(key)
 mesh.from_pydata([(x,-z,y) for x,y,z in V],[],F)
 mesh.update()
 obj=bpy.data.objects.new(key,mesh)
 bpy.context.collection.objects.link(obj)
 a=mesh.color_attributes.new(name='Color',type='FLOAT_COLOR',domain='POINT')
 a.data.foreach_set('color',array('f',K))
 mesh.color_attributes.active_color_index=0
 if groups:
  part=mesh.attributes.new(name='_RIG',type='FLOAT',domain='POINT')
  part.data.foreach_set('value',array('f',groups+[0]*(len(V)-len(groups))))
 mat=bpy.data.materials.new('Port works')
 mat.diffuse_color=(1,1,1,1)
 mat.roughness=.88
 mat.use_backface_culling=False
 mesh.materials.append(mat)
 if len(args)>1:
  blend=Path(args[1]).resolve()
  blend.mkdir(parents=True,exist_ok=True)
  bpy.ops.wm.save_as_mainfile(filepath=str(blend/(key+'.blend')),compress=True,copy=True)
 bpy.ops.export_scene.gltf(filepath=str(out/(key+'.glb')),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_attributes=True,export_cameras=False,export_lights=False,export_extras=False,export_materials='EXPORT')
 print('#',key,len(V),len(F))
