import {bridges,limits,signals,itineraries} from './western.js';
import {oysterAreas} from './oysters.js';
import {westernMarks} from './west-marks.js';
import {project} from './coordinates.js';
import {kanmonTransits,transitFor} from './kanmon-transits.js';
import {axisEnd} from './transit-lines.js';
import {courseText} from './passage.js';
import {depthChart,routeDepthSections,shoalOverlay} from './depth-chart.js';
import {perimeter} from './limits.js';
let coast;
export function westChart(ctx,w,h,sim,en,zoom,full=false){
  if(!coast){
    coast=new Path2D();
    for(const r of sim.west.geography.polygons){
      coast.moveTo(...r[0]);for(let i=1;i<r.length;i++)coast.lineTo(...r[i]);
      coast.closePath();
    }
  }
  const {own,west:v}=sim,{path,nav}=v;
  let cx=own.x,cz=own.z,m=h/18000*2**zoom;
  if(full){
    const xs=path.map(a=>a.x),zs=path.map(a=>a.z);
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
  ctx.save();
  ctx.translate(w/2-cx*m,h/2-cz*m);ctx.scale(m,m);
  ctx.fillStyle='#3e6766';ctx.fill(coast);ctx.lineWidth=.95/m;ctx.strokeStyle='#8cb6a9';ctx.stroke(coast);
  ctx.restore();
  depthChart(ctx,sim,w,h,m,a=>(a-cx)*m+w/2,b=>(b-cz)*m+h/2,en);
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
  if(m>.003)for(const r of oysterAreas){
    line(r.ring,'#f6bc56',1,[3,2],true);ctx.fillStyle='#ffb73950';ctx.fill();
    if(m>.11)label(x(r.ring[0]),y(r.ring[0])-4,en?'Oysters '+r.id:r.name,'#ffde78',10);
  }
  for(const r of limits)line(r,'#ff7364',1.5,[],true);
  if(full)for(const [id,row] of Object.entries(itineraries)){
    if(sim.mode!==id)line(row.points.map(q=>project(...q)),'#bedceb66',1,[3,5]);
  }
  for(const b of bridges){
    const angle=b.bearing*Math.PI/180;
    line([-1,1].map(s=>({x:b.x+s*b.length/2*Math.sin(angle),z:b.z-s*b.length/2*Math.cos(angle)})),'#cbb095',2);
    if((full&&m>.004)||(!full&&(m>.065||!b.name.includes('来島'))))label(x(b),y(b)-7,en?b.en:b.name,'#f4dba9',full?14:10);
  }
  if(v.westPath)line(v.path===v.main?v.westPath:v.main,'#728c99',1,[2,4]);
  if(!sim.freeSailing){
    // Never draw the white guide under a shoal or a gap in depth coverage.
    ctx.beginPath();
    for(const {from,to} of routeDepthSections(path,own.spec).known){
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
        const tag=(en?r.id:r.name)+' '+courseText(r.bearing);
        const a=x(r.front),b=y(r.front);
        const targetX=a+sign*(full?98:62),targetY=b+({'oseto-no-1':39,'oseto-no-2':16,'oseto-no-3':-12,hikoshima:-20,shimonoseki:-30}[r.id]??0);
        ctx.strokeStyle=tint;ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(targetX-sign*43,targetY-4);ctx.stroke();
        label(targetX,targetY,full||m>.04?tag:courseText(r.bearing),tint,full?13:10);
      }
    }
  }
  line(sim.trail,'#4fe9f9',2);
  for(let i=0;i<path.length;i++){
    const p=path[i];ctx.fillStyle=nav.i===i?'#ffd478':'#d8f8ff';
    ctx.beginPath();ctx.arc(x(p),y(p),i===nav.i?4:1.6,0,Math.PI*2);ctx.fill();
  }
  if(!sim.freeSailing)shoalOverlay(ctx,path,own.spec,w,h,a=>(a-cx)*m+w/2,b=>(b-cz)*m+h/2,en,full);
  if(m>.005){
    for(const p of westernMarks){
      const a=x(p),b=y(p);
      if(a<0||b<0||a>w||b>h)continue;
      ctx.fillStyle=({green:'#53fdac',red:'#ff765f',white:'#fdd984',striped:'#fff5e3'})[p.color];
      ctx.beginPath();ctx.arc(a,b,p.type==='lighthouse'?3.3:2.6,0,Math.PI*2);ctx.fill();
      if(p.color==='striped'){ctx.fillStyle='#fc5347';ctx.fillRect(a-1,b-2.5,2,5);}
      if(m>.03)label(a,b-6,p.name.match(/第(\d+)号/)?.[1]||p.name,'#fff',10);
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
    for(const [lon,lat,ja,eng] of names){const p=project(lon,lat);label(x(p),y(p),en?eng:ja,'#edf7f2',14);}
    label(x(path.at(-1)),y(path.at(-1))+24,v.loop?(en?'Start / Finish':'起終点'):(en?'End':'終点'),'#ffde8d',14);
  }
  for(const t of sim.traffic)if(t.active){ctx.fillStyle=t.spec.jcg?'#86bcff':'#95dace';ctx.fillRect(x(t)-2,y(t)-2,4,4);}
  ctx.save();ctx.translate(x(own),y(own));ctx.rotate(own.heading);
  ctx.fillStyle='#ffcf69';ctx.strokeStyle='#132e3b';ctx.lineWidth=1.8;
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(7,10);ctx.lineTo(0,5);ctx.lineTo(-7,10);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
  const yard=[50,100,250,500,1000,2000,5000,10000,25000,50000,100000].filter(n=>n*.9144*m<w*.25).at(-1)||50;
  ctx.fillStyle='#f3f9ff';ctx.fillRect(11,22,yard*.9144*m,1.4);
  label(39,17,yard.toLocaleString('en-US')+' yd');label(w-20,17,'N ↑');
}
export function drawVoyage(canvas,sim,en){
  const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight;
  const r=Math.min(2,devicePixelRatio||1);
  canvas.width=w*r;canvas.height=h*r;ctx.scale(r,r);westChart(ctx,w,h,sim,en,0,true);
}
