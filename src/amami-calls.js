// Ferry diversions. The berths are local chart edges. Tracks are game
// estimates, not live sailing instructions or a weather threshold.
export const callStarts={
  227:['伊延港入港（和泊から寄港変更）','Approach Inobe · diverted from Wadomari'],
  228:['与論港・茶花入港（供利から寄港変更）','Approach Chabana · diverted from Tomori']
};
export const isCall=(area,part)=>area==='ryukyu'&&Object.hasOwn(callStarts,part);
export const callSites=[
  {part:227,key:'inobe',port:'wadomari',name:'伊延港',en:'Inobe',lon:128.641865,lat:27.417171,
   berth:[[128.641322,27.418038],[128.642408,27.416304]],normal:['和泊港','Wadomari'],bearing:151,
   gate:[128.63936,27.42005],turn:86,stop:3},
  {part:228,key:'chabana',port:'yoron',name:'与論港・茶花地区',en:'Yoron · Chabana',lon:128.4029445,lat:27.050883,
   berth:[[128.402433,27.05161],[128.403456,27.050156]],normal:['与論港・供利','Yoron · Tomori'],bearing:133,
   gate:[128.39986,27.05487],turn:111,stop:4}
];
const local=(v,[x,y])=>v.toLocal(x,y);
function rangePoint({bearing,gate:[x,y]},lat){
  const e=.00669438,phi=(lat+y)*Math.PI/360;
  const ratio=Math.cos(phi)*(1-e*Math.sin(phi)**2)/(1-e);
  return [+(x+(lat-y)*Math.tan(bearing*Math.PI/180)/ratio).toFixed(7),lat];
}
const ranges=[
  [27.440,27.43,27.423,27.42005,27.41852,27.41732],
  [27.068,27.061,27.057,27.05487,27.05325,27.05189]
];
export const approaches=callSites.map((v,i)=>ranges[i].map(y=>rangePoint(v,y)));
const branch=[
  [[128.765,27.517],[128.660,27.487],[128.626,27.472],[128.620,27.459],[128.622,27.447]],
  [[128.381,27.0731],[128.3815,27.0707]]
];
const outbound=[
  [[128.61,27.466],[128.543,27.445],[128.481,27.392],[128.447,27.308],[128.414,27.185]],
  [[128.37,27.072],[128.356,27.062],[128.349,27.041],[128.341,27.034]]
];
export const callInfo=[
  ['和泊港から伊延港へ変更。導灯の線は151°。手動接岸・水深未確認。',
   'Inobe replaces Wadomari. Range 151°. Manual berthing · depths unverified.'],
  ['供利から茶花へ変更。進入約133°。港奥の赤灯は導灯に使わない。手動接岸・水深未確認。',
   'Chabana replaces Tomori. Approach about 133°. Do not use the inner red light as a range. Depths unverified.']
];
export function amamiChart(base,mask){
  const ports=base.ports.slice(),stops=base.stops.slice(),starts={...base.starts},points=[];
  const decisions=[];
  const r=base.route;
  let j=0;
  // These branch indices refer to the seven-stop southbound chart.
  for(const [i,s] of callSites.entries()){
    const key=1<<i;
    points.push(...r.slice(j,s.turn+1));j=s.turn+1;
    decisions[i]=points.length-1;
    if(mask&key){
      const track=approaches[i];
      points.push(...branch[i]);
      starts[s.part]=points.length;
      points.push(...track);stops[s.stop]=points.length-1;
      ports[s.stop]={key:s.key,name:s.name,en:s.en,lon:s.lon,lat:s.lat,landmark:'label'};
      points.push(...track.slice(0,-1).reverse(),...outbound[i]);
      j=i?148:111;
    }else{
      starts[140+i]+=points.length-j;
      stops[s.stop]+=points.length-j;
    }
  }
  for(let i=5;i<=6;i++){
    stops[i]+=points.length-j;
    starts[137+i]+=points.length-j;
  }
  points.push(...r.slice(j));
  const marks=[...base.marks,...rangeMarks()];
  return {...base,ports,route:points,original:points,decisions,stops,starts,marks};
}
// Positions and states are never teleported. Only the part of the itinerary
// after a shared, still-ahead offshore waypoint is selectable.
export function amendable(sim,i){
  const v=sim.west,c=v?.route.chart,s=callSites[i];
  if(!v?.callBase||!s||sim.ended||sim.over)return false;
  if(v.ryukyuLeg<s.stop-1)return true;
  if(v.ryukyuLeg>=s.stop)return false;
  const d=c.decisions[i],a=v.main[d-1],q=v.main[d];
  const dx=q.x-a.x,dz=q.z-a.z;
  return v.nav.i<=d-c.stops[s.stop-1]&&
    (q.x-sim.own.x)*dx+(q.z-sim.own.z)*dz>700*Math.hypot(dx,dz);
}
export function applyCalls(v,mask,leg){
  if(!v.callBase||!Number.isInteger(mask)||mask<0||mask>3||!Number.isInteger(leg)||leg<0||leg>5)return false;
  const base=v.callBase;
  const c=amamiChart(base,mask);
  v.callMask=mask;
  v.route={...v.route,points:c.route,chart:{...v.route.chart,...c}};
  v.main=c.route.map(p=>local(c,p));
  v.ryukyuLeg=leg;v.path=v.main.slice(c.stops[leg],c.stops[leg+1]+1);
  return true;
}
export function panel(sim,root,en,refresh){
  root.replaceChildren();
  const v=sim.west;
  root.hidden=!v?.callBase;
  if(root.hidden)return;
  const hint=document.createElement('small');
  hint.textContent=en?'Weather diversion · simulated. Choose before the offshore split.':'荒天による寄港変更の想定　沖の分岐手前まで選択可';
  root.append(hint);
  for(const [i,s] of callSites.entries()){
    const alt=!!(v.callMask&(1<<i)),normal=s.normal[+!!en],other=en?s.en:s.name;
    const b=document.createElement('button');
    b.type='button';b.id='divert-'+s.key;
    b.disabled=!amendable(sim,i);
    b.setAttribute('aria-pressed',String(alt));
    b.textContent=b.disabled?(alt?other:normal)+(en?' · fixed':'（確定）'):
      (alt?other:normal)+' → '+(alt?normal:other)+(en?'':'に変更');
    b.onclick=()=>{
      if(amendable(sim,i)&&applyCalls(v,v.callMask^(1<<i),v.ryukyuLeg))refresh();
      panel(sim,root,en,refresh);
    };
    root.append(b);
  }
}
// JCG positions use tenths of an arcminute. Align rendered lamps with
// the simulated approach, never use the disputed front coordinate at Chabana.
function rangeMarks(){
  const tracks=[[27.41496,27.41334],[27.046942,27.046667]];
  return callSites.flatMap((p,i)=>tracks[i].map((lat,k)=>{
    const [lon]=rangePoint(p,lat),name=i?'与論港':'伊延港';
    return {name:name+'導灯（'+(k?'後灯':'前灯')+'・推定位置）',en:p.en+' '+(k?'rear':'front')+' light (est.)',
      lon,lat,type:'lighthouse',tower:'White tower',color:'white',estimated:true,character:i?'F G':'F Y',
      focusHeight:(i?[14,19]:[22,29])[k],...(!i?{towerHeight:k?13:16}:{}),
      source:i?'NGA Pub. 112 · M4764.4 / M4764.41 · estimated alignment':
        'https://www1.kaiho.mlit.go.jp/shoshi/toudai/(2024)1-09txt.pdf',
      light:{tint:i?'green':'yellow',rangeNm:i?8:12,period:1,intervals:[[0,1]]}};
  }));
}

