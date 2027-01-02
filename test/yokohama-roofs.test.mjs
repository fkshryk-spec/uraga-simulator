import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {roofBatches} from '../src/roof-stream.js';
import {isLand,northLand,loadLand} from '../src/north-land.js';
import * as T from '../vendor/three.module.min.js';

test('Yokohama combines visible cells without changing row order, LOD or streaming lifetime',()=>{
  const cells=Array.from({length:8},(_,i)=>({
    x:475+950*(i%2),z:475,level:i%2,range:490+i,corners:600,detailed:i<6,rows:[i]
  }));
  const released=[];
  const drop=part=>released.push(part);
  const first=roofBatches(cells,new Map(),drop);
  assert.equal(first.size,3);
  for(const batch of first.values()){
    assert.ok(batch.parts.every(c=>c.detailed===batch.detailed));
    assert.ok(batch.corners<=2450);
    batch.mesh={};
  }
  assert.deepEqual([...first.values()].flatMap(b=>b.parts),cells);
  const same=roofBatches(cells,first,drop);
  for(const [key,b] of same)assert.equal(b.mesh,first.get(key).mesh);
  assert.equal(released.length,0);
  cells[0].detailed=false;
  const changed=roofBatches(cells,same,drop);
  assert.equal(released.length,3);
  assert.equal(new Set([...changed.values()].flatMap(b=>b.parts)).size,cells.length);
  for(const b of changed.values())b.mesh={};
  assert.equal(roofBatches([],changed,drop).size,0);
  assert.equal(released.length,3+changed.size);
});

test('Shinko promenade surfaces, rails and planting stay on the dry side of the simulated edge',async()=>{
  await loadLand('jp',()=>readFileSync(new URL('../assets/north/jp.gz',import.meta.url),'base64'),{jp:'jp'});
  const scene=new T.Scene(),land=northLand(T,scene),lon=139.65,lat=35.453;
  const kx=111195*Math.cos(lat*Math.PI/180);
  let walk=0,trunks=0,rails=0;
  try{
    land.update(lon,lat);
    for(const m of scene.children){
      const {position:p,color:c}=m.geometry.attributes;
      for(let i=0;i<p.count;i++){
        const x=p.getX(i)*m.scale.x+m.position.x,z=p.getZ(i)+m.position.z;
        if(x< -1200||x>500||z>200||z< -700)continue;
        const r=c.getX(i).toFixed(3),g=c.getY(i).toFixed(3);
        if(r==='0.220'&&g==='0.210')walk++;
        else if(r==='0.081'&&g==='0.062')trunks++;
        else if(r==='0.180'&&g==='0.200')rails++;
        else continue;
        assert.ok(isLand(lon+x/kx,lat-z/111195));
      }
    }
    assert.ok(walk>100&&trunks>24&&rails>80);
  }finally{land.dispose();}
});
