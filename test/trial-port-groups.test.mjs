import test from 'node:test';
import assert from 'node:assert/strict';
import atlas from '../data/port-atlas.json' with {type:'json'};
import {portGroup} from '../src/trial-port-groups.js';

const ports=new Map(atlas.ports.map(row=>[row[0],row]));
function group(id){
  const row=ports.get(id);
  return portGroup(row,atlas.nodes[row[4]]);
}

test('All 509 chart entries have bilingual coast filters and an explicit display tier',()=>{
  const count={},names=new Map();
  assert.equal(ports.size,509);
  for(const id of ports.keys()){
    const {sea:[ja,en],size}=group(id);
    assert.ok(ja&&en&&ja!=='海域未確認'&&en!=='Unverified area',id);
    if(names.has(ja))assert.equal(names.get(ja),en);
    names.set(ja,en);
    count[size]=(count[size]??0)+1;
  }
  assert.equal(names.size,16);
  assert.equal(new Set(names.values()).size,16);
  assert.deepEqual(count,{major:27,regional:102,local:346,unknown:34});
});

test('A chart code is not a municipal boundary or a legal port count',()=>{
  for(const id of ['CHB','FNB','ANE','TYO','YOK','KWS']){
    assert.equal(group(id).size,'major');
    assert.equal(group(id).sea[0],'東京湾');
  }
  for(const id of ['KNM','SMJ','HBK'])assert.equal(group(id).size,'major');
  assert.equal(group('SGM').size,group('ISM').size);
  assert.equal(group('AMX').size,'regional');
  assert.equal(group('SBK').size,'major');
  assert.equal(group('OSA').size,'major');
  assert.equal(group('UKB').size,'major');
});

test('Homonyms, estimated localities and opposite coasts remain distinct',()=>{
  assert.equal(group('SMZ').size,'major');
  assert.equal(group('TSZ').size,'unknown');
  assert.equal(group('FKN').size,'regional');
  assert.equal(group('FKE').size,'unknown');
  assert.notEqual(group('FKR').sea[0],group('FKK').sea[0]);
  assert.notEqual(group('HIM').sea[0],group('KXS').sea[0]);
  assert.notEqual(group('AKN').sea[0],group('KOJ').sea[0]);
  assert.equal(portGroup(ports.get('YOK'),null).size,'unknown');
  assert.equal(portGroup(['XYZ','清水'],[139,35]).size,'unknown');
});
