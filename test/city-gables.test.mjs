import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Vector3} from '../vendor/three.module.min.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(spec,context,next){
  return spec==='three'?{url,shortCircuit:true}:next(spec,context);
}});
const {cityBlock}=await import('../src/city.js');
hook.deregister();

const shed=[10,0,0,-60,-30,60,-30,60,30,-60,30];
const site={ground:()=>3,tanks:new Set()};
const block=(row,config=site,near=true)=>cityBlock([row],null,config,near).geometry;
const pitched=g=>g.attributes.normal.array.some((v,i)=>i%3===1&&v>.5&&v<1);

test('close industrial gables keep their footprint and ridge height in both orientations',()=>{
  for(const row of [shed,[10,0,0,-30,60,-30,-60,30,-60,30,60]]){
    const g=block(row),p=g.attributes.position,n=g.attributes.normal;
    assert.ok(pitched(g));
    assert.deepEqual(p.array,block(row).attributes.position.array);
    const extent=axis=>Math.max(...row.slice(3).filter((_,i)=>i%2===axis))/2;
    let peak=-Infinity;
    for(let i=0;i<p.count;i++){
      assert.ok(Math.abs(p.getX(i))<=extent(0)&&Math.abs(p.getZ(i))<=extent(1));
      peak=Math.max(peak,p.getY(i));
    }
    assert.equal(peak,13);
    const corners=g.index.array;
    for(let i=0;i<corners.length;i+=3){
      const [a,b,c]=[...corners.slice(i,i+3)].map(j=>new Vector3().fromBufferAttribute(p,j));
      const normal=new Vector3().fromBufferAttribute(n,corners[i]);
      assert.ok(b.sub(a).cross(c.sub(a)).normalize().dot(normal)>.999);
    }
  }
});

test('distant, Havana, nonrectangular, narrow, tank and tall footprints keep flat roofs',()=>{
  assert.ok(!pitched(block(shed,site,false)));
  assert.ok(!pitched(block(shed,{...site,gables:false})));
  assert.ok(!pitched(block(shed,{...site,tanks:new Set([shed])})));
  assert.ok(!pitched(block([21,...shed.slice(1)])));
  assert.ok(!pitched(block([10,0,0,-60,-30,60,-30,34,30,-60,30])));
  assert.ok(!pitched(block([10,0,0,-140,-10,140,-10,140,10,-140,10])));
});
