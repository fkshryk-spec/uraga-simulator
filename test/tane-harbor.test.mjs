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

test('宮之浦・安房・貨物の3埠頭でGLBの旅客棟、上屋、岸壁、車両待機場が陸側に載る',async()=>{
  readParts(await decode('harbor/pier'));
  const packs=Object.fromEntries(Object.values(islandModels).map(({asset})=>[asset,'ryukyu/'+asset]));
  for(const part of [217,218,224]){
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

test('両港で専用GLBを一度だけ表示し、桟橋の両端と接岸面、陸判定を照合する',async()=>{
  const packs={minami:'ryukyu/minami',nishi:'ryukyu/nishi'};
  for(const part of [210,213]){
    const s=startWest(ships,'ryukyu',undefined,'archive',part),chart=s.west.route.chart;
    const {a,b,pontoon}=tanePort(part);
    const scene=new T.Scene(),layer=ryukyuHarbors(T,{scene,packs,decode,loadSurface:()=>({})});
    for(let i=0;i<3;i++){
      layer.update(chart,s.own,1);await new Promise(r=>setImmediate(r));
    }
    assert.equal(scene.children.length,1);
    const site=scene.children[0],mesh=site.getObjectByName('Float');
    assert.ok(mesh&&site.name.startsWith(pontoon));
    assert.ok(site.getObjectByName(part===210?'Terminal':'FerryTerminal'));
    scene.updateMatrixWorld(true);
    const positions=mesh.geometry.attributes.position,point=new T.Vector3();
    const from=chart.toLocal(...a),to=chart.toLocal(...b);
    const length=Math.hypot(to.x-from.x,to.z-from.z),dx=(to.x-from.x)/length,dz=(to.z-from.z)/length;
    for(const coords of [a,b]){
      const q=chart.toLocal(...coords);let error=Infinity;
      for(let i=0;i<positions.count;i++){
        point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
        error=Math.min(error,Math.hypot(point.x-q.x,point.z-q.z));
      }
      // The rubber strips at Minami stop just short of both corners.
      if(pontoon==='minami'){
        let pad=Infinity;
        for(let i=0;i<positions.count;i++){
          point.fromBufferAttribute(positions,i).applyMatrix4(mesh.matrixWorld);
          const x=point.x-q.x,z=point.z-q.z;
          if(Math.abs(dx*x+dz*z)<2)pad=Math.min(pad,Math.abs(dz*x-dx*z));
        }
        assert.ok(pad<.002&&error<.27,JSON.stringify({pontoon,pad,error}));
      }else assert.ok(error<.02,JSON.stringify({pontoon,error}));
      assert.ok(chart[pontoon].outlines.some(r=>r.some(v=>v[0]===coords[0]&&v[1]===coords[1])));
    }
    const centre=chart.toLocal((a[0]+b[0])*.5,(a[1]+b[1])*.5);
    assert.ok(s.coast.inland(centre.x+(centre.x-s.own.x)*.5,centre.z+(centre.z-s.own.z)*.5));
    assert.ok(!s.coast.ground(s.own));
    layer.dispose();assert.equal(scene.children.length,0);
  }
});
