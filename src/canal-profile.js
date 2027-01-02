// Absolute metres in the existing Panama chart frame. Render-only, no
// control of lock timing, course, collision, depth or vessel movement.
const cache=new WeakMap();
export const mitre=.235;
export const hinge=l=>l.width/2+1.05;
export const pointOfGate=(l,c)=>Math.sign(l.to-l.from)*Math.max(0,hinge(l)-Math.abs(c))*Math.tan(mitre);
export const lockLevel=(l,i)=>l.from+(l.to-l.from)*i/l.steps;
export function chamberLevel(v,j,i){
  const s=v.lock,l=v.locks[j];
  if(s?.index===j&&s.step===i)return v.waterLevel;
  return lockLevel(l,i+Number(j<v.nextLock||s?.index===j&&s.step>i));
}
const coordinates=(l,x,z)=>[(x-l.x)*l.sin-(z-l.z)*l.cos,(x-l.x)*l.cos+(z-l.z)*l.sin];
const edge=(l,end,d)=>{
  const u=end*l.totalLength/2+pointOfGate(l,d);
  return [l.x+l.sin*u+l.cos*d,l.z-l.cos*u+l.sin*d];
};
function inside(ring,x,z){
  let odd=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [a,b]=ring[i],[c,d]=ring[j];
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)odd=!odd;
  }
  return odd;
}

// Each sill is the common edge of two surfaces. The other edges of the
// two lake sheets are hidden under land, never used as physical shores.
// Limits estimated in the local frame from the bundled Panama polygons.
function regions([g,p,m]){
  const high=[edge(g,1,135),edge(g,1,-140),[715500,-15350],[717900,-24200],
    [723500,-24000],[725900,-23200],[734000,-24300],[752000,6000],[749500,11100],edge(p,-1,-130),edge(p,-1,135),
    [747575,14900],[748170,15700],[749460,17100],[748600,17750],[738000,16700],[693210,16500],[693210,-1000],[701500,-11800],[710000,-16400]];
  const low=[edge(p,1,120),edge(p,1,-120),[748600,12600],[750100,14550],
    edge(m,-1,-135),edge(m,-1,92),[748675,15810],[748490,15840],[748250,15740],[747660,14900]];
  function pool(name,ring,from,to,exit){
    const shape=[];
    for(const [i,p] of ring.entries()){
      shape.push(p);
      if(!i||i===exit){
        const l=i?to:from,end=i?-1:1,side=i?-hinge(l):hinge(l);
        shape.push(edge(l,end,side),edge(l,end,0),edge(l,end,-side));
      }
    }
    return {name,ring,y:from.to,shape,exit};
  }
  return [pool('Gatún Lake',high,g,p,9),
    pool('Miraflores Lake',low,p,m,4)];
}
export function canalProfile(locks){
  if(!locks?.length)return null;
  let profile=cache.get(locks);
  if(profile)return profile;
  const lakes=regions(locks);
  function reach(x,z){
    for(const pool of lakes)if(inside(pool.ring,x,z))return pool.y;
    return 0;
  }
  function surface(v,x,z){
    for(const [j,l] of locks.entries()){
      const [at,c]=coordinates(l,x,z);
      if(Math.abs(c)>l.width/2+2||Math.abs(at)>l.totalLength/2+6)continue;
      const u=at-pointOfGate(l,c);
      if(u< -l.totalLength/2)return l.from;
      if(u>l.totalLength/2)return l.to;
      const i=Math.min(l.steps-1,Math.floor((u/l.totalLength+.5)*l.steps));
      return chamberLevel(v,j,i);
    }
    return reach(x,z);
  }
  // Drive the external view by horizontal position only. Blend into the
  // upper shore datum on approach and hold it for the entire flight.
  // The bridge is attached to the hull instead.
  function chase(v,x,z){
    for(const l of locks){
      const [u,c]=coordinates(l,x,z);
      if(Math.abs(c)>360)continue;
      const d=Math.abs(u)-l.totalLength*.5;
      if(d>=880)continue;
      const t=Math.max(0,(d-180)/700);
      const amount=(1-t*t*(3-2*t))*Math.min(1,(360-Math.abs(c))/180);
      return v.waterLevel+amount*(Math.max(l.from,l.to)-v.waterLevel);
    }
    return v.waterLevel;
  }
  // Cover the entire land triangle across an inland edge of a lake
  // sheet. Without this shoulder a low neighbouring DEM corner cuts a
  // conspicuous triangle of water out of the isthmus. Keep the sill
  // edges independent: the two sides may differ by several metres.
  const edges=[];
  for(const {ring,y,exit} of lakes)for(const [i,[x,z]] of ring.entries()){
    const [u,v]=ring[(i+1)%ring.length],dx=u-x,dz=v-z,sq=dx*dx+dz*dz;
    if(!i||i===exit)continue;
    edges.push({x,z,dx,dz,sq,y,x0:Math.min(x,u)-760,z0:Math.min(z,v)-760,
      x1:Math.max(x,u)+760,z1:Math.max(z,v)+760});
  }
  function fine(x,z){
    return x>711250&&x<713950&&z>-16300&&z< -13000||
      x>745300&&x<750200&&z>12400&&z<18000;
  }
  function bank(x,z,base){
    let datum=reach(x,z);
    for(const l of locks){
      const [u,c]=coordinates(l,x,z),k=u/l.totalLength+.5;
      if(Math.abs(c)<175&&k>=0&&k<=1)datum=Math.max(datum,lockLevel(l,k*l.steps));
    }
    const precise=fine(x,z),pad=precise?56:364;
    for(const e of edges){
      if(datum>=e.y||x<e.x0||x>e.x1||z<e.z0||z>e.z1)continue;
      const a=x-e.x,b=z-e.z,t=Math.min(1,Math.max(0,(a*e.dx+b*e.dz)/e.sq));
      const distance=Math.hypot(a-t*e.dx,b-t*e.dz);
      if(distance<pad*2)datum=Math.max(datum,e.y*Math.min(1,2-distance/pad));
    }
    return Math.max(base,datum+2.1);
  }
  profile={lakes,reach,surface,chase,bank,fine};
  cache.set(locks,profile);
  return profile;
}


// Only the rendered line is split. Each pair of vertices belongs to
// exactly one reach or chamber. Do not draw vertical dashes on the gate.
export function canalCourse(v,path){
  const points=[],spans=[],{surface}=canalProfile(v.locks);
  for(let k=1;k<path.length;k++){
    const a=path[k-1],b=path[k],dx=b.x-a.x,dz=b.z-a.z;
    const at=t=>({x:a.x+t*dx,z:a.z+t*dz});
    const cuts=[0,1];
    for(const l of v.locks){
      const [u,side]=coordinates(l,a.x,a.z),du=dx*l.sin-dz*l.cos,dc=dx*l.cos+dz*l.sin;
      if(Math.abs(du)<.0001)continue;
      // A mitre has two inclined edges. Use the half actually crossed.
      for(let i=0;i<=l.steps;i++)for(const sign of [-1,1]){
        const slope=sign*Math.sign(l.to-l.from)*Math.tan(mitre);
        const t=((i/l.steps-.5)*l.totalLength-u+slope*(sign*hinge(l)-side))/(du+slope*dc);
        const c=sign*(side+dc*t);
        if(t>0&&t<1&&c>=0&&c<=hinge(l))cuts.push(t);
      }
    }
    cuts.sort((a,b)=>a-b);
    for(let i=1;i<cuts.length;i++){
      const p=at(cuts[i-1]),q=at(cuts[i]),mid=at((cuts[i-1]+cuts[i])/2);
      if(cuts[i]-cuts[i-1]>1e-9){points.push(p,q);spans.push(mid);}
    }
  }
  return {points,update(state,pos){
    for(const [k,s] of spans.entries()){
      const y=1.9+surface(state,s.x,s.z);
      pos.setY(2*k,y);pos.setY(2*k+1,y);
    }
    pos.needsUpdate=true;
  }};
}
