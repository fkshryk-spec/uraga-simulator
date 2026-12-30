import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import {routes} from '../src/north-routes.js';
import {isLand,nearestShore,landElevation,landMeshHeight,northLand,loadLand} from '../src/north-land.js';

const packs={jp:'jp',af:'af',cn:'cn',sa:'sa',me:'me',uk:'uk',no:'no',ak:'ak',ne:'ne',nw:'nw',is:'is',fk:'fk',cu:'cu'};
const read=name=>readFileSync(new URL('../assets/north/'+name+'.gz',import.meta.url),'base64');

for(const region of Object.keys(packs)){
  test('Ocean '+region+' · the packaged shore mask does not block the model centreline',async()=>{
    const data=await loadLand(region,read,packs);
    assert.ok(data.tiles.size>(region==='jp'?34:100)&&data.overview.length);
    const tracks=routes.filter(r=>r.region===region);
    assert.ok(tracks.length);
    for(const route of tracks){
      const p=route.points;
      for(let i=1;i<p.length;i++){
        const [x,y]=p[i-1],[X,Y]=p[i];
        const dx=(X-x+540)%360-180,dy=Y-y;
        const n=Math.max(1,Math.ceil(Math.hypot(dx*Math.cos((y+Y)*Math.PI/360),dy)*111195/50));
        for(let j=0;j<=n;j++){
          const lon=x+dx*j/n,lat=y+dy*j/n;
          if(isLand(lon,lat))assert.fail(route.id+' leg '+i+' hit land at '+lon+','+lat);
        }
      }
    }
  });
}
test('Ocean terrain · floating origin across the date line, finite vertices and cleanup',async()=>{
  await loadLand('ne',read,packs);
  const scene=new T.Scene(),land=northLand(T,scene);
  for(const [lon,lat] of [[179.99,70.98],[-179.99,70.98],[33.055,68.982]]){
    land.update(lon,lat,.5);
    for(const mesh of scene.children){
      assert.ok(Math.abs(mesh.position.x)<60000);
      assert.ok(mesh.geometry.attributes.position.array.every(Number.isFinite));
      assert.ok(mesh.geometry.index.array.every(i=>i<mesh.geometry.attributes.position.count));
    }
  }
  assert.ok(scene.children.length&&nearestShore(33.055,68.982,100));
  assert.ok(landElevation(33.17,68.98)>0);
  assert.ok(landMeshHeight(33.17,68.98)>0);
  land.dispose();
  assert.equal(landMeshHeight(33.17,68.98),null);
  assert.equal(scene.children.length,0);
});
test('Ocean geography · a superseded request cannot change the active shore mask',async()=>{
  await loadLand('nw',read,packs);
  let release;
  const first=loadLand('is',()=>new Promise(done=>{release=done;}),packs);
  await loadLand('cu',read,packs);
  release(read('is'));await first;
  assert.ok(isLand(-82.35,23.13));
  assert.ok(!isLand(-82.34279,23.13199));
});
