import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Vector3} from '../vendor/three.module.min.js';
import {ariakeWaterfront} from '../src/ariake.js';
import {parkingRows,parkedCars} from '../src/ariake-yard.js';

test('東側と南側の駐車区画を分けて幹線道路に重ねない',()=>{
  let east=0,south=0;
  parkingRows((x,z,count)=>{
    assert.ok(Number.isSafeInteger(count)&&count>0);
    assert.ok(x>180||x+count*3.2<130);
    if(z<570)east+=count;
    if(z>600)south+=count;
  });
  assert.ok(east>south&&south>0);
  const snapshot=()=>{
    const result=[];
    parkedCars((x,z,c)=>result.push([x,z,c]));
    return result;
  };
  assert.deepEqual(snapshot(),snapshot());
  assert.ok(snapshot().every(([x,z])=>z<570?x>180:x<130));
});

test('会場の土台・駐車場は中央の幹線道路と東側の岸壁を覆わない',()=>{
  const scene=new Scene();
  const camera={position:new Vector3(4090,260,-42050)};
  const draw=ariakeWaterfront(scene);
  draw(camera,{},150,0,true);
  const block=scene.getObjectByName('展示棟前広場');
  const buffer=block.instanceMatrix.array;
  for(let i=0;i<block.count;i++){
    const k=i*16,x=buffer[k+12],w=buffer[k],d=buffer[k+10];
    // Between the halls the divided road runs at x=142/161. At the
    // northern end it curves away to x=220 past the plaza access road.
    if(w>9&&d>8){
      const side=buffer[k+14]+d/2 < -65 ? 202 : 132;
      assert.ok(x-w/2>225||x+w/2<side);
    }
  }
  const c=scene.getObjectByName('ゆりかもめ');
  const last=c.instanceMatrix.array.slice();
  draw(camera,{},161,0,true);
  assert.notDeepEqual(c.instanceMatrix.array,last);
  assert.ok(scene.getObjectByName('東展示棟・構内道路と護岸の植栽')?.count>0);
});
