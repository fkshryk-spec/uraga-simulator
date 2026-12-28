import test from 'node:test';
import assert from 'node:assert/strict';
import {collectAir} from '../scripts/collect-air.mjs';
import {project} from '../src/coordinates.js';
import {startFlights,flightPositions,airStatus} from '../src/air-traffic.js';
import {tokyoSource,refreshMs,readTokyoFeed,odbl} from '../src/tokyo-air.js';
import {hanedaConfig,matchHaneda,followHaneda} from '../src/haneda-traffic.js';
import {KNOT} from '../src/units.js';

const stamp=Date.UTC(2026,0,2,3);
const fresh={type:'adsb_icao',lat:35.52071,lon:139.86555,alt_baro:20500,gs:320,track:90,true_heading:93,
  seen_pos:2,flight:'ANA9000 ',t:'B789',baro_rate:0,hex:'ignored',r:'ignored'};
const practice=(wind,hour=12)=>({own:project(139.8,35.54),time:0,epoch:stamp+(hour-12)*3600000,feed:{weather:{from:wind}}});
const ja=s=>s,missing=async()=>{throw Error('unavailable')};
const snapshot=(rows=[fresh])=>collectAir({clock:()=>stamp,request:async url=>{
  assert.equal(url,'https://api.adsb.lol/v2/point/35.47/139.89/45');
  return Response.json({ac:rows,now:stamp/1000});
}});
test('東京湾配信は民間機だけを匿名化。軍用、未知運航者、地上、範囲外、古い位置を除外',async()=>{
  const rows=[fresh,...[{dbFlags:1},{t:'ZZ99'},{flight:'ZZZ111'},{alt_baro:'ground'},{lat:37},{seen_pos:30}].map(f=>({...fresh,...f}))];
  const {summary,result}=await snapshot(rows);
  assert.equal(summary.received,7);assert.equal(summary.admitted,1);
  assert.equal(result.license,odbl);
  assert.equal(result.civil[0].lon,139.866);
  assert.doesNotMatch(JSON.stringify(result),/ANA9000|ignored|flight|hex/);
  assert.equal(readTokyoFeed(result,stamp+1200000),null);
  assert.equal(readTokyoFeed({...result,observedAt:stamp+65000},stamp),null);
  assert.equal(readTokyoFeed({...result,license:''},stamp),null);
  assert.equal((await snapshot([])).result.status,'empty');
});
test('10分枠の重複照会を避け、429ではRetry-Afterを守る',async()=>{
  let calls=0;
  const request=async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'3600'}})};
  const {result}=await collectAir({clock:()=>stamp,request});
  assert.equal(result.status,'unavailable');
  assert.equal(result.retryAt,stamp+3600000);
  for(const s of [0,3400])assert.equal(await collectAir({previous:result,clock:()=>stamp+s*1000,request}),null);
  assert.equal(await collectAir({previous:(await snapshot()).result,clock:()=>stamp+1000,request}),null);
  assert.equal(calls,1);
});
test('東京湾は共有JSONの実経過時間から補外。1000倍・リプレイに影響されず失敗時に自動切替',async()=>{
  const {result}=await snapshot();
  let now=stamp+300000,calls=0;
  const sim=practice(0);
  const request=async(url,opts)=>{
    assert.ok(url.startsWith(tokyoSource+'?slot='));
    assert.equal(opts.credentials,'omit');
    return ++calls===1?Response.json(result):missing();
  };
  assert.equal(await startFlights(sim,request,()=>now),'adsb');
  const p=flightPositions(sim)[0];
  assert.equal(p.x,project(139.866,35.521).x+302*320*KNOT);
  assert.equal(airStatus(sim,ja),'航空機は5分前の実データから推算');
  sim.time+=90000;assert.equal(flightPositions(sim)[0].x,p.x);
  now+=60000;assert.equal(airStatus(sim,ja),'航空機は6分前の実データから推算');
  assert.equal(calls,1);
  now=stamp+refreshMs;
  flightPositions(sim);flightPositions(sim);
  await startFlights(sim);
  assert.equal(calls,2);
  assert.match(airStatus(sim,ja),/架空航空機/);
  assert.ok(sim.flights.some(f=>f.runway));
  assert.ok(!JSON.stringify(sim).includes('B789'));
});
test('羽田は風向・時間帯で滑走路を選び、離陸時は加速上昇、進入時は減速降下、旋回時は内傾',async()=>{
  for(const [from,h,arrivals,departures] of [[0,12,['34L','34R'],['05','34R']],[180,12,['22','23'],['16L','16R']],
      [180,16,['16L','16R'],['16L','22']],[0,0,['34R'],['05','34R']],[180,1,['23'],['16L']]]){
    const sim=practice(from,h);await startFlights(sim,missing);
    const rows=sim.flights.filter(f=>f.runway);
    const runways=sign=>[...new Set(rows.filter(f=>Math.sign(f.climb)===sign).map(f=>f.runway))].sort();
    assert.deepEqual(runways(-1),arrivals);assert.deepEqual(runways(1),departures);
    const moved=flightPositions({...sim});assert.deepEqual(moved,[]);
    sim.time=2;
    const after=flightPositions(sim);
    for(const sign of [-1,1]){
      const first=rows.find(f=>Math.sign(f.climb)===sign&&f.y<800),next=after.find(f=>f.runway===first.runway&&Math.sign(f.climb)===sign&&f.y<800);
      assert.ok(sign*(next.speed-first.speed)>0&&sign*(next.y-first.y)>0);
    }
    assert.ok(rows.some(f=>Math.abs(f.turn)>.0001));
  }
  assert.equal(hanedaConfig(180,stamp+4*3600000,3000),'S-peak-low');
});
test('実機が羽田標準経路の近くなら補正し、逆方向・高度差のある通過機は吸い寄せない',()=>{
  const a={outbound:false,sign:-1,samples:[{x:0,z:0,d:0},{x:0,z:12000,d:12000}],
    start:{x:0,z:0},ux:0,uz:-1,elev:10,extent:12000,runway:'34L'};
  const f={x:120,z:9000,y:500,speed:80,track:0,heading:0,climb:-3,type:'wide',code:'B789'};
  assert.equal(matchHaneda([a],{...f,track:Math.PI}),null);
  assert.equal(matchHaneda([a],{...f,y:6000}),null);
  f.haneda=matchHaneda([a],f);
  assert.equal(f.haneda.a,a);
  assert.equal(followHaneda(f,0).x,120);
  const p=followHaneda(f,55);
  assert.equal(p.x,0);assert.ok(p.z<f.z&&p.y<f.y&&p.speed<f.speed);
});
