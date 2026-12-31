import test from 'node:test';
import assert from 'node:assert/strict';
import {readTraffic} from '../src/simulation.js';
import {aisRecords} from '../src/ais-panel.js';
import {estimateMooredHeading,reportedStatus} from '../src/ais-mooring.js';
import {civilianReport} from '../src/merchant-port.js';
const own={x:0,z:0,spec:{length:126,beam:20},heading:0,speed:0,dx:0,dz:0};
function report(values){
  return {id:123456789,geometry:{type:'Point',coordinates:[139.75,35.22]},
    properties:{kind:'vessel',type:70,nav_status:5,cog:87,sog:3,name:'TEST NAME',...values}};
}
function traffic(p){return readTraffic({features:[report(p)]},{},own,true);}
test('AIS 5 holds reported heading and position even if SOG is stale. Anchor and missing course do not imply berth',()=>{
  const [t]=traffic({nav_status:'5',heading:10});
  assert.ok(t.moored);assert.equal(t.navStatus,5);assert.equal(t.reportedSog,3);
  assert.equal(t.speed,0);assert.equal(t.heading,Math.PI/18);
  assert.equal(traffic({nav_status:1})[0].moored,undefined);
  assert.equal(traffic({nav_status:0,cog:null,sog:0})[0].moored,undefined);
  for(const nav_status of [null,'',false,'ten','5.2',17])assert.equal(reportedStatus({nav_status}),null);
});
test('support ships use explicit generic class only. No ship name, call sign or number in AIS inspector',()=>{
  for(const [subtype,key] of [['MSC','msc'],['試験艦','ase'],['掃海母艦','mst'],['護衛艦','escort'],['','unknown']]){
    const snapshot={features:[report({type:35,subtype,callsign:'TEST CALL'})]};
    const ships=readTraffic(snapshot,{},own,true),[t]=ships;
    assert.equal(t.spec.supportKey,key);
    if(key!=='unknown')assert.equal(t.spec.appearance,key);
    assert.equal(civilianReport(snapshot.features[0].properties),false);
    const [r]=aisRecords({own,feed:{snapshot},traffic:ships});
    assert.equal(r.label,'AIS 係留中');assert.ok(!/TEST|123456789/.test(r.key));
    assert.ok(!r.p.callsign&&!r.p.name&&!r.p.mmsi);
    assert.equal(readTraffic(snapshot,{},{...own,chartKey:'cuba'},true).length,0);
  }
  assert.equal(traffic({nav_status:5,type:70,name:'MSC EXAMPLE'})[0].spec.naval,undefined);
});
test('unknown heading uses only a nearby quay axis and never translates or overwrites a reported heading',()=>{
  const [t]=traffic({heading:511,beam:16,length:90}),{x,z}=t;
  const edge=d=>({x:x-200,u:x+200,z:z+d,v:z+d,nx:0,nz:-1});
  estimateMooredHeading(t,[edge(90)]);assert.ok(!t.headingFromQuay);
  estimateMooredHeading(t,[edge(9)]);
  assert.equal(t.x,x);assert.equal(t.z,z);assert.equal(t.heading,Math.PI/2);
  const [u]=traffic({heading:10});
  estimateMooredHeading(u,[edge(9)]);assert.equal(u.heading,Math.PI/18);
});

test('Naval reports keep only class and unrounded reported length even if unplaced or underway',()=>{
  const snapshot={features:[report({type:35,subtype:'試験艦',length:151.25,nav_status:0,callsign:'TEST CALL'})]};
  const ships=readTraffic(snapshot,{},own,true);
  assert.equal(ships[0].name,'試験艦 151.25m級');
  for(const contacts of [ships,[]]){
    const sim={own,traffic:contacts,feed:{snapshot}};
    const [r]=aisRecords(sim);
    assert.ok(r.masked);
    assert.equal(r.name,'試験艦 151.25m級');
    assert.equal(aisRecords(sim,true)[0].name,'151.25 m Trials vessel');
    assert.doesNotMatch(r.key,/TEST|123456789/);
    assert.ok(!r.p.name&&!r.p.callsign&&!r.p.mmsi);
  }
  const [civil]=traffic({nav_status:0,type:70,name:'TEST MARU'});
  assert.equal(civil.name,'TEST MARU');
  const [prefix]=traffic({nav_status:0,type:0,name:'HMS EXAMPLE'});
  assert.ok(prefix.spec.naval);
  assert.doesNotMatch(prefix.name,/EXAMPLE/);
  for(const name of ['JS EXAMPLE','HMS EXAMPLE MARU','EXAMPLE']){
    const [vessel]=traffic({type:70,name});
    assert.equal(vessel.name,name);
  }
});
