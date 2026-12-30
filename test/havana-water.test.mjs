import test from 'node:test';
import assert from 'node:assert/strict';
import {havanaWater} from '../src/havana-water.js';

test('Havana retains the shared shadow uniforms across entering and leaving the scene',()=>{
  const original=globalThis.document;
  const T={CanvasTexture:class{dispose(){}},Vector4:class{}};
  const shared={uStrength:{value:.8},uShoreDepth:{value:{}},worldToSun:{value:{}}};
  const declarations='uniform sampler2D uShoreDepth;uniform mat4 worldToSun;uniform float uStrength;';
  const sea={uniforms:{...shared},fragmentShader:declarations+'deep*=.9+.2*gust.b;vec2 local=mat2'};
  const material={fragmentShader:'float air=d*fogDensity;',uniforms:{...shared}};
  try{
    globalThis.document={createElement:()=>({getContext:()=>({fillRect(){},scale(){},translate(){},beginPath(){},stroke(){}})})};
    for(let i=0;i<2;i++){
      const h=havanaWater({T,shore:[],terrain:{origin:{x:0,z:0}},material,env:{water:{material:sea}},scene:{children:[]}});
      for(const key of Object.keys(shared)){
        assert.equal(sea.fragmentShader.split(';').filter(q=>q.includes('uniform')&&q.includes(key)).length,1);
      }
      assert.ok(sea.fragmentShader.includes('havanaEdge'));
      h.dispose();
      assert.deepEqual(sea.uniforms,shared);assert.deepEqual(material.uniforms,shared);
      assert.ok(!sea.fragmentShader.includes('havanaEdge'));
    }
  }finally{if(original)globalThis.document=original;else delete globalThis.document;}
});
