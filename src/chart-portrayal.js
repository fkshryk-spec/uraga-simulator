// Original symbols and colour choices for a simulation. Chart estimates never
// enter the vessel, route-control or shoal-detection calculations.
import {drawNetBuoys} from './net-buoys.js';
import {project,unproject} from './coordinates.js';
import {bayMarks} from './bay-aids.js';
import {harborLights,coastalWorks} from './port-marks.js';
import {bayAnchorages,quarantine} from './bay-rules-chart.js';
import {bayPassages} from './bay-rules.js';
import {routes,centre,entrance} from './zones.js';
import {PLACES} from './simulation.js';
import {foreignFeatures,reefOverlay} from './overseas.js';
import {westernMarks} from './west-marks.js';
import {setoFairways} from './seto-fairways.js';
import {courseGuide,courseOf,courseText} from './passage.js';
import {visiblePart} from './course-chart.js';
import {chartLight,isAid,markName} from './light-chart.js';
import {distanceScale} from './distance.js';
import {drawChartMotion} from './chart-motion.js';
import {groundVector,targetVector} from './cpa.js';
import {reportFor} from './traffic-labels.js';
import {drawChartBathymetry} from './chart-bathy.js';
import {drawBanks} from './cuba-coast.js';
import {oysterAreas} from './oysters.js';

export const palettes={
  day:{land:'#f2dfae',dry:'#a1bf8d',shore:'#715c43',landText:'#72542e',deep:'#fcfdfc',medium:'#daeff7',shallow:'#99d3ed',shoal:'#62b8e1',unknown:'#e0e5e7',contour:'#558fa6',safety:'#14546c',ink:'#142d3e',muted:'#486876',own:'#072131',ais:'#00678d',selected:'#b14600',danger:'#c02433',trail:'#116752',lane:'#954484',plan:'#b12a73',buoyR:'#d73049',buoyG:'#008468',light:'#ffc446',grid:'#55758440',halo:'#ffffffec'},
  dusk:{land:'#9c8865',dry:'#587965',shore:'#e2c597',landText:'#241a13',deep:'#465564',medium:'#3c657b',shallow:'#2b7791',shoal:'#198baa',unknown:'#525963',contour:'#7cabc1',safety:'#b0e4f4',ink:'#fbefd9',muted:'#cfdee2',own:'#fff9e9',ais:'#8fe6ff',selected:'#ffcb70',danger:'#ff675b',trail:'#94e6cd',lane:'#efafe1',plan:'#ffc1d2',buoyR:'#ff796c',buoyG:'#57f4ae',light:'#ffd375',grid:'#c0d1df3d',halo:'#2b3546ed'},
  night:{land:'#453831',dry:'#243f31',shore:'#91785c',landText:'#d1af83',deep:'#081421',medium:'#0c263c',shallow:'#123e57',shoal:'#185474',unknown:'#212a34',contour:'#2a6682',safety:'#629eb8',ink:'#c7d6dc',muted:'#89acbd',own:'#e8dcc2',ais:'#65c3d7',selected:'#f3b765',danger:'#ff6f5c',trail:'#6fb19b',lane:'#b479aa',plan:'#ea89b3',buoyR:'#ef625d',buoyG:'#5aca9d',light:'#ddae50',grid:'#7296af36',halo:'#081421ef'}
};
export const contours=[5,10,15,20,30,50,100];
export const autoContour=draft=>Number.isFinite(draft)&&draft>0?contours.find(d=>d>=draft)??null:null;
export function ruler(a,b){
  const dx=b.x-a.x,dz=b.z-a.z;
  return {range:Math.hypot(dx,dz),bearing:dx||dz?(Math.atan2(dx,-dz)*180/Math.PI+360)%360:null};
}
export const isTokyo=s=>!s.west||s.west.geography.mode==='bay';
export const isCuba=s=>['havana','mariel','cuba','cubaLoop'].includes(s.mode);
// Japanese SCAR names aligned to the centres of the two small OSM outlines.
// These are chart label anchors only, not navigation aids. See SYOWA-CHART.md.
export const syowaIslands=[
  ['しるべ島','Sirube Island',39.571,-68.970,2.6],
  ['弁天島','Benten Island',39.2436,-69.040,2.6]
];
const tokyoMarks=[...bayMarks,...harborLights.map(p=>({...p,type:'lighthouse',
  towerHeight:p.height,focusHeight:p.focal,light:{rangeNm:p.range},source:'海上保安庁・灯台表 '+p.number}))];
// Names are chart labels anchored approximately, not survey positions.
const labels=(list)=>list.map(([ja,en,lon,lat])=>({ja,en,...project(lon,lat)}));
const tokyoNames=labels([
  ['磯子','Isogo',139.627,35.404],['根岸湾','Negishi Bay',139.659,35.397],
  ['本牧','Honmoku',139.675,35.436],['八景島','Hakkeijima',139.646,35.336],
  ['横須賀','Yokosuka',139.666,35.285],['浦賀','Uraga',139.714,35.244],
  ['富津','Futtsu',139.86,35.300],['竹岡','Takeoka',139.86,35.205],
  ['金沢','Kanazawa',139.622,35.35],['大黒ふ頭','Daikoku',139.694,35.466],
  ['横浜','Yokohama',139.625,35.456],['川崎','Kawasaki',139.73,35.508],
  ['木更津','Kisarazu',139.92,35.38],['千葉','Chiba',140.111,35.59],
  ['東京港','Tokyo',139.777,35.619],['猿島','Sarushima',139.694,35.286]
]);
const havanaNames=labels([
  ['旧市街','Old Havana',-82.3515,23.137],['マレコン','Malecón',-82.374,23.143],
  ['カサブランカ','Casablanca',-82.3365,23.1475],['レグラ','Regla',-82.32,23.12],
  ['ハバナ湾','Havana Bay',-82.334,23.13],['モロ要塞','Morro Castle',-82.356,23.151]
]);
const morroPosition=[-82.357202,23.150228]; // same scenic position as havana-morro.js
const morro={name:'モロ灯台',en:'El Morro',type:'lighthouse',lon:morroPosition[0],lat:morroPosition[1],
  ...project(...morroPosition),unverifiedLight:true};
const shoreCache=new WeakMap();
function drawShore(ctx,geo,f){
  const {x,y,w,h,m,colors:c}=f;
  let entries=shoreCache.get(geo.polygons);
  if(!entries){
    entries=geo.polygons.filter(p=>p.length>=3).map(r=>{
      const [u,v]=r[0],path=new Path2D();
      let l=u,t=v,b=v,right=u;
      path.moveTo(0,0);
      for(const [i,j] of r){
        path.lineTo(i-u,j-v);l=Math.min(l,i);right=Math.max(right,i);t=Math.min(t,j);b=Math.max(b,j);
      }
      path.closePath();return {path,x:u,z:v,l,t,b,right};
    });
    shoreCache.set(geo.polygons,entries);
  }
  ctx.save();ctx.lineJoin='round';ctx.fillStyle=c.land;ctx.strokeStyle=c.shore;ctx.lineWidth=1.35/m;
  for(const p of entries){
    if(x({x:p.right})<0||x({x:p.l})>w||y({z:p.b})<0||y({z:p.t})>h)continue;
    ctx.save();ctx.translate(x(p),y(p));ctx.scale(m,m);ctx.fill(p.path);ctx.stroke(p.path);ctx.restore();
  }
  ctx.restore();
}
function grid(ctx,f,reserve){
  const {w,h,x,y,colors:c,m,cx,cz}=f;
  const point=unproject({x:cx,z:cz}),local=f.local;
  const step=[.1,.2,.5,1,2,5,10,15,30,60,120,300,600].find(t=>t*1852*m>130)??600;
  ctx.save();ctx.font='11px Consolas,monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=c.muted;
  const tick=(text,u,v)=>{
    if(reserve(u,v,ctx.measureText(text).width/2+2,7))ctx.fillText(text,u,v);
  };
  ctx.strokeStyle=c.grid;ctx.lineWidth=1;ctx.setLineDash([2,4]);ctx.beginPath();
  for(const axis of ['lon','lat']){
    const origin=Math.round(point[axis]*60/step);
    for(let i=-16;i<=16;i++){
      const a=(origin+i)*step/60,b={...point,[axis]:a},p=local(b.lon,b.lat),u=x(p),v=y(p);
      if(!Number.isFinite(u+v)||u<0||u>w||v<0||v>h)continue;
      const deg=Math.floor(Math.abs(a)+1e-7);
      const label=deg+'°'+Math.max(0,(Math.abs(a)-deg)*60).toFixed(step>=1?0:1).padStart(step>=1?2:4,'0')+'′';
      if(axis==='lon'){ctx.moveTo(u,0);ctx.lineTo(u,h);if(u>80&&u<w-70)tick(label+(a<0?'W':'E'),u,12);}
      else {ctx.moveTo(0,v);ctx.lineTo(w,v);if(v>80&&v<h-65)tick(label+(a<0?'S':'N'),w-34,v-8);}
    }
  }
  ctx.stroke();ctx.restore();
}
function compassScale(ctx,f){
  const {colors:c,w,h,m}=f;
  ctx.save();ctx.fillStyle=c.ink;ctx.textAlign='center';ctx.font='bold 13px Arial';
  ctx.translate(w-32,29);ctx.fillText('N',0,-7);ctx.beginPath();
  ctx.moveTo(0,0);ctx.lineTo(-7,23);ctx.lineTo(0,18);ctx.lineTo(7,23);ctx.closePath();ctx.fill();
  ctx.restore();
  const {label,metres}=distanceScale(Math.min(w*.27,170)/m),n=m*metres;
  ctx.save();ctx.translate(15,h-15);ctx.fillStyle=c.ink;ctx.strokeStyle=c.ink;ctx.lineWidth=1.5;
  ctx.textAlign='left';ctx.font='bold 12px Arial';ctx.fillText(label,0,-10);
  ctx.beginPath();ctx.moveTo(0,-5);ctx.lineTo(0,0);ctx.lineTo(n,0);ctx.lineTo(n,-5);ctx.stroke();
  for(let i=0;i<4;i+=2)ctx.fillRect(i*n/4,-4,n/4,4);
  ctx.restore();
}
function mark(ctx,u,v,p,c){
  ctx.save();ctx.translate(u,v);ctx.lineWidth=1.35;ctx.strokeStyle=c.ink;
  const col=p.color==='red'?c.buoyR:p.color==='green'?c.buoyG:p.color==='white'?c.deep:c.light;
  if(p.type==='lighthouse'||p.type==='leading'){
    ctx.fillStyle=c.light;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(12,-18);ctx.lineTo(18,-12);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(0,0,7.6,0,Math.PI*2);ctx.fillStyle=c.deep;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.arc(0,0,3.9,0,Math.PI*2);ctx.fillStyle=c.light;ctx.fill();ctx.stroke();
    ctx.beginPath();ctx.moveTo(-10,0);ctx.lineTo(-5,0);ctx.moveTo(0,5);ctx.lineTo(0,10);ctx.moveTo(5,0);ctx.lineTo(10,0);ctx.moveTo(0,-5);ctx.lineTo(0,-10);ctx.stroke();
  }else if(p.type==='virtual'){
    ctx.rotate(Math.PI/4);ctx.strokeStyle=c.lane;ctx.setLineDash([2,2]);ctx.strokeRect(-5,-5,10,10);
  }else{
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(-4,2);ctx.lineTo(-2,-5);ctx.lineTo(3,-5);ctx.lineTo(5,2);ctx.closePath();ctx.fill();ctx.stroke();
    if(p.color==='striped'){ctx.fillStyle=c.buoyR;ctx.fillRect(-1,-4,2,6);}
    ctx.beginPath();ctx.moveTo(-6,4);ctx.lineTo(7,4);ctx.stroke();
  }
  ctx.restore();
}
function masked(ctx,c){
  ctx.save();ctx.clip();ctx.fillStyle=c.unknown;ctx.fillRect(-1,-1,ctx.canvas.width,ctx.canvas.height);
  ctx.beginPath();ctx.strokeStyle=c.grid;ctx.lineWidth=1;
  for(let k=-ctx.canvas.height;k<ctx.canvas.width;k+=10){ctx.moveTo(k,0);ctx.lineTo(k+ctx.canvas.height,ctx.canvas.height);}
  ctx.stroke();ctx.restore();
}
export function drawNavigation(ctx,sim,f){
  const {w,h,x,y,m,colors:c,en,layers:L,geo,local,occupied}=f;
  const tokyo=isTokyo(sim),chart=sim.west?.route.chart,foreign=chart?foreignFeatures(chart):null;
  const names=tokyo?[...tokyoNames,...PLACES.filter(p=>!p.light)]:[...(foreign?.ports??[]),...(isCuba(sim)?havanaNames:[])];
  const marks=tokyo?tokyoMarks:foreign?[]:westernMarks;
  if(foreign&&!tokyo){
    // The shared inventory also contains locks, islands and land features.
    for(const p of foreign.marks)(isAid(p)||p.type==='virtual'?marks:names).push(p);
    if(isCuba(sim))marks.push(morro);
  }
  const visible=(u,v,pad=0)=>u>-pad&&v>-pad&&u<w+pad&&v<h+pad;
  const mapRing=r=>r.map(([a,b])=>local(a,b));
  const line=(pts,color,width=1,dash=[],loop=false,fill=null)=>{
    if(!pts?.length)return;
    ctx.beginPath();for(const p of pts)ctx.lineTo(x(p),y(p));if(loop)ctx.closePath();
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.stroke();ctx.setLineDash([]);
  };
  const visibleMarks=L.aids?marks.filter(p=>visible(x(p),y(p),5)):[];
  const islands=[];
  if(sim.mode==='syowa'&&L.names&&m>.013){
    for(const [ja,english,lon,lat] of syowaIslands){
      const point=local(lon,lat),u=x(point),v=y(point);
      if(!visible(u,v))continue;
      islands.push([u,v,en?english:ja]);occupied.push({x:u,y:v,r:7});
    }
  }
  // Keep course numbers, labels and depths off the actual point danger.
  for(const obj of f.details?.objects??[]){
    if(!['wreck','rock'].includes(obj.kind)||!obj.points?.length)continue;
    const q=local(...obj.points[0]);
    if(visible(x(q),y(q),14))occupied.push({x:x(q),y:y(q),r:10});
  }
  for(const s of foreign?.shoals??[]){
    if(visible(x(s),y(s),14))occupied.push({x:x(s),y:y(s),r:8});
  }
  for(const p of [...visibleMarks,sim.own,...(L.traffic?sim.traffic:[])])
    if(visible(x(p),y(p)))occupied.push({x:x(p),y:y(p),r:p===sim.own?24:13});
  const guide=courseGuide(sim);
  // Do not stamp water depths or names on a course vector. Reserve only its
  // visible part so very high magnifications and dense traffic stay bounded.
  const avoidLine=(p,q)=>{
    const u=x(p),v=y(p),dx=x(q)-u,dy=y(q)-v;
    if(Math.min(u,u+dx)>w||Math.max(u,u+dx)<0||Math.min(v,v+dy)>h||Math.max(v,v+dy)<0)return;
    const n=Math.min(Math.ceil(Math.hypot(dx,dy)/21),Math.ceil(Math.hypot(w,h)/15));
    for(let i=1;i<=n;i++)occupied.push({x:u+dx*i/n,y:v+dy*i/n,r:5});
  };
  for(const p of [sim.own,...(L.traffic?sim.traffic:[])]){
    if(!visible(x(p),y(p))||p.active===false||p.reference)continue;
    const speed=p===sim.own?groundVector(sim):targetVector(sim,p,reportFor(sim,p));
    if(speed)avoidLine(p,{x:p.x+speed[0]*60*f.minutes,z:p.z+speed[1]*60*f.minutes});
  }
  if(guide)for(let i=1;i<guide.path.length;i++)avoidLine(guide.path[i-1],guide.path[i]);
  // Depth figures add their exclusion radii during drawChartBathymetry.
  // Share them with both chart labels and the graticule annotations.
  const labels=[],reserve=(a,b,dx,dy)=>{
    if(occupied.some(p=>Math.abs(a-p.x)<p.r+dx&&Math.abs(b-p.y)<p.r+dy)||
      labels.some(p=>Math.abs(a-p.a)<p.dx+dx&&Math.abs(b-p.b)<p.dy+dy))return false;
    labels.push({a,b,dx,dy});return true;
  };
  const label=(u,v,text,color,size=13,center=false,bold=false)=>{
    if(!text||!visible(u,v,50))return;
    ctx.font=(bold?'bold ':'')+size+'px "Yu Gothic UI",sans-serif';
    const dx=ctx.measureText(text).width/2+3,dy=size/2+3;
    const places=center?[[0,0],[0,17],[0,-17],[26,0],[-26,0],[0,-32],[0,32]]:[[dx+11,-10],[-dx-11,-10],[dx+11,11],[-dx-11,11],[0,-23],[0,23]];
    for(const [i,j] of places){
      const a=u+i,b=v+j;
      if(a-dx<6||a+dx>w-10||b-dy<19||b+dy>h-9||a>w-72&&b<80||a<197&&b>h-53||a<67&&b<257)continue;
      if(!reserve(a,b,dx,dy))continue;
      ctx.textBaseline='middle';ctx.textAlign='center';
      ctx.lineWidth=3;ctx.strokeStyle=c.halo;ctx.strokeText(text,a,b);ctx.fillStyle=color;ctx.fillText(text,a,b);return true;
    }
  };
  ctx.save();ctx.lineJoin='round';ctx.lineCap='round';ctx.fillStyle=L.depths?c.unknown:c.deep;ctx.fillRect(0,0,w,h);
  drawChartBathymetry(ctx,sim,f);
  if(chart?.hazards)drawBanks(ctx,chart.hazards,x,y,w,h,true,en);
  drawShore(ctx,geo,f);
  for(const [u,v,text] of islands){
    ctx.beginPath();ctx.arc(u,v,3.4,0,Math.PI*2);
    ctx.strokeStyle=c.halo;ctx.lineWidth=2.6;ctx.stroke();
    ctx.fillStyle=c.landText;ctx.fill();
    label(u,v,text,c.landText,14,false,true);
  }
  for(const obj of f.details?.objects??[]){
    const {kind,name,points}=obj;
    if(!points?.length)continue;
    if((kind==='pipe'||kind==='cable')&&!L.lines||kind==='bottom'&&!L.bottom)continue;
    const ring=mapRing(points),p=ring[0],a=x(p),b=y(p);
    if(kind==='tidal')line(ring,c.shore,.7,[2,3],true,c.dry);
    else if(kind==='pipe'||kind==='cable')line(ring,c.lane,1.5,kind==='pipe'?[7,2,1,2]:[2,4]);
    else if(kind==='bottom'){if(m>.055)label(a,b,en?(name==='砂'?'Sand':'Mud'):name,c.muted,12,true);}
    else if(visible(a,b)){
      ctx.beginPath();ctx.arc(a,b,7,0,2*Math.PI);ctx.strokeStyle=c.lane;ctx.lineWidth=1.8;ctx.stroke();
      ctx.fillStyle=c.ink;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 13px sans-serif';ctx.fillText('×',a,b);
      if(m>.04)label(a,b,kind==='wreck'?(en?'Wreck':'沈船'):(en?'Obstruction':'障害物'),c.lane,12);
    }
  }
  grid(ctx,f,reserve);
  if(tokyo){
    for(const r of [...routes,...bayPassages]){
      const ring=r.ring;
      for(let i=0;i<ring.length;i++)line([ring[i],ring[(i+1)%ring.length]],c.lane,1.55,r.gates.includes(i)?[3,6]:[]);
    }
    line(centre,c.lane,1,[4,6]);line(entrance,c.muted,1,[6,5]);
    for(const wall of coastalWorks)line(wall.points,c.shore,2.3);
    if(L.restrictions)for(const a of [...bayAnchorages,...quarantine]){
      if(a.radius){ctx.beginPath();ctx.arc(x(a.center),y(a.center),a.radius*m,0,Math.PI*2);
        ctx.strokeStyle=c.lane;ctx.lineWidth=1;ctx.setLineDash([6,4]);ctx.stroke();ctx.setLineDash([]);}
      else line(a.ring,c.lane,1,[6,4],true,c.lane+'0c');
      if(m>.028)label(x(a.center),y(a.center),a.id|| (en?'Quarantine':'検疫'),c.lane,12,true);
    }
  }else if(foreign){
    reefOverlay(ctx,foreign,x,y);
    for(const l of foreign.lines)line(l.points,c.lane,l.deep?2:1.25,l.dash?[5,4]:[],l.loop,l.fill?c.lane+'22':null);
    if(L.restrictions)for(const r of chart.avoidance??[])line(mapRing(r),c.lane,1.5,[6,4],true,c.lane+'20');
    for(const s of foreign.shoals){
      ctx.beginPath();ctx.arc(x(s),y(s),5,0,2*Math.PI);ctx.strokeStyle=c.danger;ctx.stroke();
      label(x(s),y(s),en?s.en??s.name:s.name??s.en,c.danger,12);
    }
  }else{
    const lanes=setoFairways();
    for(const r of lanes.routes){
      for(const ring of r.rings)line(ring,c.lane,1.5,[],true);
      line(r.center,c.lane,1,[4,4]);
    }
    line(lanes.divider,c.lane,2);
    if(L.restrictions)for(const o of oysterAreas)line(o.ring,c.lane,1,[3,4],true,c.lane+'21');
  }
  const [left,top,right,bottom]=geo.bounds;
  const screenRect=([l,t,r,b])=>[x({x:l}),y({z:t}),(r-l)*m,(b-t)*m];
  if(x({x:left})>0||x({x:right})<w||y({z:top})>0||y({z:bottom})<h){
    ctx.beginPath();ctx.rect(0,0,w,h);const [a,b,r,t]=screenRect(geo.bounds);ctx.rect(a+r,b,-r,t);masked(ctx,c);
  }
  for(const box of geo.closed??[]){ctx.beginPath();ctx.rect(...screenRect(box));masked(ctx,c);}
  if(guide){
    line(guide.path,c.plan,2.2,[10,4]);
    const used=new Set();
    const leg=i=>{
      const a=guide.path[i-1],b=guide.path[i],active=i===guide.index;
      const pt=visiblePart(a,b,x,y,w,h,active?.01:55);
      if(!pt)return;
      const name=courseText(active?guide.current:courseOf(a,b));
      if(used.has(name))return;
      for(const t of [.5,.28,.74,.12,.88]){
        const [u,v]=pt(t);
        if(label(u,v,name,c.plan,14,false,true)){used.add(name);break;}
      }
    };
    leg(guide.index);
    for(let i=1;i<guide.path.length;i++)if(i!==guide.index)leg(i);
  }
  if(L.traffic)drawNetBuoys(ctx,sim,f,L.names?label:null);
  const markHits=[];
  for(const p of visibleMarks.sort((a,b)=>Number(b.type==='lighthouse')-Number(a.type==='lighthouse'))){
    const u=x(p),v=y(p);
    if(markHits.some(q=>Math.hypot(q.x-u,q.y-v)<(m<.03?14:9)))continue;
    mark(ctx,u,v,p,c);markHits.push({x:u,y:v,mark:p});
    if(p.type==='lighthouse'||m>.075){
      const name=en?markName(p,true):p.name??p.en;
      label(u,v,m>.17&&p.light?name+' · '+chartLight(p,en):name,c.ink,12,false,true);
    }
  }
  if(L.names)for(const p of names)label(x(p),y(p),en?p.en??p.name:p.ja??p.name,c.landText,15,true,true);
  if(L.current&&sim.current&&visible(x(sim.own),y(sim.own))){
    // Local set at the ship only, never an invented gridded current field.
    const {vx,vz}=sim.current;
    if(Math.hypot(vx,vz)>.001){
      const u=x(sim.own)+35,v=y(sim.own)+18;
      ctx.save();ctx.translate(u,v);ctx.rotate(Math.atan2(vx,-vz));
      ctx.beginPath();ctx.moveTo(0,12);ctx.lineTo(0,-12);ctx.moveTo(-6,-4);ctx.lineTo(0,-12);ctx.lineTo(6,-4);
      ctx.lineWidth=5;ctx.strokeStyle=c.halo;ctx.stroke();ctx.lineWidth=2;ctx.strokeStyle=c.trail;ctx.stroke();ctx.restore();
      label(u,v+21,en?'Set':'流向',c.trail,11,true,true);
    }
  }
  if(L.names)f.paintIslands?.(reserve);
  const hits=drawChartMotion(ctx,sim,f);
  compassScale(ctx,f);ctx.restore();
  return {hits,markHits,guide};
}
