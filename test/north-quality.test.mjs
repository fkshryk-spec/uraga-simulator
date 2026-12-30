import test from 'node:test';
import assert from 'node:assert/strict';
import {oceanQuality} from '../src/north-quality.js';
import {northEnglish} from '../src/north-en.js';

function scene(mode){
  const canvas={dataset:{}},sizes=[],shadow={mapSize:{x:1024,set(x,y){this.x=x;this.y=y;}}};
  const renderer={setDrawingBufferSize(w,h,d){sizes.push([w,h,d]);}};
  const camera={updateProjectionMatrix(){}};
  const q=oceanQuality(renderer,canvas,{shadow},camera,mode);
  const draw=(dt=.05,dpr=1)=>q.update(1280,720,dpr,dt);
  return {q,canvas,sizes,shadow,draw,camera};
}

test('Ocean quality changes resize the backing store without replacing the scene or the camera',()=>{
  const {q,draw,sizes,shadow,camera}=scene('high');
  assert.equal(draw(0,3),0);
  assert.deepEqual(sizes.at(-1),[1280,720,1.4]);
  assert.equal(camera.aspect,16/9);
  let count=0;
  shadow.map={dispose(){count++;}};
  q.set('medium');assert.equal(draw(),2);
  assert.equal(count,1);
  assert.equal(shadow.map,null);
  assert.equal(shadow.mapSize.x,512);
  assert.equal(sizes.at(-1)[2],.88);
  q.set('light');
  for(let i=0;i<720;i++)assert.equal(draw(1/60),3);
  assert.equal(sizes.length,3);
  assert.equal(shadow.mapSize.x,256);
  assert.equal(sizes.at(-1)[2],.75);
  q.set('high');assert.equal(draw(),0);
  assert.equal(shadow.mapSize.x,1024);
});

test('Ocean auto uses elapsed frame times with hysteresis, retaining selected fixed levels',()=>{
  const {q,draw,canvas}=scene('auto');
  for(let i=0;i<39;i++)assert.equal(draw(),0);
  assert.equal(draw(),1);
  for(let i=0;i<480;i++)draw(1/60);
  assert.equal(canvas.dataset.detail,'0');
  q.set('medium');
  for(let i=0;i<200;i++)assert.equal(draw(),2);
  for(const [jp,en] of Object.entries({'操船時の画質':'Graphics','自動調整':'Auto','高画質':'High','中画質':'Medium','低画質':'Low'}))
    assert.equal(northEnglish(jp),en);
});
