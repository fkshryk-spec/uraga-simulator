import {project} from './coordinates.js';
import {regions} from './world.js';

const compiled=new WeakMap();
export function crossings(route){
  const data=route.chart;
  if(!compiled.has(data.route)){
    const {label,direction}=regions[route.id];
    const stem=route.id==='suez'?'Suez':route.id==='gibraltar'?'Gibraltar':route.id;
    const way=route.id==='suez'?['S','N']:route.id==='gibraltar'?['W','E']:['1','2'];
    compiled.set(data.route,[data.route,data.opposite].filter(p=>p?.length>1).map((points,i)=>({
      id:stem+' '+way[i],
      from:'entry'+i,to:'ocean',points,name:label[0]+' '+(i?'対向':direction[0])
    })));
  }
  return compiled.get(data.route);
}

// Follow the simulated convoy in single file. Only the parallel canal and
// the lake carry an opposing track. No meeting in a single-lane reach.
export function foreignFleet(sim){
  const fleet=[],canal=sim.mode==='suez',river=sim.mode==='chaophraya',locks=sim.mode==='panama';
  if(regions[sim.mode].port){
    const path=sim.west.path;
    // A co-directional harbour workboat heads for the same entrance/exit.
    // Keep the remaining fictional fleet at anchor off the channel.
    let distance=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz);
      distance+=length;
      if(distance<1750||length<60)continue;
      const u=Math.max(.17,Math.min(.8,1-(distance-1750)/length));
      const heading=Math.atan2(dx,-dz),spec={length:40,beam:9,model:'utility'};
      const pos={x:a.x+dx*u-38*dz/length,z:a.z+dz*u+38*dx/length};
      if(Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1200||sim.coast.outside(pos)||
        sim.coast.inland(pos.x,pos.z)||sim.coast.ground({...pos,spec,heading}))continue;
      fleet.push({id:'sim-harbor',name:'SIM H01',pos,spec,course:(heading*180/Math.PI+360)%360,knots:8});
      break;
    }
    for(let i=1;i<path.length&&fleet.length<8;i++){
      const a=path[i-1],b=path[i],heading=Math.atan2(b.x-a.x,a.z-b.z);
      for(const offset of [580,-520,1250,-1020]){
        const pos={x:b.x+offset*Math.cos(heading),z:b.z+offset*Math.sin(heading)};
        const spec={length:84,beam:15,model:'cargo'};
        if(sim.coast.outside(pos)||sim.coast.ground({...pos,spec,heading})||
          Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1250||
          fleet.some(t=>Math.hypot(t.pos.x-pos.x,t.pos.z-pos.z)<710))continue;
        const n=fleet.length+1;
        fleet.push({id:'anchor-'+n,name:'SIM '+n,pos,spec,course:(heading*180/Math.PI+360)%360,knots:0});
        break;
      }
    }
    return fleet;
  }
  for(const [side,lane] of crossings(sim.west.route).entries()){
    const line=lane.points.map(q=>project(...q));
    const spacing=canal?3900:river?1700:sim.mode==='magellan'?28000:sim.mode==='malacca'?12500:5100;
    let next=side?1350:2250;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      const heading=Math.atan2(dx,-dz);
      for(;next<len;next+=spacing){
        const pos={x:a.x+next*dx/len,z:a.z+next*dz/len};
        if(locks&&!side&&lane.points[i][1]>8.91)continue;
        const spec=river?{model:'pleasure',length:11,beam:3}:
          {length:120+(i%3)*24,beam:22+(i%3)*3,model:i%3?'cargo':'tanker'};
        if(Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1750||sim.coast.ground({...pos,spec,heading}))continue;
        const id='sim-'+sim.mode+'-'+(fleet.length+1);
        fleet.push({id,name:'SIM '+lane.id+' '+(fleet.length+1),spec,pos,course:(360+heading*180/Math.PI)%360,
          knots:canal?8.6:river?9:locks?8:sim.west.limitSOG&&sim.mode!=='malacca'?10:side?13:['malacca','magellan','dover'].includes(sim.mode)?14:12});
      }
      next-=len;
    }
  }
  return fleet;
}

const mapPoint=([lon,lat])=>project(lon,lat);
const layers=new WeakMap();
export function foreignFeatures(chart){
  if(layers.has(chart.route))return layers.get(chart.route);
  const locate=p=>({...p,...project(p.lon,p.lat)});
  const ports=(chart.ports??[]).map(locate);
  const bridges=(chart.bridges??[]).map(locate);
  const marks=[...(chart.marks??[]),...(chart.locks??[])].map(locate);
  const [w]=chart.bounds;
  if(w>-7&&w< -5)marks.push({...project(-5.345,36.132),name:'ジブラルタルの岩山',en:'Rock of Gibraltar'});
  if(w>31&&w<33)marks.push({...project(32.403,30.34),name:'大苦湖',en:'Great Bitter Lake'});
  const lines=chart.opposite?.length&&!chart.port?[{points:chart.opposite.map(mapPoint),color:0x7acedd,dash:true}]:[];
  if(chart.tss){
    const t=chart.tss;
    for(const seq of [...(t.north??[]),...(t.south??[])])lines.push({points:seq.map(mapPoint),color:0xff986b});
    for(const seq of t.precaution??[])lines.push({points:seq.map(mapPoint),color:0xffd165,dash:true,loop:true});
    for(const seq of t.separation??[]){
      const center=seq.map(mapPoint);
      if(t.exact){lines.push({points:center,color:0xffbb62});continue;}
      // The separation zone extends a quarter mile either side of its axis.
      const shift=side=>center.map((p,i)=>{
        const a=center[i-1]??p,b=center[i+1]??p;
        const m=side*463/Math.hypot(b.x-a.x,b.z-a.z);
        return {x:p.x-(b.z-a.z)*m,z:p.z+(b.x-a.x)*m};
      });
      lines.push({points:[...shift(1),...shift(-1).reverse()],color:0xff7799,loop:true,fill:true});
    }
  }
  const result={ports,marks,bridges,lines};
  layers.set(chart.route,result);
  return result;
}
