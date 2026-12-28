import test from 'node:test';
import assert from 'node:assert/strict';
import {departureParts,departureInstant} from '../src/departure-clock.js';
import {regions} from '../src/world.js';
import {createDepartureFeeds} from '../src/feeds.js';
import {project} from '../src/coordinates.js';

test('Bisan clock accepts each minute, including leap day and UTC rollover',()=>{
  for(let minute=0;minute<60;minute++){
    const at=departureInstant('bisan','2028-02-29',0,minute);
    assert.equal(at,Date.UTC(2028,1,28,15,minute));
    assert.deepEqual(departureParts('bisan',at),{date:'2028-02-29',hour:0,minute});
  }
  assert.ok(Number.isNaN(departureInstant('bisan','2026-02-29',8,0)));
  assert.ok(Number.isNaN(departureInstant('bisan','',12,0)));
  assert.ok(Number.isNaN(departureInstant('bisan','2026-07-18',24,0)));
  assert.ok(Number.isNaN(departureInstant('bisan','2026-07-18',8,60)));
});
test('route clocks use the selected date for daylight saving and retain half-hour zones',()=>{
  for(const mode of Object.keys(regions))for(const date of ['2026-07-18','2026-12-25']){
    const at=departureInstant(mode,date,18,17);
    assert.deepEqual(departureParts(mode,at),{date,hour:18,minute:17},mode);
  }
  assert.equal(departureInstant('darwin','2026-07-18',9,45),Date.UTC(2026,6,18,0,15));
  assert.equal(departureInstant('miami','2026-07-18',9,45),Date.UTC(2026,6,18,13,45));
  assert.ok(Number.isNaN(departureInstant('miami','2026-03-08',2,30)));
});
test('deliberate Bisan simulation neither queries nor populates the AIS cache',async t=>{
  const at=departureInstant('bisan','2026-07-18',18,20);
  const feeds=createDepartureFeeds(),origin=project(134.2,34.4);
  let calls=0;
  t.mock.method(globalThis,'fetch',async()=>{calls++;return {ok:false}});
  const trip=feeds(origin,'morning',{at,ids:[],simulated:true},'fair',at);
  const record=await trip.record;
  assert.equal(record.epoch,at);
  assert.equal(record.simulated,true);
  assert.equal(calls,0);
  const ordinary=feeds(origin,'morning',{at,ids:[]},'fair',at);
  await assert.rejects(ordinary.record);
  assert.ok(calls>0);
});
