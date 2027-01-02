import test from 'node:test';
import assert from 'node:assert/strict';
import {startWest} from '../src/western.js';
import {westRoutes} from '../src/west-routes.js';
import {project,unproject} from '../src/coordinates.js';
import {advanceFrame} from '../src/simulation.js';
import {coastalStopWarning,safetyScan} from '../src/safety.js';
import {depthAt,depthEvidence,depthWarning} from '../src/depth.js';
import ships from '../data/ships.json' with {type:'json'};

const en=(_,text)=>text,ja=text=>text;
test('A coastal stop covers the five west voyages and does not advance again',()=>{
  for(const id of ['ondoKure','hiroshima','kureKanmon','kanmon','kanmonEast']){
    const sim=startWest(ships,id,id==='ondoKure'?'pleasure':'container');
    const {x,z}=sim.own;
    sim.traffic=[];
    // An artificial one-metre boundary exercises the predictive scan only.
    sim.coast={...sim.coast,ground:p=>Math.hypot(p.x-x,p.z-z)>1};
    assert.equal(coastalStopWarning(sim,en),null);
    advanceFrame(sim,.2);
    assert.equal(sim.ended,'land');
    assert.ok(Math.hypot(sim.own.x-x,sim.own.z-z)<1);
    assert.match(coastalStopWarning(sim,en),/Shore/);
    assert.match(coastalStopWarning(sim,ja),/陸岸/);
    const stopped=sim.time;
    assert.equal(advanceFrame(sim,2,20),0);
    assert.equal(stopped,sim.time);
  }
});
test('The warning follows the western water area, including side passages; only existing bottom or shore stops qualify',()=>{
  for(const id of ['ondoKure','hiroshima','kureKanmon','kanmon']){
    for(const ll of westRoutes[id].points){
      const sim={west:{},own:project(...ll),ended:depthWarning(4,5)};
      assert.match(coastalStopWarning(sim,en),/Shallow/);
      assert.match(coastalStopWarning(sim,ja),/浅瀬/);
      for(const end of ['ship','raft','blocked','edge',null]){
        sim.ended=end;
        assert.equal(coastalStopWarning(sim,en),null);
      }
    }
  }
  assert.equal(coastalStopWarning({west:{},own:project(139.7,35.2),ended:'land'},ja),null);
});
test('An old design strip does not become a new sounding or a stop',()=>{
  const own={...project(...westRoutes.ondoKure.points[3]),heading:0,spec:{draft:6,length:12,beam:4}};
  const sim={own,west:{},coast:{ground:()=>false},traffic:[]};
  assert.equal(depthAt(unproject(own)),5);
  assert.equal(depthEvidence(unproject(own)),null);
  assert.equal(safetyScan(sim,0,0,()=>false,()=>false),null);
  assert.equal(sim.depthUnverified,true);
  assert.equal(coastalStopWarning(sim,en),null);
});
