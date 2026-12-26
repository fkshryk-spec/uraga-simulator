import {centre,entrance,routes} from './zones.js';

// An independent exercise, generated from route geometry and spacings in metres.
// No ship identities, recorded fixes, or timestamps are inputs to this module.
const models=[
  ['cargo',167,26,11.8],['tanker',120,21,11.2],['cargo',93,15,11],
  ['cargo',215,32,11.7],['tanker',182,32,11.4],['cargo',147,25,11.5]
];
const ports={
  N:['yokohama','chiba','tokyo','yokosuka','kawasaki'],
  E:['tokyo','negishi','chiba','kawasaki','yokohama'],
  M:['chiba','tokyo','kawasaki','goi'],S:['ocean'],W:['ocean']
};
export function exerciseFleet(){
  const fleet=[];
  function lane(points,code,spacing,start,offset,phase){
    let next=start,n=0;
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      const course=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
      while(next<len){
        // Keep a clear reach at bends and leave room at route junctions.
        if(next>230 && len-next>320){
          const [model,length,beam,knots]=models[(n+phase)%models.length];
          const side=offset+((n*47+phase*29)%91)-45;
          const pos={x:a.x+(dx*next-dz*side)/len,z:a.z+(dz*next+dx*side)/len};
          const id=code+String(n+1).padStart(2,'0');
          fleet.push({id:'sim-'+id,name:'SIM '+id,spec:{model,length,beam},pos,course,knots,
            exercisePort:ports[code][n%ports[code].length]});
          n++;
        }
        next+=spacing;
      }
      next-=len;
    }
  }
  lane(centre,'N',1820,2140,325,0);
  lane([...centre].reverse(),'S',1770,1240,322,2);
  lane(routes.find(r=>r.id==='nakanose').axis,'M',2190,1800,85,1);
  lane(entrance,'E',2370,1350,870,4);
  lane([...entrance].reverse(),'W',2310,1780,850,5);
  return fleet;
}
export default {features:[],exerciseFleet};
