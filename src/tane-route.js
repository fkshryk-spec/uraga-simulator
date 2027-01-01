// Estimated simulator tracks, not navigational instructions. See TANE-PORTS.md.
// A/B are edges of the existing game coast. Keep this small catalogue independent
// of the full island data pack so opening the map does not load the terrain.
export const taneBerths={
  south:{key:'kagoshimaSouth',name:'鹿児島本港南埠頭',en:'Kagoshima South Pier',
    a:[130.563931,31.589517],b:[130.564062,31.587422]},
  nishi:{key:'nishinoomote',name:'種子島・西之表港',en:'Nishinoomote, Tanegashima',
    a:[130.992108,30.734581],b:[130.989353,30.736635]},
  miya:{key:'miyanouraYaku',name:'屋久島・宮之浦港',en:'Miyanoura, Yakushima',
    a:[130.57429,30.431641],b:[130.571438,30.43232]},
  anbo:{key:'anbo',name:'屋久島・安房港',en:'Anbo, Yakushima',
    a:[130.662295,30.31748],b:[130.659154,30.316971]},
  shin:{key:'kagoshima',name:'鹿児島新港',en:'Kagoshima New Port',
    a:[130.566609,31.579687],b:[130.568218,31.580674]},
  freight:{key:'nishiFreight',name:'西之表港・貨物岸壁',en:'Nishinoomote freight quay',
    a:[130.989353,30.736635],b:[130.989137,30.738539]}
};
const marker=({key,name,en,a,b})=>({key,name,en,lon:(a[0]+b[0])/2,lat:(a[1]+b[1])/2,landmark:'label',taneQuay:[a,b]});
export const taneMarkers=['south','nishi','miya','anbo'].map((k,i)=>({...marker(taneBerths[k]),part:i?212+i:210}));
// Forward and reverse voyages have distinct near-port entry points.
const pairs=[['south','nishi'],['south','miya'],['south','anbo'],['shin','freight']];
const stages=new Map();
export const taneStarts={};
for(const [i,pair] of pairs.entries()){
  for(const reverse of [false,true]){
    const part=i===3?(reverse?223:222):210+i+(reverse?3:0);
    const approach=part+(i===3?2:6),keys=reverse?[pair[1],pair[0]]:pair;
    const [a,b]=keys.map(k=>taneBerths[k]);
    const ship=i===3?'cargoFerry121':'jetfoil30',stage={keys,reverse,ship,approach};
    stages.set(part,stage);
    stages.set(approach,stage);
    const label=i===3?'貨物':'高速船',en=i===3?'Freight':'Hydrofoil';
    taneStarts[part]=[label+'　'+a.name+' → '+b.name,en+' · '+a.en+' → '+b.en];
    taneStarts[approach]=[label+'　'+b.name+'入港（'+a.name+'発）',en+' · '+b.en+' approach from '+a.en];
  }
}
export const isTane=(id,part)=>id==='ryukyu'&&stages.has(part);
export const taneShip=part=>stages.get(part)?.ship;
export const taneApproach=part=>stages.get(part)?.approach;
export const tanePort=(part,end=false)=>taneBerths[stages.get(part)?.keys[end?1:0]];
export function fitsTane(ship,part){
  if(!ship||!stages.has(part))return false;
  return ship.appearance===taneShip(part)||!!ship.patrol;
}
// Bay guides share the original Kagoshima New Port departure at 055 degrees.
const shinko=[[130.566888,31.580784],[130.56986,31.58257],[130.5711,31.58277],[130.57253,31.5826],
  [130.57432,31.581972],[130.57551,31.58074]];
const south=[[130.56435,31.58856],[130.56427,31.5898],[130.56455,31.59038],[130.5657,31.59062],
  [130.5673,31.59029],[130.5688,31.5889],[130.5700,31.5871],[130.57065,31.5852],[130.57115,31.58448],
  [130.57220,31.5842],[130.5745,31.5836],[130.5771,31.5802]];
const bay=[[130.582475,31.571502],[130.587397,31.553919],[130.605838,31.467015],[130.617112,31.431053],
  [130.627623,31.408198],[130.65409,31.360816],[130.713442,31.273982],[130.71804,31.257427],
  [130.718252,31.24063],[130.716482,31.228717],[130.709421,31.20892],[130.697093,31.186759],
  [130.68149,31.165735],[130.616607,31.091529],[130.600081,31.068422],[130.587507,31.043647]];
// North basin. The old approach crossed the detached northern breakwater.
const nishi=[[130.626,30.98],[130.76,30.901],[130.92,30.8],[130.967,30.762],[130.9836,30.751],
  [130.9839,30.7446],[130.9839,30.7427],[130.9840,30.74045]];
const island={
  nishi:[...nishi,[130.9868,30.7383],[130.9873,30.73655],[130.98822,30.73551],[130.98939,30.7352],[130.99047,30.73529]],
  freight:[...nishi.slice(0,4),[130.986,30.751],[130.98795,30.7446],[130.9882,30.7427],
    [130.98825,30.7404],[130.98842,30.73955],[130.988695,30.7386],[130.9888,30.73759]],
  miya:[[130.606,30.893],[130.602,30.60],[130.598,30.464],[130.593,30.443],[130.584,30.434],
    [130.5795,30.4314],[130.577,30.43098],[130.5756,30.43094],[130.57425,30.43129],[130.57279,30.43165]],
  anbo:[[130.626,30.98],[130.757,30.835],[130.762,30.508],[130.723,30.377],[130.686,30.326],
    [130.673,30.3176],[130.6667,30.31646],[130.6637,30.31636],[130.6625,30.3166],[130.6615,30.31694],[130.66078,30.31692]]
};
export function taneTrack(part){
  const st=stages.get(part);
  if(!st)return [];
  const dest=st.keys[st.reverse?0:1];
  const line=[...(dest==='freight'?shinko:south),...bay,...island[dest]];
  // Finish closer to the freight berth on the return. Preserve the established
  // 055° offshore departure on the outbound trip.
  if(dest==='freight'&&st.reverse)line[0]=[130.56717,31.58047];
  if(st.reverse)line.reverse();
  return part===st.approach?line.slice(-4):line;
}
export function taneCrossing(route,part){
  const points=taneTrack(part),ports=stages.get(part).keys.map(k=>marker(taneBerths[k]));
  const [name,en]=taneStarts[part];
  // The existing New Port marker also locates its detailed GLB.
  const chart={...route.chart,route:points,starts:{[part]:0},stops:[0,points.length-1],
    ports:[...ports.map(p=>p.key==='kagoshima'?{...route.chart.ports.find(q=>q.key===p.key),en:p.en}:p),
      ...route.chart.ports.filter(p=>!ports.some(q=>p.key===q.key))]};
  return {...route,chart,tane:part,name,en};
}
