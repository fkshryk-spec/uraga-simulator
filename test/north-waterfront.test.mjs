import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {waterfront}=await import('../src/north-quays.js');
const {loadLand}=await import('../src/north-land.js');
const {routes}=await import('../src/north-routes.js');
const {chart,initial,embark}=await import('../src/north-voyage.js');
hook.deregister();

// Run the same CPU-side visibility and construction loop as the browser.
// Replace only batches of decorative buildings, which require the atlas bitmap.
const pack=id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64');
for(const [id,start] of [['ne-anadyr',2],['nw-nuuk',0],['nw',10],['is',2],['fk',1],['cu',2],['jp',1]]){
  test('harbour approach before docking · '+id+' at '+start,async()=>{
    const track=chart(routes.find(r=>r.id===id)),region=track.route.region;
    await loadLand(region,pack,{[region]:region});
    const s=embark({...initial(track),start},track,Date.UTC(2027,0,2));
    const scene=new T.Scene(),material=new T.MeshLambertMaterial(),box=new T.BoxGeometry();
    const kit={batch:(kind,rows)=>new T.InstancedMesh(box,material,rows.length),dispose(){}};
    const harbour=waterfront(T,scene,{paint:material},kit,()=>{});
    try{
      assert.equal(s.dock,undefined);
      for(const t of [0,1,65])harbour.draw(s,t);
      assert.ok(scene.children.length>0);
      scene.updateMatrixWorld(true);
      scene.traverse(o=>assert.ok(o.matrixWorld.elements.every(Number.isFinite)));
      harbour.draw({...s,lon:s.lon+1},70);
      harbour.draw(s,75);
      assert.ok(scene.children.length>0);
    }finally{
      harbour.dispose();material.dispose();box.dispose();
    }
  });
}
