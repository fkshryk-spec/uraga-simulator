import test from 'node:test';
import {strict as assert} from 'node:assert';
import {gzipSync} from 'node:zlib';

import {plateau,combineRoofs,ranges} from '../src/port-plateau.js';
import * as T from '../vendor/three.module.min.js';
import {portFittings} from '../src/port-fittings.js';
import {nearDocks} from '../src/port-zones.js';

test('Estimated cargo facilities fit dry industrial edges and release their instances',()=>{
  const edge={T,edges:[[0,0,360,0]],ground:()=>2.1,industrial:()=>true,land:(x,z)=>z>0};
  const model=portFittings(edge),stats=model.userData.stats;
  assert.ok(stats.quays&&stats.cranes&&stats.stacks);
  assert.ok(model.children.length<=2);
  for(const m of model.children)assert.ok(m.layers.isEnabled(12));
  model.userData.dispose();assert.equal(model.children.length,0);
  for(const opt of [{industrial:()=>false},{land:()=>false},{ground:()=>45},{contains:()=>false}]){
    const layer=portFittings({...edge,...opt});
    assert.equal(layer.children.length,0);layer.userData.dispose();
  }
  const busy=portFittings({...edge,occupied:()=>true});
  assert.equal(busy.userData.stats.cranes+busy.userData.stats.stacks,0);
  busy.userData.dispose();
});
test('Domestic areas, shared strait charts and open water are distinguished',()=>{
  for(const args of [['west',135.1247,34.2138],['miyako',125.268,24.809],
    ['tsugaru',140.7161,40.8462],['yokohama',139.7035,35.439]]){
    assert.ok(nearDocks(...args));
  }
  assert.equal(nearDocks('singapore',103.777,1.262),nearDocks('singaporeStrait',103.777,1.262));
  assert.equal(nearDocks('west',0,0),false);
});
const xy=[14601,6134];
const num=n=>n<128?[n]:[n%128+128,...num(Math.floor(n/128))];
const bytes=(tag,data)=>[tag*8+2,...num(data.length),...data];
const str=(tag,s)=>bytes(tag,Buffer.from(s));
function fixture(){
  const ring=[9,0,0,26,...num(512),0,0,...num(512),...num(511),0,15];
  const f=[...bytes(2,[0,0]),24,3,...bytes(4,ring)];
  const layer=[...str(1,'PLATEAU_2023_LOD0'),...bytes(2,f),...str(3,'measured_height'),...bytes(4,[32,13]),40,...num(4096),120,2];
  return gzipSync(Buffer.from(bytes(3,layer)));
}
function fakeFetch(t,kind){
  let calls=0;
  t.mock.method(globalThis,'fetch',async(url,{headers,mode,credentials})=>{
    calls++;assert.equal(new URL(url).hostname,'shi-works.com');
    assert.equal(mode,'cors');assert.equal(credentials,'omit');
    if(kind==='reject')throw new Error('Unavailable');
    const [,a,b]=headers.Range.match(/^bytes=(\d+)-(\d+)$/),len=b-a+1;
    assert(len<=320*1024);
    const payload=Buffer.alloc(len);
    if(kind==='ok'||kind==='retry'&&calls>1){
      const data=Buffer.from(ranges,'base64');
      let size;
      for(let k=0;k<data.length;k+=11)if(data.readUInt32LE(k+4)===+a)size=data.readUIntLE(k+8,3);
      const f=fixture(),padding=size-f.length-2;
      f.copy(payload,0,0,10);
      payload[3]|=4;payload.writeUInt16LE(padding,10);
      f.copy(payload,12+padding,10);
    }
    return new Response(payload,{status:kind==='whole'||kind==='retry'&&calls===1?200:206,headers:{
      'Content-Length':String(len),
      'Content-Range':'bytes '+a+'-'+b+'/3134912302',
      ETag:kind==='changed'?'"new"':'"61cbecbb64e86630bec37492fcd007aa-47"'
    }});
  });
  return ()=>calls;
}
test('No coverage and aborted requests never contact the service',async t=>{
  const calls=fakeFetch(t,'reject');
  assert.equal(await plateau(0,0),null);
  assert.equal(await plateau(...xy,AbortSignal.abort()),null);
  assert.equal(calls(),0);
});
for(const kind of ['reject','whole','changed'])test('Fallback on '+kind,async t=>{
  const calls=fakeFetch(t,kind);
  assert.equal(await plateau(...xy),null);
  assert.equal(calls(),kind==='whole'?2:1);
});
test('Partial or unreadable data does not erase the fallback',async t=>{
  const calls=fakeFetch(t,'invalid');
  const got=await plateau(...xy);
  assert.deepEqual(got.coverage,[]);assert.deepEqual(got.outlines,[]);
  assert(got.bytes>0);assert.equal(calls(),1);
});
test('Single measured exterior is projected into a 128-pixel child',async t=>{
  const calls=fakeFetch(t,'ok');
  const got=await plateau(...xy);
  assert.equal(calls(),1);
  assert.equal(got.coverage.length,1);
  assert.equal(got.outlines.length,1);
  const [x,y,u,v]=got.coverage[0],p=got.outlines[0];
  assert.equal(u-x,128);assert.equal(v-y,128);assert.equal(p.height,13);
  assert.deepEqual(Array.from(p),[x,y,x+8,y,x+8,y+8,x,y+8]);
});
test('Single full response is cancelled, then one smaller range succeeds',async t=>{
  const calls=fakeFetch(t,'retry');
  const got=await plateau(...xy);
  assert.equal(calls(),2);assert.equal(got.outlines.length,1);assert.equal(got.bytes,22756);
});
test('Uncovered OSM cells and missing PLATEAU data are retained',()=>{
  const inside=[10,10,20,10,20,20],edge=[128,0,128,64,128,128],outside=[330,59,332,59,332,63];
  const osm=[inside,edge,outside],roof=[1,3,5,3,5,7];
  assert.equal(combineRoofs(osm,null),osm);
  const a=combineRoofs(osm,{outlines:[roof],coverage:[[0,0,128,128]]});
  assert.deepEqual(a,[roof,edge,outside]);assert.equal(roof.plateau,true);
});
