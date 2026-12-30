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

// Bitts lead to the same posts as the quay geometry, even on a reversed edge.
export function leadPlan(b,face,ends,offset){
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
