import test from 'node:test';
import assert from 'node:assert/strict';
import {settingsFile,applySettings,persistenceStatus,requestPersistence,allocateShipSlot,shipKey} from '../src/device-store.js';
import {decodeEntry,saveEntry} from '../src/atlas-store.js';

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

test('a duplicate tab claims its own name and autosave slot, reloading returns to the same slot',async()=>{
  const held=new Set();
  const navigator={locks:{async request(id,options,fn){
    assert.equal(options.ifAvailable,true);
    if(held.has(id))return fn(null);
    held.add(id);return fn({name:id});
  }}};
  const claim=preferred=>allocateShipSlot({navigator,sessionStorage:memory({'uraga.ship.slot':preferred})}).ready;
  assert.equal(await claim(null),'1');
  assert.equal(await claim('1'),'2');
  assert.equal(await claim('1'),'3');
  held.delete('uraga.ship.slot.2');
  assert.equal(await claim('2'),'2');
  for(const key of ['uraga.ghost.alias','uraga.ocean.v1','uraga.book.v1.auto.bridge']){
    assert.equal(shipKey(key,'1'),key);
    assert.equal(new Set(['1','2','3'].map(slot=>shipKey(key,slot))).size,3);
  }
});
test('no Web Locks or blocked lock manager still gets isolated write keys',async()=>{
  const sessionStorage=memory(),localStorage=memory();
  const host={sessionStorage,localStorage};
  const a=await allocateShipSlot(host).ready;
  const b=await allocateShipSlot({...host,navigator:{locks:{request:async()=>{throw Error('denied');}}}}).ready;
  assert.notEqual(a,b);
  assert.notEqual(shipKey('uraga.ghost.alias',a),shipKey('uraga.ghost.alias',b));
});
test('same-name manual saves in one millisecond remain independent, only own autosave is replaced',t=>{
  const db=globalThis.localStorage;globalThis.localStorage=memory();
  t.after(()=>{if(db)globalThis.localStorage=db;else delete globalThis.localStorage;});
  t.mock.method(Date,'now',()=>1770000000000);
  const a={kind:'bridge',id:'cargo',key:'container',part:0,epoch:Date.now(),time:34,weather:'fair',
    own:{x:1,z:2,speed:1,throttle:0,rudder:0,heading:0}};
  const manual=['1','1','2'].map(slot=>saveEntry(a,'Uraga',false,slot));
  assert.equal(new Set(manual).size,3);
  const first=saveEntry(a,'A',true,'1'),second=saveEntry(a,'B',true,'2');
  assert.equal(saveEntry({...a,time:98},'A',true,'1'),first);
  assert.equal(decodeEntry(localStorage.getItem(second)).data.time,34);
  assert.equal(decodeEntry(localStorage.getItem(first)).data.time,98);
});
