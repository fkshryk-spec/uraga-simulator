// Projected shore faces from the same Irago coastline as the game.
// The published quays are not identical to the straight playable edges.
// See NAGOYA-BERTHS.md. Reference points are for this game only.
import {project,unproject} from './coordinates.js';
import {laneStarts} from './nagoya-navigation.js';

const kinjo=[[136.838028,35.051751],[136.845499,35.033942]];
const west=[[136.830904,35.049392],[136.837207,35.034413]];
const south=[[136.818009,35.026028],[136.8260152,35.0275272]];
function at([a,b],t){return a.map((x,i)=>x+(b[i]-x)*t)}
const cut=(e,l,r)=>[at(e,l),at(e,r)];
const f1=[[136.8426866,35.0592101],[136.8449919,35.0595266]];
const f2=[[136.8450534,35.0592432],[136.8473792,35.0595325]];
// Follow the two real slopes at the transition between the quay faces.
const garden3=[[136.8796277,35.089368],[136.882389,35.089005]];
const garden2=[[136.882389,35.089005],[136.884811,35.088747]];
const entries=[
 ['V1','空見フェリーふ頭','Sorami ferry','ferry199',f1,1,'215 m / 7.5 m (V1 + V2 · 500 m)'],
 ['V2','空見フェリーふ頭','Sorami ferry','ferry199',f2,1,'215 m / 7.5 m (V1 + V2 · 500 m)'],
 ['80','金城ふ頭','Kinjo','cruise230',cut(kinjo,.428,.524),1,'400 m / 10–10.5 m (80 + 81)'],
 ['81','金城ふ頭','Kinjo','pctc',cut(kinjo,.524,.62),1,'400 m / 10–10.5 m (80 + 81)'],
 ['R1','飛島ふ頭東','Tobishima East','container',cut(west,.474,.672),-1,'896.78 m / 12–15 m (R1–R3)'],
 ['R2','飛島ふ頭東','Tobishima East','box499',cut(west,.304,.474),-1,'896.78 m / 12–15 m (R1–R3)'],
 ['R3','飛島ふ頭東','Tobishima East','box499',cut(west,.162,.304),-1,'896.78 m / 12–15 m (R1–R3)'],
 ['TS1','飛島ふ頭南','Tobishima South','container',cut(south,0,350/750),1,'750 m / 16 m (TS1 + TS2)'],
 ['TS2','飛島ふ頭南','Tobishima South','container',cut(south,350/750,1),1,'750 m / 16 m (TS1 + TS2)'],
 ['2','ガーデンふ頭','Garden Pier','escort150',garden2,1,'185 m / 10 m'],
 ['3','ガーデンふ頭','Garden Pier','cruise230',garden3,1,'290 m / 10 m']
];
export const nagoyaStarts=[...entries.map(([key,n,e,ship,face,dir,size],i)=>({
 part:230+i,ja:'名古屋港・'+n+' '+key,en:'Nagoya · '+e+' '+key,key,ship,face,dir,size
})),...laneStarts.map(s=>({...s,ship:'ferry199'}))];
export const nagoyaStart=(mode,part)=>mode==='irago'?nagoyaStarts.find(n=>n.part===+part):null;
export function nagoyaGuide(s,en){
 const note=!s.face?(en?'Simulated signals and track. Not for navigation.':'管制信号と針路は模擬。実航海不可。'):
 s.key==='R2'?(en?'Construction area · view offshore only':'改良工事を想定。沖からの見学のみ'):
 s.key.startsWith('V')?(en?'First figure per operator, total per port data. Watch the stern gap.':'各215mは運営者、計500mは管理資料。船尾の水空きを確認。'):
 s.key==='2'||s.key==='3'?(en?'Check the bridge before entering.':'橋の通航高さに注意。'):
 s.key==='80'||s.key==='81'?(en?'Vehicles, general cargo and cruise calls.':'完成車・在来貨物・客船の寄港を想定。'):
 (en?'Container yard.':'コンテナヤード。');
 return s.ja&&s.face?(en?s.en:s.ja)+' · '+s.size+' · '+note+(en?' Simulated.':' 配置推定。'):note;
}
export function nagoyaFit(s,spec){
 if(!s?.face)return true;
 if(!spec)return false;
 // These limits bound the local exercise, not real berth assignments.
 return spec.length<=({2:175,3:260,V1:205,V2:205,R1:315,R2:230,R3:235,TS1:320,TS2:380}[s.key]??280)
   &&spec.draft<=({2:10,3:10,V1:7.5,V2:7.5,R1:15,R2:12,R3:12,TS1:16,TS2:16}[s.key]??10);
}
export function station(s,spec){
 const [a,b]=s.face.map(p=>project(...p)),l=Math.hypot(b.x-a.x,b.z-a.z);
 const u=(b.x-a.x)/l,v=(b.z-a.z)/l,nx=-v*s.dir,nz=u*s.dir;
 const h=.5;
 const x=a.x+u*l*h,z=a.z+v*l*h;
 const sign=s.key==='V2'?-1:1;
 const heading=Math.atan2(sign*u,-sign*v);
 const point=(gap,t)=>{const p=unproject({x:x+nx*(spec.beam/2+gap)+sign*t*u,z:z+nz*(spec.beam/2+gap)+sign*t*v});return [p.lon,p.lat]};
 const gap=s.key==='R2'?130:s.key[0]==='V'?16:32;
 return {x,z,nx,nz,heading,points:[point(gap,0),point(gap,38)]};
}
export function nagoyaRoute(route,s,spec){
 const points=s.points??station(s,spec).points;
 const [lon,lat]=s.face?at(s.face,.5):points[1];
 const ports=[...route.chart.ports,{name:s.ja,en:s.en,lon,lat,landmark:'label'}];
 return {...route,points,nagoya:s,name:s.ja,en:s.en,chart:{...route.chart,ports,route:points}};
}
