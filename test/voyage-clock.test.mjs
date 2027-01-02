import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {voyageClock,watchVoyage} from '../src/voyage-clock.js';
import {startSim,makeCoast,setWater} from '../src/simulation.js';
import {voyageLog} from '../src/voyage-log.js';
import {runAtRate} from '../src/passage-rate.js';
import {setAutomatic} from '../src/auto-steering.js';
import simulated from '../src/training-traffic.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {routes} from '../src/north-routes.js';
import {loadLand} from '../src/north-land.js';
import {chart,embark,initial} from '../src/north-voyage.js';
import {voyageFrame} from '../src/north-rate.js';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' vs '+b);
function fixture(step=.2){
  let now=0,wall=0;
  const clock=voyageClock(step,()=>now,()=>wall);
  const tick=(ms,run,calendar=ms)=>{
    now+=ms;wall+=calendar;
    clock.spend(clock.read(now),run);
  };
  return {clock,tick};
}

test('background timer and stale animation frame debit one cursor; the foreground cap stays in force',()=>{
  const {clock,tick}=fixture();
  let total=0;
  const move=dt=>{assert.ok(dt>0&&dt<=.2);total+=dt;};
  tick(950,move);near(total,.2);
  clock.background(true);
  tick(301,move);tick(1300,move);
  clock.spend(clock.read(clock.last-10),move);tick(23,move);
  clock.background(false);
  tick(876,move);near(total,2.7);
  near(clock.pending,0);
});
test('suspended monotonic clock, wall-clock jumps and stop/resume do not create one giant step',()=>{
  const {clock,tick}=fixture();
  let total=0;
  const move=dt=>{assert.ok(dt<=.2);total+=dt;};
  clock.background(true);clock.background(false);
  tick(0,move,7000);near(total,3);near(clock.pending,4);
  tick(0,move);tick(0,move);near(total,7);
  clock.background(true);
  tick(500,move,-5000);near(total,7.5);
  tick(0,move,86400000);near(total,10.5);near(clock.pending,117);
  clock.reset(); // pause, return to title, modal, checkpoint or new voyage
  tick(10,move);near(total,10.51);
  tick(30000,()=>false);near(clock.pending,0); // collision or arrival
  tick(20,move);near(total,10.53);
});
test('catch-up yields after expensive physics and retains its unspent budget',()=>{
  let now=0;
  const clock=voyageClock(.2,()=>now,()=>now);
  clock.background(true);
  let slices=0;
  clock.spend(2,()=>{now+=13;slices++;});
  assert.equal(slices,1);near(clock.pending,1.8);
});
test('unfocused visible window, hidden tab, focus and disposal use only one timer',t=>{
  const win=new EventTarget(),doc=new EventTarget(),ctl=new AbortController();
  let focused=true;
  Object.assign(doc,{hasFocus:()=>focused,hidden:false});
  globalThis.window=win;globalThis.document=doc;
  t.after(()=>{delete globalThis.window;delete globalThis.document;});
  let active=0,interval,pumps=0,wakes=0;
  t.mock.method(globalThis,'setInterval',(fn,delay)=>{assert.equal(delay,300);active++;interval=fn;return 42;});
  t.mock.method(globalThis,'clearInterval',id=>{if(id===42)active--;});
  const clock=voyageClock();
  watchVoyage(clock,()=>pumps++,()=>wakes++,ctl.signal);
  focused=false;win.dispatchEvent(new Event('blur'));assert.equal(active,1);
  interval();assert.equal(pumps,0);
  clock.reset(performance.now()-400);
  interval();assert.equal(pumps,1);
  doc.hidden=true;doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(active,1);interval();assert.equal(pumps,2);
  doc.hidden=false;doc.dispatchEvent(new Event('visibilitychange'));assert.equal(active,1);
  focused=true;win.dispatchEvent(new Event('focus'));assert.equal(active,0);
  assert.equal(wakes,2);
  win.dispatchEvent(new Event('blur'));assert.equal(active,1);
  ctl.abort();assert.equal(active,0);
  win.dispatchEvent(new Event('blur'));assert.equal(active,0);
});

test('Uraga route pilot, simulated traffic, sampled current and minute checkpoint match a foreground passage',()=>{
  const land=makeCoast(coast);
  function start(){
    const sim=startSim(ships,simulated,land,'north');
    setWater(sim,Date.UTC(2026,4,20),ms=>({vx:.4,vz:Math.sin(ms/10000)}));
    assert.ok(setAutomatic(sim,'route'));
    return sim;
  }
  const ref=start(),s=start(),{clock,tick}=fixture(),log=voyageLog();
  const origin={...s.own};
  log.save(s);
  const move=dt=>{runAtRate(s,dt,1,log);return !s.ended;};
  for(let i=0;i<61*60;i++)runAtRate(ref,1/60,1);
  clock.background(true);
  for(let i=0;i<10;i++)tick(1000,move);
  clock.background(false);tick(51000,move);
  for(let i=0;i<18;i++)tick(0,move);
  assert.ok(!s.ended);near(s.time,61);
  assert.ok(Math.hypot(s.own.x-origin.x,s.own.z-origin.z)>20);
  assert.ok(s.traffic.some(v=>v.active));
  const pose=b=>[b.x,b.z,b.heading,b.speed];
  assert.deepEqual(pose(s.own),pose(ref.own));
  assert.deepEqual(s.traffic.map(pose),ref.traffic.map(pose));
  assert.deepEqual(s.current,ref.current);
  assert.equal(s.automatic.stage,ref.automatic.stage);
  assert.equal(log.pages.length,2);
  log.resume(s,1);near(s.time,60);
});
test('a short simulated shoreline crossing stops at the same physics tick and cancels the remaining debt',()=>{
  const start=()=>{
    const s=startSim(ships,{features:[]},makeCoast(coast),'north');
    const {x,z}=s.own;
    s.traffic=[];
    s.coast={...s.coast,ground:p=>{
      const travelled=Math.hypot(p.x-x,p.z-z);
      return travelled>7&&travelled<7.3;
    }};
    return s;
  };
  const ref=start(),s=start(),{clock,tick}=fixture();
  for(let i=0;i<5*60&&!ref.ended;i++)runAtRate(ref,1/60,1);
  clock.background(true);
  tick(20000,dt=>{runAtRate(s,dt,1);return !s.ended;});
  assert.equal(s.ended,'land');assert.equal(s.ended,ref.ended);
  near(s.time,ref.time);near(s.own.x,ref.own.x);near(s.own.z,ref.own.z);
  near(clock.pending,0);
});
test('ocean pilot and accelerated passage replay the existing quarter-second frames',async()=>{
  const route=chart(routes.find(r=>r.id==='ne'));
  const init=()=>embark({...initial(route),rate:20,start:2,weather:'manual',mode:'manual'},route);
  const s=init(),ref=init();
  await loadLand(s.region,k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64'),{[s.region]:s.region});
  const {clock,tick}=fixture(.25);
  for(let i=0;i<28;i++)voyageFrame(ref,route,{},.25);
  clock.background(true);
  const move=dt=>{assert.ok(dt<=.25);voyageFrame(s,route,{},dt);};
  tick(7000,move);clock.background(false);tick(0,move);tick(0,move);
  near(s.elapsed,140);
  for(const field of ['epoch','at','lat','lon','heading','speed'])near(s[field],ref[field]);
});

test('a frame queued before a 4.3 s main-thread stall must not charge both clocks',()=>{
  for(const refocus of [true,false]){
    let now=0,elapsed=0;
    const clock=voyageClock(.2,()=>now,()=>now);
    const run=t=>clock.spend(clock.read(t),dt=>{elapsed+=dt;});
    clock.background(true);
    now=200;run(200);
    now=4500;
    if(refocus)clock.background(false);
    run(216);
    near(clock.last,4500);
    now+=17;run(now);
    near(elapsed,4.517);
    near(clock.pending,0);
  }
});
