import test from 'node:test';
import assert from 'node:assert/strict';
import {fleet} from '../src/north-voyage.js';
import {wingStep,wingReadout} from '../src/wind-lng.js';

const ship=()=>({region:'me',id:'me',heading:0,lat:25,lon:57,speed:9});
const wind={windMS:10,windDir:90};
test('wind LNG appears once per intended long-haul fleet',()=>{
  for(const r of ['me','af','cn','sa','ak','uk'])assert.equal(fleet(r).filter(s=>s.id==='windlng').length,1);
  for(const r of ['ne','nw'])assert.ok(!fleet(r).some(s=>s.id==='windlng'));
});
test('beam winds mirror assist and drift; manual folding removes output',()=>{
  const s=ship(),a=wingStep(s,wind,100,[]),b=wingStep(ship(),{...wind,windDir:270},100,[]);
  assert.equal(a.extent,1);assert.equal(a.angle,-b.angle);assert.equal(a.thrust,b.thrust);
  assert.ok(a.thrust>0&&a.leeway<0&&Math.abs(a.leeway+b.leeway)<1e-9);
  a.armed=false;wingStep(s,wind,20,[]);assert.ok(a.extent>0&&a.extent<1);
  wingStep(s,wind,50,[]);assert.equal(a.extent,0);assert.equal(Math.abs(a.thrust),0);
  assert.ok(Math.abs(a.leeway)<Math.abs(b.leeway));assert.equal(a.air,55);
});
test('port, strong wind and canal automatic stow are distinct from manual consent',()=>{
  const s=ship(),a=wingStep(s,wind,100,[]);
  wingStep(s,wind,75,[{region:'me',name:'港',lat:25,lon:57}]);
  assert.equal(a.reason,'港内');assert.equal(a.extent,0);assert.equal(a.armed,true);
  wingStep(s,{...wind,windMS:22},20,[]);assert.equal(a.reason,'強風');
  wingStep(s,wind,100,[]);assert.equal(a.air,73);
  Object.assign(s,{region:'sa',id:'sa-neo',lat:8.94});
  wingStep(s,wind,0,[]);assert.match(wingReadout(s),/高さ超過/);
  wingStep(s,wind,70,[]);assert.equal(a.extent,0);assert.match(wingReadout(s),/アメリカ橋 桁下 61.3 m/);
  assert.doesNotMatch(wingReadout(s),/高さ超過/);
});
