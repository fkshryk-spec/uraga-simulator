import {test} from 'node:test';
import assert from 'node:assert/strict';
import {marineCameras,nearbyCameras,filterCameras} from '../src/marine-cameras.js';

test('sort nearby sites by distance, retain strait views and leave uncovered seas empty',()=>{
  for(const [lon,lat,place] of [[139.753,35.271,'浦賀港'],[139.672,35.299,'横須賀港・ヴェルニー公園'],
    [136.988,34.581,'伊勢湾海上交通センター(南西)'],[130.96,33.95,'関門海峡海上交通センター'],
    [-74.034,40.691,'ニューヨーク港'],[120.276,22.591,'高雄港・大港橋'],[140.64,41.53,'尻屋埼灯台'],
    [132.998,34.121,'来島海峡・今治港（AIS表示）']]){
    const found=nearbyCameras(lon,lat);
    assert(found.some(c=>c.ja===place),place);
    assert(found.every((c,i)=>c.km<=c.radius&&(!i||found[i-1].km<=c.km)));
  }
  assert.deepEqual(nearbyCameras(0,0),[]);
});
test('catalogue has valid links, distinct video IDs and no key-bearing URLs',()=>{
  const ids=new Set(),locations=new Set();
  for(const cam of marineCameras){
    assert(cam.lon>=-180&&cam.lon<=180&&cam.lat>=-90&&cam.lat<=90&&cam.radius>0);
    assert(cam.en&&cam.ja&&cam.source.length===2&&!locations.has(cam.ja),cam.ja);
    locations.add(cam.ja);
    const url=new URL(cam.url);
    assert.equal(url.protocol,'https:');
    assert(!url.username&&!url.password);
    for(const key of url.searchParams.keys())assert.equal(key,'v');
    if(cam.id){
      assert(!cam.still&&!cam.district&&!cam.unverified);
      assert.match(cam.id,/^[a-zA-Z0-9_-]{11}$/);
      assert(!ids.has(cam.id));ids.add(cam.id);
    }
  }
  assert(ids.size>5);
});
test('MICS snapshot covers all 11 districts, including co-located camera directions',()=>{
  const cams=filterCameras('mics',[],'',false);
  assert.deepEqual(Array.from({length:11},(_,i)=>cams.filter(c=>c.district===i+1).length),[11,8,9,10,6,5,8,6,5,6,5]);
  assert.equal(new Set(cams.map(c=>c.url)).size,79);
  assert.equal(new Set(cams.map(c=>c.lon+','+c.lat)).size,75);
  assert(cams.every(c=>c.url.startsWith('https://camera.mics.kaiho.mlit.go.jp/camstream/')));
});
test('catalogue filters respect region, local results and player availability',()=>{
  const seek=(scope,q,player=false)=>filterCameras(scope,[],q,player);
  assert.equal(seek('jp','パナマ').length,0);
  assert.equal(seek('near','').length,0);
  assert.equal(seek('world','Panama').length,5);
  assert.equal(seek('world','パナマ',true).length,0);
  assert.equal(seek('mics','龍飛崎')[0].ja,'龍飛埼灯台');
  assert(seek('mics','対馬海峡').length>=2);
  assert(seek('all','YOKOHAMA',true).every(c=>c.id));
  assert.equal(seek('mics','',true).length,0);
  assert.equal(seek('all','').length,marineCameras.length);
});