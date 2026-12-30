import {test} from 'node:test';
import assert from 'node:assert/strict';
import {iceFields,iceRio,iceReport,iceShips,stepIce,fetchIce} from '../src/north-ice.js';
import {chart,initial,embark,advance,limits} from '../src/north-voyage.js';
import {routes} from '../src/north-routes.js';

const sep={route:'ne',lat:74,lon:130,epoch:Date.UTC(2026,8,7),ship:'container'};
const jan={...sep,epoch:Date.UTC(2026,0,7)};
const manual=(conc,opts={})=>iceReport({...sep,mode:'manual',manual:conc,...opts});

test('POLARIS 1.3 · tenths including open water, no bonus for assumed decay',()=>{
  const regime=[2,0,0,0,0,0,0,0,6,0,0,2];
  assert.equal(iceRio('PC6',regime),-6);
  assert.equal(iceRio('PC4',regime),8);
  assert.equal(iceRio('IA',regime),-22);
  assert.equal(iceRio('Arc7',regime),null);
  assert.equal(iceRio('PC6',regime.slice(1)),null);
  assert.equal(iceRio('PC6',regime.map(t=>t*10)),null);
  assert.equal(iceRio('PC6',[10,-1,1,...Array(9).fill(0)]),null);
});

test('Arctic passes are local, include permit, draught, western exception and mixed ice',()=>{
  assert.equal(iceReport({...jan,ship:'cargo'}).status,'航行不可');
  assert.equal(iceReport({...jan,ship:'lng',lon:72,formation:'solo'}).blocked,false);
  assert.equal(iceReport({...jan,ship:'lng',formation:'solo'}).blocked,true);
  assert.equal(iceReport({...jan,route:'nw'}).blocked,true);
  assert.equal(iceReport({...sep,permit:false}).blocked,true);
  // The modelled depth limit is advisory. Independently assessed ice,
  // visibility and permit restrictions still hold.
  assert.equal(iceReport({...sep,ship:'bulk',segment:'サンニコフ海峡'}).blocked,false);
  assert.equal(iceReport({...sep,ship:'bulk',segment:'カラ海'}).blocked,false);
  assert.equal(iceReport({...sep,visibility:90}).blocked,true);
  assert.equal(iceReport({...sep,ship:'warship'}).status,'情報不足');
  assert.equal(manual(NaN).status,'情報不足');
  const pc6={ship:'tanker',formation:'solo'};
  assert.ok(manual({conc:5,old:4},pc6).rio<manual({conc:5,old:0},pc6).rio);
  assert.equal(manual(0,pc6).rio,30);
  assert.ok(manual(0,pc6).speed>manual(5,pc6).speed);
});

test('Convoy count, stopping gap and order adapt to pressure and assistance',()=>{
  const light=manual(5),heavy=manual(8),extreme=manual({conc:9,pressure:.8});
  assert.deepEqual([light,heavy,extreme].map(r=>r.ships.length),[4,3,2]);
  assert.ok(light.spacing>=light.stopping&&light.spacing>heavy.spacing);
  assert.ok(light.speed>heavy.speed);
  assert.equal(heavy.status,'砕氷船護衛必須');
  assert.equal(manual(8,{formation:'solo'}).blocked,true);
  assert.equal(heavy.blocked,false);
  assert.ok(manual(8,{ship:'lng'}).ships[1].edge>0);
  assert.equal(manual(8,{formation:'tow'}).ships.length,2);
  for(const id of Object.keys(iceShips))for(const role of ['lead','merchant','tail'])for(const formation of ['solo','normal','assist','tow']){
    const {ships}=manual(5,{ship:id,role,formation});
    assert.equal(ships.filter(s=>s.own).length,1);
    assert.equal(ships.find(s=>s.own).offset,0);
    assert.ok(ships.every((s,i)=>Object.hasOwn(iceShips,s.id)&&(!i||s.offset<ships[i-1].offset)));
    if(role==='lead')assert.equal(ships[0].id,'breaker');
    if(role==='tail'&&id!=='breaker')assert.ok(ships.at(-1).own);
  }
});

test('Snow resistance, channel closure, release alongside and return after simulated stop',()=>{
  const manualIce={conc:9,pressure:.7,snow:.5};
  const ice=manual(manualIce,{formation:'assist'});
  assert.ok(manual(manualIce,{water:true}).speed>manual(manualIce,{water:false}).speed);
  const state={};
  const stopped=stepIce(state,ice,210,0,0);
  assert.equal(stopped.speed,0);
  assert.ok(stopped.rescuing);
  assert.ok(stopped.ships.some(s=>s.side>0&&s.id==='breaker'));
  const rejoin=stepIce(state,ice,280,0,0);
  assert.ok(rejoin.ships.every(s=>s.side===0));
  assert.ok(stepIce(state,ice,1,1,30).speed>0);
  assert.ok(ice.ships.every(s=>s.side===0));
});

test('ECCC GIOPS WMS extracts area-weighted volume cells, rejects fills, mismatched runs and expired forecasts',async()=>{
  const now=Date.now(),q={lat:74,lon:130,fetched:now,valid:now};
  const point=(key,value,run=now-6*3600000)=>({layer:'OCEAN.GIOPS.2D_'+key,features:[{
    geometry:{coordinates:[130,74]},properties:{time:new Date(now).toISOString(),value,
      dim_reference_time:new Date(run).toISOString()}}]});
  const fields={GL:point('GL',.6),GE:point('GE',.6),SDV:point('SDV',12),SIII:point('SIII',1e20)};
  const obs=iceFields(q,fields);
  assert.equal(obs.conc,6);
  assert.equal(obs.thickness,1);
  assert.equal(obs.snow,.2);
  assert.equal(obs.pressure,null);
  assert.equal(iceFields(q,{...fields,GL:point('GL',1e20)}),null);
  assert.equal(iceFields(q,{...fields,GE:point('GE',.5,now)}).thickness,null);
  const o={...sep,epoch:now,mode:'live',obs};
  assert.ok(iceReport(o).forecast);
  assert.match(iceReport({...o,epoch:now+4*3600000}).source,/推定/);
  assert.match(iceReport({...o,lon:131}).source,/未取得/);
  assert.equal(await fetchIce({...o,epoch:now-86400000}),null);
  assert.equal(await fetchIce({...o,signal:AbortSignal.abort()}),null);
});

test('September Arctic civilian convoy traverses full stages and date line at geographic scale',()=>{
  for(const route of routes.filter(r=>r.region==='ne'||r.region==='nw')){
    const track=chart(route),options=initial(track);
    assert.ok(!limits(options,track).error,route.id);
    const s=embark(options,track,Date.UTC(2026,8,7));
    for(let hours=0;hours<1000&&!s.done;hours++){
      advance(s,track,{},3600);
      assert.ok(Math.abs(s.lon)<=180&&Math.abs(s.lat)<90,route.id);
    }
    assert.ok(s.done,route.id+' '+s.segment+' '+s.alert);
    if(route.id==='ne')assert.ok(track.length>5500000&&s.elapsed>10*86400);
    if(route.id==='nw')assert.ok(track.length>4000000&&s.elapsed>8*86400);
  }
});

test('Snow clearing only loads a Blender worker on a snowy apron and stows it on departure',async()=>{
  const {registerHooks}=await import('node:module');
  const {readFileSync}=await import('node:fs');
  const T=await import('../vendor/three.module.min.js');
  const resolver=registerHooks({resolve(id,ctx,next){
    return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,ctx);
  }});
  const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
  const {rigCrew}=await import('../src/crew-model.js');
  resolver.deregister();
  const {snowPlow}=await import('../src/north-plow.js');
  const data=readFileSync(new URL('../assets/crew/mooring.glb',import.meta.url));
  const {scene}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'');
  const pier=new T.Group();
  let requests=0;
  const plow=snowPlow(T,pier,95,{crew:'kit',decode(){},readPack(){requests++;return ()=>rigCrew(T,scene);}});
  plow.update(1,0);assert.equal(requests,0);
  plow.update(2,.3);
  await new Promise(done=>setImmediate(done));
  assert.equal(requests,1);
  const worker=pier.getObjectByName('Quay');
  assert.ok(worker);
  plow.update(3,.8);
  const handle=worker.getObjectByName('Glove'),before=handle.position.clone();
  plow.update(4,.9);
  assert.ok(handle.position.distanceTo(before)>.01);
  assert.equal(requests,1);
  plow.dispose();
  assert.equal(pier.children.length,0);
});
