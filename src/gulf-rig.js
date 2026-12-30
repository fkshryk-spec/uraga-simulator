import {linePoints} from './gulf-berth.js';
import {apronPlan} from './atlantic-plans.js';
import {clamp} from './north-voyage.js';

// Shipboard hose headers: see lng-carrier.js and the 180 m tanker in boats.js.
// Keep sockets tied to the ship in all phases, including the offshore hose.
export function couplings(port){
  const lng=port.kind==='lng';
  const count=['freeport','calcasieu','plaquemines'].includes(port.key)?4:lng?3:2;
  const centre=apronPlan(port).arm+12;
  return Array.from({length:count},(_,j)=>{
    const i=j-(count-1)/2;
    return {base:centre+i*(port.key==='freeport'?4:5),
      tip:centre+(lng?(j-Math.floor(count/2))*3.3:i*2)};
  });
}
const ease=t=>t*t*(3-2*t);
// Two equal rigid links intersect on the upper circle branch. The knuckle
// stays on the quay side; the last swivel moves onto the ship's flange.
export function joints(base,end,u){
  const p=[base,8,4],tip=[base+(end[0]-base)*u,11+(end[1]-11)*u,1+(end[2]-1)*u];
  const [dx,dy,dz]=tip.map((v,i)=>v-p[i]),a=Math.hypot(dz,dy);
  const r=Math.sqrt(100-(dx*dx+a*a)/4)/a;
  return [p,[base+dx/2,8+dy/2-dz*r,4+dz/2+dy*r],tip];
}
// Wait for an actual docking operation before loading the work crew pack.
// Offshore floating buoys have neither a shore party nor a pier.
export function docksideHandlers(T,tools,group){
  let crew,pending=false,removed=false;
  return {
    update(s,time){
      const d=s?.dock;
      if(crew)crew.root.visible=false;
      if(!d||d.buoy||d.gap>90||!tools.crew||removed)return;
      if(!crew&&!pending){
        pending=true;
        tools.readPack(tools.crew).then(factory=>factory(T,tools)).then(model=>{
          if(removed){model.dispose();return;}
          crew=model;crew.root.visible=false;group.add(crew.root);
        }).catch(e=>console.warn('Quay crew',e));
      }
      return crew?.attend(linePoints(d,s.ship),d.lines,time);
    },
    dispose(){removed=true;crew?.dispose();}
  };
}
export function rig(T,group,port,models,material,art){
  const buoy=port.kind==='loop',lng=port.kind==='lng';
  const axis=new T.Vector3(0,1,0),vec=new T.Vector3(),pose=new T.Object3D();
  const banks={};
  function batch(name,count){
    const mesh=new T.InstancedMesh(models.get(name),material,count);
    mesh.name='Rig · '+name;mesh.count=0;mesh.frustumCulled=false;
    mesh.castShadow=name.startsWith('Transfer');mesh.receiveShadow=true;
    art.add(mesh);group.add(mesh);banks[name]=mesh;
  }
  batch('MooringWarp',60);batch('TransferSocket',16);batch('TransferLink',12);
  if(buoy)batch('OilHose',42);
  function part(name,p,dir,scale){
    const mesh=banks[name];
    pose.position.fromArray(p);pose.scale.fromArray(scale);
    pose.quaternion.setFromUnitVectors(axis,dir.normalize());pose.updateMatrix();
    mesh.setMatrixAt(mesh.count++,pose.matrix);
  }
  function segment(name,p,q,r=1){
    vec.set(q[0]-p[0],q[1]-p[1],q[2]-p[2]);
    if(vec.lengthSq()>.000001)part(name,p,vec,[r,vec.length(),r]);
  }
  function socket(p,r=1){
    part('TransferSocket',p,vec.set(0,0,1),[r,r,r]);
  }
  function warp(p,q,u,r){
    let a=p;
    for(let j=1;j<=10;j++){
      const t=j/10*u;
      const b=p.map((v,i)=>v+(q[i]-v)*t);
      b[1]-=4*t*(1-t)*(1.25-.75*u);
      segment('MooringWarp',a,b,r);a=b;
    }
  }
  const banksList=Object.values(banks),arms=buoy||!lng&&port.kind!=='crude'?[]:couplings(port);
  let previous;
  return (s,grips)=>{
    const d=s?.dock;
    const stage=d?[d.gap,d.lines,d.extension,!!grips].join('/'):'idle';
    if(stage===previous)return;
    previous=stage;
    for(const m of banksList)m.count=0;
    const u=ease(d?.extension??0);
    if(buoy&&d){
      const w=s.ship.beam/2,L=s.ship.length;
      const deck=8*Math.sqrt(s.ship.beam/29*L/180);
      warp([0,deck+.5,d.gap+4],[0,2,3],d.lines,.16);
      const tip=[w*.907,deck*1.23,d.gap+L*(.5-12/180)];
      socket(tip);
      let a=[3,1.12,0];
      for(let j=1;j<=42;j++){
        const t=j/42;
        const b=[3+(w+10)*Math.sin(t*1.55)-u*(w+13-tip[0])*Math.pow(t,10)+9*Math.sin(t*Math.PI),
          .52+(.6*(1-t)**8)+u*(tip[1]-.52)*t**14,tip[2]*t];
        if(j===42&&u===1)b[0]=tip[0];
        segment('OilHose',a,b,.78);a=b;
      }
      socket(a);
    }else if(!buoy){
      const deck=lng?15.1:port.coastal&&s?Math.max(3.3,8*Math.sqrt(s.ship.beam/29*s.ship.length/180)):8*Math.sqrt(32.2/29);
      const edge=-.785-(d?.gap??.16);
      if(d){
        linePoints(d,s.ship).forEach(([x,b],i)=>{
          const station=(x-d.x)/s.ship.length;
          const inset=Math.abs(station)>.4?(station>0?(lng?10:5):2.6):1.1;
          const u=clamp(6*d.lines-i,0,1);
          const end=[b,.43,port.berth?1.215:.75],hands=grips?.[i];
          if(hands&&u>.64&&u<1){
            const hold=ease(clamp((u-.64)/.2,0,1))*ease(clamp((1-u)/.04,0,1));
            end[0]+=(hands.x-b)*hold;end[1]+=(hands.y-.43)*hold;end[2]+=(hands.z-.75)*hold;
          }
          warp([x,deck-2.24+(lng&&station>.36?3.8:0),edge-inset],end,
            hands?Math.min(1,u/.84):u,lng?.103:.086);
        });
      }
      for(const {base,tip} of arms){
        const end=[tip,(lng?19.76:deck*1.23)-2.9,edge-(lng?.5:1.5)];
        if(d){
          socket(end,.83);
          if(!lng)segment('TransferLink',end,[tip,end[1],edge-4.8],.8);
        }
        const [foot,elbow,out]=joints(base,end,u);
        segment('TransferLink',foot,elbow);segment('TransferLink',elbow,out);
        socket(elbow);socket(out);
      }
    }
    for(const m of banksList)m.instanceMatrix.needsUpdate=true;
  };
}
