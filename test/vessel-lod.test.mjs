import test from 'node:test';
import assert from 'node:assert/strict';
import {readModels,overlap} from '../scripts/vessel-projection.mjs';
import {vesselLodPacks,vesselLodSources,vesselLodStyle} from '../src/vessel-lod.js';

const loadPack=pack=>readModels(new URL('../assets/vehicles/'+pack+'.glb',import.meta.url));
async function loadSource(id){
  const models=await readModels(new URL('../assets/fleet/'+id+'.glb',import.meta.url));
  assert.equal(models.size,1);
  return models.values().next().value;
}

test('Distance styles retain distinct hulls and leave animated or unknown boats on their existing path',()=>{
  const aliases={container:'cargo',jpFeederFar:'jpFeeder',jpVlcc:'vlcc330',coastal499Mid:'coastal499'};
  for(const far of [true,false]){
    for(const [alias,name] of Object.entries(aliases))assert.equal(vesselLodStyle(alias,far),vesselLodStyle(name,far));
    assert.notEqual(vesselLodStyle('jpFeeder',far),vesselLodStyle('cargo',far));
    for(const id of ['jetfoil','jetfoil30','backhoeDredger','usCarrier','kurofune','transport80','transport120','unknown'])
      assert.equal(vesselLodStyle(id,far),undefined,id);
  }
});

function extent(g){
  const p=g.position;
  const out=[Infinity,-Infinity,Infinity,-Infinity,-Infinity];
  // The levels share a vertex buffer. Measure the indices actually drawn.
  for(const i of g.indices){
    const x=p[3*i],y=p[3*i+1],z=p[3*i+2];
    out[0]=Math.min(out[0],x);out[1]=Math.max(out[1],x);
    out[2]=Math.min(out[2],z);out[3]=Math.max(out[3],z);
    out[4]=Math.max(out[4],y);
  }
  return out;
}

test('All static packs decode as painted indexed meshes and retain every hull extent and mast peak',async()=>{
  const seen=new Set();
  for(const pack of vesselLodPacks){
    const models=await loadPack(pack),ids=vesselLodSources[pack].split(' ');
    assert.equal(models.size,ids.length*2);
    for(const id of ids){
      assert.ok(!seen.has(id),id);
      seen.add(id);
      const source=await loadSource(id);
      const expected=extent(source);
      const [mid,far]=[false,true].map(level=>{
        const style=vesselLodStyle(id,level);
        assert.equal(style.pack,pack);
        const mesh=models.get(style.key);
        assert.ok(mesh.indices.length>0&&mesh.indices.length<source.indices.length,style.key);
        assert.ok(mesh.indices.every(i=>i<mesh.color.count),style.key);
        assert.ok(mesh.normal.every(Number.isFinite),style.key);
        assert.deepEqual(extent(mesh),expected,style.key);
        return mesh;
      });
      assert.ok(far.indices.length<mid.indices.length,id);
      assert.ok(mid.position===far.position&&mid.color===far.color,id);
    }
  }
});

test('Eight horizontal masks ignore all submerged faces',()=>{
  const p=Float32Array.of(0,1,0,-1,0,-1,1,0,-1,0,0,1,-1,-1,0,1,-1,0,0,-1,1);
  const source={position:p,indices:[0,1,2,0,2,3,0,3,1],min:{z:-1},max:{z:1}};
  const extra={...source,indices:[...source.indices,4,5,6]};
  assert.deepEqual(overlap(source,[extra],64)[0],Array(8).fill(1));
});

test('Core hull paint comes from the near mesh and passes the waterline silhouette thresholds',async()=>{
  const pack=await loadPack('lodCore');
  for(const id of vesselLodSources.lodCore.split(' ')){
    const source=await loadSource(id);
    const levels=['mid-','far-'].map(s=>pack.get(s+id));
    const vertex=(g,i,shade=1)=>[g.position[3*i],g.position[3*i+1],g.position[3*i+2],
      ...[0,1,2].map(j=>Math.round(g.color.getComponent(i,j)*shade*65535))].join(',');
    const painted=new Set(Array.from({length:source.color.count},(_,i)=>vertex(source,i)));
    if(id==='cargo'||id==='jpFeeder'){
      // A shadow on the container base is the sole paint adjustment.
      const shaded=new Set();
      for(let i=0;i<source.color.count;i++){
        const y=source.position[3*i+1];
        if(Math.abs(y-10.62-Math.round((y-10.62)/2.641)*2.641)<.001)
          shaded.add(vertex(source,i,.46));
      }
      let shadows=0,windowIndices=0;
      const mid=levels[0],p=mid.position;
      for(let i=0;i<mid.color.count;i++){
        const v=vertex(mid,i);
        if(!painted.has(v)){
          assert.ok(shaded.has(v),id);
          shadows++;
        }
      }
      assert.ok(shadows>120,id);
      for(const i of mid.indices){
        const x=Math.abs(p[i*3]),y=p[i*3+1],z=p[i*3+2];
        if(Math.abs(x-9.985)<.001&&y>10.7&&y<28&&z>54&&z<71)windowIndices++;
      }
      assert.equal(windowIndices,6*5*2*6,id); // Six decks, five windows per side
    }else{
      for(let i=0;i<levels[0].color.count;i++)assert.ok(painted.has(vertex(levels[0],i)),id);
    }
    assert.ok(levels[1].indices.length/3<=1100,id);
    // Independent resolution from the 1024-pixel offline report.
    const means=overlap(source,levels,768).map(row=>row.reduce((a,b)=>a+b)/8);
    assert.ok(means[0]>=.954,id);
    assert.ok(means[1]>=(id==='shirahama' ? .954 : .896),id);
  }
});
