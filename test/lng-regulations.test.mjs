import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {largeGasCarrier} from '../src/lng-rules.js';
import {preflight,pilotStandard} from '../src/pilotage.js';
import {rulesFor} from '../src/regulatory-audit.js';
import {bayPassages,priorReport,kawasakiBlast} from '../src/bay-rules.js';
import {bisanLaunch} from '../src/bisan-rules.js';
import {pilotBoarding} from '../src/pilot-boarding.js';
import {excluded} from '../src/passage-rules.js';

const gas=ships.lng;
// Artificial 07:00–17:00 solar interval to exercise the reported-hour
// boundaries independently from the renderer and seasonal variations.
const jst=(h,m=0)=>Date.UTC(2026,11,25,h-9,m);
const sun=(t)=>Number(t>=jst(7)&&t<jst(17));
const check=(id,h,m=0,daylight=sun)=>preflight(id,gas,false,false,jst(h,m),daylight);
test('Loaded LNG is a civilian dangerous-goods ship, not assumed for a generic tanker',()=>{
  assert.equal(largeGasCarrier(gas),true);
  for(const s of [ships.vlcc,ships.tanker,{...gas,dangerousCargo:false},{...gas,gt:24999}])
    assert.equal(largeGasCarrier(s),false);
  assert.equal(excluded('sunda','lng'),'');
  assert.equal(check('sunda',1).message,'');
  assert.equal(preflight('cargo',ships.vlcc,true,false,jst(5),sun).message,'');
  assert.equal(kawasakiBlast(gas),true);
  assert.equal(kawasakiBlast({...gas,gt:1000}),false);
  assert.equal(priorReport(bayPassages.find(b=>b.id==='tokyoPort'),gas),false);
});
test('Uraga entry windows use direction, conditional night equipment and the actual first daylight hour',()=>{
  assert.equal(rulesFor('lng').id,'uraga');
  assert.ok(rulesFor('lng').report.sources.some(s=>s.includes('shido_japan.pdf#page=5')));
  assert.equal(pilotBoarding('lng'),pilotBoarding('cargo'));
  assert.equal(check('lng',12).blocked,false);
  assert.match(check('lng',12).message,/強制水先.*進路警戒船.*消防設備船/);
  assert.match(check('lng',20).message,/暗視/);
  assert.equal(check('lng',4,59).blocked,false);
  assert.equal(check('lng-inbound',5,0).blocked,true);
  assert.equal(check('lng-inbound',5,59).blocked,true);
  assert.equal(check('lng',6).blocked,false);
  assert.equal(check('lng',5,1,t=>Number(t>=jst(5,45)&&t<jst(18))).blocked,false);
  assert.equal(check('lng-south',19,59).blocked,true);
  assert.equal(check('lng-outbound',20).blocked,false);
  assert.equal(check('lng-south',4).blocked,false);
  assert.match(check('lng-south',4).message,/暗視/);
  assert.equal(preflight('lng',gas,true).blocked,false);
});
test('Local instructions differ at Irago, Bisan and Kurushima',()=>{
  assert.equal(check('irago',18,59).blocked,true);
  assert.match(check('irago',19).message,/暗視/);
  assert.equal(check('irago',2,59).blocked,false);
  assert.equal(check('irago',3).blocked,true);
  assert.match(check('kurushima',20).message,/昼間.*中水道.*進路警戒船と第四種消防設備船/);
  assert.match(check('bisan',20).message,/昼間/);
  assert.match(bisanLaunch('bisan',{...gas,length:190},{visibility:2000}),/待機/);
  assert.doesNotMatch(bisanLaunch('bisan',{...gas,length:190,gt:24999},{visibility:2000}),/待機/);
});
test('Kanmon pilot acceptance distinguishes loaded LNG night GT, required escort and all-day draft',()=>{
  const r=pilotStandard({...gas,night:true});
  assert.equal(r.nightLimit,10000);
  assert.ok(r.needsEscort&&r.nightGT&&r.tooDeep);
  assert.equal(r.tooLong,false);
  for(const mode of ['kanmon','kanmonEast','kureKanmon']){
    const a=preflight(mode,gas,false),b=preflight(mode,gas,true);
    assert.ok(a.blocked&&b.blocked);
    assert.match(a.message,/喫水11.9m.*強制水先.*前路警戒船1隻/);
    assert.doesNotMatch(a.message,/10000 GT/);
    assert.match(b.message,/10000 GT/);
    assert.equal(preflight(mode,{...gas,draft:10},false).blocked,false);
    assert.equal(preflight(mode,{...gas,draft:10},true).blocked,true);
  }
});
