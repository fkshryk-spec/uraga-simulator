import {test} from 'node:test';
import assert from 'node:assert/strict';
import {meetCode,readMeet,toMeet} from '../src/ghost-meet.js';
import {positionMessage,positionReport} from '../src/ghost-session.js';
import {encodePosition,readPosition} from '../src/ghost-link.js';
const now=Date.parse('2026-12-31T22:15:00+09:00'),pos={lat:35.218,lon:139.781};
test('one neutral code for an event on a real-world clock, not a camera or simulated time',()=>{
 const code=meetCode(pos,now),r=readMeet(code);
 assert.equal(r.place,'浦賀水道沖');assert.equal(r.time,now);
 assert.match(toMeet(r,pos,now),/集合中.*集合場所付近/);
 assert.match(toMeet(r,{...pos,lat:pos.lat-.01},now-600000),/あと10分.*0° · 1.1 km/);
 assert.match(toMeet(r,pos,now+900000),/開始から15分/);
 for(const v of [null,'',code+'#',code+'/',code.replace('352180','900000'),code.replace('352180','-690000')])assert.equal(readMeet(v),undefined);
 assert.equal(meetCode(pos,NaN),'');
});
test('historical convoy is local to Tokyo Bay and shares only the validated optional alias',()=>{
 const id='aabbccdd66778899',boat={appearance:'kurofune',length:78.3,beam:20.4,name:'not sent',mmsi:123456789};
 assert.equal(positionMessage(id,boat,{lon:12,lat:55},0,1),undefined);
 const p=positionMessage(id,boat,pos,180,1,'urasim_maru1');
 assert.equal(p[2],34);assert.equal(p.length,10);assert.equal(p[9],'urasim_maru1');
 const seen=positionReport(readPosition(encodePosition(p)),Date.now());
 assert.equal(seen.alias,'urasim_maru1');assert.equal(seen.model,'kurofune');
 assert.equal(positionReport(p.with(5,1000000),Date.now()),undefined);
 assert.equal(positionMessage(id,boat,pos,180,1,'@bad').length,9);
 for(const a of ['@bad','',1234,null,'<img>',[],{}])assert.equal(positionReport(p.with(9,a),Date.now()),undefined);
});
