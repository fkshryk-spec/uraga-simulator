// Run from the project root with Node.js 24 after building docs.
// Exercise one departure per route. No screenshot, network or GPU is needed.
import {registerHooks} from 'node:module';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname} from 'node:path';
import {strict as assert} from 'node:assert';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import terrain from '../data/terrain.json' with {type:'json'};
import {splitAreas,packFile} from '../build-areas.mjs';

process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const target=fileURLToPath(new URL('../../../work/world-kit/routes.json',import.meta.url));
const {initial,packs}=splitAreas();
const page=readFileSync('docs/index.html','utf8');
const store={...initial,areaPacks:Object.fromEntries(Object.keys(packs).map(key=>[key,key]))};
// Match the browser's initially empty objects. Load data from the on-disk
// release candidate only after comparing its exact bytes and SRI reference.
const virtual='data:text/javascript,'+encodeURIComponent(Object.keys(store)
  .map(key=>'export const '+key+'=globalThis.routeAuditStore.'+key).join(';'));
globalThis.routeAuditStore=store;
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='#area-data')return {shortCircuit:true,url:virtual};
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(id,ctx);
}});
const {startWest,itineraries,releaseWestCoast}=await import('../src/western.js');
const {tick,STEP}=await import('../src/simulation.js');
const {westLand}=await import('../src/west-land.js');
const {createAreaLoader,routePacks}=await import('../src/area-loader.js');
hook.deregister();
delete globalThis.routeAuditStore;
const verified=new Set();
const load=createAreaLoader(store,async id=>{
  const {file,integrity,body}=packFile(id,packs[id]);
  assert.ok(page.includes('areas/'+file)&&page.includes(integrity),'Missing pack reference '+id);
  const data=readFileSync('docs/areas/'+file,'utf8');
  assert.equal(data===body,true,'Stale area file '+file);
  verified.add(id);
  return JSON.parse(data.slice('document.currentScript.areaData='.length,-2));
});

function geometryCheck(geometry){
  const position=geometry.attributes.position,index=geometry.index;
  assert.ok(position.count&&index?.count%3===0,'Empty or nontriangular geometry');
  for(const n of position.array)if(!Number.isFinite(n))throw Error('Non-finite vertex');
  for(const n of index.array)if(n>=position.count)throw Error('Invalid index');
  return index.count/3;
}
const tokyo=new T.BufferGeometry();
tokyo.setAttribute('position',new T.Float32BufferAttribute(terrain.positions,3));
tokyo.setIndex(terrain.indices);
const baseTriangles=geometryCheck(tokyo);
const rows=[];
for(const [mode,route] of Object.entries(itineraries)){
  const row={mode,name:route.name,packs:routePacks(mode),started:false,terrain:false};
  rows.push(row);
  let land;
  try{
    if(load.retain(mode).includes('west'))releaseWestCoast();
    await load(mode);
    // startWest defaults to an escort for domestic routes. The two
    // restricted offshore courses require a civilian vessel in the UI.
    const sim=startWest(ships,mode,['iwoto','minamitori'].includes(mode)?'container':undefined);
    const geo=sim.west.geography;
    row.chart=geo.mode??'west';
    row.ship=Object.keys(ships).find(id=>ships[id]===sim.own.spec);
    assert.equal(sim.mode,mode);
    assert.ok(sim.west.path.length>=2&&geo.polygons.length,'Empty route or coastline');
    row.rings=geo.polygons.length;
    for(let i=0;i<60;i++)tick(sim);
    assert.equal(sim.ended,null,'Simulation stopped: '+sim.ended);
    assert.ok(Math.abs(sim.time-60*STEP)<1e-6&&[sim.own.x,sim.own.z,sim.own.heading].every(Number.isFinite));
    row.started=true;
    if(geo.mode==='bay'){
      row.layer='terrain.json';
      row.triangles=baseTriangles;
    }else{
      row.layer='westLand';
      const scene=new T.Scene(),camera=new T.PerspectiveCamera();
      camera.position.set(sim.own.x,16,sim.own.z);
      land=westLand(scene,geo);
      land(camera,sim.own,true,false);
      assert.equal(scene.userData.coastalLand,land);
      row.tiles=land.tiles.length;
      const active=land.tiles.filter(tile=>tile.mesh?.visible);
      row.nearTiles=active.length;
      row.triangles=active.reduce((n,t)=>n+geometryCheck(t.mesh.geometry),0);
      if(!row.triangles&&land.tiles.length){
        // A blue-water start may have no visible coastline. Exercise the
        // nearest coast tile separately, without teleporting the ship.
        const near=land.tiles.toSorted((a,b)=>camera.position.distanceToSquared(new T.Vector3(a.x,0,a.z))-
          camera.position.distanceToSquared(new T.Vector3(b.x,0,b.z)))[0];
        camera.position.set(near.x,16,near.z);
        land(camera,sim.own,true,false);
        row.probeTriangles=land.tiles.reduce((n,t)=>n+(t.mesh?.visible?geometryCheck(t.mesh.geometry):0),0);
      }
    }
    assert.ok(row.triangles||row.probeTriangles,'No terrain triangles');
    row.terrain=true;
  }catch(e){
    row.error=String(e.message).slice(0,240);
    console.error(mode,e.stack.split('\n').slice(0,3).join(' '));
  }finally{land?.dispose();}
}
const count=test=>rows.filter(test).length;
const result={
  scope:'itineraries の全設定。硫黄島と南鳥島は民間コンテナ船、他は startWest 既定船。各航路の既定地点から AIS 取得なしで60回更新。配布候補の海域ファイルと元データの一致、岸線と地形の頂点・三角形を検査。',
  limit:'東京湾は共有の地形データを検査。他海域は Three.js で出航付近の地形を構築し、沖合で地形がない場合は最寄りの陸地でも検査。ブラウザの表示、材質、個々の建物や全区間の航行は対象外。',
  total:rows.length,started:count(r=>r.started),terrain:count(r=>r.terrain),
  tokyo:count(r=>r.layer==='terrain.json'),westLand:count(r=>r.layer==='westLand'),
  secondaryProbes:count(r=>r.probeTriangles),packs:verified.size,failed:count(r=>r.error),routes:rows
};
mkdirSync(dirname(target),{recursive:true});
writeFileSync(target,JSON.stringify(result,null,2)+'\n');
console.log(JSON.stringify({...result,routes:undefined}));
if(result.failed||!result.total)process.exitCode=1;
