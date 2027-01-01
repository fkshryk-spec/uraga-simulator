import test from 'node:test';
import assert from 'node:assert/strict';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {patrolIds,seaPatrols} from '../src/patrol-register.js';
import {fleet,polar,shape,limits} from '../src/north-voyage.js';
import {startWest} from '../src/western.js';
import ships from '../data/ships.json' with {type:'json'};

const atlas=atlasCatalogue().filter(p=>p.kind!=='view');
const byKey=uid=>atlas.find(p=>p.uid===uid);
test('Every nonpolar departure has a patrol choice while both polar modes reject them',()=>{
  assert.equal(patrolIds.length,17);
  assert.ok(atlas.some(p=>p.id==='syowa'));
  for(const p of atlas){
    const polarOnly=p.id==='syowa'||polar(p.region);
    assert.equal(patrolIds.some(key=>!fits(p,key)),!polarOnly,p.uid);
    if(p.both||p.z!=='jp')assert.ok(fits(p,'opv90'),p.uid);
  }
});
test('Ocean patrols use their registered hulls and follow the civilian choices',()=>{
  for(const region of new Set(atlas.filter(p=>p.route).map(p=>p.region))){
    const list=fleet(region);
    const allowed=list.filter(v=>v.patrol);
    if(polar(region)){
      assert.equal(allowed.length,0);
      const p=atlas.find(a=>a.route&&a.region===region);
      assert.ok(limits({...p.defaults,ship:seaPatrols[0]},p.track).error);
      continue;
    }
    assert.deepEqual(list.slice(-patrolIds.length),allowed);
    assert.deepEqual(allowed.map(v=>v.id),patrolIds);
    for(const v of allowed){
      assert.equal(shape(v),ships[v.id].appearance);
      assert.equal(v.draft,ships[v.id].draft);
      assert.equal(v.model,'servicePatrol');
    }
  }
});
test('An offshore passage does not give a patrol access to an oil or gas berth',()=>{
  for(const uid of ['pier.gulf.loop','pier.gulf.golden']){
    const p=byKey(uid);
    assert.ok(p);
    for(const key of patrolIds){
      assert.equal(fits(p,key),'');
      assert.ok(fits(p,key,'dock'));
    }
  }
});
test('Smaller patrols can start in narrow waters while draft and bridge limits remain',()=>{
  const ondo=byKey('local.ondoKure');
  assert.ok(fits(ondo,'jplh150'));
  assert.ok(fits(ondo,'opv90'));
  for(const uid of ['local.tobaFerry','local.kagoshimaSouth','local.ondoKure']){
    const p=byKey(uid);
    assert.equal(fits(p,'jcl20'),'');
    const sim=startWest(ships,p.id,'jcl20','archive',p.part);
    assert.strictEqual(sim.own.spec,ships.jcl20);
  }
});
