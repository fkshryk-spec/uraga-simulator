import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {harbours,harbourFacts,harbourKeys,harbourSummary,nearbyPorts,coordinates} from '../src/harbour-directory.js';

const find=id=>harbours.find(p=>p.id===id);
const read=name=>readFileSync(new URL('../docs/harbour-'+name+'.md',import.meta.url),'utf8');

test('The full port directory is searchable across the date line',()=>{
  for(const id of ['havana','tokyo','suva']){
    const places=nearbyPorts(find(id),Infinity);
    assert.equal(places.length,harbours.length);
    assert.ok(places.every(v=>v.metres<20016000));
    assert.equal(places[0].p.id,id);
  }
  const a=nearbyPorts({lat:30,lon:180},Infinity);
  const b=nearbyPorts({lat:30,lon:-180},Infinity);
  assert.deepEqual(a.map(v=>v.p.id),b.map(v=>v.p.id));
});

test('Helm card keeps four useful facts and the berth identity, with the full sources intact',()=>{
  assert.deepEqual(harbourSummary({}),[]);
  for(const p of harbours){
    const {fields,sources}=harbourFacts(p);
    const summary=harbourSummary(fields);
    assert.equal(new Set(summary).size,summary.length);
    assert.ok(summary.length<=4+Number(!!fields.berth),p.name);
    assert.equal(summary.length===0,Object.keys(fields).length===0,p.name);
    for(const k of summary)assert.ok(fields[k][2].every(i=>sources[i-1]?.[1]),p.name);
    for(const k of ['berth','length','depth','speed','pilot']){
      if(fields[k])assert.ok(summary.includes(k),p.name+' '+k);
    }
    assert.deepEqual(fields,harbourFacts(p).fields);
  }
  const tokyo=harbourFacts(find('tokyo')).fields;
  assert.deepEqual(harbourSummary(tokyo),['berth','length','depth','speed','pilot']);
  assert.ok(tokyo.vts&&tokyo.boarding&&tokyo.passenger);
});

test('Harbour directory has a unique, locatable entry for each indexed place',()=>{
  const index=read('guide');
  assert.ok(harbours.length>=187);
  assert.equal(new Set(harbours.map(p=>p.id.toLowerCase())).size,harbours.length);
  for(const p of harbours){
    assert.ok(p.name&&Math.abs(p.lat)<90&&Math.abs(p.lon)<180,p.id);
    const id='<a id="'+p.id.toLowerCase()+'"></a>';
    assert.ok(index.includes(id)&&index.includes(coordinates(p)),p.id);
    if(p.doc)assert.ok(read(p.doc).includes(id),p.id);
    assert.equal(nearbyPorts(p,.001).some(e=>e.p===p&&e.metres===0),true,p.name);
  }
});
test('Each displayed harbour fact has a grade and one or more real source references',()=>{
  for(const p of harbours){
    const {fields,sources,status}=harbourFacts(p);
    for(const [name,[v,grade,refs]] of Object.entries(fields)){
      assert.ok(harbourKeys[name]&&v.trim()&&refs.length,p.id+'/'+name);
      assert.ok(['一部確認','確認済み'].includes(grade));
      for(const i of refs){
        assert.ok(sources[i-1]?.[0],p.name);
        assert.match(new URL(sources[i-1][1]).protocol,/^https?:$/);
      }
    }
    if(status==='確認済み')for(const key of Object.keys(harbourKeys))assert.equal(fields[key][1],'確認済み');
  }
});
test('Actual berths stay separate from WPI port maxima and missing data',()=>{
  const empty=harbourFacts({id:'no-berth',wpi:[999,'Test',0,null,null,null,false,false,[]]});
  assert.equal(empty.status,'未確認');
  assert.deepEqual(empty.fields,{});
  const sample={id:'local',wpi:[999,'Test',14,380,52,12,true,true,[3]]};
  const generic=harbourFacts(sample);
  assert.match(generic.fields.depth[0],/最深値 14/);
  assert.equal(generic.fields.length,undefined);
  assert.equal(generic.status,'一部確認');
  const terminal=harbourFacts({...sample,fields:{berth:['A','確認済み',[1]]},sources:[['test','https://example.org']]});
  for(const k of ['length','depth','draft','loa'])assert.equal(terminal.fields[k],undefined);
  assert.equal(harbourFacts(find('havana')).fields.loa[1],'一部確認');
  for(const p of harbours)if(p.wpi)for(const n of p.wpi.slice(2,6))assert.ok(n===null||n>0);
});
test('All six Tokyo Bay ports include berth, pilot, traffic and speed references',()=>{
  for(const id of ['yokohama','tokyo','kawasaki','yokosuka','chiba','kisarazu']){
    const f=harbourFacts(find(id));
    for(const k of ['berth','length','depth','pilot','vts','speed'])assert.ok(f.fields[k],id+' '+k);
  }
  assert.ok(nearbyPorts({lat:35.45,lon:139.7},8).some(v=>v.p.id==='yokohama'));
  assert.deepEqual(nearbyPorts({lat:23.148,lon:-82.355},12).map(v=>v.p.id),['havana']);
});
test('Tatsumi has a separate cargo quay label and distinguishes the simulation from confirmed dimensions',()=>{
  const p=find('tatsumi');
  assert.equal(nearbyPorts({lat:35.64081,lon:139.81188},.1)[0].p,p);
  assert.equal(p.name,'東京港・辰巳ふ頭');assert.match(p.en,/Tatsumi/);
  const {fields,sources,status}=harbourFacts(p);
  assert.equal(status,'一部確認');
  assert.match(fields.berth[0],/NA～NM.*13船席.*模擬.*未確認/);
  assert.equal(fields.berth[1],'一部確認');
  assert.match(fields.length[0],/計1,040 m/);assert.match(fields.depth[0],/5\.0 m/);
  assert.match(fields.size[0],/1,000載貨重量トン/);assert.match(fields.cargo[0],/神津島/);
  assert.equal(fields.loa,undefined);assert.equal(fields.draft,undefined);
  assert.ok(harbourSummary(fields).includes('size'));
  assert.ok(sources.some(([,url])=>url.endsWith('/cargo/pdf/tatsumi_map.pdf')));
});
test('Panel and map keep the same facts when switching between sailing areas',()=>{
  for(const key of ['aomori','hakodate','maizuruEast','niigata','sendai','oarai','moji','takamatsu','osaka','nagoya','havana','everglades','mariel','miami','odesa','mariupol','darwin','cairns']){
    const p=find(key);
    const first=harbourFacts(p);
    assert.ok(Object.keys(first.fields).length,key);
    assert.deepEqual(harbourFacts(p),first);
  }
});
