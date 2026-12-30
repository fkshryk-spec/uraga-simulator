import test from 'node:test';
import assert from 'node:assert/strict';
import {addDetail,alignment,constrain,velocity,pushOff} from '../src/ghost-raft.js';
import {ghostSession,positionMessage,positionReport} from '../src/ghost-session.js';
import {encodePosition,readPosition} from '../src/ghost-link.js';
const pos={lat:35.2184531,lon:139.7813152},ship={length:75,beam:12,model:'coastal499'};
const id='1234567890abcdef',target='234567890abcdef0',v={vx:.01,vz:-.47};
const boat=(extra={})=>({...ship,heading:0,x:-13,z:0,...v,rate:1,...extra});
test('compact centimetre updates preserve exact location and reject invalid target, alias, speed and position',()=>{
  const a=addDetail(positionMessage(id,ship,pos,20,1,'urasim_maru1'),pos,v,{phase:'lines',id:target,progress:.65});
  const packet=encodePosition(a);
  assert.ok(packet.length<300);
  const p=positionReport(readPosition(packet),a[1]);
  assert.ok(Math.abs(p.lon-pos.lon)<1e-11&&Math.abs(p.lat-pos.lat)<1e-11);
  assert.deepEqual(p.raft,{id:target,phase:'lines',progress:.65});
  assert.equal(p.vz,v.vz);
  for(const [i,bad] of [[0,51],[1,-51],[2,6001],[3,NaN],[4,id],[4,'unknown'],[5,28],[6,101]]){
    assert.ok(!positionReport(a.with(10,a[10].with(i,bad)),a[1]));
  }
  assert.ok(!positionReport(a.with(9,'invalid!'),a[1]));
  const noName=addDetail(positionMessage(id,ship,pos,0,1),pos,v);
  assert.equal(positionReport(noName,Date.now()).alias,'');
});
test('relative speed, heading, beam gap and longitudinal overlap govern side contact in either direction',()=>{
  for(const x of [-13.2,13.2])assert.ok(alignment(ship,0,v,boat({x}),1).canTie);
  for(const extra of [{x:13.3},{x:8},{z:51},{rate:5},{vx:.37},{heading:.25},{vz:undefined}])
    assert.equal(alignment(ship,0,v,boat(extra),1).canTie,false);
  assert.ok(!alignment({length:150,beam:16},5*Math.PI/180,v,boat({length:150,beam:16,x:22}),1).canTie);
  assert.deepEqual(velocity({ghostSelf:{overGround:{vx:.5,vz:0}}},0,true,true),{vx:.5,vz:0});
  assert.deepEqual(velocity({mooring:{}},0,true,false),{vx:0,vz:0});
});
test('line tension follows a moving host, windage and tide. Cast-off opens a gap on the original side',()=>{
  for(const sign of [-1,1]){
    const s={epoch:0,time:0,own:{x:sign*13,z:0,heading:0,windSway:.2*sign}},r={phase:'approach'};
    for(let i=0;i<100;i++){
      s.time+=.1;
      const g=boat({x:-s.own.x,z:-s.time*.47-s.own.z});
      constrain(s,false,r,alignment(ship,0,v,g,1),g,.1,pos,t=>({offset:t/10000}));
    }
    assert.equal(r.phase,'tied');assert.ok(r.tide>0);
    assert.ok(Math.abs(s.own.z+4.7)<.3);assert.ok(Math.abs(s.own.x)>13.04);
    const g=boat({x:-s.own.x}),m=alignment(ship,0,v,g,1);
    assert.equal(constrain(s,false,r,{...m,slow:false},g,.1,pos),'fast');
    r.phase='release';
    for(let i=0;i<40;i++)constrain(s,false,r,m,g,.1,pos);
    assert.equal(r.phase,'depart');const at=s.own.x;
    for(let i=0;i<50;i++)pushOff(s,false,r,m,.1);
    assert.ok((s.own.x-at)*sign>1.25);
  }
});
test('ocean constraint follows the short direction even at the date line',()=>{
  const s={lon:179.99999999,lat:60,heading:0},r={phase:'approach'};
  const g=boat({x:-12.3}),m=alignment(ship,0,v,g,1);
  constrain(s,true,r,m,g,.2,pos);
  assert.ok(s.lon< -179.99&&s.lon>=-180);
});

// Exercise the live session state machine including the opt-in buttons.
// Use an isolated in-process channel. No broker, browser storage or AIS.
function controls(){
  const children=new Map();
  const el={dataset:{},style:{},childNodes:[],value:'',checked:false,hidden:false,
    querySelector(k){
      if(!children.has(k))children.set(k,controls());
      return children.get(k);
    },
    querySelectorAll(){return [];},getAttribute(){},setAttribute(){},removeAttribute(){},
    after(){},insertAdjacentHTML(){},replaceChildren(){},remove(){},append(...items){this.items=items;}
  };
  el.parentElement=el;
  return el;
}
async function scenario(t){
  const origin=performance.now(),date=Date.now();
  let tick=0;
  t.mock.method(performance,'now',()=>origin+tick+10000);
  t.mock.method(Date,'now',()=>date+tick);
  const channels=new Set(),created=[];
  class Channel{
    constructor(){channels.add(this);}
    postMessage(data){for(const c of channels)if(c!==this)c.onmessage({data:structuredClone(data)});}
    close(){channels.delete(this);}
  }
  const globals={window:{addEventListener(){}},BroadcastChannel:Channel,document:{createElement(){const el=controls();created.push(el);return el;},body:controls(),documentElement:{lang:'en'}}};
  for(const [key,value] of Object.entries(globals)){
    const old=globalThis[key];
    globalThis[key]=value;
    t.after(()=>{if(old===undefined)delete globalThis[key];else globalThis[key]=old;});
  }
  function start(x){
    const el=controls(),session=ghostSession(el);
    const q=k=>el.querySelector('[data-ghost-'+k+']');
    const s={own:{x,z:0,heading:0,speed:0},groundVx:0,groundVz:0,epoch:0,time:0};
    const frame=()=>session.frame(s,ship,()=>({lat:35,lon:139+s.own.x/(111195*Math.cos(35*Math.PI/180))}),0,1,true);
    assert.equal(frame(),false);assert.equal(s.ghosts,undefined);
    q('local').checked=true;q('on').onclick();frame();
    q('share').checked=true;q('share').onchange();
    return {s,session,frame,hud:created.findLast(b=>b.className==='ghostRaftHUD')};
  }
  const a=start(13),b=start(0);
  await Promise.resolve();
  function step(){
    tick+=320;
    return [a.frame(),b.frame()];
  }
  step();step();step();
  a.s.solidifyGhost(b.s.ghostSelf.id);b.s.solidifyGhost(a.s.ghostSelf.id);
  const begin=()=>a.s.beginGhostRaft(b.s.ghostSelf.id);
  return {a,b,begin,step};
}

for(const mode of ['ordinary','fast','gentle','return','offline','cast']){
  test('two sessions · '+mode,async t=>{
    const {a,b,begin,step}=await scenario(t);
    if(mode!=='ordinary')begin();
    if(mode==='fast')a.s.groundVx=-.8;
    a.s.own.x=11.47;
    const collision=mode==='ordinary'||mode==='fast';
    assert.equal(step()[0],collision);
    if(collision)return;
    for(let n=0;n<32;n++)assert.deepEqual(step(),[false,false]);
    assert.equal(a.s.ghostRaft.phase,'tied');assert.ok(!a.hud.hidden&&!b.hud.hidden);
    if(mode==='gentle')return;
    if(mode==='offline')b.session.terminate();
    if(mode==='return')b.s.solidifyGhost(a.s.ghostSelf.id,false);
    if(mode==='cast')a.hud.items[1].onclick();
    for(let n=0;n<36;n++)assert.deepEqual(step(),[false,false]);
    assert.equal(a.s.ghostRaft,null);assert.equal(a.hud.hidden,true);
    assert.ok(!a.s.ghosts.some(g=>g.solid));
    if(mode==='cast')assert.ok(a.s.own.x>14);
  });
}
