import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsFile,applySettings,persistenceStatus,requestPersistence} from '../src/device-store.js';
import {decodeEntry} from '../src/atlas-store.js';

function memory(init={}){
  const values=new Map(Object.entries(init));
  return {
    getItem:key=>values.get(key)??null,
    setItem:(key,value)=>values.set(key,value),
    removeItem:key=>values.delete(key)
  };
}
const original={
  'uraga.ghost.alias':'urasim_maru1',
  'uraga.language':'en',
  'uraga.vhf.captions':'off',
  'uraga.departure.v1':JSON.stringify({favourites:['local.cargo','pier.nw.nw-nome-ノーム'],recent:['world'],filters:{jp:{z:'',kind:'',key:'sea.ferry@145',course:'yes',band:''}}})
};

test('roundtrip display name, language, departure history, favourites and settings only',()=>{
  const json=settingsFile(memory({...original,'uraga.book.v1.user.1':'private','uraga.ghost.share':'private','other-app':'private'}));
  assert.ok(!json.includes('private'));
  const target=memory({'uraga.graphics.quality':'light','other-app':'untouched'});
  applySettings(json,target);
  for(const [key,value] of Object.entries(original))assert.equal(target.getItem(key),value);
  assert.equal(target.getItem('uraga.graphics.quality'),null);
  assert.equal(target.getItem('other-app'),'untouched');
  assert.equal(target.getItem('uraga.ghost.share'),null);
});
test('reject a forged name, sharing consent, foreign key and broken map settings before writing',()=>{
  for(const [field,value] of [['uraga.ghost.alias','<invalid>'],['uraga.ghost.share','on'],['outside',null],['uraga.departure.v1','{}'],['uraga.language','x']]){
    const envelope=JSON.parse(settingsFile(memory(original)));
    envelope.settings[field]=value;
    const dst=memory({'uraga.language':'ja'});
    assert.throws(()=>applySettings(JSON.stringify(envelope),dst));
    assert.equal(dst.getItem('uraga.language'),'ja');
    assert.equal(dst.getItem('uraga.ghost.alias'),null);
  }
});
test('a failed write rolls back previously applied preferences',()=>{
  const dst=memory({'uraga.language':'ja'});
  const write=dst.setItem;
  dst.setItem=(k,v)=>{if(k==='uraga.departure.v1')throw Error('quota');write(k,v);};
  assert.throws(()=>applySettings(settingsFile(memory(original)),dst),/quota/);
  assert.equal(dst.getItem('uraga.language'),'ja');
  assert.equal(dst.getItem('uraga.ghost.alias'),null);
});
test('checking persistence does not request it and save requests handle refusal and unsupported browsers',async()=>{
  let calls=0;
  const mgr={persisted:async()=>false,persist:async()=>{calls++;return false;}};
  assert.equal(await persistenceStatus(mgr),'normal');
  assert.equal(calls,0);
  assert.equal(await requestPersistence(mgr),'denied');
  assert.equal(calls,1);
  assert.equal(await persistenceStatus(mgr),'denied');
  assert.equal(await requestPersistence({}),'unsupported');
  assert.equal(await requestPersistence({persist:async()=>{throw Error('blocked');}}),'error');
  assert.equal(await requestPersistence({persist:async()=>true}),'persistent');
});
test('invalid voyage files report validation messages without throwing a text helper TypeError',()=>{
  for(const sample of ['{"constructor":false}','{}','x'.repeat(200001)])assert.throws(()=>decodeEntry(sample),e=>e instanceof Error&&!(e instanceof TypeError));
});