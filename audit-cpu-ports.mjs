// Node-only. Run after all 16 port JSON packs and their identifiers are installed.
// node audit-cpu-ports.mjs --write   validates both directions and updates CPU-ROUTES.md.
// node audit-cpu-ports.mjs sydney   checks a named port without updating the document.
import {readFileSync,writeFileSync} from 'node:fs';
import {regions} from './src/world.js';
import {itineraries,startWest} from './src/western.js';
import {fallbackTraffic} from './src/feeds.js';
import {safeWater} from './src/traffic-water.js';
import {tick} from './src/simulation.js';
import {setCruise} from './src/dynamics.js';
import {chartGoal,chartLanes} from './src/traffic-charts.js';
import ships from './data/ships.json' with {type:'json'};

const ports={
  newyork:'USNYC',losangeles:'USLAX',longbeach:'USLGB',houston:'USHOU',
  neworleans:'USMSY',seattle:'USSEA',sanfrancisco:'USSFO',miami:'USMIA',
  rotterdam:'NLRTM',hamburg:'DEHAM',antwerp:'BEANR',lehavre:'FRLEH',
  felixstowe:'GBFXT',genoa:'ITGOA',barcelona:'ESBCN',piraeus:'GRPIR'
};
const write=process.argv.includes('--write');
const ids=process.argv.slice(2).filter(v=>v!=='--write');
if(ids.length&&write)throw new Error('一部の港だけを指定した場合は文書を更新できません。');
const selected=ids.length?ids:Object.keys(ports);
const missing=selected.filter(id=>!regions[id]?.port||!itineraries[id]?.chart);
if(missing.length){
  console.error('未収録（港IDとJSONを確認）',missing.join(' '));
  process.exit(2);
}
function run(id,part){
  const sim=startWest(ships,id,'container','archive',part);
  fallbackTraffic(sim,sim.traffic);
  setCruise(sim.own,0);
  sim.driftOff=true;sim.current=null;sim.feed.weather={wind:0};
  const lanes=chartLanes(sim);
  if(lanes.length<2||lanes.some(p=>p.points.length<2))throw new Error('入出港線が不足');
  if(ports[id]&&chartGoal(lanes,ports[id])!==id)throw new Error('仕向港コード不一致');
  const moved=new Set();
  const initial=new Map(sim.traffic.map(t=>[t,{x:t.x,z:t.z}]));
  function sample(){
    for(const t of sim.traffic){
      if(!t.active)continue;
      const start=initial.get(t);
      const distance=Math.hypot(t.x-start.x,t.z-start.z);
      if(t.speed>0&&!(t.voyage||t.track||t.line))throw new Error(t.id+' 航路未割当');
      if(distance>0&&!safeWater(sim,t,t))throw new Error(t.id+' 通航不可 '+sim.time.toFixed(1)+'秒');
      if(distance>5)moved.add(t);
    }
  }
  for(let i=0;i<9000;i++){
    tick(sim,.1);
    if(sim.ended)throw new Error('途中終了 '+sim.ended);
    if(i%10===0)sample();
  }
  sample();
  if(!moved.size)throw new Error('移動したCPU船なし');
  return {count:moved.size+' / '+initial.size,vertices:lanes[part===2?1:0].points.length};
}
const rows=[];
for(const id of selected){
  const runs=[];
  for(const part of [0,2]){
    try{runs.push(run(id,part));}
    catch(e){console.error(id,part===2?'出港':'入港',e.message);process.exitCode=1;}
  }
  if(runs.length!==2)continue;
  const [a,b]=runs;
  const row='| '+regions[id].label[0]+' | '+(ports[id]??id)+' | あり。入出港 | '+a.vertices+' / '+b.vertices+' | '+a.count+' | '+b.count+' |';
  console.log(row);
  rows.push(row);
}
console.log('両方向確認',rows.length,'/',selected.length);
if(write&&!process.exitCode&&rows.length===selected.length){
  const path=new URL('./CPU-ROUTES.md',import.meta.url);
  const marker='<!-- cpu-ports-audit -->';
  const body=readFileSync(path,'utf8').split(marker)[0].trimEnd();
  const table=[
    marker,'## 米欧の追加16港','',
    '基本69条件の集計とは別に、自船が200 m級コンテナ船の入港開始・出港開始の2条件で港ごとに各15分間、架空交通を検査した。[再計測スクリプト](audit-cpu-ports.mjs)は各方向で少なくとも1隻が5 mを超えて動き、1秒ごとの判定で航行中の未割当と移動船の通航不可がともに0件だった場合に表を更新する。航路全長の走破や実水深の検証は含まない。港名とコードは[仕向地照合](src/traffic-charts.js)で使用する。','',
    '| 港 | コード | 標準航路 | 入 / 出の点数 | 入港開始の移動 / 登録 | 出港開始の移動 / 登録 |',
    '|---|---|---|---:|---:|---:|',...rows,''
  ];
  writeFileSync(path,body+'\n\n'+table.join('\n'));
}
