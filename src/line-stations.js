import {coasterLayouts} from './coaster499.js';
import {deckLevel} from './alongside.js';
import {leads} from './mooring-work.js';

// Illustrative fixtures. Work in a local frame even for long offshore runs.
export const length=e=>Math.hypot(e.u-e.x,e.v-e.z);
export function quayside(e,t,sea){
  return {x:e.x+(e.u-e.x)*t+e.nx*sea,z:e.z+(e.v-e.z)*t+e.nz*sea};
}
// Visual estimates per berth section. Keep the paired ship's dedicated
// stations unchanged. All eyes and posts share this one spacing rule.
export function bollardLayout(e){
  const span=length(e);
  const pitch=e.raftId!=null?17:span<95?10.5:span<185?14:17;
  const count=Math.max(2,Math.round(span/pitch));
  return {count,spacing:span/count,cap:pitch===10.5?0xe38b3b:pitch===14?0xeabb52:0xd39a32};
}
const pitch=e=>bollardLayout(e).count;
export function lineEnds(b,{edge:e,side},offset,transform){
  const {length:L,beam:B,appearance}=b.spec,st=Math.sin(b.heading),ct=Math.cos(b.heading);
  // Pick the outer post of each paired bitt, not the gap between them.
  const layout=coasterLayouts[appearance];
  const gear=e.raftId!=null&&appearance==='ferry'?[[.384*B,7.65,-.439*L],[.407*B,7.58,.434*L]]:
    e.raftId!=null?[[.41*B,deckLevel(b.spec)+.38,-.28*L],[.44*B,deckLevel(b.spec)+.38,.33*L]]:
    appearance==='transport80'?[[6.11,11.59,-27.47],[7,6.29,35.47]]:
    appearance==='transport120'?[[6.1,14.19,-40.47],[10,6.99,41.47]]:
    appearance==='izu118'?[[5.55,7.23,-45.15],[6.96,6.78,54.35]]:
    appearance==='cargoFerry121'?[[6.35,8.55,-43.39],[7.2,8.55,52.39]]:
    layout?[[B/2-.57,layout.deck+.36,-.30*L-.35],[B/2-.57,layout.deck+.36,.318*L+.35]]:
    [[.35*B,Math.max(1.12,.057*L),-.37*L],[.42*B,Math.max(1.12,.057*L),.4*L]];
  const span=length(e),n=pitch(e),sx=e.u-e.x,sz=e.v-e.z;
  return gear.map(([x,y,z])=>{
    const ship=transform?transform(side*x,y,z):
      {x:b.x+side*x*ct-z*st,y,z:b.z+side*x*st+z*ct};
    const t=((ship.x-e.x)*sx+(ship.z-e.z)*sz)/(span*span);
    const dir=Math.sign((st*sx-ct*sz)*-z);
    const post=Math.min(n-1,Math.max(0,Math.round((t+dir*Math.min(15,L*.13)/span)*n-.5)));
    return {ship,post,shore:{...quayside(e,(post+.5)/n,-1),y:(e.height??3)+.42-offset},t,dir};
  });
}

// Original stations for special-purpose ships and unsupported edges.
function fixedPlan(b,face,ends,offset){
  const e=face.edge,n=pitch(e),span=length(e),used=new Map();
  if(face.work?.stations){
    const st=Math.sin(b.heading),ct=Math.cos(b.heading),{beam:B,length:L}=b.spec;
    return face.work.stations.map(({at,post,bight})=>{
      const end=at>0?0:1,layer=used.get(post)??0;
      used.set(post,layer+1);
      // Separate inboard bitts from side rollers and centreline chocks.
      const p=(along,beam)=>({x:b.x+st*along+ct*beam,z:b.z-ct*along+st*beam,y:ends[end].ship.y});
      const centre=Math.abs(at)>.45,arm=face.side*B*(at>.40?.33:at>.33?.40:.46);
      const ship=centre?p(at*.91*L,0):p(at*L,arm*.83);
      const fairlead=centre?p(at*L,0):p(at*L,arm);
      const shore={...quayside(e,(post+.5)/n,-1),y:(e.height??3)+.42-offset+.064*layer};
      return {ship,fairlead,shore,end,post,bight,layer};
    });
  }
  return leads.map(([,,end,direction],index)=>{
    const {ship,t,dir}=ends[end];
    const reach=b.spec.length*(direction<0?.29:.16);
    const post=face.work?.single?.posts?.[index]??Math.max(0,Math.min(n-1,Math.round((t+dir*direction*reach/span)*n-.5)));
    const layer=used.get(post)??0;
    used.set(post,layer+1);
    const shore={...quayside(e,(post+.5)/n,-1),y:(e.height??3)+.42-offset+.064*layer};
    return {ship,shore,end,post,bight:!direction,layer};
  });
}

// Civilian moorings. Use the same six line indices and work clocks at the
// quay and alongside. From the centre outwards each half has a spring,
// a breast and an end line. Order both sets of attachments in that frame;
// reversing the berth order or changing sides cannot swap two lines.
const plans=new WeakMap();
const limit=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function merchantStations(b,face){
  const {edge:e,work,side}=face,{length:L,beam:B}=b.spec;
  // Fix the leads when taking lines. The body moves, the posts never do.
  const p=work?.pose,s=Math.sin(p?.h??b.heading),c=Math.cos(p?.h??b.heading);
  const x=p?p.x+4*(p.speed||0)*s-e.nx*(p.travel||0):b.x;
  const z=p?p.z-4*(p.speed||0)*c-e.nz*(p.travel||0):b.z;
  const n=pitch(e),posts=[],out=[];
  const postAt=j=>{
    const a=quayside(e,(j+.5)/n,-1),dx=a.x-x,dz=a.z-z;
    return {post:j,fore:dx*s-dz*c,across:side*(dx*c+dz*s)};
  };
  for(let j=0;j<n;j++){
    const a=postAt(j);
    if(Math.abs(a.fore)<=.55*L+B+20)posts.push(a);
  }
  const first=postAt(-.5),last=postAt(n-.5),range=last.fore-first.fore;
  if(Math.abs(range)<1)return null;
  for(const sign of [1,-1]){
    const coaster=coasterLayouts[b.spec.appearance];
    const front=sign>0,arm=B*(front?.34:.405);
    const candidates=posts.filter(a=>a.fore*sign>=-1e-6);
    // Where the regular post pitch is too coarse, supplement the model
    // with a receiving bitt ON the same finite edge. It has to be drawn
    // too. Do not move existing hardware or extend a short host vessel.
    function add(at){
      const t=limit((sign*at-first.fore)/range,.7/Math.abs(range),1-.7/Math.abs(range));
      const next=postAt(t*n-.5);
      if(next.fore*sign>0&&!candidates.some(a=>Math.abs(a.fore-next.fore)<.78)){
        candidates.push({...next,extra:true});
      }
    }
    // The 499 GT models have a raised forecastle and a wheelhouse aft.
    // Keep the stern line abaft it and the after breast forward of its wing.
    const target=(coaster&&!front?.444:.414)*L,across=first.across+(last.across-first.across)*(sign*target-first.fore)/range;
    add(target+Math.max(.2,across-arm));
    const lastLead=Math.min((coaster&&!front?.238:.325)*L,Math.max(first.fore*sign,last.fore*sign)-.123*L);
    add(lastLead);
    add(.052*L);
    // The shore hardware has a finite pitch. Fit a 45-degree plan lead
    // by moving its shipboard fairlead within the bow/stern shoulder.
    let best=Infinity,choice;
    for(const end of candidates){
      const head=end.fore*sign,d=Math.max(.15,end.across-arm);
      const start=limit(head-d,.25*L,.45*L);
      if(head<=start)continue;
      const obscured=coaster&&!front&&start<coaster.bridge+10.45;
      const cost=4*Math.abs(Math.atan2(d,head-start)-Math.PI/4)+Math.abs(start/L-.416)+(end.extra?.68:0)+(obscured?1:0);
      if(cost>=best)continue;
      for(const breast of candidates){
        const shore=breast.fore*sign;
        if(shore>=head||shore<.11*L)continue;
        const square=limit(shore,.16*L,Math.min(.38*L,start-.03*L));
        const error=Math.atan2(Math.abs(square-shore),Math.max(.15,breast.across-.455*B));
        const score=cost+4*error+Math.abs(square/L-.335)+(breast.extra?.43:0)+(coaster&&!front&&square>coaster.bridge-1?1:0);
        if(score>=best)continue;
        const spring=Math.min(.259*L,square-.05*L);
        const inner=candidates.filter(a=>a.fore*sign<Math.min(spring-.05*L,shore));
        // Prefer distinct centre posts, with a shared centre post only
        // when the pitch leaves no other inward lead on that half.
        const rank=a=>{
          const rise=Math.max(.15,a.across-.476*B);
          const steep=Math.max(0,Math.atan2(rise,spring-a.fore*sign)-Math.PI/6);
          return Math.abs(a.fore*sign/L-.055)+(Math.abs(a.fore)<1e-6?.15:0)+(a.extra?.25:0)+1.4*steep;
        };
        const inward=inner.sort((a,b)=>rank(a)-rank(b))[0];
        if(!inward)continue;
        choice=[[start,arm,end],[square,.455*B,breast],[spring,.476*B,inward]];
        best=score;
      }
    }
    if(!choice)return null;
    const ids=front?[1,4,0]:[2,5,3];
    for(const [i,[along,arm,{post,extra}]] of choice.entries()){
      out[ids[i]]={along:sign*along,arm:side*arm,post,extra};
    }
  }
  return out;
}

export function leadPlan(b,face,ends,offset=0){
  const spec=b.spec;
  if(spec.naval||spec.military||spec.patrol||!['cargo','container','passenger','tanker','jetfoil','jetfoil30'].includes(spec.model)||
      ['historic132','kurofune','icebreaker'].includes(spec.appearance))return fixedPlan(b,face,ends,offset);
  const {work,edge:e}=face;
  let stored=work&&plans.get(work);
  if(!stored||stored.edge!==e||stored.side!==face.side||stored.spec!==spec){
    stored={edge:e,side:face.side,spec,layout:merchantStations(b,face)};
    if(work)plans.set(work,stored);
  }
  if(!stored.layout)return fixedPlan(b,face,ends,offset);
  const s=Math.sin(b.heading),c=Math.cos(b.heading),used=new Map(),n=pitch(e);
  return stored.layout.map(({along,arm,post,extra},i)=>{
    const end=along>0?0:1,layer=used.get(post)??0;
    used.set(post,layer+1);
    const raised=coasterLayouts[spec.appearance]&&along>.357*spec.length;
    const y=ends[end].ship.y+(raised?1.58:0);
    const at=r=>({x:b.x+s*along+c*r,y,z:b.z-c*along+s*r});
    const ship=at(arm-face.side*Math.min(1.72,.09*spec.beam)),fairlead=at(arm);
    const shore={...quayside(e,(post+.5)/n,-1),y:(e.height??3)+.42-offset+.064*layer};
    return {ship,fairlead,shore,end,post,bight:i>=4,layer,extra};
  });
}
