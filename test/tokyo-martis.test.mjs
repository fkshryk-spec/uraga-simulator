import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {bayPassages} from '../src/bay-rules.js';
import {radioTick,radioState,setRadioEnabled,martisMenu,martisRequest,stillRelevant} from '../src/radio.js';

function ship(x=139.76,y=35.25,length=145){
 return {mode:'north',time:0,own:{...project(x,y),dx:0,dz:-6,spec:{length,beam:23,draft:5.25}},zone:{},traffic:[]};
}
const last=s=>radioState(s).messages.at(-1);

test('MARTIS request needs a local call, distinguishes routes, cannot change navigation or send muted calls',()=>{
 const s=ship();
 s.zone={id:'uraga',limit:true,north:true};
 const initial=structuredClone(s);
 assert.equal(martisRequest(s,'info'),false);
 assert.ok(martisRequest(s,'call16'));
 assert.match(last(s).textEn,/CH16.*Tokyo MARTIS[\s\S]*CH14/);
 assert.ok(martisRequest(s,'info'));
 assert.match(last(s).text,/右側.*対水12/);
 assert.ok(martisRequest(s,'entry'));
 assert.match(last(s).text,/入域通報例.*\n.*145 m.*喫水 5.3/);
 assert.deepEqual(s,initial);
 s.zone.id='nakanose';
 assert.equal(martisMenu(s).connected,false);
 assert.ok(martisRequest(s,'call13'));
 assert.ok(martisRequest(s,'info'));
 assert.match(last(s).textEn,/Northbound traffic only/);
 s.time=181;
 assert.equal(martisRequest(s,'entry'),false);
 assert.ok(martisRequest(s,'call13'));
 setRadioEnabled(s,false);assert.equal(martisRequest(s,'info'),false);
 setRadioEnabled(s,true);assert.equal(martisMenu(s).connected,false);
 assert.equal(martisMenu(ship(130.53,31.5)),null);
});

test('An inbound gate transit, report example, sub-50 m, correct AIS, outbound and missed positions are distinct',()=>{
 const lat=35.14138889+(139.72-139.67694444)*(34.9752-35.14138889)/(139.7576-139.67694444);
 for(const [length,ais,sign,elapsed,gate] of [[50,false,1,1,true],[49.9,false,1,1,false],[70,true,1,1,false],[130,false,-1,1,false],[130,false,1,90,false]]){
  const s=ship(139.72,lat-sign*.00001,length);
  assert.equal(martisMenu(s).id,'bay');
  if(ais)assert.ok(martisRequest(s,'ais'));
  radioTick(s);s.time=elapsed;Object.assign(s.own,project(139.72,lat+sign*.00001));radioTick(s);
  assert.equal(last(s)?.kind==='gate',gate);
  assert.equal(stillRelevant(s,last(s)),false);
  assert.ok(martisRequest(s,'call16'));
  assert.equal(martisRequest(s,'entry'),length>=50&&!ais);
  if(gate)assert.match(last(s).textEn,/Simulated entry report/);
  s.time+=121;assert.equal(martisMenu(s).crossing,false);
 }
});

test('Port prefixes use the simulated passage. Routine meetings stay silent. Threats issue one warning.',()=>{
 for(const lane of bayPassages){
  const s=ship(),p=lane.ring,points=[...p.slice(0,2),...p.slice(-2)];
  for(const k of ['x','z'])s.own[k]=points.reduce((a,b)=>a+b[k],0)/4;
  const at=martisMenu(s);
  assert.equal(at.id,lane.id);assert.ok(martisRequest(s,'call13'));
  assert.ok(martisRequest(s,'info'));assert.ok(last(s).text.includes(at.prefix[0]+'、'));
 }
 const s=ship();s.zone={id:'uraga',north:true};
 const t={...s.own,id:9,x:s.own.x-110,z:s.own.z-380,dz:5,active:true};
 s.traffic.push(t);radioTick(s);assert.equal(last(s),undefined);
 t.x=s.own.x-12;s.time=1;radioTick(s);
 assert.match(last(s).textEn,/Tokyo MARTIS.*WARNING.*CPA/);
 assert.ok(stillRelevant(s,last(s)));
 s.time++;radioTick(s);assert.equal(radioState(s).messages.length,1);
});
