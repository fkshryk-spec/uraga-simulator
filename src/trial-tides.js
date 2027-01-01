import {tide as local} from '#area-data';
import {stationReader} from './tide.js';
import {straits,streamAt,relativeFlow} from './passage-flow.js';
import {nearbyStation} from './nearby-streams.js';
import {teachingArea} from './route-signal-plan.js';
import {signalAreas} from './route-signal-table.js';

// First three from the headers of JCG Region 6's hayasui, bisan and
// kurushima tables, linked from extra-strait.js. Next four match passage-flow.
// Radii are display filters only, not footprints of actual currents.
const sites={
  '速吸瀬戸':[131+58/60,33+18/60,'Hayasui'],
  '備讃瀬戸':[133+57/60,34+25/60,'Bisan'],
  '来島海峡':[133,34+7/60,'Kurushima (Naka)'],
  '関門海峡':[130.9593,33.9614,'Kanmon'],
  '鳴門海峡':[134.651,34.239,'Naruto'],
  '友ヶ島水道':[134.99089,34.275,'Tomogashima'],
  '明石海峡':[135.01,34+37.4/60,'Akashi']
};
for(const [name,label] of Object.entries({'早崎瀬戸':'Hayasaki','釣島水道':'Tsurushima','伊良湖水道':'Irago','浦賀水道':'Uraga'})){
  const {lon,lat}=nearbyStation(name);
  sites[name]=[lon,lat,label];
}
const rad=Math.PI/180,km=111.2,tideRadius=20,currentRadius=8;
const readers=new WeakMap();
function tideNear([x,y],ms,stations){
  let best=null,d=tideRadius;
  for(const s of stations){
    const dist=km*Math.hypot((s.lon-x)*Math.cos(y*rad),s.lat-y);
    if(dist<=d){best=s;d=dist;}
  }
  if(!best)return null;
  if(!readers.has(best))readers.set(best,stationReader(best));
  return {name:best.name,id:best.id,km:d,cm:readers.get(best)(ms)};
}

// Interpolate the actual trial elapsed time on the nearest leg. Speeds
// may differ per leg, so total mileage / nominal speed is not its ETA.
function closest(path,name){
  const [x,y]=sites[name],cos=Math.cos(y*rad);
  let best=null;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],east=(b.xy[0]-a.xy[0])*cos,north=b.xy[1]-a.xy[1];
    const px=(x-a.xy[0])*cos,py=y-a.xy[1],sq=east*east+north*north;
    if(!sq)continue;
    const t=Math.max(0,Math.min(1,(px*east+py*north)/sq));
    const d=km*Math.hypot(px-t*east,py-t*north);
    if(d>currentRadius||best&&d>=best.km)continue;
    best={name,km:d,course:(Math.atan2(east,north)/rad+360)%360,
      xy:a.xy.map((v,j)=>v+t*(b.xy[j]-v)),nm:a.nm+t*(b.nm-a.nm),
      hours:a.hours+t*(b.hours-a.hours)};
  }
  return best;
}

export function trialPassages(route,epoch,stations=local.stations){
  const path=route?.path;
  if(!path||path.length<2||!Number.isFinite(epoch))return [];
  const rows=new Map(),steps=Math.min(5,path.length-1);
  for(let i=0;i<=steps;i++){
    const j=Math.round(i/steps*(path.length-1)),p=path[j];
    const [x,y]=p.xy,[a,b]=j===0?[p,path[1]]:[path[j-1],p];
    let station=null;
    for(const name of straits){
      const [lon,lat]=sites[name],d=km*Math.hypot((lon-x)*Math.cos(lat*rad),lat-y);
      if(d<=currentRadius&&(!station||d<station.km))station={name,km:d};
    }
    const course=(Math.atan2((b.xy[0]-a.xy[0])*Math.cos(y*rad),b.xy[1]-a.xy[1])/rad+360)%360;
    rows.set(p.nm,{...p,...station,course});
  }
  for(const name of straits){
    const p=closest(path,name);
    if(p)rows.set(p.nm,p);
  }
  return [...rows.values()].sort((a,b)=>a.nm-b.nm).map(p=>{
    const ms=Math.round(epoch+p.hours*3600000),[lon,lat]=p.xy;
    const area=signalAreas[teachingArea({lon,lat})];
    const value=p.name&&Number.isFinite(ms)?streamAt(p.name,ms):null;
    // Suppress the simulator's periodic extension outside JCG coverage.
    const current=value?.forecast||value?.model==='SMOC'
      ?{...value,relative:relativeFlow(value,p.course)}:null;
    return {...p,area,ms,tide:tideNear(p.xy,ms,stations),current};
  });
}

const relative={fair:['順潮','fair'],foul:['逆潮','foul'],cross:['横流れ','cross'],slack:['転流付近','near slack']};
const jst=ms=>new Date(ms+32400000).toISOString().slice(0,16).replace('T',' ');
let fullTable;
export function appendTrialTides(host,route,epoch,en=false){
  const tr=(ja,eng)=>en?eng:ja,lang=en?1:0;
  const add=(parent,tag,text)=>{
    const el=document.createElement(tag);
    if(text)el.textContent=text;
    parent.append(el);return el;
  };
  const panel=add(host,'details');
  add(panel,'summary',tr('通過時の潮位・潮流と信号旗の参照先','Passage tides, currents and signal references'));
  add(panel,'small',tr(
    '代表点と各潮流基準点への最接近時刻（JST）。潮位は20 km以内の最寄りの気象庁潮位表を補間。各港の基準面からの高さで、水深とは異なります。潮流は8 km以内の基準点のみ。信号旗は付近の資料名で、掲揚義務は未判定です。',
    'Sampled ETAs and closest approaches (JST). Nearest JMA tide within 20 km, interpolated above its local datum, not depth. Current references within 8 km. Signal areas for study only. No flag duty check.'));
  const box=add(panel,'div');
  const outside=tr('収録期間外','outside dates'),far=tr('範囲外','out of range');
  function render(stations,offline=false){
    box.replaceChildren();
    if(offline)add(box,'small',tr('全国潮位表を取得できず、海域内の収録分のみ表示。','National tide table unavailable. Local stations only.'));
    const rows=trialPassages(route,epoch,stations);
    if(!rows.length)add(box,'div',tr('通過時刻未確定','No passage time'));
    for(const p of rows){
      const line=add(box,'div');
      add(line,'strong',(Number.isFinite(p.ms)?jst(p.ms):'—')+' · '+p.nm.toFixed(1)+' NM');
      const t=p.tide,c=p.current;
      const height=t?(en?'JMA '+t.id:t.name)+' '+t.km.toFixed(1)+' km · '+(Number.isFinite(t.cm)?Math.round(t.cm)+' cm':outside):far;
      let flow=far;
      if(p.name){
        flow=(en?sites[p.name][2]:p.name==='来島海峡'?'来島海峡・中水道':p.name)+' '+p.km.toFixed(1)+' km · ';
        flow+=c?c.flow+' '+Math.abs(c.v).toFixed(1)+' kt '+relative[c.relative][lang]+' '+(c.model?
          tr('SMOC推定','SMOC estimate'):tr('海保推算を補間','JCG interpolated')):outside;
      }
      add(line,'div',tr('潮位 ','Tide ')+height+' ／ '+tr('潮流 ','Current ')+flow);
      add(line,'small',tr('信号旗 ','Signals ')+(p.area?.[lang]??tr('参照範囲外','outside study areas')));
    }
    if(rows.some(p=>p.current?.model)){
      const credits=add(box,'small',tr('推定の元データ ','Estimates from '));
      for(const [label,url] of [
        ['Open-Meteo','https://open-meteo.com/en/docs/marine-weather-api'],
        ['Copernicus Marine SMOC','https://data.marine.copernicus.eu/product/GLOBAL_ANALYSISFORECAST_PHY_001_024/description'],
        ['CC BY 4.0','https://creativecommons.org/licenses/by/4.0/']
      ]){
        const link=add(credits,'a',label);
        link.href=url;link.target='_blank';link.rel='noopener noreferrer';
        credits.append(' · ');
      }
      credits.append('Generated using E.U. Copernicus Marine Service Information.');
    }
  }
  // An area build can contain only a subset of the national table.
  if(local.stations.length>=53)render(local.stations);
  else{
    add(box,'small',tr('全国潮位表を読込中…','Loading tide stations…'));
    fullTable??=fetch('./guide-tides.json').then(r=>r.ok?r.json():Promise.reject()).then(data=>{
      if(!Array.isArray(data.stations)||data.start!==local.start||data.end!==local.end)throw Error('Tide coverage mismatch');
      return data.stations;
    }).catch(()=>{fullTable=null;return null;});
    fullTable.then(stations=>{if(panel.parentNode===host)render(stations??local.stations,!stations);});
  }
  return panel;
}
