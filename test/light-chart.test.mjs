import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,PerspectiveCamera} from '../vendor/three.module.min.js';
import survey from '../data/light-survey.json' with {type:'json'};
import {aidVisible,towerPaint,towerDimensions} from '../src/aid-profile.js';
import {chartLight,lightDetails,lightLabels,chartPick,markName} from '../src/light-chart.js';
import {fogPattern,fogSound} from '../src/fog-signals.js';
import {signalAt} from '../src/mark-signals.js';

const hook=registerHooks({resolve(specifier,context,next){
  if(specifier==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(specifier,context);
}});
const {addMarks}=await import('../src/marks.js');
hook.deregister();
test('Chart labels and picked aids use the same English names at the southern Uraga entrance',()=>{
  for(const [name,en] of [['海獺島灯台','Ashika Shima Lighthouse'],['浦賀水道航路第1号灯浮標','Uraga Channel Light Buoy 1']]){
    assert.equal(markName({name},true),en);
    assert.equal(markName({name},false),name);
  }
});
const nabe=survey.west.find(m=>m.source==='NGA · M 5533');
test('lamp sectors and alternation use simulated seconds even at 1000×',()=>{
  assert.equal(chartLight(nabe),'Al RG 16s');
  assert.equal(signalAt(nabe.light,1,0),'red');
  assert.equal(signalAt(nabe.light,1+1000,0),'green');
  assert.equal(signalAt(nabe.light,1+2000,0),'red');
  assert.equal(signalAt(nabe.light,1,180),null);
  assert.equal(chartLight({light:{intervals:[[0,.4],[1,1.4],[2,2.4]],period:8,tint:'red'}}),'Fl(3) R 8s');
  assert.equal(chartLight({light:{intervals:[[0,6]],period:8,tint:'white'}}),'Oc W 8s');
  assert.equal(chartLight({unverifiedLight:true}),'灯質未確認');
  assert.equal(Object.fromEntries(lightDetails(nabe))['出典'],'NGA · M 5533');
});
test('light symbol and caption share local projected coordinates and re-render resets picking',()=>{
  const ink=[],canvas={};
  const ctx={canvas,save(){},restore(){},measureText(t){return {width:t.length*6}},
    beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},fillText(...args){ink.push(args)}};
  const a={...nabe,x:160,z:100};
  const draw=arr=>lightLabels(ctx,arr,500,380,.2,m=>m.x,m=>m.z,false,true);
  draw([a]);
  assert.match(ink[0][0],/鍋島灯台.*Al RG 16s/);
  assert.equal(chartPick(canvas,160,100),a);
  assert.equal(chartPick(canvas,ink[0][1],ink[0][2]),a);
  draw([]);
  assert.equal(chartPick(canvas,160,100),undefined);
});
test('listed structure height is separate from elevation of the focal plane',()=>{
  const d=towerDimensions({towerHeight:21,focusHeight:285});
  assert.equal(d.lightY,285);
  assert.ok(Math.abs(d.scale*14.81-21)<.01);
  const paint=towerPaint({tower:'White octagonal tower, red bands; 36.'});
  assert.equal(paint.n,8);
  assert.ok(paint.band&&paint.base!==paint.accent);
});
test('island renders a distant light only, a close tower, and no glow beyond nominal or weather visibility',()=>{
  const scene=new Scene(),camera=new PerspectiveCamera();
  const island=survey.iwoto.find(m=>m.type==='lighthouse'&&m.light.rangeNm>=7&&!m.light.arc);
  const x=450,z=-820,t=Number(island.light.intervals[0][0])+.01;
  addMarks(scene,null,[{...island,x,z}]);
  const mesh=scene.userData.aidModels[0].mesh,point=scene.getObjectByName('Lighthouse signals');
  const place=(d,epoch='2026-12-27T21:00:00+09:00')=>{
    camera.position.set(x,10,z+d);
    scene.userData.updateLights(t,camera,Date.parse(epoch));
  };
  place(9000);
  assert.ok(point.visible&&!mesh.visible);
  assert.equal(point.geometry.getAttribute('position').getX(0),x);
  place(500);
  assert.ok(mesh.visible&&point.visible);
  place(island.light.rangeNm*1852+1);
  assert.ok(!mesh.visible&&!point.visible);
  place(500,'2026-12-27T12:00:00+09:00');
  assert.ok(mesh.visible&&!point.visible);
  assert.equal(aidVisible(island.light,500,400),false);
});
test('fog signal timing, silence, range, visibility and manual-only exclusions',()=>{
  const p=fogPattern('Horn: Mo(U) 30s.');
  assert.equal(p.pulses.length,3);
  assert.ok(p.estimated);
  const fog='Horn: 1 bl ev 30s (3s bl)';
  assert.deepEqual(fogPattern(fog).pulses,[[0,3]]);
  const ship={x:10,z:10},m={x:25,z:20,fog},list=[m];
  assert.ok(fogSound(list,ship,1,500,45));
  assert.equal(fogSound(list,ship,1,10000,0),null);
  assert.equal(fogSound(list,ship,3,500,45),null);
  assert.equal(fogSound(list,{x:5000,z:10},1,500,45),null);
  assert.equal(fogSound([{...m,fogOnRequest:true}],ship,1,500,45),null);
  assert.equal(fogPattern('unconfirmed signal'),null);
});
test('US ports contain USCG light list records with provenance, pulses and ranges',()=>{
  for(const id of ['newyork','houston','neworleans','seattle','losangeles','longbeach','sanfrancisco','miami']){
    const records=survey[id].filter(m=>m.source?.startsWith('USCG'));
    assert.ok(records.length>0,id);
    for(const m of records){
      assert.match(m.source,/LLNR/);
      assert.ok(m.light.period>0&&m.light.rangeNm>0&&m.light.intervals.length,m.name);
      assert.ok(m.light.intervals.every(([a,b])=>a>=0&&b>a&&b<=m.light.period+.01),m.name);
    }
  }
});
