// Independent continuous fender faces. Positions and headings are estimates.
// Length/depth references and differences between editions: HOKKAIDO-PORTS.md.
const berths=[
  ["irie4","室蘭港・入江フェリー","Muroran · Irie ferry terminal",140.9764659,42.3268874,270,359.5,8,"ferry","jp-muroran",13000],
  ["irie3","室蘭港・フェリー3号","Muroran · Ferry 3",140.9771419,42.3268398,193,167,7.5,"ferry","jp-muroran",6000],
  ["shukutsu","室蘭港・祝津","Muroran · Shukutsu",140.9442043,42.346857,370,83,10,"cruise230","jp-muroran"],
  ["central","室蘭港・中央旅客","Muroran · Central passenger pier",140.9726572,42.3256817,241,190,9,"cruise230","jp-muroran"],
  ["sakimori","室蘭港・崎守6号","Muroran · Sakimori 6",140.9304285,42.3657104,280,297.6,14,"bulk","jp-muroran"],
  ["irie","室蘭港・入江耐震","Muroran · Irie seismic berth",140.9759939,42.3246426,233,0.6,8,"shortsea","jp-muroran"],
  ["west1","苫小牧港・西港1号","Tomakomai · West 1",141.6324377,42.6369028,238,250.5,8.5,"ferry","jp-tomakomai"],
  ["west2","苫小牧港・西港フェリー","Tomakomai · West Port ferry terminal",141.6352701,42.6374079,238,244,8.5,"ferry","jp-tomakomai"],
  ["west3","苫小牧港・西港3号","Tomakomai · West 3",141.6375446,42.6380551,193,237,7.5,"ferry","jp-tomakomai"],
  ["shubun","苫小牧港・東港フェリー","Tomakomai · East Port ferry terminal",141.8190336,42.6100379,240,34,12,"ferry","jp-tomakomai-east"],
  ["east2","苫小牧港・東港中央2号","Tomakomai · East Central 2",141.78198297,42.60883613,330,16.5,14,"container","jp-tomakomai-east"],
  ["east3","苫小牧港・東港中央3号","Tomakomai · East Central 3",141.78312824,42.61168167,330,16.5,14,"container","jp-tomakomai-east"],
  ["nw1","室蘭港・西1号","Muroran · West 1",140.9647822,42.336183,256,201,7.5,"shortsea","jp-muroran"],
  ["nw2","室蘭港・西2号","Muroran · West 2",140.9674215,42.3341209,200,200.5,9,"shortsea","jp-muroran"],
  ["nw3","室蘭港・西3号","Muroran · West 3",140.9706187,42.3332327,185,200,9,"shortsea","jp-muroran"]
];
// Keep the practice values separate from both the published range and the plan.
export const shukutsu={
  practice:'練習代表値　延長370 m・水深10 m',
  reference:'海保資料（祝津1・2号）　延長370 m・水深10～12.5 m',
  plan:'整備計画　延長410 m・水深11 m（練習では未使用）。現在の供用範囲は未確認。'
};
export const hokkaidoLabels={
  '港内練習・係留面は推定。水路の水深未確認。':'Harbour practice · estimated quay. Channel depths unverified.',
  '係留練習海面':'Berth approaches','岸壁前':'Off the quay','岸壁資料':'Berth reference',
  [shukutsu.practice]:'Practice values · 370 m long, 10 m deep',
  [shukutsu.reference]:'Japan Coast Guard · Shukutsu 1 & 2 · 370 m long, 10–12.5 m deep',
  [shukutsu.plan]:'Plan · 410 m long, 11 m deep (not used in practice). Extent currently in service unverified.',
  '資料水深以下の余裕なし':'No clearance at reference depth',
  '模擬岸壁前から':'Starting beside the model quay',
  '室蘭港・本航路16.5 m':'Muroran main passage 16.5 m',
  '室蘭港・入江フェリー':'Muroran · Irie ferry terminal','苫小牧港・西港フェリー':'Tomakomai · West ferry terminal',
  '苫小牧港・東港フェリー':'Tomakomai · East ferry terminal'
};
const rad=Math.PI/180;
for(const [,name,en] of berths){
  hokkaidoLabels[name]=en;
  hokkaidoLabels[name+' · 岸壁前']=en+' · Alongside';
}
export function registerBerths(routes,ports){
  for(const [code,name,en,lon,lat,width,heading,depth,ship,area,gt] of berths){
    const kind=ship==='cruise230'?'cruise':ship==='ferry'?'ferry':ship==='container'?'container':'cargo';
    const theta=(90-heading)*rad;
    const at=(x,d)=>[lon+(x*Math.cos(theta)-d*Math.sin(theta))/(111195*Math.cos(lat*rad)),lat+(x*Math.sin(theta)+d*Math.cos(theta))/111195];
    const ref={code,area,lon,lat,width,heading,depth,gt,theta};
    const note=code==='shukutsu'?Object.values(shukutsu).join('\n'):
      '岸壁資料 '+width+' m / '+depth+' m'+(gt?' / '+gt+' GT':'')+(code==='irie4'?' · 室蘭港・本航路16.5 m':'');
    let p=ports.find(a=>a.region==='jp'&&a.name===name);
    if(p){
      p.berth=ref;p.note=note+' · '+p.note;
      continue;
    }
    // Local one-berth starts use two points in the swept water strip.
    // The default heading is parallel to the usable face.
    const id='jp-quay-'+code,[x,y]=at(-22,55),[xx,yy]=at(22,55);
    ports.push({name,en,lon:x,lat:y,kind,region:'jp',key:id,coastal:true,berth:ref,note});
    routes.push({id,name:name+' · 岸壁前',en:en+' · Alongside',note:'港内練習・係留面は推定。水路の水深未確認。',
      points:[[x,y,name],[xx,yy,'係留練習海面']],region:'jp',defaultShip:ship,coastal:true,localOnly:true,quay:true});
  }
}
