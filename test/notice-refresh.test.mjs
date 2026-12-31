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
  for(const change of [{tana:'04260148'},{points:[[35,136]]},{windows:[['bad',null]]},{radiusM:-1},{radiusM:null},{points:[]},{points:[[135,35],[136,36]]}]){
    assert.equal(warningSnapshot({...payload,notices:[{...n,...change}]},t),undefined);
  }
  assert.match(warningSnapshot(payload,t).entries[0].source,/^https:\/\/www1\.kaiho\.mlit\.go\.jp\/.*TANA=04260147&LANG=JP$/);
});
test('The active route plane and 0.5 NM limit apply to the HUD and chart. Withdrawal invalidates cached features.',()=>{
  const s={epoch:t,time:0,own:{x:100,z:100},west:{route:{chart:{toLocal:(x,y)=>({x:100+(x-136.82)*90000,z:100+(35.01-y)*111000})}}}};
  const feed=warningSnapshot(payload,t),find=()=>regionalRows(s,feed).find(r=>r.n.tana===n.tana);
  assert.equal(find().gap,0);
  s.own.x+=926;assert.ok(find().near);s.own.x+=.01;assert.ok(!find().near);
  const withdrawn=warningSnapshot({...payload,activeTana:[],notices:[],regions:payload.regions.map(r=>({...r,listed:0,accepted:0}))},t);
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


test('Viewport lookup covers its edges and the ship at a separate location',async()=>{
  const {indexNotices}=await import('../src/marine-notices.js');
  const points=Array.from({length:5000},(_,i)=>({vertices:[{x:i*60000,z:0}],extent:0}));
  const edge={vertices:[{x:648000,z:0}],extent:53000};
  const lookup=indexNotices([...points,edge]);
  const found=lookup({x:0,z:0},{cx:600000,cz:0,w:1200,h:750,m:1});
  assert.ok(found.has(points[0])&&found.has(edge)&&found.has(points[10]));
  assert.ok(found.size<10);
  const wide=lookup({x:0,z:0},{cx:0,cz:0,w:1200,h:750,m:0.00001});
  assert.ok(wide.has(edge)&&wide.has(points[1000])&&!wide.has(points[1002]));
});
test('Expired notices are searchable but neither current nor mistaken for a temporary break',async()=>{
  const {pastNotices,prepareNotice}=await import('../src/marine-notices.js');
  const ms=Date.parse('2027-01-01T00:05:00+09:00');
  assert.equal(pastNotices(ms-1,'936').length,0);
  assert.equal(pastNotices(ms,'９３６')[0].id,'936');
  assert.equal(pastNotices(ms,'968').length,0);
  const item=prepareNotice({...n,windows:[[checkedAt,'2026-12-31T02:50Z'],['2026-12-31T04:00Z','2026-12-31T05:00Z']]});
  assert.equal(pastNotices(t+1800000,'147',[item]).length,0);
});
