import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import {civilFixes} from '../src/civil-adsb.js';
import {startFlights,flightPositions} from '../src/air-traffic.js';
import {airportAxes} from '../src/airport-axes.js';
import {addHaneda} from '../src/haneda.js';
import {voyageProjection} from '../src/offshore.js';
import {KNOT} from '../src/units.js';
import {attitude,aircraftScene} from '../src/air-scene.js';

const origin=()=>({own:project(139.798,35.582),time:0});
const offline=async()=>{throw Error('no traffic');};
const fix={type:'adsb_icao',lat:35.552,lon:139.799,alt_baro:8500,gs:285,track:12,true_heading:13,
  seen_pos:3,flight:'JAL9999 ',t:'B789',baro_rate:-500,hex:'ignored',r:'ignored'};
test('民間定期便・機種両方の一致が必要。地上、未知、古い位置、軍用フラグ、登録番号を除外',()=>{
  const variants=[{t:'unknown'},{type:'mlat'},{flight:'UNKNOWN'},{dbFlags:1},{alt_baro:'ground'},{track:NaN},{seen_pos:100}];
  const a=civilFixes({ac:[fix,...variants.map(d=>({...fix,...d}))]});
  assert.equal(a.length,1);
  assert.deepEqual(a[0],{lat:fix.lat,lon:fix.lon,feet:8500,track:12,heading:13,knots:285,code:'B789',type:'wide',fpm:-500});
});
test('東京湾外は1出航1回、実測値の換算、経過時間による補外と切替、巻き戻しで再照会なし',async()=>{
  const sim={own:project(135.25,34.44),time:0};
  const osaka={...fix,lon:135.26,lat:34.45};
  let count=0;
  const request=async(url,opt)=>{
    count++;
    assert.equal(url,'https://api.adsb.lol/v2/point/34.44/135.25/45');
    assert.equal(opt.credentials,'omit');assert.equal(opt.headers,undefined);
    return {ok:true,json:async()=>({ac:[osaka]})};
  };
  const first=startFlights(sim,request);
  assert.equal(sim.airSource,'pending');
  assert.equal(startFlights(sim,request),first);
  assert.equal(await first,'adsb');
  const p=flightPositions(sim)[0];
  assert.equal(p.speed,285*KNOT);assert.equal(p.y,8500*.3048);assert.equal(p.heading,13*Math.PI/180);
  assert.equal(p.x,project(osaka.lon,osaka.lat).x);
  sim.time=8;const q=flightPositions(sim)[0];assert.ok(q.y<p.y&&q.x>p.x);
  sim.time=210;flightPositions(sim);assert.equal(sim.airSource,'sample');
  sim.time=0;assert.deepEqual(flightPositions(sim)[0],p);assert.equal(count,1);
  assert.equal(Object.keys(sim).includes('flights'),false);
  assert.ok(!JSON.stringify(sim.flights).includes('JAL9999'));
});
test('羽田・成田・湾岸空港の離着陸列。通信失敗時と空データは架空機を表示',async()=>{
  for(const [lon,lat] of [[139.798,35.582],[140.364,35.761],[135.25,34.44],[103.84,1.2]]){
    const sim={own:project(lon,lat),time:0};
    await startFlights(sim,offline);
    assert.equal(sim.airSource,'sample');
    const p=flightPositions(sim);
    assert.ok(p.filter(f=>f.climb<0).length>=2);
    assert.ok(p.filter(f=>f.climb>0).length>=1);
    for(const f of p)assert.ok([f.x,f.z,f.heading,f.turn,f.y,f.speed,f.climb].every(Number.isFinite));
    sim.time=2;assert.notDeepEqual(p,flightPositions(sim));
  }
  const sim=origin();
  await startFlights(sim,async()=>({ok:true,json:async()=>({ac:[]})}));
  assert.equal(sim.airSource,'sample');
  assert.ok(sim.flights.some(f=>f.turn!==0));
  assert.ok(sim.flights.some(f=>Math.hypot(f.x-sim.own.x,f.z-sim.own.z)<3000));
});
test('羽田4本の長さ、管制塔・滑走路の3D生成と灯火の昼夜切替',()=>{
  assert.deepEqual(airportAxes.filter(a=>a[0]==='RJTT').map(a=>a[6]).sort(),[2500,2500,3000,3360]);
  const group=new T.Group(),update=addHaneda(T,group,project);
  const lights=group.getObjectByName('Runway and approach lights');
  assert.equal(lights.visible,false);
  update(0);assert.ok(lights.visible);
  assert.ok(lights.geometry.getAttribute('position').count>400);
  assert.ok(group.getObjectByName('Haneda runways and terminals').count>300);
  update(1);assert.equal(lights.visible,false);
});
test('外洋コースは航海座標を使い、移動後も再取得なしで近傍を描画',async()=>{
  const {local}=voyageProjection('izuRun');
  const sim={own:local(139.835,35.53),time:0,west:{route:{chart:{toLocal:local}}}};
  let count=0;
  await startFlights(sim,async()=>{count++;return offline();});
  assert.ok(sim.flights.some(f=>Math.hypot(f.x-sim.own.x,f.z-sim.own.z)<5000));
  sim.own=local(141.18,29.2);sim.time=50000;
  const moved=flightPositions(sim);
  assert.ok(moved.length>0&&moved.every(f=>Math.hypot(f.x-sim.own.x,f.z-sim.own.z)<25000));
  assert.equal(count,1);
});
test('進入と上昇を区別し、脚・フラップ・ロールを3D機体に反映',async()=>{
  const sim=origin();
  await startFlights(sim,offline);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1.6,.4,30000);
  const draw=aircraftScene(T,scene,{addEventListener(){},getBoundingClientRect:()=>({width:1550,height:960})});
  for(const inbound of [true,false]){
    const f=sim.flights.find(f=>inbound?f.climb<0&&f.y<200:f.turn>0&&f.y>150);
    assert.ok(f);
    const a=attitude(f);
    assert.equal(a.gear,inbound);
    assert.ok(a.flaps);
    if(!inbound)assert.ok(a.roll<0);
    camera.position.set(f.x,f.y+5,f.z+50);camera.lookAt(f.x,f.y,f.z);camera.updateMatrixWorld();
    draw(sim,camera,1,30000,false);
    const plane=scene.children.find(o=>o.visible&&o.position.distanceTo(f)<.1);
    assert.ok(plane);
    assert.equal(plane.getObjectByName('gear').visible,a.gear);
    assert.equal(plane.rotation.z,a.roll);
    assert.ok(plane.getObjectByName('flap1').rotation.x>0);
  }
});

