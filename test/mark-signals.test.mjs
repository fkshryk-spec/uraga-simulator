import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,PerspectiveCamera} from '../vendor/three.module.min.js';
import marks from '../data/marks.json' with {type:'json'};
import {signalAt,topmark} from '../src/mark-signals.js';
import {westernMarks} from '../src/west-marks.js';
const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(specifier,context);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();

test('Tokyo Bay uses physical signals and leaves the three virtual AIS positions unlit',()=>{
  const targets=marks.filter(m=>m.type!=='virtual');
  assert.equal(targets.length,26);
  assert.equal(marks.filter(m=>m.type==='virtual'&&!m.light).length,3);
  for(const m of targets){
    assert.ok(m.light.period>0&&m.light.rangeNm>0,m.name);
    if(m.type!=='lighthouse')assert.equal(topmark(m.color),{striped:'sphere',green:'cylinder',red:'cone'}[m.color]);
  }
  assert.deepEqual(marks.filter(m=>m.light?.estimated).map(m=>m.name),
    ['浦賀水道航路中央第6号灯浮標','浦賀水道航路第7号灯浮標','浦賀水道航路第8号灯浮標']);
});
test('Uraga central, lateral, Nakanose pile and temporary light phases',()=>{
  const phase=(i,...times)=>times.map(t=>signalAt(marks[i].light,t,0));
  assert.equal(marks[4].light.rangeNm,8);
  assert.deepEqual(phase(4,0,1.99,2,3.99,4),['white','white',null,null,'white']);
  assert.deepEqual(phase(10,0,.5,1.5,3,6),['green',null,'green',null,'green']);
  assert.deepEqual(phase(11,0,.5,1.5,3),['red',null,null,'red']);
  assert.deepEqual(phase(18,0,.5,1.5,3,6),['red',null,'red',null,'red']);
  assert.equal(signalAt(marks[0].light,0,80),null);
  assert.equal(signalAt(marks[2].light,0,240,Date.parse('2026-12-25')),'white');
  assert.equal(signalAt(marks[2].light,0,240,Date.parse('2026-11-25')),'red');
});
test('Physical lanterns attach to 3D instances, turn off by day and keep floating lights at water level',()=>{
  const camera=new PerspectiveCamera();
  for(const inventory of [marks,westernMarks]){
    const scene=new Scene();addMarks(scene,null,inventory);
    const points=scene.children.find(c=>c.isPoints);
    const a=points.geometry.getAttribute('position');
    const n=inventory.filter(m=>m.type!=='virtual').length;
    assert.ok(n>0);assert.equal(a.count,n);
    camera.position.set(a.getX(0),12,a.getZ(0)+20);
    const y=Array.from({length:n},(_,i)=>a.getY(i));
    scene.userData.tideOffset=1.3;
    scene.userData.updateLights(0,camera,Date.parse('2026-12-25T12:00:00+09:00'));
    assert.equal(points.visible,false);
    assert.equal(y.filter((v,i)=>a.getY(i)===v).length,inventory.filter(m=>m.type==='buoy').length);
    scene.userData.updateLights(0,camera,Date.parse('2026-12-25T21:00:00+09:00'));
    assert.equal(points.visible,true);
  }
});
