import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderPortal,validateCatalog} from '../build-portal.mjs';
import {portalCatalog} from '../portal-catalog.mjs';

const entry={at:'2026-12-30T09:00',notes:['【大きな変更】港','【小さな修正】船','【未確認】<画面>']};
test('Home shows ten recent editions and shares rights and updates with static guides',()=>{
  const records=Array.from({length:11},(_,i)=>({...entry,at:'2026-12-30T09:'+String(59-i),notes:['第'+i+'版です。詳細。','【未確認】<画面>']}));
  const files=renderPortal(records,null,[]),home=files['portal.html'];
  assert.equal(home.match(/class="release"/g).length,10);
  assert.match(home,/href="changelog.html"/);
  const intro=home.match(/<div class="wrap intro">[\s\S]*?<p>(.*?)<\/p>/)[1].replaceAll('<br>','');
  assert.ok(files['llms.txt'].includes(intro));
  assert.match(intro,/国内外の港と海域/);
  assert.doesNotMatch(intro,/200m/);
  assert.match(home,/&lt;画面&gt;/);
  assert.ok(!home.includes('第10版')&&files['ai/updates.txt'].includes('第10版'));
  for(const text of ['権利関係','プログラム、文章、模型','無保証','OpenStreetMap','公認や提携','実航海には使えません'])
    for(const page of [home,files['llms.txt']])assert.ok(page.includes(text));
});
test('A single release fills all three notice types and a failed catalogue remains unavailable',()=>{
  const docs=renderPortal([entry],null,[]);
  for(const label of ['大きな変更','小さな修正','未確認','&lt;画面&gt;','α 12.30.0900'])assert.ok(docs['ai/updates.txt'].includes(label));
  for(const key of ['llms.txt','portal.html','ai/japan.txt','ai/world.txt','ai/groups.txt','ai/ships.txt'])
    assert.match(docs[key],/一覧の作成に失敗/);
  assert.throws(()=>validateCatalog({areas:[{name:'A',scope:'foreign',ships:['a']}],ships:[{id:'a',group:'naval'}]}));
});
test('Reference status, date and URL are required and arbitrary schemes cannot be linked',()=>{
  const sources=JSON.parse(readFileSync('portal-sources.json','utf8'));
  assert.equal(new Set(sources.map(r=>r.url)).size,sources.length);
  assert.equal(new Set(sources.map(r=>r.group)).size,8);
  const guide=renderPortal([entry],null,sources)['ai/sources.txt'];
  for(const source of sources)assert.ok(guide.includes(source.url));
  for(const invalid of [{url:'javascript:void(0)'},{status:''},{date:'invalid'}])
    assert.throws(()=>renderPortal([entry],null,[{...sources[0],...invalid}]));
});
test('No-script manual has complete, matching ship and area joins and stable absolute links',()=>{
  const catalogue=portalCatalog(),{ships,areas}=catalogue;
  const files=renderPortal([entry],catalogue,[]);
  for(const [file,contents] of Object.entries(files)){
    const body=file==='portal.html'||file==='portal-en.html'?
      contents.replace('<script src="portal/language.js"></script>',''):contents;
    assert.doesNotMatch(body,/<script|\u8a13\u7df4/i);
    assert.match(body,/α 12\.30\.0900/);
    if(file.startsWith('ai/'))assert.ok(files['llms.txt'].includes('https://uraga-sim-dev.github.io/uraga-simulator/'+file));
  }
  const rows=key=>files['ai/'+key+'.txt'].split('\n').filter(x=>x.startsWith('| ')).slice(2).map(x=>x.split(' | ').map(s=>s.replace(/^\| | \|$/g,'')));
  const groups=new Map(rows('groups').map(([id,list])=>[id,list.split(' ')]));
  const lookup=new Map(rows('ships').map(([id,name,,,,,,codes],i)=>{
    assert.equal(name,ships[i].name);
    for(const g of codes.split(' '))assert.ok(groups.get(g).includes(id));
    return [id,ships[i].id];
  }));
  assert.equal(lookup.size,ships.length);
  for(const [key,exclude] of [['japan','foreign'],['world','domestic']]){
    const entries=rows(key);
    assert.equal(entries.length,areas.filter(a=>a.scope!==exclude).length);
    for(const [n,name,,,,code] of entries){
      const a=areas[n-1];
      assert.equal(name,a.name);
      assert.notEqual(a.scope,exclude);
      assert.deepEqual(groups.get(code).map(id=>lookup.get(id)).sort(),a.ships.slice().sort());
    }
  }
});

test('The English portal translates every recent release and its accessibility text without scripting',()=>{
  const records=JSON.parse(readFileSync('releases.json','utf8'));
  const pages=renderPortal(records,null,[]),en=pages['portal-en.html'],ja=pages['portal.html'];
  assert.equal(en.match(/class="release"/g).length,10);
  const news=JSON.parse(readFileSync('src/portal-news-en.json','utf8'));
  const rendered=en.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').replaceAll('&amp;','&');
  for(const record of records.slice(0,10))for(const note of record.notes){
    assert.ok(news[note], 'Missing English text for '+note);
    assert.ok(rendered.includes(news[note]), 'Missing rendered translation for '+note);
  }
  assert.doesNotMatch(en,/[\u3040-\u30ff\u3400-\u9fff]|translation pending|undefined/);
  assert.match(en,/<html lang="en">/);
  assert.match(en,/<nav aria-label="On this page">/);
  assert.match(en,/alt="A 200 m container ship heading north/);
  assert.match(en,/Not for real-world navigation/);
  assert.match(en,/The vessel and departure lists are unavailable/);
  assert.match(en,/The list of sources could not be verified/);
  assert.match(en,/href="portal.html\?lang=ja"/);
  assert.match(ja,/href="portal-en.html"/);
  for(const record of records.slice(0,10))
    for(const page of [ja,en])assert.ok(page.includes('datetime="'+record.at+'+09:00"'));
  for(const page of [ja,en]){
    assert.equal(page.match(/<script\b/g).length,1);
    assert.match(page,/<script src="portal\/language.js"><\/script>/);
    assert.match(page,/OpenStreetMap/);
    assert.match(page,/href="index.html"/);
  }
});

test('Jetfoil contributor is linked in Japanese and English, without embedding a third party feed',()=>{
  const docs=renderPortal([entry],null,[]);
  for(const lang of ['portal.html','portal-en.html']){
    const credit=docs[lang].match(/<p id="jetfoil-credit">(.*?)<\/p>/)[1];
    assert.ok(credit.includes('href="https://x.com/Saphir_AIRLINES"'));
    assert.ok(credit.includes('rel="noopener noreferrer"'));
    assert.ok(credit.includes('VENUS003')&&credit.includes('@Saphir_AIRLINES'));
    assert.ok(credit.includes(lang==='portal.html'?'ありがとうございます':'Thank you'));
  }
  for(const phase of ['hull','flight','landing']){
    const clip='audio/foil-'+phase+'.mp3';
    const source=readFileSync('assets/'+clip);
    assert.ok(source.length>5000&&source.length<200000);
    assert.deepEqual(readFileSync('docs/'+clip),source);
  }
});
