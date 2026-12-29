import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,passage} from '../src/western.js';
import {havanaScene,havanaGuide} from '../src/havana-guide.js';

const start=part=>startWest(ships,'havana','container','archive',part);
function place(s,metres){
  const {path}=s.west;
  for(let i=path.length-4;i<path.length;i++){
    const a=path[i-1],dx=path[i].x-a.x,dz=path[i].z-a.z,len=Math.hypot(dx,dz);
    if(metres>len){metres-=len;continue;}
    Object.assign(s.own,{x:a.x+dx*metres/len,z:a.z+dz*metres/len,heading:Math.atan2(dx,-dz)});
    s.west.nav=passage(s.own,path);
    return;
  }
  assert.fail('sample outside the arrival legs');
}

test('Havana guide follows the four approach views in both languages, independent of the departure',()=>{
  for(const part of [0,24]){
    const s=start(part);
    if(part===0)assert.equal(havanaScene(s),null);
    for(const [m,ja,en] of [
      [0,/マレコン海岸通り/,/Malecón/],
      [1580,/左舷にモロ要塞と灯台、右舷にプンタ要塞/,/Morro Castle.*port.*La Punta.*starboard/],
      [2810,/湾が開け/,/opens into the bay/],
      [3050,/右舷に旧市街と客船ターミナル。左舷は造船所のあるレグラ区カサブランカ地区/,/Old Havana.*cruise terminal.*Casablanca.*shipyard/]
    ]){
      place(s,m);
      const [jp,eng]=havanaScene(s);
      assert.match(jp[1],ja);
      assert.match(eng[1],en);
    }
    place(s,3700);
    assert.equal(havanaScene(s),null);
  }
});

test('Havana guide suppresses inbound bearings on departure, after reversing and off course',()=>{
  const s=start(24);
  place(s,1580);
  assert.equal(havanaScene({...s,mode:'mariel'}),null);
  assert.equal(havanaScene({...s,ended:'passed'}),null);
  assert.equal(havanaScene(start(2)),null);
  s.own.heading+=Math.PI;
  assert.equal(havanaScene(s),null);
  place(s,1580);
  s.own.z+=700;
  s.west.nav=passage(s.own,s.west.path);
  assert.equal(havanaScene(s),null);
});

test('Havana captions update on language and view changes and leave no UI on disposal',()=>{
  let box;
  const elem=()=>({append(...els){this.children=els},remove(){box=null}});
  const doc={documentElement:{lang:'ja'},createElement:elem,body:{append(el){box=el}}};
  const s=start(24),guide=havanaGuide({sim:s},doc);
  guide.update(null,false,false);
  const [,title,note,text]=box.children;
  assert.equal(box.hidden,false);
  assert.match(note.textContent,/推定/);
  place(s,3050);
  guide.update(null,false,false);
  assert.match(text.textContent,/客船ターミナル/);
  doc.documentElement.lang='en';
  guide.update(null,false,false);
  assert.match(title.textContent,/Across the harbour/);
  assert.match(note.textContent,/estimated/);
  guide.update(null,false,true);
  assert.equal(box.hidden,true);
  guide.update(null,false,false);
  assert.equal(box.hidden,false);
  place(s,3700);
  guide.update(null,false,false);
  assert.equal(box.hidden,true);
  guide.dispose();
  assert.equal(box,null);
  const departing=havanaGuide({sim:start(2)},doc);
  departing.update(null,false,false);
  assert.equal(box,null);
  departing.dispose();
});
