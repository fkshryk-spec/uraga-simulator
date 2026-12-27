import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {splitAreas,packFile} from '../build-areas.mjs';
import {attachArea,createAreaLoader} from '../src/area-loader.js';
import * as full from '#area-data';

test('startup ships Tokyo data only and the western charts reconstruct the original sources',()=>{
  const {initial,packs}=splitAreas();
  assert.deepEqual(initial.depth.grids.map(g=>g.name),['tokyo']);
  for(const rows of [initial.tide.stations,initial.hourly,initial.anchorages])
    assert.ok(rows.length&&rows.every(row=>row.lon>=136));
  assert.deepEqual(Object.keys(initial.westCoast),['bounds']);
  for(const name of ['kanmon','kure']){
    assert.equal(initial[name+'Terrain'].photo,undefined);
    assert.equal(initial[name+'Terrain'].samples,undefined);
    assert.equal(initial[name+'City'].roofs,undefined);
  }
  const html=readFileSync(new URL('../docs/index.html',import.meta.url),'utf8');
  for(const [id,payload] of Object.entries(packs)){
    const {file,body,integrity}=packFile(id,payload);
    assert.ok(html.includes('areas/'+file)&&html.includes(integrity));
    assert.equal(readFileSync(new URL('../docs/areas/'+file,import.meta.url),'utf8'),body);
    assert.ok(!html.includes(body.slice(32,2080)),id+' payload embedded in title page');
    attachArea(initial,payload);
  }
  for(const [key,value] of Object.entries(initial)){
    // Query order is immaterial for the per-position weather table.
    if(key==='hourly'){
      const ordered=rows=>rows.toSorted((a,b)=>a.lon-b.lon||a.lat-b.lat);
      assert.deepEqual(ordered(value),ordered(full[key]));
    }else assert.deepEqual(value,full[key],key);
  }
});

test('only selected charts are requested, including concurrent and cross-region voyages',async()=>{
  const requested=[];
  const store={areaPacks:{west:'west',kanmon:'kanmon',kure:'kure',future:'future'},markers:[]};
  const get=createAreaLoader(store,async name=>{
    requested.push(name);
    return {markers:[name]};
  });
  assert.deepEqual(requested,[]);
  await Promise.all([get('kiiOsaka'),get('naruto')]);
  assert.deepEqual(requested,['west']);
  await Promise.all([get('akashiKure'),get('hiroshima')]);
  assert.deepEqual(requested,['west','kure']);
  await get('kureKanmon');
  assert.deepEqual(requested,['west','kure','kanmon']);
  assert.equal(get('kanmonEast'),null);
  assert.deepEqual(store.markers,requested);
});

test('a failed port can be retried without reappending the common chart',async()=>{
  const store={areaPacks:{west:'west',kanmon:'kanmon'},rows:[]};
  let calls=0;
  const load=createAreaLoader(store,async id=>{
    calls++;
    if(id==='kanmon'&&calls===2)throw Error('offline');
    return {rows:[id]};
  });
  await assert.rejects(load('kanmon'),/offline/);
  assert.equal(load('kiiOsaka'),null);
  await load('kanmonEast');
  assert.equal(calls,3);
  assert.deepEqual(store.rows,['west','kanmon']);
  assert.throws(()=>attachArea(store,{rows:[0],invalid:{}}));
  assert.deepEqual(store.rows,['west','kanmon']);
});
