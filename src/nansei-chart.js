import {nanseiIndex} from './offshore.js';
import ports from '../data/nansei-ports.json' with {type:'json'};

// A seven-stop itinerary view. Keep the local chart for detailed soundings,
// reef outlines, light symbols and the manoeuvring course in the harbour.
export function islandOverview(ctx,w,h,sim,en,coast){
  const {west:v,own}=sim,{chart}=v.route;
  const index=nanseiIndex(v.part),leg=Math.min(5,index);
  const [west,north,east,south]=v.geography.bounds;
  const side=w>=630&&h>280?Math.min(w*.39,402):0;
  const m=Math.min(Math.max(20,w-side-122)/(east-west),Math.max(30,h-78)/(south-north));
  const ox=(w-side-(east+west)*m)/2,oy=(h+7-(north+south)*m)/2;
  const local=ll=>chart.toLocal(...ll);
  const px=p=>ox+p.x*m,py=p=>oy+p.z*m;
  const stops=chart.stops.map(q=>local(q.approach[0]));
  const active=i=>i===leg||i===leg+1;
  function write(text,x,y,size,color='#ecffff',bold=false,align='left',limit=w){
    ctx.fillStyle=color;
    ctx.font=(bold?'bold ':'')+size+'px "Yu Gothic UI",sans-serif';
    ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(text,x,y,limit);
  }
  ctx.save();
  ctx.fillStyle='#082436';ctx.fillRect(0,0,w,h);
  ctx.strokeStyle='#11384b';ctx.lineWidth=1;
  ctx.beginPath();
  for(let lat=26;lat<=32;lat++){
    const y=py(local([129,lat]));
    ctx.moveTo(0,y);ctx.lineTo(w-side,y);
  }
  for(let lon=127;lon<=131;lon++){
    const x=px(local([lon,28]));
    ctx.moveTo(x,0);ctx.lineTo(x,h);
  }
  ctx.stroke();
  ctx.save();
  ctx.translate(ox,oy);ctx.scale(m,m);ctx.fillStyle='#4c8279';
  ctx.fill(coast);ctx.lineWidth=1/m;ctx.strokeStyle='#89bbb1';ctx.stroke(coast);
  ctx.restore();
  // Plot all six legs. The short Naha start shares the last part of leg six.
  for(let i=0;i<6;i++){
    ctx.beginPath();
    for(const ll of chart.legs[i]){
      const p=local(ll);ctx.lineTo(px(p),py(p));
    }
    ctx.lineWidth=i===leg?2.6:1.6;ctx.strokeStyle=i===leg?'#ffd675':'#72ced7';ctx.stroke();
  }
  const dots=(x,y,on)=>{
    ctx.beginPath();ctx.arc(x,y,on?5:4,0,Math.PI*2);
    ctx.fillStyle=on?'#ffd675':'#bef4f0';ctx.fill();
    ctx.lineWidth=1.6;ctx.strokeStyle='#102733';ctx.stroke();
  };
  // Alternate the labels on the southern islands and enforce vertical spacing.
  const last=[-100,-100],font=side?14:12;
  for(const [i,p] of stops.entries()){
    const pos=chart.stops[i],x=px(p),y=py(p),s=[0,1,0,1,0,1,1][i];
    const dx=s?1:-1;
    const text=(i+1)+'  '+(en?pos.en:pos.name);
    const ly=Math.max(y,last[s]+font+7),ty=Math.min(h-19,ly);
    last[s]=ty;
    const tx=x+dx*23;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.strokeStyle='#83c1c8';ctx.lineWidth=1;ctx.stroke();
    dots(x,y,active(i));
    write(text,tx+dx*4,ty,font,active(i)?'#ffe19a':'#e4f5fa',true,s?'left':'right',Math.max(30,s?w-side-tx-8:tx-8));
  }
  ctx.save();ctx.translate(px(own),py(own));ctx.rotate(own.heading);
  ctx.beginPath();ctx.moveTo(0,-12);ctx.lineTo(6,7);ctx.lineTo(0,3);ctx.lineTo(-6,7);ctx.closePath();
  ctx.fillStyle='#fff';ctx.fill();ctx.lineWidth=1.5;ctx.strokeStyle='#0c394d';ctx.stroke();ctx.restore();
  write(en?'Kagoshima – Okinawa':'鹿児島・沖縄航路',15,19,14,'#c7eeed',true);
  write('N ↑',w-side-13,19,13,'#c7eeed',true,'right');
  const bar=1852*100*m;
  ctx.fillStyle='#b6dce5';ctx.fillRect(15,h-16,bar,2);
  write('100 NM',15,h-27,11,'#b6dce5');
  if(side){
    const left=w-side,pad=left+24;
    ctx.fillStyle='#103448';ctx.fillRect(left,0,side,h);
    write(en?'Ports of call':'寄港地と岸壁',pad,27,17,'#efffff',true);
    const dy=Math.min(76,(h-90)/7);
    for(const [i,p] of chart.stops.entries()){
      const cy=48+(i+.5)*dy;
      if(i<6){
        ctx.fillStyle=i===leg?'#ffd675':'#47838e';ctx.fillRect(pad-1,cy,2,dy);
      }
      dots(pad,cy,active(i));
      write((i+1)+'   '+(en?p.en:p.name),pad+16,cy-(dy>41?9:0),15,active(i)?'#ffe19a':'#edffff',true);
      if(dy>41)write(en?ports[i].length+' m · depth '+ports[i].depth+' m':p.berth,pad+16,cy+12,12,'#b2d1dd',false,'left',side-55);
    }
    write(en?'Gold · selected leg   /   White · own ship':'黄線　選択区間　　白い矢印　自船',pad,h-20,12,'#ffe19a',true,'left',side-45);
  }
  ctx.restore();
}
