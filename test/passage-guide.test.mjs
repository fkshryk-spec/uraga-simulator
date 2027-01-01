import test from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/signal-guide.json' with {type:'json'};
import locations from '../data/quay-locations.json' with {type:'json'};
import {jpRouteAudit} from '../src/jp-route-audit.js';
import {signalById} from '../src/route-signal-table.js';
import {straits,relativeFlow,progressions,streamAt} from '../src/passage-flow.js';
import {westVirtual} from '../src/west-marks.js';
import {tide as table} from '#area-data';
import {stationReader} from '../src/tide.js';
import {paintFlag} from '../src/route-flag-paint.js';

test('All 43 legal signals agree with the day hoist and night sequence; 11 channels are searchable',()=>{
  assert.equal(data.routes.length,43);
  const names=Object.values(jpRouteAudit).map(a=>a.name);
  for(const n of names)assert(data.routes.some(([msg])=>msg.includes(n)));
  assert.equal(data.routes.filter(([msg])=>msg.includes('浦賀水道航路')).length,10);
  for(const [i,[msg,day,night]] of data.routes.entries()){
    assert(names.some(n=>msg.includes(n)));
    const s=signalById.get(String(i+1));
    const rep=day.match(/第([一二三])代表旗/)[1];
    const flags=[1+'一二三'.indexOf(rep),...Array.from(day.matchAll(/([A-Z])旗/g),m=>m[1])].join('');
    assert.equal(s.flags,flags);
    const pattern=Array.from(night.matchAll(/([長短])音([一二三四五])回/g),([,a,b])=>(a==='長'?'-':'.').repeat(1+'一二三四五'.indexOf(b))).join('');
    assert.equal(s.sounds.join(''),pattern);
  }
});
test('Flag table, separate AIS-only districts and location records',()=>{
  assert.equal(new Set(data.ports.map(p=>p[0])).size,16);
  assert.equal(data.ports.filter(r=>r[2]).length,227);
  assert.equal(data.ports.filter(r=>!r[2]).length,4);
  for(const row of data.ports.filter(r=>r[2].startsWith('2')))assert.equal(row[4].split(' ').at(-1),row[2].slice(1));
  assert.deepEqual(data.ports.filter(r=>r[4].startsWith('/')).map(r=>r[4]),['/E','/WM','/WS','/WA']);
  assert.deepEqual(data.ports.filter(r=>r[1]==='田野浦区').map(r=>r[2]),['2T','2UW','2U','2US','2UE']);
  for(const [code,s,,lon,lat,source] of locations){
    assert(data.ports.some(r=>r[4]==='>JP '+code+' '+s));
    assert(lon>120&&lat>20&&source.startsWith('https://'));
  }
});
test('40 separate flag designs can be painted, numerals are distinct from substitutes',()=>{
  const c=new Proxy({},{get:()=>()=>{}});
  for(const name of [...'123ABCDEFGHIJKLMNOPQRSTUVWXYZ',...[...'0123456789'].map(n=>'n'+n),'red','answer'])paintFlag(c,name);
  assert.throws(()=>paintFlag(c,'nX'));
});
const epoch=Date.parse('2027-01-01T00:00:00+09:00');
test('JST daily extrema, direction and crossing state from a single time scale',()=>{
  const at=t=>streamAt('速吸瀬戸',t),minute=7*60+46;
  const {points,events}=progressions(ms=>at(ms)?.v,epoch);
  assert.equal(points.length,1441);
  assert(events.some(e=>e.minute===minute&&e.v===-1.3));
  assert(events.some(e=>e.minute===270&&e.v===0));
  const s=at(epoch+minute*60000);
  assert.deepEqual([0,90,180].map(c=>relativeFlow(s,c)),['foul','cross','fair']);
  assert.equal(straits.filter(name=>streamAt(name,epoch)).length,11);
  assert.equal(streamAt('浦賀水道',epoch).model,'SMOC');
  assert.equal(streamAt('浦賀水道',epoch).forecast,false);
  assert.equal(streamAt('関門海峡',epoch).forecast,false);
});
test('Tide station maxima and minima stay at the published time',()=>{
  for(const s of table.stations){
    const read=stationReader(s);
    for(const [m,h] of s.extrema)assert.equal(read(Date.parse(table.start)+m*60000),h);
    assert.equal(read(0),null);
  }
});
test('Kurushima virtual aids stay separate from physical lights',()=>{
  assert.deepEqual(westVirtual.map(m=>m.ais),['V/KURUSHIMA-WEST-A','V/KURUSHIMA-WEST-B']);
  for(const m of westVirtual)assert(m.type==='virtual'&&!m.light&&Number.isFinite(m.x));
});
