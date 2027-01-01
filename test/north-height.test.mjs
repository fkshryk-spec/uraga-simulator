import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
import * as T from '../vendor/three.module.min.js';
import {isLand,landElevation,landMeshHeight,loadLand,northLand} from '../src/north-land.js';

// A test-only tile with constant heights, including under the eastern
// half of the tile where the shoreline mask must leave open water.
function halfLand(value){
  const header=Buffer.from([0,0, 0,0, 0,0, 1,0]);
  const ring=Buffer.alloc(18);
  [4,0,32768,0,32768,0,0,65535,0].forEach((v,i)=>ring.writeUInt16LE(v,i*2));
  return gzipSync(Buffer.concat([header,Buffer.alloc(900,value),ring])).toString('base64');
}

test('Ocean relief · equal grid heights stay equal in every land palette',async()=>{
  const tile=halfLand(32);
  for(const id of ['is','cu','fk','ne']){
    await loadLand(id,()=>tile,{[id]:id});
    const scene=new T.Scene(),terrain=northLand(T,scene);
    try{
      terrain.update(.42,.37);
      assert.equal(landElevation(.42,.37),64);
      assert.equal(landElevation(.57,.37),64);
      assert.equal(isLand(.57,.37),false);
      assert.equal(landMeshHeight(.57,.37),null);
      for(const x of [.19,.31,.385,.42,.463]){
        assert.ok(Math.abs(landMeshHeight(x,.37)-64)<1e-5,id+' at '+x);
      }
      assert.ok(landMeshHeight(.499,.37)<64);
      for(const mesh of scene.children){
        const p=mesh.geometry.attributes.position;
        for(let i=0;i<p.count;i++)assert.ok(p.getY(i)<=64);
      }
    }finally{terrain.dispose();}
  }
});

test('Ocean relief · a missing height can expose the shore apron but cannot invent hills',async()=>{
  await loadLand('is',()=>halfLand(0),{is:'is'});
  const scene=new T.Scene(),terrain=northLand(T,scene);
  try{
    terrain.update(.42,.37);
    assert.equal(landElevation(.42,.37),0);
    assert.equal(landMeshHeight(.42,.37),1.55);
    for(const mesh of scene.children){
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++)assert.ok(p.getY(i)<=1.550001);
    }
  }finally{terrain.dispose();}
});

test('Ocean relief · sampled terrain never exceeds packaged metres or the shore lip',async()=>{
  for(const [id,lon,lat] of [['ne',33.055,68.982],['cu',-82.34279,23.13199],['jp',129.716,33.155]]){
    const read=k=>readFileSync(new URL('../assets/north/'+k+'.gz',import.meta.url),'base64');
    await loadLand(id,read,{[id]:id});
    const scene=new T.Scene(),terrain=northLand(T,scene);
    try{
      terrain.update(lon,lat);
      const step=111195,cos=Math.cos(lat*Math.PI/180);
      let count=0,retained=0;
      for(const m of scene.children){
        const p=m.geometry.attributes.position;
        for(let i=0;i<p.count;i++){
          const h=p.getY(i);
          if(h<=1.550001)continue;
          const a=lon+(m.position.x+p.getX(i)*m.scale.x)/(step*cos);
          const b=lat-(m.position.z+p.getZ(i))/step;
          const e=landElevation(a,b);
          assert.ok(h<=e+.01,id+' '+a+', '+b);
          count++;
          if(Math.abs(h-e)<.01)retained++;
        }
      }
      assert.ok(count>100&&retained>100,id);
    }finally{terrain.dispose();}
  }
});
