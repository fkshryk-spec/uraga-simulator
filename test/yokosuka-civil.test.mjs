import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {coastalWorks} from '../src/port-marks.js';
import {bayMarks} from '../src/bay-aids.js';

const civil=id=>coastalWorks.find(w=>w.id===id);
test('Sarushima head, access, and both Hashirimizu breakwaters share one chart grid',()=>{
  const [s,w,n,r]=['saru','walk','north','south'].map(civil);
  assert.deepEqual(s.points.at(-1),w.points[0]);
  for(const item of [s,n,r]){
    const length=item.points.slice(1).reduce((a,p,i)=>a+Math.hypot(p.x-item.points[i].x,p.z-item.points[i].z),0);
    assert.ok(Math.abs(length-(item.berth??item.length))<.04);
    if(item.light){
      const mark=bayMarks.find(m=>m.number===item.light);
      assert.deepEqual(item.points[0],{x:mark.x,z:mark.z});
    }
  }
});
test('The two Blender meshes reach every chart control point, keep the landing above water and extend the piles below',()=>{
  for(const [name,x,z,ids] of [['saru',-5210,-3910,['saru','walk']],['run',-1490,-1520,['north','south']]]){
    const b=fs.readFileSync(new URL('../assets/harbor/civil-'+name+'.glb',import.meta.url));
    assert.equal(b.readUInt32LE(0),0x46546c67);
    const d=JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString());
    assert.match(d.asset.generator,/Blender/);
    const prim=d.meshes[0].primitives[0],pos=d.accessors[prim.attributes.POSITION];
    assert.ok(prim.attributes.COLOR_0!==undefined);
    assert.ok(pos.min[1]<0&&pos.max[1]>2);
    const data=28+b.readUInt32LE(12)+(d.bufferViews[pos.bufferView].byteOffset??0)+(pos.byteOffset??0);
    for(const {x:a,z:c} of ids.flatMap(id=>civil(id).points)){
      let near=Infinity;
      for(let i=0;i<pos.count;i++){
        const p=data+i*12;
        near=Math.min(near,Math.hypot(b.readFloatLE(p)+x-a,b.readFloatLE(p+8)+z-c));
      }
      assert.ok(near<4,'No mesh vertex near the plotted axis of '+name);
    }
  }
});
