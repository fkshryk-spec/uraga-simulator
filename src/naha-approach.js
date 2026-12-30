// The Coast Guard describes the gate, not this simulation polyline.
// The older northern start and the original seven-stop voyage stay intact.
export const nahaPart=226;
export const nahaTitle=['那覇港　防波堤外側 → 唐口 → 那覇水路','Naha · outside breakwater → Tokuchi → Naha Channel'];
export const isNahaEntry=(id,part)=>id==='ryukyu'&&part===nahaPart;
export const nahaFlags=[
  ['2N','那覇ふ頭','Naha Wharf'],['2T','泊ふ頭','Tomari Wharf'],['2S','新港ふ頭','Shinko Wharf'],
  ['2U','浦添ふ頭','Urasoe Wharf'],['1Y','倭口出港','Yamatokuchi out'],['1T','唐口出港','Tokuchi out']
];
export const nahaSignals=[
  {period:2,intervals:[[0,.5,'white']],name:['1信　白1閃／2秒 · 入航可','1 · W / 2s · inbound open']},
  {period:2,intervals:[[0,.5,'red']],name:['2信　赤1閃／2秒 · 300総トン以上は水路外待機','2 · R / 2s · ≥300 GT wait outside']},
  {period:3,intervals:[[0,.5,'red'],[1,1.5,'white']],name:['3信　赤白2閃／3秒 · 500総トン以上は水路外待機','3 · RW / 3s · ≥500 GT wait outside']},
  {period:6,intervals:[0,1,2,3,4,5].map(i=>[i,i+.5,i<3?'red':'white']),name:['4信　赤3白3閃／6秒 · 指示船以外は入出航禁止','4 · RRRWWW / 6s · closed except as directed']}
];
// Sailing directions give a rounded position for the channel, not a
// waypoint. Pass inside the charted opening with room off the south arm.
const gate=[127.6471,26.22441];
const slope=.55;
const outside=x=>[x,gate[1]+(gate[0]-x)*slope];
export const nahaTrack=[outside(127.624),outside(127.637),gate,outside(127.6515),
  [127.6539,26.22067],[127.65607,26.21954],[127.65958,26.21715],[127.66203,26.215581],
  [127.663178,26.214782],[127.66568,26.21114],[127.6666,26.21056],[127.6677,26.21035],[127.669115,26.209913]];
const pamphlet='https://www.kaiho.mlit.go.jp/11kanku/naha/img/panfuretto.pdf';
const lights='https://www1.kaiho.mlit.go.jp/shoshi/toudai/(2024)1-23txt.pdf';
function buoy(n,lon,lat,color,period,rangeNm){
  const intervals=n===1?[[0,.4],[1.5,1.9]]:[[0,.4]];
  return {name:'那覇港第'+n+'号灯浮標',en:'Naha buoy '+n,type:'buoy',color,lon:127+lon/60,lat:26+lat/60,source:lights,
    focusHeight:4,character:n===1?'Fl (2) G 6s':color==='red'?'Fl R 3s':'Fl G 3s',
    light:{period,tint:color,rangeNm,intervals}};
}
function signal(name,en,lon,lat){
  return {name:name+'（模擬）',en:en+' (sim.)',type:'light',color:'white',lon:127+lon/3600,lat:26+lat/3600,
    source:pamphlet,fixture:true,focusHeight:29,light:{...nahaSignals[0],estimated:true,tint:'white',rangeNm:3}};
}
function leading(lon,front){
  // Historical guides mention a range. Its present status and positions
  // could not be confirmed. Explicitly labelled virtual teaching lights only.
  const lat=outside(lon)[1];
  return {name:'仮想導灯・'+(front?'前灯':'後灯'),en:'Simulated leading light · '+(front?'front':'rear'),
    type:'light',color:'white',lon,lat,fixture:true,focusHeight:front?15:27,
    light:{period:1,intervals:[[0,1]],tint:'white',rangeNm:3,estimated:true}};
}
export function nahaEntry(route){
  const [name,en]=nahaTitle,[lon,lat]=nahaTrack[0],base=route.chart;
  const port=base.ports.find(p=>p.key==='naha');
  const ports=[{name:'唐口沖',en:'Off Tokuchi',lon,lat,landmark:'label'},port,...base.ports.filter(p=>p!==port)];
  const marks=[...base.marks,{name:'那覇港那覇防波堤北灯台',en:'Naha Breakwater N',type:'lighthouse',
    lon:127.64275,lat:26.22471,color:'green',unverifiedLight:true,
    source:'https://lighthouse-japan.com/okinawa/nahakonahabouhateikita/nahakonahabouhateikita.html'},
    buoy(1,38.9,13.7,'green',6,5),buoy(4,39.2,13.1,'red',3,4),buoy(5,39.5,13.1,'green',3,4),
    signal('那覇信号所','Naha signal',39*60+53,12*60+55),signal('那覇第二信号所','Naha signal 2',40*60+14,12*60+38),
    leading(127.6649,true),leading(127.6683,false)];
  const shoals=[...base.shoals,{name:'干ノ瀬（概略）',en:'Hino-se (approx.)',lon:127.6494,lat:26.2288},
    {name:'浅ノ瀬（概略）',en:'Asano-se (approx.)',lon:127+38.5/60,lat:26+13/60}];
  const chart={...base,marks,ports,shoals,route:nahaTrack,starts:{[nahaPart]:0},stops:[0,nahaTrack.length-1]};
  return {...route,chart,nahaEntry:true,name,en};
}
export function nahaStage(sim){
  const v=sim.west;
  if(!v?.route?.nahaEntry)return -1;
  const b=sim.own,p=v.path[2];
  if(b.x<p.x-340)return 0;
  if(b.x<v.path[4].x)return 1;
  if(b.x<v.path[8].x)return 2;
  return 3;
}
