import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {etajimaRoutes,inEtajimaWater} from '../src/etajima-water.js';
import {routePacks} from '../src/area-loader.js';
import {startWest} from '../src/western.js';
import {fixedEpoch,project} from '../src/coordinates.js';
import {soundings,transitFloor} from '../src/depth.js';
import {commandHelm} from '../src/orders.js';
import {tick} from '../src/simulation.js';

test('Etajima estimate follows the bay, leaves dry land and existing chart limits intact',()=>{
  for(const [lon,lat] of [[132.473,34.220],[132.446,34.241],[132.451,34.334],[132.537,34.2367]]){
    const p=project(lon,lat);
    assert.ok(inEtajimaWater(p.x,p.z));
    assert.ok(soundings({lon,lat},fixedEpoch,20).ukc>=1);
  }
  assert.equal(transitFloor({lon:132.472,lat:34.268}),null);
  const s=startWest(ships,'etajimaIn','ropax');
  Object.assign(s.own,project(132.472,34.268));
  tick(s,.1);assert.equal(s.ended,'land');
  const q=startWest(ships,'etajimaOut','ropax');
  q.own.x=q.coast.bounds[0]-500;
  tick(q,.1);assert.equal(q.ended,'edge');
});

// Aim along the guide with a short look-ahead. Only issue helm orders.
// Leave dynamics, forecast collisions, timetable traffic and currents on.
function steer(sim,look){
  const b=sim.own,{path,nav}=sim.west;
  let j=nav.i;
  const p=path[j-1],q=path[j],dx=q.x-p.x,dz=q.z-p.z;
  let length=Math.hypot(dx,dz),d=look+((b.x-p.x)*dx+(b.z-p.z)*dz)/length;
  while(d>length&&j<path.length-1){
    d-=length;j++;
    length=Math.hypot(path[j].x-path[j-1].x,path[j].z-path[j-1].z);
  }
  const a=path[j-1],c=path[j],u=d/length;
  let aim=Math.atan2(a.x+(c.x-a.x)*u-b.x,b.z-a.z-(c.z-a.z)*u);
  if(sim.current)aim-=Math.asin((sim.current.vx*Math.cos(aim)+sim.current.vz*Math.sin(aim))/b.speed);
  const turn=aim-b.heading;
  const error=(Math.atan2(Math.sin(turn),Math.cos(turn))-8*b.yawRate)*180/Math.PI-.08*b.actualRudder;
  const helm=Math.abs(error)<.52?0:5*Math.sign(error)*Math.min(6,1+Math.floor(Math.abs(error)/3));
  if(helm!==b.helm)commandHelm(b,helm);
}
for(const id of Object.keys(etajimaRoutes)){
  test(id+' · ferry and 200 m container ship reach the offshore arrival circle',()=>{
    assert.deepEqual(routePacks(id),['west','kure']);
    for(const ship of ['ropax','container']){
      const sim=startWest(ships,id,ship,'archive',0,fixedEpoch+4*3600_000);
      assert.ok(sim.traffic.some(t=>t.etajima));
      while(!sim.ended&&!sim.west.arrived&&sim.time<2200){
        steer(sim,ship==='ropax'?140:205);
        for(let k=0;k<8;k++)tick(sim,.25);
      }
      assert.equal(sim.ended,null,ship+' at '+sim.time+' s · '+sim.ended);
      assert.ok(sim.west.arrived&&sim.west.nav.distance<220,ship);
    }
  });
}
