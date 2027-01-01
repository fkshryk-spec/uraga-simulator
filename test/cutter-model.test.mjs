import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {createCutter,updateCutter} from '../src/cutter-model.js';
import {pullCenters} from '../src/cutter-stroke.js';

const near=(a,b,eps=1e-5)=>assert.ok(Math.abs(a-b)<eps,a+' vs '+b);
const part=(g,name)=>g.getObjectByName('Cutter'+name);
function at(g,name,i,x=0,y=0,z=0){
  const m=new T.Matrix4();
  part(g,name).getMatrixAt(i,m);
  return new T.Vector3(x,y,z).applyMatrix4(m);
}
const tip=(g,i)=>at(g,'Oars',i,4.3);
const row=(g,rowPhase,rowPower=1,rowDirection=1)=>updateCutter(g,{rowPhase,rowPower,rowDirection});

test('Lapstrake hull, distinct education paint, six paired thwarts and two standing aft',()=>{
  const naval=createCutter(T),civil=createCutter(T,true);
  assert.equal(naval.userData.fleetKey,'cutter9');
  assert.equal(civil.userData.fleetKey,'cutterWhite');
  for(const g of [naval,civil]){
    const points=part(g,'Hull').geometry.attributes.position;
    let beam=0;
    for(let j=0;j<points.count;j++)beam=Math.max(beam,Math.abs(points.getX(j)));
    near(beam*2,2.45,.02);
    assert.equal(part(g,'Crew').count,14);assert.equal(part(g,'Oars').count,12);
    assert.equal(part(g,'Sleeves').count,28);assert.equal(part(g,'Forearms').count,28);
    for(let i=0;i<12;i+=2){
      const a=at(g,'Crew',i),b=at(g,'Crew',i+1);
      near(a.z,b.z);near(a.x,-b.x);
      assert.ok(a.x>0&&a.z<at(g,'Crew',i+2).z);
    }
    assert.ok(at(g,'Crew',13).z>at(g,'Crew',12).z);
    for(let i=12;i<14;i++)assert.ok(at(g,'Crew',i).y>.75);
  }
  const colour=g=>part(g,'Hull').geometry.attributes.color.getX(0);
  assert.ok(colour(civil)>colour(naval));
});

test('Oars clear water on recovery and enter even at low power. Reverse swaps the stroke.',()=>{
  const g=createCutter(T);
  for(const sign of [-1,1])for(const power of [.14,1]){
    row(g,0,power,sign);
    let last=tip(g,4).z;
    assert.ok(tip(g,4).y>0);
    for(const phase of pullCenters){
      row(g,phase,power,sign);
      for(let i=0;i<12;i++){
        const t=tip(g,i),handle=at(g,'Oars',i);
        near(t.distanceTo(handle),i<2||i>=10?4.2:4.3);
        assert.ok(t.y<-.10);
        if(i%2)near(t.x,-tip(g,i-1).x);
      }
      assert.ok(sign*(tip(g,4).z-last)>0);
      last=tip(g,4).z;
    }
    for(const phase of [.68,.86,1]){
      row(g,phase,power,sign);assert.ok(tip(g,4).y>.2);
      assert.equal(part(g,'Spray').visible,false);
    }
  }
});

test('Three pull phases move shoulders, hands stay on the grips, caller gives the beat',()=>{
  const g=createCutter(T);
  let beat,shoulder;
  for(const phase of pullCenters){
    row(g,phase);
    const position=at(g,'Crew',4,0,.445,0).z;
    const signal=at(g,'Forearms',27,0,1).y;
    if(shoulder!=null){assert.ok(shoulder>position);assert.notEqual(beat,signal);}
    shoulder=position;beat=signal;
    for(let i=0;i<12;i++){
      const grip=at(g,'Oars',i),swivel=tip(g,i).sub(grip).normalize();
      for(const n of [2*i,2*i+1]){
        const elbow=at(g,'Forearms',n),hand=at(g,'Forearms',n,0,1);
        near(elbow.distanceTo(at(g,'Sleeves',n,0,1)),0);
        near(hand.distanceTo(elbow),.33,.012);
        const offset=hand.sub(grip);
        assert.ok(offset.length()>.05&&offset.length()<.37);
        near(offset.cross(swivel).length(),0);
      }
    }
  }
});

test('Hand power, deployed canvas and submerged blades are independent across boats',()=>{
  const a=createCutter(T),b=createCutter(T,true);
  row(a,.36);
  const rig={mode:'sail',canvas:.5,yard:30};
  updateCutter(b,{rig});
  assert.equal(part(a,'Spar').visible,false);assert.ok(tip(a,1).y<0);
  assert.ok(part(b,'Spar').visible&&part(b,'Main').visible&&part(b,'Jib').visible);
  near(part(b,'Main').scale.y,.5);near(part(b,'Main').rotation.y,-Math.PI/6);
  const mast=part(b,'Spar').geometry;mast.computeBoundingBox();near(mast.boundingBox.max.y,6.5);
  for(let i=0;i<12;i++)assert.ok(tip(b,i).y>.3&&Math.abs(tip(b,i).x)<1.1);
  updateCutter(b,{rig:{...rig,canvas:0}});
  assert.ok(!part(b,'Main').visible&&!part(b,'Jib').visible);
  updateCutter(b,{rowPower:.5,rowPhase:.36,rig:{...rig,mode:'mix'}});
  assert.ok(tip(b,2).y<0&&part(b,'Main').visible);
});
