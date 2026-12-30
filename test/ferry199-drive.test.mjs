import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {configure199} from '../src/ferry199-drive.js';
import {createBoat} from '../src/dynamics.js';
import {dockingGear,dockingOrder,dockingStep,rudderPreset,setDocking} from '../src/docking-drive.js';
import {dockingPanel} from '../src/docking-panel.js';
import {berthInstruments} from '../src/quay-readout.js';
import {startWest} from '../src/western.js';
import {tick} from '../src/simulation.js';

const ja=j=>j;
const controls={
  twin:['port','starboard','portRudder','starboardRudder','bow','stern'],
  pod:['main','pod','podAngle','bow'],
  electric:['port','starboard','portPodAngle','starboardPodAngle','bow'],
  single:['main','rudder','bow']
};
const boat=mode=>createBoat(configure199(ships.ferry199,mode));
function trial(mode,order){
  const sim={own:boat(mode)};
  assert.ok(setDocking(sim,true));
  assert.ok(dockingOrder(sim,order));
  return sim;
}
function run(sim,seconds){
  for(let i=0;i<60*seconds;i++)dockingStep(sim.own,1/60);
  return sim.own;
}

test('199 m · each drive has its own bow jet force and motor response, only twin CPP has a stern jet',()=>{
  assert.equal(dockingGear(ships.ferry199).kind,'twin');
  let previousLag=Infinity,previousSway=0;
  for(const mode of ['single','twin','pod','electric']){
    const sim=trial(mode,{bow:1}),d=sim.own.docking;
    assert.equal(d.kind,mode);
    assert.equal(d.stern,mode==='twin');
    assert.equal(dockingOrder(sim,{stern:0}),mode==='twin');
    assert.equal(rudderPreset(sim,'v'),mode==='twin');
    assert.ok(d.jetLag<previousLag);
    run(sim,1);
    assert.ok(d.actual.bow>0&&d.actual.bow<1&&sim.own.yawRate>0);
    run(sim,29);
    assert.ok(d.sway>previousSway);
    previousLag=d.jetLag;previousSway=d.sway;
  }
});

test('199 m · independent pod azimuth, signed RPM, differential yaw, and lagged quay instruments',()=>{
  const sim=trial('electric',{portPodAngle:170,starboardPodAngle:-170});
  const d=sim.own.docking;
  assert.equal(d.powered,false);
  assert.equal(dockingOrder(sim,{port:1,rudder:30}),false);
  assert.equal(d.order.port,0);
  run(sim,1);
  assert.equal(berthInstruments(sim,ja)[1],'右12° / 左12°');
  run(sim,14);
  dockingOrder(sim,{portPodAngle:-170,starboardPodAngle:170});
  run(sim,.5);
  assert.ok(d.actual.portPodAngle>170&&d.actual.starboardPodAngle< -170);
  const turn=run(trial('electric',{port:.8,starboard:-.8}),30);
  assert.equal(turn.speed,0);
  assert.ok(turn.heading>0);
  assert.equal(berthInstruments({own:turn},ja)[3],'+80% / -80%');
  const sway=trial('electric',{portPodAngle:90,starboardPodAngle:-90});
  run(sway,8);
  dockingOrder(sway,{port:.7,starboard:-.7});
  const b=run(sway,15);
  assert.ok(Math.abs(b.speed)<1e-8&&b.docking.sway<0&&b.heading>0);
});

test('199 m · CRP centreline shaft and slewing pod, FPP stern walk, and CPP transverse jets',()=>{
  const shaft=run(trial('pod',{main:1}),20);
  assert.ok(shaft.speed>0&&shaft.heading===0);
  const pod=run(trial('pod',{pod:1,podAngle:90}),20);
  assert.ok(pod.heading>0&&pod.x<0);
  const fpp=run(trial('single',{main:-1}),20);
  assert.ok(fpp.speed<0&&fpp.docking.sway<0&&fpp.heading>0);
  const stern=run(trial('twin',{bow:1,stern:1}),20);
  assert.ok(stern.heading===0&&stern.x>0);
  const ahead=(mode,order)=>run(trial(mode,order),5).speed;
  const both={port:1,starboard:1};
  assert.ok(ahead('electric',both)>ahead('twin',both));
  assert.ok(ahead('twin',both)>ahead('single',{main:1}));
});

test('199 m · both azimuth drives can berth at Aomori with whole-percent panel orders',()=>{
  for(const mode of ['pod','electric']){
    const fleet={...ships,ferry199:configure199(ships.ferry199,mode)};
    const s=startWest(fleet,'aomori','ferry199','archive',15);
    s.traffic=[];s.driftOff=true;
    assert.ok(setDocking(s,true));
    assert.ok(dockingOrder(s,mode==='pod'?{podAngle:90}:{portPodAngle:90,starboardPodAngle:90}));
    for(let i=0;i<60*12;i++)tick(s);
    assert.ok(dockingOrder(s,mode==='pod'?{pod:.77,bow:-.80}:{port:.50,starboard:.50,bow:-.81}));
    for(let i=0;i<60*75&&!s.mooring&&!s.ended;i++)tick(s);
    assert.equal(s.ended,null,mode);
    assert.equal(s.mooring?.side,-1,mode);
    assert.ok(!s.own.docking.powered&&s.berthFace.gap<1);
  }
});

// Exercise the real panel handlers and rendered controls without a browser.
test('199 m · switching hulls replaces panel controls, stops each motor and recentres every angle',t=>{
  function element(tag){
    return {tag,children:[],dataset:{},classList:{toggle(){},remove(){}},
      append(...nodes){this.children.push(...nodes);},
      prepend(...nodes){this.children.unshift(...nodes);},
      replaceChildren(...nodes){this.children=nodes;},
      before(node){const parent=byId('drivePanel');parent.children.splice(parent.children.indexOf(this),0,node);},
      getAttribute(k){return this[k]},setAttribute(k,v){this[k]=v}};
  }
  const dash=element('div'),open=element('button'),quick=element('button');
  dash.id='dash';open.id='dockDriveOpen';quick.id='quickThruster';dash.append(open,quick);
  const tree=node=>[node,...node.children.flatMap(tree)];
  const instruments=element('section');instruments.id='instrumentPanel';dash.append(instruments);
  instruments.querySelector=sel=>{assert.equal(sel,'#graphicsInfo');return {before:n=>instruments.append(n)};};
  const byId=id=>tree(dash).find(node=>node.id===id);
  globalThis.document={createElement:element,getElementById:byId};
  t.after(()=>delete globalThis.document);
  const sim={},panel=dockingPanel(()=>sim,ja,()=>{});
  for(const [mode,ids] of Object.entries(controls)){
    sim.own=boat(mode);
    panel.refresh();
    open.onclick();
    const sliders=tree(dash).filter(node=>node.tag==='input');
    assert.deepEqual(sliders.map(node=>node.id),ids.map(id=>'drive-'+id));
    assert.equal(!!byId('driveV'),mode==='twin');
    assert.equal(!!byId('driveOpen'),mode==='twin');
    assert.equal(!!byId('driveCrabL'),mode==='twin');
    const d=sim.own.docking;
    for(const slider of sliders){
      slider.value=slider.max;
      slider.oninput();
      assert.equal(d.order[slider.id.slice(6)],slider.max===100?1:slider.max);
    }
    assert.ok(d.powered);
    run(sim,1);panel.refresh();
    for(const output of tree(dash).filter(node=>node.tag==='output')){
      assert.doesNotMatch(output.textContent,/NaN|undefined/);
    }
    byId('driveStop').onclick();
    assert.ok(!d.powered&&Object.values(d.order).every(v=>v===0));
    byId('driveExit').onclick();
    assert.equal(sim.own.docking,undefined);
  }
  for(const ship of ['cargoFerry121','jetfoil30']){
    sim.own=startWest(ships,'ryukyu',ship,'archive',ship==='jetfoil30'?210:0).own;
    panel.refresh();
    assert.equal(quick.hidden,false);
    assert.equal(quick.textContent,'スラスター');
    sim.own.speed=4;
    panel.refresh();
    assert.ok(quick.disabled);
    sim.own.speed=.2;
    panel.refresh();
    assert.ok(!quick.disabled);
    open.onclick();
    const bow=byId('drive-bow');
    bow.value=60;bow.oninput();
    sim.own.speed=4;
    panel.refresh();
    assert.ok(!quick.disabled&&!quick.hidden);
    assert.equal(sim.own.docking.order.bow,.6);
    if(ship==='jetfoil30'){
      Object.assign(sim.own.docking.actual,{port:.31,starboard:-.25,rudder:-5});
      assert.deepEqual(berthInstruments(sim,ja).slice(0,4),['偏向角','左5°','推力 左 / 右','+31% / -25%']);
    }
    byId('driveStop').onclick();
    assert.equal(sim.own.docking.order.bow,0);
    assert.ok(!quick.disabled&&!quick.hidden);
    byId('driveExit').onclick();
    assert.equal(sim.own.docking,undefined);
    assert.ok(quick.disabled);
  }
  sim.own=startWest(ships,'ryukyu','coastal499','archive',0).own;
  panel.refresh();
  assert.ok(quick.hidden&&open.hidden);
});
