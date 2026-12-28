import {reportSources as refs} from './vts-registry.js';
import {extraClearance} from './extra-clearance.js';
// Physical feasibility only. No ship class, statutory limit or penalty is
// inferred from the chart. All geometry is for the selected exercise track.
import {regions} from './world.js';
import {homeClearance} from './home-clearance.js';
import {australiaCheck} from './australia-port.js';
const ft=.3048;
export const waterDimensions={
  ...homeClearance,...extraClearance,
  honiara:{depth:11,basin:300,note:'ポイントクルーズ沖の回頭水域。岸壁の最大喫水とは別',url:refs.honiaraInfo},
  suva:{depth:20,basin:300,note:'スバ港の回頭水域。岸壁の最大喫水とは別',url:refs.suva},
  kaohsiung:{depth:17,width:183,basin:600,note:'第二港口・航路17.6 m、回頭水域17 m',url:'https://www.twport.com.tw/zh-tw/business/PortInfo?a=512'},
  keelung:{depth:15,width:275.6,basin:650,note:'東西防波堤間と内外航路・回頭池',url:'https://www.twport.com.tw/business/PortInfo?a=311'},
  taichung:{depth:16,width:400,basin:1000,note:'南北主航路・北回頭池',url:'https://www.twport.com.tw/zh-tw/business/PortInfo?a=317'},
  porthedland:{depth:14.9,width:162,note:'港内維持水深・最狭部。高潮利用は含まない',url:'https://www.pilbaraports.com.au/about-pilbara-ports/publications/forms-and-publications/forms-and-publications/handbook/2025/february/port-of-port-hedland-handbook#page=14'},
  chennai:{depth:18.6,note:'内港航路・海図基準面',url:'https://www.chennaiport.gov.in/api/static/default/inner_content/mp2022.pdf#page=29'},
  chaophraya:{depth:8.5,width:150,note:'バンコク港進入水路・直線部。上流や各橋の寸法を含まない',url:'https://www.port.co.th/port/wp-content/uploads/2024/08/ARPAT2021EN-%E0%B8%9A%E0%B8%B5%E0%B8%9A%E0%B8%AD%E0%B8%B1%E0%B8%94_compressed.pdf#page=82'},
  newyork:{depth:53*ft,note:'アンブローズ水路の公称水深。上湾・支線の最浅値は未確認',url:'https://www.nan.usace.army.mil/Media/Fact-Sheets/Fact-Sheet-Article-View/Article/487404/fact-sheet-new-york-and-new-jersey-harbor-ny-nj-arthur-kill-channel-and-kill-va/'},
  losangeles:{depth:53*ft,note:'主航路の公称水深',url:'https://portoflosangeles.org/business/statistics/facts-and-figures'},
  miami:{depth:50*ft,width:500*ft,basin:1500*ft,note:'外航路幅、フィッシャー島・ラマス島回頭池の水深と直径',url:'https://www.saj.usace.army.mil/About/Congressional-Fact-Sheets-2025/Miami-Harbor-FL-O-M/'},
  cairns:{width:90,note:'進入水路。水深9 m＋潮位表の推算値で別途照合',url:'https://www.msq.qld.gov.au/shipping/port-procedures/port-procedures-cairns'}
};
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
export function fitReasons(ship,space,en=false){
  const out=[],m=n=>Number(n.toFixed(3))+' m';
  if(ship.draft>=space.depth)out.push((en?'Draft ':'喫水')+m(ship.draft)+(en?' ≥ water depth ':' ≧ 水深')+m(space.depth));
  if(ship.beam>space.width)out.push((en?'Beam ':'船幅')+m(ship.beam)+(en?' > channel ':' ＞ 水路幅')+m(space.width));
  if(ship.length>space.basin)out.push((en?'Length ':'全長')+m(ship.length)+(en?' > turning diameter ':' ＞ 回頭径')+m(space.basin));
  return out;
}
export const fitLabel=en=>en?'Estimate: entry difficult for this ship':'推定：この船型は入港困難';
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
  const depthAdvisory=id==='oarai'&&ship.appearance==='mikasa'&&
    reasons.length===1&&ship.draft>=space.depth;
  const blocked=!!((reasons.length&&!depthAdvisory)||aus?.blocked);
  const note=depthAdvisory?(en?'Historical exercise only · depth warning':'歴史演習に限り出航可・水深に注意'):'';
  const notes=[blocked?fitLabel(en):note,...reasons,aus?.message];
  if(reasons.length&&space.depth<=ship.draft)notes.push(en?'Reference depth, no tidal allowance':'公表水深基準・潮位補正なし');
  if(reasons.length&&(!source?.basin&&ship.length>geom.basin||!source?.width&&ship.beam>geom.width))
    notes.push(en?'Model coast and terminal area':'収録海岸線・終点付近から推定');
  return {blocked,message:notes.filter(Boolean).join(' · '),space,geom,source};
}

