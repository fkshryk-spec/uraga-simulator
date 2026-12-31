import {project} from './coordinates.js';

// Simulation estimates, metres. A marker cannot end a voyage or change helm.
const radius=.42;
export function placeNetBuoys(sim,positions){
  const toLocal=sim.west?.route?.chart?.toLocal??project;
  return positions.map(({lon,lat})=>{const {x,z}=toLocal(lon,lat);return {x,z};});
}

// Check from the hull, so a long ship's bow can reach the warning first.
export function nearestNetBuoy(sim,range=60){
  const points=sim.feed?.netBuoys;
  if(!points?.length)return;
  const {x,z,heading,spec:{length,beam}}=sim.own,c=Math.cos(heading),s=Math.sin(heading);
  const reach=range+radius+(length+beam)/2;
  let hit;
  for(const p of points){
    const dx=p.x-x,dz=p.z-z;
    if(Math.abs(dx)>reach||Math.abs(dz)>reach)continue;
    const side=Math.max(0,Math.abs(dx*c+dz*s)-beam/2);
    const end=Math.max(0,Math.abs(dx*s-dz*c)-length/2);
    const gap=Math.max(0,Math.hypot(side,end)-radius);
    if(gap<=range){hit={point:p,gap};range=gap;}
  }
  return hit;
}

// One batch per departure, no per-marker update or individual ship model.
export function netBuoyDisplay(T,scene){
  let points,mesh;
  return sim=>{
    const next=sim.cover?null:sim.feed?.netBuoys;
    if(next!==points){
      points=next;
      if(mesh)mesh.visible=false;
      if(points?.length){
        if(!mesh||mesh.instanceMatrix.count<points.length){
          if(mesh){scene.remove(mesh);mesh.dispose();mesh.geometry.dispose();mesh.material.dispose();}
          mesh=new T.InstancedMesh(new T.SphereGeometry(radius,12,8),
            new T.MeshStandardMaterial({color:0x0c0d10,roughness:.72}),points.length);
          mesh.name='net-buoys';
          scene.add(mesh);
        }
        const transform=new T.Matrix4();
        points.forEach(({x,z},i)=>mesh.setMatrixAt(i,transform.makeTranslation(x,.09,z)));
        mesh.count=points.length;
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
        mesh.visible=true;
      }
    }
    if(mesh?.visible)mesh.position.y=.043*Math.sin(sim.time*1.5);
  };
}

export function drawNetBuoys(ctx,sim,{x,y,w,h,full,en,occupied,colors},label){
  if(!sim.feed?.netBuoys?.length)return;
  ctx.save();
  ctx.setLineDash([]);
  ctx.strokeStyle='#f1ecdb';
  ctx.fillStyle='#090a0d';
  ctx.lineWidth=full?2:1.2;
  let shown=0;
  for(const point of sim.feed.netBuoys){
    const a=x(point),b=y(point);
    if(a<0||a>w||b<0||b>h)continue;
    ctx.beginPath();ctx.arc(a,b,full?3.6:2.2,0,Math.PI*2);
    ctx.fill();ctx.stroke();
    occupied?.push({x:a,y:b,r:6});
    if(label&&shown<3){
      ctx.save();
      if(label(a,b,en?'Fishing net buoy':'魚網ブイ',colors.ink,12))shown++;
      ctx.restore();
    }
  }
  ctx.restore();
}
