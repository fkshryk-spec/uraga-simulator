import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {createRaftKit} from '../src/raft-kit.js';

test('raft GLB loads once on demand, retains vertex colours and provides centred unit geometry',async()=>{
  const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
  const hook=registerHooks({resolve(id,ctx,next){
    return id==='three'?{url,shortCircuit:true}:next(id,ctx);
  }});
  const {modelRuntime}=await import('../src/model-runtime.js').finally(()=>hook.deregister());
  const source=readFileSync(new URL('../assets/harbor/raft.glb',import.meta.url));
  const packed=gzipSync(packGeometry(source),{level:9}).toString('base64');
  const runtime=modelRuntime(T,{});
  let loads=0,work;
  const decoder=(...args)=>{assert.deepEqual(args,['raft']);loads++;return work=runtime.decode(null,()=>packed);};
  globalThis.RAFT_GLB='raft';
  const kit=createRaftKit(T,decoder);
  try{
    assert.equal(loads,0);
    assert.equal(kit.get('pad'),undefined);
    assert.equal(kit.get('gangway'),undefined);
    await work;
    assert.equal(loads,1);
    for(const part of ['pad','bitt','gangway','rope']){
      const g=kit.get(part);
      assert.ok(g?.attributes?.color);
      g.computeBoundingBox();
      for(const axis of ['x','y','z']){
        assert.ok(Math.abs(g.boundingBox.min[axis]+.5)<1e-5);
        assert.ok(Math.abs(g.boundingBox.max[axis]-.5)<1e-5);
      }
    }
  }finally{kit.dispose();runtime.dispose();delete globalThis.RAFT_GLB;}
  assert.equal(kit.get('pad'),undefined);
});
