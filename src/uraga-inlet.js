import {unproject} from './coordinates.js';
export const uragaStarts=[
  {mode:'bayTokyo',part:158,uraga:true,approach:true,ja:'浦賀港・港口沖から入港',en:'Uraga Harbour · inbound'},
  {mode:'bayTokyo',part:159,uraga:true,approach:true,ja:'浦賀港・渡船場沖からレンガドックへ',en:'Uraga Harbour · ferry to brick dock'}
];
export const inletPart=n=>+n===158||+n===159;
export const inletFits=ship=>ship?.length<=30&&ship.draft<=2.5;
export const inletLine=[[-2010,1430],[-2200,1300],[-2390,1170],[-2520,1090],[-2650,988],[-2710,925],[-2740,858],[-2775,766],[-2840,658],[-2900,544],[-2940,472]];
// Small-craft sightseeing track only. Terminate before the closed dry dock.
export function inletPath(exercise,spec){
  if(!inletFits(spec))throw RangeError('浦賀港の模擬入港は全長30 m以下・喫水2.5 m以下の小型船用です。');
  return inletWaypoints(exercise.part);
}
export function inletWaypoints(part=158){
  return inletLine.slice(part===159?4:0).map(([x,z])=>{
    const {lon,lat}=unproject({x,z});return [lon,lat];
  });
}
