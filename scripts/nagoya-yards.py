"""Rebuild the five Nagoya waterfront GLBs. Run with Blender 4.5 in background.
Dimensions in metres. See NAGOYA-YARDS.md for sources and uncertainties.
"""
import bpy,random,json,os
import numpy as np
from pathlib import Path
os.chdir(Path(__file__).resolve().parent.parent/'assets'/'nagoya')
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

# Nagoya public waterfront and commercial piers. Each local u-axis
# runs along the existing simulator shoreline, v positive inland.
deck=2.95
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

# Numbers on each pier's landward fence. Generic painted signs only.
def marker(x,v,k):
 for i in (-1,1):box((x+i*2.15,v),deck,.16,.18,4.15,dark)
 box((x,v),deck+2.15,5.1,.26,2.48,0x204962)
 for j,c0 in enumerate(k):
  xx=x+(j-(len(k)-1)/2)*1.43
  shape={'0':'abcedf','1':'bc','2':'abged','3':'abgcd','8':'abcdefg','V':'fbedc','R':'afegb','T':'af','S':'afgcd'}
  if c0 in ['V','T','R']:
   if c0=='V':
    for j in (-1,1):beam((xx+.54*j,v-.17,deck+4.32),(xx,v-.17,deck+2.43),.16,white)
   if c0=='T':
    box((xx,v-.17),deck+4.11,1.12,.1,.18,white);box((xx,v-.17),deck+2.38,.15,.1,1.87,white)
   if c0=='R':
    box((xx-.48,v-.17),deck+2.39,.14,.1,1.87,white)
    for y in [3.36,4.19]:box((xx,v-.17),deck+y,1,.1,.15,white)
    box((xx+.42,v-.17),deck+3.42,.15,.1,.86,white)
    beam((xx,v-.17,deck+3.41),(xx+.53,v-.17,deck+2.39),.16,white)
   continue
  for l in shape.get(c0,''):
   u,h,w,d={'a':(0,.91,1.12,.15),'g':(0,0,1.12,.15),'d':(0,-.91,1.12,.15),'b':(.49,.46,.14,1),'c':(.49,-.46,.14,1),'f':(-.49,.46,.14,1),'e':(-.49,-.46,.14,1)}[l]
   box((xx+u,v-.15),deck+3.36+h-d/2,w,.082,d,white)
def apron(x,z,l,d,k,fence=True):
 box((x+l*.5,z+d/2),-.66,l,d,deck+.66,0xa4a29b,top=0x929188)
 n=ceil(l/17)
 for i in range(n):
  p=x+l*(i+.5)/n
  box((p,z+.45),.05,l/n-.04,1.,deck-.18,choice(stone))
  box((p,z+.4),deck-.24,l/n-.04,.95,.28,choice(washed))
  pad(p,z+3.5,l/n-.04,6,choice(washed))
  pad(p,z+2.62,l/n-.1,.23,yellow)
  if i%2==1:pad(p,z+11,4,.26,white)
  if i%4==0 and p>24:lamp((p,z+d-3),14)
 if fence:
  line((x,z+d-.8),(x+l,z+d-.8),deck,.12,2,0x768081)
  for i in range(n*3):
   p=x+l*i/n/3
   box((p,z+d-.8),deck,.135,.16,2.4,dark)
   if i%2:pad(p,z+12,4,.17,white)
 marker(x+l/2,z+d-2,k)
def trailer(q,a=0,agv=False):
 col=choice([0xc2c6c4,0xf2e8da,0x9a634e,0x7a9b9b,0x598091,0xe3e4ce])
 at=lambda u,v:add(q,u,v,a)
 box(q,deck+.38,13.15,2.52,.80,0xd09239 if agv else dark,a)
 for i in (-4.5,4.5):
  for j in (-1,1):box(at(i,j*1.14),deck,2,.37,.86,rubber,a)
 if not agv or R(0,1)>.52:box(q,deck+1.17,12.2,2.46,2.56,col,a)
def sorami():
 apron(0,0,213,42,'V1',False);apron(215,-32,217,73,'V2',False)
 box((241,82),1.85,322,84,1.105,0x868585);box((248,145),1.85,248,42,1.12,0x888682)
 for i in range(9):pad(117+i*11,121,8,.22,white,3.026)
 for i in range(2):box((180+i*13,-.7),.24,2,.52,2.22,dark)
 for z in (4,31,69,114):pad(350,z,138,.2,white)
 for i in range(14):
  x=274+i*9.6
  pad(x,58,31,.18,white,deck+.032,-1.72)
  for z in (47,64,94):
   if i<10 or z<80:trailer((x,z),-1.74)
 for j in range(3):
  for i in range(8):van((160+i*5.8,7+j*9),1.33)
 # Terminal rises above a covered elevated passenger path to V2.
 building((205,86),36,32,12,-.14,True,0x8c998e)
 box((205,86),deck+13,23,16,.8,0x98a994)
 building((106,65),45,48,8,-.61,False,0x919c9c)
 building((174,169),64,17,8,-.14,False,0xa7b3bd)
 for a,b in [((223,78),(270,74)),((270,74),(293,-27)),((293,-27),(361,-27))]:
  for i in range(5):
   q=lerp(a,b,i/4)
   box(q,deck,.51,1.43,5.45,0xabb6b7)
  line(a,b,deck+5.34,4.2,2.7,0x6f929e)
  line(a,b,deck+8.03,4.5,.35,0x8cbfc6)
  line(a,b,deck+6.3,4.3,1.18,0x497481)
 for x,z in [(14,0),(422,-32)]:
  box((x-5,z+12),deck,11,21,.41,0x636d71)
  for t in (-10,0):
   box((x+t,z+10),deck,.5,20,1.18,yellow)
   box((x+t,z+3),deck,1.15,2.,4.7,0x6392a2)
  pad(x-5,z+13,15,.25,white,deck+.46,pi/2)
 for i in range(7):
  p=(351+i*6,139);cylinder(p,2.48,.35,6.2,0x625440,5);tree(p,8,2.8)
 emit('VehicleTerminal')
def kinjo():
 for x,k in [(0,'80'),(200,'81')]:
  apron(x,0,200,68,k)
  for i in range(5):pad(x+22+45*i,40,.17,50,white)
 box((191,127),1.9,357,106,1.05,0x83807d)
 for i in range(9):pad(35+53*i,71,4,.17,white)
 building((35,111),49,35,10,.06,False,0x9a9892)

 for i in range(8):lamp((80+48*i,144),18)
 for j in range(5):
  for i in range(10):
   if i+j<3:continue
   trailer((232+i*13,96+j*10),-.49)
 emit('CarApron')
 car=[0xe4e7e4,0xdfdfd8,0x444b51,0xb5b6b4,0x5c7378,0xdccec0]
 for j in range(6):
  for i in range(35):
   q=(76+j*14.5,87+2.45*i)
   box(q,deck+.09,4.55,1.82,1.01,choice(car));box(q,deck+1.07,2.83,1.74,.49,0x41515a);box(q,deck+1.54,2.53,1.69,.11,0xd9d8ce)
 emit('VehicleRows')

def beam(a,b,d,col):
 a,b=V(a),V(b);q=(b-a).normalized();u=q.cross(V((1,0,0)))
 if u.length<.01:u=q.cross(V((0,1,0)))
 u.normalize();v=u.cross(q).normalized()
 v0=[u*(i*d/2)+v*(j*d/2) for i,j in [(-1,1),(1,1),(1,-1),(-1,-1)]]
 for i in range(4):face([tuple(a+v0[i-1]),tuple(a+v0[i]),tuple(b+v0[i]),tuple(b+v0[i-1])],tint(col,.93+i*.032))
red=0xc35137;sil=0xc8c9c4
def gantry(x,reach,span,up=True):
 y=deck;front=5;rear=front+span
 lift=44 if span>20 else 33
 for foot in [front,rear]:
  box((x,foot),y+.87,22,2.34,2.1,red)
  for i in (-1,1):
   box((x+i*8,foot),y,5.6,2.64,.97,dark)
   beam((x+i*8,foot,y+2),(x+i*5,foot,y+lift),2.12,white)
   beam((x+i*8,foot,y+5),(x-i*5,foot,y+lift),.87,red)
  box((x,foot),y+lift-1.5,16,2.69,2.1,red)
 for i in (-1,1):
  tx=x+4.15*i
  A=(tx,front,y+lift);B=(tx,rear+19,y+lift);C=(tx,front+4,y+lift+25)
  beam(A,B,2.65,red)
  beam(C,(tx,front+3,y+lift),1.9,white);beam(C,(tx,rear-4,y+lift),1.32,red);beam(C,B,.39,dark)
  tilt=radians(73 if up else 1.8)
  def tip(k):return tx,front-reach*k*cos(tilt),y+lift+reach*k*sin(tilt)
  for k in range(6):
   beam(tip(k/6),tip((k+1)/6),2.02,[red,white][k%2])
   if i==1:beam(tip(k/6),(tx-8.3,)+tip(k/6)[1:],.37,red)
  for k in [.48,.9]:beam(C,tip(k),.26,dark)
  beam((tx,front,y+11),(tx,rear,y+lift-2),1.18,white)
 box((x,rear+3),y+lift+1,13,17,8,white,top=0x818581,base=True)
 box((x,rear+3),y+lift+3.1,13.3,17.2,1.2,0x497485)
 box((x,front+4),y+lift+25,10,.98,.69,red)
 box((x-6,front+1),y+lift-6,3.1,3.55,4.6,0x517985,base=True)
 box((x-6,front+1),y+lift-6.2,3.4,3.83,1,white,base=True)
 for i in (-1,1):
  for j in (-1,1):box((x+i*1.2,front+8+j*4.8),y+lift-15,.09,.09,14.68,dark)
 box((x,front+8),y+lift-16,2.45,11,.92,yellow,base=True)
def transfer(x,v):
 for j in [-1,1]:
  for i in (-3,3):
   box((x+i,v+j*11.2),deck,2.8,1.35,1.55,dark)
   beam((x+i,v+j*11.2,deck+1.55),(x+i*.72,v+j*11.2,deck+18),1.0,white)
  box((x,v+j*11.2),deck+1.4,8,1.03,1.67,red)
 for dx in (-2.3,2.3):box((x+dx,v),deck+17,1.6,24.5,1.78,red)
 box((x,v-5),deck+18.8,6.6,5.4,2.33,0x4c7581)
def boxes(x0,n,rows):
 colors=[0x9a483c,0xac5444,0x9c8a68,0x875940,0x497285,0x336369,0x5b756d,0xc2c6c3,0x787d81]
 for i in range(n):
  x=x0+i*13.1
  for j in range(rows):
   v=86+floor(j/5)*32+(j%5)*2.75
   if R(0,1)<.19:continue
   h=choice([2.55,5.13,7.71,7.71,10.28]);shade=choice(colors)
   box((x,v),deck,12.2,2.45,h,shade)
   if h>4:pad(x,v,12.36,2.61,0x444c51,deck+2.56)
def yard(east):
 box((445 if east else 375,147),1.9,876 if east else 731,164,1.05,0x83807d)
 if east:
  # Two older gantries on R3. R2 is under reconstruction. R1 carries two newer units.
  for x,l,k in [(0,250,'R3'),(250,300,'R2'),(550,347,'R1')]:apron(x,0,l,69,k)
  spans=[(47,44,17),(143,44,17),(659,61,30.5),(786,61,30.5)]
  for x in range(275,524,12):
   box((x,21),deck,9,2,1.3,0xa6957c)
   box((x,3.9),deck,5,.72,1.37,0xc6894f)
   box((x+5.4,3.9),deck,5,.72,1.37,white)
  boxes(23,16,22);boxes(585,22,20)
  building((412,128),80,48,15,.015,False,0x919490)
  for i in range(4):van((418+i*16,84),.12,True)
  for j in range(15):trailer((311+j*15,196),-.82)
 else:
  for x,l,k in [(0,351,'TS1'),(351,401,'TS2')]:apron(x,0,l,72,k,False)
  spans=[(u,61,30.5) for u in (117,182,251,529,607,675)]
  boxes(26,52,25)
  for i in range(25):transfer(54+i%5*136+R(0,68),92+i//5*32)
  for i in range(34):trailer((43+i%17*38,49+8*(i//17)),0,True)
  for j in range(5):pad(375,43+j*6.03,735,.14,white)
 l=897 if east else 752
 for i in range(ceil(l/165)):lamp((45+i*155,75),25)
 for j in range(5):pad(l/2,106+j*32,l-60,6.2,0x777875)
 emit('EastYard' if east else 'SouthYard')
 for j,(x,r,w) in enumerate(spans):
  gantry(x,r,w,j%3!=1);emit('Gantry'+str(j+1))
def garden():
 # Western 80 metres of berth 3 consist of dolphins linked by a narrow gangway.
 for x in [1,23,45,66,81]:
  cylinder((x,1.85),-.5,2.85,deck+.52,0x888885,8)
  box((x,2),deck,6,5,.4,white)
 box((42,1.9),deck,82,1.75,.23,0x9d9f96)
 rail((2,2.73),(81,2.73),deck+.22,.08,1,white)
 apron(82,2,174,30,'3',False);apron(256,2,224,30,'2',False)
 building((412,45),42,16,6.25,0,True,0xb4c1bf)
 for i in range(7):
  u=145+43*i;lamp((u,26),10)
  line((u,16),(u+31,16),deck,.082,1.13,dark)
  for j in range(8):box((u+4.4*j,16),deck,.1,.1,1.34,sil)
 box((282,107),1.9,179,127,1.07,0x75845a)
 for j in range(5):
  pad(282,48+j*25,170,2.1,0xa7a494,3.04)
  for i in range(5):pad(220+i*29,103,120,2.5,0xadaba5,3.027,pi/2)
 for j in range(4):
  for i in range(9):
   p=(202+i*19,60+j*23);cylinder(p,2.91,.41,6.47,0x5f5043,5);tree(p,10,R(3.2,5.4))
 # White sail silhouette of the observation building, several stepped floors.
 q=(113,42)
 cylinder(q,deck,16,10,0xc3c5c0,12)
 for i in range(12):
  w=24-1.04*i
  box(add(q,.45*i,0),deck+10+i*3.6,w,16,3.6,0x6a8a90)
  box(add(q,.45*i,0),deck+10+i*3.6,w+1,17,.97,white)
 for j in [-8,8]:
  for k in [-1,1]:beam((113+17*k,42+j,6),(123+3*k,42+j,52),2.4,white)
 cylinder((123,42),52,.48,6,white)
 # Aquarium situated west of the water-filled inner basin, linked by a footbridge.
 line((110,68),(-87,71),deck+9,6.2,.85,white)
 for i in range(6):cylinder((100-34*i,69),.15,.95,11.7,sil)
 building((-175,121),127,76,12,.05,True,0xa0afb4)
 for x,z,r in [(-121,161,31),(-193,201,45),(-219,265,59)]:
  cylinder((x,z),deck,r,15,0x869ba4,18)
  for i in range(8):
   a=sin(i*pi/16);b=sin((i+1)*pi/16)
   for j in range(18):
    def vertex(k,t):return (*add((x,z),r*sqrt(max(0,1-t*t)),0,k*pi/9),deck+15+t*r*.53)
    face([vertex(j,a),vertex(j+1,a),vertex(j+1,b),vertex(j,b)],white if z!=161 else 0x707c80)
 for i in range(10):
  p=(-220+i*14,45);cylinder(p,2.43,.35,4.52,0x525040,5);tree(p,8,3.9)
 emit('ParkAquarium')
sites=json.loads(Path('sites.json').read_text())
for key,(a,b,side,L0,D) in sites.items():
 dx=(b[0]-a[0])*91740;dz=(a[1]-b[1])*110930
 bpy.ops.wm.read_factory_settings(use_empty=True)
 L=hypot(dx,dz);c=dx/L;s=dz/L
 catalog={}
 if key in ['ncb','tcb']:yard(key=='ncb')
 else:{'sorami':sorami,'kinjo':kinjo,'garden':garden}[key]()
 emit('Apron')
 print(key,catalog)
 bpy.ops.export_scene.gltf(filepath=os.path.abspath(key+'.glb'),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_texcoords=False,export_vertex_color='ACTIVE',export_cameras=False,export_lights=False,export_extras=False,export_materials='EXPORT')
