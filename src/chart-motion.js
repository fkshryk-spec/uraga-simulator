import {groundVector,targetVector} from './cpa.js';
import {reportFor} from './traffic-labels.js';
import {collectTracks,eachLeg} from './track-paths.js';

// North up. As in IMO SN.1/Circ.243/Rev.2, annex 1, tables 1 and 3,
// solid lines show heading, dashed vectors show motion over the ground.
// All coordinates here are CSS pixels, independent of the canvas backing size.
function stroke(ctx,color,width,dashes=[],halo){
  ctx.setLineDash(dashes);
  if(halo){
    ctx.strokeStyle=halo;ctx.lineWidth=width+2;ctx.stroke();
  }
  ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}

function headingLine(ctx,x,y,angle,start,end,color,width){
  const dx=Math.sin(angle),dy=-Math.cos(angle);
  ctx.beginPath();
  ctx.moveTo(x+dx*start,y+dy*start);
  ctx.lineTo(x+dx*end,y+dy*end);
  stroke(ctx,color,width);
}

function drawVector(ctx,x,y,velocity,frame,color,emphasized){
  if(!velocity)return;
  const {m,minutes=3,mini,colors}=frame;
  const dx=velocity[0]*60*minutes*m,dy=velocity[1]*60*minutes*m;
  const length=Math.hypot(dx,dy);
  // Never lengthen a subpixel vector or move an offscreen tip to the viewport edge.
  if(!Number.isFinite(length)||length<1)return;
  const ux=dx/length,uy=dy/length;
  const width=emphasized?(mini?1.8:2.35):(mini?1:1.45);
  const tipX=x+dx,tipY=y+dy;
  ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tipX,tipY);
  stroke(ctx,color,width,mini?[4,2.5]:[7,3.5],emphasized?colors.deep:null);

  // One mark per minute. At small scales omit intermediate marks as a set
  // instead of silently changing their time interval.
  const cap=Math.min(length*.28,(emphasized?6:4)*(mini?.72:1));
  function bar(px,py,r){
    ctx.moveTo(px-uy*r,py+ux*r);ctx.lineTo(px+uy*r,py-ux*r);
  }
  ctx.beginPath();
  if(length/minutes>=(mini?8:11)){
    for(let i=1;i<minutes;i++)bar(x+dx*i/minutes,y+dy*i/minutes,cap*.55);
  }
  // The terminal crossbar is exactly at the predicted position.
  bar(tipX,tipY,cap);
  const tip=cap*1.15;
  ctx.moveTo(tipX-ux*tip-uy*cap*.7,tipY-uy*tip+ux*cap*.7);
  ctx.lineTo(tipX,tipY);
  ctx.lineTo(tipX-ux*tip+uy*cap*.7,tipY-uy*tip-ux*cap*.7);
  stroke(ctx,color,width*.88,[],emphasized?colors.deep:null);
}

function drawOwn(ctx,sim,frame){
  const {own}=sim,{colors,m,w,h,mini}=frame;
  const x=frame.x(own),y=frame.y(own),angle=own.heading;
  const length=own.spec.length*m,beam=own.spec.beam*m;
  const small=length<(mini?11:17)||beam<2.5;
  headingLine(ctx,x,y,angle,0,Math.max(length*.6,Math.min(w,h)*.43),colors.ink,mini?1:1.25);
  drawVector(ctx,x,y,groundVector(sim)??groundVector(own),frame,colors.own,true);

  // The simulation positions a ship at midships. Preserve its exact footprint
  // even when a separate locator is needed to find it at overview scales.
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.beginPath();ctx.moveTo(0,-length/2);ctx.lineTo(beam/2,-length*.32);
  ctx.lineTo(beam/2,length/2);ctx.lineTo(-beam/2,length/2);ctx.lineTo(-beam/2,-length*.32);
  ctx.closePath();
  stroke(ctx,colors.own,small?1:2,[],small?null:colors.deep);
  if(small){
    const r=mini?6:9;
    ctx.beginPath();
    for(const radius of [r,r*.55]){
      ctx.moveTo(radius,0);ctx.arc(0,0,radius,0,2*Math.PI);
    }
    stroke(ctx,colors.own,1.5,[],colors.deep);
  }
  ctx.restore();
}

function drawTarget(ctx,sim,hit,frame){
  const {x,y,ship}=hit,{selected,colors,mini}=frame;
  const pinned=ship===selected;
  const danger=sim.contactAlert?.id!=null&&ship.id===sim.contactAlert.id;
  const strong=pinned||danger;
  const color=danger?colors.danger:pinned?colors.selected:colors.ais;
  const report=reportFor(sim,ship),velocity=targetVector(sim,ship,report);
  const size=(strong?9:6.5)*(mini?.68:1);
  // An unavailable original AIS heading can be replaced by COG at ingestion.
  // Don't label that fallback, or a substituted zero, as a measured heading.
  const valid=v=>Number.isFinite(v)&&v>=0&&v<360;
  const headingKnown=Number.isFinite(ship.heading)&&(!report||valid(report.heading));
  const moving=velocity&&(velocity[0]||velocity[1]);
  const angle=headingKnown?ship.heading:moving?Math.atan2(velocity[0],-velocity[1]):
    valid(report?.cog)?report.cog*Math.PI/180:null;
  if(headingKnown&&(moving||pinned))headingLine(ctx,x,y,angle,size,size*5,color,mini?.75:1);
  drawVector(ctx,x,y,velocity,frame,color,strong);
  ctx.save();ctx.translate(x,y);ctx.rotate(angle??0);
  ctx.beginPath();ctx.moveTo(0,-size);ctx.lineTo(size*.56,size);ctx.lineTo(-size*.56,size);ctx.closePath();
  ctx.fillStyle=danger?color:colors.deep;ctx.fill();
  if(angle==null){ctx.moveTo(-size*.76,0);ctx.lineTo(size*.76,0);}
  stroke(ctx,color,strong?2:mini?1:1.4);
  ctx.restore();
  if(pinned){
    const r=size*1.7;
    ctx.beginPath();
    for(const a of [-1,1])for(const b of [-1,1]){
      ctx.moveTo(x+a*r*.5,y+b*r);ctx.lineTo(x+a*r,y+b*r);ctx.lineTo(x+a*r,y+b*r*.5);
    }
    stroke(ctx,colors.selected,mini?1.5:2.1,[],colors.deep);
  }
}

function drawTrails(ctx,sim,frame,hits){
  const {x,y,colors,mini}=frame;
  if(sim.trail?.length){
    ctx.beginPath();ctx.moveTo(x(sim.trail[0]),y(sim.trail[0]));
    for(let i=1;i<sim.trail.length;i++)ctx.lineTo(x(sim.trail[i]),y(sim.trail[i]));
    ctx.lineTo(x(sim.own),y(sim.own));
    stroke(ctx,colors.trail,mini?1.45:2);
  }
  // Honour the same track duration and AIS gaps as the bridge and 3D view.
  const minutes=Number(globalThis.document?.getElementById('trackMinutes')?.value??30);
  if(!minutes||!hits.length)return;
  for(const track of collectTracks(sim,hits.map(hit=>hit.ship),minutes)){
    ctx.beginPath();
    eachLeg(track,(a,b)=>{ctx.moveTo(x(a),y(a));ctx.lineTo(x(b),y(b));});
    stroke(ctx,colors.muted,mini?1:1.2,track.observed?[]:[2,3]);
  }
}

// Training overlays follow their model boat, never an AIS-reported net.
// A thin dotted span stays to scale and is omitted when smaller than a target.
function drawFishingGear(ctx,{x,y,ship},{m,mini,colors}){
  const {length,bearing,kind}=ship.gear;
  const half=length*m/2;
  if(half<(mini?5:8))return;
  const angle=bearing*Math.PI/180,dx=Math.sin(angle)*half,dy=-Math.cos(angle)*half;
  ctx.beginPath();ctx.moveTo(x-dx,y-dy);ctx.lineTo(x+dx,y+dy);
  stroke(ctx,colors.danger,mini?1:1.6,[3,3],colors.halo);
  ctx.setLineDash([]);
  for(const sign of [-1,1]){
    ctx.beginPath();ctx.arc(x+sign*dx,y+sign*dy,mini?2:3,0,2*Math.PI);
    ctx.fillStyle=kind==='komase'?'#e49827':sign===1?'#d53740':'#148658';
    ctx.fill();stroke(ctx,colors.muted,1);
  }
}

export function drawChartMotion(ctx,sim,frame){
  const {w,h,traffic,trails,selected}=frame,hits=[];
  if(traffic)for(const ship of sim.traffic){
    if(ship.active===false||ship.reference)continue;
    const x=frame.x(ship),y=frame.y(ship);
    if(x>=0&&x<=w&&y>=0&&y<=h)hits.push({x,y,ship});
  }
  ctx.save();
  ctx.lineJoin='round';ctx.lineCap='round';
  if(trails)drawTrails(ctx,sim,frame,hits);
  for(const hit of hits)if(hit.ship.gear)drawFishingGear(ctx,hit,frame);
  for(const hit of hits)if(hit.ship!==selected)drawTarget(ctx,sim,hit,frame);
  const pick=selected&&hits.find(hit=>hit.ship===selected);
  if(pick)drawTarget(ctx,sim,pick,frame);
  drawOwn(ctx,sim,frame);
  ctx.restore();
  return hits;
}
