import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {atlasCatalogue} from '../src/atlas-index.js';
import {loadLand,landElevation} from '../src/north-land.js';

const points=atlasCatalogue().filter(p=>p.route);
const read=k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64');

test('Detailed relief covers all ocean departure positions and has continuous block edges',async()=>{
  const regions=new Set(points.map(p=>p.route.region));
  let checked=0;
  for(const id of regions){
    const {detail}=await loadLand(id,read,{[id]:id});
    for(const {lon,lat,uid} of points.filter(p=>p.route.region===id)){
      const I=Math.floor(lon*30),J=Math.floor(lat*30);
      const block=detail.get(J*10800+I);
      assert.ok(block,uid);
      for(let j=0;j<=8;j++)for(let i=0;i<=8;i++){
        const sample=block.getUint16((j*9+i)*2,true);
        assert.equal(sample&127,127,uid);
        const actual=landElevation((I+i/8)/30,(J+j/8)/30);
        assert.ok(Math.abs(actual-(sample>>>7)**2/16)<1e-5,uid);
      }
      checked++;
    }
    for(const [key,block] of detail){
      const east=detail.get(key-(Math.round(key/10800)*10800)===5399?key-10799:key+1);
      const north=detail.get(key+10800);
      for(let i=0;i<=8;i++){
        assert.equal(block.getUint16(18*i+16,true),east?.getUint16(18*i,true)??0);
        assert.equal(block.getUint16(144+2*i,true),north?.getUint16(2*i,true)??0);
      }
    }
  }
  assert.equal(regions.size,13);
  assert.equal(checked,points.length);
});

test('A plausible coastal terrain source excludes the rejected elevation spikes over flat harbour water',async()=>{
  // The rejected trial contained roughly 342 m and 1173 m in these ports.
  const patches=[['cu',-97.241667,27.841667],['jp',141.808333,42.604167]];
  for(const [id,x,y] of patches){
    await loadLand(id,read,{[id]:id});
    assert.ok(landElevation(x,y)<50);
  }
});
