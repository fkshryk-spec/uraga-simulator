import test from 'node:test';
import assert from 'node:assert/strict';
import {trafficScenes,offersTrafficScenes,validTrafficScene,installScene,createSceneTraffic,sceneTrafficLabel} from '../src/departure-traffic.js';
import {startSim,makeCoast,advanceFrame,setWater,dist,touch,situations,START_CLEARANCE_YD} from '../src/simulation.js';
import {createDepartureFeeds} from '../src/feeds.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

const ci=makeCoast(coast),at=Date.parse('2026-12-25T03:00Z');
function start(id='cargo'){
  const sim=startSim(ships,{features:[]},ci,id);
  setWater(sim,at,()=>null);
  return sim;
}
const casts={
  fishing:['fishing','fishing','fishing'],
  catching:['coastal499'],
  meeting:['roro','tanker'],
  crossing:['ropax'],
  entrance:['tanker','roro','box499','coastal499','fishing']
};
test('five departure casts on Uraga passages use only simulated moving civilian contacts',()=>{
  assert.deepEqual(Object.keys(trafficScenes),Object.keys(casts));
  for(const id of Object.keys(situations).filter(offersTrafficScenes)){
    const s=start(id);
    for(const [key,cast] of Object.entries(casts)){
      assert.ok(validTrafficScene(id,key));
      installScene(s,key);
      assert.equal(s.trafficScene,key);
      assert.equal(s.feed.real,false);
      assert.equal(s.feed.simulated,true);
      assert.deepEqual(s.feed.snapshot.features,[]);
      assert.deepEqual(s.traffic.map(t=>t.sceneType),cast,id+' '+key);
      for(const t of s.traffic){
        assert.ok(t.exercise&&t.active&&!t.observed&&t.speed>0);
        assert.ok(dist(t,s.own)>START_CLEARANCE_YD*.9144);
        assert.match(sceneTrafficLabel(t,(_,en)=>en),/^[A-Za-z0-9 -]+$/);
      }
    }
  }
});
test('unknown scenes and unrelated departures cannot receive the Uraga cast',()=>{
  for(const id of ['encounter','syowa','irago','free','panama','tugPractice','anchorPractice','havana']){
    assert.equal(offersTrafficScenes(id),false);
    assert.deepEqual(createSceneTraffic({scenario:id},'fishing'),[]);
  }
  assert.equal(validTrafficScene('cargo','toString'),false);
  assert.deepEqual(createSceneTraffic({scenario:'cargo',west:true},'crossing'),[]);
});
test('the five casts move under normal simulation with distinct encounters',()=>{
  for(const key in casts){
    const s=start();
    installScene(s,key);
    const initial=s.traffic.map(t=>({...t}));
    for(let n=0;n<200;n++){
      advanceFrame(s,.2,5);
      for(const [i,t] of s.traffic.entries()){
        for(const other of s.traffic.slice(i+1))assert.ok(!touch(t,other),key);
      }
    }
    assert.ok(!s.ended,key);
    for(const [i,t] of s.traffic.entries())assert.ok(t.active&&dist(t,initial[i])>50,key);
    const first=s.traffic[0];
    if(key==='catching')assert.ok(dist(s.own,first)<600);
    if(key==='meeting')assert.ok(first.z>s.own.z);
    if(key==='crossing')assert.ok(first.x<s.own.x);
  }
});
test('southbound ferry can continue across the lane clear of the junction',()=>{
  const s=start('south');
  installScene(s,'crossing');
  const first=s.traffic[0],from={...first};
  for(let n=0;n<200;n++)advanceFrame(s,.2,5);
  assert.ok(!s.ended&&first.active&&dist(first,from)>1100);
});
test('a selected scene suppresses both live and scheduled AIS requests',async t=>{
  const calls=[];
  t.mock.method(globalThis,'fetch',async url=>{calls.push(String(url));return {ok:false};});
  for(const mode of ['capture','morning']){
    const job=createDepartureFeeds()(start().own,mode,{scene:'crossing',ids:[],at},'fair',at);
    const [record]=await Promise.all([job.record,job.weather]);
    assert.ok(record.simulated&&!record.snapshot);
  }
  assert.equal(calls.filter(u=>/openwaters|vessels\?|\/tracks/.test(u)).length,0);
});
