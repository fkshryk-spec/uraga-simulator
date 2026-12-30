import {chart,kt,offset} from './north-voyage.js';
import {routes} from './north-routes.js';
import {britishTide} from './british-landmarks.js';
const routesById=new Map(routes.map(r=>[r.id,r]));
const cache=new Map();
function lane(id){
  if(!cache.has(id))cache.set(id,chart(routesById.get(id)));
  return cache.get(id);
}
// Independent civil traffic follows its own centreline and elapsed time.
const junctions={
  uk:['uk','uk-west','uk-deep','uk-calais','uk-dunkirk-back'],
  me:['me','me-in'],cn:['cn','cn-south'],jp:['jp-tempo','jp-beppu','jp-oita-back']
};
const ferries=['uk-solent','uk-wight','uk-wight-back'];
export function crossings(id,region){
  if(region==='uk'&&/^uk-(solent|wight)/.test(id))return ferries;
  return junctions[region]??[];
}
const ferr={id:'ferry',model:'ferry145',length:145,beam:24};
const box={id:'container',model:'cargo',length:270,beam:39};
const gas={id:'lng',model:'lng',length:290,beam:49};
const oil={id:'product',model:'tanker',length:225,beam:37};
const pax={id:'tour',model:'passenger',length:220,beam:31};
export function commercialTraffic(s,show,wet,time){
  if(s.dock)return true;
  const lines=crossings(s.id,s.region);
  for(const [i,id] of lines.entries()){
    const t=lane(id),space=s.region==='cn'?3800:8600;
    const ferry=/calais|dunkirk|wight|beppu/.test(id);
    const spec=ferry?ferr:id==='me-in'?gas:id==='me'||id==='uk-deep'?oil:i===2||id==='uk-solent'?pax:box;
    const phase=(i*1751+1310+s.elapsed*kt*(ferry?17:12))%space;
    for(let j=0;j<t.length;j+=space){
      if(j+phase>=t.length)break;
      const p=t.position(j+phase),d=offset(s,p);
      if(d.d>6700||d.d<Math.max(spec.length,s.ship.length)||!wet(p))continue;
      show('lane-'+id+'-'+(j/space%4),spec,d.x,d.z,p.heading,time);
    }
  }
  return lines.length>0&&(!['jp','uk','me'].includes(s.region)||s.region==='uk'&&s.lon>-.5&&s.lat<51.75||s.region==='jp'&&s.lon>134.9||s.region==='me'&&s.lat>24);
}
function duration(id,knots){
  const nm=Math.round(lane(id).length/1852);
  return nm.toLocaleString()+'海里・'+(nm/24/knots).toFixed(1)+'日';
}
export function localWater(s){
  const month=new Date(s.epoch).getUTCMonth()+1;
  const rising=Math.sin(s.epoch/44700000*Math.PI*2)>0?'上げ潮':'下げ潮';
  const season={'sa-amazon':[4,7,9,16],'af-nile':[8,10,3,5],'af-congo':[11,1,6,10],'af-niger':[8,10,4,8]}[s.id];
  if(season){
    const [a,b,lo,hi]=season,high=a>b?month>=a||month<=b:month>=a&&month<=b;
    const depth=(high?hi:lo)+.6*Math.sin(s.lon*6+s.lat*4);
    return (high?'増水期':'減水期')+'・模擬水深 '+depth.toFixed(1)+' m　浅瀬注意'+(depth<s.ship.draft+1?'　喫水余裕不足':'')+'（推定）';
  }
  if(s.id==='af'||s.id==='af-suez')return '同速15 kt換算（待機なし・推定） 喜望峰 '+duration('af',15)+' ／ スエズ '+duration('af-suez',15);
  if(s.region==='cn')return '沿岸VTS・模擬交通　'+(s.lat>32?'黄海・渤海':s.lat>27?'長江河口・杭州湾':'華南・珠江河口')+'　浅瀬・'+rising+'（推定）';
  if(s.region==='uk')return britishTide(s)+(s.lat<51.84&&s.lon>1&&s.lon<2?'　サンデッティ浅瀬・分離通航':'');
  if(s.id==='sa-plata')return '浚渫航路（推定）　航路外は浅瀬';
  if(s.id==='ak-anchorage')return 'クック湾奥は大潮差　'+rising+'（推定）';
  return '';
}
export function laneOverlay(g,proj,track,translate=name=>name){
  const r=track.route;
  g.save();
  for(const id of crossings(r.id,r.region)){
    if(id===r.id)continue;
    const f=/calais|dunkirk|wight/.test(id);
    g.strokeStyle=f?'#f8dc77b8':'#b7a6ffba';g.setLineDash(f?[2,4]:[6,4]);g.lineWidth=1.4;
    g.beginPath();for(const p of lane(id).points)g.lineTo(...proj(p.lon,p.lat));g.stroke();
  }
  const places=r.region==='uk'?[['サンデッティ浅瀬',1.87,51.3],['サンク沖',1.74,51.89]]:
    r.region==='me'?[['ホルムズ島',56.46,27.063],['ケシュム島',55.88,26.81],['ララク島',56.36,26.87],['ムサンダム',56.29,26.22]]:[];
  g.font='12px sans-serif';g.fillStyle='#ffda95';
  const used=[];
  for(const [name,x,y] of places){
    const [a,b]=proj(x,y);
    if(used.some(([u,v])=>Math.abs(a-u)<90&&Math.abs(b-v)<17))continue;
    used.push([a,b]);g.fillText(translate(name),a,b);
  }
  g.restore();
}
