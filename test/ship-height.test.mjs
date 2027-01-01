import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Box3} from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {shipHeight} from '../src/ship-height.js';
import {coastalAppearance} from '../src/coastal-merchant.js';

const hook=registerHooks({resolve(spec,context,next){
  if(spec==='three')return {url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true};
  return next(spec,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();

function highestVertex(spec,appearance){
  const hull=makeBoat(appearance,spec.length,spec.beam,spec.variant,spec.sternMark);
  hull.userData.setLift?.(32);
  hull.updateMatrixWorld(true);
  // "precise" uses actual vertices after the model's scaling, not rotations
  // applied to an axis-aligned bounding box around each component.
  return new Box3().setFromObject(hull,true).max.y;
}

test('bridge heights match every own-ship mesh, including domestic finishes and hydrofoil lift',()=>{
  for(const [id,spec] of Object.entries(ships)){
    const base=spec.appearance??spec.model,domestic=coastalAppearance(base,spec.length,null,true);
    const top=Math.max(...Array.from(new Set([base,domestic]),key=>highestVertex(spec,key)));
    // Discard up to 0.01 mm of float32 error on nominally exact dimensions.
    const height=Math.ceil(top*1000-.01)/1000;
    assert.deepEqual(shipHeight(spec),{height,source:'model',verified:false},id);
    assert.equal(shipHeight(id),shipHeight(spec),id);
    assert.equal(shipHeight({...spec}),shipHeight(spec),id);
  }
});

test('the 79 m ferry cannot use the earlier estimate of 22 m to pass a 23.5 m span',()=>{
  assert.equal(shipHeight(ships.ropax).height,24.94);
  for(const id of ['escort','escort197','escort248','escort133','escort161','escort190','ropax','vlcc']){
    assert.ok(shipHeight(ships[id]).height>23.5,id);
  }
  for(const id of ['pleasure','coastal499','box499','oil499','cement499']){
    assert.ok(shipHeight(ships[id]).height<23.5,id);
  }
});

test('unlisted hulls cannot silently inherit air draft from a generic model, id or estimate',()=>{
  for(const spec of [null,'not a ship','constructor',{}, {id:'ropax',airDraft:22},
      {...ships.ropax,length:114},{...ships.pleasure,appearance:'unknown'}]){
    assert.deepEqual(shipHeight(spec),{height:null,source:'unknown',verified:false});
  }
});
