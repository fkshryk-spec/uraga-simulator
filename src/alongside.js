// Rafting alongside a stationary vessel. The generated contacts are fictional
// harbour exercises and must never be merged into a live or historical feed.
const model=(name,nameEn,appearance,length,beam,draft,deck)=>({
  name,nameEn,appearance,length,beam,draft,deck,model:'escort',naval:true,supportKey:appearance
});
export const mooredSupport={
  msc:model('掃海艇 60m級','60 m coastal minesweeper','msc',60,10.1,2.5,2.4),
  ase:model('試験艦 151m級','151 m trials vessel','ase',151,17.3,5,5.2),
  mst:model('掃海母艦 141m級','141 m mine warfare support vessel','mst',141,22,5.4,8.6)
};
export function deckLevel(spec){
  return spec.deck??mooredSupport[spec.appearance]?.deck??
    ({bunker95:3.4,coastal499:2.15,box499:2.35,oil499:1.83,ferry:7.2,escort:5.6,escort150:5,transport80:5.9,transport120:6.6,opv90:5.2,lha257:20,usCarrierFord:20})[spec.appearance??spec.model]??
    Math.min(12,Math.max(1.35,.05*spec.length));
}

// Pick straight water-facing segments of the simulated shoreline only.
// No real berthing assignments, identifying marks or schedules are modelled.
export function practiceHosts(sim,edges,clear){
  if(sim.west||!['yoshikura','taura'].includes(sim.mode))return [];
  const list=[],{coast,own}=sim;
  const plans=[mooredSupport.ase,mooredSupport.mst,mooredSupport.msc,
    {...sim.ships.ropax,name:'旅客フェリー79m級',nameEn:'Passenger ferry'}];
  for(const spec of plans){
    let best,range=2200;
    for(const e of edges){
      const dx=e.u-e.x,dz=e.v-e.z,l=Math.hypot(dx,dz);
      if(l<spec.length+8)continue;
      const x=(e.x+e.u)/2+e.nx*(spec.beam/2+1),z=(e.z+e.v)/2+e.nz*(spec.beam/2+1);
      const d=Math.hypot(x-own.x,z-own.z);
      if(d>=range||!clear(own,{x,z}))continue;
      const heading=Math.atan2(dx,-dz);
      const t={x,z,heading,spec};
      const approach={...t,x:x+e.nx*(spec.beam+9),z:z+e.nz*(spec.beam+9)};
      if(coast.outside(approach)||coast.ground(t)||coast.ground(approach))continue;
      const near=k=>Math.hypot(x-k.x,z-k.z)<(spec.length+k.spec.length)*.55+25;
      if(list.some(near)||sim.traffic.some(near))continue;
      const seaSide=Math.sign(e.nx*Math.cos(heading)+e.nz*Math.sin(heading));
      best={...t,seaSide,id:'exercise-raft-'+spec.appearance,name:spec.name+'（模擬係留）'};
      range=d;
    }
    if(best)list.push(best);
  }
  return list;
}

export function hostFaces(sim,quays){
  const b=sim.own,out=[];
  if(Math.abs(b.speed)>3.6||!sim.traffic)return out;
  for(const t of sim.traffic){
    if(!t.moored||!t.active||t.reference||t.speed!==0||t.headingMissing&&!t.headingFromQuay)continue;
    const dx=b.x-t.x,dz=b.z-t.z,L=t.spec.length;
    if(dx*dx+dz*dz>(L*.5+b.spec.length*.5+210)**2||L<Math.max(33,b.spec.length*.84))continue;
    const c=Math.cos(t.heading),s=Math.sin(t.heading);
    if(Math.abs(Math.cos(t.heading-b.heading))<.91)continue;
    const sign=Math.sign(c*dx+s*dz),nx=c*sign,nz=s*sign;
    if(t.seaSide&&t.seaSide!==sign)continue;
    // Observed AIS positions are never snapped to a quay. Accept a host
    // only when an actual finite chart face lies on the opposite side.
    if(!t.seaSide&&!quays.some(q=>{
      if(q.nx*nx+q.nz*nz<.93)return false;
      const a=q.u-q.x,k=q.v-q.z,x=t.x-q.x,z=t.z-q.z;
      const u=(x*a+z*k)/(a*a+k*k);
      const gap=x*q.nx+z*q.nz-t.spec.beam/2;
      return u>=0&&u<=1&&gap>=-.05&&gap<18;
    }))continue;
    const h=t.spec.beam/2,cx=t.x+nx*h,cz=t.z+nz*h,r=.48*L;
    out.push({key:'raft:'+t.id,raftId:t.id,hostSide:sign,hostFerry:t.spec.appearance==='ferry',
      x:cx-s*r,z:cz+c*r,u:cx+s*r,v:cz-c*r,nx,nz,height:deckLevel(t.spec)});
  }
  return out;
}

export function alongsideMotion(sim){
  const edge=sim.mooring?.edge??sim.berthFace?.edge;
  if(edge?.raftId==null)return;
  const b=sim.own,c=Math.cos(b.heading),s=Math.sin(b.heading);
  const {groundVx:vx=0,groundVz:vz=0}=sim;
  return {closing:-(vx*edge.nx+vz*edge.nz),sway:vx*c+vz*s};
}
