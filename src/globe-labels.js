import {watchPlace} from './watch-language.js';
import {mercator,latitude,longitude} from './watch-geo.js';
import {smooth,restricted,nearestArea} from './globe-geo.js';

import ports from '../data/harbour-index.json' with {type:'json'};
import {prepareHull} from './watch-vessels.js';

// Fictional traffic for the far view. No stored MMSIs, routes or recorded positions.
const passages=[[143,33,58],[136,31.7,245],[128,29,40],[127.6,33,187],[124,30,358],[119,19,202],
  [115,12,38],[109,5,51],[99,6,125],[86,5,93],[65,10,264],[55,14,254],[41,16.4,148],
  [14.6,35.1,80],[4,37.3,255],[-10.4,39,10],[-12,48,206],[-29,47,267],[-55,43,40],[-70,37,195],
  [-75,29,176],[-85,23,90],[-83,6,31],[-121,29,307],[-140,40,60],[-166,49,83],[167,47,251],[153,39,212],
  [156,-31,184],[113,-27,167],[167,-38,109],[43,-20,183],[20,-36,94],[-41,-23,246],[-77,-22,10]];
export function exampleTraffic(at){
 return passages.map(([lon,lat],i)=>{
   const origin=mercator(lon,lat),type=[70,80,60,70,70][i%5],length=[240,178,138,200,96][i%5];
   return {...prepareHull({lon,lat,origin,...origin,type,length,beam:length*.158,sog:10+i%8,cog:passages[i][2],
    heading:passages[i][2],seen:at,id:'atlas-'+i,name:'SIM '+String(i+1).padStart(2,'0'),observed:false,source:'sim'})};
 });
}

export function atlasPoints(stops,globeAreas){
 const points=[],names=new Set();
 function add(p){
   if(!Number.isFinite(p.lat)||!Number.isFinite(p.lon)||restricted(p.lon,p.lat))return;
   if(names.has(p.name))return;
   names.add(p.name);points.push({...p,...mercator(p.lon,p.lat)});
 }
 for(const [i,[name,en,lon,lat]] of stops.entries()){
   if(i===27)continue;
   // Some legacy vista centres are tens of km from the preset start.
   // Match their named channel first, but never promote unnamed neighbours.
   const match=nearestArea(globeAreas,lon,lat)||
     globeAreas.find(a=>a.name===name||a.name.startsWith(name+'港')||a.name.startsWith(name+'・'));
   add({name,en,lon,lat,i,id:match?.id,part:match?.part,kind:match?.kind,major:true});
 }
 for(const p of globeAreas)add(p);
 for(const [,name,lon,lat,,en] of ports)add({name,en,lon,lat});
 return points;
}
export const sailingAt=(areas,lon,lat)=>restricted(lon,lat)?null:nearestArea(areas,lon,lat);
export function placeLabels(ctx,cam,project,points,marks,locale,block,active){
 const w=cam.width,h=cam.height,used=block.slice(),hits=[],seen=new Set();
 ctx.save();ctx.textBaseline='middle';ctx.lineJoin='round';
 function show(p,light=false){
   if(seen.has(p.name)||!p.name||(!light&&!p.major&&cam.zoom<(p.id?3.6:6.6)))return;
   if(restricted(p.lon,p.lat))return;
   const xy=project(p.lon,p.lat);if(!xy)return;
   const [x,y]=xy;
   if(y<21||x<9||y>h-45||x>w-9)return;
   const text=locale?watchPlace(p):p.name;
   if(!text)return;
   ctx.font=(light?'500 12px':'600 13px')+' system-ui';
   const width=ctx.measureText(text).width+14;
   for(const [ox,oy] of [[10,-12],[-width-10,-12],[10,13]]){
     const l=x+ox,r=l+width,t=y+oy-11,b=t+22;
     if(l<6||r>w-6||t<6||b>h-38||used.some(d=>d[0]<Math.max(x+6,r)+6&&d[2]>Math.min(x-6,l)-6&&d[1]<b+7&&d[3]>t-7))continue;
     const L=Math.min(l,x-5),R=Math.max(r,x+5);
     used.push([L,t,R,b]);seen.add(p.name);
     ctx.strokeStyle='#071826db';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(ox>0?l:r,t+11);ctx.stroke();
     ctx.strokeStyle='#b1def2aa';ctx.lineWidth=1;ctx.stroke();
     ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4);ctx.lineWidth=1.3;
     ctx.fillStyle=light?'#ffe5a7':p.id?'#76f5d9':'#aac7db';ctx.strokeStyle='#0b253d';ctx.fillRect(-3.5,-3.5,7,7);ctx.strokeRect(-3.5,-3.5,7,7);ctx.restore();
     ctx.beginPath();ctx.roundRect(l,t,width,22,5);ctx.fillStyle=active===p?'#135661f5':'#041824c4';ctx.fill();
     ctx.fillStyle=light?'#ffe5a7':p.id?'#bdfff2':'#eef5ff';ctx.fillText(text,l+7,t+11);
     hits.push({p,L,R,t:Math.min(t,y-6),b:Math.max(b,y+6),light});break;
   }
 }
 if(active)show(active);
 if(cam.zoom>=12.2)for(const m of marks)if((m.type==='lighthouse'||cam.zoom>=14&&m.type==='beacon')&&!seen.has(m.name)){
   if(!Number.isFinite(m.lon)||!Number.isFinite(m.lat))continue;
   show(m,true);
 }
 for(const p of points){if(hits.length>=(cam.zoom<3.3?7:16))break;show(p);}
 ctx.restore();
 return (x,y)=>hits.find(o=>x>=o.L&&x<=o.R&&y>=o.t&&y<=o.b);
}
export function trails(ctx,project,ships,seconds,chosen,clock){
 ctx.save();ctx.lineWidth=1.55;ctx.lineCap='round';
 for(const ship of ships){
   const start=ship.origin;
   if(!start)continue;
   const current=project(ship.x,ship.y);
   if(!current)continue;
   if(ship===chosen&&ship.track?.length){
     let prior;
     for(const p of ship.track){
       const next=restricted(longitude(p.x),latitude(p.y))?null:project(p.x,p.y);
       if(p.time>clock)break;
       if(prior&&next&&!p.start&&clock-p.time<=3600000){
          ctx.strokeStyle='#89fff1';ctx.globalAlpha=.10+.75*smooth(1-(clock-p.time)/3600000);
          ctx.beginPath();ctx.moveTo(...prior);ctx.lineTo(...next);ctx.stroke();
       }
       prior=next;
     }
   }
   if(ship.replay||seconds<=0)continue;
   const then=project(start.x,start.y);
   if(!then||Math.hypot(then[0]-current[0],then[1]-current[1])<3)continue;
   const g=ctx.createLinearGradient(...then,...current);
   g.addColorStop(0,'transparent');g.addColorStop(1,ship===chosen?'#ffe39d':ship.color);
   ctx.globalAlpha=ship===chosen?.78:.34;ctx.strokeStyle=g;
   ctx.setLineDash([4,4]);ctx.beginPath();ctx.moveTo(...then);ctx.lineTo(...current);ctx.stroke();ctx.setLineDash([]);
 }
 ctx.restore();
}
