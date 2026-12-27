import * as T from 'three';

// Water stays at y=0 in the renderer. Move gate sills and gauge marks past
// the waterline, leaving the vessel, wake, camera and other boats afloat.
export function lockView(parent,sim,frame){
  const v=sim.west;
  if(!v.locks)return;
  const flights=v.locks.map(l=>{
    const root=new T.Group(),leaves=[];
    parent.add(root);
    root.position.set(l.x,0,l.z);
    root.rotation.y=-l.heading*Math.PI/180;
    const spacing=l.totalLength/l.steps,w=l.width/2;
    const level=n=>l.from+(l.to-l.from)*n/l.steps;
    const top=i=>Math.max(level(i),level(i+1))+3;
    const wall=frame({x:0,z:0,name:l.en},90,beam=>{
      for(let i=0;i<l.steps;i++){
        const y=top(i),a=(l.steps/2-i)*spacing,b=a-spacing,base=y-22;
        for(const sign of [-1,1]){
          const x=sign*(w+7);
          beam([x,base,(a+b)/2],[x,y,(a+b)/2],14,spacing,0xaca998);
          beam([x,y+.2,a],[x,y+.2,b],12,.5,0xdacfb9);
          beam([sign*(w+.6),y+.55,a],[sign*(w+.6),y+.55,b],.85,.5,0xffc247);
          for(let k=0;k<10;k++){
            const z=a-(k+.5)*spacing/10;
            beam([sign*(w+1.9),y,z],[sign*(w+1.9),y+1.6,z],1.8,1.8,0x40464b);
            if(k%2)continue;
            beam([x,y,z],[x,y+7,z],.32,.32,0x4a5961);
            beam([x,y+7,z],[x,y+7.7,z],.88,.88,0xffedbd);
            beam([sign*(w-.05),base,z],[sign*(w-.05),y,z],.16,1.6,0x1e424a);
            for(let n=1;n<=14;n++)
              beam([sign*(w-.2),y-n,z-.7],[sign*(w-.2),y-n,z+(n%5===0?.7:.02)],.19,.2,0xfffeea);
          }
          if(sign===1){
            const z=a-spacing*.65;
            beam([x,y,z],[x,y+5,z],8,14,0xede6cb);
            beam([x,y+5,z],[x,y+8.5,z],10,16,0x557e83);
            beam([x,y+8.5,z],[x,y+9.2,z],12,18,0x9a4e3c);
          }
        }
      }
    });
    root.add(wall);
    for(let i=0;i<=l.steps;i++)for(const sign of [-1,1]){
      const y=level(i)+2.3;
      const leaf=frame({x:0,z:0,name:'Mitre gate'},90,beam=>{
        const x=-sign*w*.5;
        beam([x,y-15,0],[x,y,0],w,1.4,0x48605e);
        beam([0,y,0],[x*2,y,0],.4,1.6,0xe9bc64);
        for(let k=1;k<7;k++)beam([x*k/3,y-14,0],[x*k/3,y,0],.3,1.65,0x293e43);
      });
      leaf.position.set(w*sign,0,(l.steps/2-i)*spacing);
      root.add(leaf);leaves.push({leaf,i,sign});
    }
    return {root,leaves};
  });
  const buoys=frame({x:0,z:0,name:'Gatún · simulated channel marks'},90,beam=>{
    let next=210;
    for(let i=v.locks[0].exitIndex+1;i<v.locks[1].exitIndex-2;i++){
      const a=v.path[i-1],b=v.path[i],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);
      for(;next<len;next+=780)for(const side of [-1,1]){
        const x=a.x+(dx*next-dz*side*85)/len,z=a.z+(dz*next+dx*side*85)/len;
        if(sim.coast.inland(x,z))continue;
        const c=side>0?0xff523c:0x34d59d;
        beam([x,-1,z],[x,1.5,z],4.2,4.2,c);
        beam([x,1.5,z],[x,6,z],1.2,1.2,c);
        beam([x,6,z],[x,7,z],2.6,2.6,c);
        beam([x,7,z],[x,7.9,z],.82,.82,0xffffd1);
      }
      next-=len;
    }
  });
  parent.add(buoys);
  return (v,own)=>{
    const s=v.lock;
    for(const [j,{root,leaves}] of flights.entries()){
      root.visible=Math.hypot(root.position.x-own.x,root.position.z-own.z)<5500;
      if(!root.visible)continue;
      root.position.y=-v.waterLevel;
      for(const {leaf,i,sign} of leaves){
        const p=s?.progress??0;
        let open=+(i===0&&v.nextLock===j||j<v.nextLock&&i===v.locks[j].steps);
        if(s?.index===j)open=i===s.step?( .4-p)/.09:i===s.step+1?(p-.72)/.08:0;
        leaf.rotation.y=-sign*Math.PI/2*T.MathUtils.smoothstep(open,0,1);
      }
    }
  };
}
