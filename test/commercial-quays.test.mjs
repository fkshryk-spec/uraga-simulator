import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {project} from '../src/coordinates.js';
import aomori from '../data/aomori.json' with {type:'json'};

const hook=registerHooks({resolve(id,ctx,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);
}});
const {commercialQuays}=await import('../src/commercial-quays.js');
hook.deregister();

function scene(key,rows){
  const group=new T.Group(),equipment={cranes:[],silos:[],tanks:[],[key]:rows};
  const update=commercialQuays(equipment,group,null,{ground:()=>2},null);
  assert.equal(group.children.length,2);
  const [body,caps]=group.children;
  return {update,body,caps};
}

for(const [key,reach,stride] of [['tanks',5200,2],['silos',7200,3]]){
  test(key+' | use individual centres for walls, roofs and fittings; re-enter from either side',()=>{
    const rows=[140.70,140.77].map((lon,i)=>({lon,lat:40.85,height:20+i,diameter:16+i}));
    const [a,b]=rows.map(p=>project(p.lon,p.lat));
    const {body,caps,update}=scene(key,rows);
    const saved=body.instanceMatrix.array.slice(),colors=body.instanceColor.array.slice();
    function check(camera,which){
      update(camera);
      assert.equal(body.visible,which.length>0);
      assert.equal(caps.visible,which.length>0);
      assert.equal(body.count,which.length*stride);
      assert.equal(caps.count,which.length);
      if(key==='tanks')assert.equal(caps.userData.portFittings.length,which.length);
      which.forEach((id,i)=>{
        assert.deepEqual(body.instanceMatrix.array.slice(16*i*stride,16*(i+1)*stride),
          saved.slice(16*id*stride,16*(id+1)*stride));
        assert.deepEqual(body.instanceColor.array.slice(3*i*stride,3*(i+1)*stride),
          colors.slice(3*id*stride,3*(id+1)*stride));
        const p=[a,b][id],dx=p.x-a.x;
        assert.ok(Math.abs(caps.instanceMatrix.array[16*i+12]-dx)<.01);
        if(key==='tanks')assert.ok(Math.abs(caps.userData.portFittings[i].x-dx)<.01);
        if(!caps.boundingSphere)caps.computeBoundingSphere();
        assert.ok(caps.boundingSphere.containsPoint(new T.Vector3(dx,22+id,0)));
      });
    }
    const side=(point,offset)=>({x:point.x+offset,z:point.z});
    check(side(b,reach-.1),[1]);
    const version=body.instanceMatrix.version;
    check(side(b,reach-1),[1]);
    assert.equal(body.instanceMatrix.version,version);
    check(side(a,(b.x-a.x)/2),[0,1]);
    check(side(a,-reach+.1),[0]);
    check(side(a,-reach),[]);
    check(side(b,reach),[]);
    check(side(b,reach-1),[1]);
  });
}

test('Aomori | rendered tanks follow the individual distance mask along every route vertex',()=>{
  const rows=aomori.equipment.tanks;
  const {update,caps}=scene('tanks',rows);
  const sites=rows.map(p=>project(p.lon,p.lat));
  let mixed=false;
  for(const position of aomori.route){
    const {x,z}=project(...position);
    const expected=sites.filter(p=>Math.hypot(x-p.x,z-p.z)<5200);
    mixed||=expected.length>0&&expected.length<sites.length;
    update({x,z});
    assert.equal(caps.visible?caps.count:0,expected.length);
    for(let i=0;i<expected.length;i++){
      assert.ok(Math.abs(caps.position.x+caps.instanceMatrix.array[16*i+12]-expected[i].x)<.01);
      assert.ok(Math.abs(caps.position.z+caps.instanceMatrix.array[16*i+14]-expected[i].z)<.01);
    }
  }
  assert.ok(mixed);
});
