import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,PerspectiveCamera,Matrix4} from '../vendor/three.module.min.js';
import {bayLandmarks} from '../src/bay-landmarks.js';
import {bayBridges,bayIcons,bayQuays,bayStacks} from '../src/bay-landmarks-data.js';
import {newBayAids,bayMarks} from '../src/bay-aids.js';
import {chartLight} from '../src/light-chart.js';
import {signalAt} from '../src/mark-signals.js';
import {project} from '../src/coordinates.js';
import {makeCoast} from '../src/simulation.js';
import geo from '../data/coast.json' with {type:'json'};
const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(specifier,context);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();
const coast=makeCoast(geo);

test('Tokyo Bay scenery is streamed only for the appropriate sea and at the current tide',()=>{
  const scene=new Scene(),draw=bayLandmarks(scene),sim={coast};
  const camera={position:project(139.67,35.45)};
  const stats=scene.userData.bayScenery;
  draw({...sim,cover:true},camera,1,0,false);
  assert.equal(stats.sites,0);
  draw(sim,camera,1,1.25,false);
  assert.ok(stats.sites>0&&stats.sites<bayIcons.length+bayQuays.length);
  const root=scene.getObjectByName('東京湾・沿岸の目印');
  assert.equal(root.position.y,-1.25);
  const bridge=scene.getObjectByName('横浜ベイブリッジ');
  assert.equal(bridge.userData.lamps.visible,false);
  draw(sim,camera,0,-.8,false);
  assert.equal(bridge.userData.lamps.visible,true);
  assert.equal(root.position.y,.8);
  draw(sim,camera,0,0,true);
  assert.equal(root.visible,false);
  let released=0;
  bridge.children[0].geometry.addEventListener('dispose',()=>released++);
  draw({...sim,west:{geography:{mode:'bay'}}},{position:project(140.09,35.59)},1,0,false);
  assert.equal(released,1);
  assert.ok(scene.getObjectByName('千葉ポートタワー'));
  draw({...sim,west:{geography:{mode:'west'}}},camera,1,0,false);
  assert.equal(stats.sites,0);assert.equal(root.children.length,0);
});

test('every quay has land-backed fittings and all landmark instances have finite placements',()=>{
  const scene=new Scene(),draw=bayLandmarks(scene),mat=new Matrix4();
  const root=scene.getObjectByName('東京湾・沿岸の目印');
  const stacks=bayStacks.map(([name,lon,lat])=>[name,'stack',lon,lat]);
  for(const [name,kind,lon,lat] of [...bayQuays,...bayBridges,...bayIcons,...stacks]){
    const position=project(lon,lat);
    draw({coast},{position},1,0,false);
    const site=root.children.find(s=>s.name===name&&s.position.x===position.x&&s.position.z===position.z);
    assert.ok(site,name);assert.ok(site.children.some(m=>m.isInstancedMesh&&m.count>0),name);
    if(kind==='box')assert.ok(site.children[0].count>75,name);
    for(const obj of site.children)if(obj.isInstancedMesh){
      for(let i=0;i<obj.count;i++){
        obj.getMatrixAt(i,mat);
        assert.ok(mat.elements.every(Number.isFinite)&&mat.determinant()>0,name);
      }
    }
  }
  draw({coast:{inland:()=>false}},{position:project(139.768,35.602)},0,0,false,true);
  assert.equal(scene.getObjectByName('大井・南').children.length,0);
});

test('Tokyo Bay light records carry the source, chart label and a valid rhythm',()=>{
  const unique=new Set();
  for(const m of newBayAids){
    const key=m.lon+','+m.lat;
    assert.ok(!unique.has(key));unique.add(key);
    assert.ok(m.name&&m.source);
    assert.deepEqual({x:m.x,z:m.z},project(m.lon,m.lat));
    if(m.type==='virtual'){
      assert.equal(m.en,'V/TOKYO-WEST-NO6');
      assert.equal(m.ais,m.en);
      assert.equal(m.ais.at(-1),'6'); // minimap ID
      assert.equal(m.light,undefined);
      continue;
    }
    assert.equal(chartLight(m),m.source.includes('OpenStreetMap')?'灯質未確認':m.light.character);
    assert.ok(m.light.rangeNm>0&&m.focusHeight>0);
    for(const [start,end] of m.light.intervals)assert.ok(start>=0&&start<end&&end<=m.light.period,m.name);
  }
  assert.equal(newBayAids.filter(m=>m.type==='leading').length,8);
  assert.equal(newBayAids.filter(m=>m.type==='virtual').length,1);
  assert.equal(newBayAids.filter(m=>m.name.startsWith('東京西航路')).length,8);
  const scene=new Scene();
  addMarks(scene,null);
  const cloud=scene.children.find(m=>m.isPoints);
  const positions=cloud.geometry.getAttribute('position');
  assert.equal(positions.count,bayMarks.filter(m=>m.type!=='virtual').length);
  const camera=new PerspectiveCamera();
  camera.position.set(...[positions.getX(0),16,positions.getZ(0)+160]);
  scene.userData.updateLights(0,camera,Date.parse('2026-12-25T21:00:00+09:00'));
  assert.ok(cloud.visible);
  scene.userData.updateLights(0,camera,Date.parse('2026-12-25T12:00:00+09:00'));
  assert.equal(cloud.visible,false);
});

test('Gate Bridge sectors, paired leading lights, directional lights and fixed/flashing ranges',()=>{
  const light=name=>newBayAids.find(m=>m.name===name).light;
  for(const [letter,tint] of [['C','white'],['L','green'],['R','red']]){
    const a=light('東京ゲートブリッジ橋梁灯 '+letter+'1'),b=light('東京ゲートブリッジ橋梁灯 '+letter+'2');
    assert.equal(signalAt(a,1.99,330),tint);
    assert.equal(signalAt(a,2,330),null);
    assert.equal(signalAt(a,4,130),null);
    assert.equal(signalAt(b,4,130),tint);
  }
  const south=light('南本牧指向灯');
  assert.deepEqual([40,43,45,48,49].map(a=>signalAt(south,0,a)),[null,'red','white','green',null]);
  assert.equal(signalAt(south,0,43,0,7.5),null);
  assert.equal(signalAt(south,0,45,0,7.5),'white');
  for(const k of ['前灯','後灯'])assert.equal(signalAt(light('本牧ふ頭導灯（'+k+'）'),.6,268),'orange');
  assert.equal(signalAt(light('富津港灯台'),2,0,0,.5),'green');
  assert.equal(signalAt(light('富津港灯台'),2,0,0,2),null);
});

