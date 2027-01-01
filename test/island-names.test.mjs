import test from 'node:test';
import assert from 'node:assert/strict';
import base from '../data/islands-jp.json' with {type:'json'};
import islandNames from '../data/island-names-osm.json' with {type:'json'};
import {decodeIslands,islandSources} from '../src/islands-jp.js';
import {findIslands,islandMap,islandHit,islandTitle} from '../src/island-panel.js';

const rows=decodeIslands({...base,islandNames}),named=rows.filter(r=>r.name);
test('additional island names preserve every original outline, name and independent attribute',()=>{
  assert.equal(rows.length,17607);
  assert.equal(base.rows.filter(r=>r[5]).length,1219);
  const ids=Object.keys(islandNames.names);
  assert.ok(ids.length>=1300);
  assert.equal(named.length,1219+ids.length);
  assert.ok(islandSources.some(s=>s.license==='ODbL 1.0'&&s.url==='https://www.openstreetmap.org/copyright'));
  const set=new Set();
  for(const [i,row] of rows.entries()){
    const [x,y,p,a,,name,reading,en,f=0]=base.rows[i];
    assert.equal(row.id,'jp-'+i);
    assert.equal(row.lon,x/base.scale);
    assert.equal(row.lat,y/base.scale);
    assert.equal(row.area,a/1e6);
    assert.equal(row.pref,base.prefs[p]);
    assert.equal(row.inhabited,f&1?true:f&8?false:null);
    assert.equal(row.port,f&2?true:null);
    assert.equal(row.light,f&4?true:null);
    if(!row.osmUrl){
      assert.equal(row.name,name||null);
      assert.equal(row.reading,reading||null);
      assert.equal(row.en,en||null);
      continue;
    }
    assert.ok(!name);
    assert.equal(f,0);
    assert.match(row.source,/© OpenStreetMap contributors · ODbL 1.0/);
    assert.match(row.osmUrl,/^https:\/\/www\.openstreetmap\.org\/(way|relation)\/\d+$/);
    assert.ok(!set.has(row.osmUrl));
    set.add(row.osmUrl);
    assert.equal(row.name,islandNames.names[i][2]);
  }
  assert.equal(set.size,ids.length);
});
test('mismatching or partial name tables cannot rename a neighbouring fragment',()=>{
  const [x,y]=base.rows[192],rec=[x,y,'検査用','','','w101'];
  const decode=(edition,idx,entry)=>decodeIslands({...base,rows:[base.rows[idx]],
    islandNames:{outlineEdition:edition,names:{0:entry}}})[0];
  assert.equal(decode('old',192,rec).name,null);
  assert.equal(decode(base.edition,192,[x+1,y,...rec.slice(2)]).name,null);
  assert.equal(decode(base.edition,192,[x,y,'検査用','','','n100']).name,null);
  assert.equal(decode(base.edition,0,[...base.rows[0].slice(0,2),...rec.slice(2)]).name,'本州');
});
test('small named land fragments are searchable in kana, Latin and with a prefecture qualifier',()=>{
  for(const q of ['東扇島','ﾋｶﾞｼｵｵｷﾞｼﾏ','神奈川 ひがしおおぎしま','Higashi-Ogishima']){
    assert.equal(findIslands(named,q)[0].id,'jp-192');
  }
  assert.equal(islandTitle(rows[192],true),'Higashi-Ōgishima');
  assert.equal(findIslands(named,'神奈川 鵜島')[0].id,'jp-12500');
  assert.equal(findIslands(named,'亀城礁')[0].id,'jp-8741');
  assert.equal(findIslands(named,'カメギショウ')[0].id,'jp-8741');
  assert.equal(findIslands(named,'カメキショウ').length,0);
  const exact=named.filter(r=>r.en==='Ko Jima');
  assert.ok(exact.length);
  const visible=findIslands(named,'Ko Jima').slice(0,55);
  assert.ok(exact.every(r=>visible.includes(r)));
});
test('focusing a small reef makes it tappable while keeping ports clear and respecting labels off',()=>{
  const r=rows[8741],key=Math.floor(r.lon)*100+Math.floor(r.lat);
  const d={level:2,set:true,bins:new Map([[key,[r]]]),rows,named};
  const ctx={save(){},restore(){},measureText(){return {width:46};},strokeText(){},fillText(){},
    fillRect(){assert.fail('covered the reserved port marker');}};
  const map=focusId=>islandMap(ctx,{w:375,h:450,scale:295,lon:r.lon,lat:r.lat,xy:()=>[181,200],
    en:false,avoid:[[171,190,191,210]],focusId});
  globalThis.uragaIslandIndex=d;
  try{
    assert.deepEqual(map(),[]);
    const labels=map(r.id);
    assert.equal(labels.length,1);
    assert.equal(islandHit(labels,181,200),undefined);
    const [,top,,bottom]=labels[0].rect;
    assert.equal(islandHit(labels,181,(top+bottom)/2),r);
    d.level=0;assert.deepEqual(map(r.id),[]);
  }finally{delete globalThis.uragaIslandIndex;}
});
