import * as T from 'three';
import {lockLevel} from './canal-profile.js';

// The cabin is a visual reference to the old Gatún lock control house.
// The other flights share its vocabulary. Dimensions, ties, placement
// and unsurveyed slopes are scenic estimates, not engineering drawings.
export function controlHouse(beam,w,y,z){
  const x=w+13.8,ivory=0xf0efe2,blue=0x124475,glass=0x263840;
  const block=(cx,cz,b,h,a,d,c)=>beam([cx,y+b,cz],[cx,y+b+h,cz],a,d,c);
  block(x,z,-.54,.97,16,39,0xb6ae97);
  block(x,z,.43,8.4,11.5,30,ivory);
  block(x,z,.43,1.47,11.58,30.1,blue);
  block(x,z,7.4,1.33,14,33,ivory);
  block(x,z,8.7,3.42,12.5,31.1,0xe9e5d9);
  for(const side of [-1,1]){
    for(const offset of [-11,0,11]){
      block(x+side*5.81,z+offset,.5,2.2,.16,2.34,0x242d30);
      for(let i=0;i<5;i++)
        block(x+side*5.81,z+offset,2.7+.205*i,.21,.16,2.34*Math.sqrt(1-(i/5)**2),0x313937);
    }
    for(let i=-4;i<=4;i++)block(x+side*6.29,z+i*3.2,9,1.92,.15,1.47,glass);
    for(let i=-1;i<=1;i++)block(x+i*3.4,z+side*15.6,9,1.92,1.7,.16,glass);
  }
  block(x,z,12,.46,15.6,35,ivory);
  block(x,z,14.13,.75,7,23,glass);
  block(x+7.2,z+10,0,20,.19,.19,0xd0d1cc);
  block(x+7.2,z+10,19.4,.35,1,1,0x8a7e61);
  // Small platform and a parked rail tractor on the service strip.
  block(x-10,z-28,.35,1.15,2.9,8.2,0x838f8b);
  block(x-10,z-28,1.48,2.4,2.35,2.75,0xb3bdb8);
  block(x-10,z-28,2.49,.8,2.4,2.78,glass);
  block(x-10,z-28,3.83,.24,2.62,3,0xbbbcb1);
}

export function lockBanks(l){
  const w=l.width/2,L=l.totalLength/l.steps,vertices=[],colors=[];
  const quad=(a,b,c,d,tint,tone=1)=>{
    const paint=new T.Color(tint).multiplyScalar(tone);
    for(const p of [a,b,c,a,c,d]){
      vertices.push(...p);
      colors.push(paint.r,paint.g,paint.b);
    }
  };
  function roof(x,y,z,width,length,h){
    const a=width/2,b=length/2,c=a*.46,d=b-a*.72;
    for(const side of [-1,1]){
      quad([x+side*a,y,z-b],[x+side*a,y,z+b],[x+side*c,y+h,z+d],[x+side*c,y+h,z-d],0xa94c3e);
      quad([x-a,y,z+side*b],[x+a,y,z+side*b],[x+c,y+h,z+side*d],[x-c,y+h,z+side*d],0x9f4035);
    }
    quad([x-c,y+h,z-d],[x+c,y+h,z-d],[x+c,y+h,z+d],[x-c,y+h,z+d],0x9b4336);
  }
  const high=l.to>l.from?l.steps-1:0;
  for(let i=0;i<l.steps;i++){
    const a=(l.steps/2-i)*L,b=a-L;
    const y=Math.max(lockLevel(l,i),lockLevel(l,i+1))+3;
    if(i===high){
      roof(w+13.8,y+12.42,a-.52*L,15.6,35,1.82);
      roof(w+13.8,y+14.85,a-.52*L,8.6,24.8,.94);
    }
    for(const s of [-1,1]){
      // Widen the end berm where the cut meets the approach basin.
      const point=(j,k)=>{
        const u=j/26,z=a-L*u;
        const flare=Math.max(0,!i?1-u*4:0,i===l.steps-1?4*u-3:0);
        const width=[13.95,20,21,30+flare*9,51+flare*23,57+flare*24][k];
        const dy=[-.1,-.1,-.28,-.54,-6.4,-27][k];
        return [s*(w+width),y+dy,z];
      };
      for(let j=0;j<26;j++){
        const grain=.94+.095*(.5+.5*Math.sin(131*s+3.19*j+i*9));
        for(let k=0;k<5;k++){
          const tint=[0x857e70,0xb5ae92,0x728340,0x566a37,0x786f52][k];
          quad(point(j,k),point(j+1,k),point(j+1,k+1),point(j,k+1),tint,k<2?1:grain);
        }
        const z0=a-L*j/26,z1=z0-L/26;
        const x=s*(w-.036);
        for(const [upper,lower,color] of [[.12,-1.1,0x8e887b],[-1.1,-3,0x817d72],[-3,-12,0x68675e],[-12,-24,0x514f44]]){
          quad([x,y+upper,z0],[x,y+upper,z1],[x,y+lower,z1],[x,y+lower,z0],color,grain);
        }
        const q=x-s*.025;
        quad([q,y+.12,z0],[q,y+.12,z0-.12],[q,y-17,z0-.12],[q,y-17,z0],0x45453d);
      }
      for(const j of [0,26]){
        const z=j===0?a-.055:b+.055;
        for(let k=0;k<5;k++){
          const [x1,h1]=point(j,k),[x2,h2]=point(j,k+1);
          quad([x1,h1,z],[x2,h2,z],[x2,-11,z],[x1,-11,z],0x837e6e);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.computeVertexNormals();
  const strip=new T.Mesh(geo,new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true}));
  strip.name=l.en+' · banks and coping';strip.layers.enable(12);
  return strip;
}
