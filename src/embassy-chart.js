import stops from '../data/embassy-stops.json';
import {localXY} from './embassy-land.js';
const picture=new Image();picture.src='embassy/low.webp';
export function plot(el,a,leg,rings,site,marks,global){
  const c=el.getContext('2d'),w=el.width,h=el.height;
  c.fillStyle='#0c2b3a';c.fillRect(0,0,w,h);
  if(global&&picture.naturalWidth){
    c.globalAlpha=.58;c.drawImage(picture,0,0,w,h);c.globalAlpha=1;
  }
  const scale=w/15400,[east,south]=localXY(site,a.lat,a.lon);
  function xy(lat,lon){
    if(global)return [w*(lon+180)/360,h*(90-lat)/180];
    const [x,z]=localXY(site,lat,lon);
    return [w/2+(x-east)*scale,h/2+(z-south)*scale];
  }
  if(!global&&rings){
    c.fillStyle='#486754';c.strokeStyle='#a5be93';c.lineWidth=1.5;
    for(const ring of rings){
      c.beginPath();for(const [lon,lat] of ring)c.lineTo(...xy(lat,lon));c.fill();c.stroke();
    }
  }
  c.strokeStyle='#abc6df25';c.lineWidth=1;c.beginPath();
  for(let i=1;i<12;i++){c.moveTo(w*i/12,0);c.lineTo(w*i/12,h)}
  for(let i=1;i<6;i++){c.moveTo(0,h*i/6);c.lineTo(w,h*i/6)}
  c.stroke();
  const start=stops[leg.from].slice(1,3),goal=stops[leg.to].slice(1,3);
  let prev;
  c.beginPath();
  for(const point of [start,...leg.via,goal]){
    const [x,y]=xy(...point);
    if(prev&&global&&Math.abs(x-prev[0])>w/2){
      const delta=x<prev[0]?w:-w;
      c.lineTo(x+delta,y);c.moveTo(prev[0]-delta,prev[1]);
    }
    c.lineTo(x,y);prev=[x,y];
  }
  c.strokeStyle='#ffcf7c';c.lineWidth=3;if(leg.rail)c.setLineDash([6,6]);c.stroke();c.setLineDash([]);
  for(const point of [start,goal]){
    c.beginPath();c.arc(...xy(...point),5,0,Math.PI*2);c.fillStyle='#ffe7bd';c.fill();
  }
  c.fillStyle='#64baff';
  for(const mark of marks){const [x,y]=xy(mark.lat,mark.lon);c.beginPath();c.moveTo(x,y-8);c.lineTo(x+5,y+6);c.lineTo(x-5,y+6);c.fill()}
  c.beginPath();c.arc(...xy(a.lat,a.lon),8,0,Math.PI*2);c.fillStyle='#42ffda';c.fill();c.strokeStyle='#133442';c.stroke();
  c.font='bold 19px sans-serif';c.fillStyle='#f0f7ff';c.fillText(global?'世界　計画線':'近海　概略　↑ N',15,30);
  if(!global){c.fillStyle='white';c.fillRect(16,h-15,scale*2000,3);c.fillText('2 km',16,h-22)}
}
export function plotWind(el,v){
  el.hidden=!v;if(!v)return;
  const c=el.getContext('2d');
  c.clearRect(0,0,336,380);c.strokeStyle='#7a989b';c.lineWidth=2;c.beginPath();c.arc(168,107,85,0,2*Math.PI);c.stroke();
  c.fillStyle='white';c.font='18px sans-serif';c.fillText('N',162,19);
  const rows=[['真風',v.trueWind,'#72dedc'],['見かけの風',v.apparentWind,'#9ebffa'],['帆の力',v.force,'#ffbd65'],['圧流',v.leeway,'#ff9497'],['潮流',v.current,'#a1cf69'],['対地',v.ground,'#fcf9dd']];
  rows.forEach(([label,u,col],i)=>{
    const len=Math.min(83,i===2?u.mag/320:u.mag*7);
    c.fillStyle=col;
    if(len>.01){
      c.save();c.translate(168,107);c.rotate(u.deg*Math.PI/180);
      c.fillRect(-2,-len,4,len);c.beginPath();c.moveTo(-7,-len+2);c.lineTo(7,-len+2);c.lineTo(0,-len-10);c.fill();c.restore();
    }
    c.font='21px sans-serif';c.fillText(label,16,222+i*28);
    c.fillText((u.deg===null?'—':Math.round(u.deg)+'°')+'  '+(i===2?(u.mag/1000).toFixed(1)+' kN':u.mag.toFixed(1)+' m/s'),145,222+i*28);
  });
}
