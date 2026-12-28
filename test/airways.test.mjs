import test from 'node:test';
import assert from 'node:assert/strict';
import {airTrip,flightAt,airPairs,airHubs,airCities} from '../src/airways.js';

const wrap=lon=>((lon+540)%360)-180;

test('世界空路 · 全往復が正しい空港で発着し、日付変更線と速度が連続する',()=>{
  const hubs=new Set();
  for(const pair of airPairs){
    const [a,b]=pair;
    hubs.add(a);hubs.add(b);
    assert.ok(airCities[a]&&airCities[b]);
    for(const month of [0,3,6,9])for(const wind of [.4,1,1.45]){
      const trip=airTrip(pair,month,wind);
      assert.equal(trip.outward.end,trip.home.start);
      for(const leg of [trip.outward,trip.home]){
        const last=leg.samples.at(-1),[x,y]=airHubs[leg.end];
        assert.ok(Math.abs(wrap(last.lon-x))<1e-5&&Math.abs(last.lat-y)<1e-5);
        assert.ok(leg.hours>0&&leg.km>0);
        for(let i=1;i<leg.samples.length;i++){
          const p=leg.samples[i-1],q=leg.samples[i];
          assert.ok(q.speed>500&&q.speed<1250&&q.hours>p.hours&&q.km>p.km);
          assert.ok(Math.abs(p.lon-q.lon)<=1.00001&&Math.abs(q.lat)<=90);
        }
      }
      assert.equal(flightAt(trip,0).part.start,a);
      assert.equal(flightAt(trip,trip.outward.hours).part.start,b);
      assert.equal(flightAt(trip,trip.hours).part.end,a);
    }
  }
  assert.equal(hubs.size,Object.keys(airHubs).length);
});

test('羽田→ロンドンはアラスカ・北極圏、復路は中国を通り東回り360度。季節と風の変更でも迂回を保持',()=>{
  for(const month of [0,3,6,9])for(const wind of [.4,1,1.45]){
    const pair=airPairs.find(([a,b])=>a==='HND'&&b==='LHR'),trip=airTrip(pair,month,wind);
    const north=trip.outward.samples,south=trip.home.samples;
    const span=s=>s.at(-1).lon-s[0].lon;
    assert.ok(Math.abs(span(north)+span(south)-360)<1e-5);
    assert.ok(north.some(p=>p.lat>70)&&north.some(p=>wrap(p.lon)<-140&&p.lat>61));
    assert.ok(south.some(p=>p.lon>105&&p.lon<115&&p.lat>34&&p.lat<40));
    // Regional margins on the illustrated route, not authoritative borders.
    for(const p of north)if(p.lon<170)assert.ok(p.lat<50);
    for(const p of south)if(p.lon>25&&p.lon<130)assert.ok(p.lat<44);
  }
});

test('季節で飛行経路が変わり、偏西風が強いと北大西洋横断は東行きが早くなる',()=>{
  const pair=airPairs.find(([a,b])=>a==='LHR'&&b==='JFK');
  const weak=airTrip(pair,0,.4),strong=airTrip(pair,0,1.45),summer=airTrip(pair,6,1.45);
  assert.notEqual(strong.home.samples[20].lat,summer.home.samples[20].lat);
  assert.notEqual(strong.outward.samples[20].lat,weak.outward.samples[20].lat);
  assert.ok(strong.home.hours<weak.home.hours&&strong.outward.hours>weak.outward.hours);
});
