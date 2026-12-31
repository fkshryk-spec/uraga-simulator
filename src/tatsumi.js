// WGS84 local axes along the straight south shore of Tatsumi, metres.
// This shoreline is longer than the published 1,040 m of working berths.
// No individual NA–NM allocation is inferred from the office address.
export const tatsumiOrigin={x:5289.1,z:-43340.2};
const length=Math.hypot(1119.5,130.6),u=1119.5/length,v=130.6/length;
export const quayYaw=Math.atan2(v,u);
// Shin-Suehiro Bridge centreline, between OSM ways 170624729 / 170624730.
// Deck heights are visual estimates relative to mean water, not clearances.
export const roadBridge=[[-166,49.4,7.1],[-104,50,7.7],[-79,52,7.4],[-52,56.5,6.7],[-25,62,5.8],[-4,68.7,4.9],[24.2,79.6,3.6]];
export function quayPoint(along,off){
  return {x:tatsumiOrigin.x+along*u+off*v,z:tatsumiOrigin.z-along*v+off*u};
}
export function inTatsumiYard(x,z){
  const dx=x-tatsumiOrigin.x,dz=z-tatsumiOrigin.z;
  if(Math.abs(dz)>450||dx< -50||dx>1130)return false;
  const t=dx*u-dz*v,y=-dx*v-dz*u;
  return t>=0&&t<=1127&&y>=0&&y<125||t>=174&&t<=545&&y>=146&&y<=275;
}
// Existing Tokyo datum convention. A small simulated band at the quay,
// never a declared channel depth, and never deepened for the player's draft.
export function tatsumiBed(p){
  if(!(p?.lon>139.807&&p.lon<139.822&&p.lat>35.638&&p.lat<35.642))return null;
  const dx=(p.lon-139.75)*91000-tatsumiOrigin.x,dz=(35.25-p.lat)*111000-tatsumiOrigin.z;
  const t=dx*u-dz*v,off=dx*v+dz*u;
  return t>=45&&t<=1085&&off>=0&&off<=155?5+1.134:null;
}
// Shibaura cargo landing west of the loop, NOT the B–G eastern seawall.
// Direction from the game's shoreline. See TATSUMI.md for the image tie,
// the published *combined* length and the estimated extent of the apron.
const sx=277.3,sz=-42781.3,dx=438.1-sx,dz=-43165.1-sz;
const shoreLength=Math.hypot(dx,dz),ux=dx/shoreLength,uz=dz/shoreLength;
export const shibauraFace={depth:2.7,length:161.27};
export const shibauraHeading=Math.atan2(-ux,uz)+2*Math.PI;
export function shibauraPoint(along,off){
  return {x:sx+along*ux-off*uz,z:sz+along*uz+off*ux};
}
export function shibauraBed(p){
  if(!(p?.lon>139.752&&p.lon<139.755&&p.lat>35.635&&p.lat<35.638))return null;
  const x=(p.lon-139.75)*91000-sx,z=(35.25-p.lat)*111000-sz;
  const t=x*ux+z*uz,off=-x*uz+z*ux;
  return t>=0&&t<=shibauraFace.length&&off>=0&&off<=15?shibauraFace.depth+1.134:null;
}
export const shibauraOffshore=spec=>!(spec.draft<shibauraFace.depth);
// Existing shallow-draft small craft. The 499 GT ship starts farther out.
export const shibauraPreset={id:'bayTokyo',part:150,key:'pleasure',shibaura:true};
export function shibauraCue(spec,tr){
  if(spec.model==='pleasure')return tr(
    '前進3 ktで左に曲がろう。青海の南を回り、青い屋根の前で左側を岸にそろえて止まろう。芝浦は水深2.7 m、船の喫水0.8 m（推定）。辰巳の船席は未確認。',
    'Start at 3 kt and turn left. Round Aomi to the south. Stop next to the blue roof with the quay on your left. Shibaura depth 2.7 m, estimated draft 0.8 m. Arrival berth unverified.');
  return shibauraOffshore(spec)?
    tr('芝浦 S2・S3前面2.7 m。喫水に余裕がないため沖側18 mの模擬開始（水深未確認）。左へ離れ青海南側経由、辰巳の船席未確認。','Shibaura S2/S3 · 2.7 m. Insufficient margin. Simulated start 18 m off, depth unverified. Move to port via south of Aomi. Tatsumi berth unverified.'):
    tr('芝浦 S2・S3前面2.7 m。右舷側に岸壁、離隔6 m（推定）。左へ離れ青海南側経由、辰巳の船席未確認。','Shibaura S2/S3 · 2.7 m. Quay 6 m to starboard (est.). Move off to port and round Aomi to the south. Tatsumi berth unverified.');
}
export const tatsumiStarts=[
  {mode:'bayTokyo',part:150,tatsumi:true,fromShibaura:true,ja:'芝浦ふ頭 → 辰巳ふ頭（青海回り）',en:'Shibaura to Tatsumi via Aomi'},
  {mode:'bayTokyo',part:148,tatsumi:true,ja:'辰巳ふ頭・青い上屋前で左舷接岸',en:'Tatsumi · port side by blue shed'},
  {mode:'bayTokyo',part:149,tatsumi:true,approach:true,ja:'辰巳ふ頭・東から右舷接岸',en:'Tatsumi · starboard approach from east'}
];
export const tatsumiPart=part=>tatsumiStarts.some(s=>s.part===+part);
export const fitsTatsumi=spec=>spec?.length<=80&&spec.draft<5;
export function quayExercise(exercise,spec){
  if(!fitsTatsumi(spec))throw new RangeError('辰巳の接岸体験は全長80 m以下・喫水5 m未満の船を選んでください');
  // Stand off the shallow apron with deeper hulls. First step sideways
  // to port to clear the short pier south of the landing, then turn east.
  if(exercise.fromShibaura){
    const gap=shibauraOffshore(spec)?18:6;
    const fairway=[
      [404,-42700],[492,-42662],[662,-42672],[828,-42689],[1090,-42550],[1130,-41750],
      [1550,-40970],[2410,-39660],[2800,-39080],[3190,-38700],[3570,-38700],
      [3790,-39030],[3905,-39430],[3925,-39945],[3950,-40150],[4230,-40535],
      [4640,-40720],[4900,-41050],[4940,-41650],[5090,-42250],[5460,-42850]
    ];
    // The small boat has no sideways control. Guide it to a parallel
    // finish with a 2.45 m gap. Larger hulls keep their staging point
    // offshore so they can turn and make their final approach sideways.
    const finish=spec.model==='pleasure'?
      [quayPoint(237,42),quayPoint(264,16),quayPoint(299,4),quayPoint(345,4)]:
      [quayPoint(245,54),quayPoint(290,34),{x:5635,z:-43349}];
    return [shibauraPoint(109,spec.beam/2+gap),shibauraPoint(109,87),shibauraPoint(32,94),
      ...fairway.map(([x,z])=>({x,z})),quayPoint(195,173),quayPoint(210,105),
      ...finish];
  }
  const gap=spec.beam/2+18;
  return (exercise.approach?[[790,117],[490,gap],[345,gap]]:[[345,gap],[430,gap]]).map(([t,d])=>quayPoint(t,d));
}
