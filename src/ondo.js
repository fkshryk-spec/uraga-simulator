// Local training geometry in the same Lon/Lat plane as west-coast.json.
// Sources and scope of every published dimension: ONDO.md.
import {project} from './coordinates.js';

export const ondoRoute={
  name:'音戸瀬戸 → 呉港沖（北航）',en:'Ondo Seto to Kure · northbound',
  // A visual exercise line, not a ship track. Both entrance marks are to port.
  points:[
    [132.53746,34.18905],[132.53746,34.19165],[132.53746,34.19335],
    [132.53746,34.19491],[132.53780,34.19606],[132.53833,34.19721],
    [132.53888,34.19816],[132.53917,34.19966],[132.53926,34.20204],
    [132.53924,34.20376],[132.53882,34.20530],[132.53751,34.20770],
    [132.53330,34.21183],[132.52800,34.21621],[132.52540,34.22015],
    [132.52558,34.22442],[132.52780,34.22808],[132.53260,34.23192],
    [132.53840,34.23433],[132.54480,34.23630]
  ]
};
export const ondoStarts=[
  ['南口の手前','South approach'],['音戸大橋の手前','Before Ondo Bridge'],['呉港の手前','Kure approach']
];
// The bridge axes follow the RdCL crossing segments in GSI optimal_bvmap-v1.
// Model coordinates are local to the centre of each steel arch.
function arch(name,en,point,theta,clearance,length){
  return {name,en,point,...project(...point),theta,bearing:90-theta*180/Math.PI,clearance,length};
}
export const ondoSpans=[
  arch('音戸大橋','Ondo Bridge',[132.53747,34.19491],-.071,23.5,172),
  arch('第二音戸大橋','Second Ondo Bridge',[132.53888,34.19816],-.247,39,492)
];

// Do not apply the general 10.5 m harbour floor or infer actual depths
// from coarse offshore soundings in the narrow strait. A null design
// depth denotes water outside the two design bands. Never class land here.
const axis=ondoRoute.points.slice(1,10).map(p=>project(...p));
export function ondoReach({lon,lat}){
  return lat>=34.19105&&lat<=34.20332&&lon>=132.5353&&lon<=132.5411;
}
export function ondoBed(p){
  const {x,z}=project(p.lon,p.lat);
  let off=Infinity;
  for(let i=1;i<axis.length;i++){
    const a=axis[i-1],b=axis[i],dx=b.x-a.x,dz=b.z-a.z;
    let t=((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz);
    t=Math.min(1,i===1?t:Math.max(0,t));
    off=Math.min(off,Math.hypot(x-a.x-dx*t,z-a.z-dz*t));
  }
  return off<=30?5:off<=45?3:null;
}
export function ondoInfo(own,tr){
  const span=ondoSpans.find(b=>(own.x-b.x)*Math.sin(b.theta)+(own.z-b.z)*Math.cos(b.theta)>0);
  return span?tr(span.name,span.en)+' · '+tr('桁下表示 ','Posted ')+span.clearance.toFixed(1)+tr(' m　実際の余裕高は未確認',' m · clearance unknown'):
    tr('呉港沖へ　白破線は練習用の参考線','Kure approach · exercise track in white');
}
