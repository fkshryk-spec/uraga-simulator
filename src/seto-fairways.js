import {setoSurvey} from '#area-data';
import {project} from './coordinates.js';
import {kurushimaLimits} from './kurushima.js';

// For the game chart only. 海上交通安全法施行令 別表第一・第二 and 港則法施行令
// 別表第一 水島, transcribed into data/seto-fairways.json. Numbers in
// vertices are true bearing and metres. Axis indices follow the 1-based
// numbering of the vertices in the Cabinet Order. Axis lines are estimates.
// 大槌島 and 小瀬居島 summits are estimates from the peaks of 国土地理院 DEM5A
// z15 tiles 28573/13043 and 28567/13048 respectively. See data for sources.
const rad=Math.PI/180;
const chart=p=>project(...p);
const dms=(x,m,s,y,n,t)=>[x+m/60+s/3600,y+n/60+t/3600];
const mean=(a,b)=>({x:(a.x+b.x)/2,z:(a.z+b.z)/2});

// Local WGS84 curvature approximation for offsets under 8 km. Compute
// before projecting into the simulator's Tokyo-centred world coordinates.
function offset([lon,lat],azimuth,distance){
  const p=lat*rad,a=azimuth*rad;
  const x=distance*Math.sin(a),y=distance*Math.cos(a);
  const d=1-.00669438*Math.sin(p)**2;
  const n=6378137/Math.sqrt(d),m=n*(1-.00669438)/d;
  const dy=(y-.5*x*x*Math.tan(p)/n)/m;
  return [lon+x/(n*Math.cos(p+dy))/rad,lat+dy/rad];
}

// The north entrance of Mizushima terminates on two different segments
// of the port limit. Retain the small corner between vertices 13 and 1.
function meet(from,azimuth,start,end){
  const to=offset(from,azimuth,2600);
  const dx=to[0]-from[0],dy=to[1]-from[1],ux=end[0]-start[0],uy=end[1]-start[1];
  const t=((from[0]-start[0])*dy-(from[1]-start[1])*dx)/(ux*dy-uy*dx);
  if(t<0||t>1)throw Error('Mizushima boundary mismatch');
  return [start[0]+t*ux,start[1]+t*uy];
}

// Sample the one-way lanes by length rather than by number of vertices.
// The two longer lanes bend around islands. Each chevron follows its own leg.
function arrows(axis){
  const marks=[];
  let next=520;
  for(let i=1;i<axis.length;i++){
    const a=axis[i-1],b=axis[i],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
    for(;next<length;next+=1400){
      if(i===axis.length-1&&length-next<180)break;
      marks.push({x:a.x+dx*next/length,z:a.z+dz*next/length,ux:dx/length,uz:dz/length});
    }
    next-=length;
  }
  return marks;
}
export function chevron({x,z,ux,uz},size){
  return [
    {x:x-size*(ux+uz*.66),z:z-size*(uz-ux*.66)},
    {x:x+size*.55*ux,z:z+size*.55*uz},
    {x:x-size*(ux-uz*.66),z:z-size*(uz+ux*.66)}
  ];
}

let cache;
export function setoFairways(){
  if(cache)return cache;
  if(!setoSurvey.routes)return null; // The western pack has not loaded yet.
  const origin={...setoSurvey.peaksFromDem5a};
  for(const [key,p] of Object.entries(setoSurvey.points))origin[key]=dms(...p);
  const routes=setoSurvey.routes.map(({id,name,en,way,vertices,axis})=>{
    const points=vertices.map(([key,az,d])=>offset(origin[key],az,d));
    if(id==='mizushima'){
      const start=origin.三百山;
      const corner=offset(start,226,1310),end=offset(corner,277.5,910);
      points.unshift(meet(points[0],320.5,start,corner));
      points.push(meet(points.at(-1),322.5,corner,end),corner);
    }
    const ring=points.map(chart);
    const mid=axis.map(([a,b])=>mean(ring[a-1],ring[b-1]));
    return {id,name,en,way,rings:[ring],center:way?[]:mid,arrows:way?arrows(mid):[]};
  });
  // The strait has an excluded inner area. No permanent one-way annotation.
  routes.push({id:'kurushima',name:'来島海峡航路',en:'Kurushima Kaikyo',
    rings:[kurushimaLimits.outer.map(chart),kurushimaLimits.inner.map(chart)],center:[],arrows:[]});

  // 令和6年海上保安庁告示第25号. These two lines serve different purposes.
  // Use the polar definitions of the separator, not the rounded positions
  // of virtual AIS marks (whose A/B names run in the opposite direction).
  const e=offset(origin.梶取鼻,27,5210),w=offset(e,258,1850);
  const gate=[origin.御手洗,origin.梶取鼻].map(chart),divider=[e,w].map(chart);
  cache={routes,gate,divider};
  return cache;
}

// Through traffic crossing the E line goes north of the separator for
// westbound at north flow or eastbound at south flow. Reverse below it.
export function westMouthArrows(flow,divider){
  const [east,west]=divider,mid=mean(east,west);
  const dx=west.x-east.x,dz=west.z-east.z,length=Math.hypot(dx,dz);
  const ux=dx/length,uz=dz/length;
  return [-1,1].map(side=>{
    const sign=flow==='N'?side:-side;
    return {x:mid.x-side*415*uz,z:mid.z+side*415*ux,ux:sign*ux,uz:sign*uz};
  });
}
