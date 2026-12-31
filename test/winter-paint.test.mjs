import {test} from 'node:test';
import assert from 'node:assert/strict';
import {applyWinterMarkings} from '../src/winter-markings.js';

test('arrival model retains the original bow faces and all transom glyphs',()=>{
  for(const name of ['Guest_171','Guest_stern-mark','Guest_stern-mark.001','Guest_stern-mark.002','Guest_stern-mark.003']){
    assert.equal(applyWinterMarkings(null,{name}),true);
  }
});

