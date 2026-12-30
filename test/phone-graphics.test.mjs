import {test} from 'node:test';
import assert from 'node:assert/strict';
import {setupGraphics} from '../src/bridge-readout.js';
import {sailingQuality,sailingBuffers} from '../src/webgl.js';
import {advanceFrame,makeCoast,setWater,startSim} from '../src/simulation.js';
import {applyPilotBoarding} from '../src/pilot-boarding.js';
import {installScene} from '../src/departure-traffic.js';
import {setAutomatic} from '../src/auto-steering.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {gameEntry} from '../src/atlas-store.js';

function fixture(t,preset){
  const buttons=[],writes=[],display=sailingQuality();
  const graphicsQuality={
    options:['auto','high','medium','light'].map((value,i)=>({value,textContent:['自動','高','中','低'][i]})),
    dispatchEvent(e){assert.equal(e.type,'change');this.onchange();}
  };
  const fields={graphicsQuality,qualityChoices:{append:b=>buttons.push(b)},launchQuality:{},qualitySession:{}};
  const $=id=>fields[id];
  globalThis.document={getElementById:$,createElement:()=>({setAttribute(k,v){this[k]=v;}})};
  t.after(()=>delete globalThis.document);
  let blocked=false,refreshes=0;
  const host={localStorage:{
    getItem:()=>preset,
    setItem(k,v){if(blocked)throw Error('no storage');writes.push([k,v]);}
  }};
  const update=setupGraphics({$,tr:(s)=>s,t:(k,v)=>fields[k]=v,
    view:{setQuality:display.set},refresh(){refreshes++;}},host);
  return {buttons,writes,display,fields,update,get refreshes(){return refreshes;},block:v=>blocked=v};
}

test('Mobile quality defaults to auto, never writes during startup and retains valid device choices',t=>{
  for(const [val,expected] of [[null,'auto'],['unknown','auto'],['high','high'],['medium','medium'],['light','light']]){
    const f=fixture(t,val);
    assert.equal(f.fields.graphicsQuality.value,expected);
    assert.equal(f.buttons.find(b=>b['aria-pressed']==='true').value,expected);
    assert.deepEqual(f.writes,[]);
    assert.equal(f.refreshes,0);
  }
});

test('Touch choices and the launch selector stay in sync without writing to a voyage slot',t=>{
  const f=fixture(t,'high');
  for(const [i,level] of [[1,0],[2,2],[3,3],[0,0]]){
    const b=f.buttons[i];b.onclick();
    assert.equal(f.display.level,level);
    assert.equal(f.fields.graphicsQuality.value,b.value);
    assert.equal(f.buttons.filter(x=>x['aria-pressed']==='true').length,1);
    assert.equal(b['aria-pressed'],'true');
    if(i!==1)assert.equal(f.fields.launchQuality.value,b.value);
  }
  assert.deepEqual(f.writes,['medium','light','auto'].map(v=>['uraga.graphics.quality',v]));
  assert.equal(f.refreshes,3);
  f.fields.graphicsQuality.value='medium';
  f.fields.graphicsQuality.onchange();
  assert.equal(f.buttons[2]['aria-pressed'],'true');
  assert.equal(f.display.level,2);
});

test('Failed preference storage still changes rendering and reports a temporary setting',t=>{
  const f=fixture(t);
  f.block(true);f.buttons[3].onclick();
  assert.equal(f.fields.qualitySession.hidden,false);
  assert.equal(f.display.level,3);assert.deepEqual(f.writes,[]);
  f.block(false);f.buttons[1].onclick();assert.equal(f.fields.qualitySession.hidden,true);
});

test('Portrait and landscape allocate the same number of main pixels at each fixed quality',()=>{
  for(const [level,pixels] of [[0,1316640],[2,Math.floor(390*1.76)*Math.floor(844*1.76)],[3,740610]]){
    for(const [w,h] of [[390,844],[844,390]]){
      const {ratio}=sailingBuffers(w,h,2,level);
      assert.equal(Math.floor(w*ratio)*Math.floor(h*ratio),pixels);
    }
  }
});
test('Graphics switches keep the same track, simulated encounters, verdict and portable save',t=>{
  const chart=makeCoast(coast);
  function run(change){
    const f=fixture(t,'auto');
    const sim=startSim(ships,{features:[]},chart,'cargo');
    applyPilotBoarding(sim);setWater(sim,Date.parse('2026-05-20T03:00:00Z'),()=>null);
    sim.driftOff=true;installScene(sim,'starboard');
    assert.ok(setAutomatic(sim,'avoid'));
    const samples=[];
    for(let i=0;i<360;i++){
      if(change&&i%30===0)f.buttons[(i/30)%4].onclick();
      f.display.sample(.05);
      advanceFrame(sim,.05,20);
      if(i%10===0)samples.push([sim.time,sim.own.x,sim.own.z,sim.own.heading,sim.own.speed,sim.own.actualRudder,
        sim.automatic?.targetHeading,sim.automatic?.targetKnots,sim.ended,
        sim.traffic.map(s=>[s.x,s.z,s.heading,s.speed])]);
    }
    assert.equal(sim.ended,null);
    assert.ok(sim.time>359);
    return {samples,entry:gameEntry(sim,{id:'cargo',key:'container',part:0,weather:'fair',drift:false})};
  }
  assert.deepEqual(run(true),run(false));
});
