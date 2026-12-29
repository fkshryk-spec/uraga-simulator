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

test('Blender station has pitched roof panels and articulated walls on each side of the administration building',()=>{
  const b=readFileSync(new URL('../assets/polar/syowa.glb',import.meta.url));
  const jsonLength=b.readUInt32LE(12);
  const gltf=JSON.parse(b.toString('utf8',20,20+jsonLength));
  const mesh=gltf.meshes.find(m=>m.name==='Syowa research station');
  const pos=gltf.accessors[mesh.primitives[0].attributes.POSITION];
  const view=gltf.bufferViews[pos.bufferView];
  const offset=28+jsonLength+(view.byteOffset??0)+(pos.byteOffset??0);
  const [,,x,y,w,d,r]=site.objects.find(o=>o[0]==='管理棟');
  const sides=Array.from({length:4},()=>new Set());
  const ridge=[],eaves=[];
  for(let i=0;i<pos.count;i++){
    const k=offset+(view.byteStride??12)*i;
    const east=b.readFloatLE(k)-x,north=-b.readFloatLE(k+8)-y,h=b.readFloatLE(k+4);
    const u=east*Math.cos(r)+north*Math.sin(r),v=north*Math.cos(r)-east*Math.sin(r);
    if(Math.abs(u)>w/2+1||Math.abs(v)>d/2+1)continue;
    // Repeated profiles across the centre and the eaves, clear of roof plant.
    if(Math.abs(u)>w*.3&&Math.abs(u)<w*.46){
      if(Math.abs(v)<.03)ridge.push(h);
      if(Math.abs(v)>d/2+.29&&Math.abs(v)<d/2+.5)eaves.push(h);
    }
    for(const [side,depth] of [[u<0?0:1,Math.abs(u)-w/2],[v<0?2:3,Math.abs(v)-d/2]]){
      if(depth>.02&&depth<.3)sides[side].add(Math.round(depth*100));
    }
  }
  assert.ok(ridge.length>8&&eaves.length>8);
  assert.ok(Math.max(...ridge)>Math.max(...eaves)+.4);
  assert.ok(sides.every(profile=>profile.size>=4));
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
