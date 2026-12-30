import * as T from 'three';
import {portForm,portRound} from './pier-parts.js';
import {nearbyQuays} from './coastal-berth.js';
import {coasterLayouts} from './coaster499.js';
import {lineHandlers} from './line-handlers.js';
import {readPack} from './area-loader.js';
import {fittingAt} from './equipment-points.js';
import {leads,ropeSpec} from './mooring-work.js';
import {finishChibaQuay} from './chiba-apron.js';
import {fenderLayout,fixedPads} from './hull-gap.js';
import {berthHardware} from './berth-hardware.js';
import {raftFittings,displayFace} from './alongside-view.js';
import {deckLevel} from './alongside.js';
export {fenderLayout};

// Illustrative fixtures. Work in a local frame even for long offshore runs.
const length=e=>Math.hypot(e.u-e.x,e.v-e.z);
function quayside(e,t,sea){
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
export function lineEnds(b,{edge:e,side},offset,body){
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
    const ship=body?new T.Vector3(side*x,y,z).applyQuaternion(body.quaternion).add(body.position):
      {x:b.x+side*x*ct-z*st,y,z:b.z+side*x*st+z*ct};
    const t=((ship.x-e.x)*sx+(ship.z-e.z)*sz)/(span*span);
    const dir=Math.sign((st*sx-ct*sz)*-z);
    const post=Math.min(n-1,Math.max(0,Math.round((t+dir*Math.min(15,L*.13)/span)*n-.5)));
    return {ship,post,shore:{...quayside(e,(post+.5)/n,-1),y:e.height+.42-offset},t,dir};
  });
}

// Bitts lead to the same posts as the quay geometry, even on a reversed edge.
export function leadPlan(b,face,ends,offset){
  const e=face.edge,n=pitch(e),span=length(e),used=new Map();
  return leads.map(([,,end,direction])=>{
    const {ship,t,dir}=ends[end];
    const reach=b.spec.length*(direction<0?.29:.16);
    const post=Math.max(0,Math.min(n-1,Math.round((t+dir*direction*reach/span)*n-.5)));
    const layer=used.get(post)??0;
    used.set(post,layer+1);
    const shore={...quayside(e,(post+.5)/n,-1),y:e.height+.42-offset+.064*layer};
    return {ship,shore,end,post,bight:!direction,layer};
  });
}

// Scale the floating fender to the vessel and the actual gap to its hull.
// A tug alongside needs clearance, too. The fixed rubber pads stay put.
export function rollerDemand(b,offset,tugs){
  const smooth=T.MathUtils.smoothstep;
  return Math.max(smooth(b.spec.length,100,170),smooth(Math.abs(offset),.9,1.65),tugs?.boats?.length?1:0);
}

function release(mesh){
  mesh.removeFromParent();
  mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
}

export function quayFittings(root,decode){
  const alongside=raftFittings(root,decode);
  const fixed=new T.Group(),floating=new T.Group();
  let handlers,crew,pending=false,disposed=false,hardware,loading=false;
  function requestHardware(){
    if(loading||hardware!==undefined||typeof MOORING_GLB==='undefined'||!decode)return;
    loading=true;
    Promise.resolve().then(()=>decode(MOORING_GLB)).then(source=>{
      hardware=berthHardware(root,source,bollardLayout);
      if(disposed){hardware.dispose();return;}
      for(const m of [...fixed.children,...floating.children])release(m);
      fixed.removeFromParent();floating.removeFromParent();
    }).catch(error=>{hardware=false;console.warn('Mooring hardware',error);})
      .finally(()=>{loading=false;});
  }
  function requestCrew(){
    if(crew!==undefined||pending||typeof CREW_PACK==='undefined')return;
    pending=true;
    readPack(CREW_PACK).then(factory=>factory(T,{readPack,decode})).then(model=>{
      if(disposed){model.dispose();return;}
      crew=model;root.add(crew.root);
    }).catch(err=>{crew=false;console.warn('Mooring crew',err);})
      .finally(()=>{pending=false;});
  }
  fixed.name='防舷材・係船柱';floating.name='浮遊防舷材';
  root.add(fixed,floating);
  let last,origin,rope,ropesAt,rollers=[],deployed=0,lastTime;
  const temp=new T.Object3D(),tint=new T.Color();
  const axis=new T.Vector3(0,1,0),delta=new T.Vector3();
  function rebuild(sim,offset){
    const b=sim.own;
    origin={x:b.x,z:b.z,spec:b.spec};
    fixed.position.set(b.x,0,b.z);floating.position.set(b.x,0,b.z);
    fixed.userData.portFittings=[];
    for(const mesh of [...fixed.children,...floating.children])release(mesh);
    const blocks=[],bitts=[],floats=[],cylinders=[],cells=[];
    rollers=[];
    function add(rows,p,y,w,h,d,angle,c){
      rows.push([p.x-b.x,y,p.z-b.z,w,h,d,angle,c]);
    }
    for(const e of nearbyQuays(sim)){
      const {count:n,cap}=bollardLayout(e),h=e.height,yaw=-Math.atan2(e.v-e.z,e.u-e.x);
      // The visual terrain can be below the estimated working height of
      // the berth. Seat the crew, posts and fender hangers on one coping.
      add(blocks,quayside(e,.5,-1.56),h-.707,length(e),1.41,3.16,yaw,0xa8a497);
      add(blocks,quayside(e,.5,-.06),h-.114,length(e),.21,.21,yaw,0xc9c4b4);
      for(let j=0;j<n;j++){
        const t=(j+.5)/n,p=quayside(e,t,-1);
        if((p.x-b.x)**2+(p.z-b.z)**2>980**2)continue;
        fittingAt(fixed,'Bollard',p.x-b.x,h,p.z-b.z,yaw);
        add(blocks,p,h+.076,.91,.15,.87,yaw,0x403f3a);
        add(blocks,p,h+.15,.885,.034,.84,yaw,0x56544d);
        add(bitts,p,h+.18,.55,.06,.55,0,0x202932);
        add(bitts,p,h+.39,.46,.62,.46,0,0x252c31);
        add(bitts,p,h+.639,.52,.054,.52,0,0x192027);
        add(bitts,p,h+.665,.662,.045,.662,0,0x94642d);
        add(bitts,p,h+.75,.7,.156,.7,0,cap);
        add(bitts,p,h+.831,.674,.018,.674,0,0xe0ac44);
        for(const along of [-.32,.32])for(const inland of [-.3,.3]){
          add(bitts,quayside(e,t+along/length(e),-1+inland),h+.187,.073,.048,.073,0,0x252d32);
        }
        if(j%2===0){
          const f=quayside(e,(j+.93)/n,0);
          rollers.push({x:f.x,z:f.z,nx:e.nx,nz:e.nz,yaw,amount:-1});
          add(floats,f,.31,1.64,4.32,1.64,yaw,0x1e272d);
          for(const s of [-1,1])
            add(floats,quayside(e,(j+.93)/n+s*1.32/length(e),0),.31,1.76,.26,1.76,yaw,0x333b3d);
        }
      }
      const {form,count}=fenderLayout(e,b.spec.length),len=length(e);
      const normal=Math.sign((e.v-e.z)*e.nx-(e.u-e.x)*e.nz);
      for(let j=0;j<count;j++){
        const t=(j+.5)/count,q=quayside(e,t,.44);
        if((q.x-b.x)**2+(q.z-b.z)**2>980**2)continue;
        // +Z of the wear panel faces the water. The quay polyline can
        // run either way and the surface normal is independent of it.
        const face=Math.atan2(e.nx,e.nz),foot=quayside(e,t,0);
        if(j%4===2&&len/count>8){
          const step=quayside(e,(j+.88)/count,0);
          fittingAt(fixed,'Ladder',step.x-b.x,h,step.z-b.z,face);
        }
        if(form==='cylinder'){
          fittingAt(fixed,'Suspension',q.x-b.x,h-1.68,q.z-b.z,face);
          add(cylinders,q,h-1.68,.94,2.45,.94,yaw,0x22272a);
          for(const s of [-1,1]){
            add(blocks,quayside(e,t+s*.9/len,.3),h-.94,.065,1.42,.065,yaw,0x626764);
            add(cylinders,quayside(e,t+s*1.23/len,.44),h-1.68,.51,.045,.51,yaw,0x0e161d);
          }
        }else if(form==='V'){
          fittingAt(fixed,'VPad',foot.x-b.x,h-1.86,foot.z-b.z,face);
          for(const s of [-1,1])
            add(blocks,quayside(e,t+s*.45/len,.35),h-1.86,.27,3.14,.96,yaw+s*.49*normal,0x282f33);
          add(blocks,quayside(e,t,.77),h-1.86,.84,3.14,.24,yaw,0x151b21);
          add(blocks,quayside(e,t,.77),h-.45,.91,.16,.27,yaw,0xd19034);
        }else{
          fittingAt(fixed,'CellPad',foot.x-b.x,h-1.91,foot.z-b.z,face);
          add(cells,quayside(e,t,.34),h-1.91,1.7,.62,1.7,yaw,0x192129);
          add(cells,quayside(e,t,.1),h-1.91,2.12,.23,2.12,yaw,0x293137);
          add(blocks,quayside(e,t,.65),h-1.91,2.18,3.36,.21,yaw,0x303539);
          for(const [shift,width,reach] of fixedPads.cell)
            add(blocks,quayside(e,t+shift/len,reach-.055),h-1.91,width,3.02,.11,yaw,0x1b2229);
        }
      }
    }
    function batch(rows,parent,box=false,across=false,outward=false){
      if(!rows.length)return;
      const geo=box?portForm(T,'Plate'):portRound(T,'Post',.5,.5,1);
      const mesh=new T.InstancedMesh(geo,new T.MeshLambertMaterial(),rows.length);
      if(box)finishChibaQuay(mesh.material,root.parent,b);
      rows.forEach(([x,y,z,w,h,d,yaw,c],i)=>{
        temp.position.set(x,y,z);temp.rotation.set(outward?Math.PI*.5:0,yaw,across?Math.PI*.5:0,'YXZ');
        temp.scale.set(w,h,d);temp.updateMatrix();
        mesh.setMatrixAt(i,temp.matrix);mesh.setColorAt(i,tint.set(c));
      });
      mesh.computeBoundingSphere();parent.add(mesh);
    }
    batch(blocks,fixed,true);batch(bitts,fixed);
    batch(cylinders,fixed,false,true);batch(cells,fixed,false,false,true);
    batch(floats,floating,false,true);
    if(last!==sim){lastTime=sim.time;deployed=rollerDemand(b,offset,sim.tugs);}
    last=sim;ropesAt=undefined;
  }
  function floatAlongside(sim,offset){
    const b=sim.own,target=rollerDemand(b,offset,sim.tugs);
    const dt=Math.min(1,Math.max(0,(sim.time??0)-(lastTime??0)));
    lastTime=sim.time;
    deployed+=(target-deployed)*(1-Math.exp(-dt/1.4));
    if(hardware){hardware.update(sim,offset,deployed);return;}
    floating.visible=deployed>.001&&rollers.length>0;
    if(!floating.visible)return;
    const ct=Math.cos(b.heading),st=Math.sin(b.heading),mesh=floating.children[0];
    let changed=false;
    for(let i=0;i<rollers.length;i++){
      const f=rollers[i],dx=f.x-b.x,dz=f.z-b.z;
      const fore=Math.max(0,Math.abs(dx*st-dz*ct)-b.spec.length*.5);
      const beam=Math.max(0,Math.abs(dx*ct+dz*st)-b.spec.beam*.5);
      const amount=deployed*(1-T.MathUtils.smoothstep(Math.hypot(fore,beam),10,195));
      if(Math.abs(amount-f.amount)<.002)continue;
      f.amount=amount;changed=true;
      const reach=.87*amount,scale=Math.max(.001,amount);
      temp.rotation.set(0,f.yaw,Math.PI*.5,'YXZ');
      for(let k=0;k<3;k++){
        const arm=k?(k===1?-1:1)*1.32*scale:0;
        temp.position.set(f.x-origin.x+f.nx*reach+arm*Math.cos(f.yaw),.31*scale,
          f.z-origin.z+f.nz*reach-arm*Math.sin(f.yaw));
        temp.scale.set(k?1.76:1.64,k?.26:4.32,k?1.76:1.64).multiplyScalar(scale);
        temp.updateMatrix();mesh.setMatrixAt(i*3+k,temp.matrix);
      }
    }
    if(changed)mesh.instanceMatrix.needsUpdate=true;
  }
  function rig(sim,offset,body,ends){
    const b=sim.own,segments=12;
    if(!rope){
      rope=new T.InstancedMesh(portRound(T,'Cable',.5,.5,1),
        new T.MeshLambertMaterial({color:0xf7d5a1}),segments*2);
      rope.name='船首索・船尾索';root.add(rope);
    }
    rope.visible=true;
    const diameter=ropeSpec(b.spec).mm*.001;
    const m=sim.mooring;
    const working=ends.some(pair=>pair.lead);
    if(!body&&!working&&ropesAt&&!ropesAt.working&&ropesAt.x===b.x&&ropesAt.z===b.z&&ropesAt.h===b.heading&&
      ropesAt.key===m.edge.key&&ropesAt.side===m.side&&Math.abs(ropesAt.offset-offset)<.01)return;
    ropesAt={x:b.x,z:b.z,h:b.heading,key:m.edge.key,side:m.side,offset,working};
    rope.position.set(b.x,0,b.z);
    let i=0;
    for(const {ship:a,shore,lead,travel,grip} of ends){
      const end=lead??shore;
      // A taut line passes over the quay lip before turning down to a low
      // shipboard bitt. Keep short leads clear of the vertical fender face.
      const dy=end.y-a.y,sag=Math.min(.20,.013*Math.hypot(a.x-end.x,a.z-end.z));
      const inlandLead=(a.x-end.x)*m.edge.nx+(a.z-end.z)*m.edge.nz;
      let x=a.x-b.x,y=a.y,z=a.z-b.z;
      for(let j=1;j<=segments;j++){
        const t=j/segments;
        let u=a.x-b.x+(end.x-a.x)*t,w=a.z-b.z+(end.z-a.z)*t;
        const distance=(1-t)*inlandLead-1;
        const lip=lead&&travel<1?-Infinity:shore.y-.28-Math.max(0,distance)*.2;
        let v=Math.max(a.y+dy*t-4*sag*t*(1-t),Math.min(lip,a.y+4*t));
        if(grip?.weight){
          // While feeding out, pin the first segment to the deckhand's gloves.
          const wgt=grip.weight*(segments-j)/(segments-1);
          u+=(grip.x-(a.x-b.x)-(end.x-a.x)/segments)*wgt;
          w+=(grip.z-(a.z-b.z)-(end.z-a.z)/segments)*wgt;
          v+=(grip.y-a.y-dy/segments+4*sag*(segments-1)/(segments*segments))*wgt;
        }
        delta.set(u-x,v-y,w-z);
        temp.position.set((x+u)/2,(y+v)/2,(z+w)/2);temp.scale.set(diameter,delta.length()+.007,diameter);
        temp.quaternion.setFromUnitVectors(axis,delta.normalize());temp.updateMatrix();
        rope.setMatrixAt(i++,temp.matrix);x=u;y=v;z=w;
      }
    }
    rope.instanceMatrix.needsUpdate=true;rope.computeBoundingSphere();
  }
  return {
    update(sim,offset=0,day=1,body){
      const b=sim.own;
      requestHardware();
      if(hardware){
        if(last!==sim){last=sim;lastTime=sim.time;deployed=rollerDemand(b,offset,sim.tugs);}
      }else if(!loading&&(last!==sim||!origin||origin.spec!==b.spec||Math.hypot(b.x-origin.x,b.z-origin.z)>150))rebuild(sim,offset);
      fixed.position.y=-offset;
      if(!loading)floatAlongside(sim,offset);
      const approach=sim.berthFace;
      const face=displayFace(sim,sim.mooring||(!sim.noLanding&&approach?.parallel&&approach.gap<24?approach:null));
      alongside.update(sim,hardware?.parts);
      if(face?.edge.raftId!=null)offset=0;
      if(face||(!sim.noLanding&&approach?.gap<90))requestCrew();
      const ends=face&&lineEnds(b,face,offset,body);
      if(crew||pending){
        if(crew)crew.update(sim,face,ends,day,face&&leadPlan(b,face,ends,offset));
        return loading||pending||alongside.pending;
      }
      if(!handlers&&!face)return loading||alongside.pending;
      handlers??=lineHandlers(root);
      handlers.update(sim,face,ends,day);
      if(sim.mooring){
        rig(sim,offset,body,ends);
        rope.material.emissive.setRGB(.24,.16,.07).multiplyScalar(1-day);
      }else if(rope)rope.visible=false;
      return loading||alongside.pending;
    },
    dispose(){
      disposed=true;
      alongside.dispose();
      if(hardware)hardware.dispose();
      if(crew)crew.dispose();
      for(const mesh of [...fixed.children,...floating.children])release(mesh);
      fixed.removeFromParent();floating.removeFromParent();
      handlers?.dispose();
      if(rope)release(rope);
      last=rope=ropesAt=undefined;
    }
  };
}
