import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import {registerHooks} from 'node:module';
import {packGeometry} from '../build-meshopt.mjs';
import * as T from '../vendor/three.module.min.js';
import {sources} from '../scripts/navigation-source.mjs';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{url,shortCircuit:true}:next(id,ctx);
}});
const {modelRuntime}=await import('../src/model-runtime.js');
const {addMarks}=await import('../src/marks.js');
const {makeDayShapes}=await import('../src/day-shapes.js');
hook.deregister();

globalThis.NAV_FORM_GLB={navigation:'navigation',navigationWest:'navigation-west',navigationWorld:'navigation-world'};
const requests=[];
const runtime=modelRuntime(T,{readPack:id=>{
  requests.push(id);
  const bytes=readFileSync(new URL('../assets/surfaces/'+id+'.glb',import.meta.url));
  const source=JSON.parse(bytes.toString('utf8',20,20+bytes.readUInt32LE(12)));
  assert.match(source.asset.generator,/Blender/);
  return gzipSync(packGeometry(bytes),{level:9}).toString('base64');
}});
const camera=new T.PerspectiveCamera();
camera.position.set(0,20,10);

test('Navigation aids load only the active chart and preserve their signal lamps and pick metadata',async()=>{
  const entries=sources();
  const scene=new T.Scene(),land=new T.Mesh(new T.PlaneGeometry());
  land.visible=false;
  addMarks(scene,land);
  const shapes=makeDayShapes(scene);
  const body=new T.Object3D();
  shapes.begin();shapes.stack(['B','C','D','H'],body,0,10,10,40);shapes.end();
  const signals=scene.getObjectByName('Lighthouse signals');
  const start=signals.geometry.attributes.position.array.slice();
  const ids=scene.children.filter(c=>c.userData.navForm);
  const old=ids.map(c=>c.geometry);
  scene.userData.useNavForms(runtime.surfaceForms);
  const stamp=Date.parse('2026-12-25T21:00+09:00');
  scene.userData.updateLights(0,camera,stamp);
  assert.deepEqual(requests,[]);
  land.visible=true;
  scene.userData.updateLights(1,camera,stamp);
  const kit=await runtime.surfaceForms('navigation');
  assert.ok(kit);
  assert.deepEqual(requests,['navigation']);
  assert.deepEqual(signals.geometry.attributes.position.array,start);
  for(const [j,o] of ids.entries()){
    assert.notEqual(o.geometry,old[j],o.userData.navForm);
    assert.deepEqual(o.geometry.userData.lamp,old[j].userData.lamp);
  }
  for(const code of ['B','C','D','H','staff'])assert.equal(scene.getObjectByName('Day shape '+code).geometry,kit.meshes['day-'+code]);
  assert.ok(entries.length>90);
});

test('Every rendered profile resolves to a Blender shape across the shipped area data',async()=>{
  const seen=new Set();
  for(const [name,inventory,tidal] of sources()){
    const area=name==='tokyo'?'navigation':name==='seto'?'navigationWest':'navigationWorld';
    const forms=await runtime.surfaceForms(area);
    assert.ok(forms);
    const scene=new T.Scene();
    addMarks(scene,null,inventory,tidal);
    for(const o of scene.children){
      const id=o.userData.navForm;
      if(!id||seen.has(area+'/'+id))continue;
      seen.add(area+'/'+id);
      const g=forms.meshes[id];
      assert.ok(g,id);
      assert.deepEqual(g.userData.lamp,o.geometry.userData.lamp,id);
      assert.deepEqual(g.userData.gallery,o.geometry.userData.gallery,id);
      const color=g.attributes.color;
      assert.ok(color&&color.count===g.attributes.position.count,id);
      if(color.itemSize===4)for(let j=0;j<color.count;j++)assert.equal(color.getW(j),1,id);
      // A different daymark must not silently receive the template's colour.
      const base=o.geometry.attributes.color;
      const expected=new Map(),baked=new Map();
      const gallery=o.geometry.userData.gallery;
      function take(set,attribute,i,shade=1){
        const c=[attribute.getX(i)*shade,attribute.getY(i)*shade,attribute.getZ(i)*shade];
        set.set(c.map(n=>Math.round(255*n)).join('-'),c);
      }
      for(let j=0;j<base.count;j++){
        const y=o.geometry.attributes.position.getY(j);
        take(expected,base,j,y<.25?.8:gallery&&Math.abs(y-gallery.y+.25)<.021?.85:1);
      }
      for(let j=0;j<color.count;j++)take(baked,color,j);
      for(const [k,c] of expected)assert.ok(baked.has(k)||[...baked.values()].some(rgb=>
        c.every((n,i)=>Math.abs(n-rgb[i])<.01)),id+' lost colour '+k);
    }
  }
  assert.ok(seen.size>180);
  assert.deepEqual(requests,['navigation','navigation-west','navigation-world']);
  runtime.dispose();
});
