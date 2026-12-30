import bpy,sys,mathutils,random,json,os
import numpy as np
from pathlib import Path
os.chdir(str(Path(__file__).resolve().parent));sys.path.insert(0,os.getcwd())
from math import *
from mathutils import Vector as V
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
random.seed(1655)
R=random.uniform;choice=random.choice
vb=[];fb=[];cb=[];catalog={}
def tone(col,f=1):
 return tuple(int(min(255,(((col>>j)&255)*f))) for j in [16,8,0])
def tint(col,f):
 r,g,b=tone(col,f);return r*65536+g*256+b
def face(pts,col):
 n=len(vb)
 fb.append(list(range(n,n+len(pts))))
 vb.extend((c*x-s*z*side,-s*x-c*z*side,y) for x,z,y in pts)
 cb.extend([tone(col)]*len(pts))
def emit(name):
 if not vb:return
 m=bpy.data.meshes.new(name)
 m.from_pydata(vb,[],fb);m.update()
 ob=bpy.data.objects.new(name,m)
 bpy.context.collection.objects.link(ob)
 ar=m.color_attributes.new(name='Color',type='BYTE_COLOR',domain='POINT')
 c=np.ones((len(vb),4),dtype='f');c[:,:3]=np.array(cb)/255
 ar.data.foreach_set('color_srgb',c.ravel())
 mat=bpy.data.materials.new(name)
 mat.use_nodes=True
 shader=mat.node_tree.nodes.get('Principled BSDF')
 shader.inputs['Roughness'].default_value=.81
 nd=mat.node_tree.nodes.new('ShaderNodeVertexColor');nd.layer_name='Color'
 mat.node_tree.links.new(nd.outputs[0],shader.inputs[0]);mat.use_backface_culling=False
 if name=='pier-luminaires':
  shader.inputs['Emission Color'].default_value=(1,.68,.24,1)
  shader.inputs['Emission Strength'].default_value=2.0
 m.materials.append(mat)
 catalog[name]=[len(vb),sum(len(v)-2 for v in fb)]
 vb.clear();fb.clear();cb.clear()
def add(q,a,b,theta=0):
 x,z=q;return x+a*cos(theta)-b*sin(theta),z+a*sin(theta)+b*cos(theta)
def rect(q,l,w,a):
 return [add(q,l*i/2,w*j/2,a) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]]
def slab(q,y,h,col,top=None,base=True):
 for i,(a,b) in enumerate(zip(q,q[1:]+q[:1])):
  face([(*a,y),(*b,y),(*b,y+h),(*a,y+h)],tint(col,.94+(i%3)*.03))
 face([(*a,y+h) for a in q],top or tint(col,1.08))
 if base:face([(*a,y) for a in q[::-1]],tint(col,.66))
def box(q,y,l,w,h,col,a=0,top=None,base=False):
 slab(rect(q,l,w,a),y,h,col,top,base)
def cylinder(q,y,r,h,col,n=8):
 slab([(q[0]+r*cos(i*2*pi/n),q[1]-r*sin(i*2*pi/n)) for i in range(n)],y,h,col,base=False)
def line(a,b,y,w,h,col,left=0):
 q=lerp(a,b,.5);t=angle(a,b)
 box(add(q,0,left,t),y,dist(a,b),w,h,col,t)
def angle(a,b):return atan2(b[1]-a[1],b[0]-a[0])
def lerp(a,b,t):return tuple(x*(1-t)+y*t for x,y in zip(a,b))
def rail(a,b,y,w,h,col):
 l=dist(a,b);ang=angle(a,b)
 for i in range(3):
  line(a,b,y+h*(i/3+.29),w,w,col)
 for i in range(ceil(l/2.8)+1):
  box(lerp(a,b,i/ceil(l/2.8)),y,w*1.3,w*1.3,h,col,ang)
def tree(q,ht,r0):
 r=r0*R(.8,1.1);col=choice([0x2e513e,0x405e3d,0x536a40,0x485637,0x2c4a3f,0x677747])
 d=R(0,pi);a=[];b=[]
 for i in range(5):
  phi=d-2*pi*i/5
  a.append((*add(q,r,0,phi),ht+.65*r))
  b.append((*add(q,r*.74,0,phi+.42),ht+1.5*r))
 low=(*q,ht-r*1.0);top=(*add(q,r*.18,0,d),ht+r*R(1.86,2.2))
 for j in range(5):
  k=j-1
  face([a[k],a[j],b[j]],tint(col,R(.9,1.14)))
  face([a[k],b[j],b[k]],tint(col,R(.87,1.04)))
  face([b[k],b[j],top],tint(col,R(1.06,1.27)))
  face([a[j],a[k],low],tint(col,.68))

# Visual harbour models for the alternate island calls. Each local u-axis
# runs along the existing simulator shoreline, v positive inland.
deck=3.02
washed=[0xbfbbae,0xc5bfaf,0xbcb8ad,0xb6b5af]
stone=[0x817f76,0x87867e,0xa19c8e,0x9a988e]
white=0xe8e3d6; dark=0x3c464c; ocean=0x4d7480
rubber=0x282e30; yellow=0xd5a346
def surf(p,y,col):
 face([(*v,y) for v in p],col)
def strip(a,b,y,width,col):
 surf(rect(lerp(a,b,.5),dist(a,b),width,angle(a,b)),y,col)
def pad(u,v,l,w,col,y=deck+.027,t=0):
 surf(rect((u,v),l,w,t),y,col)
def curb(a,b):
 line(a,b,deck,.59,.51,0x979591)
 for i in range(int(dist(a,b)/2)):
  x=add(a,2*i+1,0,angle(a,b))
  box(x,deck+.51,.97,.58,.03,yellow if i%2 else 0x363535,angle(a,b))
def lamp(p,h=12,t=0):
 cylinder(p,deck,.34,1.2,0x858785,6);cylinder(p,deck+1,.156,h-1,0x697276,7)
 box(p,deck+h,3.2,.22,.15,dark,t)
 for i in [-1,1]:
  q=add(p,1.3*i,0,t)
  box(q,deck+h+.1,.95,.78,.24,0x575b5f,t,base=True)
  box(q,deck+h-.05,.76,.76,.14,0xfed87e,t,base=True)
def building(p,l,w,h,t=0,hall=True,roof=0x879398,base=deck):
 def q(u,v):return add(p,u,v,t)
 pad(*add(p,.7,.6,t),l+1.64,w+1.33,0x827f74,base+.039,t)
 box(p,base-.23,l,w,h+.23,0xd5d0bf if hall else 0xa5a8a6,t)
 box(p,base+.08,l+.12,w+.16,.57,0x777c78,t)
 if hall:
  for j in [-1,1]:
   box(q(0,j*(w*.5+.12)),base+1.39,l-.84,.18,h-2.29,ocean,t)
   for i in range(ceil(l/2.5)):
    box(q(-l*.5+.52+2.4*i,j*(w*.5+.21)),base+1.2,.18,.23,h-1.38,white,t)
   for i in range(3):
    box(q((i-1)*l*.3,j*(w*.5+1.49)),base,.25,.25,h-.61,0xdad8cf,t)
   box(q(0,j*(w*.5+1)),base+h-.75,l+1,2.3,.26,0x99a09b,t,base=True)
   box(q(0,j*(w*.5+1.33)),base+h-.69,l+1,1.9,.10,0xd9cebe,t,base=True)
   for i in [-1,1]:
    box(q(j*l*.5,i*w*.285),base+1,w*.08,w*.32,1.65,ocean,t)
   box(q(j*l*.5,0),base,.19,w*.23,2.81,dark,t)
   for i in [-1,1]:box(q(j*(l*.5+.13),i*w*.056),base+.25,.08,w*.096,2.36,0x617983,t)
 else:
  for j in [-1,1]:
   for i in range(ceil(l/7)):
    box(q((i+.5)/ceil(l/7)*l-l/2,j*w*.501),base+.01,l/ceil(l/7)-1,.09,h*.73,0x7b8588,t)
   box(q(0,j*w*.501),base+h*.8,l*.94,.14,.7,dark,t)
 rise=.85 if hall else 1.3
 for j in [-1,1]:
  a=q(-l*.5-.64,0); b=q(l*.5+.64,0); d=q(-l*.5-.64,j*(w*.5+.55));e=q(l*.5+.64,j*(w*.5+.55))
  face([(*a,base+h+rise),(*b,base+h+rise),(*e,base+h),(*d,base+h)],tint(roof,.95 if j==1 else 1.04))
  line(d,e,base+h-.28,.26,.34,white)
  A=q(j*l*.5,-w*.5);B=q(j*l*.5,w*.5);C=q(j*l*.5,0)
  face([(*A,base+h),(*B,base+h),(*C,base+h+rise)],0xc8c7be)
 box(p,base+h+rise,l+1.2,.33,.13,white,t)
 for u in [-l*.25,l*.22]:box(q(u,0),base+h+rise,1.9,1.5,.51,0x989a94,t)
def van(p,a=0,truck=False):
 def q(x,z):return add(p,x,z,a)
 col=choice([white,0xbbbfc3,0x9e9e9c,0x446678,0x586370,white])
 pad(*add(p,.2,.18,a),5,2.34,0x747570,deck+.084,a)
 box(p,deck+.32,4.8,2.1,.92,col,a)
 box(q(.13,0),deck+1.21,3.33,1.91,.65,0x3b545e,a)
 box(q(.14,0),deck+1.81,3.31,1.99,.19,col,a)
 for u in [-1.55,1.55]:
  for v in [-1,1]:
   box(q(u,v),deck,.74,.25,.7,rubber,a)
   box(q(u,v*1.13),deck+.17,.34,.03,.33,0x9c9c97,a)
 if truck:box(q(-3.18,0),deck+.78,5.63,2.31,2.69,white,a)
def palm(p,h):
 top=deck+h
 cylinder(p,1,.22,top-1,0x815b37,6)
 for i in range(8):
  t=pi*i/4;A=(*p,top);B=(*add(p,1.4,-.7,t),top+.68);C=(*add(p,1.4,.7,t),top+.69);D=(*add(p,3.8,0,t),top-R(.3,1.65))
  col=choice([0x47733e,0x3c6936,0x506334,0x4c803b]);face([A,B,C],col);face([B,C,D],col)
def pier(L):
 for i in range(ceil(L/17)):
  n=ceil(L/17);l=L/n;x=l*(i+.5)
  box((x,.22),-.41,l-.03,.76,3.40,choice(stone))
  box((x,-.162),.05,l-.02,.09,.97,0x555c52)
  box((x,1.7),deck-.2,l-.024,3.75,.24,choice(washed))
  box((x,-.36),.45,1.55,.49,2.08,0x363e40)
  box((x,-.71),.11,2.11,.45,2.67,rubber)
  for j in range(3):box((x+(j-1)*.73,-.96),.38,.1,.055,2.14,0x3e4342)
  for j in range(2):
   box((x+l*(.28 if j else -.28),.69),deck+.04,l*.39,.23,.17,yellow if i%3==0 else 0x747578)
  y=deck+.04
  if i%2==0:
   box((x,1.43),y,1.4,1,.12,dark)
   cylinder((x,1.43),y+.1,.338,.76,0x242928,8)
   box((x-.18,1.43),y+.81,1.16,.87,.19,yellow)
  if i%4==2:
   x+=l*.28
   for k in [-.42,.42]:box((x+k,-.36),.21,.09,.13,3.41,0xc5963d)
   for k in range(10):box((x,-.37),.41+.33*k,.84,.1,.081,0xcb9d45)
 pad(L/2,4,L-.6,.18,0xe4b247)
 emit('Quay')
def wave(a,b,w,tall=True):
 l=dist(a,b); ang=angle(a,b);n=ceil(l/13);span=l/n
 for i in range(n):
  q=lerp(a,b,(i+.5)/n)
  box(q,-.47,span-.025,w,3.68,choice(stone),ang,choice(washed))
  if tall:box(add(q,0,w*.31,ang),3.21,span-.057,1.61,1.81,0xaba89e,ang)
  for j in range(6 if tall else 3):
   v=add(q,R(-span/2,span/2),w*(.51+R(.02,.47)),ang)
   box(v,R(.15,1.87),R(2,3.9),R(1.86,3.62),R(.86,1.64),choice(stone),R(-pi,pi))

def lane(u1,u2,v,w):
 pad((u1+u2)/2,v,u2-u1,w,0x96968e,deck+.044)
 for j in [-1,1]:pad((u1+u2)/2,v+j*(w*.5-.45),u2-u1,.18,white,deck+.06)
 for i in range(floor((u2-u1)/8)):pad(u1+i*8+2,v,3.1,.21,white,deck+.062)
def labelBay(u,v,W,N):
 for i in range(N+1):pad(u,v+i*3.5,W,.17,white,deck+.074)
 pad(u+W*.5,v+N*1.75,.17,N*3.5,white,deck+.074)
def bins(u,v,n,tall=1):
 for j in range(n):
  for z in range(tall):
   color=choice([0x8c4436,0xb6763b,0x597985,0xd1c7af,0x804737,0x557264])
   h=deck+z*2.65
   box((u+j*6.37,v),h,6.1,2.45,2.61,color)
   for f in range(6):box((u+j*6.37-2.66+f,v-1.23),h+.12,.13,.08,2.34,tint(color,.8))
def concrete(L,w):
 for i in range(ceil(L/16)):
  n=ceil(L/16)
  for j in range(ceil(w/16)):
   m=ceil(w/16)
   pad((i+.5)*L/n,(j+.5)*w/m,L/n-.068,w/m-.068,choice(washed),deck+.008)
def rib(p,h,t):
 for i in [-1,1]:box(add(p,0,i*1.12,t),h+.14,6.5,.26,.5,white,t)
 box(p,h,6.7,2.1,.56,0x476a7b,t)
 box(p,h+.5,5.8,2,.23,white,t)
 box(p,h+.63,2.2,1.35,.94,0x547784,t)
 box(p,h+1.54,2.5,1.58,.29,white,t)
 cylinder(p,h+1.8,.055,2.41,0xb1b3ae,5)
def rockreef(pts,sgn):
 # Fringing coral, an optical cue only. Join adjacent strips with bisectors.
 prev=None
 def along(i):
  t=angle(pts[max(i-1,0)],pts[min(i+1,len(pts)-1)])
  return (-sin(t)*sgn,cos(t)*sgn)
 for index,(a,b) in enumerate(zip(pts,pts[1:])):
  d=dist(a,b);n=ceil(d/9);t=angle(a,b)
  for i in range(n):
   p=lerp(a,b,i/n);x,z=lerp(along(index),along(index+1),i/n)
   q=[(p[0]+x*j,p[1]+z*j) for j in [R(-8,4),R(8,14),R(15,23),R(25,41),R(44,65),R(71,93)]]
   if prev:
    for j in range(len(q)-1):
     col=[0x186679,0x278488,0x58b1ac,0x58aaa0,0x598e79][j]
     surf([prev[j],q[j],q[j+1]],.11,tint(col,R(.87,1.03)))
     surf([prev[j],q[j+1],prev[j+1]],.11,tint(col,R(.88,1.06)))
   prev=q
   for j in range(6):
    a0=add(p,R(-6,6),sgn*R(8,82),t)
    plot=[add(a0,R(1.6,6.2),0,k*pi/3) for k in range(6)]
    surf(plot,.16+R(0,.03),choice([0x43564c,0x2e846b,0x67aa99,0x91cdc5,0x80a395]))
 emit('ReefTint')
def grove(u,v,l,w,count,y=2.1):
 for i in range(count):
  p=(u+R(-.5,.5)*l,v+R(-.5,.5)*w)
  r=R(2.8,6.8)
  tree(p,y,r)
  surf([add(p,r*R(.99,1.42),0,k*pi/3) for k in range(6)],y+.055+R(0,.032),choice([0x485739,0x526d45,0x717a4d,0x6d734c]))
def inobe():
 # Narrow causeway to an isolated quay; apron flares around the silo compound.
 slab([(0,0),(-2,34),(-3.8,65.3),(237.8,64.9),(237.8,54.9),(239.43,21),(218,0)],-.36,deck+.36,0x858477,0xafa998,False)
 concrete(217.95,64.9)
 lane(7,236,59.4,9)
 curb((2,64.9),(96,64.9));curb((110,64.9),(192,64.9))
 labelBay(42,19,10,8);labelBay(58,19,10,8)
 for i in range(4):van((43+i%2*15,22.4+(i%3)*7))
 van((101,8),truck=True);van((148,39),truck=True)
 for u in [14,110,167,225]:lamp((u,52),12)
 for u in [18,172]:lamp((u,6),10)
 bins(9,53,4);bins(126,51,3)
 emit('Apron')
 # Open waiting shelter on columns. Windbreak containers and ticket van.
 pad(81,27,18,11,0x938f84,deck+.041)
 for y in [22,32]:
  for u in [73.2,78.4,83.6,88.8]:
   box((u,y),deck,.41,.41,3.42,0xbaafa1)
   box((u,y),deck,.69,.69,.48,0x9b998d)
  box((81,y),deck+3.35,17,.33,.37,white)
 box((81,27),deck+3.65,17.82,11.04,.49,0xd6d2c5,base=True)
 for i in range(5):box((75+i*3,27),deck+4.13,.1,10.8,.09,0x989990)
 for u in [75.3,81,86.7]:
  for y in [25,29]:
   box((u,y),deck+.54,3.6,.58,.13,0x9e7453)
   for side0 in [-1,1]:box((u+side0*1.3,y),deck,.18,.42,.56,0x4c5254)
 bins(76,36.1,2);van((93,24),pi*.5)
 box((81,37),deck,13,5,.11,0x989794)
 pad(81,16,23,4,0x9b9993)
 for i in range(6):pad(77+i*1.6,16,.67,3.8,white,deck+.056)
 for j in [-1,1]:box((86+j*3,39),deck,1.6,1.13,1.1,0x756857)
 emit('Terminal')
 # Shore-transfer silos, pipes and low sheds.
 pad(195,31,48,44,0x969691)
 for q in [(189,38),(202,38)]:
  cylinder(q,deck,5.91,19,0xd9d9cd,16)
  for i in [1,12,18]:cylinder(q,deck+i,6.03,.22,0xa4a79e,16)
  cylinder(q,deck+19,4.5,1.45,0xb8bbb7,16)
  cylinder(q,deck+20.45,1.93,1.2,white,9)
  for j in [-1,1]:cylinder(add(q,6,j*.37),deck,.12,20,0x7b807f,5)
  for i in range(24):box(add(q,6.12,0),deck+.71*i,.12,.86,.086,0x808381)
  cylinder(add(q,0,-6.18),deck,.16,21,0x949492)
 box((195.5,38),deck+20,19,1.84,.67,0xadada4)
 rail((185,37),(206,37),deck+20.5,.088,.95,0xa99f88)
 building((208,17),14,9,4,hall=False,roof=0x728981)
 building((223,36),14,8,4,hall=False,roof=0x80959c)
 for i in range(2):box((176+i*2.2,21),deck+.3,.74,26,.62,0x837c68)
 for x in [173,211]:
  rail((x,10),(x,47),deck,.14,2.1,0x666a6a)
 emit('SiloCompound')
 path=[(238,59.9),(275,59.9),(297,57.4),(316,53.4),(337,45.1),(354,35.8),(375,20)]
 for a,b in zip(path,path[1:]):
  line(a,b,-.4,9.54,deck+.4,0x888781)
  strip(a,b,deck+.049,8,0x949088)
  strip(a,b,deck+.058,.18,white)
  for j in [-1,1]:line(a,b,deck, .27,.63,0xb1aba0,4.33*j)
  if a[0] in [275,316,354]:lamp(add(a,0,3.9),9,pi*.5)
 emit('Causeway')
 for a,b,w in [((-287,77),(-110,255),13.6),((-258,-213),(-157,-384),13.3),((-72,111),(-3,46),11),((201,65),(201,136),7),((104,65),(104,90),5.25),((153,205),(94,142),6),((311,206),(154,206),10),((301,-78),(318,-121),10)]:
  wave(a,b,w,w>10)
 emit('Breakwaters')
 for q in [(161,194),(195,194),(262,194)]:rib(q,.18,pi)
 slab([(276,92),(270.9,198),(316,198),(316,92)],1.98,1.04,0x8f908f,0xa29f93,False)
 for i in range(8):van((281+R(1,15),98+i*11),pi/2)
 for x,z in [(284,114),(282,150),(289,190)]:lamp((x,z),10)
 emit('InnerBasin')
 grove(403,-21,24,96,37)
 grove(489,-32,50,204,88);grove(423,81,64,27,44)
 for i in range(5):palm((384+6*i,17-5*i),R(5,8))
 for a,b in [((373,20),(395,1)),((395,1),(401,-111)),((395,1),(436,47)),((436,47),(443,162))]:
  strip(a,b,2.25,7.36,0x84817b);strip(a,b,2.32,.15,white)
 for x,z,t in [(428,22,1.09),(452,131,.68),(436,-31,.78),(469,-47,.78),(401,-93,1.13)]:
  building((x,z),R(14,23),R(7,14),7,t,False,choice([0x97705e,0xabafab,0x889394]),2.1)
 emit('Hills')
 rockreef([(-193,-281),(-7,-299),(148,-312),(192,-229),(180,-109),(228,-99),(242,7)],-1)
def chabana():
 # Ferry lane and waiting hall face the inner channel to the north-east.
 slab([(0,0),(188,0),(189,28.7),(245,84.5),(115,124),(102,119),(35,102),(-33,81),(-112,41),(-108,19.3),(-20.2,22.33)],-.56,deck+.56,0x888985,0xb6b1a5,False)
 concrete(188,78)
 lane(-25,211,61,9.5)
 lane(14,88,80,7.4)
 curb((0,4),(62,4));curb((115,4),(180,4))
 for a,b in [((-103,36),(29,99)),((29,99),(90,128)),((86,125),(96,65)),((211,61),(242,92)),((242,92),(316,77)),((316,77),(365,64))]:
  line(a,b,1.67,8.95,1.412,0x8c8b82);strip(a,b,deck+.098,8.83,0x828178);strip(a,b,deck+.118,.17,white)
 labelBay(153,35,16,5);labelBay(160,72,12,3)
 for i in range(6):van((153+R(-.85,.85),36.7+i*3.5),pi if i%2 else 0)
 for x,v in [(182,37),(188,51),(168,72),(186,76),(138,71),(53,87)]:van((x,v),truck=True)
 bins(126,78,3);bins(15,91,2)
 for q in [(26,55),(85,55),(130,55),(182,53),(64,8),(176,8),(-49,40)]:lamp(q,11)
 for q in [(28,50),(52,50),(67,49),(126,91),(140,91),(197,83)]:palm(q,R(4,7))
 emit('Apron')
 building((107,34.75),11,21,4.65,roof=0xd0cbc0)
 # Container counters on the seaward side near the waiting area.
 for u in [100.8,113.2]:
  box((u,14.5),deck,6.24,2.45,2.71,0xc7cccc)
  box((u,13.26),deck+.77,4.34,.1,1.48,0x4f6872)
  box((u,13.13),deck+.79,4.97,.48,.13,white)
  box((u,12.87),deck+2.36,5.96,1.28,.16,0x547f91)
  box((u,14.5),deck+2.68,6.35,2.56,.13,white)
 pad(107,19,18,6,0xa09f94)
 for j in [-1,1]:
  box((107+4*j,18),deck,1.68,1.12,.82,dark)
 for i in range(7):pad(103+i*1.37,49,.68,7.6,white,deck+.125)
 emit('Terminal')
 building((73,92),21.5,13,5.6,hall=False,roof=0x616e73)
 building((82,107),9,7,3.7,hall=False,roof=0x6d7472)
 for i in range(3):rib((8+9*i,151-14*i),.18,pi/3)
 emit('InnerBasin')
 for a,b,w in [((353,51),(332,-123),6.82),((332,-123),(330,-211),7.44),((330,-211),(345,-336),7.23)]:
  wave(a,b,w,True)
 # Northern rock armour line and inner spur do not mark navigable limits.
 for a,b in [((-115,42),(-38,81)),((-65,175),(-83,201))]:
  wave(a,b,4.6,False)
 emit('Breakwaters')
 grove(168,177,31,86,37);grove(144,160,21,35,21);grove(286,147,77,36,40)
 grove(248,248,93,72,60);grove(123,245,58,53,20)
 for a,b in [((195,99),(142,133)),((142,133),(96,187)),((142,133),(205,121)),((205,121),(303,107))]:
  strip(a,b,2.22,6.66,0x838278);strip(a,b,2.27,.17,white)
 for x,z,t in [(213,191,.98),(181,211,.19),(266,208,-.48),(110,192,.42),(276,229,.18),(156,246,-.3)]:
  building((x,z),R(10,19),R(8,12),R(6,9),t,False,choice([0x97705e,0xa6adab,0x879394]),2.1)
 for x,z in [(121,133),(174,129),(179,141),(168,148),(146,160),(196,155),(208,143),(148,147),(188,217)]:palm((x,z),R(5,9))
 emit('Hills')
 rockreef([(-562,-115),(-408,-101),(-314,-106),(-162,-312),(-96,-355),(58,-334),(137,-350),(222,-270),(256,-56),(284,3)],-1)
for key,dx,dz,side in [('inobe',.001086*94404.714064,.001734*110950,-1),('chabana',.001023*94404.714064,.001454*110950,1)]:
 bpy.ops.wm.read_factory_settings(use_empty=True)
 L=hypot(dx,dz);c=dx/L;s=dz/L
 catalog={}
 pier(L)
 (inobe if key=='inobe' else chabana)()
 print('collections',catalog)
 Path(key+'-model.json').write_text(json.dumps(catalog))
 bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(key+'.blend'),compress=True,copy=True)
 bpy.ops.export_scene.gltf(filepath=os.path.abspath(key+'.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_extras=False,export_materials='EXPORT')
