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
