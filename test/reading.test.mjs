import test from 'node:test';
import assert from 'node:assert/strict';
import {gzipSync} from 'node:zlib';
import {readFileSync} from 'node:fs';
import {drawReading,readingContext} from '../src/reading-deck.js';
import cards from '../data/reading.json' with {type:'json'};

test('shipping summaries are bilingual, sourced, and not verbatim excerpts',()=>{
  const ids=new Set();
  for(const c of cards){
    assert.ok(!ids.has(c.id));ids.add(c.id);
    assert.ok(c.ja.length>=80&&c.ja.length<=120,c.id);
    for(const s of [c.lawEn,c.articleEn,c.titleEn,c.en]){
      assert.ok(s.length&&!/[ぁ-んァ-ヶ一-龯]/.test(s),c.id);
    }
    const u=new URL(c.url);
    assert.equal(u.protocol,'https:');
    if(c.id.startsWith('guide'))assert.match(u.host,/^www1?\.kaiho\.mlit\.go\.jp$/);
    else{assert.equal(u.host,'laws.e-gov.go.jp');assert.match(u.hash,/-At_\d+$/);}
  }
  assert.deepEqual(cards.filter(c=>c.id.startsWith('jp')).map(c=>+c.article.slice(1,-1)),[5,6,7,8,13,14,15,16,17,18,19]);
  const power=cards.find(c=>c.id==='jp10'), flags=cards.find(c=>c.id==='route14');
  assert.doesNotMatch(power.ja+power.en,/従事していない|not fishing/i);
  assert.match(flags.ja,/前しょう/);
  assert.doesNotMatch(flags.ja+flags.en,/前部マスト|foremast/i);
});
test('the inline deck works independently and the optional pack stays separate',()=>{
  const early=cards.filter(c=>!c.extra);
  assert.ok(early.length>=30&&early.length<=50);
  assert.ok(gzipSync(JSON.stringify(early)).length<=10240);
  const page=readFileSync('docs/index.html','utf8');
  const start=page.slice(0,page.indexOf('<template id="appStyles">'));
  for(const c of cards)assert.equal(start.includes(c.ja),!c.extra,c.id);
  assert.doesNotMatch(start,/<img\b[^>]*\ssrc\s*=/i);
  assert.match(start,/<img id="readingPhoto"[^>]*fetchpriority="low"/);
  assert.deepEqual(JSON.parse(readFileSync('docs/reading-extra.json','utf8')),cards.filter(c=>c.extra));
});
test('Uraga and ferry crossings get related topics first, including in the offline deck',()=>{
  for(const [context,tag] of [[{},'uraga'],[{region:'seto',route:'irago',ship:'ferry73',ise:true,length:73},'irago'],
      [{region:'kanmon',route:'kanmon',ship:'coastal499'},'kanmon'],[{region:'ryukyu',route:'ryukyu',naha:true},'naha']]){
    for(const r of [0,.5,.999]){
      const {card}=drawReading(cards.filter(c=>!c.extra),readingContext(context),new Set(),null,()=>r);
      assert.ok(card.tags.includes(tag),card.id);
    }
  }
  const foreign=readingContext({region:'ports',route:'sea',ship:'tanker',foreign:true});
  assert.ok(!foreign.has('japan'));
  assert.ok(foreign.has('tanker'));
});
test('vessel, night and weather enter the topic selection, independently of the route',()=>{
  const ctx=readingContext({region:'other',route:'sea',ship:'ferry73',length:73,night:true,weather:'fog'});
  assert.ok(ctx.has('ferry')&&ctx.has('night')&&ctx.has('fog')&&!ctx.has('huge'));
  const subset=cards.filter(c=>c.id.startsWith('jp'));
  for(const r of [0,.25,.8])assert.match(drawReading(subset,ctx,new Set(),null,()=>r).card.tags,/fog|ferry/);
});
test('no repeats within a deck, across shuffles, reloads or adding the second pack',()=>{
  const context=readingContext(),used=new Set(),deck=cards.filter(c=>!c.extra);
  let last='route1';
  for(let n=0;n<cards.length*2;n++){
    if(n===3)deck.push(...cards.filter(c=>c.extra));
    const {card}=drawReading(deck,context,used,last,()=>0);
    assert.notEqual(card.id,last);last=card.id;
    assert.equal(used.size,n%cards.length+1);
  }
});
