import test from 'node:test';
import assert from 'node:assert/strict';
import {ghostSession} from '../src/ghost-session.js';
import {encodePosition,readPosition} from '../src/ghost-link.js';
import {applyTow,readTow} from '../src/ghost-tow.js';
import {KNOT} from '../src/units.js';

const ship={length:200,beam:32,mass:32000,model:'container'};
const spec={length:36,beam:10,model:'tug'};
const tug={...spec,x:34,z:-60,heading:-Math.PI/2,vx:0,vz:0};
const v={vx:0,vz:0};
const boat=()=>({x:0,z:0,speed:0,harbourSway:0,yawRate:0,heading:0});
const push={station:0,side:0,push:420,shear:0,pull:0};
const pull={station:1,side:1,push:0,shear:0,pull:420};

test('tow extensions require matching pose, grant, recipient, conservative limits and fresh samples',()=>{
  const t=1700000000123,id='abcde12345abcdef',sender='0000000000000000';
  const packet=[sender,-2,t,id,t-700,t-300,1,1,1,200,-62,480];
  const row=()=>({solid:true,next:{...tug,time:t,id:sender,rate:1},at:1900});
  const a=row();
  assert.deepEqual(readPosition(encodePosition(packet)),packet);
  assert.ok(readTow(a,packet,id,2000,t));
  assert.ok(!readTow(a,packet,id,2000,t));
  for(const [i,value] of [[0,id],[1,-1],[2,t-1],[3,sender],[4,null],[5,0],[6,2],[6,-8],
    [7,0],[7,4],[8,0],[9,601],[10,90],[11,696],[11,-10],[11,3.5],[12,0]]){
    const p=packet.slice();p[i]=value;
    assert.ok(!readTow(row(),p,id,2000,t),String(i));
  }
  for(const r of [{...row(),solid:false},{...row(),silenced:true},{...row(),at:60}]){
    assert.ok(!readTow(r,packet,id,2000,t));
  }
  for(const change of [{rate:2},{length:20},{model:'cargo'},{vx:3.1}]){
    const r=row();Object.assign(r.next,change);assert.ok(!readTow(r,packet,id,2000,t));
  }
  assert.ok(!readTow(row(),packet,id,2000,t+3000));
});

test('local fender and tow points give opposite sway and yaw, no teleports',()=>{
  for(const [sample,dir] of [[push,-1],[pull,1]]){
    const b=boat();
    assert.ok(applyTow(b,ship,0,v,tug,sample,.1));
    assert.ok(Math.abs(b.harbourSway-dir*42/ship.mass)<1e-9);
    assert.ok(Math.abs(b.yawRate-dir*42*60/(ship.mass*55**2))<1e-9);
    assert.deepEqual([b.x,b.z,b.heading,b.speed],[0,0,0,0]);
  }
  const b=boat(),a={...tug,z:60};
  applyTow(b,ship,0,v,a,push,.1);assert.ok(b.yawRate>0);
  const d={...boat(),docking:{sway:0}};
  applyTow(d,ship,0,v,{...tug,z:0},push,.1);
  assert.ok(Math.abs(d.yawRate)<1e-12);assert.ok(d.docking.sway<0);
});
test('distant, crossing, high speed, deeply overlapping or paused loads cannot move ship',()=>{
  for(const [change,m,step] of [[{x:40},push,.1],[{x:65},pull,.1],[{}, {...pull,side:-1},.1],
    [{vx:-2},push,.1],[{x:33},push,.1],[{},push,0]]){
    const b=boat();applyTow(b,ship,0,v,{...tug,...change},m,step);
    assert.deepEqual(b,boat());
  }
});

// Two isolated in-memory sessions, no broker, network, sound or user data.
function controls(){
  const children=new Map();
  const el={dataset:{},style:{},childNodes:[],value:'',checked:false,hidden:false,
    querySelector(k){if(!children.has(k))children.set(k,controls());return children.get(k);},
    querySelectorAll(){return [];},getAttribute(){},setAttribute(){},removeAttribute(){},
    after(){},insertAdjacentHTML(){},replaceChildren(){},remove(){},append(...items){this.items=items;}
  };
  el.parentElement=el;return el;
}
async function scenario(t,receiver=ship,blocked=false){
  let tick=15000;
  const date=Date.now(),channels=new Set(),created=[],packets=[];
  t.mock.method(performance,'now',()=>tick);
  t.mock.method(Date,'now',()=>date+tick);
  class Channel{
    constructor(){channels.add(this);}
    postMessage(data){
      packets.push(structuredClone(data));
      for(const c of channels)if(c!==this)c.onmessage({data:structuredClone(data)});
    }
    close(){channels.delete(this);}
  }
  const globals={window:{addEventListener(){}},BroadcastChannel:Channel,
    document:{createElement(){const el=controls();created.push(el);return el;},body:controls(),documentElement:{lang:'en'}}};
  for(const [key,value] of Object.entries(globals)){
    const old=globalThis[key];globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
  }
  function start(x,hull=ship){
    const el=controls(),session=ghostSession(el),q=k=>el.querySelector('[data-ghost-'+k+']');
    const s={own:{...boat(),x},groundVx:0,groundVz:0};
    const pos=()=>{
      const p=s.asdAssist?.tug??s.own;
      return {lat:35-p.z/111195,lon:139+p.x/(111195*Math.cos(35*Math.PI/180))};
    };
    const frame=()=>session.frame(s,s.asdAssist?spec:hull,pos,0,s.rate??1,!s.paused);
    frame();q('local').checked=true;q('on').onclick();frame();q('share').checked=true;q('share').onchange();
    return {s,session,frame,q,bar:created.findLast(el=>el.className==='ghostTowHUD')};
  }
  const a=start(70),b=start(0,receiver);
  await Promise.resolve();
  const step=(n=1)=>{for(let i=0;i<n;i++){tick+=320;assert.ok(!a.frame());assert.ok(!b.frame());}};
  step(3);
  const own=a.s.ghostSelf.id,other=b.s.ghostSelf.id;
  a.s.solidifyGhost(other);b.s.solidifyGhost(own);
  a.s.asdAssist={tug:{...tug,x:18+receiver.beam/2,z:-.3*receiver.length},id:other,connected:false,stopped:false,contact:{normal:420,shear:0}};
  step(2);
  assert.equal(a.s.ghostSelf.id,own);assert.equal(a.s.ghostSelf.x,18+receiver.beam/2);
  assert.equal(a.s.ghosts[0].solid,true);assert.ok(Math.abs(a.s.ghosts[0].x)<.02);
  assert.equal(b.s.ghosts[0].solid,false);
  assert.ok(b.bar.hidden);
  b.s.solidifyGhost(own);step(2);
  assert.equal(b.bar.hidden,blocked);
  if(blocked)assert.ok(!packets.some(p=>p[1]===-2&&p[6]===1));
  assert.equal(b.s.own.harbourSway,0);
  assert.ok(!packets.some(p=>p[1]===-2&&p[9]));
  return {a,b,step,own,other,accept(){b.bar.items[1].onclick();step(3);assert.ok(a.s.ghosts[0].towAccepted);},
    wait(ms){tick+=ms;b.frame();}};
}
test('ordinary fishing boats receive no tug offer and cannot receive an impulse',async t=>{
  const fishing={model:'fishing',length:18,beam:6};
  const {a,b}=await scenario(t,fishing,true);
  assert.ok(!a.s.ghosts[0].towAccepted);
  for(const m of [push,pull])assert.equal(applyTow(b.s.own,fishing,0,v,a.s.asdAssist.tug,m,.1,true),false);
  assert.equal(b.s.own.harbourSway,0);
});
test('consensual towing of a small recreational player remains possible',async t=>{
  const {b,accept}=await scenario(t,{model:'pleasure',length:18,beam:6});
  accept();assert.ok(b.s.own.harbourSway<0);
});
test('deploying gear cancels permission and protects a formerly assisted player',async t=>{
  const {a,b,step,accept}=await scenario(t);
  accept();const before={...b.s.own};
  b.s.fisheryShare={method:'gill',deployed:true,range:90,buoys:[[10,20]]};
  step(3);
  assert.deepEqual(b.s.own,before);
  assert.ok(b.bar.hidden&&!b.s.ghosts[0].solid&&!a.s.ghosts[0].towAccepted);
});
test('share, solidify and permission are separate; line supports a pull and can be refused',async t=>{
  const {a,b,step,accept}=await scenario(t);
  b.bar.items[2].onclick();step(4);
  assert.ok(b.bar.hidden);assert.equal(b.s.own.harbourSway,0);assert.ok(!a.s.ghosts[0].towAccepted);
  a.s.asdAssist.id=null;step(2);a.s.asdAssist.id=b.s.ghostSelf.id;step(2);
  Object.assign(a.s.asdAssist,{connected:true,contact:{normal:0,shear:0},line:{station:'bow',side:1,tension:420}});
  accept();assert.ok(b.s.own.harbourSway>0);assert.ok(b.s.own.yawRate>0);
});
for(const mode of ['unshare','local unshare','detach','ghost','pause','overspeed','remote stop','stale','revoke','change role']){
  test('consensual support stops on '+mode,async t=>{
    const {a,b,step,own,accept,wait}=await scenario(t);
    accept();assert.ok(b.s.own.harbourSway<0);assert.ok(b.s.own.yawRate<0);
    const before={...b.s.own};
    if(mode==='unshare'){a.q('share').checked=false;a.q('share').onchange();}
    if(mode==='local unshare'){b.q('share').checked=false;b.q('share').onchange();}
    if(mode==='detach')a.session.terminate();
    if(mode==='ghost')b.s.solidifyGhost(own,false);
    if(mode==='pause')b.s.paused=true;
    if(mode==='overspeed')b.s.groundVx=6*KNOT+.01;
    if(mode==='remote stop')a.s.asdAssist.stopped=true;
    if(mode==='revoke')b.bar.items[2].onclick();
    if(mode==='change role')delete a.s.asdAssist;
    if(mode==='stale')wait(1700);
    else step(3);
    assert.deepEqual(b.s.own,before);
    assert.ok(b.bar.hidden);
    if(mode==='local unshare')assert.ok(!b.s.ghosts[0].solid);
    if(mode==='change role')assert.equal(a.s.ghostSelf.id,own);
  });
}
