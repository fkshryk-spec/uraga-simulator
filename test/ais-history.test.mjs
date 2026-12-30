import test from 'node:test';
import assert from 'node:assert/strict';
import {decodeHistory,sampleHistory} from '../src/ais-history.js';
const ship={id:123456789,type:70},base=Date.UTC(2026,9,5);
function track(o={},a=[[179.999,60],[-179.999,60],[-179.99,60]]){
 return {geometry:{type:'LineString',coordinates:a},properties:{mmsi:ship.id,type:70,source:'digitraffic',
  times:[0,120,900].map(t=>new Date(base+t*1000).toISOString()),cog:[90,360,120],sog:[3,102.3,5],...o}};
}
const read=data=>decodeHistory(data,ship,base,base+86400000);
test('past AIS uses short antimeridian arc, observed timestamps and licensed sources',()=>{
 const {positions,credits}=read(track());
 assert.equal(positions.length,3);
 assert.match(credits[0],/Fintraffic/);
 const p=sampleHistory(positions,base+60000);
 assert.ok(Math.abs(Math.abs(p.lon)-180)<1e-6);
 assert.equal(p.seen,base);
 assert.equal(p.reportedSog,3);
 assert.equal(p.reportedCog,90);
});
test('no interpolated ghost ship before, after or in a reception break',()=>{
 const {positions}=read(track());
 assert.deepEqual(positions.map(p=>p.start),[true,false,true]);
 for(const t of [-1,150,899,901])assert.equal(sampleHistory(positions,base+t*1000),null);
 assert.equal(sampleHistory(positions,base+120000).reportedSog,null);
 assert.equal(sampleHistory(positions,base+120000).reportedCog,null);
 assert.equal(sampleHistory(positions,base+900000).seen,base+900000);
 for(const data of [track({breaks:[1]}),track({},[[140,35],[141,36],[141,36]])])assert.equal(sampleHistory(read(data).positions,base+45000),null);
});
test('history rejects unrelated, military, uncredited, restricted or malformed positions',()=>{
 for(const opts of [{mmsi:111111111},{type:35},{is_military:true},{times:[]}])assert.equal(read(track(opts)),null);
 assert.equal(read(track({source:'unknown'})).positions.length,0);
 const data=track({source:['station:1','invalid','digitraffic']});
 assert.deepEqual(read(data).positions.map(p=>p.start),[true,true]);
 assert.equal(read(track({},[[123.47,25.74],[131.87,37.24],[195,35]])).positions.length,0);
});
