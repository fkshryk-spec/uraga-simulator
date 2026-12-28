import test from 'node:test';
import assert from 'node:assert/strict';
import {portAreas} from '../src/ports.js';
import {foreignAudit} from '../src/foreign-audit.js';

const fields=['speed','pilot','vts','size','boarding'];
test('foreign harbour audit covers each foreign harbour exactly once with attributable fields',()=>{
  const keys=Object.keys(portAreas).filter(id=>!portAreas[id].domestic).sort();
  assert.deepEqual(Object.keys(foreignAudit).sort(),keys);
  for(const id of keys){
    const row=foreignAudit[id];
    assert.equal(row.name,portAreas[id].label[0],id);
    assert.ok(['未確認','部分確認','確認済み'].includes(row.status),id);
    for(const key of fields){
      const item=row[key];
      if(item===null)continue;
      assert.ok(item.note?.trim(),id+' '+key);
      assert.equal(new URL(item.url).protocol,'https:',id+' '+key);
      if(key==='boarding')for(const pos of [item,...(item.alternatives??[])]){
        assert.ok(Number.isFinite(pos.lat)&&Math.abs(pos.lat)<=90,id);
        assert.ok(Number.isFinite(pos.lon)&&Math.abs(pos.lon)<=180,id);
      }
    }
    assert.equal(fields.every(key=>row[key]===null),row.status==='未確認',id);
    if(row.status==='確認済み')assert.ok(fields.every(key=>row[key]),id);
  }
});
test('2026-12-28 audit preserves unknown harbours instead of treating generic vessel limits as evidence',()=>{
  const ids=status=>Object.keys(foreignAudit).filter(id=>foreignAudit[id].status===status).sort();
  assert.deepEqual(ids('未確認'),['busan','cebu','manila','piraeus']);
  assert.deepEqual(ids('確認済み'),['cairns','melbourne']);
  assert.equal(foreignAudit.longbeach.size,null);
  assert.equal(foreignAudit.rotterdam.speed,null);
});
test('Australian pilot positions use decimal minutes, not decimal degrees, with southern latitude negative',()=>{
  const {cairns,darwin,melbourne,sydney}=foreignAudit;
  for(const [point,lat,lon] of [
    [cairns.boarding,-16.81,145.8433333],
    [cairns.boarding.alternatives[0],-16.7916667,145.8916667],
    [darwin.boarding,-12.4,130.7666667],
    [darwin.boarding.alternatives[0],-12.3166667,130.7],
    [sydney.boarding,-34.0166667,151.3357833],
    [melbourne.boarding,-38.3533333,144.5433333],
  ])assert.ok(Math.abs(point.lat-lat)<1e-6&&Math.abs(point.lon-lon)<1e-6,point.label);
});

