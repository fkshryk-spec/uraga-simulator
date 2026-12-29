import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/ariake-ground.json' with {type:'json'};
import {ariakeSurface} from '../src/ariake-surface.js';

test('有明で道路・緑地・駐車場・広場を区別し、面は閉じた地物だけを使う',()=>{
  const kinds=new Set();
  assert.match(data.credit,/OpenStreetMap contributors.*ODbL/);
  for(const [kind,id,...xy] of data.features){
    kinds.add(kind);
    assert.ok(Number.isSafeInteger(id)&&id>0);
    assert.ok(xy.length>=4&&xy.length%2===0&&xy.every(Number.isFinite));
    if(kind>0){
      assert.ok(xy.length>=8);
      assert.deepEqual(xy.slice(0,2),xy.slice(-2));
    }
    assert.ok(xy.some((x,i)=>i%2===0&&x>=1280&&x<=5376&&xy[i+1]>=-43520&&xy[i+1]<=-39424));
  }
  assert.deepEqual(kinds,new Set([-4,-3,-2,-1,1,2,3,4,5,6]));
});

test('有明から離れた画面では地表画像と植栽を読み込まない',()=>{
  const ground=ariakeSurface({userData:{}});
  assert.equal(ground.update(false,false),false);
  assert.equal(ground.uniforms.ariakeMap.value,null);
  assert.equal(ground.uniforms.ariakeInset.value,null);
  assert.equal(ground.uniforms.ariakeReady.value,0);
  ground.dispose();
});
