import test from 'node:test';
import assert from 'node:assert/strict';
import {islandRank,islandQuery,chartIslands,islandNamesAllowed} from '../src/island-labels.js';

const own={x:0,z:0},sim={mode:'north',own};
const source=[{}, {light:true}, {port:true}, {inhabited:true}, {area:16}].map((r,id)=>({
  id,lon:139.75,lat:35.25,name:'島'+id,en:'Isle '+id,...r
}));
test('island labels · priority, range and optional hiding for unidentified and foreign states',()=>{
  assert.deepEqual(source.map(islandRank),[0,1,2,3,4]);
  let reads=0;
  const query=islandQuery(()=>{reads++;return [...source,{lon:null,lat:null}];});
  for(const extra of [{mode:'suez'},{syowa:true},{cover:true},{own:{...own,chartKey:'gibraltar'}}]){
    assert.equal(islandNamesAllowed({...sim,...extra}),false);
    assert.deepEqual(query({...sim,...extra},own,8,2),[]);
  }
  assert.deepEqual(query(sim,own,8,0),[]);
  assert.equal(reads,0);
  for(let i=0;i<5;i++)assert.deepEqual(query(sim,own,8,2).map(o=>o.rank),[4,3,2,1,0]);
  assert.equal(reads,1);
  assert.deepEqual(query(sim,own,8,1).map(o=>o.rank),[4,3,2,1]);
  assert.deepEqual(query(sim,own,180,2).map(o=>o.rank),[4]);
  assert.deepEqual(query(sim,own,180,3).map(o=>o.rank),[4,3]);
});
test('island labels · local projection and bounds belong to the current voyage',()=>{
  const route={chart:{toLocal:(x,y)=>({x:(x-139.75)*91000+851,z:(35.25-y)*111000+43})}};
  const query=islandQuery(()=>source);
  const west={route,geography:{bounds:[0,0,900,60]}};
  assert.deepEqual(query({...sim,west},own,5,2)[0].p,{x:851,z:43});
  assert.deepEqual(query({...sim,west:{...west,geography:{bounds:[0,0,400,60]}}},own,5,2),[]);
});
test('island labels · respect reserved chart features, edge, language, layer and tap target',()=>{
  const names=[];
  const f={w:880,h:500,m:.11,cx:0,cz:0,en:true,layers:{names:true},x:p=>440+p.x,y:p=>250+p.z,colors:{}};
  const ctx={save(){},restore(){},measureText:()=>({width:44}),strokeText(){},fillText:t=>names.push(t),fillRect(){}};
  const query=()=>[{p:{x:0,z:0},row:source[2]},{p:{x:-430,z:0},row:source[1]},{p:{x:130,z:0},row:source[4]}];
  const draw=()=>chartIslands(ctx,sim,f,x=>x!==440,query,2,(r,en)=>en?r.en:r.name);
  assert.deepEqual(draw(),[{x:570,y:250,dx:28,dy:13,row:source[4]}]);
  assert.deepEqual(names,['Isle 4']);
  f.layers.names=false;assert.deepEqual(draw(),[]);
});
