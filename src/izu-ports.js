import berths from '../data/izu-berths.json' with {type:'json'};

// Independent approach and dead-slow practice at the same surveyed face.
// The clearance is a simulator setting, not berth availability or a sounding.
export const izuSites=berths;
const byPart=new Map(berths.flatMap(row=>[[row.part,row],[row.part+20,row]]));
export const izuPort=(mode,part)=>mode==='izuRun'?byPart.get(+part):undefined;
export const izuPreferred=p=>p.key==='aoga'?'pleasure':'izu118';
export const izuFits=(p,s)=>!p||!!s&&(p.key==='aoga'?s.length<=27&&s.draft<3:s.length<=150&&s.draft<7.5);
export const izuStarts={};
for(const p of berths){
  izuStarts[p.part]=[p.name+'・港外から入港',p.en+' · approach'];
  izuStarts[p.part+20]=[p.name+'・岸壁前から',p.en+' · alongside practice'];
}

export function izuApproach(site,part,spec,projection){
  if(!izuFits(site,spec))throw new RangeError('伊豆諸島・模擬岸壁の対象船外');
  const quay=part===site.part+20;
  const [a,b]=site.face.map(p=>projection.local(...p));
  const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
  const n=site.side*(spec.beam/2+(site.key==='aoga'?2:2.8));
  const point=along=>{
    const {lon,lat}=projection.inverse({x:(a.x+b.x)/2+(dx*along-dz*n)/length,z:(a.z+b.z)/2+(dz*along+dx*n)/length});
    return [lon,lat];
  };
  return {quay,site,points:quay?[point(0),point(Math.min(length*.42,95))]:site.line};
}
