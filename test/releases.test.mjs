import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {prepareHistory,version,historyPage} from '../build-releases.mjs';

test('release numbers use JST even at midnight, without changing the previous edition',()=>{
  const original=[{at:'2026-12-28T14:00',notes:['A']}];
  const events=prepareHistory(original,['--release','  B  ','C'],new Date('2026-12-31T15:03:55Z'));
  assert.equal(events.length,2);
  assert.equal(events[0].at,'2027-01-01T00:03');
  assert.deepEqual(events[0].notes,['B','C']);
  assert.equal(version(events[0].at),'α 01.01.0003');
  assert.equal(version(events[1].at),'α 12.28.1400');
  assert.equal(original.length,1);
  assert.deepEqual(prepareHistory(events,[],new Date('2028-01-01')),events);
});
test('a duplicate minute or a missing note never silently replaces a release',()=>{
  const now=new Date('2026-12-28T05:00:59Z');
  const entries=prepareHistory([],['--release','First'],now);
  assert.throws(()=>prepareHistory(entries,['--release','New'],now),/同じ分/);
  for(const arg of [[],[' ']])assert.throws(()=>prepareHistory([],['--release',...arg],now),/変更内容/);
  assert.throws(()=>prepareHistory([{at:'2026-02-31T12:00',notes:['A']}],[]));
});
test('notes are plain text and pre-version records are not given a release number',()=>{
  const page=historyPage('<!-- HISTORY -->',[
    {at:'2026-12-28T11:00',notes:['<img>&$&']},
    {at:'2026-12-27T11:00',legacy:true,notes:['旧版']}
  ]);
  assert.ok(page.includes('&lt;img&gt;&amp;$&amp;'));
  assert.ok(page.includes('版番号導入前'));
  assert.equal(page.match(/α /g).length,1);
});
test('game and changelog ship with the same local version and relative links',()=>{
  const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
  const records=prepareHistory(JSON.parse(read('releases.json')),[]);
  const index=read('docs/index.html');
  assert.ok(index.includes('data-version="'+version(records[0].at)+'"'));
  assert.match(index,/href="changelog.html" target="_blank" rel="noopener"/);
  assert.equal(read('docs/changelog.html'),historyPage(read('src/changelog.html'),records));
});
