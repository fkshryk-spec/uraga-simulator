import {KNOT} from './units.js';
import {signalAt,topmark} from './mark-signals.js';
import {vesselLighting} from './vessel-signals.js';
import {latitude,longitude,mercator,rad} from './watch-geo.js';

const tint={red:'#ff7155',white:'#fff5d7',green:'#56f6a5'};
function lamp(ctx,x,y,color,size){
  ctx.save();
  ctx.shadowBlur=size*3;ctx.shadowColor=ctx.fillStyle=color;
  ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);ctx.fill();
  ctx.restore();
}
function symbol(ctx,x,y,kind,fill,d){
  ctx.fillStyle=fill;ctx.lineWidth=.85;ctx.strokeStyle=fill==='#101821'?'#c3d6de':'#1b3041';
  ctx.beginPath();
  if(kind==='B')ctx.arc(x,y,d,0,Math.PI*2);
  else if(kind==='C')ctx.rect(x-d,y-d*1.4,d*2,d*2.8);
  else if(kind==='D'){
    ctx.moveTo(x,y-d*1.25);ctx.lineTo(x+d,y);ctx.lineTo(x,y+d*1.25);ctx.lineTo(x-d,y);
  }else if(kind==='H'){
    ctx.moveTo(x-d,y-d);ctx.lineTo(x+d,y-d);ctx.lineTo(x-d,y+d);ctx.lineTo(x+d,y+d);
  }else{
    ctx.moveTo(x,y-d*1.25);ctx.lineTo(x+d,y+d);ctx.lineTo(x-d,y+d);
  }
  ctx.closePath();ctx.fill();ctx.stroke();
}
// Miniatures for the chart. The simulated bridge view carries the sector lights.
export function watchSignals(ctx,cam,hits,chosen,night){
  for(const p of hits){
    const s=p.ship;
    if(![1,2,3,4,6,7].includes(s.navStatus)||p.length<43&&s!==chosen)continue;
    const lights=vesselLighting({navStatus:s.navStatus,speed:s.sog*KNOT,spec:{length:s.length}});
    const stack=night?lights.special:lights.shapes;
    const x=p.x+p.beam*.5+5,y=p.y-p.up*.4-4;
    if(night&&lights.anchor)lamp(ctx,p.x+p.u*.3,p.y+p.v*.3-4,tint.white,2.5);
    for(let i=0;i<stack.length;i++){
      const py=y-i*8;
      if(night)lamp(ctx,x,py,({R:tint.red,W:tint.white,G:tint.green})[stack[stack.length-i-1]],2.6);
      else symbol(ctx,x,py,stack[stack.length-i-1],'#101821',2.8);
    }
  }
}

export function drawMarks(ctx,cam,marks,epoch,night){
  if(cam.zoom<11.7)return;
  const large=cam.zoom>13.5;
  for(const m of marks){
    if(m.type==='virtual')continue;
    const [x,y]=cam.project(m.x,m.y);
    if(x<0||y<0||x>cam.width||y>cam.height)continue;
    const tower=m.type==='lighthouse';
    const paint=tint[m.color]||tint.red;
    const h=tower?large?19:12:large?11:6;
    ctx.fillStyle='#071d2c';ctx.fillRect(x-4,y-1,8,2);
    ctx.fillStyle=paint;ctx.fillRect(x-2,y-h,4,h);
    if(m.color==='striped'){ctx.fillStyle='white';ctx.fillRect(x-1,y-h,2,h);}
    if(tower){ctx.fillStyle='#243549';ctx.fillRect(x-4,y-h-1,8,3);}
    else if(m.type==='buoy'||m.type==='beacon'){
      const head=topmark(m.color);
      if(head)symbol(ctx,x,y-h-2,head==='sphere'?'B':head==='cone'?'T':'C',paint,large?3:2);
    }
    if(night&&m.light){
      const bearing=(Math.atan2((m.lon-longitude(cam.x))*Math.cos(m.lat*rad),m.lat-latitude(cam.y))/rad+360)%360;
      const c=signalAt(m.light,epoch/1000,bearing,epoch);
      if(c)lamp(ctx,x,y-h-2,tint[c]||tint.white,tower?4:3);
    }
  }
}
export const prepareMarks=marks=>marks.map(m=>({...m,...mercator(m.lon,m.lat)}));
