import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {loadLand,northLand,landMeshHeight,landElevation,isLand} from '../src/north-land.js';

const read=id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64');

test('Coastal display retains steep detail cells without inventing new ground or altering heights',async()=>{
  // Comparisons with the stored DEM, not the true summit heights. These
  // points previously rendered at about 129, 111, 129 and 95 metres.
  for(const [id,lon,lat,x,y,expected,min] of [
    ['jp',130.28,33.73,130.225,33.65,175.5625,155],
    ['uk',-4.620304,53.317,-4.675,53.3125,169,164],
    ['is',-20.27,63.44,-20.2625,63+103/240,169,159],
    ['cn',122.07,30.6,122+17/240,30+140/240,138.0625,132]
  ]){
    await loadLand(id,read,{[id]:id});
    const scene=new T.Scene(),land=northLand(T,scene);
    try{
      assert.ok(isLand(x,y));
      assert.ok(Math.abs(landElevation(x,y)-expected)<1e-6,id);
      land.update(lon,lat);
      const h=landMeshHeight(x,y);
      assert.ok(h>min&&h<=expected+.01,id+' '+h);
      assert.ok(Math.abs(landElevation(x,y)-expected)<1e-6,id);
    }finally{land.dispose();}
  }
});

// A straight coast at 0.5 E. Equal coarse and detailed heights isolate
// how much of a change comes from the spatial coverage of the finer DEM.
function coastTile(metres,weight){
  const v=Math.round(Math.sqrt(metres)*4);
  const header=Buffer.from([0,0, 0,0, 0,0, 1,0]),ring=Buffer.alloc(18);
  [4,0,32768,0,32768,0,0,65535,0].forEach((n,i)=>ring.writeUInt16LE(n,i*2));
  const parts=[header,Buffer.alloc(900,v),ring];
  if(weight){
    const block=Buffer.alloc(176);
    [32767,1,8,1,0,14,11].forEach((n,i)=>block.writeUInt16LE(n,i*2));
    for(let i=0;i<81;i++)block.writeUInt16LE((v<<7)|weight,14+2*i);
    parts.push(block);
  }
  return gzipSync(Buffer.concat(parts)).toString('base64');
}

test('Coastal display leaves low land and weak or missing detail alone, caps tall fjord changes',async()=>{
  async function samples(metres,alpha){
    const id='trial-'+metres+'-'+alpha;
    await loadLand(id,()=>coastTile(metres,alpha),{[id]:1});
    const scene=new T.Scene(),land=northLand(T,scene);
    try{
      land.update(.501,.38);
      assert.equal(landMeshHeight(.505,.38),null);
      return Array.from({length:13},(_,i)=>landMeshHeight(.499-i*.001,.38));
    }finally{land.dispose();}
  }
  assert.deepEqual(await samples(36,0),await samples(36,127));
  assert.deepEqual(await samples(196,0),await samples(196,110));
  for(const e of [196,900]){
    const a=await samples(e,0),b=await samples(e,127);
    assert.ok(a.some((h,i)=>b[i]-h>30));
    for(let i=0;i<a.length;i++)assert.ok(b[i]>=a[i]&&b[i]<=a[i]+76&&b[i]<=e+1e-9,JSON.stringify({e,a,b,i}));
  }
});
