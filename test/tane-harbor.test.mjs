import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {startWest} from '../src/western.js';
import ships from '../data/ships.json' with {type:'json'};
import {ryukyuHarbors} from '../src/ryukyu-harbor.js';
import {readParts} from '../src/pier-parts.js';
import {tanePort} from '../src/tane-route.js';
import {islandModels,islandFrame} from '../src/tane-harbor.js';

const hook=registerHooks({resolve(id,c,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,c);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
async function decode(key){
  const raw=readFileSync(new URL('../assets/'+key+'.glb',import.meta.url));
  const {scene,asset}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length),'');
  assert.match(asset.generator,/Blender/);
  return scene;
}

test('5か所の追加埠頭でGLBの旅客棟、上屋、岸壁、車両待機場が陸側に載る',async()=>{
  readParts(await decode('harbor/pier'));
  const packs=Object.fromEntries(Object.values(islandModels).map(({asset})=>[asset,'ryukyu/'+asset]));
  for(const part of [216,217,218,219,224]){
    const s=startWest(ships,'ryukyu',undefined,'archive',part),chart=s.west.route.chart;
    const port=chart.ports.find(p=>p.key===tanePort(part,true).key);
    const frame=islandFrame(chart,port);
    const scene=new T.Scene(),layer=ryukyuHarbors(T,{scene,packs,decode,loadSurface:()=>({})});
    layer.update(chart,s.own,1);
    await new Promise(r=>setImmediate(r));
    const site=scene.children[0];
    assert.ok(site?.name.startsWith(port.key),port.key);
    scene.updateMatrixWorld(true);
    for(const node of ['Quay','Terminal','Store1','Pier · ferryApron']){
      const mesh=site.children.find(m=>m.name.startsWith(node));
      assert.ok(mesh,node);
      const transform=new T.Matrix4();
      if(mesh.isInstancedMesh)mesh.getMatrixAt(0,transform);
      transform.premultiply(mesh.matrixWorld);
      const position=mesh.geometry.attributes.position,p=new T.Vector3();
      for(let i=0;i<position.count;i++){
        p.fromBufferAttribute(position,i).applyMatrix4(transform);
        if(!frame.inside(p.x,p.z)||!s.coast.inland(p.x,p.z))assert.fail(JSON.stringify({part,node,p}));
      }
    }
    layer.dispose();
    assert.equal(scene.children.length,0);
  }
});
