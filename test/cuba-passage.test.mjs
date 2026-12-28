import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {routePacks} from '../src/area-loader.js';
import {courseGuide,courseOf,courseText} from '../src/passage.js';
import {startWest} from '../src/western.js';
import {unproject} from '../src/coordinates.js';
import {tick} from '../src/simulation.js';

test('An unforced ship in either harbour tracks the indicated integer course without projection drift',()=>{
  for(const [mode,part] of [['havana',24],['mariel',25],['havana',2],['mariel',2]]){
    const sim=startWest(ships,mode,'container','archive',part);
    const ref=courseGuide(sim);
    assert.equal(sim.current.speed,0);
    sim.feed.weather=null;
    for(let i=0;i<1200;i++)tick(sim);
    assert.equal(sim.ended,null);
    assert.ok(Math.abs(sim.cog-ref.current)<.001);
    assert.ok(Math.abs(courseGuide(sim).offset)<.1);
  }
});

test('Florida and Cuba share one optional chart, separate from the Miami port exercise',()=>{
  assert.deepEqual(routePacks('havana'),['cuba']);
  assert.deepEqual(routePacks('mariel'),['cuba']);
  assert.ok(!routePacks('miami').includes('cuba'));
  assert.ok(!routePacks('inbound').includes('cuba'));
  for(const [mode,part] of [['havana',24],['mariel',25]]){
    const sim=startWest(ships,mode,'container','archive',part);
    const guide=courseGuide(sim);
    assert.ok(guide.index>1&&Math.abs(guide.offset)<.01);
    assert.ok(unproject(sim.own).lat<23.2);
    assert.ok(!sim.coast.ground(sim.own));
  }
});

test('Both directions follow near-integer true bearings and clear the modelled coast with a 200 m hull',t=>{
  let legs=0,checks=0,maxError=0;
  for(const mode of ['havana','mariel'])for(const part of [0,2]){
    const sim=startWest(ships,mode,'container','archive',part);
    const {path}=sim.west;
    const {spec}=sim.own;
    assert.equal(unproject(path[0]).lat>25,part===0);
    assert.equal(unproject(path.at(-1)).lat>25,part===2);
    assert.equal(sim.west.fromCuba,part===2);
    for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z;
      const deg=courseOf(a,b),error=Math.abs(deg-Math.round(deg));
      const heading=Math.atan2(dx,-dz),n=Math.ceil(Math.hypot(dx,dz)/20);
      const label=mode+' '+part+' leg '+i;
      assert.ok(n>0&&error<.001,label+' '+deg);
      maxError=Math.max(maxError,error);
      const mid={...sim.own,x:a.x+dx/2,z:a.z+dz/2};
      const ref=courseGuide({...sim,own:mid});
      assert.equal(ref.index,i,label);
      assert.equal(ref.current,Math.round(deg)%360,label);
      assert.ok(Number.isInteger(ref.current));
      assert.match(courseText(ref.current),/^\d{3}°$/);
      for(let j=0;j<=n;j++){
        const hull={x:a.x+dx*j/n,z:a.z+dz*j/n,heading,spec};
        if(sim.coast.outside(hull)||sim.coast.inland(hull.x,hull.z)||sim.coast.ground(hull))
          assert.fail(label+' at sample '+j+'/'+n);
        checks++;
      }
      legs++;
    }
  }
  t.diagnostic(legs+' legs, max bearing error '+maxError+'°, '+checks+' coast checks');
});
