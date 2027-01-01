// Pilot boarding grounds for inbound exercises. A station is a spawn point,
// not a compulsory-pilotage decision or a new limit on the player's ship.
import {offset,zone,entranceInfo,closest} from './zones.js';
import {project} from './coordinates.js';
import {METRES_PER_NM,METRES_PER_YARD} from './units.js';
import {isMerchant} from './dynamics.js';
import {setWater,START_CLEARANCE_YD} from './simulation.js';
import {regions} from './world.js';
import {coastalKeys} from './coastal-fleet.js';

const jcg='https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/';
const uragaSource='https://www.tokyobay-pilot.jp/guide/yosei_yokosuka.html';
const portSource='https://www.tokyobay-pilot.jp/guide/yosei_yokohama.html';
const inlandSea=jcg+'103/103-2023-08.pdf#page=5';
const guide=n=>'https://www.pilot.or.jp/districts/guide/guide'+n+'.html';
const dm=(deg,min)=>deg+min/60;
function relative(lon,lat,bearing,nm){
  const [x,y]=offset([lon,lat],bearing,nm*METRES_PER_NM);
  return {lon:x,lat:y};
}
const uraga={lat:dm(35,10.5),lon:dm(139,46.7),url:uragaSource,note:'浦賀水道航路中央第1号灯浮標の南方。湾内航行用の乗船地点。'};
const maizuru={lat:dm(35,33.1),lon:dm(135,19.4),url:guide(22),note:'舞鶴水先区の乗船場所付近。'};
const akashi={lat:dm(34,35.2),lon:dm(135,8.3),url:inlandSea,
  note:'和田岬沖の引継ぎ地点（概位）。友ヶ島水道方面から明石海峡へ向かう設定。',
  sources:['https://www.ispa.or.jp/cms/wp-content/uploads/2016/10/%E6%B0%B4%E5%85%88%E7%B4%84%E6%AC%BE2019.10.01.pdf#page=3']};
const iragoSource=jcg+'101/101-2020-09.pdf#page=6';
const irago={
  ...relative(dm(137,3.6),dm(34,31),90,2.5),maxDraftExclusive:14,
  url:'https://www1.kaiho.mlit.go.jp/kenkyu/report/rhr46/rhr46-tr14.pdf#page=4',
  sources:[iragoSource,jcg+'101/101-2020-10.pdf#page=15','https://www.isemikawapilot.jp/wp-content/uploads/2024/10/PILOT-STATION.pdf'],
  note:'伊良湖水道沖・東方来航。喫水14m未満は伊勢湾第1号灯浮標から090° 2.5海里の乗船区域中心（概位）。',
  alternatives:[{
    ...relative(dm(136,55.7),dm(34,24.8),90,3.5),minDraft:14,url:iragoSource,
    sources:[jcg+'101/101-2020-01.pdf#page=108'],
    note:'喫水14m以上。鎧埼灯台から090° 3.5海里の乗船区域中心（概位）。'
  }]
};
const grounds={
  north:uraga,cargo:uraga,container364:uraga,container400:uraga,harumiRun:uraga,yokosuka:uraga,
  // Through voyages start at the bay pilot, not the harbour pilot farther in.
  bayTokyo:{...uraga,sources:['https://tokyobay-pilot.jp/guide/yosei_tokyo.html'],
    note:uraga.note+'東京区の港内業務は別に東京沖灯浮標の北1海里を中心とする半径1.5海里の区域。'},
  bayFunabashi:{...uraga,sources:[portSource],note:uraga.note+'船橋水路の港内業務は別に船橋航路第1号灯浮標から163° 1海里付近。'},
  bayYokosuka:{...uraga,note:uraga.note+'横須賀港の港内業務は別に横須賀港東北防波堤東灯台から100° 1.5海里。'},
  bayKurihama:{lat:dm(35,13.2),lon:dm(139,44.3),url:uragaSource,note:'久里浜港。海獺島灯台から015° 0.5海里。'},
  bayKisarazu:{lat:dm(35,24.7),lon:dm(139,48.3),url:portSource,note:'木更津航路第1号灯標から340° 0.9海里付近。'},
  yokohama:{lat:dm(35,25.2),lon:dm(139,42.8),url:portSource,note:'横浜航路経由。横浜航路第1号灯標から143° 1.4海里付近。'},
  kawasaki:{lat:dm(35,28.7),lon:dm(139,48.3),url:portSource,note:'川崎航路経由。川崎航路第1号灯標から150° 1.5海里付近。'},
  chiba:{lat:dm(35,32.2),lon:dm(139,56.3),url:portSource,note:'千葉4区向けの乗船例。千葉港口水路第1号灯標から263° 0.8海里付近。入港先等によって異なる。'},
  hakodate:{lat:dm(41,45.8),lon:dm(140,39.8),url:jcg+'304/304-2025-01.pdf#page=5',note:'函館水先区。海上保安庁水路誌の乗船地点。'},
  niigata:{...relative(dm(139,4.1),dm(37,57.5),303,1.5),url:guide(15),
    sources:[jcg+'102/102-2022-05.pdf#page=34'],note:'新潟港西区・検疫錨地付近。西突堤灯台から303° 1.5海里で算出（概位）。'},
  maizuru,maizuruEast:maizuru,
  // This is a sector, not a published lat/lon for the pilot boat. Choose
  // an exercise point inside it, on its angular bisector, clear of the buoy.
  sendai:{...relative(dm(141,8),dm(38,13.4),130,1),url:guide(9),
    note:'仙台区。仙台沖灯浮標から090°～170°、3海里の錨泊区域。開始点は区域内の演習用推定位置（130° 1海里）。',estimated:true},
  kanmon:{lat:dm(33,56.6),lon:dm(131,3.4),url:inlandSea,note:'関門東口・西航船の乗船地点（概位）。'},
  kanmonEast:{lat:dm(34,0.3),lon:dm(130,52.1),url:inlandSea,note:'関門西口・東航船の乗船地点（概位）。'},
  akashi,akashiKure:akashi,irago,
  kiiOsaka:{lat:dm(34,10),lon:135,url:'https://www.pref.osaka.lg.jp/documents/22606/safetymanual.pdf#page=13',
    note:'大阪湾・友ケ島沖。友ケ島灯台の南方7海里付近（概位）。'}
};
export function pilotBoarding(id){
  if(Object.hasOwn(grounds,id))return grounds[id];
  if(coastalKeys.includes(String(id).replace(/-harumiRun$/,'')))return uraga;
  if(/^(cargo|container364|container400|lng|cape290|roro|cable|izu118|cargoFerry121|ferry144|ferry145|cruise230|ferry199|ferry224|ferry73|ropax|tanker|vlcc|liner1912)(-harumiRun)?$/.test(id))return uraga;
  return null;
}
function matches(s,{length,draft}){
  return Number.isFinite(s?.lat)&&Number.isFinite(s?.lon)&&
    (s.minLength==null||length>=s.minLength)&&(s.maxExclusive==null||length<s.maxExclusive)&&
    (s.minExclusive==null||length>s.minExclusive)&&
    (s.minDraft==null||draft>=s.minDraft)&&(s.maxDraftExclusive==null||draft<s.maxDraftExclusive);
}
function selected(station,spec){
  if(!station?.url||station.verified===false||!isMerchant(spec)||['kurofune','historic132'].includes(spec.appearance))return null;
  const found=[station,...(station.alternatives??[])].find(s=>matches(s,spec));
  return found?{url:station.url,note:station.note,...found}:null;
}
const distance=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
const course=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
function joinIndex(path,pos,spec,coast){
  // A boarding ground can sit well to one side of a sampled fairway.
  // Prefer a gentle merge nearby. In Niigata a perpendicular line to
  // the nearest waypoint would lead straight through the breakwater.
  const nearest=closest(pos,path,false).index;
  const candidates=[];
  for(let i=Math.max(0,nearest-15);i<=Math.min(path.length-1,nearest+15);i++){
    const b=path[i],d=distance(pos,b),heading=course(pos,b);
    if(d<Math.max(350,spec.length*2))continue;
    const turn=path[i+1]?Math.acos(Math.cos(heading-course(b,path[i+1]))):Math.PI/2;
    // The turn penalty is only a guide-line preference, not a navigation rule.
    candidates.push({i,b,heading,d,score:d+Math.max(0,turn-Math.PI/4)*4000});
  }
  for(const {i,b,heading,d} of candidates.sort((a,b)=>a.score-b.score)){
    const steps=Math.ceil(d/25);
    let clear=true;
    for(let j=0;j<=steps;j++){
      const p={x:pos.x+(b.x-pos.x)*j/steps,z:pos.z+(b.z-pos.z)*j/steps,heading,spec};
      if(coast.outside(p)||coast.ground(p)){clear=false;break;}
    }
    if(clear)return i;
  }
  return null;
}
export function applyPilotBoarding(sim,part=0,station){
  // The Havana approach exercise starts after the offshore transfer.
  // Mark the pilot as boarded without teleporting to the boarding station.
  if(sim.mode==='havana'&&part===24&&sim.time===0&&!sim.pilotStation&&isMerchant(sim.own.spec)){
    return sim.pilotStation={lon:-(82+23/60+45/3600),lat:23+11/60+7.2/3600,
      note:'ハバナ入港演習は水先人乗船済みで開始。荒天時の乗船位置は別。',
      url:'https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf#page=59'};
  }
  // No teleport on a resumed voyage, a section exercise or an outbound leg.
  // The optional western station lies well inside the through passage.
  // A full Sunda passage still starts in the Indian Ocean.
  if(part!==(sim.mode==='sunda'?23:0)||sim.time!==0||sim.pilotStation||sim.ocean)return null;
  const {own,coast,west}=sim;
  // The review table may alias opposite directions or harbour exercises
  // to a single port. Never let that alias choose a different leg's start.
  if(sim.mode!=='sunda'&&regions[sim.mode]?.domestic!==false)station=pilotBoarding(sim.mode);
  const s=selected(station,own.spec);
  if(!s)return null;
  const pos=project(s.lon,s.lat);
  if(coast.outside(pos))return null;
  const path=west?.main;
  const i=path?joinIndex(path,pos,own.spec,coast):null;
  if(path&&i==null)return null;
  const to=path?path[i]:project(139.781,35.218);
  const heading=(course(pos,to)+2*Math.PI)%(2*Math.PI);
  if(coast.ground({...own,...pos,heading}))return null;
  Object.assign(own,pos,{heading});
  sim.trail=[{...pos}];
  sim.pilotStation=s;
  if(west){
    // Only the current voyage changes. Keep the shared route and the reverse
    // track for other vessels intact, including both Kurushima tide branches.
    west.main=west.path=[{...pos},...path.slice(i)];
    if(west.westPath)west.westPath=[{...pos},...west.westPath.slice(i)];
    setWater(sim,sim.epoch,west.water);
  }else{
    sim.zone=zone(own);
    sim.trip.position=entranceInfo(own);
    sim.trip.pilotApproach=true;
    sim.trip.pilotLeg=[{...pos},to];
    sim.cog=heading*180/Math.PI;
  }
  for(const ship of sim.traffic)if(distance(pos,ship)<=START_CLEARANCE_YD*METRES_PER_YARD+1e-6)ship.active=false;
  return s;
}
