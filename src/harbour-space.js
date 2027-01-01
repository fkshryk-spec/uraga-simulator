import {fitLabel,fitReasons,waterDimensions} from './harbour-dimensions.js';
export {fitLabel,fitReasons,waterDimensions};
// Physical feasibility only. No ship class, statutory limit or penalty is
// inferred from the chart. All geometry is for the selected exercise track.
import {regions} from './world.js';
import {australiaCheck} from './australia-port.js';
const cache=new WeakMap();
// Measure the gap between banks across the reference track, not twice
// the distance to the closest quay (a track can be deliberately off centre).
export function chartSpace(route,polygons){
  if(!route?.length||!polygons?.length)return {};
  const hit=cache.get(route);
  if(hit?.polygons===polygons)return hit.result;
  const [x0,y0]=route.at(-1),kx=111320*Math.cos(y0*Math.PI/180);
  const xy=([x,y])=>[(x-x0)*kx,(y-y0)*111130];
  const edges=[],near=[];
  for(const ring of polygons){
    if(ring.length<3)continue;
    let [a,b]=xy(ring.at(-1));
    for(const pt of ring){
      const [c,d]=xy(pt),u=c-a,v=d-b,l=u*u+v*v;
      if(l>0){
        const e={a,b,u,v,l,left:Math.min(a,c),right:Math.max(a,c),bottom:Math.min(b,d),top:Math.max(b,d)};
        edges.push(e);
        if(e.left<900&&e.right> -900&&e.bottom<900&&e.top> -900)near.push(e);
      }
      a=c;b=d;
    }
  }
  const path=route.map(xy);
  let width=Infinity;
  for(let i=1;i<path.length;i++){
    const [ax,ay]=path[i-1],[bx,by]=path[i],len=Math.hypot(bx-ax,by-ay);
    if(!len)continue;
    const nx=(ay-by)/len,ny=(bx-ax)/len,n=Math.ceil(len/30);
    const left=Math.min(ax,bx)-450,right=Math.max(ax,bx)+450,lo=Math.min(ay,by)-450,hi=Math.max(ay,by)+450;
    const local=edges.filter(e=>e.left<right&&e.right>left&&e.bottom<hi&&e.top>lo);
    for(let j=0;j<n;j++){
      const x=ax+(bx-ax)*(j+.5)/n,y=ay+(by-ay)*(j+.5)/n;
      let r=Infinity,l=Infinity;
      for(const {a,b,u,v} of local){
        const det=nx*v-ny*u;
        if(!det)continue;
        const t=((a-x)*ny-(b-y)*nx)/det;
        if(t<0||t>=1)continue;
        const s=((a-x)*v-(b-y)*u)/det;
        if(s<0)l=Math.min(l,-s);else r=Math.min(r,s);
      }
      if(l<=450&&r<=450)width=Math.min(width,l+r);
    }
  }
  // Largest possible in-place swing near the reference destination.
  // Do not mistake a solid pier for room to swing. A cell half-diagonal
  // covers gaps between sample points. Open water needs no diameter cap.
  let radius=0;
  outer:for(let y=-500;y<=500;y+=20){
    const cuts=edges.filter(e=>e.bottom<=y&&e.top>y)
      .map(e=>e.a+e.u*(y-e.b)/e.v).sort((a,b)=>a-b);
    let i=0;
    for(let x=-500;x<=500;x+=20){
      while(i<cuts.length&&cuts[i]<x)i++;
      if(i%2)continue;
      let best=Infinity;
      for(const {a,b,u,v,l} of near){
        const t=Math.max(0,Math.min(1,((x-a)*u+(y-b)*v)/l));
        best=Math.min(best,(x-a-t*u)**2+(y-b-t*v)**2);
        if(best<=radius*radius)break;
      }
      radius=Math.max(radius,Math.sqrt(best));
      if(radius>=250)break outer;
    }
  }
  const result={};
  if(Number.isFinite(width))result.width=Math.ceil(width);
  if(radius>0&&radius<235)result.basin=Math.ceil(2*radius+Math.SQRT2*20);
  cache.set(route,{polygons,result});
  return result;
}
export function entryEstimate(id,ship,chart,part=0,epoch=Date.now(),en=false){
  const none={blocked:false,message:''};
  if(!ship||(!regions[id]?.port&&id!=='chaophraya')||id==='singaporeStrait')return none;
  const alt=id==='newyork'&&[9,10].includes(part)?0:id==='djibouti'?({11:0,12:0,13:1,14:1})[part]:undefined;
  const path=chart?.extraRoutes?.[alt]?.route??chart?.route;
  const geom=chartSpace(path,chart?.polygons);
  const source=waterDimensions[id];
  const space={...geom,...source};
  // The published width is preferable to simplified coast geometry.
  const reasons=fitReasons(ship,space,en);
  const aus=['darwin','cairns'].includes(id)?australiaCheck(id,ship,epoch,en):null;
  // One historical exercise may proceed on a depth warning alone.
  // Keep chart dimensions and all other clearance checks intact.
  const depthAdvisory=id==='oarai'&&ship.appearance==='historic132'&&
    reasons.length===1&&ship.draft>=space.depth;
  const blocked=!!((reasons.length&&!depthAdvisory)||aus?.blocked);
  const note=depthAdvisory?(en?'Historical exercise only · depth warning':'歴史演習に限り出航可・水深に注意'):'';
  const notes=[blocked?fitLabel(en):note,...reasons,aus?.message];
  if(reasons.length&&space.depth<=ship.draft)notes.push(en?'Reference depth, no tidal allowance':'公表水深基準・潮位補正なし');
  if(reasons.length&&(!source?.basin&&ship.length>geom.basin||!source?.width&&ship.beam>geom.width))
    notes.push(en?'Model coast and terminal area':'収録海岸線・終点付近から推定');
  return {blocked,message:notes.filter(Boolean).join(' · '),space,geom,source};
}

