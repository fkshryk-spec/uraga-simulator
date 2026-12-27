import {oysterAreas} from './oysters.js';
import {inside} from './zones.js';
import {project} from './coordinates.js';

const cache=new WeakMap();
const center=project(132.45,34.29);
export const nearRafts=p=>Math.abs(p.x-center.x)<25000&&Math.abs(p.z-center.z)<18000;
export function raftPositions(coast){
  if(cache.has(coast))return cache.get(coast);
  const list=[],spec={length:25,beam:10};
    for(const area of oysterAreas){
      const r=area.ring;
      let a,b,span=0;
      for(let i=0;i<r.length;i++){
        const p=r[i],q=r[(i+1)%r.length],s=Math.hypot(p.x-q.x,p.z-q.z);
        if(s>span){a=p;b=q;span=s;}
      }
      const ux=(b.x-a.x)/span,uz=(b.z-a.z)/span,theta=-Math.atan2(uz,ux);
      const local=(i,j)=>({x:a.x+ux*i-uz*j,z:a.z+uz*i+ux*j});
      const x=r.map(p=>(p.x-a.x)*ux+(p.z-a.z)*uz),z=r.map(p=>(p.z-a.z)*ux-(p.x-a.x)*uz);
      const lo=Math.min(...x),hi=Math.max(...x),bot=Math.min(...z),top=Math.max(...z);
      const rows=Math.max(1,Math.min(6,Math.floor((top-bot)/56)));
      const cols=Math.max(1,Math.min(14,Math.floor((hi-lo)/62)));
      let count=0;
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const u=lo+(hi-lo)*(i+.5)/cols,v=bot+(top-bot)*(j+.5)/rows;
        const p=local(u,v);
        if(!inside(p,r)||coast.inland(p.x,p.z))continue;
        if(![-1,1].every(k=>[-1,1].every(h=>inside(local(u+k*12.5,v+h*5),r))))continue;
        list.push({x:p.x,z:p.z,heading:Math.atan2(ux,-uz),theta,ux,uz,spec,id:area.id,estimated:area.estimated,light:!count++});
      }
    }
  cache.set(coast,list);return list;
}
export function touchesRaft(sim,touch){
  const b=sim.own;
  if(!nearRafts(b))return false;
  const ix=Math.floor(b.x/250),iz=Math.floor(b.z/250);
  if(ix!==sim.raftX||iz!==sim.raftZ){
    sim.raftX=ix;sim.raftZ=iz;
    const d=125+(b.spec.length+b.spec.beam+35)/2;
    // The schematic locations are advisory. Do not fail a voyage or remove
    // an AIS contact for passing through an invented raft position.
    sim.nearRafts=raftPositions(sim.coast).filter(r=>!r.estimated&&Math.abs(r.x-ix*250-125)<d&&Math.abs(r.z-iz*250-125)<d);
  }
  for(const r of sim.nearRafts)if(touch(b,r))return true;
  return false;
}
