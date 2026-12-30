// Nagoya practice only. Law and sources: NAGOYA-NAVIGATION.md.
// Published channel outlines are distinct from the smaller signal waterways.
import {unproject} from './coordinates.js';
import {inBoundary} from './passage-rules.js';

export const laneStarts=[
  {part:241,ja:'名古屋港・金城交差部（東航路→北航路）',en:'Nagoya · Kinjo junction, East to North',
   points:[[136.8448,35.02245],[136.8477115,35.025958],[136.8542251,35.0340325]]},
  {part:242,ja:'名古屋港・西航路屈曲部から金城沖',en:'Nagoya · West bend to Kinjo',
   points:[[136.8074,35.01727],[136.8093,35.01915],[136.8119,35.02019],[136.83191,35.02004],[136.8365,35.02123]]}
];
// Annex 2, points 1–4 then 9–5. WGS84, rounded to 1e-7 degree.
export const westLane=[[136.8372264,35.0241642],[136.8330108,35.0221561],[136.8083028,35.022305],[136.7694762,34.9815212],[136.7723754,34.9796694],[136.8078882,35.0167541],[136.8126487,35.0186376],[136.8318588,35.0185614],[136.833129,35.0140375]];
export const stations=[
  ['高潮防波堤東','East breakwater',136+49/60+11/3600,34+59/60+52/3600,'E'],
  ['高潮防波堤西','West breakwater',136+48/60+6/3600,35+34/3600,'W'],
  ['金城','Kinjo',136+50/60+46/3600,35.035,'K'],
  ['名古屋北','Nagoya North',136+52/60+50/3600,35+5/60+23/3600,'N']
];
const side=(p,[lon,lat],az)=>{
  const a=az*Math.PI/180;
  return (p.lon-lon)*91288*Math.cos(a)-(p.lat-lat)*110941*Math.sin(a);
};
export function nagoyaPosition(p,channels){
  const fairway=inBoundary(p,westLane)?'W':channels?.[0]&&inBoundary(p,channels[0])?'E':channels?.[1]&&inBoundary(p,channels[1])?'N':'';
  const bendLine=side(p,westLane[2],135);
  const waterway=fairway==='W'&&bendLine>=0&&side(p,[136.7839753,34.996788],128)<=0?'W':
    fairway==='E'&&side(p,[136.7971296,34.9685832],123.5)<=0&&side(p,[136.8331289,35.0140375],123.5)>=0?'E':
    fairway==='N'&&side(p,[136.8467559,35.0282605],123.5)<=0?'N':'';
  return {fairway,waterway,bend:fairway==='W'&&Math.abs(bendLine)<=500,
    junction:Math.hypot((p.lon-136.8436021)*91288,(p.lat-35.0243822)*110941)<=1852};
}
// Meeting risk must be present. For a W/N meeting the relevant stretch is East.
export const mustYield=(own,other,meeting,inEast)=>!!meeting&&
  ((own==='N'||own==='W')&&other==='E'||own==='W'&&other==='N'&&!!inEast);
export function controlGroup(spec,lane,oil=false){
  const {length,gt}=spec;
  if(length<50||gt<500)return 'small';
  if(oil)return gt==null?'unknown':gt>=5000?'controlled':'subject';
  if(length>=(lane==='E'?270:175))return 'controlled';
  return gt==null?'unknown':'subject';
}
const dest={V1:'W1',V2:'W1',80:'K3',81:'K3',R1:'W2',R2:'W2',R3:'W2',TS1:'W3',TS2:'W3',2:'N2',3:'N2'};
export function courseFlag(outbound,route,key,en=false){
  const d=dest[key];
  if(outbound&&['E','W'].includes(route))return (en?'1st · ':'1代・')+route;
  return !outbound&&d?(en?'2nd · ':'2代・')+d[0]+(en?' · ':'・')+d[1]:'';
}
export const signals={
  I:['入航信号','Inbound'],O:['出航信号','Outbound'],F:['自由信号','Free'],
  E:['東水路向け出航','East exit'],W:['西水路向け出航','West exit'],
  OE:['東水路向け出航','East exit'],OW:['西水路向け出航','West exit'],
  T:['T線以西に限り入航','Inbound west of T line only'],X:['禁止信号','Prohibited']
};
export const stationCodes={E:['I','O','F','X'],W:['I','O','F','T','X'],K:['I','O','F','E','W','OE','OW','X'],N:['I','O','F','E','W','X']};
// No individual harbour-master instruction assumed. K = NW-facing departure board.
export function permission(station,code,group,outbound,exit='E'){
  if(!stationCodes[station]?.includes(code)||station==='K'&&!outbound)return 'na';
  if(code==='X')return 'stop';
  if(group==='unknown')return 'unknown';
  if(group==='small')return 'exempt';
  if(code==='I'||code==='O')return (code==='O')===outbound?'pass':'stop';
  if(code==='F')return group==='controlled'?'stop':'pass';
  if(code==='T')return outbound?'stop':'limited';
  if(code.length===2)return code[1]===exit?'pass':'stop';
  if(group==='controlled')return 'stop';
  return !outbound||code===exit?'pass':'stop';
}

// Keep the approach of origin through the overlapping junction. Never infer
// priority solely from the fact that both markers are inside the East ring.
const origins=new WeakMap();
function origin(boat,pos){
  if(!pos.junction||pos.fairway!=='E')origins.set(boat,pos.fairway);
  return origins.get(boat)||pos.fairway;
}
export function nagoyaEncounter(sim,tr){
  const own=sim.own,c=sim.west.route.chart.channels;
  const state=nagoyaPosition(unproject(own),c),me=origin(own,state);
  if(!state.junction&&!state.bend&&state.fairway!=='W')return '';
  for(const b of sim.traffic||[]){
    if(b.active===false||b.moored||b.ghost||!Number.isFinite(b.x+b.z))continue;
    const dx=b.x-own.x,dz=b.z-own.z;
    if(Math.hypot(dx,dz)>3000)continue;
    const other=nagoyaPosition(unproject(b),c),them=origin(b,other);
    if(other.bend&&Math.hypot(dx,dz)<1100)
      return tr('西航路屈曲部に他船 · 追越し、出入り、横断禁止','West bend occupied · no overtaking, entry, exit or crossing');
    if(!state.junction||!other.junction||!me||!them||me===them)continue;
    const vx=b.speed*Math.sin(b.heading)-own.speed*Math.sin(own.heading);
    const vz=own.speed*Math.cos(own.heading)-b.speed*Math.cos(b.heading);
    const t=-(dx*vx+dz*vz)/(vx*vx+vz*vz);
    if(!(t>=0&&t<=360&&Math.hypot(dx+t*vx,dz+t*vz)<450))continue;
    const p=unproject({x:own.x+t*own.speed*Math.sin(own.heading),z:own.z-t*own.speed*Math.cos(own.heading)});
    if(mustYield(me,them,true,inBoundary(p,c[0])))return them==='E'?
      tr('金城交差部 · 東航路の船を避ける','Kinjo · give way to East traffic'):
      tr('東航路内で交差 · 西航路側が北航路船を避ける','Meeting in East · West gives way to North');
  }
  return '';
}

const prefs=new WeakMap();
function config(sim){
  if(!prefs.has(sim)){
    const out=!!sim.west.route.fromNagoya;
    prefs.set(sim,{out,exit:'E',E:out?'O':'I',W:out?'O':'I',K:out?'OE':'I',N:out?'O':'I'});
  }
  return prefs.get(sim);
}
const groups={controlled:['管制船舶','Controlled'],subject:['管制対象船舶','Subject to control'],small:['小型・適用外','Small · exempt'],unknown:['総トン数未確認','GT unknown']};
const outcomes={pass:['可','Permitted'],stop:['不可','Prohibited'],exempt:['対象外','Exempt'],unknown:['未確認','Unknown'],limited:['T線以西のみ','West of T line'],na:['出航専用','Outbound only']};
const oilShip=sim=>sim.own.spec.model==='tanker'&&sim.own.spec!==sim.ships.lng&&sim.own.spec.appearance!=='lng';
function flag(sim,o,en){return courseFlag(o.out,o.exit,sim.west.route.nagoya?.key,en);}
function openPanel(sim,en){
  const o=config(sim),spec=sim.own.spec,oil=oilShip(sim),tr=(ja,eng)=>en?eng:ja;
  const panel=document.createElement('dialog');
  panel.id='nagoyaRules';panel.style.cssText='margin:auto;width:min(740px,96vw);max-height:87dvh;overflow:auto;border:1px solid #55999c;background:#091e2df7;color:#e3f4f2;z-index:99;padding:16px;font:14px/1.6 system-ui;border-radius:14px';
  const add=(tag,txt,parent=panel,css='')=>{
    const el=document.createElement(tag);el.textContent=txt;el.style.cssText=css;parent.append(el);return el;
  };
  const select=(name,opts,sel,change,root)=>{
    const el=add('select','',root,'width:auto;max-width:100%;font:inherit;padding:5px;background:#0d3441;color:#99f5e3;border:1px solid #487584;border-radius:6px');
    el.setAttribute('aria-label',name);
    for(const [k,v] of opts)el.add(new Option(v,k,false,k===sel));
    el.onchange=()=>{change(el.value);draw();panel.querySelectorAll('select').forEach(x=>{if(x.getAttribute('aria-label')===name)x.focus({preventScroll:true})})};
  };
  const draw=()=>{
    panel.replaceChildren();
    const close=add('button',tr('閉じる','Close'),panel,'float:right;min-height:36px;color:white;padding:4px 14px;background:#28505e');
    close.onclick=()=>panel.close();
    add('strong',tr('名古屋港　管制・進路信号','Nagoya · control & course flags'),panel,'font-size:18px;color:#95f0d8');
    add('div',tr('模擬現示を変更できます。実航海不可・個別指示なし。','Simulation only. Change sample signals below. No individual orders. Not for navigation.'),panel,'color:#ffd390;margin:5px 0');
    const field=add('div','',panel,'display:flex;gap:9px;align-items:center;flex-wrap:wrap;margin:9px 0');
    select(tr('方向','Direction'),[['I',tr('入航','Inbound')],['E',tr('東航路出港','East exit')],['W',tr('西航路出港','West exit')]],o.out?o.exit:'I',v=>{o.out=v!=='I';if(o.out)o.exit=v;},field);
    add('b',tr('進路旗 ','Flags ')+(flag(sim,o,en)||tr('行先未設定','No berth')),field);
    add('span',spec.length+' m · '+(spec.gt??'?')+' GT'+(oil?tr(' 油送船',' Oil tanker'):''),field);
    const grid=add('div','',panel,'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(265px,100%),1fr));gap:8px');
    for(const [ja,eng,,,id] of stations){
      const lane=id==='K'?o.exit:id,group=controlGroup(spec,lane,oil);
      const card=add('div','',grid,'padding:9px 11px;background:#123343;border-radius:9px');
      const title=tr(ja+'信号所',eng+' station');
      add('strong',title+(id==='K'?tr('（北西板）',' · NW'):id==='N'?tr(' ＋ 金城他面',' + other Kinjo boards'):''),card,'display:block;margin-bottom:5px');
      select(title,stationCodes[id].map(k=>[k,k+' · '+tr(...signals[k])]),o[id],v=>o[id]=v,card);
      const ok=permission(id,o[id],group,o.out,o.exit);
      add('div',tr(...groups[group])+' · '+tr(...outcomes[ok]),card,'font-weight:650;margin-top:4px;color:'+(ok==='pass'?'#89f3cb':'#ffd390'));
    }
    add('div',tr('管制船舶　東270 m以上／西・北175 m以上。油送船は各水路5,000 GT以上。他の全長50 m以上かつ500 GT以上が管制対象船舶。','Controlled at 270 m East, 175 m West/North. Oil tankers at 5,000 GT in all waterways. Others from 50 m and 500 GT are subject to control.'),panel,'margin-top:11px');
    add('div',tr('Fでも管制船舶は不可。E・Wは管制対象の出航先、OE・OWは管制船舶を含む金城水域の出航先。X点灯は小型も禁止。','F excludes controlled ships. E/W specify exits for vessels subject to control. OE/OW include controlled departures from Kinjo. Steady X prohibits even small craft.'));
    add('div',tr('金城交差部で出会うとき、西・北は東を避ける。東航路内では西は北も避ける。西屈曲部の基準線前後500 mは追越し禁止。航行船がいれば他船の出入・横断も禁止。','Kinjo: West/North give way to East. When meeting in East, West also gives way to North. No overtaking within 500 m either side of the West bend line. No entry, exit or crossing near a ship there.'),panel,'color:#acdada;margin-top:7px');
    add('div',tr('進路旗（日中の対象船）　東出港 1代・E ／ 西出港 1代・W','Course flags (daytime, equipped ships) · 1st E or 1st W on departure'),panel,'margin-top:7px');
    add('div',tr('入港 2代・','Inbound 2nd · ')+'W1 (V1/V2) · W2 (R1–3) · W3 (TS1/2) · K3 (80/81) · N2 (2/3)');
  };
  panel.onclose=()=>panel.remove();
  document.body.append(panel);draw();panel.showModal();
}
let navButton;
export function nagoyaHud(sim,en){
  const show=sim.mode==='irago'&&sim.west&&!sim.west.route.iseFerry&&unproject(sim.own).lat>34.935;
  if(!show){if(navButton)navButton.hidden=true;return;}
  if(!navButton){
    navButton=document.createElement('button');
    navButton.id='nagoyaSignals';
    navButton.style.cssText='width:100%;padding:6px 8px;white-space:normal;background:#143b48;color:#9ff5e4;border:1px solid #5d8e9c;border-radius:7px;font:600 12px/1.5 system-ui';
    document.getElementById('exitCue').after(navButton);
  }
  const o=config(sim),tr=(ja,eng)=>en?eng:ja;
  const p=nagoyaPosition(unproject(sim.own),sim.west.route.chart.channels);
  const f=flag(sim,o,en);
  const label=(p.junction?tr('金城交差部 · ','Kinjo · '):'')+tr('模擬管制','Sim VTS')+' · '+(p.waterway?tr(({E:'東',N:'北',W:'西'})[p.waterway]+'水路',p.waterway+' waterway')+' '+o[p.waterway]:tr('水路外','Outside control'))+(f?' · '+f:'')+'  ›';
  if(navButton.textContent!==label)navButton.textContent=label;
  navButton.onclick=()=>openPanel(sim,en);navButton.hidden=false;
}

// Position tags, never a live VTS feed. K NW faces Kinjo departures only.
const tags=[];
export function nagoyaTags(sim,T,project,camera,canvas,en,clean){
  for(const el of tags)if(el)el.hidden=true;
  if(sim.mode!=='irago'||clean||sim.cover||!sim.west||sim.west.route.iseFerry)return;
  const o=config(sim),w=canvas.clientWidth,h=canvas.clientHeight;
  const p=unproject(sim.own);
  for(const [i,[ja,eng,lon,lat,id]] of stations.entries()){
    const {x,z}=project(lon,lat);
    if(Math.hypot(x-camera.position.x,z-camera.position.z)>6500)continue;
    const v=new T.Vector3(x,id==='K'?75:25,z).project(camera);
    if(v.z>1||v.z< -1||Math.abs(v.x)>.87||Math.abs(v.y)>.84)continue;
    let el=tags[i];
    if(!el){
      el=tags[i]=document.createElement('span');
      el.className='aim';el.style.cssText='pointer-events:none;color:#ffd697;background:#112534e8;translate:-50% -100%;font-size:12px';
      document.getElementById('labels').append(el);
    }
    const nw=id==='K'&&p.lon<lon&&p.lat>lat;
    const code=o[id==='K'&&!nw?'N':id];
    const label=(en?eng:ja)+(id==='K'?(nw?(en?' NW':' 北西板'):(en?' N':' 北水路')):'')+' · '+code+(en?' SIM':' 模擬');
    if(el.textContent!==label)el.textContent=label;
    el.style.transform='translate('+((v.x+1)*w/2)+'px,'+((1-v.y)*h/2)+'px)';el.hidden=false;
  }
}
