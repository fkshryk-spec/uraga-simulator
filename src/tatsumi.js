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
export const tatsumiStarts=[
  {mode:'bayTokyo',part:150,tatsumi:true,fromShibaura:true,ja:'芝浦ふ頭 → 辰巳ふ頭（青海回り）',en:'Shibaura to Tatsumi via Aomi'},
  {mode:'bayTokyo',part:148,tatsumi:true,ja:'辰巳ふ頭・青い上屋前で左舷接岸',en:'Tatsumi · port side by blue shed'},
  {mode:'bayTokyo',part:149,tatsumi:true,approach:true,ja:'辰巳ふ頭・東から右舷接岸',en:'Tatsumi · starboard approach from east'}
];
export const tatsumiPart=part=>tatsumiStarts.some(s=>s.part===+part);
export const fitsTatsumi=spec=>spec?.length<=80&&spec.draft<5;
export function quayExercise(exercise,spec){
  if(!fitsTatsumi(spec))throw new RangeError('辰巳の接岸体験は全長80 m以下・喫水5 m未満の船を選んでください');
  // Port-side start facing north. Clear the berth to starboard before
  // turning south. These are game waypoints, not a surveyed route.
  if(exercise.fromShibaura)return [
    [1326,-43239.3],[1090,-42550],[1130,-41750],
    [1550,-40970],[2410,-39660],[2800,-39080],[3190,-38700],[3570,-38700],
    [3790,-39030],[3905,-39430],[3925,-39945],[3950,-40150],[4230,-40535],
    [4640,-40720],[4900,-41050],[4940,-41650],[5090,-42250],[5460,-42850],
    [5656,-43180],[5635,-43349]
  ].map(([x,z])=>({x,z}));
  const gap=spec.beam/2+18;
  return (exercise.approach?[[790,117],[490,gap],[345,gap]]:[[345,gap],[430,gap]]).map(([t,d])=>quayPoint(t,d));
}
