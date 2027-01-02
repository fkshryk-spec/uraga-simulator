import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {startSim,makeCoast,advanceFrame} from '../src/simulation.js';
import {rigDefaults,editRig,stepRig,validRig} from '../src/wind-rig.js';
import {rigVectors} from '../src/rig-vectors.js';
import {commandSpeed} from '../src/orders.js';
import {strokeDrive} from '../src/cutter-stroke.js';
import {gameEntry,saveEntry,decodeEntry,restoreGame,validEntry} from '../src/atlas-store.js';

const chart=makeCoast(coast);
function launch(id='pinnace'){
  const s=startSim(ships,{features:[]},chart,id);
  s.epoch=Date.UTC(2026,5,5);
  s.feed={weather:{wind:9,from:150}};
  return s;
}
function entry(s,id=s.scenario,key=id){
  return gameEntry(s,{id,key,part:0,weather:'fair',drift:true});
}
const file=data=>JSON.stringify({data,name:'test',at:1,version:1});
function resume(data,dest=launch()){
  restoreGame(dest,decodeEntry(file(data)).data);
  return dest;
}
test('normal saves and autosaves restore the manual wind and a reef in progress',t=>{
  const s=launch();
  assert.deepEqual(s.own.rig,rigDefaults('sail'));
  assert.equal(s.own.spec.sailArea,44.9);
  editRig(s,{mode:'sail',from:94,ms:8.2,reef:'half',brace:-32,upwind:'engine'});
  stepRig(s,2);
  const r=s.own.rig;
  assert.ok(r.canvas>.5&&r.canvas<1);
  assert.notEqual(r.brace,r.yard);
  const expected={mode:'sail',from:94,ms:8.2,userWind:true,reef:'half',brace:-32,
    yard:r.yard,canvas:r.canvas,upwind:'engine'};
  Object.assign(r,{assist:true,leg:{heading:1},maneuver:'tack',tack:-1,turnSign:1,target:4,lift:.6});
  const data=entry(s);
  assert.deepEqual(data.rig,expected);
  assert.equal(Object.hasOwn(data.own,'rig'),false);
  r.reef='off';
  const db=new Map(),old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{value:{setItem:(k,v)=>db.set(k,v)},configurable:true});
  t.after(()=>{if(old)Object.defineProperty(globalThis,'localStorage',old);else delete globalThis.localStorage;});
  for(const auto of [false,true]){
    const slot=saveEntry(data,'pinnace',auto,'2');
    const saved=decodeEntry(db.get(slot));
    assert.equal(saved.version,1);
    assert.deepEqual(saved.data.rig,expected);
    const dest=launch();
    restoreGame(dest,saved.data);
    assert.deepEqual(dest.own.rig,{...rigDefaults('sail'),...expected});
    assert.equal(dest.own.throttle,0);
    assert.equal(rigVectors(dest).area,44.9*expected.canvas);
    stepRig(dest,1/60);
    assert.equal(dest.own.rig.from,94);
    assert.equal(dest.own.rig.ms,8.2);
    assert.ok(dest.own.rig.canvas<expected.canvas);
  }
  assert.equal(db.size,2);
});

test('saved sail controls and position survive restart and another simulation interval',()=>{
  const s=launch();
  editRig(s,{from:115,ms:8,reef:'half',brace:23});
  advanceFrame(s,12);
  assert.ok(s.own.speed>0);
  const b=resume(entry(s));
  assert.equal(b.time,s.time);
  for(const key of ['x','z','speed','heading'])assert.equal(b.own[key],s.own[key]);
  advanceFrame(b,12);
  assert.equal(b.ended,null);
  assert.ok(b.time>23.9&&Number.isFinite(b.own.speed));
  assert.deepEqual(entry(b).rig,entry(s).rig);
});

test('switching to oars immediately furls the pinnace on resume without losing the order',()=>{
  const s=launch();
  editRig(s,{brace:0,from:0,ms:0,reef:'low'});
  editRig(s,{mode:'steam'});
  commandSpeed(s.own,4);
  const dest=resume(entry(s)),b=dest.own;
  assert.deepEqual(b.rig,{...rigDefaults('steam'),brace:0,userWind:true,from:0,ms:0,reef:'low'});
  assert.equal(b.throttle,s.own.throttle);
  assert.equal(rigVectors(dest),null);
  stepRig(dest,1/60);
  strokeDrive(b,.03,b.throttle);
  assert.equal(b.rowPower,s.own.throttle);
});

test('automatic wind resumes on weather, angle endpoints and all canvas controls are valid',()=>{
  const s=launch();
  for(const reef of ['auto','full','half','low','off']){
    for(const angle of [-65,0,65]){
      const yard=angle===0?0:-angle;
      Object.assign(s.own.rig,{from:359.9,ms:25,reef,brace:angle,yard,userWind:true});
      const r=resume(entry(s)).own.rig;
      assert.ok(validRig(r));
      assert.deepEqual([r.reef,r.brace,r.yard,r.from,r.ms],[reef,angle,yard,359.9,25]);
    }
  }
  editRig(s,{userWind:false,brace:'auto'});
  const dest=resume(entry(s));
  stepRig(dest,1/60);
  assert.equal(dest.own.rig.brace,'auto');
  assert.deepEqual([dest.own.rig.from,dest.own.rig.ms],[150,9]);
});

test('invalid trim, forged commands and the port flag cannot override normal controls',()=>{
  const s=launch(),data=entry(s);
  data.own.throttle=.82;
  const bad={mode:'sail',ms:'9',from:360,userWind:true,reef:'mix',upwind:4,brace:'20',
    canvas:2,yard:-66,inPort:true,assist:true,tack:-1,maneuver:'wear',goal:1,lift:1,leg:{x:9}};
  data.rig=bad;
  const safe={mode:'sail',userWind:false,reef:'auto',upwind:'tack',brace:'auto',canvas:0,yard:0};
  assert.deepEqual(decodeEntry(file(data)).data.rig,safe);
  restoreGame(s,data);
  assert.deepEqual(s.own.rig,{...rigDefaults('sail'),...safe});
  assert.equal(s.own.throttle,0);
  for(const [from,ms] of [[-1,8],[360,9],[10,-.1],[10,25.1],[10,NaN],[null,1],[Infinity,1]]){
    s.own.rig={...rigDefaults('sail'),userWind:true,from,ms,brace:Infinity,yard:NaN};
    const trim=entry(s).rig;
    assert.equal(trim.userWind,false);
    assert.ok(!('from'in trim)&&!('ms'in trim));
    assert.equal(trim.brace,'auto');
    assert.equal(trim.yard,0);
  }
  const docked=launch();
  docked.own.docking=true;
  data.rig={...rigDefaults('sail'),inPort:false};
  const r=resume(data,docked).own.rig;
  assert.ok(r.inPort);
  assert.deepEqual([r.mode,r.canvas,r.yard],['steam',0,0]);
});

test('missing or unsupported trim leaves the restart defaults intact',()=>{
  const data=entry(launch());
  for(const rig of [undefined,null,'sail',[],{mode:'mix'},{mode:'invalid'}]){
    const saved=decodeEntry(file({...data,rig})).data;
    assert.equal(Object.hasOwn(saved,'rig'),false);
    assert.deepEqual(resume(saved).own.rig,rigDefaults('sail'));
  }
  assert.equal(validEntry({...data,own:{...data.own,speed:1e6}}),false);
});

test('other cutters, mismatched vessel keys and unrelated scenarios keep v1 behavior',()=>{
  for(const id of ['cutter9','cutterWhite']){
    const s=launch(id);
    s.own.rig=rigDefaults('sail');
    assert.ok(!('rig'in entry(s)));
    assert.ok(!('rig'in entry(s,'pinnace','pinnace')));
    const dest=launch(id),initial=dest.own.rig;
    restoreGame(dest,entry(launch()));
    assert.equal(dest.own.rig,initial);
  }
  for(const [id,key] of [['cutter9','pinnace'],['pinnace','cutter9']]){
    const data=entry(launch(),id,key);
    assert.ok(!('rig'in data));
    assert.deepEqual(resume({...data,rig:{mode:'steam'}}).own.rig,rigDefaults('sail'));
  }
});
