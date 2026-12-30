import {createRaftKit} from './raft-kit.js';
import {deckLevel} from './alongside.js';

// The four fittings come from Blender. Only transforms are recomputed.
// No packet can supply mesh data, material names or URLs.
export function raftView(T,scene,decode){
  const kit=createRaftKit(T,decode),groups=new Map(),part=new T.Object3D();
  const mat=new T.MeshLambertMaterial({vertexColors:true}),axis=new T.Vector3(0,1,0);
  const d=new T.Vector3(),mid=new T.Vector3();
  const limits={pad:48,gangway:12,rope:600,bitt:144};
  function instance(name,p,yaw,x,y,z,q=null){
    let group=groups.get(name);
    if(!group){
      const geometry=kit.get(name);
      if(!geometry)return;
      group=new T.InstancedMesh(geometry,mat,limits[name]);
      group.name='raft-'+name;
      group.count=0;group.frustumCulled=false;scene.add(group);groups.set(name,group);
    }
    if(group.count>=limits[name])return;
    part.position.copy(p);part.scale.set(x,y,z);
    if(q)part.quaternion.copy(q);else part.rotation.set(0,-yaw,0);
    part.updateMatrix();group.setMatrixAt(group.count++,part.matrix);
  }
  const rot=new T.Quaternion();
  function rope(start,end,diameter,droop){
    let from=start;
    for(let i=1;i<=8;i++){
      const t=i/8,to=start.clone().lerp(end,t);
      to.y-=4*droop*t*(1-t);
      d.subVectors(to,from);const len=d.length();
      rot.setFromUnitVectors(axis,d.normalize());
      instance('rope',mid.copy(from).lerp(to,.5),0,diameter,len+.003,diameter,rot);
      from=to;
    }
  }
  function link(a,b,r){
    const sn=Math.sin(b.heading),cs=Math.cos(b.heading);
    const along=(a.x-b.x)*sn-(a.z-b.z)*cs,across=(a.x-b.x)*cs+(a.z-b.z)*sn;
    const side=across>0?1:-1,gap=Math.abs(across)-(a.beam+b.beam)/2;
    const L=Math.min(a.length,b.length);
    if(gap>6||gap< -1||Math.abs(along)>.4*L||Math.cos(a.heading-b.heading)<.97)return;
    const pin=(ship,end,f,y,inset=.52)=>{
      const s=Math.sin(ship.heading),c=Math.cos(ship.heading),u=end*side*(ship.beam/2-inset);
      return new T.Vector3(ship.x+f*s+u*c,ship.y+y,ship.z-f*c+u*s);
    };
    const edge=(ship,f,y)=>ship===a?pin(a,-1,f-along/2,y):pin(b,1,f+along/2,y);
    const ya=deckLevel(a),yb=deckLevel(b);
    for(const t of [-.24,-.08,.08,.24]){
      const f=t*L;
      const p=edge(a,f,.84).lerp(edge(b,f,.84),.5);
      const size=Math.max(.45,Math.min(1.08,gap));
      instance('pad',p,b.heading,size,.94,Math.min(2.25,L*.1));
    }
    if(r.phase==='approach'||r.phase==='depart')return;
    const lines=[[.22,.01],[.25,.31],[-.25,-.31],[-.22,-.01],[.13,.13],[-.13,-.13]];
    const dia=L<90?.044:L<170?.058:.08;
    for(let i=0;i<lines.length;i++){
      const [u,w]=lines[i],start=edge(a,u*L,ya+.29),end=edge(b,w*L,yb+.29);
      instance('bitt',start,a.heading,.55,.60,1.15);
      instance('bitt',end,b.heading,.55,.60,1.15);
      const fraction=Math.min(1,r.progress*6-i);
      if(fraction<=0)continue;
      rope(start,start.clone().lerp(end,fraction),dia,.09+Math.min(.3,start.distanceTo(end)*.02)+.35*(1-fraction));
    }
    if(r.phase!=='tied')return;
    const from=pin(a,-1,-along/2,ya+.5,1.3),to=pin(b,1,along/2,yb+.5,1.3);
    d.subVectors(to,from);
    const span=d.length();
    const acrossDeck=new T.Vector3(d.z,0,-d.x).normalize();
    d.normalize();
    rot.setFromRotationMatrix(new T.Matrix4().makeBasis(acrossDeck,d.clone().cross(acrossDeck),d));
    instance('gangway',mid.copy(from).lerp(to,.5),0,1.1,1.24,span,rot);
  }
  return {
    draw(s,visible,time,env){
      for(const g of groups.values())g.count=0;
      if(s?.ghostSelf){
        const self=s.ghostSelf;
        const boats=new Map([[self.id,{...self,model:s.own?.spec?.appearance??s.ship?.model,
          y:env.motion?.(self.x,self.z,time,self.length,self.heading)?.y??0,raft:s.ghostRaft}]]);
        for(const g of s.ghosts){
          const rec=visible.get(g.id);
          if(rec)boats.set(g.id,{...g,x:rec.boat.position.x,y:rec.boat.position.y,z:rec.boat.position.z,heading:-rec.boat.rotation.y});
        }
        for(const a of boats.values()){
          const r=a.raft,b=r&&boats.get(r.id);
          if(!b||r.phase==='clear'||(b.id===self.id&&!a.solid))continue;
          link(a,b,r);
        }
      }
      for(const g of groups.values()){g.visible=!!g.count;g.instanceMatrix.needsUpdate=true;}
    },
    dispose(){
      for(const g of groups.values()){g.removeFromParent();g.dispose();}
      kit.dispose();mat.dispose();groups.clear();
    }
  };
}
