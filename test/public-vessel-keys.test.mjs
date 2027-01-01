import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {currentVesselKey} from '../src/vessel-compat.js';
import ships from '../data/ships.json' with {type:'json'};
import visits from '../data/visit-fleet.json' with {type:'json'};
import lengths from '../data/ship-lengths.json' with {type:'json'};

const generic=/^(?:escort|icebreaker|kurofune|usCarrier|usCruiser|(?:carrier|cruiser|light|battleship|destroyer|escort|historic|transport|opv|lha)[0-9]{2,3}[abc]?)$/;

function model(file){
  const b=readFileSync(new URL('../assets/'+file,import.meta.url));
  assert.equal(b.toString('ascii',0,4),'glTF');
  assert.equal(b.readUInt32LE(8),b.length);
  const n=b.readUInt32LE(12);
  assert.equal(n%4,0);
  assert.equal(b.toString('ascii',24+n,27+n),'BIN');
  return JSON.parse(b.toString('utf8',20,20+n));
}

test('Model keys are generic, stable across save decoding and valid for current hulls',()=>{
  for(const key of Object.keys(ships))assert.equal(currentVesselKey(key),key);
  for(const key of Object.keys(lengths.main)){
    assert.match(key,generic);
    assert.equal(ships[key].appearance??key,key);
    if(key==='icebreaker')continue;
    const hull=model('fleet/'+key+'.glb');
    assert.ok(hull.meshes.length>0);
    for(const {name} of [...hull.nodes,...hull.meshes,...(hull.materials??[])])
      if(name?.startsWith('Fleet-'))assert.ok(name.startsWith('Fleet-'+key));
  }
});

test('Moored hull nodes use the same neutral keys as the motion and camera data',()=>{
  const ids=new Set(visits.map(v=>v.id));
  assert.equal(ids.size,visits.length);
  for(const key of ids)assert.match(key,/^visitor[0-9]{2,}$/);
  const hull=model('harbor/visit-fleet.glb');
  assert.deepEqual(new Set(hull.nodes.map(n=>n.name)),ids);
});
