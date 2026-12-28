import * as T from 'three';
import {matteEnamel,finishHull} from './paint.js';
import { parkAircraft } from './carrier-aircraft.js';

// A generic 333 m flattop. Metres above the waterline, bow along -Z.
// Dimensions and approximations are documented in 米空母モデル.md.
const steel=0x89969d,light=0xadbac0,edge=0x697983,rib=0x586570,shadow=0x343f49,
  black=0x1e292e,glass=0x223d4a,ash=0x788791,deck=0x414950,
  white=0xe6e8df,yellow=0xf0c040,red=0xb54d40,sides=[-1,1];
const material=matteEnamel(new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}));
let geometry;

function build(){
  const pos=[],rgb=[],color=new T.Color();
  function tri(c,a,b,d){
    pos.push(...a,...b,...d);
    color.setHex(c);for(let i=0;i<3;i++)rgb.push(color.r,color.g,color.b);
  }
  function quad(c,a,b,d,e){tri(c,a,b,d);tri(c,a,d,e);}
  function band(c,a,b){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      quad(c,a[i],a[j],b[j],b[i]);
    }
  }
  function cap(c,a){
    for(let i=2;i<a.length;i++)tri(c,a[0],a[i-1],a[i]);
  }
  function box(c,x,y,z,w,h,d){
    const ring=v=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([s,t])=>[x+s*w*.5,y+v*h*.5,z+t*d*.5]);
    const a=ring(-1),b=ring(1);band(c,a,b);cap(c,a);cap(c,b);
  }
  function rod(c,a,b,r=.07,n=5,top=r){
    const dir=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const p=new T.Vector3(0,Math.abs(dir.y)<.9?1:0,Math.abs(dir.y)<.9?0:1).cross(dir).normalize();
    const q=new T.Vector3().crossVectors(dir,p);
    const circle=(center,radius)=>Array.from({length:n},(_,i)=>{
      const angle=i/n*2*Math.PI;
      return new T.Vector3(...center).addScaledVector(p,Math.cos(angle)*radius)
        .addScaledVector(q,Math.sin(angle)*radius).toArray();
    });
    const u=circle(a,r),v=circle(b,top);band(c,u,v);cap(c,u);cap(c,v);
  }
  function dome(x,y,z,r){
    let u;
    for(const [h,w] of [[-.24,.91],[.2,1],[.6,.81],[.91,.44],[1,.12]]){
      const v=Array.from({length:12},(_,i)=>[x+r*w*Math.cos(i*Math.PI/6),y+h*r,z+r*w*Math.sin(i*Math.PI/6)]);
      if(u)band(white,u,v);else cap(light,v);u=v;
    }
    cap(white,u);
  }
  function rail(a,b,y){
    const [x,z]=a,[u,v]=b,l=Math.hypot(u-x,v-z),n=Math.ceil(l/3.1);
    for(const h of [.48,1.04])rod(light,[x,y+h,z],[u,y+h,v],.042,4);
    for(let i=0;i<n;i++)box(steel,x+i/n*(u-x),y+.5,z+i/n*(v-z),.078,1.04,.078);
  }
  // Cross-sections along the hull, narrow lower bow and overhanging gallery.
  const stations=[
    [-164,.15,.4],[-155,2.2,6],[-141,6.8,11.8],[-118,12.6,16.2],
    [-90,17.1,19.9],[-58,19.7,21.7],[-31,20.42,22.5],[52,20.42,22.5],
    [91,19.7,22],[124,17.2,20.5],[144,12,18.9],[158,7.3,17.6]
  ];
  const sections=stations.map(([z,w,t],i)=>{
    const r=i===0?1:0;
    const side=s=>[[s*w*.74,-6,z+13*r],[s*w,-.3,z+10*r],[s*w,1.22,z+9*r],
      [s*(w*.56+t*.44),5.4,z+6*r],[s*t,10.3,z+3*r],[s*t,17.9,z]];
    return [...side(1),...side(-1).reverse()];
  });
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],b=sections[i];
    const tones=[0x612e2a,black,edge,steel,ash,rib,ash,steel,edge,black,0x612e2a,0x5e3531];
    for(let j=0;j<12;j++){const k=(j+1)%12;quad(tones[j],a[j],b[j],b[k],a[k]);}
  }
  cap(steel,sections[0]);cap(steel,sections.at(-1));
  const outline=[[-13,-166.425],[13,-166.425],[21,-137],[26,-113],[27,-81],
    [31,-73],[31,-59],[34.4,-59],[34.4,-38],[31,-38],[31,-18],[34.4,-18],
    [34.4,3],[31,3],[31,14],[34,19],[34,61],[31,65],[31,71],[34.4,71],
    [34.4,92],[30,92],[30,125],[23,156],[21.8,166.425],[-18.8,166.425],
    [-23,151],[-27,133],[-34.5,123],[-34.5,100],[-29,100],[-31,70],
    [-42.4,18],[-42.4,-53],[-39,-66],[-28,-78],[-19,-129]];
  const level=(y,f=1)=>outline.map(([x,z])=>[x*f,y,z*f]);
  const rim=level(20),lower=level(18.7),skirt=level(15.4,.943);
  band(light,rim,lower);band(edge,lower,skirt);
  for(const [a,b,c] of T.ShapeUtils.triangulateShape(outline.map(p=>new T.Vector2(...p)),[])){
    tri(deck,rim[a],rim[c],rim[b]);tri(shadow,skirt[a],skirt[b],skirt[c]);
  }
  function mark(c,x,z,u,v,width,y=20.09){
    const r=width/2/Math.hypot(u-x,v-z),dx=(v-z)*r,dz=(x-u)*r;
    quad(c,[x-dx,y,z-dz],[x+dx,y,z+dz],[u+dx,y,v+dz],[u-dx,y,v-dz]);
  }
  function dash(c,a,b,d,e,width,length,period,h){
    const l=Math.hypot(d-a,e-b),x=(d-a)/l,z=(e-b)/l;
    for(let t=0;t+length<=l;t+=period)mark(c,a+x*t,b+z*t,a+x*(t+length),b+z*(t+length),width,h);
  }
  // Deck edge safety lines, galleries, stanchions and downturned brackets.
  for(let i=0;i<rim.length;i++){
    const j=(i+1)%rim.length,[x,z]=outline[i],[u,v]=outline[j],len=Math.hypot(u-x,v-z);
    const dx=(z-v)/len,dz=(u-x)/len;
    if(len>8)mark(0xbfc4c3,x+.6*dx,z+.6*dz,u+.6*dx,v+.6*dz,.17,20.055);
    if(len<9||Math.abs(v-z)<6)continue;
    const a=[x+.07*dx+.35*dz,z+.07*dz-.35*dx],b=[u+.07*dx-.35*dz,v+.07*dz+.35*dx];
    rail(a,b,18.52);
    for(let t=3;t<len-.65;t+=5.2){
      const q=x+(u-x)*t/len,p=z+(v-z)*t/len;
      rod(edge,[q*.953,15.4,p*.953],[q+.26*dx,18.75,p+.26*dz],.21,4);
      box(light,q+.25*dx,19.15,p+.35*dz,.45,.55,.68);
    }
  }
  // Angled landing strip with subdued rubber deposits, centre line and
  // white/red dashed foul lines, plus two forward launch lanes.
  const axis=(z,x=0)=>-14.5+.153*z+x;
  function stripe(c,x,start,end,w,y){
    mark(c,axis(start,x),start,axis(end,x),end,w,y);
  }
  stripe(0x393f43,0,-63,164.72,20.6,20.03);
  for(const s of sides){
    stripe(white,s*10.7,-61,163,.35,20.08);
    stripe(0xbdaba0,s*12.4,-53,152,.19,20.07);
    for(let z=-53;z<149;z+=4)stripe((z+53)%8===0?white:red,s*12.4,z,z+3.65,.51,20.095);
    for(let i=0;i<9;i++)stripe(i%2?0x2d3439:0x353b40,s*(2.4+i*.21),58+i*4,130+i*2,.15,20.055);
    for(let z=137;z<157;z+=5)stripe(white,s*7.5,z,z+2,4.9,20.12);
    for(let z=36;z<=110;z+=13)stripe(white,s*9.3,z,z+4,1.4,20.13);
    const x=s*7.45;
    mark(black,x,-162,x,-66,1.03,20.08);
    for(const q of [-.58,.58])mark(0xc4cacc,x+q,-162,x+q,-66,.12,20.13);
    dash(yellow,x,-160,x,-66,.28,3.2,5.2,20.15);
    mark(yellow,x,-66,x+s*6,-46,.26,20.18);
    mark(yellow,x+s*6,-46,x+s*6,8,.26,20.19);
    for(let i=0;i<4;i++)mark(white,x-3,-132+i*17,x+3,-132+i*17,.21,20.2);
    for(let i=0;i<6;i++)box(i%2?ash:rib,x-4.15+i*1.67,20.08,-58,1.56,.16,4.4);
  }
  for(const x of [-.53,.53])stripe(white,x,-61,165,.17,20.17);
  stripe(yellow,0,-61,165,.62,20.17);
  for(let z=101;z<=125;z+=8)mark(0x191f25,axis(z)-11,z+1.69,axis(z)+11,z-1.69,.19,20.21);
  for(const x of [-5,5]){
    stripe(0x1d252c,x,-60,24,.57,20.2);
    stripe(0xc2c5bd,x-.45,-60,24,.15,20.215);
  }
  for(const [x,z] of [[23,-48.5],[23,-7.5],[23,81.5],[-23,111.5]]){
    const s=Math.sign(x);
    box(0x4b555a,x,20.027,z,21.6,.09,20.3);
    for(const k of sides)mark(black,x-10.9,z+10*k,x+10.9,z+10*k,.34,20.12);
    mark(black,x-10.7*s,z-10,x-10.7*s,z+10,.34,20.12);
    for(let n=-9;n<=9;n+=2)mark(yellow,x+s*9.4,z+n,x+s*10.45,z+n+.7,.32,20.17);
    box(shadow,s*22.6,13,z,.8,8.4,18.8);
    box(black,s*23.12,12.65,z,.35,7.1,17.5);
    for(let n=-8;n<=8;n+=2)box(edge,s*23.37,12.85,z+n,.14,6.9,.12);
    for(const k of sides){
      box(steel,s*25.7,10.7,z+k*9,7.3,1.06,.9);
      rod(steel,[s*21,6,z+k*9],[s*33,18.8,z+k*9],.41,5);
    }
  }
  // Recessed side passageways and rows of life raft canisters.
  for(const s of sides){
    for(const [a,b,x] of [[-114,-91,18.7],[-77,-60,21.4],[5,67,22.7],[96,120,21.9],[127,145,19.8]]){
      if(s===-1&&a===96)continue;
      const z=(a+b)*.5;
      box(edge,s*(x-2.1),11,z,5.3,7,b-a);
      box(shadow,s*(x+.62),12,z,.17,2.8,b-a-.5);
      for(let j=a+1;j<b;j+=3.6)box(ash,s*(x+.77),12,j,.38,2.9,.34);
      box(steel,s*(x+.45),10.46,z,1.74,.46,b-a);
      rail([s*(x+1.29),a],[s*(x+1.29),b],10.7);
      for(let j=a+2;j<b-1;j+=1.75){
        rod(light,[s*(x+.62),9.66,j],[s*(x+1.63),9.66,j],.51,7);
        box(edge,s*(x+1.05),9.05,j,1.3,.18,.69);
      }
    }
    for(const [z,x] of [[-84,18],[124,21]]){
      box(steel,x*s,13.74,z,8.4,3,11.1);
      box(shadow,x*s,15.32,z,8.8,.28,11.5);
      rail([(x+4.28)*s,z-5.6],[(x+4.28)*s,z+5.6],15.4);
      dome((x+2.4)*s,16.03,z,1.49);
    }
    rod(black,[s*7.7,7.1,-148],[s*8.9,7.1,-148],1.13,10);
    box(edge,s*8.94,7,-148,.35,2.8,.41);
    for(const q of sides)rod(edge,[s*9.15,5.85,-148],[s*9.16,6.63,-148+q*1.23],.21);
  }
  // Stern galleries and shadowed openings under the ramp.
  box(edge,0,8.55,157.4,32.6,6.2,3.7);
  box(shadow,0,9.65,159.36,29.7,2.85,.2);
  box(steel,0,8.05,160.24,30.9,.46,2.56);
  rail([-15,161.47],[15,161.47],8.26);
  for(let i=-14;i<=14;i+=4)box(ash,i,9.8,159.6,.4,3.3,.57);
  for(let i=-14;i<=14;i+=7)rod(rib,[i,8,159],[i,18.47,165.7],.25,4);
  // Island aft of amidships on the starboard edge. Keep all structure
  // abaft the external eye at (+26.6,39.4,+15.7).
  function cabin(x,z,y,w,d,h){
    const ring=(v,r)=>[[-w/2+1.3,-d/2-r],[w/2-1.3,-d/2-r],[w/2+r,-d/2+2],
      [w/2+r,d/2-2],[w/2-1.3,d/2+r],[-w/2+1.3,d/2+r],[-w/2-r,d/2-2],[-w/2-r,-d/2+2]]
      .map(([a,b])=>[x+a,v,z+b]);
    const sill=ring(y,0),low=ring(y+h-2.02,.12),high=ring(y+h-.35,.54),roof=ring(y+h,.59);
    band(steel,sill,low);band(glass,low,high);band(light,high,roof);cap(edge,roof);cap(edge,sill);
    for(let i=0;i<8;i++){
      const j=(i+1)%8,n=Math.ceil(Math.hypot(high[i][0]-high[j][0],high[i][2]-high[j][2])/1.46);
      for(let k=0;k<n;k++){
        const p=arr=>arr[i].map((a,m)=>a+(arr[j][m]-a)*k/n);
        rod(light,p(low),p(high),.087,4);
      }
    }
  }
  box(edge,26.4,25.7,38,10.9,11.5,35.2);
  box(steel,26.4,30.4,36,9.8,10,31.5);
  for(let i=0;i<5;i++){
    const h=22.8+i*2.94;
    box(ash,26.5,h,37,11.94,.36,34.72);
    for(const s of sides){
      rail([26.5+s*5.86,19.9],[26.5+s*5.86,54],h+.17);
      for(let j=0;j<10;j++)box(j%3?shadow:light,26.4+s*(i<3?5.48:4.97),h-1.12,22.3+3.12*j,.18,.82,1.03);
    }
  }
  cabin(26.5,31.3,33.3,12.6,26.3,3.88);
  cabin(26.5,28.66,37.12,13.8,22.68,3.45);
  cabin(23.6,39.8,40.48,10.8,12.7,3.32);
  box(ash,26.4,39.3,47.8,8,7.2,8.4);
  for(const [x,y,z,r] of [[22,41.64,22,1.46],[29.6,42.2,21,1.87],
    [24,45.5,42,1.88],[30.2,44,48.1,1.83],[23.4,38.3,51,1.56]]){
    rod(steel,[x,y-3,z],[x,y,z],r*.56,9);dome(x,y,z,r);
  }
  for(const [z,lo,hi] of [[31,40.6,58.7],[50,42,54.2]]){
    for(const s of sides)for(const q of sides){
      const p=(h,l)=>[26.45+s*l,h,z+q*l];
      rod(ash,p(lo,2.96),p(hi,.58),.27,6,.16);
      for(let i=0;i<5;i++){
        const u=lo+(hi-lo)*i/5,v=lo+(hi-lo)*(i+1)/5,w=2.96-i*.476;
        rod(steel,p(u,w),[26.45-s*(w-.476),v,z+q*(w-.476)],.086,4);
        rod(steel,p(u,w),[26.45+s*(w-.476),v,z-q*(w-.476)],.086,4);
      }
    }
    for(let i=1;i<=3;i++){
      const h=lo+(hi-lo)*i/3;
      box(edge,26.45,h,z,14.8-2.1*i,.36,3.4);
      for(const s of sides)rod(light,[26.45+s*(7-i),h,z],[26.45+s*(7-i),h+2.55,z],.083,5);
    }
    box(shadow,26.45,hi+1.42,z,6.4,2.57,.75);
    for(let i=-3;i<=3;i++)box(ash,26.45+i,hi+1.45,z+.42,.103,2.59,.13);
    rod(black,[26.45,hi,z],[26.45,hi+6.3,z],.225,8,.07);
  }
  // Parked aircraft and tractors share the hull's cached vertex buffer.
  parkAircraft({tri,quad,cap,band,rod});
  for(const [x,z] of [[25,7],[24,12],[21,60],[21,66],[-22.4,79],[-22,87]]){
    box(0x272d31,x,20.12,z,2.86,.1,4.6);
    box(0xd99d2e,x,20.86,z,2.3,.84,4.14);
    box(yellow,x,21.37,z+1,2.16,.56,1.56);
    box(glass,x,21.81,z+.7,1.94,.53,.16);
    for(const s of sides)for(const t of sides)rod(black,[x+s*.83,20.51,z+t*1.3],[x+s*1.26,20.51,z+t*1.3],.394,8);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
  return g;
}
export function makeCarrier(){
  geometry??=finishHull(build());
  const group=new T.Group();
  group.name='航空母艦 333m級';
  group.add(new T.Mesh(geometry,material));
  return group;
}
