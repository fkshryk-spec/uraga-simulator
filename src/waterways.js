import {inBayLane} from './bay-rules.js';
// Playable-water estimates around the simulation's reference tracks.
// Neither the widths nor the minimum depth are real soundings or clearances.
import tokyo from '../data/coast.json' with {type:'json'};
import {westCoast as west,anchorages,world} from '#area-data';
import ferry from '../data/ferry.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import {project} from './coordinates.js';
import {routes,entrance,inside} from './zones.js';
import {harumiPath} from './passage.js';
import {westRoutes} from './west-routes.js';
import {awajiRoutes} from './awaji.js';
import {tokyoLanes} from './traffic-tokyo.js';
import {westernLanes} from './traffic-west.js';
import {etajimaLines} from './etajima.js';
import {bisanAnchorages} from './bisan-ports.js';
import {inEtajimaWater} from './etajima-water.js';

// Index OSM edges by easting for a vertical ray test. Build only the region
// in use. In particular we don't project the western coast on a Tokyo trip.
const column=x=>Math.floor(x/64);
const xy=p=>project(p[0],p[1]);
function landIndex(coast){
  const columns=new Map();
  const convert=coast!==tokyo?xy:([x,z])=>({x,z});
  for(const ring of coast.polygons){
    let a=convert(ring.at(-1));
    for(const p of ring){
      const b=convert(p);
      if(a.x!==b.x){
        const l=a.x<b.x?a:b,r=l===a?b:a;
        const slope=(r.z-l.z)/(r.x-l.x);
        for(let k=column(l.x);k<=column(r.x);k++){
          let edges=columns.get(k);
          if(!edges)columns.set(k,edges=[]);
          edges.push(l.x,r.x,l.z,slope);
        }
      }
      a=b;
    }
  }
  return columns;
}
let tokyoLand,westLand;
const bayShore=new WeakMap();
export function releaseWestIndex(){westLand=null;}
export function isDry(point){
  if(!Number.isFinite(point?.lon)||!Number.isFinite(point?.lat))return true;
  const {lon,lat}=point,{x,z}=project(lon,lat);
  const [w,s,e,n]=west.bounds,[x0,z0,x1,z1]=tokyo.bounds;
  let index;
  const chart=world.bay;
  if(chart.polygons&&lon>=chart.bounds[0]&&lon<=chart.bounds[2]&&lat>=chart.bounds[1]&&lat<=chart.bounds[3]){
    if(!bayShore.has(chart.polygons))bayShore.set(chart.polygons,landIndex(chart));
    index=bayShore.get(chart.polygons);
  }else if(x>=x0&&x<=x1&&z>=z0&&z<=z1)index=tokyoLand??=landIndex(tokyo);
  else if(west.polygons&&lon>=w&&lon<=e&&lat>=s&&lat<=n)index=westLand??=landIndex(west);
  else return true; // Never invent water outside the supplied coastline.
  const edges=index.get(column(x));
  let dry=false;
  if(edges)for(let i=0;i<edges.length;i+=4){
    if(x>=edges[i]&&x<edges[i+1]&&z<edges[i+2]+(x-edges[i])*edges[i+3])dry=!dry;
  }
  return dry;
}

const cell=x=>Math.floor(x/2000);
const key=(i,j)=>i*65536+j;
const margin=600; // Extra radius for coarse bathymetry cell queries.
const epsilon=1e-7; // Include the edge after a project/unproject round trip.
function buildIndex(western,bay){
  const bins=new Map(),all=[],seen=new Set();
  function add(a,b,radius){
    if(a.x>b.x||a.x===b.x&&a.z>b.z)[a,b]=[b,a];
    const id=[a.x,a.z,b.x,b.z,radius].join(',');
    if(seen.has(id))return;
    seen.add(id);
    const dx=b.x-a.x,dz=b.z-a.z,r=radius+margin+epsilon;
    const segment={x:a.x,z:a.z,dx,dz,inv:1/(dx*dx+dz*dz||1),radius};
    all.push(segment);
    for(let i=cell(a.x-r);i<=cell(b.x+r);i++){
      for(let j=cell(Math.min(a.z,b.z)-r);j<=cell(Math.max(a.z,b.z)+r);j++){
        const k=key(i,j);
        let list=bins.get(k);
        if(!list)bins.set(k,list=[]);
        list.push(segment);
      }
    }
  }
  function line(points){
    for(let i=1;i<points.length;i++)add(points[i-1],points[i],220);
  }
  if(bay){
    for(const leg of Object.values(bay)){
      line(leg.route.map(xy));
      if(leg.opposite?.length)line(leg.opposite.map(xy));
    }
    return {bins,all};
  }
  if(!western){
    for(const route of routes){
      line(route.axis);
      // Protect the edges too, including a hull straddling an entry gate.
      for(let i=0;i<route.ring.length;i++)add(route.ring[i],route.ring.at(i-1),40);
    }
    line(entrance);
    line(harumiPath);
  }
  const lanes=western?[...Object.values(westRoutes),...Object.values(awajiRoutes),
    ...westernLanes(undefined,'N'),...westernLanes(undefined,'S')]:[...tokyoLanes,ferry,ships.jetfoil];
  for(const route of lanes){
    line(route.points.map(xy));
    if(route.westPoints)line(route.westPoints.map(xy));
  }
  if(western)for(const route of etajimaLines)line(route.line);
  if(western)for(const {lon,lat,radius} of bisanAnchorages){
    const p=project(lon,lat);
    add(p,p,radius);
  }
  for(const {lon,lat} of anchorages){
    if((lon<136)!==western)continue;
    const p=project(lon,lat);
    add(p,p,350);
  }
  return {bins,all};
}

let westIndex,tokyoIndex;
const bays=new WeakMap();
// Geometric proximity deliberately ignores land, so a coarse chart cell
// with a dry centre can still be subdivided near a narrow entrance.
export function nearPassage(point,padMeters=0){
  if(!Number.isFinite(point?.lon)||!Number.isFinite(point?.lat)||!Number.isFinite(padMeters))return false;
  const {x,z}=project(point.lon,point.lat);
  if(point.lon>132.4&&point.lon<132.57&&point.lat>34.2&&point.lat<34.36&&inEtajimaWater(x,z))return true;
  if(point.lon>139.60&&point.lon<140.16&&point.lat>35.4&&point.lat<35.65&&inBayLane({x,z}))return true;
  if(point.lon>139.7&&point.lon<139.9&&point.lat>35.19&&point.lat<35.44){
    for(const r of routes)if(inside({x,z},r.ring))return true;
  }
  const index=point.lon<136?(westIndex??=buildIndex(true)):(tokyoIndex??=buildIndex(false));
  const bay=world.bay.routes;
  if(bay&&point.lon>139.59&&point.lon<140.18&&point.lat>35&&point.lat<35.71){
    if(!bays.has(bay))bays.set(bay,buildIndex(false,bay));
    if(inCorridor(bays.get(bay),x,z,padMeters))return true;
  }
  return inCorridor(index,x,z,padMeters);
}
function inCorridor(index,x,z,padMeters){
  const list=padMeters>margin?index.all:index.bins.get(key(cell(x),cell(z)));
  if(!list)return false;
  const extra=Math.max(0,padMeters)+epsilon;
  for(const s of list){
    const u=x-s.x,v=z-s.z;
    const t=Math.max(0,Math.min(1,(u*s.dx+v*s.dz)*s.inv));
    const dx=u-t*s.dx,dz=v-t*s.dz,r=s.radius+extra;
    if(dx*dx+dz*dz<=r*r)return true;
  }
  return false;
}
export function passageFloor(point){
  return nearPassage(point)&&!isDry(point)?11.5:null;
}
