import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyWinterMarkings} from '../src/winter-markings.js';
import {readFileSync} from 'node:fs';

test('arrival model retains the original bow faces and all transom glyphs',()=>{
  const glb=readFileSync(new URL('../assets/harbor/winter-tools.glb',import.meta.url));
  const doc=JSON.parse(glb.toString('utf8',20,20+glb.readUInt32LE(12)));
  for(const name of ['Guest_Hull','Guest_stern-mark','Guest_stern-mark.001','Guest_stern-mark.002','Guest_stern-mark.003']){
    const mesh=doc.nodes.find(node=>node.name===name)?.mesh;
    assert.ok(doc.meshes[mesh]?.primitives.length);
    assert.equal(applyWinterMarkings(null,{name}),true);
  }
});

