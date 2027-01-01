import test from 'node:test';
import assert from 'node:assert/strict';
import atlas from '../data/port-atlas.json' with {type:'json'};
import {makePortNetwork,nauticalMiles,estimatedArrival,routeReferences} from '../src/port-atlas.js';

test('JCG 2022 port and district IDs are distinct and on one water graph',()=>{
  const {ports,nodes,edges}=atlas;
  assert.equal(ports.length,509);
  assert.equal(new Set(ports.map(p=>p[0])).size,509);
  assert.equal(new Set(ports.map(p=>p[4])).size,509);
  const graph=nodes.map(()=>[]);
  for(const [a,b] of edges){
    assert.ok(a!==b&&nodes[a]&&nodes[b]);
    assert.ok(nauticalMiles(nodes[a],nodes[b])<4);
    graph[a].push(b);graph[b].push(a);
  }
  const seen=new Set([ports[0][4]]);
  for(const i of seen)for(const j of graph[i])seen.add(j);
  for(const [id,ja,pref,en,idx,seed,kind] of ports){
    assert.match(id,/^[A-Z0-9]{3}$/);
    assert.ok(ja&&pref&&en&&seen.has(idx),id);
    assert.equal(Boolean(seed),kind!=='est');
  }
});
test('Reviewed offshore candidates stay near their own district, while remaining estimates',()=>{
  // Loose geographic regression bounds in degrees, not pilotage or legal limits.
  const seeds=JSON.parse(readFileSync(new URL('../scripts/port-atlas-seeds.json',import.meta.url),'utf8'));
  for(const [code,west,east,south,north] of [
    ['YAG',134.69,134.74,34.73,34.78], // Himeji, not Akashi or Iwate
    ['SGA',133.10,133.15,33.04,33.08], // Kuroshio, Kochi
    ['SNJ',136.99,137.01,34.685,34.70], // north of Shinojima
    ['HMC',138.30,138.32,37.80,37.825], // Hamochi River, Sado
    ['FTX',137.10,137.13,36.785,36.81] // Shinminato, Toyama
  ]){
    const row=atlas.ports.find(p=>p[0]===code);
    const [lon,lat]=atlas.nodes[row[4]];
    assert.ok(lon>=west&&lon<=east&&lat>=south&&lat<=north,code);
    assert.equal(row[6],'est');
    assert.deepEqual(seeds.find(p=>p[0]===code)[4],[lon,lat]);
  }
});

test('Offshore plans have no invented endpoints, monotonically increasing NM and reciprocal mileage',()=>{
  const plan=makePortNetwork(atlas);
  assert.equal(plan('YOK','YOK'),null);
  assert.equal(plan('absent','TYO'),null);
  for(const [a,b] of [['YOK','TYO'],['TKX','UKB'],['KNM','OSA'],['NMX','KNM']]){
    const {nm,path}=plan(a,b);
    assert.ok(Math.abs(nm-plan(b,a).nm)<1e-6);
    assert.equal(path[0].nm,0);
    assert.equal(path.at(-1).nm,nm);
    assert.ok(nm>=nauticalMiles(path[0].xy,path.at(-1).xy)-1e-8);
    for(let i=1;i<path.length;i++)assert.ok(path[i].nm>path[i-1].nm);
  }
});

test('Arrival tide lookup uses destination, cruise rate and voyage clock across midnight',()=>{
  const route=makePortNetwork(atlas)('YOK','TYO'), epoch=Date.parse('2027-01-01T23:55:20+09:00');
  const {lon,lat,ms}=estimatedArrival(route,12,epoch);
  assert.deepEqual([lon,lat],route.path.at(-1).xy);
  assert.ok(ms>Date.parse('2027-01-02T00:00:00+09:00'));
  assert.equal(ms-epoch,Math.round(route.nm*300000));
  const nearby=routeReferences(route.path);
  assert.deepEqual(nearby.map(p=>p.area[1]),['Keihin / Yokohama','Keihin / Kawasaki','Keihin / Tokyo']);
  assert.ok(nearby.every(p=>p.signals.length>0&&p.nm<=route.nm));
});

import {portReview,timeOnLeg,legReview} from '../src/port-atlas-review.js';
import ships from '../data/ships.json' with {type:'json'};
import {readFileSync,existsSync} from 'node:fs';

test('Every port has an evidence record and CSV row, without nearest-point identity guesses',()=>{
  const idx=atlas.audit.index;
  assert.deepEqual(Object.keys(idx).sort(),atlas.ports.map(x=>x[0]).sort());
  const csv=readFileSync(new URL('../data/port-atlas-status.csv',import.meta.url),'utf8');
  const ids=Array.from(csv.matchAll(/^"JP ([A-Z0-9]{3})",/gm),m=>m[1]);
  assert.deepEqual(ids,atlas.ports.map(p=>p[0]));
  assert.equal(Object.values(idx).filter(r=>r.refs).length,46);
  for(const row of Object.values(idx)){
    assert.ok(Number.isFinite(row.offset)&&row.offset>=0);
    assert.ok(row.close[0]&&Number.isFinite(row.close[1]));
    assert.equal(portReview(row,ships.container).length,row.refs?.length??0);
    if(row.aid)assert.ok(row.aid[2]<=5556);
    if(row.dock){
      const id=row.dock[1];
      assert.ok(['src/'+id+'.js','data/'+id+'.json'].some(p=>existsSync(new URL('../'+p,import.meta.url))));
    }
  }
  assert.ok(idx.FKY.refs&&!idx.FYM.refs);
  assert.ok(!idx.HTK.dock);
  assert.equal(idx.KNM.refs.length,5);
});
test('Named depths apply to documented facilities only and do not become port-wide limits',()=>{
  const facts=portReview(atlas.audit.index.MAI,ships.container);
  assert.deepEqual(facts.map(r=>r.space.depth),[10,9]);
  assert.equal(facts[1].atBerth,null);
  assert.ok(facts[0].checks.length>0);
  const osaka=portReview(atlas.audit.index.OSA,ships.container)[0];
  assert.ok(osaka.facts.fields.depth);
  assert.equal(osaka.atBerth,null);
  assert.equal(osaka.checks.length,0);
  assert.equal(portReview(atlas.audit.index.AOM,ships.container)[0].atBerth,7.5);
});
test('Direction, possible crossing, beam and overlapping speed sectors use edge-specific data',()=>{
  const spans=[['uraga',0,.5,1,false],['nakanose',.4,.75,1,false],['irago',.75,1,0,true]];
  const t=timeOnLeg(24,24,spans);
  assert.equal(t.limitedNm,18);
  assert.equal(t.hours,1.75);
  assert.equal(timeOnLeg(24,10,spans).hours,2.4);
  assert.equal(timeOnLeg(10,18,[['bisanNorth',0,1,1,false]]).limitedNm,0);
  const fixture={audit:{controls:{1:spans},nearby:{}},clearance:{1:10}};
  const a=legReview(fixture,1,1,ships.container,24,24,0);
  assert.ok(a.beamRisk&&!a.wrong);
  const b=legReview(fixture,1,-1,{beam:6},24,24,0);
  assert.ok(!b.beamRisk&&b.wrong);
  for(const [key,rows] of Object.entries(atlas.audit.controls)){
    assert.ok(atlas.edges[key]);
    for(const [,lo,hi,dir] of rows)assert.ok(lo>=0&&hi<=1&&lo<hi&&[-1,0,1].includes(dir));
  }
});
test('Real graph plans keep penalties out of mileage and retain the speed-adjusted ETA',()=>{
  const epoch=Date.parse('2027-01-01T00:00:00Z');
  const r=makePortNetwork(atlas)('YOK','TKX',{ship:ships.container,kt:18,epoch});
  assert.ok(r.hours>r.nm/18);
  const nm=r.path.slice(1).reduce((s,p,i)=>s+nauticalMiles(p.xy,r.path[i].xy),0);
  assert.ok(Math.abs(nm-r.nm)<1e-6);
  assert.ok(r.path.some(p=>p.leg?.alerts.length));
  assert.equal(estimatedArrival(r,18,epoch).ms,Math.round(epoch+3600000*r.hours));
});
