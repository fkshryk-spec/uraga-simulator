import test from 'node:test';
import assert from 'node:assert/strict';
import {chart,initial,embark,sampleState,advance} from '../src/north-voyage.js';
import {iceShips} from '../src/north-ice.js';
import {nordicRule} from '../src/nordic-ice.js';

function trip(id,season,breaker=false){
  const track=chart({id,region:'no',points:[[22,65,'模擬港'],[23,65,'沖']]});
  const opts=initial(track);
  if(season)opts.season=season;
  if(breaker)opts.ship=iceShips.breaker;
  return [embark(opts,track),track];
}
test('冬のボスニア湾は民間砕氷船が先導し、夏季と他海峡には出さない',()=>{
  const [s,t]=trip('no-bothnia');
  const {ice,w}=sampleState(s);
  assert.ok(w.temp<4&&ice.conc>5&&ice.thickness>0);
  assert.equal(ice.ships[0].id,'breaker');assert.ok(ice.ships[0].offset>s.ship.length);
  assert.ok(ice.ships[1].own);
  const a=advance(s,t,{},600);
  assert.ok(s.at>100&&Number.isFinite(a.ice.channelWidth)&&a.ice.escorted);
  assert.ok(advance(s,t,{},0).ice.escorted);
  assert.equal(sampleState(trip('no-bothnia','winter',true)[0]).ice.ships.length,1);
  for(const id of ['no-coast','no','no-belts'])assert.equal(sampleState(trip(id,'winter')[0]).ice,null);
  for(const id of ['no-bothnia','no-baltic-helsinki','no-baltic']){
    assert.equal(sampleState(trip(id,'july')[0]).ice,null);
    assert.equal(sampleState(trip(id,'summer')[0]).ice,null);
  }
});
test('バルト海フェリーは冬に薄氷。世界遺産フィヨルドの表示は他の湾に流用しない',()=>{
  const [s]=trip('no-baltic-1');
  const {ice}=sampleState(s);
  assert.ok(ice.conc>0&&ice.conc<6&&ice.ships.length===1&&!ice.escorted);
  assert.match(nordicRule(s),/MARPOL/);
  assert.match(nordicRule({name:'ガイランゲル'}),/2032/);
  assert.doesNotMatch(nordicRule({name:'ハルダンゲル'}),/2032/);
});
