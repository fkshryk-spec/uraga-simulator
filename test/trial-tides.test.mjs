import test from 'node:test';
import assert from 'node:assert/strict';
import atlas from '../data/port-atlas.json' with {type:'json'};
import {makePortNetwork} from '../src/port-atlas.js';
import {trialPassages,appendTrialTides} from '../src/trial-tides.js';
import {streamAt} from '../src/passage-flow.js';

const epoch=Date.parse('2026-12-25T06:00+09:00');
const leg=(x,y,dy=.1)=>({path:[{nm:0,hours:0,xy:[x,y-dy]},{nm:12,hours:4,xy:[x,y+dy]}],kt:12});
const uraga=leg(139.75,35.25);

test('Interpolated ETA uses trial elapsed hours, not nominal speed, and finds Uraga between nodes',()=>{
  const before=structuredClone(uraga);
  const rows=trialPassages(uraga,epoch);
  assert.equal(rows.length,3);
  const p=rows[1];
  assert.equal(p.ms,epoch+7200000);assert.equal(p.nm,6);
  assert.equal(p.name,'浦賀水道');assert.equal(p.current.model,'SMOC');
  assert.equal(p.current.relative,'foul');
  assert.equal(p.current.v,streamAt(p.name,p.ms).v);
  assert.equal(p.tide.name,'横須賀');assert.equal(p.tide.cm,159);
  assert.equal(p.area[0],'浦賀・中ノ瀬');
  assert.deepEqual(uraga,before);
  const reverse=trialPassages(leg(139.75,35.25,-.1),epoch)[1];
  assert.equal(reverse.current.relative,'fair');
});

test('JCG predictions stop at their own coverage boundary even if a height is still available',()=>{
  const akashi=leg(135.01,34+37.4/60);
  const row=start=>trialPassages(akashi,start).find(p=>p.name==='明石海峡');
  assert.equal(row(epoch).current.forecast,true);
  const out=row(Date.parse('2027-01-01T00:00+09:00'));
  assert.equal(out.current,null);assert.ok(Number.isFinite(out.tide.cm));
  const later=trialPassages(uraga,Date.parse('2027-04-01'))[1];
  assert.equal(later.current,null);assert.equal(later.tide.cm,null);
  const h=trialPassages(leg(131+58/60,33+18/60),Date.parse('2027-01-01T05:46+09:00'))[1];
  assert.equal(h.name,'速吸瀬戸');assert.equal(h.current.v,-1.3);
});

test('Outside geographic coverage is distinct from missing height records',()=>{
  for(const p of trialPassages(leg(140,30),epoch)){
    assert.equal(p.current,null);assert.equal(p.tide,null);assert.equal(p.area,undefined);
  }
  const local=trialPassages(leg(139.75,35.25,.01),epoch,[]);
  assert.ok(local.every(p=>p.current&&p.tide===null));
  assert.deepEqual(trialPassages(null,epoch),[]);
  assert.deepEqual(trialPassages(uraga,NaN),[]);
});

test('509-port trial keeps the original departure, arrival and monotone passage times',()=>{
  const route=makePortNetwork(atlas)('YOK','OSA',{ship:{length:90,beam:18,draft:5,maxKnots:20},kt:13,epoch});
  const rows=trialPassages(route,epoch);
  assert.equal(rows[0].ms,epoch);
  assert.equal(rows.at(-1).ms,Math.round(epoch+route.hours*3600000));
  assert.ok(rows.some(p=>p.name==='浦賀水道'&&p.current.model==='SMOC'));
  assert.ok(rows.some(p=>p.name==='友ヶ島水道'&&p.current.forecast));
  assert.ok(rows.every((p,i)=>!i||p.ms>rows[i-1].ms));
});

test('A bilingual, read-only supplement without a second arrival control or flag table',()=>{
  const previous=globalThis.document;
  const element=tag=>({tag,children:[],append(child){this.children.push(child);},replaceChildren(){this.children=[];}});
  globalThis.document={createElement:element};
  try{
    const host=element('div');
    appendTrialTides(host,uraga,epoch,false);
    appendTrialTides(host,uraga,Date.parse('2028-01-01'),true);
    const [ja,en]=host.children.map(p=>JSON.stringify(p));
    assert.match(ja,/2026-12-25 08:00/);assert.match(ja,/SMOC推定/);assert.match(ja,/浦賀・中ノ瀬/);
    assert.match(en,/outside dates/);assert.match(en,/out of range/);
    assert.doesNotMatch(ja+en,/button|<table|NaN|undefined/);
  }finally{
    if(previous===undefined)delete globalThis.document;else globalThis.document=previous;
  }
});
