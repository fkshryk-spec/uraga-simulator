import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {startWest} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {setPilot} from '../src/passage-ocean.js';
import {nanseiStarts} from '../src/offshore.js';
import {unproject} from '../src/coordinates.js';
import {routePacks} from '../src/area-loader.js';
import {hazardNear} from '../src/cuba-coast.js';
import {mountFerry} from '../src/nansei-ferry.js';
import {registerHooks} from 'node:module';
import {Box3,Vector3} from '../vendor/three.module.min.js';
import {excluded} from '../src/passage-rules.js';
import {nearbyPorts} from '../src/harbour-directory.js';
import {snapshot,restore} from '../src/voyage-log.js';
import ships from '../data/ships.json' with {type:'json'};

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url:new URL('../vendor/three.module.min.js',import.meta.url).href,shortCircuit:true}:next(id,ctx);
}});
const {makeBoat}=await import('../src/boats.js');
hook.deregister();
const start=part=>startWest(ships,'nansei',undefined,'archive',part);
const spec=ships.ferry145;
test('Island ferry · binary asset and exercise dimensions',async()=>{
  assert.deepEqual(routePacks('nansei'),['nansei']);
  assert.equal(excluded('nansei','ferry145'),'');
  assert.ok(excluded('ondoKure','ferry145'));
  const body=makeBoat('ferry145',spec.length,spec.beam);
  const model=readFileSync(new URL('../data/nansei-assets/ferry.glb',import.meta.url)).toString('base64');
  await mountFerry(body,{model});
  assert.ok(body.userData.glb);
  const box=new Box3().setFromObject(body.children[1],true);
  const extent=box.getSize(new Vector3());
  for(const [a,b] of [[extent.x,24],[extent.z,145],[box.min.y,-6.3],[box.max.y,35]])assert.ok(Math.abs(a-b)<.01);
  assert.ok(spec.bridgeView[0]>51 && spec.bridgeView[1]>23.72 && spec.bridgeView[1]<25.31);
});
test('Seven ports · positions, chart features and connected legs',()=>{
  const {west:{route:{chart:c}}}=start(0);
  assert.equal(c.stops.length,7);
  assert.equal(c.stops.flatMap(p=>p.buildings).length,42);
  assert.equal(c.marks.length,100);
  assert.equal(c.marks.filter(m=>m.unverifiedLight).length,2);
  assert.ok(c.hazards.length>0);
  for(const [i,stop] of c.stops.entries()){
    const [lon,lat]=stop.approach[0];
    assert.equal(nearbyPorts({lon,lat},1)[0].p.name,stop.name);
    if(i<6)assert.deepEqual(c.legs[i][0],stop.approach[0]);
    if(i)assert.deepEqual(c.legs[i-1].at(-1),stop.approach[0]);
  }
  for(const ll of [...c.route,...c.marks.map(m=>[m.lon,m.lat])]){
    const p=unproject(c.toLocal(...ll));
    assert.ok(Math.abs(ll[0]-p.lon)+Math.abs(ll[1]-p.lat)<1e-8);
  }
});
for(const [part,[label]] of Object.entries(nanseiStarts))test('145 m · '+label,t=>{
  const sim=start(+part),{path,route:{chart}}=sim.west;
  assert.equal(sim.own.spec,spec);
  assert.ok(!sim.coast.ground(sim.own));
  setPilot(sim,true);
  assert.equal(sim.ocean.pilot,false);
  let count=0;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
    const n=Math.ceil(Math.hypot(dx,dz)/20);
    const heading=Math.atan2(dx,-dz);
    for(let j=0;j<=n;j++){
      const p={x:a.x+dx*j/n,z:a.z+dz*j/n,spec,heading};
      assert.ok(!sim.coast.ground(p)&&!sim.coast.outside(p),'Hull at '+i+'/'+j);
      assert.ok(!hazardNear(chart,p,spec.beam/2),'Reef at '+i+'/'+j);
      count++;
    }
  }
  t.diagnostic(count+' hull samples');
  const old={...sim.own};
  for(let i=0;i<100;i++)advanceFrame(sim,.05,1);
  assert.ok(!sim.ended&&!sim.coast.ground(sim.own));
  assert.ok(Math.hypot(sim.own.x-old.x,sim.own.z-old.z)>5);
  const resumed=start(0);
  restore(resumed,snapshot(sim));
  assert.equal(resumed.west.part,+part);
  assert.equal(resumed.own.spec.appearance,'ferry145');
});
