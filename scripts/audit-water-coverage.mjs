// Development-only inventory. A route, a menu entry, and a port-district
// prediction are different units. Never add their counts as distinct places.
import {writeFileSync,mkdirSync} from 'node:fs';
import {join} from 'node:path';
import {atlasCatalogue} from '../src/atlas-index.js';
import atlas from '../data/port-atlas.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import {itineraries,startWest} from '../src/western.js';
import {westernMarks} from '../src/west-marks.js';
import {fallbackTraffic} from '../src/feeds.js';
import {unproject} from '../src/coordinates.js';
import {KNOT} from '../src/dynamics.js';

const out=process.argv[2]||'water-coverage';
mkdirSync(out,{recursive:true});
function save(file,rows){
  const quote=v=>'"'+String(v??'').replaceAll('"','""')+'"';
  const fields=Object.keys(rows[0]);
  writeFileSync(join(out,file+'.csv'),'\uFEFF'+[fields,...rows.map(r=>fields.map(f=>r[f]))].map(r=>r.map(quote).join(',')).join('\r\n')+'\r\n');
}
const western=[];
for(const id of Object.keys(itineraries)){
  const ship=id==='syowa'?'icebreaker':['chaophraya','ondoKure'].includes(id)?'pleasure':'container';
  const sim=startWest(ships,id,ship);
  const {x,z,heading}=sim.own,{lon,lat}=unproject(sim.own);
  fallbackTraffic(sim,[]);
  const near=sim.traffic.filter(t=>t.active&&t.speed>0&&Math.hypot(t.x-x,t.z-z)<3000);
  const currents=[],sources=new Set();
  for(let j=0;j<24;j++){
    sim.time=j*3600;
    const w=sim.west.water(sim.epoch+sim.time*1000,x,z);
    if(w&&Number.isFinite(w.speed)){
      currents.push(w.speed/KNOT);
      sources.add(sim.west.local?.model||w.source||'模擬');
    }
  }
  western.push({id,ship,lon,lat,epoch:new Date(sim.epoch).toISOString(),n:currents.length,
    peakKt:currents.length?Math.max(...currents).toFixed(4):null,
    water:!currents.length?'データなし':currents.every(n=>n===0)?'全時刻ゼロ':'非ゼロあり',
    source:[...sources].join(' / '),moving:near.length,opposite:near.filter(t=>Math.cos(t.heading-heading)<-Math.SQRT1_2).length});
}
save('departures',western);
const index=new Map(western.map(r=>[r.id,r]));
function register(type,id,key,name,lon,lat,part){
  const valid=Number.isFinite(lon)&&Number.isFinite(lat);
  const linked=type==='local'&&index.has(id);
  const route=['sea','pier'].includes(type);
  const lights=valid?westernMarks.filter(b=>Math.hypot((b.lon-lon)*111195*Math.cos(lat*Math.PI/180),(b.lat-lat)*111195)<=3000):[];
  return {type,id,key,name,lon,lat,part,westMarkIds:lights.map(m=>m.source).join(' / '),
    currentAndTraffic:linked?'departures.csv 同一モード標準出発点のみ':route?'遠洋検査の経路IDを参照。個別の港内は未検査':'未調査',
    sweep:route?'routes.csv 同一経路上のみ':'未調査',lightBase:lights.length?'灯標別台帳で照合。近傍は概算':'西日本灯標の近傍照合なし',
    recommendation:'現行改補版との一致は未判定'};
}
const rows=atlasCatalogue().map(r=>register(r.uid.split('.')[0],r.id,r.uid,r.name,r.lon,r.lat,r.part));
save('catalogue',rows);
save('districts',atlas.ports.map(([id,name,region,,i,code])=>register('district',id,code,region+' '+name,...atlas.nodes[i])));
console.log({entries:rows.length,districts:atlas.ports.length,departures:western.length,nonzero:western.filter(r=>r.water==='非ゼロあり').length,
  noCurrent:western.filter(r=>!r.n).length,noClose:western.filter(r=>!r.moving).length,noOpposing:western.filter(r=>!r.opposite).length});
