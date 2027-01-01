// Shoreline segments in port areas are candidate quay faces for the game.
// Fixture locations are estimates. Natural coasts away from ports stay solid.
import {project,unproject} from './coordinates.js';
import {kimitsuBasin} from './kisarazu.js';
import {ulcvBerth} from './ulcv.js';
import {ikiPorts} from './iki-ports.js';
import places from '../data/places.json' with {type:'json'};
import directory from '../data/harbour-index.json' with {type:'json'};

const named=/港|ふ頭|埠頭|桟橋|岸壁|船着場/;
const localPorts=places.filter(p=>named.test(p.ja)).map(p=>project(p.lon,p.lat));
const catalogue=new WeakMap(),cache=new WeakMap();
function portData(sim){
  if(catalogue.has(sim))return catalogue.get(sim);
  const map=sim.west?.geography?.toLocal??project,chart=sim.west?.route?.chart;
  const islands=sim.mode==='ikiTsushima'||sim.mode==='tsushimaRun';
  const ports=islands?[]:[...localPorts,...directory.map(([,,x,y])=>project(x,y)),project(140.095316,35.594231)];
  // Include the existing Yokosuka harbour exercise starts in the quay index.
  if(!sim.west)ports.push(project(139.65565,35.29592),project(139.64044,35.29839));
  const piers=[];
  // A short kink in the chart at V2 and the Garden dolphin must not
  // split the face into two unrelated berths during the final approach.
  const island=sim.west?.route?.shodoQuay;
  const target=island??sim.west?.route?.nagoya;
  if(target?.face){
    const [a,b]=target.face.map(p=>map(...p)),dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz);
    const sign=target.dir;
    piers.push({key:(island?'shodo-':'nagoya-')+target.key,x:a.x,z:a.z,u:b.x,v:b.z,
      nx:-sign*dz/l,nz:sign*dx/l,height:3});
    ports.push(a);
  }
  for(const p of chart?.ports??[])if(Number.isFinite(p.lon+p.lat))ports.push(map(p.lon,p.lat));
  for(const [p] of chart?.wharfEdges??[])ports.push(map(...p));
  if(chart?.berth)ports.push(map(chart.berth.lon,chart.berth.lat));
  if(sim.mode==='izuRun'||sim.mode==='sadoRun')for(const {face,key,side} of chart?.ports??[]){
    if(!face)continue;
    const [{x,z},{x:u,z:v}]=face.map(p=>map(...p)),l=Math.hypot(u-x,v-z);
    piers.push({key:(sim.mode==='izuRun'?'izu-':'sado-')+key,x,z,u,v,nx:side*(z-v)/l,nz:side*(u-x)/l,height:3});
  }
  // Only the designated outer face accepts lines. Keep the gangway and
  // all other fixture edges out of automatic mooring.
  if(sim.mode==='ryukyu')for(const p of chart?.ports??[]){
    if(!p.pontoon||!p.taneQuay)continue;
    const [{x,z},{x:u,z:v}]=p.taneQuay.map(q=>map(...q)),l=Math.hypot(u-x,v-z);
    piers.push({key:'tane-'+p.key,x,z,u,v,nx:(v-z)/l,nz:(x-u)/l,height:1.55});
  }
  if(islands)for(const [key,{a,b,height}] of Object.entries(ikiPorts)){
    const {x,z}=map(...a),{x:u,z:v}=map(...b),l=Math.hypot(u-x,v-z);
    ports.push({x,z});
    piers.push({key,x,z,u,v,nx:(v-z)/l,nz:(x-u)/l,height});
  }
  const result={ports,piers};catalogue.set(sim,result);return result;
}
export function edgeDistance(p,e){
  const dx=e.u-e.x,dz=e.v-e.z;
  const f=Math.min(1,Math.max(0,((p.x-e.x)*dx+(p.z-e.z)*dz)/(dx*dx+dz*dz)));
  return Math.hypot(p.x-e.x-f*dx,p.z-e.z-f*dz);
}
export function nearbyQuays(sim,range=800){
  const p=sim.own;
  if(!sim.coast?.nearbyEdges)return [];
  if(sim.west?.route.izu?.beach&&Math.hypot(sim.west.path[0].x-p.x,sim.west.path[0].z-p.z)<350)return [];
  const old=cache.get(sim);
  if(old&&old.coast===sim.coast&&old.range>=range&&Math.hypot(p.x-old.x,p.z-old.z)<80)return old.list;
  const {ports,piers}=portData(sim);
  const list=piers.filter(e=>edgeDistance(p,e)<range+120);
  if(ulcvBerth(p)||kimitsuBasin(unproject(p))||ports.some(q=>(p.x-q.x)**2+(p.z-q.z)**2<(4000+range)**2)){
    for(const e of sim.coast.nearbyEdges(p,range+120)){
      if(e.fixtureRing)continue; // Breakwaters and standalone scenery have no automatic quay fittings.
      const {x,z,u,v}=e,dx=u-x,dz=v-z,l=Math.hypot(dx,dz);
      if(l<30||edgeDistance(p,e)>range+120)continue;
      const a=(x+u)/2,b=(z+v)/2;
      if(piers.some(q=>edgeDistance({x:a,z:b},q)<4||
        (sim.mode==='izuRun'||sim.mode==='sadoRun')&&edgeDistance({x:(q.x+q.u)/2,z:(q.z+q.v)/2},e)<3&&Math.abs((dx*q.nx+dz*q.nz)/l)<.04||
        (sim.west?.route?.nagoya?.face||sim.west?.route?.shodoQuay)&&Math.abs((dx*q.nx+dz*q.nz)/l)<.04&&edgeDistance(p,q)<250&&
        Math.abs((a-q.x)*q.nx+(b-q.z)*q.nz)<5))continue;
      let nx=dz/l,nz=-dx/l;
      if(sim.coast.inland(a+nx*.8,b+nz*.8)){nx=-nx;nz=-nz;}
      if(sim.coast.inland(a+nx*.8,b+nz*.8))continue;
      list.push({x,z,u,v,nx,nz,height:3,key:x+','+z+','+u+','+v});
    }
  }
  cache.set(sim,{coast:sim.coast,x:p.x,z:p.z,range,list});
  return list;
}
export function ikiRestriction(sim){
  if(sim.own.spec.appearance!=='cargoFerry121')return '';
  const {lon,lat}=unproject(sim.own);
  if(lon<129.60||lon>129.86||lat<33.68||lat>33.91)return '';
  const d=([x,z])=>Math.hypot((x-lon)*92500,(z-lat)*111000);
  if(d(ikiPorts.ashibe.a)<1900)return 'ashibe';
  if(d(ikiPorts.gonoura.a)>420||sim.berthFace&&sim.berthFace.edge.key!=='gonoura')return 'iki';
  return '';
}
