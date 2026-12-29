import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import site from '../assets/polar/site.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import {orders} from '../src/orders.js';
import {polarLines,applyStationForecast} from '../src/polar-panel.js';
import {polarSnapshot} from '../src/polar-weather.js';

function model(name){
  const bytes=readFileSync(new URL('../assets/polar/'+name+'.glb',import.meta.url));
  assert.equal(bytes.toString('ascii',0,4),'glTF');
  assert.equal(bytes.readUInt32LE(4),2);
  assert.equal(bytes.readUInt32LE(8),bytes.length);
  const gltf=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.match(gltf.asset.generator,/Blender/);
  assert.ok(!gltf.images);
  assert.ok(gltf.buffers.every(b=>!b.uri));
  return gltf.meshes.map(m=>{
    const attr=m.primitives[0].attributes;
    const p=gltf.accessors[attr.POSITION];
    assert.equal(p.count,gltf.accessors[attr.COLOR_0].count);
    assert.ok(p.count>1000);
    return p.max.map((v,i)=>v-p.min[i]);
  });
}

test('Blender GLBs carry geometry and paint in metres without external image requests',()=>{
  const [ship]=model('icebreaker');
  assert.ok(Math.abs(ship[2]-ships.icebreaker.length)<.1);
  assert.ok(Math.abs(ship[0]-ships.icebreaker.beam)<.1);
  assert.ok(ship[1]>40);
  assert.equal(model('syowa').length,2);
  for(const side of ['ahead','astern'])for(const o of orders(ships.icebreaker)[side]){
    assert.ok(o.en&&o.ja);
  }
});

test('Syowa keeps survey point and footprint records distinct from estimated structures',()=>{
  assert.equal(site.objects.filter(o=>o[1]==='hut').length,82);
  assert.equal(site.objects.filter(o=>o[1]==='tank').length,17);
  assert.equal(site.peaks.length,88);
  assert.ok(site.objects.every(o=>o.slice(2).every(Number.isFinite)&&o[4]>=o[5]&&o[5]>0));
});

test('Only automatic weather at Syowa applies the forecast and preserves independent ice thickness',()=>{
  const weather={preset:'rough',wind:45};
  const s={...polarSnapshot(),leg:1,remaining:1000,ramTotal:20,ramCount:0,ramState:'back',ramProgress:.25,phase:'ramming',thickness:1.82};
  const sim={syowa:s,feed:{weather}};
  applyStationForecast(sim);
  assert.equal(sim.feed.weather,weather);
  s.stationForecast=true;s.remaining=500000;
  applyStationForecast(sim);
  assert.equal(sim.feed.weather,weather);
  s.remaining=1000;applyStationForecast(sim);
  assert.equal(sim.feed.weather.wind,s.weatherNow.windSpeed);
  assert.equal(s.thickness,1.82);
  const text=polarLines(s,true).join(' ');
  for(const re of [/後退/,/推定氷厚/,/保存予報/,/海氷域/,/月平均/,/外観は推定/])assert.match(text,re);
  assert.doesNotMatch(text,/undefined|NaN/);
});
