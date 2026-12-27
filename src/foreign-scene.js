import * as T from 'three';
import {lockView} from './lock-view.js';
import {westLand} from './west-land.js';
import {project} from './coordinates.js';
import {foreignFeatures} from './overseas.js';

function frame(at,heading,paint){
  const beams=[],up=new T.Vector3(0,1,0),part=new T.Object3D();
  const beam=(a,b,w,d,color)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    part.position.lerpVectors(p,q,.5);
    part.quaternion.setFromUnitVectors(up,q.clone().sub(p).normalize());
    part.scale.set(w,p.distanceTo(q),d);part.updateMatrix();
    beams.push([part.matrix.clone(),new T.Color(color)]);
  };
  paint(beam);
  const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshPhongMaterial({shininess:10}),beams.length);
  beams.forEach(([mat,c],i)=>{mesh.setMatrixAt(i,mat);mesh.setColorAt(i,c);});
  mesh.position.set(at.x,0,at.z);
  mesh.rotation.y=(90-heading)*Math.PI/180;
  mesh.name=at.name;
  return mesh;
}
function crossing(b){
  return frame(b,b.heading,beam=>{
    const ivory=0xe2d8c4,gray=0x767e7b,steel=0x73888a;
    for(const sign of [-1,1]){
      const x=sign*b.span/2;
      if(b.kind==='beam'||b.kind==='cable'){
        const girder=b.kind==='beam',y=b.height+1.6,h=y+Math.min(180,b.span*.23);
        beam([0,y,0],[x*1.9,y,0],3.2,16,gray);
        beam([x,-3,0],[x,y,0],6,15,ivory);
        if(girder)continue;
        for(const z of [-8,8]){
          beam([x,y,z],[x,h,z*.45],6,4,ivory);
          for(let n=1;n<=15;n++)for(const f of [-1,1])
            beam([x,h-(15-n)*(h-y)*.035,z*.5],[x+f*x*n*.059,y+1,z],.62,.62,0xf8f4e6);
        }
        beam([x,h-7,-5],[x,h-7,5],4,4,ivory);
      }else{
        const rail=b.kind==='swing',y=b.height,r=rail?158:59;
        // Open leaves point along their banks, never across the passage.
        beam([x,y,-r],[x,y,r],rail?3:1.6,rail?16:11,steel);
        if(rail){
          beam([x,-4,0],[x,y,0],28,28,gray);
          for(const off of [-7,7]){
            beam([x+off,y+11,-r],[x+off,y+11,r],1.3,1.3,steel);
            for(let n=0;n<22;n++)beam([x+off,y+(n%2)*11,-r+n*r/11],[x+off,y+11-(n%2)*11,-r+(n+1)*r/11],1.4,1.4,steel);
          }
        }
      }
    }
  });
}
// Abstract cargo equipment marks civilian terminals only. Their representative
// coordinates are sourced; individual crane positions and dimensions are not.
function terminal(port,coast){
  let at;
  for(let r=15;r<2600&&!at;r+=55)for(let i=0;i<32;i++){
    const a=i*Math.PI/16,x=port.x+r*Math.sin(a),z=port.z-r*Math.cos(a);
    if(!coast.inland(x,z))continue;
    if([0,1,2,3].every(j=>coast.inland(x+48*Math.sin(j*Math.PI/2),z+48*Math.cos(j*Math.PI/2)))){
      at={x,z,heading:i*11.25};break;
    }
  }
  if(!at)return;
  return frame({...port,...at},at.heading,beam=>{
    for(const x of [-28,22]){
      for(const z of [-9,9])beam([x-6,0,z],[x,62,z],4,4,0xa55032);
      beam([x-32,43,0],[x+44,43,0],4,7,0xebe7da);
      beam([x-32,43,0],[x,62,0],1,2,0xe4c792);
      beam([x+44,43,0],[x,62,0],1,2,0xe4c792);
    }
  });
}
function waterfront(chart,group,land,coast){
  const cells=new Map(),part=new T.Object3D();
  for(const [lon,lat,w,d,h,bearing] of chart.buildings??[]){
    const {x,z}=project(lon,lat);
    if(!coast.inland(x,z))continue;
    const key=Math.floor(x/1200)+','+Math.floor(z/1200);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push({x,z,w,d,h,bearing});
  }
  const districts=[];
  for(const rows of cells.values()){
    // Taller silhouettes are drawn first, so distant districts need only one reduced draw.
    rows.sort((a,b)=>b.h-a.h);
    const mesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),rows.length);
    rows.forEach(({x,z,w,d,h,bearing},i)=>{
      part.position.set(x,land.ground(x,z)+h/2-.4,z);
      part.scale.set(w,h+.8,d);
      part.rotation.y=(90-bearing)*Math.PI/180;
      part.updateMatrix();mesh.setMatrixAt(i,part.matrix);
      mesh.setColorAt(i,new T.Color([0xddd4c4,0xb7b9b9,0xe1dacb,0xc8bdb1,0xaaa9a6][i%5]));
    });
    group.add(mesh);districts.push({mesh,rows,tall:rows.filter(r=>r.h>=15).length});
  }
  return ({x,z},low)=>{
    for(const {mesh,rows,tall} of districts){
      const range=Math.hypot(rows[0].x-x,rows[0].z-z);
      mesh.count=range>(low?6500:11000)?0:range>(low?2300:4500)?tall:rows.length;
      mesh.visible=mesh.count>0;
    }
  };
}
export function foreignScene(scene,line){
  let active;
  return (sim,camera,clean,plan,low)=>{
    const v=sim.west,chart=v?.route.chart;
    if(active&&active.path!==chart?.route){
      active.group.removeFromParent();
      active.group.traverse(o=>{
        o.geometry?.dispose();o.material?.dispose();if(o.isInstancedMesh)o.dispose();
      });
      active.land(camera,sim.own,false,false);active.land.dispose();active=null;
    }
    if(!chart)return;
    if(!active){
      const group=new T.Group(),routes=new T.Group(),land=westLand(scene,v.geography);
      const {bridges,ports,lines}=foreignFeatures(chart);
      for(const b of bridges)group.add(crossing(b));
      for(const port of ports){
        const m=terminal(port,sim.coast);if(m)group.add(m);
      }
      for(const l of lines)routes.add(line(l.points,l.color,l.dash,l.loop));
      routes.add(line(v.path,0xffffff,true));group.add(routes);scene.add(group);
      active={path:chart.route,group,routes,land,locks:lockView(group,sim,frame)};
    }
    const pending=active.land(camera,sim.own,true,plan,0,low);
    active.buildings??=waterfront(chart,active.group,active.land,sim.coast);
    active.buildings(sim.own,low);
    active.locks?.(v,sim.own);
    active.group.visible=true;active.routes.visible=!clean&&!sim.freeSailing;
    return pending;
  };
}
