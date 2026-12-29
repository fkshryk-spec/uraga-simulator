import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {integerPath} from '../src/guide-path.js';
import {channelCourse,courseText,harumiPath} from '../src/passage.js';
import {itineraries,startWest} from '../src/western.js';
import {centre,entrance,routes} from '../src/zones.js';
import {unproject} from '../src/coordinates.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {rulesFor} from '../src/regulatory-audit.js';
import ships from '../data/ships.json' with {type:'json'};

// Check bearings from geographical endpoints independently of the HUD and
// the course formatter. Rounding the labels alone must not pass this test.
function trueBearing(a,b){
  const from=unproject(a),to=unproject(b);
  const phi=(from.lat+to.lat)*Math.PI/360,e=.00669437999;
  const east=(to.lon-from.lon)*Math.cos(phi)*(1-e*Math.sin(phi)**2)/(1-e);
  return (Math.atan2(east,to.lat-from.lat)*180/Math.PI+360)%360;
}
test('Fitted guides, branches and pilot approaches use whole degrees apart from the preserved Uraga divider',t=>{
  const shell=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
  const extra=[...shell.matchAll(/<option value="(\d+)" data-route="(\w+)"/g)];
  const seen=new Set();
  let n=0,maxError=0;
  function inspect(id,points){
    if(!points)return;
    const key=JSON.stringify(points.map(p=>[p.x,p.z]));
    if(seen.has(key))return;
    seen.add(key);
    const line=integerPath(points);
    assert.equal(integerPath(points),line);
    assert.equal(JSON.stringify(points.map(p=>[p.x,p.z])),key);
    if(points[0].x===points.at(-1).x&&points[0].z===points.at(-1).z)
      assert.deepEqual(line[0],line.at(-1),id);
    for(let i=1;i<line.length;i++){
      const a=line[i-1],b=line[i];
      const bearing=trueBearing(a,b),err=Math.abs(bearing-Math.round(bearing));
      assert.ok(Math.hypot(b.x-a.x,b.z-a.z)>.001,id);
      assert.ok(err<.00001,id+' segment '+i+' bearing '+bearing);
      maxError=Math.max(err,maxError);
      const own={x:(a.x+b.x)/2,z:(a.z+b.z)/2};
      const ref=channelCourse({mode:id,west:{path:points},own});
      assert.equal(ref.current,Math.round(bearing)%360,id);
      assert.match(courseText(ref.current),/^\d{3}°$/);
      assert.ok(ref.next==null||Number.isInteger(ref.next));
      n++;
    }
  }
  for(const path of [entrance,entrance.toReversed(),routes[1].axis,harumiPath])
    inspect('bay',path);
  for(const id of Object.keys(itineraries)){
    if(['cubaLoop','havana','mariel'].includes(id))continue; // Pre-fitted, checked in the Cuba route tests.
    for(const part of [0,1,2,...extra.filter(m=>m[2]===id).map(m=>+m[1])]){
      const sim=startWest(ships,id,id==='syowa'?'icebreaker':['chaophraya','ondoKure'].includes(id)?'pleasure':'container','archive',part);
      if(sim.freeSailing){assert.equal(channelCourse(sim),null);continue;}
      if(id==='ryukyu'){
        // Arrival and departure use the same harbour mouth in opposite directions.
        // Test every active leg, including the four additional island approaches.
        const {stops}=sim.west.route.chart;
        for(let i=1;i<stops.length;i++)inspect(id,sim.west.main.slice(stops[i-1],stops[i]+1));
      }else inspect(id,id==='syowa'?sim.west.path:sim.west.main);
      inspect(id,sim.west.westPath);
      if(applyPilotBoarding(sim,part,rulesFor(id).fields.boarding)){
        inspect(id,sim.west.main);
        inspect(id,sim.west.westPath);
      }
    }
  }
  t.diagnostic(n+' guided segments checked. Maximum angular residual '+maxError+' degrees');
});

test('Reversing a passage follows the same line, and repeated waypoints have no fictitious course',()=>{
  for(const line of [centre,entrance,harumiPath]){
    assert.deepEqual(integerPath(line.toReversed()),integerPath(line).toReversed());
  }
  assert.equal(channelCourse({own:centre[0],west:{path:[centre[0],centre[0]]}}),null);
});
