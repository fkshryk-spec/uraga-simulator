import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {ogataFootprints} from '../src/ogata-frame.js';
import {makeCoast,tick} from '../src/simulation.js';
import {commandSpeed} from '../src/orders.js';
import {patrolIds} from '../src/patrol-register.js';

const epoch=Date.parse('2027-01-02T10:14:00+09:00');
const start=(mode,part,id)=>startWest(ships,mode,id,'archive',part,epoch);

test('both Hakata routes give wide beams the same margin without moving the ferry guide',()=>{
  for(const part of [0,144]){
    const regular=start('ikiTsushima',part,'cargoFerry121');
    for(const key of ['container400','carrier337','usCarrier']){
      const a=start('ikiTsushima',part,key),b=a.own;
      assert.deepEqual(a.west.path,regular.west.path);
      assert.ok(!a.coast.ground(b)&&!a.coast.outside(b));
      for(let i=0;i<180;i++)tick(a);
      assert.equal(a.ended,null);
    }
  }
});

test('guest patrol boats can start clear of ferry and small jetty footprints',()=>{
  for(const [mode,parts] of [['bisan',[273,274,275,276]],['hiroshima',[282,283,284,285]],['ryukyu',[210,211,212,213]]]){
    for(const part of parts)for(const key of patrolIds){
      const a=start(mode,part,key),b=a.own,{length,beam}=b.spec;
      assert.equal(b.spec,ships[key]);
      assert.ok(!a.coast.outside(b));
      assert.equal(a.coast.ground({...b,spec:{length:length+1.5,beam:beam+1.5}}),false,mode+'/'+part+'/'+key);
      assert.deepEqual([a.trail[0].x,a.trail[0].z],[b.x,b.z]);
    }
  }
});

test('location corrections do not change waypoints and allow departure in either direction',()=>{
  for(const [mode,part,id] of [['bisan',273,'jplh150'],['bisan',274,'jpl95'],['hiroshima',285,'jpl120'],['ryukyu',210,'jplh150'],['ryukyu',213,'usopc']]){
    for(const speed of [-3,3]){
      const a=start(mode,part,id),b=a.own,{x,z}=b;
      const first=a.west.path[0],dx=x-first.x,dz=z-first.z;
      assert.ok(Math.hypot(dx,dz)>0&&Math.hypot(dx,dz)<130);
      for(let i=0;i<3600;i++){
        if(i%60===0)commandSpeed(b,speed);
        tick(a);
        assert.ok(!a.ended&&!(a.patrolHold>a.time));
      }
      assert.ok(Math.hypot(x-b.x,z-b.z)>5);
      assert.equal(first.x,x-dx);
      assert.equal(first.z,z-dz);
    }
  }
});

test('the overlap of a solid quay and a base shore is land at all four island ports',()=>{
  const sim=start('bisan',273,'ferry73');
  for(const [lon,lat] of [[134.1680002,34.488579],[134.2230902,34.4804806],[134.3231289,34.4580412],[134.34245,34.5417741]]){
    const {x,z}=project(lon,lat);
    assert.equal(sim.coast.inland(x,z),true,String(lon));
  }
});

test('Ogata stop camera fades from the displaced start and all spawn boxes miss visible piers',()=>{
  for(const part of [282,283,284,285]){
    for(const key of patrolIds){
      const a=start('hiroshima',part,key),b=a.own;
      const fixtures=makeCoast({bounds:a.coast.bounds,terrainCount:0,polygons:ogataFootprints(project)});
      assert.equal(fixtures.ground(b),false,part+'/'+key);
      assert.deepEqual(a.west.stopOrigin,{x:b.x,z:b.z});
      const x=b.x;b.x+=10;
      assert.equal(a.west.stopOrigin.x,x);
    }
  }
});

test('short patrol hulls can back away from the Nishinoomote departure without an early hold',()=>{
  for(const key of ['jpm56','jps50']){
    const a=start('ryukyu',213,key),b=a.own,{x,z,heading}=b;
    for(let i=0;i<3600;i++){
      if(i%60===0)commandSpeed(b,-3);
      tick(a);
      assert.ok(!a.ended&&!(a.patrolHold>a.time),key+' tick '+i);
    }
    assert.ok((b.x-x)*Math.sin(heading)-(b.z-z)*Math.cos(heading)<-25);
  }
});
