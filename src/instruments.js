import {drawFlights} from './air-chart.js';
import {whistleRange,rangeAtAngle,soundSpeed} from './whistle.js';
import {drawHarbor,harborLights} from './port-marks.js';
import {harumiPath,courseGuide} from './passage.js';
import {courseLabels} from './course-chart.js';
import {PLACES,clamp,RAD} from './simulation.js';

import {routes,centre,entrance,eLine,yokosukaLine,westExit,firstFort,offersWestExit} from './zones.js';
import {bayMarks} from './bay-aids.js';
import {westChart} from './west-chart.js';
import {lightLabels} from './light-chart.js';
import {perimeter} from './limits.js';
import {depthChart,shoalOverlay} from './depth-chart.js';
import {ferryPath} from './scheduled.js';
import {chartTracks} from './track-paths.js';
import {distanceScale} from './distance.js';

function setup(canvas){
  const ctx=canvas.getContext('2d'), w=canvas.clientWidth,h=canvas.clientHeight,d=Math.min(devicePixelRatio,2);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)) {
    canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
  }
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  return [ctx,w,h];
}
export function compass(canvas,deg) {
  const [ctx,w,h]=setup(canvas);
  const names=['N','NE','E','SE','S','SW','W','NW'];
  const k=w/100;
  ctx.save();
  ctx.lineWidth=1.3;
  ctx.textAlign='center';
  for(let n=Math.ceil((deg-50)/5)*5;n<=deg+50;n+=5) {
    const x=w/2+(n-deg)*k,angle=(n+360)%360;
    if(Math.abs(x-w/2)<34) continue;
    ctx.globalAlpha=clamp((w/2-Math.abs(x-w/2))/42,.09,1);
    ctx.strokeStyle='rgba(241,250,255,.91)';
    ctx.beginPath();ctx.moveTo(x,h-7);ctx.lineTo(x,h-(n%15===0?18:12));ctx.stroke();
    if(n%15===0) {
      const cardinal=angle%45===0;
      ctx.font=cardinal?'bold 13px "Times New Roman","Yu Mincho",serif':'12px "Times New Roman","Yu Mincho",serif';
      ctx.fillStyle=cardinal?'#a0ffea':'white';
      ctx.fillText(cardinal?names[angle/45]:String(angle).padStart(3,'0'),x,h-24);
    }
  }
  ctx.restore();
}

// The mini-map and full-screen fallback can share the static coastline.
const chartLayers=new WeakMap();
function coastlineLayer(geo){
  if(chartLayers.has(geo))return chartLayers.get(geo);
  // Rasterise once at high resolution for the full-area display, project
  // detailed outlines from the same geometry when zoomed in.
  const path=new Path2D();
  for(const poly of geo.polygons){
    path.moveTo(...poly[0]);for(let i=1;i<poly.length;i++) path.lineTo(...poly[i]);path.closePath();
  }
  const cache=document.createElement('canvas');
  const [west,north,east,south]=geo.bounds;
  cache.width=2048;cache.height=Math.round(2048*(south-north)/(east-west));
  const layer=cache.getContext('2d');
  layer.scale(cache.width/(east-west),cache.height/(south-north));
  layer.translate(-west,-north);
  layer.fillStyle='#385d61'; layer.fill(path);
  layer.lineWidth=28;layer.strokeStyle='#8db7a5';layer.stroke(path);
  const result={path,cache};
  chartLayers.set(geo,result);
  return result;
}

export function makeChart(canvas,geo,overlay){
  const aids=[...bayMarks,...harborLights.map(m=>({...m,type:'lighthouse',towerHeight:m.height,
    focusHeight:m.focal,light:{rangeNm:m.range},source:'海上保安庁・灯台表 '+m.number}))];
  const {cache,path}=coastlineLayer(geo);
  const [west,north,east,south]=geo.bounds;
  let zoom=0;
  function draw(sim,en){
    const [ctx,w,h]=setup(canvas);
    if(!w||!h) return;
    // EBL and VRM go over either chart, in the projection it has just used.
    const plot=view=>overlay?.(ctx,{w,h,...view,x:sim.own.x,z:sim.own.z},sim);
    if(sim.west)return plot(westChart(ctx,w,h,sim,en,zoom));
    const {own}=sim,guide=courseGuide(sim),occupied=[];
    const cx=w*.53,cy=h*.512;
    const m=h/(16100/Math.pow(2,zoom));
    const X=x=>cx+(x-own.x)*m,Z=z=>cy+(z-own.z)*m;
    ctx.fillStyle='#0a283d';ctx.fillRect(0,0,w,h);
    if(zoom<2) ctx.drawImage(cache,X(west),Z(north),(east-west)*m,(south-north)*m);
    else {
      ctx.save();ctx.translate(X(0),Z(0));ctx.scale(m,m);
      ctx.fillStyle='#385d61';ctx.fill(path);
      ctx.lineWidth=1/m;ctx.strokeStyle='#8db7a5';ctx.stroke(path);
      ctx.restore();
    }
    depthChart(ctx,sim,w,h,m,X,Z,en);
    perimeter(ctx,w,h,geo.bounds,sim.coast.closed,X,Z,en);
    ctx.save();
    function line(points,color,fill,dash=[]){
      ctx.setLineDash(dash);ctx.beginPath();
      for(const p of points)ctx.lineTo(X(p.x),Z(p.z));
      if(fill){ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
      ctx.strokeStyle=color;ctx.stroke();
    }
    drawHarbor(ctx,sim,m,X,Z,en,line);
    ctx.lineWidth=1.6;
    for(const r of routes)line(r.ring,'#ff796b','#ea68442f');
    ctx.lineWidth=1;
    for(const path of [centre,entrance]){
      line(path,'#fffde9');line(path,'#ff4846',null,[5,5]);
    }
    line(eLine,'#67ffef',null,[6,3]);
    // Preserve surveyed dividers in red/white. The exercise track can
    // diverge slightly from them to keep a whole-degree reference.
    if(guide&&(guide.supplementary||guide.axis))
      line(guide.path,'#8ff3e1',null,[5,4]);
    else if(sim.mode==='harumiRun'){
      const track=guide?.path??harumiPath;
      line(track,'#ffffff',null,[7,4]);
      shoalOverlay(ctx,track,own.spec,w,h,X,Z,en);
    }
    if(sim.airChart)drawFlights(ctx,sim,p=>X(p.x),p=>Z(p.z));
    if(sim.traffic.some(t=>t.line))line(ferryPath,'#ffdb96',null,[2,4]);
    for(const t of sim.traffic)if(t.spec.model==='jetfoil')line(t.line,'#a8c6ff',null,[2,4]);
    if(offersWestExit(sim.mode)){
      ctx.lineWidth=2.8;line(westExit,'#3bffa8');
      ctx.lineWidth=1.8;line(yokosukaLine,'#ffdf57');
      ctx.lineWidth=1;line([yokosukaLine[1],firstFort],'#ffdf57',null,[3,3]);
      ctx.font='bold 11px "Times New Roman","Yu Mincho",serif';ctx.fillStyle='#ffea8a';
      ctx.fillText('235°',X(yokosukaLine[1].x)+5,Z(yokosukaLine[1].z)-4);
      occupied.push({tx:X(yokosukaLine[1].x)+17,ty:Z(yokosukaLine[1].z)-8,half:14});
    }
    chartTracks(ctx,sim,p=>X(p.x),p=>Z(p.z),w,h);
    // Ground track is sampled after current and lateral drift, unlike the
    // yellow heading line. Keep the newest segment attached to the ship.
    ctx.setLineDash([]);ctx.lineJoin='round';ctx.beginPath();
    for(const p of sim.trail)ctx.lineTo(X(p.x),Z(p.z));
    ctx.lineTo(cx,cy);
    ctx.strokeStyle='#031e36';ctx.lineWidth=3.6;ctx.stroke();
    ctx.strokeStyle='#78ffce';ctx.lineWidth=1.9;ctx.stroke();
    ctx.restore();
    ctx.strokeStyle='#b0edeb23';ctx.lineWidth=.65;
    ctx.beginPath();
    const step=2500*m/Math.pow(2,zoom);
    for(let i=(cx-own.x*m)%step;i<w;i+=step){ctx.moveTo(i,0);ctx.lineTo(i,h);}
    for(let i=(cy-own.z*m)%step;i<h;i+=step){ctx.moveTo(0,i);ctx.lineTo(w,i);}
    ctx.stroke();
    ctx.save();ctx.translate(cx,cy);
    ctx.strokeStyle='#a7efea54';ctx.setLineDash([3,4]);ctx.lineWidth=.8;
    for(const r of [.195,.39]) {ctx.beginPath();ctx.arc(0,0,h*r,0,Math.PI*2);ctx.stroke();}
    ctx.rotate(own.heading);ctx.strokeStyle='#ffdf80';ctx.lineWidth=1.15;
    ctx.beginPath();ctx.moveTo(0,-9);ctx.lineTo(0,-h*.45);ctx.stroke();ctx.restore();
    if(sim.cog!==null){
      ctx.save();ctx.translate(cx,cy);ctx.rotate(sim.cog*Math.PI/180);
      ctx.strokeStyle='#75e2ff';ctx.lineWidth=1.7;ctx.setLineDash([6,3]);
      ctx.beginPath();ctx.moveTo(0,-10);ctx.lineTo(0,-h*.28);ctx.stroke();
      ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(-3,5-h*.28);
      ctx.lineTo(0,-h*.28);ctx.lineTo(3,5-h*.28);ctx.stroke();ctx.restore();
    }
    if(sim.signal&&(performance.now()-sim.signal.start)/1000>whistleRange(sim.signal)/soundSpeed+sim.signal.duration)sim.signal=null;
    if(sim.signal){
      const s=sim.signal,age=(performance.now()-s.start)/1000;
      const front=Math.max(0,age)*soundSpeed;
      ctx.save();ctx.translate(X(s.x),Z(s.z));ctx.rotate(s.heading);
      ctx.beginPath();
      for(let i=0;i<=96;i++){
        const a=i*Math.PI/48,r=rangeAtAngle(s,a)*m;
        ctx.lineTo(r*Math.sin(a),-r*Math.cos(a));
      }
      ctx.closePath();
      ctx.strokeStyle='#95edff';ctx.lineWidth=1;ctx.setLineDash([4,3]);ctx.stroke();
      ctx.clip();ctx.setLineDash([]);
      ctx.fillStyle='#99efff21';ctx.strokeStyle='#e5ffff';ctx.lineWidth=1.5;
      ctx.beginPath();ctx.arc(0,0,front*m,0,Math.PI*2);ctx.fill();ctx.stroke();
      ctx.restore();
    }
    function arrow(ship,size,fill,outline) {
      const x=X(ship.x),y=Z(ship.z);
      if(x<0||y<0||x>w||y>h) return;
      ctx.save();ctx.translate(x,y);ctx.rotate(ship.heading);
      ctx.lineWidth=size>6?1.6:.75;
      ctx.fillStyle=fill;ctx.strokeStyle=outline;
      ctx.beginPath();
      ctx.moveTo(0,-size);ctx.lineTo(size*.62,size*.77);ctx.lineTo(0,size*.48);ctx.lineTo(-size*.62,size*.77);
      ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }
    for(const ship of sim.traffic) {
      if(!ship.active) continue;
      if(ship.speed*(ship.giveWayFactor??1)>.12) arrow(ship,ship.line?6:4.8,ship.line?(ship.spec.model==='ferry'?'#ffcc80':'#aacaFF'):'#70e5db','#113e48');
      else {ctx.fillStyle='#aac1ba';ctx.fillRect(X(ship.x)-1.4,Z(ship.z)-1.4,2.8,2.8);}
    }
    ctx.font='bold 10px "Times New Roman","Yu Mincho",serif';ctx.textAlign='left';
    for(const p of bayMarks){
      const x=X(p.x),y=Z(p.z);
      if(x<0||x>w||y<0||y>h)continue;
      ctx.save();ctx.translate(x,y);
      const virtual=p.type==='virtual';
      const color=({red:'#ff6753',green:'#3aff92',striped:'#fff6e8',white:'#fffcc5',yellow:'#ffdb8d'})[p.color];
      ctx.strokeStyle=virtual?color:'#061829';ctx.lineWidth=1.1;ctx.fillStyle=color;
      if(virtual){
        ctx.rotate(Math.PI/4);ctx.strokeRect(-3,-3,6,6);ctx.rotate(-Math.PI/4);
        ctx.fillText('V'+p.ais.at(-1),6,3);
        occupied.push({tx:x+12,ty:y,half:8});
      }else{
        ctx.beginPath();ctx.arc(0,0,p.type==='lighthouse'?3.5:2.5,0,Math.PI*2);ctx.fill();ctx.stroke();
        if(p.color==='striped'){ctx.fillStyle='#ee4336';ctx.fillRect(-.8,-2,1.6,4);}
        if(!p.bayAid && offersWestExit(sim.mode) && /航路(中央)?第[457]号灯浮標/.test(p.name)){
          const lateral=p.color==='green';
          ctx.textAlign=lateral?'right':'left';
          ctx.strokeStyle='#0a233f';ctx.lineWidth=2.5;
          const label=(lateral?'':p.color==='striped'?'C':'R')+p.name.match(/第(\d+)号/)[1];
          const ox=lateral?-6:6;ctx.fillStyle=color;ctx.strokeText(label,ox,4);ctx.fillText(label,ox,4);
          occupied.push({tx:x+ox*2,ty:y,half:8});
        }else if(zoom>=2&&p.type!=='lighthouse')ctx.fillText(p.name.match(/第(\d+)号/)?.[1]||'',5,-3);
      }
      ctx.restore();
    }
    for(let i=0;i<=4;i++){
      const a=entrance[0],b=entrance[1],u=(i+.5)/5;
      const x=X(a.x+(b.x-a.x)*u),y=Z(a.z+(b.z-a.z)*u);
      if(y<19||y>h-9||Math.hypot(cx-x,cy-y)<30)continue;
      for(const side of [-1,1]){
        ctx.save();ctx.translate(x+side*14,y);
        ctx.rotate(Math.atan2(b.x-a.x,a.z-b.z)+(side<0?Math.PI:0));
        ctx.strokeStyle='#fff4c2';ctx.lineWidth=1.3;ctx.beginPath();ctx.moveTo(-3,2);ctx.lineTo(0,-3);ctx.lineTo(3,2);ctx.stroke();ctx.restore();
      }
    }
    ctx.fillStyle='#7dffeb';
    if(own.z>2300){
      const x=own.x-2300/Math.pow(2,zoom);
      const [a,b]=eLine;
      ctx.fillText('E',X(x),Z(a.z+(x-a.x)*(b.z-a.z)/(b.x-a.x))-4);
    }
    ctx.textAlign='right';ctx.font='bold 11px "Times New Roman","Yu Mincho",serif';
    ctx.fillStyle='#f1f8f8';ctx.strokeStyle='#112e33aa';ctx.lineWidth=3;
    for(const p of PLACES) {
      const x=X(p.x)-4,y=Z(p.z)+3;
      if(x<0||x>w+45||y<1||y>h-8) continue;
      const label=en?p.en:p.ja;const py=Math.max(y,14);
      const half=ctx.measureText(label).width/2,px=Math.max(2*half+4,x);
      occupied.push({tx:px-half,ty:py-4,half});
      ctx.strokeText(label,px,py);ctx.fillText(label,px,py);
    }
    const x=p=>X(p.x),y=p=>Z(p.z);
    courseLabels(ctx,sim,guide,{w,h,x,y,marks:aids,occupied,full:canvas.id==='chartBackup'});
    lightLabels(ctx,aids,w,h,m,x,y,en,false,occupied);
    ctx.fillStyle='#ffe99a30';ctx.beginPath();ctx.arc(cx,cy,12,0,Math.PI*2);ctx.fill();
    arrow(own,9,'#ffe28a','#4e452f');
    const {metres,label}=distanceScale(w*.25/m),bar=metres*m;
    ctx.fillStyle='#f1f8f8';
    ctx.textAlign='left';ctx.font='600 10px "Times New Roman","Yu Mincho",serif';
    ctx.strokeText(label,11,17);ctx.fillText(label,11,17);
    ctx.lineWidth=1.3;ctx.strokeStyle='#e4ffff';ctx.beginPath();
    ctx.moveTo(11,20);ctx.lineTo(11,24);ctx.lineTo(11+bar,24);ctx.lineTo(11+bar,20);ctx.stroke();
    ctx.textAlign='center';ctx.fillStyle='#f8ffff';ctx.font='bold 11px "Times New Roman","Yu Mincho",serif';ctx.fillText('N',w-19,17);
    ctx.beginPath();ctx.moveTo(w-19,21);ctx.lineTo(w-14,34);ctx.lineTo(w-19,31);ctx.lineTo(w-24,34);ctx.fill();
    plot({m,ox:cx,oy:cy});
  }
  return {draw,change(n){zoom=clamp(zoom+n,0,4);return zoom;}};
}
