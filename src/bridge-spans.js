// Physical crossings in the same metre planes as the rendered scenery.
// Dimensions in *clearances.js are published values. A mesh bound is only
// used to avoid clipping the scenery and is never reported as a clearance.
import {project} from './coordinates.js';
import {bayBridges,aquaAxis,approaches} from './bay-landmarks-data.js';
import {yuri,rinkai} from './ariake-lines.js';
import {yurikamome} from './yurikamome-track.js';
import {yuriHeight} from './yurikamome.js';
import {westBridges} from './west-routes.js';
import {ondoSpans} from './ondo.js';
import {nagoyaBridges} from './nagoya-bridge.js';
import {crossings} from './nagoya-decks.js';
import {jpClearances} from './jp-clearances.js';
import {worldClearances} from './world-clearances.js';
import {quayPoint,roadBridge} from './tatsumi.js';

const rad=Math.PI/180;
const english=['Yokohama Bay Bridge','Tsurumi Tsubasa','Rainbow Bridge','Tokyo Gate Bridge'];
function deck(name,en,point,bearing,length,width,data,extra={}){
  const a=bearing*rad;
  return {name,en,x:point.x,z:point.z,u:Math.sin(a),v:-Math.cos(a),
    half:length/2,edge:width/2,data,...extra};
}
function linear(name,en,line,width,output,rail=false){
  for(let i=1;i<line.length;i++){
    const a=project(...line[i-1]),b=project(...line[i]);
    const bearing=Math.atan2(b.x-a.x,a.z-b.z)/rad;
    const center={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
    // Use only scenery geometry on ramps, never the main span's clearance.
    const data=name==='東京湾アクアブリッジ'||rail?jpClearances[name]:null;
    const bottom=rail?line[i][2]:line[i][2]-2.2;
    output.push(deck(name,en,center,bearing,Math.hypot(b.x-a.x,b.z-a.z),width,data,
      {meshStart:rail?line[i-1][2]:line[i-1][2]-2.2,meshEnd:bottom,segment:i-1}));
  }
}
function japan(){
  const spans=[];
  for(const [model,lon,lat,yaw,length] of crossings){
    const nagoya=model.toLowerCase(),b=nagoyaBridges[nagoya];
    spans.push(deck(b.name,b.en,project(lon,lat),90-yaw,length,b.width,b,{nagoya}));
  }
  for(let i=1;i<roadBridge.length;i++){
    const a=quayPoint(roadBridge[i-1][0],-roadBridge[i-1][1]),b=quayPoint(roadBridge[i][0],-roadBridge[i][1]);
    spans.push(deck('新末広橋','Shin-Suehiro Bridge',{x:(a.x+b.x)/2,z:(a.z+b.z)/2},
      Math.atan2(b.x-a.x,a.z-b.z)/rad,Math.hypot(b.x-a.x,b.z-a.z),18,jpClearances['新末広橋'],
      {meshStart:roadBridge[i-1][2],meshEnd:roadBridge[i][2],segment:i-1}));
  }
  for(const [i,[name,kind,lon,lat,angle,length]] of bayBridges.entries()){
    spans.push(deck(name,english[i],project(lon,lat),90+angle,kind==='truss'?760:length,kind==='centre'?38:32,jpClearances[name]));
    for(const axis of approaches[kind])linear(name,english[i],axis,kind==='truss'?24:28,spans);
  }
  linear('東京湾アクアブリッジ','Tokyo Bay Aqua-Line',aquaAxis,24,spans);
  let last,distance=0;
  const rail=yurikamome.map(([lon,lat])=>{
    const p=project(lon,lat);
    if(last)distance+=Math.hypot(p.x-last.x,p.z-last.z);
    last=p;
    return [lon,lat,yuriHeight(distance)-2.04];
  });
  // Keep the Shibaura loop. The short, straight approach at the quay
  // (nodes 75–78) fits inside one 14 m deck. Nodes 122–127 share the
  // Rainbow Bridge deck, whose published bands take precedence there.
  for(const section of [rail.slice(0,76).concat(rail.slice(78,123)),rail.slice(127)])
    linear('ゆりかもめ高架橋','Yurikamome',section,14,spans,true);
  linear('りんかい線高架橋','Rinkai Line',rinkai.map(([lon,lat])=>[lon,lat,10.96]),14,spans,true);
  const p=project(139.78547,35.62706);
  const a=project(...yuri[17]),b=project(...yuri[18]),yaw=Math.atan2(b.x-a.x,a.z-b.z);
  spans.push(deck('あけみ橋','Akemi Bridge',{x:p.x-10*Math.cos(yaw),z:p.z-10*Math.sin(yaw)},
    yaw/rad,247,24,jpClearances['あけみ橋'],{meshStart:7.2,meshEnd:7.2}));
  for(const b of westBridges)spans.push(deck(b.name,b.en,project(...b.point),b.bearing,b.length,32,jpClearances[b.name]));
  for(const [i,b] of ondoSpans.entries()){
    spans.push(deck(b.name,b.en,b,b.bearing,b.length,i?27:9,jpClearances[b.name],{ondo:true}));
  }
  // Exercise boundary, not a restriction on real vessels. Both directions
  // are covered even on voyages which did not start at Ondo.
  for(const [i,point] of [[0,[132.53746,34.19105]],[1,[132.53926,34.20332]]]){
    const b=ondoSpans[i];
    spans.push(deck(b.name,b.en,project(...point),90,520,0,jpClearances[b.name],{entry:i,ondo:true}));
  }
  return spans;
}
export const japanSpans=japan();
export function chartSpans(chart){
  const list=[];
  for(const b of chart?.bridges??[]){
    const p=(chart.toLocal??project)(b.lon,b.lat),data=worldClearances[b.name];
    if(b.kind==='pontoon'||b.kind==='swing'){
      // Both leaves are permanently open, pointing along the banks.
      const rail=b.kind==='swing',a=b.heading*rad;
      for(const s of [-1,1]){
        const q={x:p.x+s*b.span/2*Math.sin(a),z:p.z-s*b.span/2*Math.cos(a)};
        list.push(deck(b.name,b.en,q,b.heading+90,rail?316:118,rail?16:11,data,{leaf:true}));
      }
      continue;
    }
    const length=b.length??b.span*(b.structure==='arch'?2.3:b.structure==='suspension'?2:1.9);
    const width=b.structure==='arch'?25:b.structure==='suspension'?32:17;
    list.push(deck(b.name,b.en,p,b.heading,length,width,data,{meshStart:b.height,meshEnd:b.height}));
  }
  return list;
}

// Cache by the actual route (including its projection). Do not load any
// other chart just to check the vessel's present position.
const cache=new WeakMap(),size=2048;
const cell=(x,z)=>Math.floor(x/size)*100000+Math.floor(z/size);
function index(spans){
  const grid=new Map();
  for(const b of spans){
    const dx=Math.abs(b.u)*b.half+1400,dz=Math.abs(b.v)*b.half+1400;
    for(let x=Math.floor((b.x-dx)/size);x<=Math.floor((b.x+dx)/size);x++){
      for(let z=Math.floor((b.z-dz)/size);z<=Math.floor((b.z+dz)/size);z++){
        const k=x*100000+z;
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(b);
      }
    }
  }
  return {grid,spans};
}
const domestic=index(japanSpans);
export function nearbySpans(sim,boat,far=false){
  let area=domestic;
  const route=sim.west?.route;
  if(route){
    area=cache.get(route);
    if(!area){
      const chart=route.chart;
      area=chart?.bridges?.length?index(chartSpans(chart)):domestic;
      cache.set(route,area);
    }
  }
  return far?area.spans:area.grid.get(cell(boat.x,boat.z));
}
