// Tokyo metropolitan port statistics, chapter IX pp.393–394, §§2(1)–(3).
// https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/7kousei_9
// JCG grouping and signal methods
// https://www6.kaiho.mlit.go.jp/tokyowan/control/signals_tokyo.pdf
import {project} from './coordinates.js';
const coord=(d,m,s)=>d+m/60+s/3600;
export const tokyoStations=[
 ['晴海','Harumi',38,47,46,21,'LetterTower'],
 ['青海','Aomi',36,56,46,33,'LetterTower'],
 ['青海第二','Aomi No.2',36,46,46,28,'LetterTower'],
 ['大井','Oi',34,49,47,10,'OhiFlash'],
 ['十五号地北','No.15 North',37,6,49,52,'NorthLetters'],
 ['十五号地南','No.15 South',36,50,50,5,'SouthLetters'],
 ['中央防','Central breakwater',36,46,48,37,'LetterTower'],
 ['十号地','No.10',36,53,47,40,'LetterTower'],
 ['羽田船舶','Haneda',32,30,49,31,'FlashTower']
].map(([name,en,m,s,n,t,key],i)=>{
 const lat=coord(35,m,s),lon=coord(139,n,t);
 return {name:name+'信号所',en:en+' Signal Station',lat,lon,...project(lon,lat),key,
   method:key.includes('Flash')?'flash':'letters',channel:i>=4&&i<=7?'east':'west'};
});

export function tokyoAids(T,scene){
 let pending=false;
 return (eye,options)=>{
  if(pending||!options.loadNavForms||eye.z> -27000||eye.z< -49000||eye.x< -5000||eye.x>15000)return;
  pending=true;
  options.loadNavForms('navigationTokyo').then(kit=>{
   if(!kit||scene.userData.closed)return;
   const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
   for(const station of tokyoStations){
    const source=kit.meshes[station.key];
    if(!source)continue;
    // Keep displays neutral. No live permission or inferred traffic state.
    const mesh=new T.Mesh(source,mat);mesh.name=station.name;
    mesh.userData.tokyoStation=station;
    mesh.position.set(station.x,-(scene.userData.tideOffset??0),station.z);
    (scene.userData.fixedMarks??=[]).push(mesh);
    (scene.userData.aidModels??=[]).push({x:station.x,z:station.z,mesh,reach:4200});
    scene.add(mesh);
   }
   for(const o of scene.children){
    const key=o.userData.tokyoProfile;
    if(!key||!kit.meshes[key])continue;
    const geometry=kit.meshes[key].clone();
    geometry.userData={...o.geometry.userData};
    o.geometry=geometry;o.userData.tokyoLoaded=true;
    o.boundingSphere=null;o.boundingBox=null;
   }
  }).catch(()=>{pending=false});
 };
}
