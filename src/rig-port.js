// Approximate game protection zones, not legal port limits. Distances are
// estimated buffers around the game's own ports, terminals and quay faces.
// Use the active chart's projection for its own features. Never use the ends
// of a strait / open-water transit as if they were harbour entrances.
import {project,unproject} from './coordinates.js';
import {regions} from './world.js';
import directory from '../data/harbour-index.json' with {type:'json'};
import {bayQuays} from './bay-landmarks-data.js';
import {callSites} from './amami-calls.js';
import {iseTerminals} from './ise-ferry.js';
import {ferryPorts} from './sakura-route.js';
import {taneMarkers} from './tane-route.js';
import {ikiPorts} from './iki-ports.js';
import {inletLine} from './uraga-inlet.js';

const nearby=new Map(),active=new WeakMap(),lastArea=new WeakMap();
const cell=(x,y)=>x*20000+y;
const lonScale=lat=>Math.max(1000,111320*Math.cos(lat*Math.PI/180));
function mark(lon,lat,radius){
  if(!Number.isFinite(lon+lat))return;
  const scale=lonScale(lat),a=radius/scale,b=radius/110500;
  const point={lon,lat,scale,r2:radius*radius};
  for(let x=Math.floor((lon-a)*10);x<=Math.floor((lon+a)*10);x++)
    for(let y=Math.floor((lat-b)*10);y<=Math.floor((lat+b)*10);y++){
      const id=cell(x,y);
      if(!nearby.has(id))nearby.set(id,[]);
      nearby.get(id).push(point);
    }
}
function catalogue(){
  for(const [id,,lon,lat] of directory)mark(lon,lat,regions[id]?.port?2350:1350);
  for(const [,,lon,lat,length] of bayQuays)mark(lon,lat,Math.min(2300,1260+length*.55));
  for(const p of [...callSites,...iseTerminals,...ferryPorts,...taneMarkers])mark(p.lon,p.lat,950);
  for(const p of Object.values(ikiPorts))mark(...p.a,1000);
  for(const [x,z] of inletLine){const p=unproject({x,z});mark(p.lon,p.lat,380);}
  // Other markers from globe-areas, harbour-east / overseas and the
  // alongside starts. Keep this independent of the atlas and simulation.
  for(const p of [[139.65565,35.29592,2020],[139.64044,35.29839,1500],
    [139.6722,35.30766,1360],
    [139.760404,35.640878,1740],[139.983,35.647,1900],[139.8517,34.9867,1180],
    [130.56869,31.580565,1200],[129.494905,28.387398,960],[129.023888,27.738067,850],
    [128.665588,27.398251,840],[128.400393,27.039079,830],[127.879937,26.640516,950],
    [127.670231,26.210741,2150],[-82.346829,23.137834,1560],[-80.164,25.768,2150],
    [-80.118,26.0937,1680],[-82.7613,23.0045,1840]])mark(...p);
}
function nearPort({lon,lat}){
  if(!nearby.size)catalogue();
  const rows=nearby.get(cell(Math.floor(lon*10),Math.floor(lat*10)));
  if(rows)for(const p of rows)if(((lon-p.lon)*p.scale)**2+((lat-p.lat)*110500)**2<=p.r2)return true;
  return false;
}
function indexRoute(w){
  const {route:r,path,geography}=w,c=r?.chart;
  const rows=new Map();
  function insert(x,z,radius){
    if(!Number.isFinite(x+z))return;
    for(let i=Math.floor((x-radius)/2000);i<=Math.floor((x+radius)/2000);i++)
      for(let j=Math.floor((z-radius)/2000);j<=Math.floor((z+radius)/2000);j++){
        const key=cell(i,j);
        if(!rows.has(key))rows.set(key,[]);
        rows.get(key).push({x,z,r2:radius*radius});
      }
  }
  const map=geography?.toLocal??c?.toLocal??project;
  function add(p,radius){
    if(!p)return;
    if(Number.isFinite(p.x+p.z)){insert(p.x,p.z,radius);return;}
    const lon=p.lon??p[0],lat=p.lat??p[1];
    if(!Number.isFinite(lon+lat)||!map)return;
    const q=map(lon,lat);insert(q.x,q.z,radius);
  }
  for(const p of c?.ports??[])add(p,1250);
  for(const edge of c?.wharfEdges??[]){add(edge[0],750);add(edge[1],750);}
  add(c?.berth,1050);
  for(const p of r?.shodoQuay?.face??r?.nagoya?.face??[])add(p,950);
  add(r?.exercise?.a,820);add(r?.exercise?.b,820);
  if(r&&path?.length){
    if(r.exercise&&!r.exercise.uraga)add(path[0],550);
    if(r.shodo||r.shodoQuay||r.tane||r.sakura||r.iseFerry){
      if(!r.shodo?.near&&!r.tane?.approach)add(path[0],650);
      add(path.at(-1),650);
    }
  }
  const value={route:r,geography,path,rows};
  active.set(w,value);
  return value;
}
export function rigInPort(s){
  const {own:b,bakumatsu:h,west:w}=s;
  if(b.docking||s.mooring||s.departure||s.anchor||s.berthFace||s.ghostRaft||
    s.automatic?.mode==='berth'||w?.lock||w?.mooring||w?.berth)return true;
  if(h?.complete)return true;
  if(b.spec?.cutter&&!w)return false; // dedicated exercise off the channel
  if(h?.world){
    // The world legs run on their own local plane, which starts at (0,0).
    const first=h.path?.[0],last=h.path?.at(-1);
    if(first&&last&&(Math.hypot(b.x-first.x,b.z-first.z)<950||Math.hypot(b.x-last.x,b.z-last.z)<950))return true;
    return !!b.voyageFix&&nearPort(b.voyageFix);
  }
  // Bound repeated coordinate conversions at high simulation rates.
  // The active berth / anchor checks above are instantaneous.
  let area=lastArea.get(b);
  if(!area||Math.abs(area.x-b.x)+Math.abs(area.z-b.z)>6||b.voyageFix){
    area={x:b.x,z:b.z,inPort:nearPort(b.voyageFix??unproject(b))};
    lastArea.set(b,area);
  }
  if(area.inPort)return true;
  if(!w)return false;
  let v=active.get(w);
  if(!v||v.route!==w.route||v.geography!==w.geography||v.path!==w.path)v=indexRoute(w);
  const rows=v.rows.get(cell(Math.floor(b.x/2000),Math.floor(b.z/2000)));
  if(rows)for(const p of rows)if((b.x-p.x)**2+(b.z-p.z)**2<=p.r2)return true;
  return false;
}
