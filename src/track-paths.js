import {trackContacts} from './traffic-labels.js';
import {traceFor} from './traffic-traces.js';

export function collectTracks(sim,candidates,minutes){
  const paths=[];
  if(minutes)for(const ship of trackContacts(sim,candidates)){
    const track=traceFor(ship,sim.time,minutes,sim.feed?.requestTrace);
    paths.push({...track,observed:!!ship.observed});
  }
  return paths;
}

// Do not join gaps or extend the last observed fix to a projected position.
export function eachLeg({points,from},draw){
  let previous;
  for(const p of points){
    if(p.time<from)continue;
    if(previous&&!p.start)draw(previous,p);
    previous=p;
  }
}

export function chartTracks(ctx,sim,x,y,w,h){
  const minutes=Number(document.getElementById('trackMinutes')?.value??30);
  if(!minutes)return;
  const visible=sim.traffic.filter(t=>t.active&&x(t)>=0&&x(t)<=w&&y(t)>=0&&y(t)<=h);
  ctx.save();
  ctx.strokeStyle='#ffda76';ctx.lineWidth=1.35;
  for(const track of collectTracks(sim,visible,minutes)){
    ctx.beginPath();ctx.setLineDash(track.observed?[]:[4,2]);
    let last;
    eachLeg(track,(a,b)=>{
      if(a!==last)ctx.moveTo(x(a),y(a));
      ctx.lineTo(x(b),y(b));last=b;
    });
    ctx.stroke();
  }
  ctx.restore();
}
