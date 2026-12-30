import {project,unproject} from './coordinates.js';
import {inBoundary} from './passage-rules.js';
import {regions} from './world.js';
import {safeWater} from './traffic-water.js';
import {simulatedCoaster} from './coastal-fleet.js';
import {timberLight} from './bay-aids.js';

import {iseTraffic,ferryTraffic} from './ise-traffic.js';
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

// A staggered merchant convoy on the reciprocal reference line. The boats
// are purely fictional and are never merged into a successful AIS snapshot.
function merchantConvoy(sim){
  const {path,other,route:{chart}}=sim.west;
  const fleet=[],models=[
    ['Container','cargo','container',200,32,12],
    ['Bulk','cargo','bulk190',189.99,32.26,13.048],
    ['Tanker','tanker','tanker',177,29,10],
    ['Vehicles','cargo','vehicleCarrier',180,30,8.6]
  ];
  const same=points=>points.length===path.length&&points.every((p,i)=>{
    const q=project(...p);return Math.hypot(q.x-path[i].x,q.z-path[i].z)<.1;
  });
  const leg=[chart,...chart.extraRoutes].find(l=>same(l.route)||same(l.opposite));
  const exercisePort=(leg.id??sim.mode)+(same(leg.route)?'-exit':'');
  const total=[0];
  for(let i=1;i<other.length;i++)total.push(total.at(-1)+Math.hypot(other[i].x-other[i-1].x,other[i].z-other[i-1].z));
  for(const [j,[label,model,appearance,length,beam,draft]] of models.entries()){
    const spec={model,appearance,length,beam,draft};
    for(let shift=0;shift<2000;shift+=250){
      const at=total.at(-1)*(.09+.21*j)+shift;
      const i=total.findIndex(m=>m>=at);
      if(i<1)break;
      const a=other[i-1],b=other[i],dx=b.x-a.x,dz=b.z-a.z;
      const u=(at-total[i-1])/(total[i]-total[i-1]),heading=Math.atan2(dx,-dz);
      const pos={x:a.x+u*dx,z:a.z+u*dz};
      if(!safeWater(sim,{spec,heading},pos,5)||Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1250||
        fleet.some(f=>Math.hypot(pos.x-f.pos.x,pos.z-f.pos.z)<1100))continue;
      fleet.push({id:'sim-merchant-'+j,name:'SIM '+label,spec,pos,course:(heading*180/Math.PI+360)%360,
        knots:6,exercisePort});
      break;
    }
  }
  return fleet;
}

// Follow the simulated convoy in single file. Only the parallel canal and
// the lake carry an opposing track. No meeting in a single-lane reach.
export function foreignFleet(sim){
  if(sim.west.route.iseFerry)return iseTraffic(sim);
  if(sim.mode==='djibouti')return merchantConvoy(sim);
  if(sim.mode==='aden'&&sim.traffic?.length)return []; // Group vessels already seeded at their selected speed.
  const fleet=[],canal=sim.mode==='suez',river=sim.mode==='chaophraya',locks=sim.mode==='panama';
  if(regions[sim.mode].port){
    const path=sim.west.route.chart.fairways?sim.west.other:sim.west.path;
    // Use the return lane where available, so a workboat never parks at the player's endpoint.
    // Keep the remaining fictional fleet at anchor off the channel.
    let distance=0;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz);
      distance+=length;
      if(distance<1750||length<60)continue;
      const u=Math.max(.17,Math.min(.8,1-(distance-1750)/length));
      const heading=Math.atan2(dx,-dz),spec={length:40,beam:9,model:'utility'};
      const shift=sim.west.route.chart.fairways?0:38;
      const pos={x:a.x+dx*u-shift*dz/length,z:a.z+dz*u+shift*dx/length};
      if(Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1200||sim.coast.outside(pos)||
        sim.coast.inland(pos.x,pos.z)||sim.coast.ground({...pos,spec,heading}))continue;
      fleet.push({id:'sim-harbor',name:'SIM H01',pos,spec,course:(heading*180/Math.PI+360)%360,knots:8});
      break;
    }
    for(const lane of sim.west.route.chart.crossings??[]){
      const [a,b]=lane.points.slice(0,2).map(mapPoint);
      const dx=b.x-a.x,dz=b.z-a.z,heading=Math.atan2(dx,-dz);
      const u=Math.min(.5,350/Math.hypot(dx,dz)),spec={length:45,beam:10,model:'passenger'};
      const pos={x:a.x+u*dx,z:a.z+u*dz};
      if(sim.coast.outside(pos)||sim.coast.ground({...pos,spec,heading})||
        Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<900)continue;
      fleet.push({id:'sim-'+lane.id,name:'SIM X'+fleet.length,pos,spec,exercisePort:lane.id+'-end',
        course:(heading*180/Math.PI+360)%360,knots:11});
    }
    for(let i=1;i<path.length&&fleet.length<8;i++){
      const a=path[i-1],b=path[i],heading=Math.atan2(b.x-a.x,a.z-b.z);
      for(const offset of [580,-520,1250,-1020]){
        const pos={x:b.x+offset*Math.cos(heading),z:b.z+offset*Math.sin(heading)};
        const spec=regions[sim.mode].domestic&&fleet.length%2
          ?simulatedCoaster(sim.ships,Math.floor(fleet.length/2))
          :{length:84,beam:15,model:'cargo'};
        const chart=sim.west.route.chart;
        if(chart.fairways){
          const ll=unproject(pos);
          if(chart.channels?.some(r=>inBoundary(ll,r)))continue;
          // No anchored fixtures on either route or across a junction.
          if([chart,...(chart.extraRoutes??[])].some(r=>[r.route,r.opposite].some(seq=>{
            let a=project(...seq[0]);
            for(let i=1;i<seq.length;i++){
              const b=project(...seq[i]),dx=b.x-a.x,dz=b.z-a.z;
              const u=Math.max(0,Math.min(1,((pos.x-a.x)*dx+(pos.z-a.z)*dz)/(dx*dx+dz*dz||1)));
              if(Math.hypot(a.x+u*dx-pos.x,a.z+u*dz-pos.z)<300)return true;
              a=b;
            }
            return false;
          })))continue;
        }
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
  // Cross-strait ferries have their own routes, independent of the two
  // traffic lanes. Spacing is illustrative and only used without AIS.
  const main=crossings(sim.west.route);
  const florida=sim.west.route.chart.key==='cuba'||sim.mode==='cubaLoop';
  const tracks=[...main,...(sim.west.route.chart.crossings??[])];
  for(const [side,lane] of tracks.entries()){
    const ferry=side>=main.length;
    const line=lane.points.map(q=>(sim.west.route.chart.toLocal??project)(...q));
    // Keep synthetic contacts in the open stretches between the ports.
    const spacing=ferry?8700:sim.mode==='ikiTsushima'?55000:sim.ocean?150000:florida?32000:canal?3900:river?1700:sim.mode==='magellan'?28000:sim.mode==='malacca'?5250:5100;
    let next=sim.ocean?13000:florida?2600:side?1350:2250;
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      const heading=Math.atan2(dx,-dz);
      for(;next<len;next+=spacing){
        const pos={x:a.x+next*dx/len,z:a.z+next*dz/len};
        if(locks&&!side&&lane.points[i][1]>8.91)continue;
        if(sim.ocean&&Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)>80000)continue;
        const coastal=regions[sim.mode].domestic&&!sim.ocean&&!ferry&&fleet.length%4===0;
        const spec=coastal?simulatedCoaster(sim.ships,fleet.length/4):
          ferry?{model:'passenger',length:sim.mode==='sunda'?108:45,beam:sim.mode==='sunda'?18:10}:river?{model:'pleasure',length:11,beam:3}:
          {length:120+(i%3)*24,beam:22+(i%3)*3,model:i%3?'cargo':'tanker'};
        if(Math.hypot(pos.x-sim.own.x,pos.z-sim.own.z)<1750||sim.coast.ground({...pos,spec,heading}))continue;
        if(florida&&(!safeWater(sim,{spec,heading},pos,5)||fleet.some(f=>Math.hypot(f.pos.x-pos.x,f.pos.z-pos.z)<1100)))continue;
        if(ferry&&(sim.coast.outside(pos)||fleet.some(f=>Math.hypot(f.pos.x-pos.x,f.pos.z-pos.z)<850)))continue;
        const id='sim-'+sim.mode+'-'+(fleet.length+1);
        fleet.push({id,name:'SIM '+lane.id+' '+(fleet.length+1),spec,pos,course:(360+heading*180/Math.PI)%360,
          // Irago's reciprocal through lane also passes the 12 kt sector.
          ...(ferry?{exercisePort:lane.id+'-end'}:{}),knots:coastal||ferry?11:canal?8.6:river?9:locks?8:sim.west.limitSOG&&sim.mode!=='malacca'?10:sim.mode==='irago'?12:side?13:['malacca','magellan','dover'].includes(sim.mode)?14:12});
      }
      next-=len;
    }
  }
  if(sim.mode==='irago')ferryTraffic(sim,fleet);
  return fleet;
}

const mapPoint=([lon,lat])=>project(lon,lat);
const layers=new WeakMap();
// Distribution of coral communities from a historical survey, never soundings.
export function reefOverlay(ctx,features,x,y){
  if(!features?.coral)return;
  ctx.save();
  ctx.fillStyle='rgba(19,176,140,.24)';
  ctx.lineWidth=.92;ctx.strokeStyle='rgba(11,139,113,.81)';
  ctx.setLineDash([3,2]);
  for(const poly of features.coral){
    ctx.beginPath();
    for(const ring of poly){
      ctx.moveTo(x(ring[0]),y(ring[0]));
      for(let i=1;i<ring.length;i++)ctx.lineTo(x(ring[i]),y(ring[i]));
      ctx.closePath();
    }
    ctx.fill('evenodd');ctx.stroke();
  }
  ctx.restore();
}
export function foreignFeatures(chart){
  if(layers.has(chart.route))return layers.get(chart.route);
  const toLocal=chart.toLocal??project,mapPoint=q=>toLocal(...q);
  const locate=p=>({...p,...toLocal(p.lon,p.lat)});
  const ports=(chart.ports??[]).map(locate);
  const bridges=(chart.bridges??[]).map(locate);
  // The island runs also contain the approach to Tokyo. Use JCG's
  // second-resolution position here as well as on the bay chart.
  const marks=[...(chart.marks??[]),...(chart.survey??[]),...(chart.locks??[])]
    .map(p=>locate(p.source==='NGA · M 6427.80'?timberLight:p));
  const [w]=chart.bounds;
  if(w>-7&&w< -5)marks.push({...project(-5.345,36.132),name:'ジブラルタルの岩山',en:'Rock of Gibraltar'});
  if(w>31&&w<33)marks.push({...project(32.403,30.34),name:'大苦湖',en:'Great Bitter Lake'});
  const lines=chart.opposite?.length&&!chart.port&&!chart.fairways&&chart.key!=='cubaLoop'?[{points:chart.opposite.map(mapPoint),color:0x7acedd,dash:true}]:[];
  if(chart.fairways||chart.crossings?.length||chart.deepWater?.length||chart.channels?.length){
    for(const c of chart.crossings??[])lines.push({points:c.points.map(mapPoint),color:0xb2e18c,dash:true,branch:true});
    for(const p of chart.deepWater??[])lines.push({points:p.map(mapPoint),color:0xdca1ff,deep:true});
    for(const p of chart.extraRoutes??[]){
      for(const points of [p.route,p.opposite])lines.push({points:points.map(mapPoint),color:0x80d7cc,dash:true,branch:true});
    }
    for(const points of chart.channels??[])lines.push({points:points.map(mapPoint),color:0x648d9d,loop:true,channel:true});
  }
  for(const seq of chart.irtc??[])lines.push({points:seq.map(mapPoint),color:0xffb24a});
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
  const coral=chart.coral?.map(rings=>rings.map(r=>r.map(mapPoint)));
  const result={ports,marks,bridges,lines,coral,shoals:(chart.shoals??[]).map(locate)};
  layers.set(chart.route,result);
  return result;
}
