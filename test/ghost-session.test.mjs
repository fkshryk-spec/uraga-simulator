import test from 'node:test';
import assert from 'node:assert/strict';
import {positionMessage,positionReport,crewAt,crosses} from '../src/ghost-session.js';
import {encodePosition,readPosition} from '../src/ghost-link.js';
const own={lon:139,lat:35},id='0123456789abcdef',ship={model:'ferry145',length:145,beam:24,name:'secret',mmsi:123456789};
test('opt-in messages contain only sim pose and dimensions, never names, MMSI, or forbidden regions',()=>{
 const p=positionMessage(id,ship,own,361,2000),packet=encodePosition(p);
 assert.equal(p.length,9);assert.ok(!JSON.stringify(p).includes(ship.name));
 assert.equal(positionReport(readPosition(packet),Date.now()).heading,1);
 assert.equal(positionReport(p,Date.now()).rate,2000);
 assert.ok(!positionReport(p,Date.now()+40000));
 assert.ok(!positionReport([...p,1],Date.now()));
 assert.ok(!positionReport(p.with(2,500),Date.now()));
 assert.ok(!positionReport(p.with(5,'0'),Date.now()));
 assert.ok(!readPosition(packet.slice(0,-1)));
 assert.ok(!readPosition(packet.with(0,0x31)));
 for(const pos of [{lon:39,lat:-69},{lon:123.47,lat:25.74},{lon:131.87,lat:37.24}])assert.ok(!positionMessage(id,ship,pos,1,1));
});
test('show nearest three or all, based on real time even at 2000x, expire silent ships',()=>{
 const rows=new Map();
 for(let i=1;i<7;i++){
   const next={...own,id:i,lon:139+i*.001,heading:0,time:3100,rate:2000};
   rows.set(i,{prev:{...next,lon:139+i*.0005,time:1000},next,at:3100,solid:false});
 }
 assert.deepEqual(crewAt(rows,own,4150).map(g=>g.id),[1,2,3]);
 assert.equal(crewAt(rows,own,4150,true).length,6);
 assert.ok(Math.abs(crewAt(rows,own,4150)[0].lon-139.00075)<1e-7);
 assert.equal(crewAt(rows,own,12000).length,0);
});
test('swept local contacts include fast passes, miss parallel and receding ships',()=>{
 const a={...ship,heading:0},b={...ship,heading:Math.PI/2};
 assert.ok(crosses(a,b,{x:1500,z:0},{x:-1500,z:0}));
 assert.ok(!crosses(a,a,{x:25,z:0},{x:25,z:20}));
 assert.ok(!crosses(a,b,{x:200,z:50},{x:300,z:100}));
 assert.ok(crosses(a,b,{x:50,z:0},{x:50,z:0}));
});
