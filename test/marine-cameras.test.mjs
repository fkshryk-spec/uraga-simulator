import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marineCameras,nearbyCameras} from '../src/marine-cameras.js';
test('viewer selects marine cameras by distance and leaves uncovered seas empty',()=>{
  for(const [x,y,name] of [[139.753,35.271,'浦賀港'],[139.672,35.299,'横須賀港・ヴェルニー公園'],
    [136.988,34.581,'伊良湖水道・伊勢湾海上交通センター'],[130.96,33.95,'関門海峡海上交通センター'],
    [-74.034,40.691,'ニューヨーク港']]){
    const found=nearbyCameras(x,y);
    assert.equal(found[0].ja,name);
    assert.ok(found.every((c,i)=>c.km<=c.radius&&(!i||found[i-1].km<=c.km)));
  }
  assert.deepEqual(nearbyCameras(120.276,22.591),[]);
});
test('marine catalogue is keyless and allows only municipal video IDs for playback',()=>{
  const ids=new Set();
  for(const cam of marineCameras){
    const url=new URL(cam.url);
    assert.equal(url.protocol,'https:');
    assert.equal(url.search,'');
    assert(cam.en&&cam.ja&&cam.source.length===2);
    if(cam.id){
      assert.equal(url.hostname,'www.city.yokosuka.kanagawa.jp');
      assert.match(cam.id,/^[a-zA-Z0-9_-]{11}$/);
      assert(!ids.has(cam.id));ids.add(cam.id);
    }
  }
  assert.ok(ids.size>=5);
});
