import {courseOf,courseText} from './passage.js';

// Match the leaders to the rendered trace in the 3D camera. Entrance,
// pilot and channel references sit beside the red/white divider.
export const courseHeight=guide=>guide?.supplementary||guide?.axis ? .35 : 1.9;

// Clip before picking the label anchor: both ends of a long leg may be off-screen.
export function visiblePart(a,b,x,y,w,h,minLength=4){
  const u=x(a),v=y(a),dx=x(b)-u,dy=y(b)-v;
  let lo=0,hi=1;
  for(const [p,d,end] of [[u,dx,w],[v,dy,h]]){
    if(!d){if(p<0||p>end)return;continue;}
    const s=-p/d,t=(end-p)/d;
    lo=Math.max(lo,Math.min(s,t));hi=Math.min(hi,Math.max(s,t));
  }
  if((hi-lo)*Math.hypot(dx,dy)<minLength)return;
  return f=>[u+dx*(lo+f*(hi-lo)),v+dy*(lo+f*(hi-lo))];
}

export function courseBadge(ctx,text,active,u,v,tx,ty,half,height=9){
  const tint=active?'#8ff3e1':'#e1eff6';
  ctx.strokeStyle=tint;ctx.beginPath();ctx.moveTo(u,v);ctx.lineTo(tx,ty);ctx.stroke();
  ctx.beginPath();
  if(ctx.roundRect)ctx.roundRect(tx-half+.5,ty-height+.5,2*half-1,2*height-1,4);
  else ctx.rect(tx-half+.5,ty-height+.5,2*half-1,2*height-1);
  ctx.fillStyle='#072536';ctx.fill();
  if(active)ctx.stroke();
  ctx.fillStyle=tint;ctx.fillText(text,tx,ty);
}

export function courseLabels(ctx,sim,guide,{w,h,x,y,marks,occupied,full=false,sections}){
  if(!guide)return;
  const {path,index,current}=guide,placed=[],symbols=[],activeText=courseText(current);
  function reserve(p,r){
    const a=x(p),b=y(p);
    if(a>=0&&a<=w&&b>=0&&b<=h)symbols.push({a,b,r,self:p===sim.own});
  }
  reserve(sim.own,14);
  for(const p of sim.traffic)if(p.active)reserve(p,7);
  for(const p of marks)reserve(p,5);
  const overlaps=(u,v,rx,ry)=>symbols.some(({a,b,r})=>Math.abs(u-a)<rx+r&&Math.abs(v-b)<ry+r);
  const size=full?12:w<240?10:11;
  ctx.save();ctx.font='bold '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.setLineDash([]);ctx.lineWidth=1;
  function place(i,a,b){
    // A fitted one-degree bend can be shorter than one pixel at chart
    // scale. Give its active course the first chance to occupy the margin.
    const active=i===index,point=visiblePart(a,b,x,y,w,h,active ? .01 : 4);
    if(!point)return;
    const text=active?activeText:courseText(courseOf(path[i-1],path[i]));
    if((!active&&activeText===text)||placed.some(p=>p.text===text))return;
    const half=Math.ceil(ctx.measureText(text).width/2)+4;
    const spots=[[0,-15],[half+9,0],[-half-9,0],[0,15],[0,-31],[0,31]];
    // On a short landscape chart the buoy chain can fill the whole centre.
    for(const d of [half+21,half+34,half+48])for(const dy of [0,-12,10])spots.push([d,dy],[-d,dy]);
    for(const f of [.5,.27,.73,.12,.88,.6,.4]){
      const [u,v]=point(f);
      // The own-ship symbol is painted over the leader, never over its number.
      const crowded=symbols.some(p=>!p.self&&Math.hypot(u-p.a,v-p.b)<4);
      if(crowded&&!active)continue;
      for(const [dx,dy] of spots){
        const tx=Math.round(u+dx),ty=Math.round(v+dy);
        if(tx<half+3||tx>w-half-3||ty<11||ty>h-11||
          ty<33&&tx<half+w*.25+14||tx>w-half-33&&ty<45||
          !full&&(ty>h-40||tx>w-half-38&&ty>h-66))continue;
        if(overlaps(tx,ty,half,9)||occupied.some(r=>Math.abs(tx-r.tx)<half+r.half+2&&Math.abs(ty-r.ty)<19)||
          placed.some(p=>Math.hypot(tx-p.tx,ty-p.ty)<(full?86:58)))continue;
        occupied.push({tx,ty,half});placed.push({tx,ty,text});
        // At full chart scale even an entire approach can shrink under
        // its buoy. Start that short leader outside the symbol.
        const trim=crowded?11/Math.hypot(tx-u,ty-v):0;
        courseBadge(ctx,text,active,u+(tx-u)*trim,v+(ty-v)*trim,tx,ty,half);
        return;
      }
    }
  }
  // Give the current segment first choice of space. Never annotate a gap in
  // the depth-checked guide or an opposing route.
  const limit=full?8:2;
  if(sections){
    for(const s of sections){
      if(placed.length>=limit)break;
      if(s.leg>=index)place(s.leg,s.from,s.to);
    }
  }else for(let i=index;i<path.length&&placed.length<limit;i++)place(i,path[i-1],path[i]);
  ctx.restore();
}
