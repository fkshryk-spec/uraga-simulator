import test from 'node:test';
import assert from 'node:assert/strict';
import {filterKeys,keyLayouts} from '../src/ghost-keys.js';
import {validAlias} from '../src/ghost-alias.js';
test('Arcade keys include both keyboard and ABC order, numbers and five separators',()=>{
  const keys='0123456789abcdefghijklmnopqrstuvwxyz';
  for(const rows of Object.values(keyLayouts))assert.equal([...rows.join('')].sort().join(''),keys);
  assert.equal(keyLayouts.abc[0][0],'a');
  assert.equal(keyLayouts.qwerty[1][0],'q');
  assert.equal(filterKeys("urasim＿!？AB_ -5.'@🐬"),"urasimAB_ -5.'");
  for(const ch of " _-.'")assert.ok(validAlias('Sea'+ch+'Star7'));
  assert.equal(filterKeys('X'.repeat(22)).length,20);
});
