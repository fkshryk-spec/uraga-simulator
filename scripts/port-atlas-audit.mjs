// Regenerate after scripts/port-atlas.py. Uses only simulator data and local
// source tables. No network access, no AIS transmission or remote requests.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {harbours,harbourFacts} from '../src/harbour-directory.js';
import {homeClearance} from '../src/home-clearance.js';
import {routes,inside,closest} from '../src/zones.js';
import {bayPassages} from '../src/bay-rules.js';
import {project} from '../src/coordinates.js';
import {setoFairways} from '../src/seto-fairways.js';
import {ikiAids} from '../src/iki-ports.js';
import {notices} from '../src/notice-data.js';
import {regionalBulletins} from '../src/regional-bulletins.js';

const root=fileURLToPath(new URL('../',import.meta.url));
function read(path){return JSON.parse(readFileSync(root+path+'.json','utf8'));}
const atlas=process.argv[2]?JSON.parse(readFileSync(process.argv[2],'utf8')):read('data/port-atlas');
const {nodes,ports,edges}=atlas;
if(!atlas.clearance)throw new Error('First regenerate port-atlas.json with scripts/port-atlas.py');
const seeds=new Map(read('scripts/port-atlas-seeds').map(row=>[row[0],row[4]]));
const latR=Math.PI/180;
const dist=([x,y],[u,v])=>Math.round(111195*Math.hypot((x-u)*Math.cos((y+v)*latR/2),y-v));
const jp=harbours.filter(p=>p.lon>=122&&p.lon<=147&&p.lat>=24&&p.lat<46&&!['busan','incheon','ulsan','shanghai'].includes(p.id));
// Explicit identities. E.g. Miike on Miyake island is not the Kyushu AIS
// record, nor is the Saga in Kochi the city in Kyushu. Never infer identity
// from geographic proximity alone.
const directory={
  HRR:'miyako',AOM:'aomori',HKP:'hakodate',KIJ:'niigata',MAI:'maizuru maizuruEast',SGM:'sendai',OAR:'oarai',
  TOB:'toba',IRK:'iragoPort',MRZ:'morozaki',OAX:'oma',WKW:'wakinosawa',IZH:'izuhara',HTK:'hitakatsu',HKT:'hakata',
  RYO:'ryotsu',OGI:'ogi',HIJ:'jetty6',KRE:'jetty7',MIZ:'mizushima tamashima',UNO:'uno',TAP:'takamatsu',
  OKP:'okayama',TYO:'tokyo tatsumi',KNM:'shimonoseki moji kokura tobata wakamatsu',OSA:'osaka',UKB:'kobe',HIM:'himeji',
  NGO:'nagoya',YKK:'yokkaichi',KNU:'kinuura',SBK:'sakai',WAK:'wakayama',IMB:'imabari',MYJ:'matsuyama',SKD:'sakaide',
  FKY:'fukuyama',IHA:'niihama',ONX:'onomichi',AMX:'amagasaki',YOK:'yokohama',KWS:'kawasaki',KZU:'kisarazu kimitsu futtsu',
  TTY:'tateyama',CHB:'chiba',YOS:'yokosuka'
};
const region={
  aomori:'AOM',hakodate:'HKP',niigata:'KIJ',oarai:'OAR',sendai:'SGM',maizuru:'MAI',miyako:'HRR',
  tsugaru:'AOM HKP OAX WKW',irago:'TOB IRK MRZ NGO',sadoRun:'RYO OGI',ikiTsushima:'HKT GON IZH ASB',
  tsushimaRun:'IZH HTK HKT',bay:'CHB KWS YOK',ryukyu:'KOJ NAZ NAH'
};
const routesJP=read('src/coastal-voyages');
const waypoints={
  SSB:'佐世保',AIN:'相浦',OSA:'大阪・咲洲|天保山',BPU:'^別府$',UKB:'神戸',OIP:'大分・西大分',SBS:'志布志',
  TTJ:'鳥取港',SMN:'境港',SAI:'西郷',SCR:'七類',YNG:'米子',IZH:'厳原',HTK:'比田勝',YOK:'横浜',HKT:'博多',
  MUR:'室蘭',TMK:'苫小牧',AOM:'青森港',HHE:'八戸港',SGM:'仙台港',OAR:'大洗港',NGO:'名古屋港',AFG:'秋田港',
  KIJ:'新潟西港',TRG:'敦賀港',OTR:'小樽',URK:'浦河',KUH:'釧路',ABA:'網走',RAU:'羅臼',MIK:'三崎'
};
const docks={
  YOS:['横須賀・入港演習','winter-call','吉倉 Y-4 目差し'],
  TYO:['芝浦～辰巳','tatsumi','辰巳・模擬岸壁'],
  NGO:['名古屋港','nagoya-berths','指定岸壁のモデル'],
  YOK:['横浜・大型船','ulcv','大型船用の岸壁モデル'],
  KZU:['木更津・君津','kisarazu','君津泊地'],
  HKT:['壱岐・対馬航路','iki-ports','博多'],IZH:['壱岐・対馬航路','iki-ports','厳原'],
  ASB:['壱岐・対馬航路','iki-ports','芦辺'],GON:['壱岐・対馬航路','iki-ports','郷ノ浦'],
  AOM:['青森港','aomori','沖館・フェリーふ頭'],SGM:['仙台港','sendai','フェリーふ頭'],OAR:['大洗港','oarai','フェリーふ頭']
};
const charts=Object.fromEntries(Object.keys(region).map(key=>[key,read('data/'+key)]));
const marks=[];
for(const [key,items] of Object.entries({...charts,marks:read('data/marks'),'bay-aids':read('data/bay-aids'),
    'west-marks':read('data/west-marks'),'ryukyu-aids':read('data/ryukyu-aids'),'iki-ports':ikiAids})){
  for(const m of (Array.isArray(items)?items:items.marks??[])){
    if(!m.name||!Number.isFinite(m.lon+m.lat))continue;
    if(!marks.some(a=>a.name===m.name&&dist([a.lon,a.lat],[m.lon,m.lat])<30))
      marks.push({key,name:m.name,lon:m.lon,lat:m.lat});
  }
}
const index={},portList=[];
for(const [code,name,pref,en,node,gn,kind] of ports){
  const xy=nodes[node];
  const close=jp.map(p=>[p.id,dist(xy,[p.lon,p.lat])]).sort((a,b)=>a[1]-b[1])[0];
  const refs=(directory[code]?.split(' ')??[]).map(id=>{
    const p=jp.find(p=>p.id===id);
    if(!p)throw Error(id);
    return [id,dist(xy,[p.lon,p.lat])];
  });
  const maps=Object.entries(region).filter(([,list])=>list.split(' ').includes(code)).map(([id])=>id);
  const calls=[];
  if(waypoints[code])for(const [id,points] of Object.entries(routesJP))if(id.startsWith('jp')){
    for(const [x,y,label] of points){
      if(!label||!new RegExp(waypoints[code]).test(label)||dist(xy,[x,y])>25000)continue;
      if(!calls.some(r=>r[0]===id&&r[1]===label&&r[2]===dist(xy,[x,y])))calls.push([id,label,dist(xy,[x,y])]);
    }
  }
  const aids=marks.map(m=>[m.key,m.name,dist(xy,[m.lon,m.lat])]).filter(a=>a[2]<=5556).sort((a,b)=>a[2]-b[2]);
  const row={offset:dist(xy,seeds.get(code)),close};
  if(refs.length)row.refs=refs;
  if(maps.length)row.charts=maps;
  if(calls.length)row.calls=calls;
  if(docks[code])row.dock=docks[code];
  if(aids.length){
    row.aid=aids[0];row.aids=aids.length;
    row.breakwater=aids.find(([,name])=>name.includes('防波堤'));
  }
  index[code]=row;
  portList.push({code,name,pref,en,kind,xy,gn,row});
}
for(const id of Object.keys({...directory,...waypoints,...docks}))if(!index[id])throw Error('Unknown code '+id);

// Resolve the fixed routes here. The Seto chart is lazy-loaded in the browser.
const irago=charts.irago.tss;
const localLine=line=>line.map(xy=>project(...xy));
const lanes=[
  ...routes.map(r=>({id:r.id,rings:[r.ring],center:r.axis,way:r.id==='nakanose'?'N':null})),
  {id:'irago',rings:[localLine([...irago.north[0],...irago.south[0].slice().reverse()])],center:localLine(irago.separation[0])},
  ...setoFairways().routes,
  ...bayPassages.map(r=>({id:r.id,rings:[r.ring],center:[]}))
];
const bounds=pts=>{
  const x=pts.map(p=>p.x),z=pts.map(p=>p.z);
  return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
};
const overlaps=(a,b)=>a[0]<=b[2]&&a[1]<=b[3]&&a[2]>=b[0]&&a[3]>=b[1];
for(const l of lanes)l.box=bounds(l.rings[0]);
function crossing(a,b,p,q){
  const ux=b.x-a.x,uz=b.z-a.z,vx=q.x-p.x,vz=q.z-p.z;
  const k=ux*vz-uz*vx;
  if(Math.abs(k)<1e-8)return;
  const dx=p.x-a.x,dz=p.z-a.z,t=(dx*vz-dz*vx)/k,w=(dx*uz-dz*ux)/k;
  if(w>=0&&w<=1&&t>0&&t<1)return t;
}
function split(a,b,zone){
  const cuts=[0,1];
  for(const ring of zone.rings){
    for(let i=0;i<ring.length;i++){
      const t=crossing(a,b,ring[i],ring[(i+1)%ring.length]);
      if(t)cuts.push(t);
    }
  }
  for(let i=1;i<zone.center.length;i++){
    const t=crossing(a,b,zone.center[i-1],zone.center[i]);
    if(t)cuts.push(t);
  }
  cuts.sort((a,b)=>a-b);
  const out=[];
  for(let i=1;i<cuts.length;i++){
    const c=(cuts[i]+cuts[i-1])/2,dx=b.x-a.x,dz=b.z-a.z,p={x:a.x+c*dx,z:a.z+c*dz};
    if(cuts[i]-cuts[i-1]<.00001||!inside(p,zone.rings[0])||zone.rings.slice(1).some(r=>inside(p,r)))continue;
    const axis=zone.center.length?closest(p,zone.center,false):null;
    const along=axis?Math.cos(Math.atan2(dx,-dz)-axis.angle):0;
    const way=zone.way;
    const dot=way?({E:dx,W:-dx,N:-dz,S:dz})[way]/Math.hypot(dx,dz):null;
    // Near-perpendicular segments are possible crossings, never proof of a legal crossing.
    const transverse=Math.abs(dot??along)<Math.sin(Math.PI/12);
    const direction=transverse?0:Math.sign(dot??(axis.side*along));
    out.push([zone.id,+cuts[i-1].toFixed(6),+cuts[i].toFixed(6),direction,transverse&&!!(way||axis)]);
  }
  return out;
}
const nearby={},controls={},vertices=nodes.map(xy=>project(...xy));
const hazards=[...notices,...regionalBulletins].map(n=>{
  const pts=localLine(n.points),box=bounds(pts),buffer=926+n.radiusM;
  return {n,box:box.map((v,k)=>v+(k<2?-buffer:buffer)),pts};
});
for(const [i,[u,v]] of edges.entries()){
  const a=vertices[u],b=vertices[v],box=bounds([a,b]);
  for(const l of lanes)if(overlaps(box,l.box)){
    const parts=split(a,b,l);
    if(parts.length)(controls[i]??=[]).push(...parts);
  }
  for(const {n,box:limit,pts} of hazards)if(overlaps(box,limit)){
    const closed=!n.openLine&&pts.length>=3;
    let gap=closed&&inside(a,pts)?0:Infinity;
    for(let k=0;k<pts.length;k++){
      gap=Math.min(gap,closest(pts[k],[a,b],false).distance);
      if((k||closed)&&crossing(a,b,pts.at(k-1),pts[k]))gap=0;
    }
    if(pts.length>1)gap=Math.min(gap,closest(a,pts,closed).distance,closest(b,pts,closed).distance);
    gap=Math.max(0,gap-n.radiusM);
    if(gap<=926)(nearby[i]??=[]).push([n.source,n.id,Math.round(gap)]);
  }
}
atlas.audit={index,controls,nearby};
writeFileSync(root+'data/port-atlas.json',JSON.stringify(atlas));
const count=fn=>portList.filter(p=>fn(p.row)).length;
const depth=id=>harbourFacts(jp.find(p=>p.id===id)).fields.depth?.[0];
const berth=id=>harbourFacts(jp.find(p=>p.id===id)).fields.berth?.[0];
const linked=(r,fn)=>r.refs?.some(([id])=>fn(id));
const metrics={
  catalogue:count(r=>r.refs),localRoutes:count(r=>r.calls),regionalCharts:count(r=>r.charts),
  docks:count(r=>r.dock),aids:count(r=>r.aid),berth:count(r=>linked(r,berth)),
  depth:count(r=>linked(r,depth)),dimensions:count(r=>linked(r,id=>homeClearance[id])),
  controls:Object.keys(controls).length,nearby:Object.keys(nearby).length,
  routes:Object.keys(waypoints).filter(id=>!index[id].calls)
};
console.log(metrics);

const labels=['JP符号・港区','候補点の北緯／東経','地名点からの変位 m','直近の目録点と距離 m（同定に使わない）','港資料ID・候補点からの距離 m','既存地図・既存航路点','回頭資料','防波堤付近の標識','岸壁資料','既存の岸壁・係留演習の根拠','標識件数・最寄りの標識と資料','水深資料'];
const lines=['','## 港・港区別の照合結果','','未は指定した資料で未確認です。港外位置は全件推定です。全509件とも公式の待機点・防波堤開口・入港可否・係留可否・景観密度は未確認です。防波堤の名称を含む標識は堤体形状の証明には使いません。3D所在の欄は別の既存演習の照合先です。港別の入港・係留試験とは区別しています。','',
  '目録IDは [港別資料](src/harbour-directory.js)、jp から始まる航路点は [既存の航海データ](src/coastal-voyages.json)、地図・航路標識の資料名は data 内の同名 JSON、iki-ports は [壱岐の灯台資料](src/iki-ports.js) に対応します。港別施設の水深には [世界港湾索引](https://msi.nga.mil/Publications/WPI) の貨物岸壁最深値も含みます。対象岸壁の明示がない最深値は喫水判定に使用しません。個別の施設名・原典へのリンクは画面で港を選んで「根拠と不足」を開くと表示します。','',
  labels.join('|'),labels.map(()=> '---').join('|')];
for(const {code,name,pref,xy,row:r,gn} of portList){
  const list=(r.refs??[]).map(v=>v[0]);
  const methods=r.dock?('['+r.dock[2]+']('+(charts[r.dock[1]]?'data/'+r.dock[1]+'.json':'src/'+r.dock[1]+'.js')+')'):'';
  const row=['JP '+code+' '+name+'（'+pref+'）',xy[1].toFixed(4)+'／'+xy[0].toFixed(4),
    (gn?'[地名](https://www.geonames.org/'+gn+'/)':'地域概算')+' '+r.offset,
    r.close.join(' '),r.refs?.map(p=>p.join(' ')).join('、'),
    [...(r.charts??[]),...new Set((r.calls??[]).map(([id,label])=>id+' '+label))].join('、'),
    list.map(k=>homeClearance[k]?.basin).filter(Boolean).map(n=>n+'m').join('、'),r.breakwater?.join(' '),
    list.map(berth).filter(Boolean).join('、'),methods,r.aid?r.aids+'件 '+r.aid.join(' ')+'m':'',
    list.map(depth).filter(Boolean).join('、')];
  lines.push(row.map(s=>String(s||'未').replaceAll('|','／')).join('|'));
}
const file=root+'PORT-ATLAS.md';
const intro=readFileSync(file,'utf8').split('## 港・港区別の照合結果')[0].trimEnd();
writeFileSync(file,intro+'\n'+lines.join('\n')+'\n');

// UTF-8 with BOM for Japanese spreadsheet applications. Store evidence names
// and provenance separately so proximity cannot be mistaken for identity.
const csv=[['JP符号','港・港区','都道府県','英語名','港外候補緯度','港外候補経度','候補点の推定根拠','代表点変位m',
  '最寄り目録ID（同一港とは限らない）','目録点距離m','照合した港の目録ID','公式待機点','防波堤開口部','既存地図','既存航路点と候補点からの距離m',
  '回頭資料','防波堤名称を含む標識','岸壁資料','係留・岸壁モデル照合先','実際の入港可否','実際の係留可否',
  '3海里内の収録標識件数','最寄り標識','標識距離m','標識データ','公表水深資料（岸壁や港別。経路には適用しない）',
  '進入水域寸法資料','航路の全区間水深','景観密度','一次資料等','新規3D入港','新規3D係留']];
for(const {code,name,pref,en,kind,xy,gn,row:r} of portList){
  const ids=(r.refs??[]).map(([id])=>id);
  const docs=ids.map(id=>harbourFacts(jp.find(h=>h.id===id)));
  const urls=['https://www6.kaiho.mlit.go.jp/bisan/info/tab/tebik_pdf/tebiki_j202202_2_AIS.pdf',
    ...docs.flatMap(d=>d.sources.map(a=>a[1])),...ids.map(id=>homeClearance[id]?.url).filter(Boolean)];
  const list=arr=>arr?.filter(Boolean).join(' / ')||'未確認';
  csv.push(['JP '+code,name,pref,en,xy[1],xy[0],gn?'https://www.geonames.org/'+gn+'/':'地域概算',r.offset,
    ...r.close,list(ids),'未確認','未確認',list(r.charts),list(r.calls?.map(v=>v.join(' '))),
    list(ids.map(k=>homeClearance[k]?.basin).filter(Boolean).map(v=>v+' m')),r.breakwater?.join(' ')||'未確認',list(ids.map(berth)),
    r.dock?r.dock[2]+' '+(charts[r.dock[1]]?'data/'+r.dock[1]+'.json':'src/'+r.dock[1]+'.js'):'未確認','未確認','未確認',
    r.aids||0,r.aid?.[1]||'未確認',r.aid?.[2]??'',r.aid?(r.aid[0]==='iki-ports'?'src/iki-ports.js':'data/'+r.aid[0]+'.json'):'',
    list(ids.map(depth)),list(ids.map(k=>homeClearance[k]?.note)),'未確認','未確認',list([...new Set(urls)]),0,0]);
}
writeFileSync(root+'data/port-atlas-status.csv','\ufeff'+csv.map(line=>line.map(field=>'"'+String(field).replaceAll('"','""')+'"').join(',')).join('\r\n')+'\r\n');
