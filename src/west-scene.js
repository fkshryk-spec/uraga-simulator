import {canalCourse} from './canal-profile.js';
import {portForm,portRound} from './pier-parts.js';
import * as T from 'three';
import {pierLedges} from './equipment-points.js';
import {bridges,signals} from './western.js';
import {setoFairways,chevron} from './seto-fairways.js';
import {addBisanSignals} from './bisan-scene.js';
import {addMarks} from './marks.js';
import {westernMarks} from './west-marks.js';
import {westLand} from './west-land.js';
import {foreignScene} from './foreign-scene.js';
import {addTransits,kanmonTransits,transitFor} from './kanmon-transits.js';
import {kanmonBridge} from './kanmon-bridge.js';
import {harumiPath} from './passage.js';
import {courseHeight} from './course-chart.js';
import {oysterScene} from './raft-scene.js';
import {ondoScenery} from './ondo-scenery.js';
import {etajimaQuays} from './etajima-quays.js';
import {axisEnd} from './transit-lines.js';

const deg=Math.PI/180;
// Schematic suspension bridges. Build girders and cables in bridge coordinates
// so the same model can be placed on the measured orientation of each span.
function suspension(info){
  const {length,span,clearance}=info,group=new T.Group(),parts=[];
  const up=new T.Vector3(0,1,0),axis=new T.Vector3(),tmp=new T.Object3D();
  const paint=info.name==='関門橋'?0xabbdb3:0xc1c9ca;
  const beam=(a,b,w,d,color)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    tmp.position.lerpVectors(p,q,.5);
    tmp.quaternion.setFromUnitVectors(up,axis.subVectors(q,p).normalize());
    tmp.scale.set(w,p.distanceTo(q),d);tmp.updateMatrix();
    parts.push([tmp.matrix.clone(),new T.Color(color)]);
  };
  const deck=clearance+8,peak=info.tower-4,half=length/2;
  beam([-half,deck,0],[half,deck,0],3.4,27,0x849296);
  beam([-half,deck+2,0],[half,deck+2,0],.8,25,0x495c68);
  const cable=x=>Math.abs(x)<span/2 ? deck+6+(peak-deck-6)*(2*x/span)**2
    : deck+4+(peak-deck-4)*((half-Math.abs(x))/(half-span/2))**1.62;
  for(const side of [-1,1]){
    const x=side*span/2;
    pierLedges(group,x,12,58);
    beam([x,-4,0],[x,12,0],41,58,0x8f9591);
    beam([x,11,0],[x,19,0],28,52,0x697983);
    for(const z of [-1,1])beam([x,16,z*20],[x,peak+4,z*14],13,8,paint);
    for(const y of [deck-9,deck+32,peak-28,peak-3])beam([x,y,-15],[x,y,15],8,7,paint);
    const z=side*13.5;
    beam([-half,deck+3,z],[half,deck+3,z],1.6,1.1,paint);
    beam([-half,clearance,z],[half,clearance,z],2,2,paint);
    const n=2*Math.ceil(half/20);
    for(let i=0;i<n;i++){
      const x=length*i/n-half,u=length*(i+1)/n-half;
      beam([x,deck+2,z],[x,cable(x),z],.72,.72,paint);
      beam([x,cable(x),z],[u,cable(u),z],2.4,2.4,paint);
      beam([x,i%2?clearance:deck,z],[u,i%2?deck:clearance,z],1.3,1.3,paint);
    }
  }
  const model=new T.InstancedMesh(portForm(T,'Steel'),new T.MeshPhongMaterial({shininess:14}),parts.length);
  parts.forEach(([m,c],i)=>{model.setMatrixAt(i,m);model.setColorAt(i,c);});
  group.add(model);
  group.position.set(info.x,0,info.z);group.rotation.y=(90-info.bearing)*deg;
  return group;
}
function line(points,color,dash,loop=false,segments=false){
  const geo=new T.BufferGeometry().setFromPoints((loop?[...points,points[0]]:points).map(p=>new T.Vector3(p.x,1.9,p.z)));
  const mat=dash?new T.LineDashedMaterial({color,dashSize:62,gapSize:38}):new T.LineBasicMaterial({color});
  const obj=segments?new T.LineSegments(geo,mat):new T.Line(geo,mat);obj.computeLineDistances();return obj;
}
function addFairways(guidance){
  const chart=setoFairways();
  if(!chart)return;
  for(const route of chart.routes){
    const group=new T.Group();
    group.name=route.name;
    for(const ring of route.rings)group.add(line(ring,0xff6c5b,false,true));
    if(route.center.length)group.add(line(route.center,0x6de5fc,true));
    if(route.arrows.length){
      const vertices=[];
      for(const marker of route.arrows){
        const [a,b,c]=chevron(marker,72);
        for(const p of [a,b,b,c])vertices.push(new T.Vector3(p.x,1.9,p.z));
      }
      group.add(new T.LineSegments(new T.BufferGeometry().setFromPoints(vertices),
        new T.LineBasicMaterial({color:0x6de5fc})));
    }
    guidance.add(group);
  }
  guidance.add(line(chart.gate,0xffd36a,true),line(chart.divider,0xffd36a,false));
}
export function westernScene(scene,env){
  const overseas=foreignScene(scene,line,suspension,env.water);
  let land=null,updateTransits,updateBisan;
  const ranges=[];
  // One depth-tested course for all charts. Physical fairway dividers,
  // marks and opposing traffic lanes live in their own layers.
  let trace,tracePath,locks;
  const root=new T.Group(),guidance=new T.Group(),fixed=new T.Group();
  root.add(fixed);
  root.visible=false;scene.add(root);root.add(guidance);
  const rafts=oysterScene(root);
  const quays=etajimaQuays(root,fixed),ondo=ondoScenery(fixed);
  return (sim,camera,clean,plan,low=false,guide=null)=>{
    const v=sim.west;
    // Continuing after the finish keeps the original orientation line,
    // without a reference heading. Bay free sailing has no course overlay.
    const freePath=sim.freeSailing&&v?.geography.mode!=='bay'&&!v?.tide?.noGuide
      ?v?.path??(sim.mode==='harumiRun'?harumiPath:null):null;
    const path=clean||sim.hideRoutes?null:guide?.path??freePath;
    if(path!==tracePath){
      if(trace){scene.remove(trace);trace.geometry.dispose();trace.material.dispose();}
      tracePath=path;
      const highlight=guide?.supplementary||guide?.axis;
      locks=v?.locks&&path?canalCourse(v,path):null;
      trace=path?line(locks?.points??path,highlight?0x8ff3e1:0xffffff,true,false,!!locks):null;
      if(trace){
        trace.position.y=courseHeight(guide)-1.9;
        scene.add(trace);
      }
    }
    if(locks&&(trace.userData.lift!==v.waterLevel||trace.userData.flight!==v.nextLock||trace.userData.chamber!==v.lock?.step)){
      locks.update(v,trace.geometry.getAttribute('position'));
      trace.userData.lift=v.waterLevel;
      trace.userData.flight=v.nextLock;
      trace.userData.chamber=v.lock?.step;
    }
    const pendingWorld=overseas(sim,camera,clean,plan,low);
    if(!v||v.route.chart){
      root.visible=false;
      if(land){
        land(camera,sim.own,false,false);land.dispose();land=null;
        delete scene.userData.kureGround;
      }
      return !!pendingWorld;
    }
    if(!land){
      land=westLand(scene,v.geography,env.land.material);
    }
    if(!updateTransits){
      addMarks(root,null,westernMarks,false,scene,'navigationWest',v.geography.mode?null:sim.coast);
      for(const b of bridges)fixed.add(b.name==='関門橋'?kanmonBridge(b):suspension(b));
      updateTransits=addTransits(fixed);
      for(const mark of kanmonTransits){
        const lead=line([mark.front,axisEnd(mark)],0xffd36a,false);
        lead.material.transparent=true;lead.material.opacity=.95;
        ranges.push({mark,lead});guidance.add(lead);
      }
      addFairways(guidance);
      updateBisan=addBisanSignals(fixed,guidance,line);
      for(const p of signals){
        const tower=new T.Mesh(portRound(T,'Post',1.8,2.6,43),new T.MeshLambertMaterial({color:0xe6e9ea}));
        tower.position.set(p.x,21,p.z);fixed.add(tower);
      }
    }
    const offset=sim.level?.offset??0;
    root.userData.tideOffset=offset;fixed.position.y=-offset;
    const pending=land(camera,sim.own,true,plan,offset,low);
    root.userData.updateLights(sim.time,camera,sim.epoch+sim.time*1000,sim.feed?.weather);
    updateTransits(sim,camera,clean,land.ground);
    updateBisan(sim,camera,land.ground);
    rafts(sim,camera);
    quays(sim.own);
    ondo(camera,land.ground);
    const active=transitFor(sim.own);
    for(const {mark,lead} of ranges){
      lead.visible=mark.id===active?.id||mark.direction===(sim.mode==='kanmonEast'?'east':'west');
      lead.material.opacity=mark.id===active?.id?1:.66;
    }
    root.visible=true;guidance.visible=!clean&&!sim.hideRoutes;
    return pending;
  };
}
