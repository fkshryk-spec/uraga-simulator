import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {floes} from '../src/north-effects.js';
import {loadLand,northLand,landMeshHeight} from '../src/north-land.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
hook.deregister();

function open(){
  globalThis.LAND_FORM_GLB='landform';
  globalThis.ICE_FORM_GLB='iceform';
  const requests=[];
  const runtime=modelRuntime(T,{readPack:id=>{
    requests.push(id);
    const bytes=readFileSync(new URL('../assets/surfaces/'+id+'.glb',import.meta.url));
    const source=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
    assert.match(source.asset.generator,/Blender/);
    assert.ok(!source.images&&source.buffers.every(b=>!b.uri));
    return gzipSync(packGeometry(bytes),{level:9}).toString('base64');
  }});
  return {runtime,requests};
}

test('Blender ground kit is requested once and preserves chart diagonals and crest / toe ordering',async()=>{
  const {runtime,requests}=open();
  assert.deepEqual(requests,[]);
  const forms=await runtime.surfaceForms('land');
  assert.equal(await runtime.surfaceForms('land'),forms);
  assert.deepEqual(requests,['landform']);
  assert.deepEqual(forms.shore,[0,1,2,0,2,3]);
  for(const n of [12,24,48,144]){
    const f=forms.indices(n);
    assert.equal(f.length,n*n*6);
    for(let x=0;x<n;x++)for(let z=0;z<n;z++){
      const index=(z*n+x)*6,a=z*(n+1)+x,b=a+n+1;
      if(f[index]!==a||f[index+1]!==b||f[index+2]!==a+1||f[index+3]!==b||f[index+4]!==b+1||f[index+5]!==a+1)
        assert.fail('Changed terrain triangle at '+x+','+z);
    }
  }
  for(let i=0;i<4;i++){
    const heights=forms.atlas.image.data.filter((_,j)=>j%4===i);
    assert.ok(Math.max(...heights)-Math.min(...heights)>50);
  }
  const grid=forms.meshes.AtlasTile.clone().scale(1/64,1,1/64).translate(-.5,0,-.5);
  const pos=grid.attributes.position;
  assert.equal(pos.count,65*65);
  for(let i=0;i<pos.count;i++)assert.ok(Number.isInteger(pos.getX(i)*64)&&Number.isInteger(pos.getZ(i)*64));
  grid.dispose();runtime.dispose();
});

test('Blender relief and procedural fallback keep the same terrain positions and sampled heights',async()=>{
  const {runtime}=open();
  const forms=await runtime.surfaceForms('land');
  assert.ok(forms);
  await loadLand('ne',()=>readFileSync(new URL('../assets/north/ne.gz',import.meta.url),'base64'),{ne:'ne'});
  const scene=new T.Scene();
  const sample=kit=>{
    const land=northLand(T,scene,kit);
    land.update(33.055,68.982,.5);
    const heights=landMeshHeight(33.17,68.98);
    const cells=scene.children.map(m=>[m.geometry.attributes.position.array,m.geometry.index.array]);
    land.dispose();
    assert.ok(heights>0&&cells.length>0);
    return {heights,cells};
  };
  assert.deepEqual(sample(forms),sample(null));
  runtime.dispose();
});

test('Meshopt ice pack drives moving floes and contains tabular, eroded and brash ice',async()=>{
  const {runtime,requests}=open();
  const kit=await runtime.surfaceForms('ice');
  assert.deepEqual(requests,['iceform']);
  assert.equal(Object.keys(kit.meshes).length,14);
  for(let i=0;i<5;i++)assert.ok(kit.meshes['Berg'+i].attributes.color.count>200);
  const plate=kit.meshes.FastIce;
  plate.computeBoundingBox();
  assert.deepEqual(plate.boundingBox.getSize(new T.Vector3()).toArray(),[22000,22000,0]);
  const scene=new T.Scene(),water={material:{uniforms:{},fragmentShader:''}};
  const draw=floes(T,scene,water,kit),s={elapsed:1,driftX:0,driftZ:0,heading:0,ship:{length:140,beam:28}};
  const ice={conc:9,driftKt:.8,driftDir:67,snow:.2,old:.45,ridge:true,ships:[],thickness:.6,pressure:.2};
  draw(s,ice,1);
  const before=scene.children.map((mesh,i)=>{
    assert.equal(mesh.geometry,kit.meshes['Floe'+i]);
    assert.ok(mesh.count>0&&mesh.instanceMatrix.array.every(Number.isFinite));
    return mesh.instanceMatrix.array[12];
  });
  s.elapsed+=10;draw(s,ice,11);
  assert.ok(scene.children.every((mesh,i)=>mesh.instanceMatrix.array[12]!==before[i]));
  draw(s,null,12);
  assert.ok(scene.children.every(mesh=>mesh.count===0));
  runtime.dispose();
});
