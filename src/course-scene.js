import {Vector3} from 'three';
import {bayMarks} from './bay-aids.js';
import {westernMarks} from './west-marks.js';
import {foreignFeatures} from './overseas.js';
import {courseOf,courseText} from './passage.js';
import {courseBadge,courseHeight,visiblePart} from './course-chart.js';

// Clip in camera space first. The active leg often starts behind the bridge,
// and a projected point behind the eye would put a label on the wrong side.
function legOnScreen(a,b,camera,w,h,clearance,height,active){
  const eye=p=>new Vector3(p.x,height,p.z).applyMatrix4(camera.matrixWorldInverse);
  const p=eye(a),q=eye(b);
  const near=-Math.max(camera.near,clearance),far=-Math.min(camera.far,5050*(1+camera.position.y*.0011));
  if(Math.min(p.z,q.z)>=near||Math.max(p.z,q.z)<=far)return;
  for(const [v,end] of [[p,q],[q,p]]){
    const z=Math.min(near,Math.max(far,v.z));
    if(v.z!==z)v.lerp(end,(z-v.z)/(end.z-v.z));
  }
  p.applyMatrix4(camera.projectionMatrix);q.applyMatrix4(camera.projectionMatrix);
  return visiblePart(p,q,v=>(1+v.x)*w/2,v=>(1-v.y)*h/2,w,h,active ? .75 : 4);
}

export function sceneCourses(ctx,sim,guide,camera,ships,{w,h,bow,plan,drawn,rects,panels,bottom}){
  const {path,index,current}=guide,v=sim.west,activeText=courseText(current);
  const marks=!v||v.geography.mode==='bay'?bayMarks:v.route.chart?foreignFeatures(v.route.chart).marks:westernMarks;
  const avoid=[],placed=[],p=new Vector3(),own=sim.own;
  // On the bridge the deck occludes the sea immediately below the camera.
  const clearance=bow?Math.max(2.8*own.spec.length,camera.position.y*15,90):0;
  function reserve(obj){
    p.set(obj.x,0,obj.z).project(camera);
    if(p.z>1||p.z< -1)return;
    const x=(1+p.x)*w/2,y=(1-p.y)*h/2;
    if(x< -w||x>w*2||y< -h||y>h*2)return;
    const pixels=h*camera.projectionMatrix.elements[5]/(2*Math.max(1,p.set(obj.x,0,obj.z).distanceTo(camera.position)));
    const r=obj.spec?obj.spec.length*.54:5;
    avoid.push({x,y,rx:Math.max(plan?4:8,pixels*r),ry:Math.max(plan?4:10,pixels*r*(plan?1:.64))});
  }
  if(plan)reserve(own);
  else if(!bow){
    // Project the hull's footprint rather than reserving a circle around
    // the whole ship, which would mask the track ahead when viewed astern.
    const s=Math.sin(own.heading),c=Math.cos(own.heading),{length,beam}=own.spec;
    let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity;
    for(const f of [-.51,.51])for(const u of [-.56,.56])for(const y of [0,.18]){
      p.set(own.x+length*f*s+beam*u*c,length*y,own.z-length*f*c+beam*u*s).project(camera);
      const x=(1+p.x)*w/2,v=(1-p.y)*h/2;
      l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,v);b=Math.max(b,v);
    }
    avoid.push({x:(l+r)/2,y:(t+b)/2,rx:(r-l)/2+6,ry:(b-t)/2+6});
  }
  for(const obj of ships)reserve(obj);
  for(const mark of marks)reserve(mark);
  const top=h<=530||w<=680?54:85;
  function covered(x,y,rx,ry){
    return x<rx+6||x>w-rx-6||y<top+ry||y>bottom-ry-7||
      panels.some(b=>b.width&&x>b.left-rx-4&&x<b.right+rx+4&&y>b.top-ry-4&&y<b.bottom+ry+4)||
      avoid.some(b=>Math.abs(b.x-x)<rx+b.rx&&Math.abs(b.y-y)<ry+b.ry)||
      rects.some(b=>Math.abs(b.x-x)<rx+110&&Math.abs(b.y-y)<ry+b.dh+4)||
      drawn.some(b=>Math.abs(b.x-x)<rx+85&&Math.abs(b.y-(b.lift||0)-y)<ry+15);
  }
  ctx.save();ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.font='bold '+(w<680?12:13)+'px system-ui,sans-serif';ctx.lineWidth=1;ctx.setLineDash([]);
  function place(i){
    const active=i===index,a=path[i-1],b=path[i];
    const point=legOnScreen(a,b,camera,w,h,clearance,courseHeight(guide),active);
    if(!point)return;
    const text=active?activeText:courseText(courseOf(a,b));
    if((!active&&activeText===text)||placed.some(d=>d.text===text))return;
    const half=Math.ceil(ctx.measureText(text).width/2)+6;
    // A short plan-view leg may be almost entirely under an AIS label.
    // Only the leader of the active leg may start under its edge.
    const gaps=plan?[15,47,78,107]:[15,40];
    for(const gap of gaps)for(const f of [.5,.68,.32,.83,.17,.94,.06,.975,.025]){
      const [x,y]=point(f);
      const crowded=covered(x,y,1,1);
      if(crowded&&!(active&&plan&&gap===gaps.at(-1)))continue;
      const offsets=crowded?[-13,13,0,-35,35,-54,54]:[-13,13,0];
      for(const dy of offsets)for(const side of [1,-1]){
        const tx=Math.round(x+side*(half+gap)),ty=Math.round(y+dy);
        if(covered(tx,ty,half,12)||placed.some(d=>Math.hypot(tx-d.tx,ty-d.ty)<110))continue;
        if(crowded&&covered((x+tx)/2,(y+ty)/2,1,1))continue;
        courseBadge(ctx,text,active,x,y,tx,ty,half,11);
        placed.push({tx,ty,text});
        return;
      }
    }
  }
  // At normal zoom the view is for conning, not for labelling the horizon.
  const limit=plan?5:2;
  for(let i=index;i<Math.min(path.length,index+(plan?90:8))&&placed.length<limit;i++)place(i);
  ctx.restore();
}
