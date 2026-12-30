import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {regionAt,regionalCoast,regionChart,shoreStroke} from '../src/watch-regional.js';

test('Port-only fallback reuses the matching route pack and preserves omissions',()=>{
  for(const [lon,lat,key] of [
    [-46.30,-23.99,'sa'],[18.44,-33.90,'af'],[-17.41,14.68,'af'],
    [-5.72,-15.917,'af'],[-56.22,-34.9,'fk'],[135.433,34.647,'jp'],
    [123.5,25.78],[131.87,37.24],[0,0]
  ])assert.equal(regionAt(lon,lat),key);
});
test('No fetch on creation or in open ocean; repeated requests share a regional pack',async()=>{
  const ctrl=new AbortController(),reads=[];
  let done;
  const finished=new Promise(resolve=>{done=resolve;});
  const request=regionalCoast({
    async readPack(key){
      reads.push(key);
      return readFileSync(new URL('../assets/north/'+key+'.gz',import.meta.url)).toString('base64');
    }
  },ctrl.signal,done,{fk:'fk',af:'af'});
  request(0,0);
  assert.deepEqual(reads,[]);
  request(-56.22,-34.9);request(-56.27,-34.87);
  const chart=await finished;
  assert.equal(chart.key,'regional-fk');
  assert(Number.isFinite(chart.relief(-56.22,-34.9)));
  request(-56.22,-34.9);
  ctrl.abort();
  request(18.44,-33.9);
  assert.deepEqual(reads,['fk']);
});
test('Clipped polygon closure is filled without painting a seam along the meridian',()=>{
  const saved=globalThis.Path2D;
  try{
    globalThis.Path2D=class {moves=0;lines=0;moveTo(){this.moves++;}lineTo(){this.lines++;}closePath(){}};
    const data={region:'xyz',tiles:new Map([[0,{rings:[{xy:[0,.3,.2,.3,.2,.6,0,.6]}]}]])};
    const chart=regionChart(data,.12,.42);
    const fill=chart.path(),stroke=shoreStroke(fill);
    assert.equal(fill.lines,3);assert.equal(fill.moves,1);
    assert.equal(stroke.lines,3);assert.equal(stroke.moves,2);
    assert.equal(chart.path(),fill);
  }finally{if(saved)globalThis.Path2D=saved;else delete globalThis.Path2D;}
});