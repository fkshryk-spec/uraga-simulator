import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {thrusterControls,thrusterCondition} from '../src/berth-panel.js';
import {KNOT} from '../src/units.js';
import {harbours,harbourFacts} from '../src/harbour-directory.js';
import {topsidePaint} from '../src/paint.js';

test('499 GT | the displayed control and availability agree with the fitted actuator',()=>{
  const ja=s=>s,en=(_,s)=>s;
  for(const [id,spec] of Object.entries(ships)){
    const desc=thrusterControls(spec,ja);
    if(id==='coastal499')assert.match(desc,/スラスター.*ジョイスティック横移動/);
    else if(['box499','oil499','cement499'].includes(id))assert.match(desc,/船首スラスター.*左右ボタン/);
    else assert.equal(desc,'',id);
  }
  const sim={own:{speed:0}};
  assert.match(thrusterCondition(sim,ja),/岸壁付近/);
  sim.berthFace={gap:35};
  assert.equal(thrusterCondition(sim,ja),'操作可');
  for(const speed of [4,-4]){
    sim.own.speed=speed*KNOT;
    assert.match(thrusterCondition(sim,ja),/4 kt未満/);
    assert.match(thrusterCondition(sim,en),/below 4 kt/);
  }
  sim.anchor=true;
  assert.match(thrusterCondition(sim,ja),/投錨中/);
});

test('Tokyo Bay | each labelled port opens a sourced card, with no transferred private berth depths',()=>{
  for(const id of ['kurihama','kanaya','yokohama','kawasaki','tokyo','kimitsu','futtsu','tateyama','chiba','yokosuka','kisarazu']){
    const port=harbours.find(p=>p.id===id);
    assert.ok(port,id);
    const {fields,sources}=harbourFacts(port);
    assert.ok(Object.keys(fields).length>0&&sources.length>0,id);
    if(id==='kimitsu'){
      assert.match(fields.berth[0],/専用岸壁.*未確認/);
      assert.equal(fields.depth,undefined);
    }
    if(id==='futtsu')assert.match(fields.berth[0],/公共/);
    if(id==='kanaya')assert.match(fields.berth[0],/フェリー桟橋は対象外/);
  }
});

test('Hulls | dark topsides retain visible chroma while bright liveries are preserved',()=>{
  for(const hex of [0x000000,0x0c1e28,0x182830,0x123d40]){
    const c=topsidePaint(hex);
    const r=c>>16,g=(c>>8)&255,b=c&255;
    assert.ok(.2126*r+.7152*g+.0722*b>85&&b>r);
  }
  assert.equal(topsidePaint(0xe7fafc),0xe7fafc);
  assert.equal(topsidePaint(0x20a7c7),0x20a7c7);
});
