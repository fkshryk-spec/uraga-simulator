import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {renderPortal,validateCatalog} from '../build-portal.mjs';

const entry={at:'2026-12-30T09:00',notes:['【大きな変更】港','【小さな修正】船','【未確認】<画面>']};
test('A single release fills all three notice types and a failed catalogue remains unavailable',()=>{
  const html=renderPortal([entry],null,[],['','']);
  for(const label of ['大きな変更','小さな修正','未確認','&lt;画面&gt;','α 12.30.0900','一覧の作成に失敗'])assert.ok(html.includes(label));
  assert.ok(html.includes('type="application/json">null</script>'));
  assert.throws(()=>validateCatalog({areas:[{name:'A',scope:'foreign',ships:['a']}],ships:[{id:'a',group:'naval'}]}));
});
test('Reference status, date and URL are required and arbitrary schemes cannot be linked',()=>{
  const sources=JSON.parse(readFileSync('portal-sources.json','utf8'));
  assert.equal(new Set(sources.map(r=>r.url)).size,sources.length);
  assert.equal(new Set(sources.map(r=>r.group)).size,8);
  const html=renderPortal([entry],null,sources,['','']);
  assert.equal(html.match(/class="source"/g).length,sources.length);
  assert.throws(()=>renderPortal([entry],null,[{...sources[0],url:'javascript:void(0)'}],['','']));
});
