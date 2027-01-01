import test from 'node:test';
import assert from 'node:assert/strict';
import {portalCatalog} from '../portal-catalog.mjs';
import {atlasCatalogue,fits} from '../src/atlas-index.js';
import {fleet} from '../src/north-voyage.js';

const {areas,ships}=portalCatalog();
const entries=new Map(areas.map(a=>[a.id,a]));
const models=new Map(ships.map(s=>[s.id,s]));
const places=new Map(atlasCatalogue().map(p=>[p.uid,p]));

test('each historical carrier period gets a distinct anonymous domestic listing',()=>{
  const carriers=ships.filter(s=>s.group==='history'&&/^(航空母艦|軽空母)/.test(s.name));
  assert.equal(carriers.length,13);
  for(const s of carriers){
    assert.match(s.id,/^history-[\d.]+-[\d.]+-194[1-4]\.\d\d$/);
    assert.ok(entries.get('local.cargo').ships.includes(s.id));
    assert.ok(!areas.some(a=>a.scope!=='domestic'&&a.ships.includes(s.id)));
  }
});

test('the portal exposes only departure options, retaining directions, mode variants and the Japanese / overseas split',()=>{
  assert.equal(entries.size,areas.length);
  assert.equal(models.size,ships.length);
  assert.ok(!entries.has('world'));
  const used=new Set();
  for(const a of areas){
    const p=places.get(a.id);
    assert.ok(p&&p.kind!=='view'&&a.ships.length>0,a.id);
    assert.equal(a.scope,p.both?'both':p.z==='jp'?'domestic':'foreign');
    assert.equal(new Set(a.ships).size,a.ships.length);
    for(const id of a.ships){
      const ship=models.get(id);
      used.add(id);
      assert.ok(ship&&ship.length>0&&ship.beam>0&&ship.name&&ship.use,id);
      if(a.scope!=='domestic')assert.ok(['civil','patrol'].includes(ship.group),a.name);
    }
  }
  assert.equal(used.size,ships.length);
  const patrol=ships.filter(s=>s.group==='patrol');
  assert.equal(patrol.length,17);
  for(const v of patrol)assert.ok(areas.some(a=>a.scope==='foreign'&&a.ships.includes(v.id)),v.id);
  assert.equal(entries.get('local.cargo').main,true);
  assert.equal(entries.get('local.yokohama').main,true);
  assert.equal(entries.get('course.bayTokyo').main,true);
  assert.equal(entries.get('local.yoshikura').main,false);
  assert.equal(entries.get('local.syowa').scope,'both');
  assert.deepEqual(entries.get('local.syowa').ships,['icebreaker']);
  assert.deepEqual(entries.get('local.tobaFerry').ships,['ferry73',...patrol.map(p=>p.id)]);
  assert.deepEqual(entries.get('local.iragoFerry').ships,['ferry73',...patrol.map(p=>p.id)]);
  assert.deepEqual(entries.get('local.kagoshimaSouth').ships,['jetfoil30',...patrol.map(p=>p.id)]);
  assert.ok(!entries.get('local.panama').ships.includes('container400'));
  assert.ok(!models.has('escort190')&&!models.has('jetfoil'));
});

test('offshore choices match the departure rules, including zero matches and different beams for 190 m bulkers',()=>{
  for(const p of places.values()){
    if(!p.route)continue;
    const expected=fleet(p.region).filter(v=>!fits(p,v.id));
    const ids=entries.get(p.uid)?.ships??[];
    assert.equal(ids.length,expected.length,p.uid);
    for(const v of expected){
      assert.ok(ids.some(key=>{
        const s=models.get(key);
        return s.name===v.name&&s.length===v.length&&s.beam===v.beam;
      }),p.uid+' '+v.name);
    }
  }
  assert.deepEqual(ships.filter(v=>v.length===190&&v.name.includes('ばら積み')).map(s=>s.beam).sort(),[30,32]);
  assert.ok(ships.findLastIndex(s=>s.group==='civil')<ships.findIndex(s=>s.group!=='civil'));
  assert.doesNotMatch(JSON.stringify({areas,ships}),/\u8a13\u7df4|未公開|試作中|計画中/);
});
