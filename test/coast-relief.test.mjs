import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';

// Counts and fingerprints of the original polygon/DEM pairs (no run-time filtering).
const snapshots={
  ryukyu:[13,39,0,'f80fb15c1fc3381844a70f620acc2f01d07faf0da4c7c9e204c061dd8ab0ba43'],
  syowa:[1,643,0,'093ff752edcd813abc56e77cd1beeed77369814022e4acb97ec88658fde416a0'],
  tsushimaRun:[3,13,0,'c9535422f68dc1b27d148b6b5192244b3074478ae939cf1f9e7d2f31e46a000c'],
  ikiTsushima:[3,296,0,'aa9b3d745a55c9ee7f6f9097e3d83d6c5e301487ae4e20bfffa6448acd7a52c5'],
  sadoRun:[3,103,0,'e12c4f2890f43a7a3ca1fc0bf3a425e64c156dd2a867bf71f7df3ca9d83a921f'],
  izuRun:[8,617,0,'26c5f53f8a12e7d6248aede2114f44056794a36ac0300059074ca063f1e44966'],
  ogasawara:[6,655,0,'6f2f550bf0a35964129c97d8e01e1dcae6e137fd7fa5c9cfc93e566a19163ad9'],
  iwoto:[4,0,0,'878eccd84d581627dc2a9170670922e698215c53db0f9eda0de564d653509026'],
  minamitori:[4,654,0,'80d6e7c55b58535e01123e68fe407f8094b5587338fa7bed872d1107721be79e']
};
const contains=(x,y)=>g=>x>=g.lon[0]&&x<=g.lon.at(-1)&&y>=g.lat.at(-1)&&y<=g.lat[0];
const digest=object=>createHash('sha256').update(JSON.stringify(object)).digest('hex');
for(const [key,[n,before,after,hash]] of Object.entries(snapshots)){
  test(key+' preserves original vertices and primary grids, adds only traceable elevation patches',()=>{
    const {polygons,elevation:{grids}}=JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url),'utf8'));
    const original=grids.slice(0,n);
    const previous=structuredClone(polygons);
    if(key==='ryukyu'){
      // Undo only the two documented pontoon-site corrections. The original
      // checksum below still pins every other vertex and every primary grid.
      const n=previous[802],k=previous[858];
      const i=n.findIndex(([x,y])=>x===130.992007&&y===30.732203);
      const j=k.findIndex(([x,y])=>x===130.56358&&y===31.590705);
      assert.ok(i>=0&&j>=0);
      assert.deepEqual(n.splice(i+1,7),[[130.991364,30.73196],[130.990028,30.731457],
        [130.989792,30.731637],[130.989363,30.731212],[130.988606,30.730664],
        [130.987684,30.729986],[130.987393,30.730064]]);
      assert.deepEqual(k.splice(j+1,1,[130.564108,31.590716],[130.564112,31.590619],
        [130.563588,31.590605]),[[130.56358,31.590605]]);
    }
    if(key==='izuRun'||key==='ogasawara'){
      // Independently pin the WA-derived new shoreline, then check that
      // removing these exact points recovers every original vertex.
      const ring=previous[key==='izuRun'?491:0];
      const i=ring.findIndex(([lon,lat])=>lon===139.627132&&lat===33.879965);
      assert.ok(i>=0);
      const segment=ring.splice(i+1,237);
      assert.equal(digest(segment),'9e821b6ba8e8120711147c55ee29df4f219c8be7e076f7952327b440cecaf112');
      assert.ok(segment.every(([lon,lat])=>lon>=139.627132&&lat>33.860153&&lat<33.879965));
      assert.ok(Math.max(...segment.map(p=>p[0]))>139.6319);
    }
    if(key==='iwoto'){
      // Two triangles left where the coarse coast was cropped against the
      // detailed island. Restore only these fragments to verify the old hash.
      previous.unshift([[141.289561,24.726955],[141.289591,24.731],[141.296673,24.731]],
        [[141.364,24.776955],[141.364,24.780025],[141.365489,24.777737]]);
    }
    assert.equal(digest([previous,original]),hash);
    const outside=gs=>polygons.filter(p=>!p.some(([x,y])=>gs.some(contains(x,y))));
    assert.equal(outside(original).length,before);
    assert.equal(outside(grids).length,after);
    if(key==='ikiTsushima'){
      const g=grids.find(contains(...polygons[807][0]));
      assert.equal(g.pixels[0],'N34E130');
      // The offshore ring still has no positive DSM sample. Do not fill it.
      assert.equal(g.h[(Math.round((35-34.24206)*3600)-2638)*g.lon.length+Math.round(.05052*3600)-144],0);
      assert.equal(Math.max(...g.h),240);
    }
    if(key==='izuRun'||key==='ogasawara'){
      // The clipped eastern rim falls just outside the original DEM.
      // Verify the first adjoining cell uses the full-resolution sample.
      const edge=grids.find(contains(139.627132,33.879965));
      assert.equal(edge.pixels[0],14);
      assert.equal(edge.h[5*edge.lon.length+5],0);
      assert.ok(Math.max(...edge.h)>250);
      assert.equal(grids.find(contains(139.601212,33.901054)).pixels[0],14);
    }
    for(const {source,h,lon,lat,counts,pixels} of grids.slice(n)){
      assert.equal(source,'coast-dem-v1');
      assert.equal(h.length,lon.length*lat.length);
      assert.equal(h.length,Object.values(counts).reduce((a,b)=>a+b));
      assert.ok(h.every(x=>Number.isInteger(x)&&x>=-11000&&x<=8900)&&h.some(x=>x>0));
      assert.ok(lon.length>=2&&lon.every((x,i)=>!i||x>lon[i-1]));
      assert.ok(lat.length>=2&&lat.every((y,i)=>!i||y<lat[i-1]));
      const [z,x,y,step]=pixels;
      if(z==='N34E130'){
        assert.equal(key,'ikiTsushima');
        assert.equal(h.length,counts.glo30);
        assert.ok(lon.every((u,i)=>Math.abs(130+(x+i)/3600-u)<1e-7));
        assert.ok(lat.every((v,i)=>Math.abs(35-(y+i)/3600-v)<1e-7));
      }else if(z==='E039'){
        assert.equal(key,'syowa');
        assert.equal(h.length,counts.glo90);
        assert.deepEqual([lon[105],lat[69],h[69*lon.length+105]],[39.5833333,-69.0066667,23]);
      }else{
        assert.ok(lon.every((u,i)=>Math.abs((x+step*i+.5)/(256<<z)*360-180-u)<1e-7));
        assert.ok(lat.every((v,i)=>Math.abs(Math.atan(Math.sinh(Math.PI*(1-2*(y+i*step+.5)/(256<<z))))*180/Math.PI-v)<1e-7));
      }
    }
  });
}

test('The northern Black Sea label is kept in its home chart, not the shorter Red Sea passage',()=>{
  const chart=key=>JSON.parse(readFileSync(new URL('../data/'+key+'.json',import.meta.url),'utf8'));
  const near=chart('redSea'),home=chart('blackFree');
  const id=p=>p.lon===35.39&&p.lat===45.026;
  assert.equal(near.ports.some(id),false);
  assert.equal(home.ports.filter(id).length,1);
  for(const {lon,lat} of near.ports){
    assert.ok(near.elevation.grids.some(contains(lon,lat)));
  }
});

test('Izu mainland stops have a local DEM and nearby rendered shore vertices',async()=>{
  const hook=registerHooks({resolve(id,ctx,next){return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);}});
  const {westLand}=await import('../src/west-land.js');
  hook.deregister();
  const s=startWest(ships,'izuRun',undefined,'archive',0),chart=s.west.route.chart;
  const land=westLand(new T.Scene(),s.west.geography);
  for(const name of ['東京・竹芝','横浜・大さん橋']){
    const {lon,lat}=chart.ports.find(p=>p.name===name);
    const grid=chart.elevation.grids.find(contains(lon,lat));
    assert.equal(grid.pixels[0],12);
    assert.ok(grid.counts.gsi>0&&grid.counts.glo90>0);
    assert.ok(Math.max(...grid.h)<40); // reject Tokyo waterfront spikes
    const p=chart.toLocal(lon,lat);
    land({position:{...p,y:70}},s.own,true,false);
    let peak=-Infinity;
    for(const {mesh} of land.tiles)if(mesh?.visible){
      const v=mesh.geometry.attributes.position;
      for(let i=0;i<v.count;i++)if(Math.hypot(v.getX(i)-p.x,v.getZ(i)-p.z)<=600)peak=Math.max(peak,v.getY(i));
    }
    assert.ok(peak>=2&&peak<40,name+' '+peak);
  }
});

for(const key of ['izuRun','ogasawara'])test(key+' Mikura east shore matches contact mesh and leaves the through route clear',async()=>{
  const hook=registerHooks({resolve(id,ctx,next){return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);}});
  const {westLand}=await import('../src/west-land.js');
  hook.deregister();
  const s=startWest(ships,key,key==='izuRun'?'izu118':undefined);
  const {geography,path}=s.west,point=geography.toLocal;
  const centre=point(139.630,33.87),scene=new T.Scene();
  const land=westLand(scene,geography);
  land({position:{...centre,y:100}},s.own,true,false);
  scene.updateMatrixWorld(true);
  const meshes=land.tiles.filter(t=>t.mesh?.visible).map(t=>t.mesh);
  for(const [lon,dry] of [[139.626,true],[139.628,true],[139.630,true],[139.633,false],[139.64,false]]){
    const {x,z}=point(lon,33.87);
    assert.equal(s.coast.inland(x,z),dry);
    assert.equal(s.coast.ground({x,z,heading:0,spec:{length:3,beam:1}}),dry);
    const ray=new T.Raycaster(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));
    const hit=ray.intersectObjects(meshes,false)[0];
    assert.equal(!!hit,dry,lon+' mesh');
    if(dry)assert.ok(hit.point.y>2.1,lon+' land height');
  }
  let checked=0;
  for(let i=1;i<path.length;i++){
    const p=path[i-1],dx=path[i].x-p.x,dz=path[i].z-p.z,n=Math.ceil(Math.hypot(dx,dz)/10);
    for(let j=0;j<=n;j++){
      const x=p.x+dx*j/n,z=p.z+dz*j/n;
      if(Math.hypot(x-centre.x,z-centre.z)>35000)continue;
      checked++;
      assert.ok(!s.coast.ground({x,z,heading:Math.atan2(dx,-dz),spec:s.own.spec}));
    }
  }
  assert.ok(checked>3000);
});
