import {test} from 'node:test';
import assert from 'node:assert/strict';
import {camera,mercator} from '../src/watch-geo.js';
import {watchMap} from '../src/watch-map.js';

test('a failed tile directory leaves the globe usable and reveals the local coast when close',async t=>{
  const ctx={fillRect(){},save(){},restore(){},translate(){},transform(){},scale(){},fill(){},stroke(){}};
  const document=globalThis.document,Path=globalThis.Path2D;
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  globalThis.Path2D=class {moveTo(){} lineTo(){} closePath(){}};
  const ctrl=new AbortController();
  t.after(()=>{
    ctrl.abort();
    if(document)globalThis.document=document;else delete globalThis.document;
    if(Path)globalThis.Path2D=Path;else delete globalThis.Path2D;
  });
  t.mock.method(globalThis,'fetch',async()=>({ok:false,status:503}));
  const {promise,resolve}=Promise.withResolvers();
  const map=watchMap(ctrl.signal,{polygons:[[[0,0],[10,0],[0,10]]]},resolve,null,{charts:[]});
  await promise;
  assert.equal(map.failure(),true);
  const draw=(lon,lat,zoom)=>{
    const view=camera({...mercator(lon,lat),bearing:0,tilt:0,zoom},320,240);
    map.sync(view);
    return map.draw(ctx,view,false);
  };
  assert.equal(draw(139.67,35.42,8),'offline');
  assert.equal(draw(139.67,35.42,12),'bay');
  assert.equal(draw(-74.02,40.75,12),'offline');
});
