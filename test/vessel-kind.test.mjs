import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {trafficModel} from '../src/simulation.js';
import {trafficAppearance,vesselKind,vesselDimensions} from '../src/vessel-kind.js';

const three=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{url:three,shortCircuit:true}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();

const samples=[
  [30,22,6,'fishing'],[52,31,10,'tug'],[82,321,56,'tanker'],
  [70,125,17,'cargo'],[71,300,44,'container'],[69,95,18,'ferry'],[0,42,8,'generic']
];

test('AIS features and helm contacts use consistent visual classes and reported sizes',()=>{
  for(const [type,length,beam,expected] of samples){
    const p={type,length,beam},feature={type:'Feature',properties:p};
    const t={aisType:p.type,spec:trafficModel(p)};
    for(const ship of [feature,p,t]){
      assert.equal(vesselKind(ship),expected);
      assert.deepEqual(vesselDimensions(ship),{length,beam});
    }
    assert.deepEqual(p,{type,length,beam});
  }
  assert.equal(vesselKind({type:31}),'tug');
  assert.equal(vesselKind({type:32}),'tug');
  assert.equal(vesselKind({type:70,subtype:'Bulk carrier',length:312}),'cargo');
  assert.equal(vesselKind({type:70,subtype:'Container',length:155}),'container');
  assert.equal(vesselKind({length:300}),'generic');
  assert.deepEqual(vesselDimensions({type:30,length:0}),{length:20,beam:5});
  assert.deepEqual(vesselDimensions({type:70,length:300,beam:0}),{length:300,beam:48});
});

test('close and simplified meshes retain distinct forms, dimensions and shared geometry',()=>{
  for(const [range,compat] of [[10,false],[1900,false],[1900,true],[5500,false]]){
    const shapes=new Set();
    for(const [type,length,beam,kind] of samples){
      const ship={aisType:type,spec:trafficModel({type,length,beam})};
      const key=trafficAppearance(ship,range,compat);
      if(range>(compat?1600:3200))assert.equal(key,'traffic-'+kind);
      const mesh=makeBoat(key,length,beam).children[0];
      assert.equal(mesh.geometry,makeBoat(key,length*.87,beam).children[0].geometry);
      shapes.add(mesh.geometry);
      const {min,max}=mesh.geometry.boundingBox;
      // The 200 m container's rails extend just past the moulded hull.
      const hullLength=key==='cargo'?200:max.z-min.z;
      const hullBeam=key==='cargo'?32:max.x-min.x;
      assert.ok(Math.abs(hullLength*mesh.scale.z-length)<.01,key+' has wrong length');
      assert.ok(Math.abs(hullBeam*mesh.scale.x-beam)<.01,key+' has wrong beam');
      assert.ok(max.y>min.y);
      if(key.startsWith('traffic-'))assert.ok(mesh.geometry.attributes.position.count<350);
    }
    assert.equal(shapes.size,samples.length);
  }
});

test('keep precise nearby scheduled models and distinguish very large container ships',()=>{
  assert.equal(trafficAppearance({spec:{model:'ferry'}},12),'ferry');
  assert.equal(trafficAppearance({spec:{model:'jetfoil'}},12),'jetfoil');
  assert.equal(trafficAppearance({aisType:55,spec:trafficModel({type:55,name:'JCG SAMPLE',length:105})},12),'patrol');
  assert.equal(trafficAppearance({spec:{model:'cargo',length:364}},12),'container364');
  assert.equal(trafficAppearance({spec:{model:'cargo',length:364}},2500),'container364Far');
  assert.equal(trafficAppearance({spec:{model:'cargo',length:364}},9200),'traffic-container');
});
