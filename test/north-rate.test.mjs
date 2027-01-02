import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes} from '../src/north-routes.js';
import {loadLand} from '../src/north-land.js';
import {chart,embark,initial} from '../src/north-voyage.js';
import {closestTraffic} from '../src/north-traffic.js';
import {rates,savedRate,shoalCell,limitRate,voyageFrame} from '../src/north-rate.js';

async function voyage(id,start=0,rate=2000){
  const t=chart(routes.find(r=>r.id===id));
  const s=embark({...initial(t),rate,start,weather:'manual',mode:'manual'},t);
  await loadLand(s.region,k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64'),{[s.region]:s.region});
  return {s,t};
}

test('ocean rate options and saved voyages from before the 2000x cap',()=>{
  assert.deepEqual(rates,[1,5,20,100,600,1000,2000,3000]);
  for(const v of rates)assert.equal(savedRate(v),v);
  assert.equal(savedRate(3600),2000);
  assert.equal(savedRate(14400),2000);
  assert.equal(savedRate(1234),null);
});

test('Arctic offshore stages retain all three high rates in convoy and respect pause',async()=>{
  for(const [id,start] of [['ne',2],['nw',1]])for(const rate of [1000,2000,3000]){
    const {s,t}=await voyage(id,start,rate);
    const at=s.at,epoch=s.epoch;
    for(let i=0;i<10;i++)voyageFrame(s,t,{},.25);
    assert.equal(s.appliedRate,rate);
    assert.ok(s.at>at);
    assert.ok(Math.abs(s.elapsed-rate*2.5)<1e-6);
    assert.ok(Math.abs((s.epoch-epoch)-s.elapsed*1000)<1);
    s.paused=true;
    const pos=s.at;
    voyageFrame(s,t,{},.25);
    assert.equal(s.at,pos);
  }
});

test('GEBCO mask wraps longitude and reduces speed before the coast',async()=>{
  const {s}=await voyage('jp-hidaka');
  for(const lon of [142.892,-217.108,502.892])assert.equal(shoalCell(lon,42.111),true);
  assert.equal(shoalCell(142.64,41.63),false);
  assert.deepEqual(limitRate({...s,lon:142.892,lat:42.111}),{rate:100,reason:'浅海格子（推定）'});
  assert.equal(limitRate({...s,lon:142.64,lat:42.185}).rate,600);
  assert.equal(limitRate({...s,lon:142.676,lat:42.185}).rate,20);
  assert.equal(limitRate({...s,lon:142.64,lat:41.63}).rate,2000);
});

test('harbour, narrow water, manual turns and steering at 1x',async()=>{
  const {s,t}=await voyage('jp-hario');
  voyageFrame(s,t,{},.25);
  assert.equal(s.appliedRate,5);
  assert.equal(s.rate,2000);
  assert.equal(s.elapsed,1.25);
  assert.equal(limitRate({...s,lon:129.39,lat:32.71}).rate,20);
  const {s:free}=await voyage('ne',2);
  assert.equal(limitRate({...free,pilot:false,helm:10}).rate,20);
  assert.equal(limitRate({...free,pilot:false,helm:0}).rate,2000);
  assert.equal(limitRate({...free,rate:1},25).rate,1);
  assert.equal(limitRate({...free,rate:3000,pilot:false,helm:0}).rate,3000);
  assert.equal(limitRate({...free,rate:3000,pilot:false,helm:1}).rate,20);
  assert.equal(limitRate({...free,rate:3000},149).rate,5);
  assert.equal(limitRate({...free,rate:3000},595).rate,100);
  assert.equal(limitRate({...s,rate:3000}).rate,5);
});

test('traffic is sampled within a long frame and requested speed returns after passage',async()=>{
  const {s,t}=await voyage('fk');
  assert.ok(closestTraffic(s,t,null)>1000);
  voyageFrame(s,t,{},.25);
  assert.ok(s.elapsed<250);
  assert.equal(s.rateReason,'他船に接近');
  assert.ok(s.appliedRate<=600);
  const ratesSeen=new Set();
  for(let i=0;i<90;i++){
    voyageFrame(s,t,{},.1);
    ratesSeen.add(s.appliedRate);
  }
  assert.ok(ratesSeen.has(20));
  assert.ok(ratesSeen.has(2000));
});

test('solid ghost contacts slow play, ghost previews do not',async()=>{
  const {s,t}=await voyage('ne',2);
  s.ghosts=[{lon:s.lon,lat:s.lat,solid:false}];
  voyageFrame(s,t,{},0);
  assert.equal(s.appliedRate,2000);
  s.ghosts[0].solid=true;
  voyageFrame(s,t,{},0);
  assert.equal(s.appliedRate,5);
});

test('all sea packs support high-rate playback with bounded position, time and heading',async()=>{
  for(const region of new Set(routes.map(r=>r.region))){
    const {s,t}=await voyage(routes.find(r=>r.region===region).id);
    for(let i=0;i<4;i++)voyageFrame(s,t,{},.25);
    assert.ok(rates.includes(s.appliedRate),region);
    assert.ok([s.lon,s.lat,s.at,s.heading,s.elapsed,s.speed].every(Number.isFinite),region);
    assert.ok(s.elapsed<=2000+1e-7&&s.at<=s.until,region);
    assert.ok(Math.abs(s.lon)<=180&&Math.abs(s.lat)<=90,region);
  }
});
