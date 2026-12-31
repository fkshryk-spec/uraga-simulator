// Regenerate with node scripts/nz-ports.mjs <directory-of-base-charts>.
// Base inputs are not shipped. Only OSM-derived lateral lights and container
// cranes inside each chart are extracted from tmp/<id>-coast.json.
import {readFileSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {nzPorts,nzSources as src} from '../src/new-zealand.js';
const root=process.argv[2];
if(!root)throw Error('Provide the directory of the four base charts.');
const read=where=>JSON.parse(readFileSync(where));
const portData={
  auckland:{
    via:[[174.859,-36.7203],[174.802,-36.7834,1670],[174.842,-36.8242,1740],[174.82,-36.834,500],[174.808,-36.8383,650],[174.781,-36.8383]],
    terminal:'Fergusson Wharf',crane:t=>t.lat> -36.8406?0:256,
    points:[['オークランド港','Auckland',174.781,-36.844],['ファーガソン埠頭','Fergusson Wharf',174.785,-36.842],
      ['ランギトト水道','Rangitoto Channel',174.818,-36.766],['ノースヘッド','North Head',174.812,-36.827]],
    channelSource:src.nzFX,portSource:src.nzAKL,
    note:'Port of Auckland · Bravo PS to Fergusson (FX), CSV, Bravo から COMPORT まで。埠頭進入部は対象外。'
  },
  wellington:{
    // Alpha and SWP01–04 inbound, SWP05–09 outbound. Do not reverse the arrival route.
    via:[[49.41,24],[50.50,21.25],[51.16,19.56],[51.55,17.05,880],[50.18,16.18],[48.1,16.45]],
    out:[[48.1,16.45],[49.70,16.65],[50.80,17.24,880],[51.01,19.55],[50.30,21.20],[49.49,22.51]],
    dm:[174,41],terminal:'Thorndon Container Wharf',crane:()=>108,
    points:[['ウェリントン港','Wellington',174.786,-41.28],['ソーンドン埠頭','Thorndon Container Wharf',174.789,-41.2765],
      ['バレット礁','Barrett Reef',174.837,-41.357],['マティウ島','Matiu / Somes Island',174.865,-41.259]],
    channelSource:src.nzWLG,portSource:src.nzWLG2018,
    note:'CentrePort · Wellington Channel。標準入港 Alpha～SWP04、出港 SWP05～09。両者をつなぐソーンドン埠頭沖の区間は推定。'
  },
  lyttelton:{
    via:[[51.22,34.91],[47.8187,36.255,500],[43.7,36.75]],
    dm:[172,43],terminal:'Cashin Quay',crane:()=>173,
    points:[['リトルトン港','Lyttelton',172.719,-43.607],['カシン埠頭','Cashin Quay',172.725,-43.6094],
      ['ゴドリー岬','Godley Head',172.807,-43.59],['キャンプ湾','Camp Bay',172.801,-43.617]],
    channelSource:src.nzLYT,portSource:src.nzLYT,
    note:'Lyttelton Port Company · Pilot Boarding Station Bravo to Cashin Quay。キャンプ湾沖経由。'
  },
  tauranga:{
    via:[[12.62,33.52],[10.81,36.12],[9.81,37.55,540],[9.81,38.21,510],[10.75,38.59,450],[10.87,38.94],[10.69,39.50]],
    dm:[176,37],terminal:'Sulphur Point',crane:()=>97,
    points:[['タウランガ港','Tauranga',176.1833,-37.65],['サルファーポイント','Sulphur Point',176.1749,-37.661],
      ['マウントマウンガヌイ','Mount Maunganui',176.172,-37.631],['ステラ水道','Stella Passage',176.1782,-37.6583]],
    channelSource:src.nzTRG,portSource:src.nzTRG,
    note:'Port of Tauranga · Port Information for Ships Masters p.18。Foxtrotからタネアを経てステラ水道まで。'
  }
};
const dist=([x,y],[u,v])=>Math.hypot(x-u,y-v);
function sample(points,xy,ll,shift=0){
  const a=points.map(xy),path=[a[0]];
  const add=p=>{
    const q=path.at(-1),n=Math.ceil(dist(q,p)/680);
    for(let i=1;i<=n;i++)path.push([q[0]+(p[0]-q[0])*i/n,q[1]+(p[1]-q[1])*i/n]);
  };
  for(let i=1;i<a.length-1;i++){
    const b=a[i],l=dist(a[i-1],b),r=dist(a[i+1],b);
    const heading=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]);
    const h=heading(a[i-1],b),turn=heading(b,a[i+1])-h;
    const angle=Math.atan2(Math.sin(turn),Math.cos(turn)),tan=Math.tan(Math.abs(angle)/2);
    if(tan<.002){add(b);continue;}
    const d=Math.min((points[i][2]||640)*tan,.44*Math.min(l,r));
    const radius=d/tan*Math.sign(angle);
    const center=[b[0]-d*Math.cos(h)-radius*Math.sin(h),b[1]-d*Math.sin(h)+radius*Math.cos(h)];
    const n=Math.ceil(Math.abs(angle)/.15);
    for(let j=0;j<=n;j++){
      const theta=h+angle*j/n;
      add([center[0]+radius*Math.sin(theta),center[1]-radius*Math.cos(theta)]);
    }
  }
  add(a.at(-1));
  return path.map(([x,y],i)=>{
    const [u,v]=path[Math.max(0,i-1)],[r,s]=path[Math.min(i+1,path.length-1)];
    const k=shift/Math.hypot(r-u,s-v);
    return ll([x+(s-v)*k,y-(r-u)*k]);
  });
}
function lights(elements,route,xy){
  const track=route.map(xy),rows=[];
  for(const {id,lon,lat,tags:t} of elements){
    const kind=t?.['seamark:type'];
    if(!['beacon_lateral','buoy_lateral'].includes(kind)||!Number.isFinite(lon+lat))continue;
    const p=xy([lon,lat]);
    if(!track.some(q=>dist(p,q)<1050))continue;
    const color=t['seamark:light:colour'],character=t['seamark:light:character'],period=+t['seamark:light:period'];
    if(!['red','green'].includes(color)||!['Iso','Fl'].includes(character)||!(period>0))continue;
    const group=+(t['seamark:light:group']||1);
    if(![1,2,3].includes(group))continue;
    const intervals=character==='Iso'?[[0,period*.5]]:Array.from({length:group},(_,i)=>{
      const start=i*period/(group+1);
      return [start,start+Math.min(.45,period/(group+1)/2)];
    });
    const buoy=kind==='buoy_lateral',type=buoy?'buoy':'beacon',side=color==='green'?'右':'左';
    const name=t.name||t['seamark:name']||t.ref||'';
    const height=+t['seamark:light:height'],range=+t['seamark:light:range'];
    rows.push({lon,lat,name:(side+'舷'+(buoy?'灯浮標':'灯標')+' '+name).trim(),en:name||((side==='右'?'Starboard':'Port')+' '+type),
      color,type,regionA:true,estimated:true,osmId:id,focusEstimated:!height,rangeEstimate:!range,character:character+(group>1?'('+group+')':''),
      focusHeight:height||5,light:{period,intervals,tint:color,rangeNm:range||4},source:'OSM node '+id});
  }
  return rows;
}
const lines=read('data/atlas-lines.json');
const index=read('data/harbour-index.json').filter(r=>!Object.hasOwn(portData,r[0]));
for(const [id,ja,en,x0,y0] of nzPorts){
  const k=portData[id],base=read(join(root,id+'.json')),raw=read(join(root,'tmp',id+'-coast.json'));
  const kx=111320*Math.cos(y0*Math.PI/180);
  const xy=([x,y])=>[(x-x0)*kx,(y-y0)*110900];
  const ll=([x,y])=>[x0+x/kx,y0+y/110900].map(n=>+n.toFixed(7));
  const degrees=rows=>!k.dm?rows:rows.map(([x,y,r])=>[k.dm[0]+x/60,-k.dm[1]-y/60,r]);
  const via=degrees(k.via),route=sample(via,xy,ll);
  const opposite=k.out?sample(degrees(k.out),xy,ll):sample(via.slice().reverse(),xy,ll,46);
  const ports=k.points.map(([name,en,lon,lat])=>({name,en,lon,lat,landmark:'label'}));
  const marks=lights(raw.elements,route,xy);
  const cranes=raw.elements.filter(e=>e.type==='node'&&e.tags?.['seamark:crane:category']==='container')
    .map(e=>({kind:'container',terminal:k.terminal,lon:e.lon,lat:e.lat,heading:k.crane(e),osmNode:e.id,estimated:true}));
  const equipment={cranes,tanks:[],silos:[]},credits=base.credits;
  Object.assign(credits,{channelSource:k.channelSource,portSource:k.portSource,
    route:k.note+' 曲線・開始位置と終点、'+(k.out?'':'出港側の偏位、')+'地名の表示位置は一部推定。実航海には使えません。',
    equipment:'コンテナクレーンの座標はOSM収録点。仕様、向き、稼働状態、周辺の貨物は推定。',
    aids:'参考線付近の左右舷標識のうちOSMに灯色・周期のある一部を抜粋。点灯時間配分・灯高・到達距離は推定を含む。現況未確認。',
    equipmentSource:'https://www.openstreetmap.org/copyright',aidsSource:'https://www.openstreetmap.org/copyright'});
  const entry=route.findIndex(p=>dist(xy(p),xy(via[1]))<1000);
  const approach=via.length===3?Math.floor(route.length*.50):Math.max(1,entry);
  const chart={...base,route,opposite,approach,ports,marks,equipment,bridges:[],port:true,showLanes:true,fairways:true};
  writeFileSync('data/'+id+'.json',JSON.stringify(chart)+'\n');
  lines[id]=route.map(([x,y])=>[+x.toFixed(5),+y.toFixed(5)]);
  index.push([id,ja,ports[0].lon,ports[0].lat,'data/'+id+'.json',en,null]);
  console.log(id,route.length,opposite.length,approach,marks.length,cranes.length);
}
writeFileSync('data/atlas-lines.json',JSON.stringify(lines)+'\n');
const original=readFileSync('data/harbour-index.json','utf8').trimEnd();
const prefix=original.split('\n').filter(l=>!/^\["(?:auckland|wellington|lyttelton|tauranga)"/.test(l)).slice(0,-1).join('\n').trimEnd().replace(/,$/,'');
writeFileSync('data/harbour-index.json',prefix+',\n'+index.slice(-nzPorts.length).map(r=>JSON.stringify(r)).join(',\n')+'\n]\n');
