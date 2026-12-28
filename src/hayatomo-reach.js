import {project,inside} from './zones.js';
import {westBridges,westRoutes} from './west-routes.js';

// 港則法施行規則 第38条第2項（早鞆瀬戸水路）、別表第二 関門航路
// https://laws.e-gov.go.jp/law/323M40000800029
// 関門マーチス 利用の手引き「2-1 ②」図の両横断線で航路内を切る。
// https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3
// 法令の位置は1秒単位。白木埼だけは瀬戸内海水路誌 追補第5 p.336
// 「8 門司区・潮流」記載の0.1分単位の概位（緯度0.1分は約185m）。
// https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-05.pdf#page=22
// 局地平面と既存の橋梁モデルによる演習用近似。測量境界ではない。
const rad=Math.PI/180;
const signal=[130+57/60+41/3600,33+58/60+6/3600];
const moji=[130+57/60+47/3600,33+57/60+44/3600];
const hesaki=[131+1/60+23/3600,33+57/60+34/3600];
const shiraki=[130+56.8/60,33+56.3/60];
// Apply the true azimuth on WGS84 before projecting to the game's X/Z plane.
function from([lon,lat],degrees,m){
  const w=Math.sqrt(1-0.00669437999*Math.sin(lat*rad)**2);
  return project(lon+m*Math.sin(degrees*rad)*w/(6378137*rad*Math.cos(lat*rad)),
    lat+m*Math.cos(degrees*rad)*w**3/(6335439.327*rad));
}
// Only the adjoining edges are required. Their end caps lie outside both gates.
const fairway=[
  from(signal,61,3240),from(signal,219,405),from(shiraki,319.5,1070), // 3, 4, 5
  from(shiraki,261,490),project(...moji),from(hesaki,305,2870) // 20, 19, 18
];
const station=project(...signal),line=from(signal,130,1000);
// GSI RdCL axis and 29.07 m deck width, as in kanmon-bridge.js.
// https://www.jasbc.or.jp/wp/wp-content/themes/jasbc/images/release/slide/2023/23_kyusyu_slide-04.pdf#page=4
const bridge=westBridges.find(b=>b.en==='Kanmon');
const deck=project(...bridge.point),angle=bridge.bearing*rad;
function pastWestEdge(p){
  return -(p.x-deck.x)*Math.cos(angle)-(p.z-deck.z)*Math.sin(angle)+29.07/2;
}
// Includes the two immediate approaches, not the whole Kanmon fairway.
export function inHayatomoFairway(p){
  return inside(p,fairway);
}
export function inHayatomo(p){
  return pastWestEdge(p)>=0 &&
    (p.x-station.x)*(line.z-station.z)<=(p.z-station.z)*(line.x-station.x) &&
    inHayatomoFairway(p);
}

// Traffic follows the simulator's training track, not the legal boundary.
// Station zero is its intersection with the western edge of Kanmon Bridge.
const track=westRoutes.kanmon.points.map(ll=>project(...ll)).reverse();
const legs=[];
let length=0,zero;
for(let i=1;i<track.length;i++){
  const a=track[i-1],b=track[i],dx=b.x-a.x,dz=b.z-a.z;
  const size=Math.hypot(dx,dz);
  if(!size)continue;
  const west=pastWestEdge(a),east=pastWestEdge(b);
  if(west<=0 && east>0)zero=length+size*(-west)/(east-west);
  legs.push({a,ux:dx/size,uz:dz/size,size,start:length,
    bearing:(Math.atan2(dx,-dz)/rad+360)%360});
  length+=size;
}
export function hayatoPosition(p){
  let best=Infinity,along,bearing;
  for(const leg of legs){
    const x=p.x-leg.a.x,z=p.z-leg.a.z;
    const s=Math.max(0,Math.min(leg.size,x*leg.ux+z*leg.uz));
    const d2=(x-s*leg.ux)**2+(z-s*leg.uz)**2;
    if(d2<best){
      best=d2;
      along=leg.start+s-zero;
      bearing=leg.bearing;
    }
  }
  return {along,offset:Math.sqrt(best),bearing};
}
