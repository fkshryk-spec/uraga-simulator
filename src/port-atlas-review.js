import {harbours,harbourFacts} from './harbour-directory.js';
import {homeClearance} from './home-clearance.js';
import {fitReasons} from './harbour-dimensions.js';
import {notices} from './notice-data.js';
import {regionalBulletins} from './regional-bulletins.js';
import {jpRouteAudit,jpReporting} from './jp-route-audit.js';
import {bayPassages,priorReport} from './bay-rules.js';
import {sunPosition} from './globe-geo.js';

const directory=new Map(harbours.map(h=>[h.id,h]));
const bulletins=[...notices,...regionalBulletins];
const controls=new Map(bayPassages.map(row=>[row.id,row]));
const wholeLimit=new Set(['uraga','nakanose','irago','mizushima']);
const paths={uraga:'https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf#page=8',
  nakanose:'https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf#page=8'};
const approachReport='https://www6.kaiho.mlit.go.jp/tokyowan/info/pdf/20250701_tokyowantebiki_jp.pdf';
const fmt=n=>Number(n.toFixed(2));

// Only the specified facility. Never compare a vessel's draft with an
// assumed port-wide depth or a WPI maximum cargo-pier figure.
export function portReview(record,ship,en=false){
  if(!record)return [];
  return (record.refs??[]).flatMap(([id,gap])=>{
    const entry=directory.get(id);
    if(!entry)return [];
    const facts=harbourFacts(entry),space=homeClearance[id];
    const checks=space?fitReasons(ship,space,en):[];
    const depth=facts.fields.depth;
    const explicit=depth?.[1]==='確認済み'&&depth[0].match(/^(?:前面 |所定 |いずれも)?(\d+(?:\.\d+)?) m(?:$|（)/);
    const atBerth=explicit&&facts.fields.berth?.[1]==='確認済み'?+explicit[1]:null;
    if(atBerth!=null&&ship.draft>=atBerth)checks.push((en?'Draft ':'喫水')+ship.draft+(en?' m ≥ named berth depth ':' m ≧ 資料の岸壁水深 ')+atBerth+' m');
    return [{id,gap,entry,facts,space,checks,atBerth}];
  });
}

export function timeOnLeg(nm,kt,intervals){
  // Merge overlaps. Multiple adjacent legal sectors must not double-count
  // distance. A suspected crossing never receives an automatic cap.
  let limited=0,previous=0;
  const windows=intervals.filter(([id,,,,cross])=>wholeLimit.has(id)&&!cross)
    .sort((a,b)=>a[1]-b[1]);
  for(const [,a,b] of windows){
    limited+=Math.max(0,b-Math.max(previous,a));previous=Math.max(previous,b);
  }
  const limitedNm=nm*Math.min(1,limited);
  return {hours:(nm-limitedNm)/kt+limitedNm/Math.min(12,kt),limitedNm};
}
function inWindow(note,begin,end){
  if(!note.windows.some(([a,b])=>Date.parse(a)<end&&(b==null||Date.parse(b)>begin)))return false;
  if(!note.daylightOnly)return true;
  const [lon,lat]=note.points[0].map(deg=>deg*Math.PI/180);
  return [begin,(begin+end)/2,end].some(ms=>{
    const [x,y,z]=sunPosition(ms);
    return Math.cos(lat)*(x*Math.sin(lon)+z*Math.cos(lon))+y*Math.sin(lat)>=Math.sin(-.833*Math.PI/180);
  });
}
export function legReview(data,key,direction,ship,nm,kt,start){
  const intervals=data.audit?.controls[key]??[];
  const {hours,limitedNm}=timeOnLeg(nm,kt,intervals);
  const margin=data.clearance?.[key], beamRisk=margin!=null&&margin<=ship.beam/2;
  const wrong=intervals.some(([,a,b,side])=>side*direction<0);
  const alerts=[];
  for(const [url,id,gap] of data.audit?.nearby[key]??[]){
    const note=bulletins.find(n=>n.id===id&&n.source===url);
    if(note&&inWindow(note,start,start+hours*3600000))alerts.push({note,gap});
  }
  const restricted=alerts.some(({note,gap})=>gap<=ship.beam/2&&['restricted','shoal','obstacle'].includes(note.kind));
  // A soft cost allows a path out of a trapped port, always with warnings.
  // The cost is never added to NM or to the arrival time.
  return {hours,limitedNm,margin,beamRisk,wrong,alerts,intervals,restricted,
    penalty:(wrong?18:0)+(beamRisk?60:0)+(restricted?75:0)};
}

function text(root,tag,value){
  const row=document.createElement(tag);
  if(value)row.textContent=value;
  root.append(row);return row;
}
function source(root,url,title){
  if(!url?.startsWith('https://'))return;
  const a=text(root,'a',title);
  a.target='_blank';a.rel='noopener noreferrer';a.href=url;
}
export function drawReview(parent,record,ship,caption,en){
  const tr=(ja,eng)=>en?eng:ja;
  const box=text(parent,'details');
  text(box,'summary',caption+' · '+tr('根拠と不足','Evidence & gaps'));
  const close=directory.get(record.close[0]);
  text(box,'div',tr('港外候補は地名等の代表点から ','Offshore estimate from seed ')+fmt(record.offset/1000)+' km');
  if(close)text(box,'div',tr('港目録の最寄り（同一港とは限りません） ','Nearest index point (identity not implied) ')+(en?close.en||close.name:close.name)+' · '+fmt(record.close[1]/1000)+' km');
  if(record.aid)text(box,'div',tr('3海里内の収録標識 ','Chart aids within 3 NM ')+record.aids+' · '+record.aid[1]+' '+record.aid[2]+' m');
  else text(box,'div',tr('3海里内の標識は照合できず','No local aid match within 3 NM'));
  if(record.charts)text(box,'div',tr('収録地図 ','Local charts ')+record.charts.join(' / '));
  for(const [key,label,m] of record.calls??[])text(box,'div',key+' · '+label+' · '+fmt(m/1000)+' km');
  if(record.dock)text(box,'div',tr('既存シナリオ ','Separate exercise ')+record.dock[0]+' · '+record.dock[2]);
  text(box,'div',tr('この図は港外まで。入港・係留、待機点、開口部の正確な位置は未確認。','Offshore trial. Entry, mooring, waiting areas and exact entrance positions unverified.'));
  for(const {entry,facts,space,gap,checks} of portReview(record,ship,en)){
    const card=text(box,'details');
    text(card,'summary',(en?entry.en||entry.name:entry.name)+' · '+fmt(gap/1000)+' km');
    if(space){
      text(card,'div',space.note);
      text(card,'div',[['depth',tr('水深','Depth')],['width',tr('幅','Width')],['basin',tr('回頭径','Basin')]]
        .filter(([k])=>space[k]).map(([k,t])=>t+' '+space[k]+' m').join(' · '));
      source(card,space.url,tr('水域資料','Waterway reference'));
    }
    for(const [k,n] of [['berth',tr('資料上の岸壁','Reference berth')],['depth',tr('水深','Depth')],
      ['speed',tr('速力','Speed')],['vts',tr('管制','VTS')],['pilot',tr('水先','Pilot')]]){
      const field=facts.fields[k];
      if(!field)continue;
      const row=text(card,'div',n+' · '+field[0]+'（'+field[1]+'）');
      for(const i of field[2]??[])source(row,facts.sources[i-1]?.[1],' ['+i+']');
    }
    if(checks.length)text(box,'strong',entry.name+' · '+checks.join(' / '));
  }
}

export function routeAdvisories(parent,route,ship,fmt,en){
  const tr=(ja,eng)=>en?eng:ja;
  const summary=text(parent,'div');
  const seen=new Set(),messages=new Set();
  let wrong=0,narrow=0,limit=0,restricted=0,margin=Infinity;
  const panel=text(parent,'details');
  text(panel,'summary',tr('航路別の試算・通報・水路通報','Lanes, reporting & notices'));
  for(let i=1;i<route.path.length;i++){
    const p=route.path[i],prev=route.path[i-1],leg=p.leg;
    if(!leg)continue;
    if(leg.wrong)wrong++;
    if(leg.beamRisk)narrow++;
    if(leg.restricted)restricted++;
    limit+=leg.limitedNm;
    if(leg.margin!=null)margin=Math.min(margin,leg.margin);
    for(const [id,a,b,side,cross] of leg.intervals){
      if(seen.has(id))continue;
      seen.add(id);
      const report=jpRouteAudit[id],bay=controls.get(id);
      const at=prev.hours+(p.hours-prev.hours)*(p.dir===1?a:1-b);
      text(panel,'strong',fmt(at)+' · '+(report?.name??bay?.name??id));
      if(report){
        text(panel,'div',[jpReporting(id,ship.length,en),report.speed?.note,report.vts.note].filter(Boolean).join(' / '));
        source(panel,paths[id]??report.vts.url,tr('航路資料','Lane reference'));
      }
      if(bay){
        const prior=priorReport(bay,ship);
        text(panel,'div',tr('事前通報の寸法条件 ','Prior reporting size threshold ')+
          (prior===null?tr('未確認','unknown'):prior?tr('該当','met'):tr('未満','below')));
        source(panel,approachReport,tr('東京湾海上交通センター','Tokyo MARTIS'));
      }
      if(cross)text(panel,'div',tr('横断の可能性。制限速力の自動適用を保留。','Possible crossing. No automatic speed cap.'));
    }
    for(const {note,gap} of leg.alerts){
      const key=note.id+note.source;
      if(messages.has(key))continue;
      messages.add(key);
      const line=text(panel,'div',fmt(prev.hours)+' · '+gap+' m · ');
      source(line,note.source,(en?note.en:note.title)+' / '+note.issueDate);
    }
  }
  if(!seen.size&&!messages.size)text(panel,'div',tr('収録範囲で該当なし。未収録の規則・通報あり。','No matches in this subset. Other rules and notices may apply.'));
  const details=[tr('計画 ','Plan ')+route.kt+' kt',tr('12 kt区間 ','12 kt zone ')+limit.toFixed(1)+' NM'];
  if(margin<Infinity)details.push(tr('図上の最小岸距離 約','Model coast ~')+margin+' m');
  text(summary,'div',details.join(' · '));
  if(wrong||narrow||restricted){
    const row=text(summary,'strong',tr('要再検討の区間数 ','Segments to review ')+
      [wrong&&tr('通航方向 ','Direction ')+wrong,narrow&&tr('船幅 ','Beam ')+narrow,
        restricted&&tr('制限・浅所・障害物 ','Restriction/obstruction ')+restricted].filter(Boolean).join(' / '));
    row.style.color='#ffca84';
  }
  if(messages.size)text(summary,'div',tr('経路付近の収録通報 ','Nearby notices ')+messages.size);
}
