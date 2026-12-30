import test from 'node:test';
import assert from 'node:assert/strict';
import {nearestJMA,hokkaidoSea,decodePoint,packText,loadJMA} from '../src/hokkaido-weather.js';
import {routes} from '../src/north-routes.js';
import {initial,chart,sampleState,embark} from '../src/north-voyage.js';

const voyage=(id,leg=0,season='drift',weather='estimate')=>{
 const track=chart(routes.find(r=>r.id===id));
 return embark({...initial(track),season,weather,start:leg},track);
};
test('February drift scenario distinguishes Abashiri, Kushiro and Otaru',()=>{
 const ice=(...args)=>sampleState(voyage(...args)).w.pack;
 const a=ice('jp-ice'),b=ice('jp-hidaka',3);
 assert.ok(a.conc>b.conc&&a.size>b.size&&b.conc>0);
 assert.notEqual(a.driftDir,b.driftDir);assert.ok(a.driftKt>0);
 assert.match(packText(b),/漂着例.*推定/);
 assert.equal(ice('jp-hokkaido'),undefined);
 assert.equal(ice('jp-ice',0,'july'),undefined);
 assert.equal(ice('jp-hidaka',3,'winter'),undefined);
 assert.equal(sampleState(voyage('jp-ice')).ice,null);
});
test('coastal AMeDAS normal visibility and hourly weather stay local, fresh and separate from prescribed weather',()=>{
 const s=voyage('jp-hokkaido',1,'today','live'),station=nearestJMA(s);
 assert.equal(station.id,16091);
 const p=decodePoint(station,{'20261230120000':{weather:[10,0]},'20261230121000':{visibility:[780,0],temp:[-4,0]}},'20261230121000',s.epoch);
 assert.equal(p.sky,'雪');assert.equal(p.atText,'12:10');
 assert.ok(!decodePoint(station,{'20261230121000':{visibility:[780,1]}},'20261230121000',s.epoch));
 const w=sampleState(s,{jma:p}).w;
 assert.equal(w.visibility,780);assert.equal(w.kind,'降雪');assert.equal(w.temp,-4);assert.ok(w.fogAlert);
 assert.match(w.visibilityText,/気象庁 小樽 12:10 JST.*海上は推定/);
 for(const overrides of [{lon:144.3},{epoch:s.epoch+40*60000},{season:'drift'},{weather:'manual',phenomenon:'晴れ'}]){
   assert.notEqual(sampleState({...s,...overrides},{jma:p}).w.visibility,780);
 }
 const fog=sampleState({...s,weather:'manual',phenomenon:'霧'},{jma:p}).w;
 assert.equal(fog.visibility,380);assert.ok(fog.fogAlert);
});
test('automatic offshore visibility never overwrites a valid model forecast',()=>{
 const s=voyage('jp-hidaka',3,'july');let found=false;
 for(let i=0;i<120;i++){
   s.epoch+=36e5;
   const w={visibilityModel:true,visibility:15800};
   hokkaidoSea(s,w);assert.equal(w.visibility,15800);
   found||=sampleState(s).w.fogAlert;
 }
 assert.ok(found);
});
test('AMeDAS requires a nearby Hokkaido station and live present-day request',async()=>{
 const s=voyage('jp-hidaka',4,'today','live');
 assert.equal(nearestJMA(s).id,19432);
 assert.equal(nearestJMA({...s,region:'ak'}),null);
 assert.equal(nearestJMA({...s,lat:41.4}),null);
 for(const opts of [{lat:35},{weather:'manual'},{season:'drift'},{epoch:0}]){
   assert.equal(await loadJMA({...s,...opts}),null);
 }
});
