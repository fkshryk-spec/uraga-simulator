import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {martisSites,martisRoof} from '../src/martis.js';
import {project} from '../src/coordinates.js';
import coast from '../data/coastal-buildings.json' with {type:'json'};
import plateau from '../data/kanagawa-plateau.json' with {type:'json'};

test('Tokyo VTS scenery replaces old local roofs and updated PLATEAU without moving Kannon Saki light',()=>{
  const [cape,civic]=martisSites;
  const delta=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
  assert.ok(delta(cape,project(139.74341801,35.25772669))<4);
  assert.ok(delta(civic,project(139.6372409,35.4506322))<.01);
  const light=project(139.74527778,35.25611111);
  assert.ok(Math.abs(delta(cape,light)-248.36)<.1&&cape.x<light.x&&cape.z<light.z);
  assert.deepEqual(coast.roofs.filter(([,x,z])=>martisRoof(x,z)).map(([h])=>h).sort((a,b)=>a-b),[6.3,7.5,10,22]);
  assert.equal(martisRoof(-446,-679),false);
  assert.deepEqual(plateau.roofs.filter(([,x,z])=>martisRoof(x,z)).map(r=>r[0]),[108.9]);
});

test('Replacements are independently loadable single-mesh coloured GLBs with below-grade skirts',()=>{
  for(const [name,top] of [['cape',46.45],['civic',108.9]]){
    const b=readFileSync(new URL('../assets/harbor/martis-'+name+'.glb',import.meta.url));
    assert.equal(b.readUInt32LE(0),0x46546c67);
    const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)));
    assert.match(d.asset.generator,/Blender/);
    assert.equal(d.meshes.length,1);
    const p=d.meshes[0].primitives[0],v=d.accessors[p.attributes.POSITION];
    assert.ok(v.min[1]<0&&Math.abs(v.max[1]-top)<.01);
    assert.equal(d.accessors[p.attributes.COLOR_0].count,v.count);
    assert.ok(d.accessors[p.indices].count/3<5000);
  }
});
