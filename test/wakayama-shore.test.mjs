import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {decodeLand,isLand,loadLand} from '../src/north-land.js';
import {routes} from '../src/north-routes.js';
import {project} from '../src/coordinates.js';
import {westCoast} from '../src/western.js';

const bytes=readFileSync(new URL('../assets/north/jp.gz',import.meta.url));
const key=34*360+135;
test('Wakayama apron patch preserves both joins and skips a changed source ring',()=>{
  const raw=Uint8Array.from(gunzipSync(bytes)).buffer;
  const before=decodeLand('other',raw).tiles.get(key);
  const after=decodeLand('jp',raw).tiles.get(key);
  assert.equal(after.rings.length,before.rings.length+1);
  const index=before.rings.findIndex(r=>r.xy.length===3244);
  const a=before.rings[index].xy,b=after.rings[index].xy;
  assert.deepEqual(b.slice(0,1060),a.slice(0,1060));
  assert.deepEqual(b.slice(-(a.length-1104)),a.slice(1104));
  const start=before.heights.byteOffset+900+before.rings.slice(0,index).reduce((n,r)=>n+2+r.xy.length*2,0)+2;
  for(const i of [529,552]){
    const copy=raw.slice(0),view=new DataView(copy),at=start+i*2;
    view.setUint16(at,view.getUint16(at,true)+1,true);
    assert.deepEqual(decodeLand('jp',copy).tiles.get(key).rings,decodeLand('other',copy).tiles.get(key).rings);
  }
});

test('Wakayama works and breakwater are land on both maps, both Shibushi legs stay offshore',async()=>{
  await loadLand('jp',()=>bytes.toString('base64'),{jp:'jp'});
  const {index}=westCoast();
  function check(x,y,expected){
    const p=project(x,y);
    assert.equal(isLand(x,y),expected);
    assert.equal(!!index.inland(p.x,p.z),expected);
  }
  check(135.10505794,34.25248065,true);
  check(135.09643,34.23732,true);
  check(135.095,34.248,false);
  for(const id of ['jp-shibushi','jp-shibushi-back']){
    const {points}=routes.find(r=>r.id===id);
    const n=points.findIndex(p=>p[2]==='友ヶ島水道');
    assert.ok(n>0&&n<points.length-1);
    for(const dir of [-1,1]){
      const [x,y]=points[n],[u,v]=points[n+dir];
      for(let j=0;j<=512;j++)check(x+(u-x)*j/512,y+(v-y)*j/512,false);
    }
  }
});
