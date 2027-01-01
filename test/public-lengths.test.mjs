import assert from 'node:assert/strict';
import test from 'node:test';
import {lengthsPage} from '../build-lengths.mjs';
import {sourceLedger} from '../src/ship-sources.js';
import {winterControls} from '../src/winter-controls.js';
import {fleet,visitCameraStart} from '../src/winter-call.js';
import lengths from '../data/ship-lengths.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};

test('Public lengths page describes precision and estimates without a manifest or source links',()=>{
  const page=lengthsPage('α <sample>');
  assert.match(page,/α &lt;sample&gt;/);
  assert.match(page,/公表諸元/);
  assert.match(page,/推定/);
  assert.match(page,/実航海には使えません/);
  assert.doesNotMatch(page,/<(?:table|tr|li|script)\b|https?:|\dm級|\d隻/i);
  assert.deepEqual([...page.matchAll(/href="([^"]+)"/g)].map(m=>m[1]),['portal.html','./']);
  assert.equal(lengths.visit,undefined);
});

test('Naval sources preserve the full display length and distinguish estimates without identifiable references',()=>{
  assert.ok(Object.keys(lengths.main).length>=43);
  for(const [id,data] of Object.entries(lengths.main)){
    const {name,note,refs}=sourceLedger.vessels[id];
    assert.deepEqual(Object.keys(data).sort(),['length','status']);
    assert.equal(name[0],ships[id].name);
    assert.ok(name[0].includes(' '+data.length+'m級'));
    assert.equal(refs.length,1);
    assert.deepEqual(Object.keys(refs[0]).sort(),['scope','title']);
    assert.match(refs[0].title[0],/^(公表諸元|参考資料|計画値)$/);
    assert.equal(refs[0].scope[0],'全長 '+data.length+' m　'+data.status);
    assert.ok(refs[0].scope[1].includes(data.length+' m'));
    assert.match(note[0],/推定/);
    assert.doesNotMatch(JSON.stringify([data,refs,note,ships[id]]),/https?:|学校|部隊|防衛省|自衛隊|JMSDF|Naval Academy/i);
  }
  assert.ok(Object.values(sourceLedger.vessels).some(v=>v.refs.some(r=>r.url?.startsWith('https:'))));
});

test('Harbour viewpoints list camera numbers only, then identify just the selected type and full length',t=>{
  const nodes=new Map();
  const make=()=>({
    children:[],append(child){this.children.push(child);},appendChild(child){this.append(child);},
    replaceChildren(...children){this.children=children;},setAttribute(){},
    querySelector(selector){if(!nodes.has(selector))nodes.set(selector,make());return nodes.get(selector);}
  });
  const saved={document:globalThis.document,Option:globalThis.Option};
  t.after(()=>{for(const [k,v] of Object.entries(saved))if(v===undefined)delete globalThis[k];else globalThis[k]=v;});
  globalThis.document={createElement:make,body:make()};
  globalThis.Option=class{constructor(text,value){this.text=text;this.value=value;}};
  const sim={visit:{phase:0,auto:true},own:{},epoch:0,time:0};
  const update=winterControls(()=>sim,()=>{});
  for(const english of [false,true]){
    for(const [i,{spec}] of fleet.entries()){
      sim.visit.angle=visitCameraStart+i;
      update(false,english);
      const choices=nodes.get('#vAngle').children.at(-1).children;
      assert.equal(choices.length,fleet.length);
      assert.equal(choices[i].text,(english?'Mooring view ':'停泊視点 ')+(i+1));
      assert.equal(choices[i].value,sim.visit.angle);
      assert.equal(nodes.get('#vBerth span').textContent,english?
        spec.kindEN+' · '+spec.length+' m · Illustrative berth':spec.kind+' '+spec.length+'m級　配置は推定');
    }
  }
});
