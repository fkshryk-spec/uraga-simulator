// Game limits only. The boxes do not assert real territorial boundaries.
// Deliberately stop before the opposite shore in these two port sandboxes.
// These are conservative gameplay cutoffs, not surveyed maritime borders.
export function closedAreas(mode,bounds,project){
  const [w,s,e,n]=bounds;
  const rectangles=mode==='singapore'?[[w,s,e,1.188]]:
    mode==='shenzhen'?[[w,s,114.246,n],[114.246,s,e,22.497]]:[];
  return rectangles.map(([a,b,c,d])=>{
    const from=project(a,d),to=project(c,b);
    return [from.x,from.z,to.x,to.z];
  });
}
export function availableSpace({x,z},bounds,closed=[]){
  const [w,n,e,s]=bounds;
  let distance=Math.min(x-w,e-x,z-n,s-z);
  for(const [left,top,right,bottom] of closed){
    const dx=Math.max(left-x,x-right),dz=Math.max(top-z,z-bottom);
    distance=Math.min(distance,dx<=0&&dz<=0?Math.max(dx,dz):Math.hypot(Math.max(0,dx),Math.max(0,dz)));
  }
  return distance;
}
export function perimeter(ctx,w,h,bounds,closed,X,Z,en){
  const [left,top,right,bottom]=bounds;
  const l=X(left),r=X(right),t=Z(top),b=Z(bottom);
  const boxes=[[l,t,r,b],...(closed??[]).map(([a,c,d,e])=>[X(a),Z(c),X(d),Z(e)])];
  if(l<0&&r>w&&t<0&&b>h&&boxes.length===1)return;
  ctx.save();
  const shade=(a,c,d,e,forbidden)=>{
    const x=Math.max(0,a),y=Math.max(0,c),u=Math.min(w,d),v=Math.min(h,e);
    if(u<=x||v<=y)return;
    ctx.save();ctx.beginPath();ctx.rect(x,y,u-x,v-y);ctx.clip();
    ctx.fillStyle='#441f31ab';ctx.fill();
    ctx.lineWidth=1.3;ctx.strokeStyle='#ff9b774d';ctx.beginPath();
    for(let i=x;i<=u+v-y;i+=12){ctx.moveTo(i,y);ctx.lineTo(i+y-v,v);}
    ctx.stroke();
    if(u-x>74&&v-y>20){
      ctx.font='bold 12px sans-serif';ctx.fillStyle='#ffddbf';ctx.textAlign='center';
      ctx.fillText(forbidden?(en?'No entry':'進入不可'):(en?'Outside':'エリア外'),(x+u)/2,(v+y)/2+4);
    }
    ctx.restore();
  };
  shade(0,0,w,t);shade(0,b,w,h);shade(0,t,l,b);shade(r,t,w,b);
  for(const inner of boxes.slice(1))shade(...inner,true);
  ctx.strokeStyle='#ffab71';ctx.setLineDash([8,4]);ctx.lineWidth=2;
  for(const [a,c,d,e] of boxes)ctx.strokeRect(a,c,d-a,e-c);
  ctx.restore();
}
