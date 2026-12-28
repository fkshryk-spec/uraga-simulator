import test from 'node:test';
import assert from 'node:assert/strict';
import {malaccaRule7,startWest,itineraries} from '../src/western.js';
import {arrivalFactor} from '../src/voyage.js';
import {routePacks} from '../src/area-loader.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {passageEvent} from '../src/vts-reports.js';
import {fallbackTraffic} from '../src/feeds.js';
import {foreignFeatures} from '../src/overseas.js';
import ships from '../data/ships.json' with {type:'json'};

test('SUNDAREP: the northbound and southbound approaches each pass a different reporting latitude',()=>{
  const cross=(x,y,z)=>passageEvent('sunda',{lon:x,lat:y},{lon:x,lat:z});
  assert.match(cross(105.748,-6.01,-5.99),/06°00/);
  assert.equal(cross(105.748,-5.99,-6.01),'');
  assert.match(cross(105.88,-5.74,-5.76),/05°45/);
  assert.equal(cross(105.88,-5.76,-5.74),'');
  const station=rulesFor('sunda').fields.boarding;
  const through=startWest(ships,'sunda');
  assert.equal(applyPilotBoarding(through,0,station),null);
  const local=startWest(ships,'sunda','container','archive',23);
  assert.ok(applyPilotBoarding(local,23,station));
  assert.equal(local.pilotStation.lat,-6.15);
  assert.ok(!local.coast.ground(local.own));
});
test('Malacca connects to Singapore, separates opposing lanes and distinguishes shallow references from restrictions',()=>{
  const chart=itineraries.malacca.chart;
  const sg=itineraries.singaporeStrait.chart;
  for(const direction of ['route','opposite']){
    const points=chart[direction],shared=sg[direction];
    assert.ok(shared.length>1);
    const first=points.findIndex(([x,y])=>x===shared[0][0]&&y===shared[0][1]);
    assert.ok(first>=0);
    assert.deepEqual(points.slice(first,first+shared.length),shared);
  }
  const features=foreignFeatures(chart);
  assert.equal(features.shoals.length,9);
  assert.ok(features.shoals.every(a=>a.source&&a.estimated));
  assert.equal(features.lines.filter(l=>l.deep).length,4);
  assert.ok(features.marks.length>=288);
  assert.ok(chart.ortho.startsWith('data:image/webp;'));
  const at=([lon,lat],hdg=90)=>malaccaRule7(chart,{lon,lat},hdg*Math.PI/180);
  assert.ok(at(chart.route[1]));
  assert.ok(at(chart.deepWater[2][1]));
  assert.equal(at(chart.deepWater[2][1],270),false);
  assert.ok(chart.opposite.some(q=>q[0]>103.8&&at(q,270)));
  assert.equal(at([103.68,1.25]),false);
  assert.equal(at(chart.deepWater[0][1]),false);
});
test('both straits: civilian fallback traffic follows transit lanes and ferry crossings, through ships leave rather than block the exit',()=>{
  for(const mode of ['sunda','malacca']){
    assert.deepEqual(routePacks(mode),[mode]);
    const s=startWest(ships,mode);
    fallbackTraffic(s,[]);
    const traffic=s.traffic.filter(t=>t.active);
    assert.ok(traffic.length>50);
    assert.ok(traffic.every(t=>t.voyage&&['passenger','tanker','cargo'].includes(t.spec.model)));
    assert.ok(traffic.some(t=>t.voyage.id.endsWith('-end')));
    for(const lane of [0,1]){
      const t=traffic.find(t=>t.voyage.id===mode+'-exit-'+lane);
      t.voyage.remaining=0;
      assert.equal(arrivalFactor(t),0);
      assert.equal(t.active,false);
    }
  }
});
