import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {stepLock} from '../src/locks.js';
import {courseGuide} from '../src/passage.js';
import {canalCourse,canalProfile,lockLevel,mitre,pointOfGate} from '../src/canal-profile.js';

const hooks=registerHooks({resolve(name,context,next){
  if(name==='three')return {url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true};
  return next(name,context);
}});
const {lockView}=await import('../src/lock-view.js');
hooks.deregister();
const start=()=>startWest(ships,'panama','container','archive',7);
const pt=(l,u,c=0)=>({x:l.x+u*l.sin+c*l.cos,z:l.z-u*l.cos+c*l.sin});
const near=(x,y,e=1e-5)=>assert.ok(Math.abs(x-y)<e,x+' vs '+y);
const view=sim=>{
  const parent=new T.Group();
  const update=lockView(parent,sim,({name})=>Object.assign(new T.Group(),{name}));
  return {parent,draw(){
    update(sim.west,sim.own);parent.updateMatrixWorld(true);
  }};
};
function sample(parent,{x,z}){
  const ray=new T.Raycaster(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));
  const water=[];parent.traverseVisible(o=>{if(o.userData.canalPool)water.push(o)});
  return ray.intersectObjects(water,false)[0]?.point.y??0;
}
test('six chambers fill separately, doors only pivot, shore and nearby reaches stay fixed',()=>{
  const sim=start(),{west:v,own:b}=sim,{parent,draw}=view(sim),profile=canalProfile(v.locks);
  for(const [j,l] of v.locks.entries()){
    Object.assign(b,pt(l,-l.totalLength/2-120),{heading:l.heading*Math.PI/180});
    const group=parent.getObjectByName(l.en).parent,dist=l.totalLength/l.steps;
    const moving=new Set();
    for(let frame=0;frame<=720;frame++){
      assert.ok(stepLock(sim,frame?1/60:0));draw();
      near(group.position.y,0);
      for(const gate of group.children.filter(o=>o.name==='Mitre gate')){
        near(gate.position.y,0);
        if(v.lock?.progress>.4&&v.lock.progress<.8)near(Math.abs(gate.rotation.y),mitre);
      }
      if(frame%12)continue;
      for(let i=0;i<l.steps;i++){
        const own=v.lock?.step===i,done=!v.lock||i<v.lock.step;
        const level=own?v.waterLevel:lockLevel(l,i+Number(done));
        const u=dist*(i+.5-l.steps/2);
        if(own&&v.lock.progress>.4&&v.lock.progress<.8)moving.add(i);
        near(sample(parent,pt(l,u)),level);
        near(profile.chase(v,b.x,b.z),Math.max(l.from,l.to));
        for(const sign of [-1,1])for(const c of [-11,0,11]){
          const q=pt(l,u+sign*(dist/2-.35)+pointOfGate(l,c),c);
          near(sample(parent,q),level);
        }
      }
      for(const [sign,y] of [[-1,l.from],[1,l.to]]){
        const q=pt(l,sign*(l.totalLength/2+.5)+pointOfGate(l,0));
        near(sample(parent,q),y);
      }
    }
    assert.equal(moving.size,l.steps);
    assert.equal(v.nextLock,j+1);assert.equal(v.waterLevel,l.to);
  }
});
test('the on-screen course is cut at both mitre edges without changing navigation points',()=>{
  const sim=start(),v=sim.west,guide=courseGuide(sim),before=JSON.stringify(guide.path);
  const profile=canalProfile(v.locks),course=canalCourse(v,guide.path);
  const pos=new T.BufferAttribute(new Float32Array(course.points.length*3),3);
  for(const stage of [0,1,2,3,0]){
    v.nextLock=stage;v.waterLevel=v.locks[stage-1]?.to??0;
    course.update(v,pos);
    for(let k=0;k<pos.count;k+=2){
      const a=course.points[k],b=course.points[k+1];
      for(const t of [.05,.95]){
        const y=profile.surface(v,a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t);
        near(pos.getY(k),y+1.9);
        near(pos.getY(k+1),y+1.9);
      }
    }
  }
  assert.equal(JSON.stringify(guide.path),before);
  assert.equal(canalProfile(null),null);
});
test('lake sheets remain below the inland bank at the two exposed corners',()=>{
  const v=start().west,profile=canalProfile(v.locks);
  for(const [x,z] of [[746661,13800],[712168,-14482]])assert.ok(profile.bank(x,z,2.1)>26);
});
