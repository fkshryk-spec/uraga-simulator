import test from 'node:test';
import assert from 'node:assert/strict';
import {warningSnapshot} from '../src/notice-refresh.js';
import {activeNotices,groupRows,regionalRows} from '../src/marine-notices.js';

const checkedAt='2026-12-31T02:45:00Z', t=Date.parse(checkedAt);
const n={tana:'04260147',area:'04',id:'147',sourceType:'warning',title:'試験',
  source:'https://invalid.example/',kind:'aid',points:[[136.82,35.01]],radiusM:0,issueDate:'2026-12-25',
  windows:[['2026-12-25T14:00:00+09:00',null]]};
const payload={version:1,checkedAt,regions:Array.from({length:11},(_,i)=>({area:String(i+1).padStart(2,'0'),listed:i===3?1:0,accepted:i===3?1:0})),activeTana:[n.tana],notices:[n]};
test('Regional warnings reject stale, incomplete, foreign and invalid data; links always target JCG',()=>{
  assert.equal(warningSnapshot(payload,t+8*3600000),undefined);
  assert.equal(warningSnapshot({...payload,regions:[]},t),undefined);
  for(const change of [{tana:'04260148'},{points:[[35,136]]},{windows:[['bad',null]]},{radiusM:-1}]){
    assert.deepEqual(warningSnapshot({...payload,notices:[{...n,...change}]},t).entries,[]);
  }
  assert.match(warningSnapshot(payload,t).entries[0].source,/^https:\/\/www1\.kaiho\.mlit\.go\.jp\/.*TANA=04260147&LANG=JP$/);
});
test('The active route plane and 0.5 NM limit apply to the HUD and chart. Withdrawal invalidates cached features.',()=>{
  const s={epoch:t,time:0,own:{x:100,z:100},west:{route:{chart:{toLocal:(x,y)=>({x:100+(x-136.82)*90000,z:100+(35.01-y)*111000})}}}};
  const feed=warningSnapshot(payload,t),find=()=>regionalRows(s,feed).find(r=>r.n.tana===n.tana);
  assert.equal(find().gap,0);
  s.own.x+=926;assert.ok(find().near);s.own.x+=.01;assert.ok(!find().near);
  const withdrawn=warningSnapshot({...payload,activeTana:[],notices:[]},t);
  assert.ok(!regionalRows(s,withdrawn).some(r=>r.n.tana===n.tana));
  s.time=28800;assert.equal(find(),undefined);
});
test('Separate reports remain separate; multiple shoals in a report count once',()=>{
  const item=id=>({n:{...n,id}}),list=[item('321-1'),item('321-2'),item('322')];
  assert.deepEqual(groupRows(list).map(g=>g.length),[2,1]);
  assert.deepEqual(activeNotices(t,{x:0,z:0},[]),[]);
});
test('Public connection policy permits the exact warning endpoint without broadening host access',async()=>{
  const {readFile}=await import('node:fs/promises');
  const html=await readFile(new URL('../src/shell.html',import.meta.url),'utf8');
  const client=await readFile(new URL('../src/notice-refresh.js',import.meta.url),'utf8');
  const url=client.match(/const path='([^']+)'/)[1];
  const allow=html.match(/connect-src ([^";]+)/)[1].split(/\s+/);
  assert.ok(allow.includes(url));
  assert.ok(!allow.includes(new URL(url).origin));
});
