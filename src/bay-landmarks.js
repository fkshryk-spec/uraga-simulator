import {portForm,portRound} from './pier-parts.js';
// Shoreline decoration, independent from the simulator's collision/rules model.
// Each site is built only when in range and emitted in a few instanced batches.
import * as T from '../vendor/three.module.min.js';
import {portPaint} from './paint.js';
import {atChiba,chibaYard} from './chiba-finishes.js';
import {fittingAt,pierLedges} from './equipment-points.js';
import {project} from './coordinates.js';
import {tokyoForm,siteArea,gantryForms} from './site-forms.js';
import {aquaAxis,bayBridges,bayIcons,bayQuays,bayStacks} from './bay-landmarks-data.js';
import {brickDetail,bridgeDetail,craneDetail,plantDetail,quayDetail,stackDetail} from './bay-detail.js';

const steel=0x929ea5,white=0xe0e3dc,gray=0x596574,brick=0x964b3c,glass=0x49738a,
  orange=0xda4c2e,blue=0x346e8a,lit=0xffd694,rad=Math.PI/180;
const tint=[0x8f4232,0x943c2f,0x406980,0xb1b6ad,0x317f7c,0x224863,0x965445,0xd09946];
const reserved=typeof YARD_MASKS==='undefined'?{}:YARD_MASKS;
function partBuilder(group,material){
  const parts=[[],[]],flares=[],colors=[],up=new T.Vector3(0,1,0);
  const cranes=new Map();
  function gantry(x,y,slot){
    const first=parts[0].length;
    crane({box,beam,light},x,y,slot===1,[slot===2?blue:orange,white]);
    const key='Gantry'+slot;
    if(!cranes.has(key))cranes.set(key,[]);
    cranes.get(key).push([x,y,first,parts[0].length]);
  }
  const q=new T.Quaternion(),v=new T.Vector3(),s=new T.Vector3(),p=new T.Vector3(),c=new T.Color();
  const put=(r,color)=>parts[r].push([new T.Matrix4().compose(p,q,s),color]);
  function box(x,y,z,w,h,d,color,r=0){
    p.set(x,y,z);s.set(w,h,d);q.identity();put(r,color);
  }
  function yawBox(x,y,z,w,h,d,color,angle){
    p.set(x,y,z);s.set(w,h,d);q.setFromAxisAngle(up,-angle);put(0,color);
  }
  const drum=(x,y,z,d,h,color)=>box(x,y,z,d,h,d,color,1);
  function beam(a,b,w,color,d=w){
    p.fromArray(a);v.fromArray(b).sub(p);
    s.set(w,v.length(),d);p.addScaledVector(v,.5);q.setFromUnitVectors(up,v.normalize());
    put(0,color);
  }
  function light(x,y,z,color=lit){
    flares.push(x,y,z);c.setHex(color);colors.push(c.r,c.g,c.b);
  }
  function finish(){
    parts.forEach((rows,i)=>{
      if(!rows.length)return;
      const g=i?portRound(T,'Post',.5,.5,1):portForm(T,'Steel');
      // Bake diffuse occlusion in local space to keep the lower faces shaded
      // even when a berth falls outside the short-range shadow map.
      const {position,normal}=g.attributes,shade=[];
      for(let k=0;k<position.count;k++){
        const ny=normal.getY(k);
        const f=ny>.5?1:ny<-.5?.56:.84+.23*position.getY(k);
        shade.push(f,f,f);
      }
      g.setAttribute('color',new T.Float32BufferAttribute(shade,3));
      const mesh=new T.InstancedMesh(g,material,rows.length);
      rows.forEach(([matrix,color],j)=>{
        mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,portPaint(c.setHex(color)));
      });
      mesh.layers.enable(12);
      mesh.name=group.name;
      group.add(mesh);
    });
    if(flares.length){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(flares,3));
      g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      const mat=new T.PointsMaterial({vertexColors:true,size:2.5,sizeAttenuation:false,transparent:true,depthWrite:false});
      const points=new T.Points(g,mat);
      group.userData.lamps=points;
      group.add(points);
    }
  }
  const fitting=(...args)=>fittingAt(group,...args);
  return {box,yawBox,beam,drum,light,finish,fitting,gantry,cranes};
}
function bridge({box,beam,light},row){
  const [,kind,,,,length,span,height,soffit]=row;
  const gate=kind==='truss',rainbow=kind==='suspension',central=kind==='centre';
  const a=gate?380:length/2,b=span/2,top=soffit+(gate||central?4:10);
  const width=gate?24:central?38:32;
  const lamp=rainbow?0xa0eaff:central?0x84ffdf:0xbcd7ff;
  box(0,top-1,0,a*2,2,width,steel);
  if(!gate&&!central){
    box(0,soffit+1,0,a*2,2,width-3,gray);
    for(const side of [-1,1]){
      const z=side*(width*.5-2),n=Math.floor(a/7);
      for(let i=0;i<n;i++){
        const x=-a+2*a*i/n;
        beam([x,soffit+(i%2?8:2),z],[x+2*a/n,soffit+(i%2?2:8),z],.75,white);
      }
    }
  }else box(0,soffit+1,0,a*2,2,width-3,gray);
  for(const side of [-1,1]){
    const x=side*b;
    box(x,1,0,20,9,46,steel);
    box(side*a,soffit/2-1,0,8,soffit+2,width-4,steel);
    for(const f of [-1,1]){
      const z=f*(width*.5-1);
      for(let i=0;i<=20;i++)light(-a+a*i/10,top+1,z,lamp);
      if(gate){
        const spine=[[0,top+3],[112,top+3],[153,top+17],[220,height],[284,top+13],[358,top+1],[380,top+1]];
        const base=[[0,soffit],[112,soffit],[153,soffit-8],[220,soffit-26],[284,soffit-10],[358,soffit],[380,soffit]];
        for(const line of [spine,base]){
          for(let j=1;j<line.length;j++){
            const [u,h]=line[j-1],[v,k]=line[j];
            beam([side*u,h,z],[side*v,k,z],2.2,white);
          }
        }
        for(let j=1;j<spine.length;j++){
          const [u,h]=spine[j-1],[v,k]=spine[j],lo=base[j-1][1],hi=base[j][1],n=Math.ceil((v-u)/17);
          const at=t=>[side*(u+t*(v-u)/n),t%2?lo+(hi-lo)*t/n:h+(k-h)*t/n,z];
          for(let i=0;i<n;i++)beam(at(i),at(i+1),1.35,white);
        }
        box(x,13,z,11,32,8,gray);
        light(x,height+1,z,0xff5242);
      }else if(central){
        beam([x,0,f*23],[x,top+12,0],8,white,5);
      }else{
        beam([x,4,f*21],[x,height,f*15],8,white,6);
        light(x,height+1,f*15,0xff302a);
        for(let k=1;k<9;k++)light(x,k*height/9,f*(25-k*.54),lamp);
        if(rainbow){
          let last=[x,height,f*15];
          for(let i=1;i<=28;i++){
            const t=1-i/28,u=x*t,h=top+8+t*t*(height-top-8);
            beam(last,[u,h,f*15],1.85,white);
            beam([u,top,f*15],[u,h,f*15],.48,gray);
            if(i%2===0)light(u,h+1.2,f*15,i%4?0x74fbd8:0xffb3c7);
            last=[u,h,f*15];
          }
          beam([x,height,f*15],[side*a,top,f*15],1.85,white);
        }
      }
    }
    if(gate)box(x,26,0,13,4,width,gray);
    else if(central){
      box(x,(top+height)/2,0,8,height-top,7,white);light(x,height+1,0,0xff4828);
    }else{
      for(const h of [soffit-3,top+36,height-7])box(x,h,0,7,5,h<top?36:30,white);
    }
    if(!rainbow&&!gate){
      for(const z of central?[0]:[-14,14]){
        for(let j=1;j<=12;j++)for(const dir of [-1,1]){
          const length=dir===1?a-b:b;
          beam([x,top+40+j*(height-top-43)/12,z],[x+side*dir*(length-8)*j/12,top,z],.68,white);
        }
      }
    }
  }
}

function roadway({box,beam,light},origin,axis,width,gap){
  const shibaura=axis===approaches.suspension[0];
  let prev=null;
  for(const [index,row] of axis.entries()){
    // Join the upper road to its own deck. The railway follows the loop
    // underneath. Only this shore-side span uses the thinner box girder.
    const [lon,lat,h]=shibaura&&index<2?
      [[139.7591234,35.6379666,60.91],[139.758333,35.63846,59.85]][index]:row;
    const {x,z}=project(lon,lat);
    const u=x-origin.x,v=z-origin.z;
    const next=[u*origin.cs+v*origin.sn,h,v*origin.cs-u*origin.sn-(origin.deckShift||0)];
    if(prev){
      const n=Math.ceil(Math.hypot(next[0]-prev[0],next[2]-prev[2])/gap);
      for(let j=0;j<n;j++){
        const at=t=>prev.map((v,i)=>v+(next[i]-v)*t/n);
        const a=at(j),b=at(j+1),[x,y,z]=a;
        const angle=Math.atan2(b[2]-z,b[0]-x),dx=-Math.sin(angle),dz=Math.cos(angle);
        const tie=shibaura&&index===1,step=tie?2:4;
        for(let k=-width/2+step/2;k<width/2;k+=step){
          beam([x+k*dx,y,z+k*dz],[b[0]+k*dx,b[1],b[2]+k*dz],step*1.1,steel);
        }
        if(tie)continue; // The anchorage already carries this end.
        box(x,(y-4)/2,z,7,y+2,7,steel);
        beam([x-9*dx,y-4,z-9*dz],[x+9*dx,y-4,z+9*dz],3.8,steel);
        light(x,y+3,z);
      }
    }
    prev=next;
  }
}
// Connect the ends of each span to the actual road centreline, not a
// straight extension across docks. Elevations of the ramps are approximate.
import {approaches} from './bay-landmarks-data.js';
function icon(d,row,origin){
  const {box,drum,beam,light}=d,[,kind,,,,h]=row;
  if(kind==='road')return roadway(d,origin,aquaAxis,24,240);
  if(kind==='sails'){
    drum(0,2,0,182,6,steel);
    for(const f of [-1,1]){
      const height=f===1?90:75;
      for(let j=0;j<24;j++){
        const t=j/24,w=65-19*t,x=22*f*(1+.6*t);
        const y=5+(height-5)*(j+.5)/24;
        for(let k=0;k<7;k++){
          const z=w*(k-3)/7;
          box(x+f*(k-3)**2*.65,y,z,16,height/24+1,w/7+1,k===0?blue:white);
        }
      }
      light(f*34,height+1,0,0xff3a1c);
    }
  }else if(kind==='island'){
    box(0,4,0,560,9,81,steel);
    for(let i=0;i<5;i++){
      box(-36,9+i*4,0,295-i*18,3,73-i*4,gray);
      box(-36,11+i*4,0,310-i*18,1.4,77-i*4,white);
      for(let k=-8;k<=5;k++)for(const side of [-1,1])light(k*19,9+i*4,side*(37-i*2));
    }
    for(const f of [-1,1])beam([90,21,f*29],[251,10,f*29],7,white);
    box(-150,29,0,38,7,45,blue);
  }else if(kind==='wheel'){
    for(const k of [-1,1]){
      beam([k*23,0,10],[0,62,4],3,white);
      beam([k*23,0,-10],[0,62,-4],3,white);
    }
    const point=j=>[50*Math.cos(Math.PI*j/30),61+50*Math.sin(Math.PI*j/30),0];
    for(let j=0;j<60;j++){
      const a=point(j);
      beam(a,point(j+1),1.7,white);box(...a,2.4,3,3,orange);
      if(j%3===0)beam([0,61,0],a,.35,steel);
      light(a[0],a[1],1.7,[0xff5880,0xf5cd5e,0x39efbd,0x44cafa,0xb590ff][Math.floor(j/12)]);
    }
  }else if(kind==='brick'){
    box(0,8.5,0,144,17,23,brick);
    for(const f of [-1,1]){
      beam([0,17,f*13],[0,h,0],148,gray,1.5);
      for(let i=-10;i<=10;i++)light(i*6,9,f*11.8);
    }
  }else if(kind==='hammer'){
    drum(0,12,0,6,24,gray);box(-5,h-4,0,42,5,6,gray);
    beam([-25,h,0],[12,h,0],1.4,gray);box(-8,19,0,12,6,8,gray);
  }else if(kind==='hotel'){
    for(let j=0;j<24;j++){
      const t=j/24,w=112*Math.sqrt(1-t*t);
      box(52-w/2,h*(j+.5)/24,0,w,h/24,26,glass);
      box(52-w/2,h*j/24,0,w+1,1.6,29,white);
      box(52-w,h*(j+.5)/24,0,6,h/24+1,28,white);
      light(52-w-3.5,h*(j+.5)/24,0);
    }
    light(49,h+1,0,0xff3e26);
  }else if(kind==='office'||kind==='tower'||kind==='diamond'){
    const tall=kind==='tower',w=tall?65:kind==='diamond'?14:46,d=tall?62:w*.8;
    box(0,h*.483,0,w,h*.966,d,glass);
    for(const f of [-1,1]){
      for(const g of [-1,1]){
        beam([f*w*(tall?.85:.5),0,g*d*.46],[f*w*.5,h*.49,g*d*.46],w*.12,white,d*.17);
        box(f*w*.49,h*.735,g*d*.46,w*.12,h*.53,d*.17,white);
        light(f*w*.49,h+1,g*d*.46,0xff3a2a);
      }
      for(let i=2;i<=h/7;i++)for(let k=-3;k<=3;k++){
        if((i*17+k*37+i*k)%7<3)light(k*w*.11,i*6,f*(d*.5+.3),i%3?lit:0xdaf3ff);
      }
    }
    box(0,h*.96,0,w*1.1,h*.08,d*1.1,kind==='diamond'?glass:steel);
    if(tall)for(const f of [-1,1])box(0,h*.937,f*d*.56,23,12,2,gray);
  }else{
    const big=h>200,sky=kind==='spire';
    const foot=sky?32:big?46:9,head=sky?h*.77:h*.73;
    for(let j=0;j<5;j++){
      const f=j/5,u=(j+1)/5,c=big&&!sky?(j%2?white:orange):white;
      const r=foot*(.12+.88*(1-f)**2),R=foot*(.12+.88*(1-u)**2);
      for(const side of [-1,1])for(const g of [-1,1]){
        beam([side*r,f*head,g*r],[side*R,u*head,g*R],big?3:1.1,c);
        beam([side*r,f*head,g*r],[-side*R,u*head,g*R],big?1.6:.6,c);
        light(side*(R+1),u*head,g*(R+1),sky?0x8ddaff:lit);
      }
      drum(0,head+(h-head)*(f+u)/2,0,foot*(sky?.33:.1)*(1-f*.7),(h-head)/5,c);
    }
    for(const y of big?[sky?350:150,sky?450:250]:[91]){
      const w=sky?43:big?(y>200?19:38):16;
      drum(0,y,0,w,big?17:10,glass);drum(0,y+5,0,w+1,2,white);
      for(let j=0;j<8;j++)light(Math.cos(j*Math.PI/4)*w*.52,y,Math.sin(j*Math.PI/4)*w*.52);
    }
    light(0,h+1,0,0xff3926);
  }
}

function stack({box,beam,drum,light},row){
  const [,,,h,kind]=row;
  const w=kind==='frame'?14:10;
  for(let j=0;j<9;j++){
    drum(0,h*(j+.5)/9,0,w-j*.38,h/9,j%2?white:0xb65547);
  }
  if(kind){
    for(const side of [-1,1])for(const f of [-1,1]){
      for(let j=0;j<7;j++){
        const t=j/7,y=h*.92/7,r=16-11*t,k=r-11/7;
        beam([r*side,j*y,r*f],[k*side,(j+1)*y,k*f],1.2,gray);
        beam([r*side,j*y,r*f],[-k*side,(j+1)*y,k*f],.95,steel);
      }
    }
    if(kind==='steel'){
      drum(18,24,0,22,48,brick);
      for(let i=0;i<4;i++)box(18,12+11*i,0,27,2,27,steel);
      beam([-26,8,0],[18,48,0],6,gray);
    }
  }
  light(0,h+1,0,0xff3322);
}
function crane({box,beam,light},x,y,raised,palette){
  const [base,hi]=palette;
  for(const f of [-1,1]){
    const t=x+f*11;
    for(const z of [8,35]){
      box(t,y+2,z,6,4,4,gray);
      beam([t,y+2,z],[t,y+46,z===8?12:31],3.3,base);
    }
    beam([t,y+10,8],[t,y+46,31],1.8,base);
    beam([t,y+30,8],[t,y+30,35],3,base);
    beam([t,y+46,9],[x+f*6,y+76,16],2.2,base);
    beam([t,y+46,31],[x+f*6,y+76,16],2.2,hi);
    beam([x+f*6,y+76,16],[x+f*6,y+47,59],1.1,gray);
    box(x+f*6,y+46,29,2,4,61,hi);
    const out=raised?-17:-57,tip=raised?100:46;
    beam([x+f*6,y+46,0],[x+f*6,y+tip,out],2.1,base,3.1);
    beam([x+f*6,y+76,16],[x+f*6,y+tip,out],.83,gray);
    light(x+f*6,y+tip+1,out,0xff6642);
  }
  for(const z of [8,35])box(x,y+42,z,25,3,4,base);
  box(x,y+76,16,16,3,3,base);
  box(x,y+51,43,14,8,17,hi);
  box(x,y+42,2,13,5,6,white);
  light(x,y+78,16,0xff462e); light(x,y+43,-2);
}
// The waterside row at Chiba is visible from the starboard bridge wing.
// Separate levels, deep corner posts and door bars cast their own silhouettes.
function chibaStack({box},near,x,base,z,levels,seed,front,door){
  for(let k=0;k<levels;k++){
    const y=base+1.3+k*2.6;
    const color=tint[(seed+k*5)%tint.length];
    box(x,y,z,12.16,2.54,2.44,color);
    if(!near||!(front||door))continue;
    near.push(({box})=>{
      if(front){
        // Large creases in geometry, with no alternating high-contrast texture.
        for(let j=-13;j<=13;j++)box(x+j*.425,y,z-1.24,.213,2.28,.106,color);
        for(const side of [-1,1]){
          box(x+side*5.985,y,z-1.257,.19,2.57,.117,color);
          box(x,y+side*1.202,z-1.258,11.89,.137,.118,color);
        }
      }
      if(!door)return;
      const u=x+door*6.09;
      box(u,y,z,.05,2.48,2.38,0x2a3940);
      for(const s of [-1,1]){
        box(u+door*.034,y,z+s*.58,.085,2.35,1.103,color);
        box(u+door*.057,y,z+s*1.16,.135,2.57,.112,color);
        for(const j of [.24,.85]){
          box(u+door*.114,y,z+s*j,.082,2.47,.062,0xbabdb6);
          box(u+door*.157,y-.48,z+s*(j+.07),.067,.066,.204,steel);
        }
        for(const h of [-.81,0,.81])box(u+door*.117,y+h,z+s*1.086,.08,.085,.23,0x969f9b);
        box(u+door*.076,y+s*1.206,z,.12,.127,2.44,color);
      }
      box(u+door*.081,y+.77,z+.53,.021,.295,.336,0xe5c270);
    });
  }
}
function terminal(d,row,sample,low,near){
  const {box,drum,beam,light}=d,[,kind,,,length]=row;
  const n=Math.max(1,Math.floor(length/145));
  for(let i=0;i<n;i++){
    const x=length*((i+.5)/n-.5),y=sample(x,12);
    if(y===null)continue;
    light(x,y+9,12);
    box(x,y+4.5,12,.8,9,.8,steel);
    // Resolve the service door, mounting flange and light head on approach.
    near?.push(({box})=>{
      box(x,y+.19,12,1.18,.38,1.18,gray);
      box(x,y+1.22,11.56,.53,.89,.12,steel);
      box(x,y+8.94,11.27,.29,.23,1.72,steel);
      box(x,y+8.86,10.57,1.1,.38,.76,gray);
      box(x,y+8.63,10.57,.93,.12,.68,white);
    });
    if(kind==='pier'||kind==='lights')continue;
    const floor=(z,w,depth)=>sample(x,z,w,depth);
    const container=kind==='box'||(kind==='cargo'&&i%2===0);
    if(container&&floor(22,29,34)!==null){
      d.gantry(x+7,y,i%3);
      d.fitting('CraneCab',x+11,y+42.4,i%3===1?23:-17,0,.55,.82,.72);
      near?.push(m=>craneDetail(m,x+7,y,i%3===1,i%3===2?blue:orange));
    }
    if(kind==='bulk'||kind==='grain'){
      if(floor(23,28,29)!==null){
        for(const f of [-1,1])box(x+f*9,y+16,20,4,32,26,gray);
        box(x,y+35,20,28,8,25,steel);
        beam([x,y+28,56],[x,y+42,-39],6,0x92714a);
        box(x,y+35,-37,5,16,5,gray);
        light(x,y+44,-38);
      }
    }
    for(let j=0;j<3;j++){
      const z=70+j*40,base=floor(z,117,31);
      if(base===null)continue;
      if(container){
        const rows=low?1:3,cols=low?4:8;
        const blocked=reserved[row[0]]?.[i*3+j]??0;
        for(let a=0;a<cols;a++)for(let b=0;b<rows;b++){
          if(blocked&(1<<(low?24+a:b*8+a)))continue;
          const t=17*i+7*j+5*a+3*b+i*a+j*b;
          if(t%11===0)continue;
          const h=2.6*(1+t%4);
          if(row[0]==='千葉中央'&&!low){
            const u=x+((a+.5)/cols-.5)*108;
            for(const side of [-1,1]){
              const face=side<0&&b===0;
              const door=a===cols-1?1:a===0||face?-1:0;
              chibaStack(d,near,u,base,z+b*7-7+side*1.35,1+t%4,t+3*a+(side>0?2:0),face,door);
            }
            continue;
          }
          box(x+((a+.5)/cols-.5)*108,base+h/2,z+b*7-7,108/cols-.8,h,low?15:6,tint[t%tint.length]);
        }
      }else if(kind==='cars'){
        for(let a=-9;a<=9;a+=low?2:1)for(const dz of [-8,-4,5,9]){
          box(x+5*a,base+.78,z+dz,4.5,1.6,2,a%5?white:gray);
        }
      }else if(kind==='tank'||kind==='grain'||kind==='bulk'){
        const h=kind==='tank'?19:kind==='bulk'?24:37;
        if(kind==='tank')for(const dx of [-34,0,34])d.fitting('TankRail',x+dx,base+h+.916,z,0,1.54,1,1.54);
        near?.push(m=>plantDetail(m,x,base,z,h,kind==='tank'));
        for(const k of [-1,0,1]){
          drum(x+34*k,base+h/2,z,28,h,kind==='bulk'?0x8c7463:white);
          drum(x+34*k,base+h,z,28.5,1.8,steel);
          if(kind!=='tank')box(x+34*k,base+h+3,z,36,6,6,steel);
        }
      }
    }
    // Buildings come from footprint tiles, not repeated per berth.
  }
  if(kind==='pier'){
    for(let j=-8;j<=8;j++){
      const x=j*23,z=48,y=sample(x,z,23,74);
      if(y===null)continue;
      const h=5+3*Math.cos(j*.76);
      box(x,y+3,z,23,6,74,glass);
      box(x,y+4+h*.5,z,23,h,76,0xb59872);
      for(const f of [-1,1])light(x,y+4,z+f*38);
    }
  }
}
function atSite(type,row,radius){
  const quay=type==='terminal',stack=type==='stack';
  const [lon,lat]=stack?row.slice(1,3):row.slice(2,4);
  // Fit the displayed superstructure to the N02 guideway through both
  // abutments. Keep the source point and navigation bands untouched.
  const loop=type==='bridge'&&row[1]==='suspension';
  const angle=(stack?0:loop?21.64:row[quay?5:4])*rad;
  return {...project(lon,lat),angle,cs:Math.cos(angle),sn:Math.sin(angle),type,row,radius,
    deckShift:loop?-9.16:0,group:null};
}
export function bayLandmarks(scene,include=()=>true){
  const sites=[
    ...bayBridges.map(row=>atSite('bridge',row,17800)),
    ...bayIcons.map(row=>atSite('icon',row,row[5]>=200?22900:13800)),
    ...bayStacks.map(row=>atSite('stack',row,12700)),
    ...bayQuays.map(row=>atSite('terminal',row,7900))
  ].filter(include);
  const berths=sites.filter(s=>s.type==='terminal'&&s.row[1]!=='lights');
  const material=new T.MeshLambertMaterial({vertexColors:true});
  const chiba=chibaYard(scene,material);
  const surface=site=>site.type==='terminal'&&atChiba(site)?chiba:material;
  const root=new T.Group();root.name='東京湾・沿岸の目印';scene.add(root);
  const stats=scene.userData.bayScenery={sites:0,terminals:0};
  scene.userData.bayFittings=(x,z)=>berths.some(b=>{
    const dx=x-b.x,dz=z-b.z;
    if(Math.abs(dx)>1400||Math.abs(dz)>1400)return false;
    const depth=dz*b.cs-dx*b.sn;
    return depth>=-14&&depth<224&&Math.abs(dx*b.cs+dz*b.sn)<b.row[4]/2;
  });
  function dispose(group){
    root.remove(group);
    for(const m of group.children){
      m.geometry.dispose();
      if(m.isPoints)m.material.dispose();
      else m.dispose?.();
    }
  }
  function release(s){
    if(!s.group)return;
    if(s.detail)dispose(s.detail);
    dispose(s.group);
    stats.sites--;if(s.type==='terminal')stats.terminals--;
    s.group=s.detail=s.near=null;
  }
  function mount(site,group){
    if(site.deckShift){
      for(const mesh of group.children)mesh.position.z+=site.deckShift;
      for(const fitting of group.userData.portFittings??[])fitting.z+=site.deckShift;
    }
    root.add(group);
  }
  function updateDetail(site,dist){
    if(!site.near?.length)return;
    const range=site.type==='terminal'?1500+site.row[4]/2:site.type==='bridge'?3400:2100;
    if(site.detail){
      if(dist>range+420){dispose(site.detail);site.detail=null;}
      return;
    }
    if(dist>range)return;
    const g=site.detail=new T.Group();
    g.position.copy(site.group.position);g.rotation.copy(site.group.rotation);
    g.name=site.group.name+'・近景';
    const d=partBuilder(g,surface(site));
    for(const add of site.near)add(d);
    d.finish();mount(site,g);
  }
  function build(site,sim,low){
    const {x,z,row,type,sn,cs}=site;
    const group=site.group=new T.Group();
    group.position.set(x,0,z);group.rotation.y=-site.angle;
    group.name=row[0];
    const d=partBuilder(group,surface(site));
    const near=site.near=low?null:[];
    const ground=scene.userData.uragaCity?.terrainAt?.();
    const yAt=(u,v)=>Math.max(1,ground?.(u,v)??2.1);
    const localCoast=sim.coast;
    const dry=(u,v)=>localCoast.inland(x+u*cs-v*sn,z+u*sn+v*cs);
    function sample(u,v,w=0,h=0){
      if(!dry(u,v))return null;
      if(w&&h)for(const a of [-.5,.5])for(const b of [-.5,.5])if(!dry(u+a*w,v+b*h))return null;
      return yAt(x+u*cs-v*sn,z+u*sn+v*cs);
    }
    if(type==='bridge'){
      bridge(d,row);
      for(const s of [-1,1])pierLedges(group,s*row[6]/2,5.5,47.6);
      near?.push(m=>bridgeDetail(m,row));
      for(const axis of approaches[row[1]])roadway(d,site,axis,row[1]==='truss'?24:28,108);
    }else if(type==='terminal'){
      near?.push(m=>quayDetail(m,site,sample));
      terminal(d,row,sample,low,near);stats.terminals++;
    }else if(type==='stack'){
      group.position.y=yAt(x,z);stack(d,row);
      near?.push(m=>stackDetail(m,row));
    }else{
      if(!['road','island','sails'].includes(row[1]))group.position.y=yAt(x,z);
      icon(d,row,site);
      if(row[1]==='brick')near?.push(m=>brickDetail(m,row[5]));
    }
    d.finish();mount(site,group);stats.sites++;
    // Terminal batches still adapt to water masks and the sampled terrain.
    if(type!=='terminal'){
      const rows=type==='bridge'?bayBridges:type==='stack'?bayStacks:bayIcons;
      tokyoForm(T,group,siteArea(type,row),type+rows.indexOf(row),material,site.deckShift);
    }else if(d.cranes.size)gantryForms(T,group,material,group.children[0],d.cranes);
  }
  let coast=null,reduced=false,terrain=null;
  return (sim,camera,day,offset,plan,low=false)=>{
    const enabled=!sim.cover&&(!sim.west||sim.west.geography?.mode==='bay');
    const ground=scene.userData.uragaCity?.terrainAt?.();
    if(!enabled||coast!==sim.coast||reduced!==low||terrain!==ground){
      if(stats.sites)sites.forEach(release);
      coast=enabled?sim.coast:null;reduced=low;terrain=ground;
    }
    root.visible=enabled&&!plan;
    if(!root.visible)return;
    root.position.y=-offset;
    const {x,z}=camera.position;
    const opacity=1-T.MathUtils.smoothstep(day,.04,.65);
    for(const s of sites){
      const range=s.radius*(low?.75:1);
      const dist=Math.hypot(s.x-x,s.z-z);
      if(dist>range+480){release(s);continue;}
      if(!s.group&&dist<=range)build(s,sim,low);
      if(s.group)updateDetail(s,dist);
      if(s.group&&s.type==='icon'&&['hotel','office','tower'].includes(s.row[1])){
        const coast=scene.userData.uragaCity?.group;
        s.group.visible=!(coast?.visible&&coast.children.some(mesh=>mesh.visible&&
          mesh.userData.measuredIcons?.some(([h,x,z])=>Math.abs(s.row[5]-h)<10&&
            Math.hypot(x-s.x,z-s.z)<(s.row[1]==='hotel'?42:10))));
      }
      const lights=s.group?.userData.lamps;
      if(lights){
        lights.visible=opacity>0;
        lights.material.opacity=opacity;
      }
    }
  };
}

