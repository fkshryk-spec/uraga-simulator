import {portForm} from './pier-parts.js';
import {portPaint} from './paint.js';
import {fittingAt} from './equipment-points.js';
// Black Sea scenery only. OSM quay/pier geometry anchors each illustrative
// arrangement. Crane types, yard loads, colours and dimensions are estimates.
// Keep the site coordinates in the chart so they load only with this voyage.
const paint=[0x934f44,0x526d7b,0xc7bd97,0x3c7879,0xa56743];
const steel=0x536570,ivory=0xe0ddce,ochre=0xc58538;

function terminal(T,port,site,coast){
  const {x,z,bearing,kind}=site;
  const angle=(90-bearing)*Math.PI/180,s=Math.sin(angle),c=Math.cos(angle);
  const onLand=(u,v)=>coast.inland(x+c*u+s*v,z-s*u+c*v);
  if(!onLand(0,0))return null;
  const parts=[],obj=new T.Object3D(),up=new T.Vector3(0,1,0);
  function box(u,h,v,w,y,d,color){
    obj.position.set(u,h,v);obj.quaternion.identity();obj.scale.set(w,y,d);
    obj.updateMatrix();parts.push([obj.matrix.clone(),color]);
  }
  function brace(a,b,width,color){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    obj.position.lerpVectors(p,q,.5);
    obj.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
    obj.scale.set(width,p.distanceTo(q),width);
    obj.updateMatrix();parts.push([obj.matrix.clone(),color]);
  }
  if(kind==='yard'||kind==='boom'){
    const yard=kind==='yard',rise=yard?32:18,reach=yard?50:30,base=yard?8:5;
    const tint=yard?0x346986:ochre;
    for(const v of [-base,base]){
      for(const u of [-base,base]){
        if(!onLand(u,v))return null;
        box(u,.45,v,3,1.9,2.7,steel);
        brace([u,-2,v],[u*.62,rise,v],1.8,tint);
      }
      brace([-base*.96,3,v],[base*.62,rise,v],.8,ivory);
      brace([-base*.72,rise,v],[1,rise*1.62,v],1.3,tint);
      brace([base*.66,rise,v],[1,rise*1.62,v],1.3,ivory);
      brace([1,rise*1.62,v],[reach,rise,v],.32,ivory);
      brace([1,rise*1.62,v],[-base*2.6,rise,v],.32,ivory);
      box((reach-base*2.6)/2,rise,v,reach+base*2.6,1.8,1.3,tint);
    }
    box(1,rise*1.62,0,1.6,1.6,base*2+2,ochre);
    box(-base*1.8,rise+2,0,base,4,base*2,ivory);
    box(3,rise-2,0,4,3,base*2,steel);
    box(reach*.55,rise-.8,0,4,1.7,base*2,ivory);
    for(const v of [-3,3])brace([reach*.55,rise,v],[reach*.55,rise*.63,v],.23,steel);
    box(reach*.55,rise*.63,0,2,.9,8,ochre);
    if(yard)for(let i=0;i<2;i++)for(let j=0;j<5;j++){
      const u=15.8-i*3.1,v=(j-2)*6.35;
      if(![-1.3,1.3].every(a=>[-3,3].every(b=>onLand(u+a,v+b))))continue;
      for(let k=0;k<1+(i*2+j)%3;k++){
        box(u,1.24+k*2.54,v,2.46,2.48,6.1,paint[(i+j*2+k)%paint.length]);
      }
    }
  }else{
    // Small landings: boarding shelter, safety rail and mooring bollards.
    const size=kind==='jetty'?1.1:2;
    for(const u of [-size,size])for(const v of [-4,0,4]){
      if(!onLand(u,v))return null;
      box(u,1.3,v,.3,5,.3,steel);
      if(u>0){
        box(u,.4,v,.65,1.1,.65,ochre);
        box(u,.96,v,.84,.18,.84,steel);
      }
    }
    box(-size,1,0,.18,.15,8,ivory);
    box(0,3.9,0,size*2+.7,.4,9.6,0x598196);
    box(0,3.65,0,size*2+.8,.13,9.7,ivory);
  }
  const mesh=new T.InstancedMesh(portForm(T,'LowRise'),new T.MeshLambertMaterial(),parts.length);
  parts.forEach(([matrix,color],i)=>{
    mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,portPaint(new T.Color(color)));
  });
  mesh.name=port.name+' · 岸壁設備（推定）';
  mesh.position.set(x,0,z);mesh.rotation.y=angle;
  if(kind==='yard'||kind==='boom'){
    const yard=kind==='yard';
    fittingAt(mesh,'CraneCab',3,yard?27.5:13.5,yard?5.6:2.6,Math.PI/2,.73,.71,.74);
  }
  mesh.layers.enable(12);mesh.computeBoundingSphere();
  return mesh;
}

export function addBlackTerminals(T,group,chart,coast,land){
  const sites=(chart.berths??[]).flatMap((rows,i)=>rows.map(([lon,lat,bearing,kind])=>({
    ...chart.toLocal(lon,lat),bearing,kind,port:chart.ports[i]
  })));
  return ({x,z},low)=>{
    for(const site of sites){
      const visible=Math.hypot(site.x-x,site.z-z)<(low?4000:8500);
      if(visible&&site.mesh===undefined){
        site.mesh=terminal(T,site.port,site,coast);
        if(site.mesh)group.add(site.mesh);
      }
      if(!site.mesh)continue;
      site.mesh.visible=visible;
      if(visible)site.mesh.position.y=land.ground(site.x,site.z);
    }
  };
}
