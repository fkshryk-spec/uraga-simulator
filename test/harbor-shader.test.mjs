import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import {harborKit} from '../src/harbor-kit.js';

test('Harumi shore material can be reused after tile disposal without repeated shader declarations',async t=>{
  const {document,createImageBitmap}=globalThis;
  t.after(()=>{Object.assign(globalThis,{document,createImageBitmap});delete globalThis.HARBOR_TEXTURE;delete globalThis.HARBOR_GLB;});
  Object.assign(globalThis,{
    HARBOR_TEXTURE:'atlas',HARBOR_GLB:'kit',createImageBitmap:async()=>({close(){}}),
    document:{createElement:()=>({getContext:()=>({setTransform(){},fillRect(){},translate(){},scale(){}})})}
  });
  const scene=new T.Scene(),model=new T.Group();
  for(const name of ['WarehouseGable','WarehouseFlat','WarehouseSaw','PortOffice','HabanaCasa','PortLoft','PortTower','SpanHall']){
    const obj=new T.Mesh(new T.BoxGeometry(),new T.MeshLambertMaterial());
    obj.name=name;model.add(obj);
  }
  const kit=await harborKit(T,{scene,readPack:async()=>'',decode:async()=>model});
  const source='void main(){vec2 quayUV=vec2(0.);}',material=new T.ShaderMaterial({fragmentShader:source});
  scene.add(new T.Mesh(new T.BoxGeometry(),material));
  for(const x of [0,100,200]){
    kit.update('bay',{position:{x,z:0}});
    assert.equal(material.fragmentShader.match(/uniform sampler2D apronMap/g)?.length,1);
    material.dispose();
    assert.equal(material.fragmentShader,source);
    assert.deepEqual(material.uniforms,{});
  }
  kit.dispose();
});
