// Radar-style EBL and VRM, set on the full chart and shown on the small one
// too. A marker with no origin rides on own ship: an EBL keeps its true
// bearing, a VRM its range. A marker with an origin stays on that geographic
// point.
import {formatDistance} from './distance.js';
const RAD=Math.PI/180;
const order=['EBL1','VRM1','EBL2','VRM2'];
// Set 1 and set 2: on the small chart, then in each palette of the full chart.
export const plotInks={mini:['#ff9be0','#aab4ff'],day:['#b14600','#5741c9'],dusk:['#ffcb70','#c3b5ff'],night:['#f3b765','#9d90e6']};
export const plotDashes=[[7,4],[7,3,2,3]];
// Menu rows. A combined row sets the EBL and the VRM of that number together.
export const plotRows={EBL1:['EBL1'],EBL2:['EBL2'],VRM1:['VRM1'],VRM2:['VRM2'],
  'VRM/EBL1':['EBL1','VRM1'],'VRM/EBL2':['EBL2','VRM2']};
const turn=deg=>(deg%360+360)%360;
// World x points east and z points south.
export const bearingTo=(a,b)=>turn(Math.atan2(b.x-a.x,a.z-b.z)/RAD);
export const bearingText=deg=>(Math.round(turn(deg)*10)%3600/10).toFixed(1).padStart(5,'0')+'°T';
// A frame is the projection of one chart draw: the world point (x,z) at
// (ox,oy) in CSS pixels, m pixels per metre, north up. The small chart gives
// own ship, the full chart its centre.
export const chartPoint=(f,x,y)=>({x:f.x+(x-f.ox)/f.m,z:f.z+(y-f.oy)/f.m});
export const screenPoint=(f,p)=>[f.ox+(p.x-f.x)*f.m,f.oy+(p.z-f.z)*f.m];
// A point on top of its origin gives no bearing. A new marker falls back to
// the heading and to a fifth of the chart height.
export function aimMarker(origin,through,own,f){
  const range=Math.hypot(through.x-origin.x,through.z-origin.z);
  return range*f.m<4?{bearing:turn(own.heading/RAD),range:f.h/5/f.m}:{bearing:bearingTo(origin,through),range};
}
export function setMarkers(markers,row,origin,through,own,f){
  const aim=aimMarker(origin??own,through,own,f);
  for(const name of plotRows[row])markers[name]={origin,...aim};
}
// A free marker follows the pointer all the way in to its origin. There the
// range is zero and the bearing stays as it was.
export function trackMarkers(markers,row,through){
  for(const name of plotRows[row]){
    const marker=markers[name],{origin}=marker;
    marker.range=Math.hypot(through.x-origin.x,through.z-origin.z);
    if(marker.range)marker.bearing=bearingTo(origin,through);
  }
}
export function clearMarkers(markers,row){
  for(const name of row?plotRows[row]:order)delete markers[name];
}
export const hasMarkers=(markers,row)=>(row?plotRows[row]:order).some(name=>markers[name]);
// Positions belong to one chart. Another route starts clean, the same route
// keeps what was plotted.
export function routeMarkers(markers,route,next){
  if(route!==next)clearMarkers(markers);
  return next;
}
export function markerRows(markers){
  return order.filter(name=>markers[name]).map(name=>{
    const {origin,bearing,range}=markers[name];
    return {name,text:name+' '+(name[0]==='E'?bearingText(bearing):formatDistance(range))+(origin?' ◇':'')};
  });
}
// Lines and rings over a chart that has just been drawn. The full chart
// passes its own inks and halo and gets heavier strokes.
export function drawMarkers(ctx,f,markers,own){
  if(!hasMarkers(markers))return;
  const {w,h,m,full}=f,inks=f.inks??plotInks.mini,halo=f.halo??'#031e36',size=full?6:4.5,thin=full?2:1.5;
  ctx.save();
  for(const name of order)if(markers[name]){
    const {origin,bearing,range}=markers[name],set=name.at(-1)-1;
    const [x,y]=screenPoint(f,origin??own);
    let seen;
    ctx.beginPath();
    if(name[0]==='E'){
      // Stroke only the part on the chart, clear of own ship's symbol. A
      // distant origin would otherwise lay kilometres of dashes.
      const dx=Math.sin(bearing*RAD),dy=-Math.cos(bearing*RAD);
      let from=origin?0:full?18:13,to=Infinity;
      for(const [p,d,span] of [[x,dx,w],[y,dy,h]]){
        const a=(-9-p)/d,b=(span+9-p)/d;
        from=Math.max(from,Math.min(a,b));to=Math.min(to,Math.max(a,b));
      }
      seen=to>from;
      if(seen){
        ctx.lineDashOffset=from;
        ctx.moveTo(x+dx*from,y+dy*from);ctx.lineTo(x+dx*to,y+dy*to);
      }
    }else{
      // A ring wholly off the chart, or all around it, is left out too.
      const r=range*m;
      seen=r>=Math.hypot(Math.max(0,-x,x-w),Math.max(0,-y,y-h))-9&&r<=Math.hypot(Math.max(x,w-x),Math.max(y,h-y))+9;
      if(seen){ctx.lineDashOffset=0;ctx.arc(x,y,r,0,Math.PI*2);}
    }
    if(seen){
      ctx.setLineDash(plotDashes[set]);
      ctx.lineWidth=full?4:3.4;ctx.strokeStyle=halo;ctx.stroke();
      ctx.lineWidth=thin;ctx.strokeStyle=inks[set];ctx.stroke();
    }
    // The origin is marked wherever it is on the chart, also when its ring
    // passes all around the view.
    if(origin&&x>-size&&x<w+size&&y>-size&&y<h+size){
      ctx.setLineDash([]);ctx.beginPath();
      ctx.moveTo(x,y-size);ctx.lineTo(x+size,y);ctx.lineTo(x,y+size);ctx.lineTo(x-size,y);ctx.closePath();
      ctx.lineWidth=thin;ctx.fillStyle=halo;ctx.strokeStyle=inks[set];ctx.fill();ctx.stroke();
    }
  }
  ctx.restore();
}
