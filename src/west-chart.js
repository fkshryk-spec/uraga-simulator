import {drawNetBuoys} from './net-buoys.js';
import {drawFlights} from './air-chart.js';
import {drawBanks} from './cuba-coast.js';
import {ondoSpans} from './ondo.js';
import {bridges,signals,itineraries} from './western.js';
import {chartTracks} from './track-paths.js';
import {distanceScale} from './distance.js';
import {setoFairways,westMouthArrows,chevron} from './seto-fairways.js';
import {drawBisan} from './bisan-chart.js';
import {isAid,lightLabels} from './light-chart.js';
import {oysterAreas} from './oysters.js';
import {etajimaPorts} from './etajima-ports.js';
import {westernMarks} from './west-marks.js';
import {bayMarks} from './bay-aids.js';
import {harborLights} from './port-marks.js';
import {bisanAnchorages,bisanPorts,okayamaChannel} from './bisan-ports.js';
import {project} from './coordinates.js';
import {kurushima,kurushimaTracks,noPassLines} from './kurushima.js';
import {kanmonTransits,transitFor} from './kanmon-transits.js';
import {axisEnd} from './transit-lines.js';
import {courseGuide,transitBearingText} from './passage.js';
import {courseLabels} from './course-chart.js';
import {depthChart,routeDepthSections,shoalOverlay} from './depth-chart.js';
import {foreignFeatures,reefOverlay} from './overseas.js';
import {drawReports} from './vts-reports.js';
import {perimeter} from './limits.js';
import {etajimaBoundary,etajimaRoutes,inEtajimaWater} from './etajima-water.js';
const coasts=new WeakMap();
const bayChartAids=[...bayMarks.filter(m=>m.type!=='virtual'),...harborLights.map(m=>({...m,
  type:'lighthouse',towerHeight:m.height,focusHeight:m.focal,light:{rangeNm:m.range},
  source:'海上保安庁・灯台表 '+m.number}))];
const portApproaches=[
  ['okayama',okayamaChannel,'岡山水道','Okayama Suido'],
  ['tamashima',bisanPorts.tamashima.points.slice(10),'玉島地区','Tamashima'],
  ['mizushima',bisanPorts.mizushima.points.slice(8),'水島地区','Mizushima'],
  ['uno',bisanPorts.uno.points.slice(7),'宇野港','Uno'],
  ['takamatsu',bisanPorts.takamatsu.points.slice(7),'高松港','Takamatsu']
].map(([id,path,ja,en])=>({id,ja,en,path:path.map(p=>project(...p))}));
const practiceAnchors=bisanAnchorages.map(a=>({...a,...project(a.lon,a.lat)}));
export function westChart(ctx,w,h,sim,en,zoom,full=false){
  let coast=coasts.get(sim.west.geography);
  if(!coast){
    coast=new Path2D();
    coasts.set(sim.west.geography,coast);
    for(const r of sim.west.geography.polygons){
      coast.moveTo(...r[0]);for(let i=1;i<r.length;i++)coast.lineTo(...r[i]);
      coast.closePath();
    }
  }
  const {own,west:v}=sim,guide=courseGuide(sim);
  // Keep source waypoint numbers and the next target intact. The fitted
  // reference can have extra bends which are not new navigation marks.
  const path=guide?.path??v.path,waypoints=guide?.source??v.path,next=v.nav.i;
  let cx=own.x,cz=own.z,m=h/18000*2**zoom;
  if(full){
    const xs=path.map(a=>a.x),zs=path.map(a=>a.z);
    if(v.route.chart){
      const [west,north,east,south]=v.geography.bounds;
      xs.push(west,east);zs.push(north,south);
    }
    xs.push(cx);zs.push(cz);
    const x1=Math.min(...xs),x2=Math.max(...xs),z1=Math.min(...zs),z2=Math.max(...zs);
    cx=(x1+x2)/2;cz=(z1+z2)/2;m=Math.min(w*.86/(x2-x1+2400),h*.80/(z2-z1+2100));
  }
  const x=p=>(p.x-cx)*m+w/2,y=p=>(p.z-cz)*m+h/2;
  ctx.fillStyle='#09283d';ctx.fillRect(0,0,w,h);
  if(full){
    const [west,north,east,south]=v.geography.bounds;
    const x0=x({x:west}),z0=y({z:north}),x1=x({x:east}),z1=y({z:south});
    ctx.fillStyle='#061928';ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#09283d';ctx.fillRect(x0,z0,x1-x0,z1-z0);
    ctx.strokeStyle='#1d4c5a';ctx.lineWidth=1;
    ctx.beginPath();for(let i=0;i<w+h;i+=13){ctx.moveTo(i,0);ctx.lineTo(i-h,h);}ctx.stroke();
    ctx.fillRect(x0,z0,x1-x0,z1-z0);
  }
  // Draw under the land fill so the depth assumption never paints dry land.
  const etajima=!v.route.chart&&m>.0035&&(Object.hasOwn(etajimaRoutes,sim.mode)||
    etajimaBoundary.some(p=>Math.abs(x(p)-w/2)<w/2+100&&Math.abs(y(p)-h/2)<h/2+100)||inEtajimaWater(cx,cz));
  if(etajima){
    ctx.save();ctx.beginPath();
    for(const p of etajimaBoundary)ctx.lineTo(x(p),y(p));
    ctx.closePath();ctx.fillStyle='#32d8bb25';ctx.fill();
    ctx.strokeStyle='#72ffe1';ctx.lineWidth=full?2:1.5;ctx.setLineDash([10,4,2,4]);ctx.stroke();ctx.restore();
  }
  const reportLabels=v.route.chart?drawReports(ctx,sim,x,y,w,h,line,full,en):null;
  if(v.route.chart?.hazards)drawBanks(ctx,v.route.chart.hazards,x,y,w,h,full,en);
  for(const ring of v.route.chart?.avoidance??[]){
    line(ring.map(q=>project(...q)),'#f4af65',1.1,[5,3],true);
    ctx.fillStyle='#ef96384d';ctx.fill();
  }
  ctx.save();
  ctx.translate(w/2-cx*m,h/2-cz*m);ctx.scale(m,m);
  ctx.fillStyle='#3e6766';ctx.fill(coast);ctx.lineWidth=.95/m;ctx.strokeStyle='#8cb6a9';ctx.stroke(coast);
  ctx.restore();
  const ondo=sim.mode==='ondoKure';
  if(!ondo)depthChart(ctx,sim,w,h,m,a=>(a-cx)*m+w/2,b=>(b-cz)*m+h/2,en);
  function line(path,c,l,d=[],loop=false){
    ctx.beginPath();for(const p of path)ctx.lineTo(x(p),y(p));if(loop)ctx.closePath();
    ctx.lineWidth=l;ctx.strokeStyle=c;ctx.setLineDash(d);ctx.stroke();ctx.setLineDash([]);
  }
  const label=(a,b,t,c='#e4fff8',size=11)=>{
    if(a<-60||b<-10||a>w+60||b>h+10)return;
    ctx.font='bold '+size+'px "Times New Roman","Yu Mincho",serif';
    ctx.textAlign='center';ctx.strokeStyle='#061f30';ctx.lineWidth=3;
    ctx.strokeText(t,a,b);ctx.fillStyle=c;ctx.fillText(t,a,b);
  };
  let showOysters=false;
  if(etajima)for(const r of oysterAreas){
    if(r.ring.every(p=>x(p)<0)||r.ring.every(p=>x(p)>w)||r.ring.every(p=>y(p)<0)||r.ring.every(p=>y(p)>h))continue;
    showOysters=true;
    line(r.ring,'#f6bc56',1,[3,2],true);ctx.fillStyle='#ffb73950';ctx.fill();
    if(m>.11)label(x(r.ring[0]),y(r.ring[0])-4,en?'Oysters (est.)':r.name,'#ffde78',10);
  }
  const chart=v.route.chart;
  const fairways=!chart&&setoFairways(),occupied=[];
  function callout(px,py,tx,ty,text,tint,size){
    if(px<0||px>w||py<0||py>h||ty<12||ty>h-9)return;
    ctx.font='bold '+size+'px "Times New Roman","Yu Mincho",serif';
    const half=ctx.measureText(text).width/2+5;
    tx=Math.min(w-half,Math.max(half,tx));
    if(!full&&Math.abs(tx-w/2)<half+14&&Math.abs(ty-h/2)<24)return;
    if(occupied.some(b=>Math.abs(tx-b.tx)<half+b.half&&Math.abs(ty-b.ty)<17))return;
    occupied.push({tx,ty,half});
    ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(tx,ty-4);ctx.strokeStyle=tint;ctx.lineWidth=.9;ctx.stroke();
    label(tx,ty,text,tint,size);
    return true;
  }
  if(fairways){
    drawBisan(ctx,sim,en,{x,y,w,h,m,full,line,label,callout});
    const edge=full&&m<.005?.95:1.5;
    for(const route of fairways.routes){
      for(const r of route.rings)line(r,'#ff7364',edge,[],true);
      if(m>.005&&route.center.length)line(route.center,'#6de5fc',1.1,[4,4]);
    }
    if(m>.008&&v.westPath)for(const cut of noPassLines){
      const p=cut.map(q=>project(...q));
      if(p.length!==2)continue;
      line(p,'#ffbc79',1.7,[6,4]);
      if(full)label(x(p[0]),y(p[0])+16,en?'No passing limit':'追越禁止区間端','#ffcc8a',11);
    }
    line(fairways.gate,'#ffd36a',1.5,[4,4]);
    line(fairways.divider,'#ffd36a',2.2);
    if(m>.006){
      for(const p of fairways.divider){
        ctx.strokeStyle='#ffd36a';ctx.lineWidth=1.6;
        ctx.beginPath();ctx.moveTo(x(p),y(p)-4);ctx.lineTo(x(p)+4,y(p));
        ctx.lineTo(x(p),y(p)+4);ctx.lineTo(x(p)-4,y(p));ctx.closePath();ctx.stroke();
      }
      const gate=fairways.gate[0],west=fairways.divider[1];
      label(x(gate)-14,Math.max(20,y(gate)+12),en?'Line a':'a線','#ffdf86',11);
      if(m>.012)label(x(west)+14,y(west)+Math.min(58,22+500*m),en?'Line b':'b線・西口分離線','#ffdf86',11);
    }
  }
  if(chart){
    const features=foreignFeatures(chart);
    reefOverlay(ctx,features,x,y);
    // A sounding is a point symbol, never an assumed danger radius.
    for(const p of features.shoals){
      const px=x(p),py=y(p);
      if(px<0||py<0||px>w||py>h)continue;
      ctx.save();ctx.beginPath();ctx.arc(px,py,5,0,2*Math.PI);
      ctx.setLineDash([2,2]);ctx.strokeStyle='#ffda8b';ctx.stroke();
      ctx.fillStyle='#ffda8b';ctx.fillRect(px-1,py-1,2,2);ctx.restore();
      if(full||m>.022)callout(px,py,px+18,py-20,(en?p.en:p.name)+(p.depth!=null?' ≈'+p.depth+' m':''),'#ffda8b',full?12:10);
    }
    for(const l of features.lines){
      if(l.channel&&m<.017)continue;
      line(l.points,'#'+l.color.toString(16),l.deep?4:1.4,l.dash?[5,4]:[],l.loop);
      if(l.fill){ctx.fillStyle='#ff77994d';ctx.fill();}
    }
    if(chart.fairways&&!v.route.exercise?.tatsumi){
      line(path,'#f9f8e8',full?2:1.7,[7,5]);
      if(v.other)line(v.other,'#7acedd',1.4,[4,5]);
    }
    for(const p of [...features.ports,...(v.geography.mode==='bay'?bayChartAids:features.marks)]){
      if(isAid(p)){
        const X=x(p),Y=y(p);
        if(X<0||X>w||Y<0||Y>h)continue;
        ctx.fillStyle=({green:'#68efbb',red:'#ff8173',yellow:'#ffda76'})[p.light?.tint??p.color]??'#fcf6db';
        ctx.beginPath();ctx.arc(X,Y,p.type==='buoy'?2.4:3.5,0,2*Math.PI);ctx.fill();
        continue;
      }
      ctx.fillStyle='#91d6db';ctx.fillRect(x(p)-2,y(p)-2,4,4);
      if(full&&sim.mode==='cubaLoop'){
        const [dx,dy]=({'ハバナ港':[15,-41],'マリエル港':[-65,23],'青年島':[0,45],
          'ヌエバ・ヘローナ沖':[-70,-15],'シエンフエゴス湾':[-24,36],
          'サンティアゴ・デ・クーバ湾':[10,43],'ピコ・トゥルキーノ':[-50,28],
          'バラデロ砂州':[32,-32]})[p.name]??[0,-19];
        callout(x(p),y(p),x(p)+dx,y(p)+dy,en?p.en:p.name,'#fff3d0',14);
        continue;
      }
      if(sim.mode==='djibouti'&&full&&p.landmark==='label'){
        const [dx,dy]=({'Doraleh Container Terminal':[58,-58],'Doraleh Multipurpose Port':[-66,-82],'Oil terminal':[-50,-30],'Djibouti Old Port':[67,-19]})[p.en]??[0,-18];
        const title=en?p.en:p.name,size=12;
        ctx.font='bold '+size+'px "Times New Roman","Yu Mincho",serif';
        const pad=ctx.measureText(title).width/2+5;
        const [left,,right]=v.geography.bounds;
        const tx=Math.max(x({x:left})+pad,Math.min(x({x:right})-pad,x(p)+dx));
        callout(x(p),y(p),tx,y(p)+dy,title,'#fff3d0',size);
        continue;
      }
      const shift=sim.mode==='suez'&&full?(p.lon<32.4?-76:76):0;
      callout(x(p),y(p),x(p)+shift,y(p)-18,en?p.en:p.name,'#fff3d0',full?14:10);
    }
    for(const b of features.bridges){
      const a=b.heading*Math.PI/180;
      line([-1,1].map(s=>({x:b.x+s*b.span/2*Math.sin(a),z:b.z-s*b.span/2*Math.cos(a)})),'#fcd889',2);
      if(b.kind==='cable'||!full&&m>.05||full&&chart.fairways)callout(x(b),y(b),x(b)+(full?Math.min(124,w*.09):0),y(b)-14,en?b.en:b.name,'#fcd889',full?14:10);
    }
    if(!chart.fairways)line(path,'#fff',full?2:1.6,[7,4]);
    reportLabels?.(label);
    if(chart.berth){
      const b=chart.berth,p=project(b.lon,b.lat);
      line([p,project(...chart.route.at(-1))],'#77eddd',full?2:1.6,[4,4]);
      line(b.face.map(point=>project(...point)),'#77eddd',full?4:2);
    }
  }
  if(full&&!chart)for(const [id,row] of Object.entries(itineraries)){
    if(!row.chart&&sim.mode!==id&&!row.westPoints)line(row.points.map(q=>project(...q)),'#bedceb66',1,[3,5]);
  }
  for(const b of [...bridges,...ondoSpans]){
    if(ondoSpans.includes(b)&&m<.052)continue;
    const angle=b.bearing*Math.PI/180;
    line([-1,1].map(s=>({x:b.x+s*b.length/2*Math.sin(angle),z:b.z-s*b.length/2*Math.cos(angle)})),'#cbb095',2);
    if((full&&m>.004)||(!full&&(m>.065||!b.name.includes('来島')))){
      const tag=en?b.en:b.name;
      if(b.name.includes('来島')||b.name.includes('備讃')||b.name.includes('明石')){
        const sign=b.name.startsWith('南')||b.name.includes('第三')?1:-1;
        const side=b.name.includes('来島')?(b.name.includes('第三')?-1:1):0;
        const stagger=b.name.includes('第一')?1.65:b.name.includes('第二')?.5:1;
        callout(x(b),y(b),x(b)+side*(full?94:58),y(b)+sign*(full?55:32)*stagger,tag,'#f4dba9',full?13:10);
      }else label(x(b),y(b)-7,tag,'#f4dba9',full?14:10);
    }
  }
  let sections;
  // The strait has an illustrative steering line, no surveyed depth contour.
  if(ondo)line(path,'#fff',full?2.5:1.7,[7,4]);
  else if((!chart||v.route.exercise?.tatsumi)&&!v.tide.noGuide){
    // Never draw the white guide under a shoal or a gap in depth coverage.
    ctx.beginPath();
    sections=routeDepthSections(path,own.spec).known;
    for(const {from,to} of sections){
      ctx.moveTo(x(from),y(from));ctx.lineTo(x(to),y(to));
    }
    ctx.lineWidth=full?2.5:1.7;ctx.strokeStyle='#ffffff';ctx.setLineDash([7,4]);ctx.stroke();ctx.setLineDash([]);
  }
  if(m>.0035){
    const active=transitFor(own);
    for(const r of kanmonTransits){
      const hot=active?.id===r.id,p=axisEnd(r);
      const matching=r.direction===(sim.mode==='kanmonEast'?'east':'west');
      const tint=hot?'#ffe783':matching?'#ffc355':'#ce9c56';
      line([p,r.front,r.rear],tint,hot?2.6:1.6,matching||hot?[]:[4,3]);
      for(const u of [r.front,r.rear]){
        ctx.fillStyle=tint;ctx.fillRect(x(u)-2,y(u)-2,4,4);
      }
      if(full||hot||m>.036){
        const sign=r.direction==='east'?-1:1;
        const tag=(en?r.id:r.name)+' '+transitBearingText(r.bearing);
        const a=x(r.front),b=y(r.front);
        const targetX=a+sign*(full?98:62),targetY=b+({'oseto-no-1':39,'oseto-no-2':16,'oseto-no-3':-12,hikoshima:-20,shimonoseki:-30}[r.id]??0);
        ctx.strokeStyle=tint;ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(targetX-sign*43,targetY-4);ctx.stroke();
        label(targetX,targetY,full||m>.04?tag:transitBearingText(r.bearing),tint,full?13:10);
      }
    }
  }
  if(!full)chartTracks(ctx,sim,x,y,w,h);
  line(sim.trail,'#78ffce',2);
  for(let i=0;!v.tide.noGuide&&i<waypoints.length;i++){
    if(chart&&full&&waypoints.length>60&&i!==next&&i%17!==0)continue;
    const p=waypoints[i],px=x(p),py=y(p);
    if(px< -4||px>w+4||py< -4||py>h+4)continue;
    ctx.fillStyle=next===i?'#ffd478':'#d8f8ff';
    ctx.beginPath();ctx.arc(px,py,i===next?4:1.6,0,Math.PI*2);ctx.fill();
  }
  if(!ondo&&(!chart&&!sim.freeSailing||v.route.exercise?.tatsumi)&&!v.tide.noGuide)
    shoalOverlay(ctx,path,own.spec,w,h,a=>(a-cx)*m+w/2,b=>(b-cz)*m+h/2,en,full);
  if(fairways&&m>.005){
    const arrow=(mark,size,color)=>{
      if(x(mark)<-18||x(mark)>w+18||y(mark)<-18||y(mark)>h+18)return;
      const points=chevron(mark,size);
      line(points,'#041d2dab',3.8);line(points,color,1.85);
    };
    for(const r of fairways.routes)for(const p of r.arrows)arrow(p,Math.max(66,4/m),'#6de5fc');
    if(v.westPath&&m>.006&&!v.tide.noGuide){
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i],l=Math.hypot(b.x-a.x,b.z-a.z);
        if(l*m<21)continue;
        arrow({x:(a.x+b.x)/2,z:(a.z+b.z)/2,ux:(b.x-a.x)/l,uz:(b.z-a.z)/l},Math.max(48,6/m),'#66ffcd');
      }
    }
    if(m>.006)for(const p of westMouthArrows(v.tide.flow,fairways.divider))arrow(p,Math.max(92,5/m),'#ffd36a');
  }
  if(fairways&&(full||m>.013)){
    // Attach the name to an actual edge. Once a long route spans the
    // viewport, move its label to a visible portion of that same edge.
    const nudges={akashi:-1,bisanEast:-1,ukoEast:-1,ukoWest:1,bisanNorth:-1,bisanSouth:1,mizushima:-1,kurushima:-1};
    for(const r of fairways.routes){
      const side=nudges[r.id],ring=r.rings[0];
      const candidates=[];
      const text=(en?r.en:r.name)+(r.way?' '+({N:'↑',S:'↓',W:'←',E:'→'})[r.way]:'');
      for(let i=0;i<ring.length;i++){
        const p=ring[i],q=ring[(i+1)%ring.length],ax=x(p),ay=y(p),dx=x(q)-ax,dy=y(q)-ay;
        const t=Math.max(.05,Math.min(.95,((w/2-ax)*dx+(h/2-ay)*dy)/(dx*dx+dy*dy||1)));
        const px=ax+t*dx,py=ay+t*dy;
        if(px<0||px>w||py<0||py>h)continue;
        const score=Math.min(160,Math.hypot(dx,dy))+.3*side*py-.12*Math.abs(px-w/2);
        candidates.push({px,py,score});
      }
      candidates.sort((a,b)=>b.score-a.score);
      const shifts=full?[32,52,72]:[19,38];
      const dx=({bisanNorth:-28,bisanSouth:25,ukoWest:-17,ukoEast:15})[r.id]??0;
      if(candidates.length)shifts.some(d=>candidates.some(({px,py})=>
        callout(px,py,px+dx,py+side*d,text,'#ffbbae',full&&m>.005?13:11)));
    }
  }
  if(fairways&&(full||m>.009)){
    for(const a of portApproaches){
      const p=a.path.findLast(p=>x(p)>0&&x(p)<w&&y(p)>0&&y(p)<h);
      if(!p)continue;
      if(sim.mode!==a.id&&!(a.id==='takamatsu'&&sim.mode==='uno'))line(a.path,'#b2d7e88a',1,[2,5]);
      const text=(en?a.en:a.ja)+(en?' · est.':'（推定線）');
      const q=a.id==='okayama'?a.path[3]:p;
      const target=x(q)>0&&x(q)<w&&y(q)>0&&y(q)<h?q:p;
      const px=x(target),py=y(target);
      [-23,33,-41].some(d=>callout(px,py,px+18,py+d,text,'#d0e5f2',full?12:10));
      if(a.id==='okayama'){
        const end=a.path.at(-1);
        callout(x(end),y(end),x(end)-25,y(end)-18,en?'Okayama port':'岡山港','#f6f6ec',12);
      }
    }
    for(const p of practiceAnchors){
      const u=x(p),b=y(p),r=Math.max(4,p.radius*m);
      if(u+r<0||u-r>w||b+r<0||b-r>h)continue;
      ctx.save();ctx.beginPath();ctx.arc(u,b,r,0,Math.PI*2);ctx.fillStyle='#7affd127';ctx.fill();
      ctx.setLineDash([3,3]);ctx.strokeStyle='#8cfbdb';ctx.lineWidth=1.3;ctx.stroke();ctx.restore();
      label(u,b+4,'⚓','#97ffdd',12);
      const text=m>.045?(en?p.en:p.name):(en?'Practice (est.)':'演習錨地（推定）');
      [-r-9,r+17].some(d=>callout(u,b,u+15,b+d,text,'#97ffdd',10));
    }
  }
  if(m>.005){
    for(const p of westernMarks){
      const a=x(p),b=y(p);
      if(a<0||b<0||a>w||b>h)continue;
      if(p.type==='virtual'){
        ctx.save();ctx.translate(a,b);ctx.rotate(Math.PI/4);ctx.setLineDash([3,2]);
        ctx.strokeStyle='#86efff';ctx.strokeRect(-6,-6,12,12);ctx.restore();
        if(m>.025)label(a,b-10,p.ais,'#86efff',10);
        continue;
      }
      ctx.fillStyle=({green:'#53fdac',red:'#ff765f',white:'#fdd984',striped:'#fff5e3'})[p.color];
      ctx.beginPath();ctx.arc(a,b,p.type==='lighthouse'?3.3:2.6,0,Math.PI*2);ctx.fill();
      if(p.color==='striped'){ctx.fillStyle='#fc5347';ctx.fillRect(a-1,b-2.5,2,5);}
      if(m>.03&&m<.12&&p.type==='buoy')label(a,b-6,p.name.match(/第(\d+)号/)?.[1]||'','#fff',10);
    }
  }
  if(m>.007){
    for(const p of signals){
      if(x(p)<0||y(p)<0||x(p)>w||y(p)>h)continue;
      ctx.fillStyle='#fadc8a';ctx.fillRect(x(p)-2,y(p)-2,4,4);
    }
    for(const [lon,lat,ja,eng] of [[132.986,34.116,'西','W'],[132.999,34.116,'中','M']]){
      const p=project(lon,lat);
      const high=v.tide.required===(eng==='W'?'west':'middle');
      label(x(p),y(p)+6,en?eng:ja,high?'#64ffca':'#a8bbc8',high?15:11);
    }
  }
  if(full){
    const names=[[135.37,34.65,'大阪','Osaka'],[135.15,34.68,'神戸','Kobe'],[134.83,34.4,'淡路島','Awaji'],[134.54,34.19,'鳴門','Naruto'],[134.64,34.78,'姫路','Himeji'],[134.3,34.48,'小豆島','Shodoshima'],[134.04,34.32,'高松','Takamatsu'],[133.76,34.49,'水島','Mizushima'],[133.37,34.45,'福山','Fukuyama'],[132.97,34.072,'今治','Imabari'],[132.57,34.254,'呉港','Kure'],[132.47,34.37,'広島','Hiroshima'],[132.71,33.86,'松山','Matsuyama'],[131.56,33.26,'大分','Oita'],[130.95,33.99,'下関','Shimonoseki'],[130.943,33.918,'門司','Moji']];
    for(const [lon,lat,ja,eng] of names){
      const p=project(lon,lat),text=en?eng:ja;
      if(!occupied.some(b=>Math.abs(x(p)-b.tx)<b.half+text.length*(en?4:7)&&Math.abs(y(p)-b.ty)<18))
        label(x(p),y(p),text,'#edf7f2',14);
    }
    if(!sim.freeSailing&&!v.tide.noGuide)label(x(waypoints.at(-1)),y(waypoints.at(-1))+24,v.loop?(en?'Start / Finish':'起終点'):(en?'End':'終点'),'#ffde8d',14);
  }
  if(v.vectors&&v.westPath){
    ctx.save();
    const taken=[];
    for(const track of [kurushimaTracks.middle,kurushimaTracks.west]){
      for(const [lon,lat] of track.slice(2,-2)){
        const p=project(lon,lat),a=x(p),b=y(p);
        if(a<0||a>w||b<0||b>h||taken.some(([u,v])=>Math.hypot(a-u,b-v)<30))continue;
        const k=kurushima({lon,lat,heading:0,travel:v.travel,flow:v.flow,seconds:sim.time,epoch:sim.epoch+1000*sim.time});
        taken.push([a,b]);
        ctx.save();ctx.translate(a,b);
        ctx.rotate(k.bearing*Math.PI/180);
        const size=6+Math.min(9,k.knots);
        ctx.beginPath();
        if(k.knots<.05)ctx.arc(0,0,3,0,Math.PI*2);
        else{
          ctx.moveTo(0,size);ctx.lineTo(0,-size);
          ctx.moveTo(-5,-size+6);ctx.lineTo(0,-size);ctx.lineTo(5,-size+6);
        }
        ctx.lineWidth=5;ctx.strokeStyle='#082032';ctx.stroke();
        ctx.lineWidth=2.6;ctx.strokeStyle='#68ffe5';ctx.stroke();ctx.restore();
        if(full&&m>.029)label(a+23,b+3,k.knots.toFixed(1),'#8ffff0',12);
      }
    }
    ctx.restore();
  }
  perimeter(ctx,w,h,v.geography.bounds,sim.coast.closed,a=>x({x:a}),a=>y({z:a}),en);
  if(etajima){
    if(m>.010)for(const p of etajimaPorts){
      const a=x(p),b=y(p);
      if(a<0||a>w||b<0||b>h)continue;
      line([p.point(-p.half,0),p.point(p.half,0)],'#fff5b9',3);
      if(!full&&m<.026)continue;
      const dir=p.name==='切串吹越'||p.name==='呉中央桟橋'?1:-1;
      const title=en?p.en:p.name;
      for(const dy of [-20,25,-36,41])if(callout(a,b,a+dir*(full?59:40),b+dy,title,'#fff4c2',full?13:10))break;
    }
    const text=en?'Navigable area · est. depth':'航行可能域・水深推定';
    ctx.save();
    ctx.beginPath();ctx.moveTo(12,h-17);ctx.lineTo(43,h-17);
    ctx.setLineDash([10,4,2,4]);ctx.lineWidth=2;ctx.strokeStyle='#72ffe1';ctx.stroke();
    ctx.setLineDash([]);label(en?130:110,h-13,text,'#72ffe1',full?13:11);
    if(showOysters){
      ctx.fillStyle='#f6bc56';ctx.fillRect(12,h-39,31,7);
      label(en?108:96,h-31,en?'Oyster rafts (est.)':'かき筏（推定）','#ffde78',full?13:11);
    }
    ctx.restore();
  }
  drawNetBuoys(ctx,sim,{x,y,w,h,full});
  for(const t of sim.traffic)if(t.active){ctx.fillStyle=t.spec.jcg?'#86bcff':'#95dace';ctx.fillRect(x(t)-2,y(t)-2,4,4);}
  if(sim.airChart)drawFlights(ctx,sim,x,y);
  const marks=v.geography.mode==='bay'?bayChartAids:chart?foreignFeatures(chart).marks:westernMarks;
  courseLabels(ctx,sim,guide,{w,h,x,y,marks,occupied,full,sections});
  lightLabels(ctx,marks,w,h,m,x,y,en,full,occupied);
  ctx.save();ctx.translate(x(own),y(own));ctx.rotate(own.heading);
  ctx.fillStyle='#ffcf69';ctx.strokeStyle='#132e3b';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(7,10);ctx.lineTo(0,5);ctx.lineTo(-7,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const scale=distanceScale(w*.25/m),bar=scale.metres*m;
  ctx.fillStyle='#f3f9ff';ctx.fillRect(11,22,bar,1.4);
  label(Math.max(39,11+bar/2),17,scale.label);label(w-20,17,'N ↑');
}
export function drawVoyage(canvas,sim,en){
  const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  const r=Math.min(2,devicePixelRatio||1);
  canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r);westChart(ctx,w,h,sim,en,0,true);
}
