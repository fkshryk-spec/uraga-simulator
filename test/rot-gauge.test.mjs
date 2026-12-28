import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise,stepBoat} from '../src/dynamics.js';
import {commandHelm,orders,settleHelm} from '../src/orders.js';
import {STEP} from '../src/simulation.js';
import {ROT_RANGES,turnScale,turnDeflection,turnMarks,turnRate,setupBridgeReadout} from '../src/bridge-readout.js';

const perMinute=Math.PI/180/60;
const fleet=Object.entries(ships).filter(([,p])=>p.reverseKnots);
// Peak rate in °/min with the largest helm order offered at that speed, in still water.
// Mikasa tightens her circle for half an hour, so the turn goes on until the peak has stood for 300 s.
function hardOver(spec,knots){
  const b=setCruise(createBoat(spec),knots);
  commandHelm(b,Math.max(...orders(spec,knots).angles));
  let peak=0;
  for(let i=0,calm=0;calm<300/STEP&&i<3600/STEP;i++){
    stepBoat(b,STEP);settleHelm(b);
    if(Math.abs(b.yawRate)>peak){peak=Math.abs(b.yawRate);calm=0;}else calm++;
  }
  return peak/perMinute;
}

test('a hard-over turn from any ahead order stays on the scale',()=>{
  for(const [id,p] of fleet){
    const full=turnScale(p);
    assert.ok(ROT_RANGES.includes(full),id);
    for(const {v} of orders(p).ahead)assert.ok(hardOver(p,v)<=full,id+' '+v+' kt');
  }
});
test('the scale is the smallest range with 5% to spare at full ahead',()=>{
  for(const [id,p] of fleet){
    const need=1.05*hardOver(p,p.maxKnots),full=turnScale(p);
    assert.ok(full>=need,id);
    assert.ok(ROT_RANGES.every(range=>range>=full||range<need),id);
  }
});
test('large ships read ±60 or ±120°/min, quick ones ±300, the pleasure boat ±6000',()=>{
  const ranges={
    60:'vlcc usCarrier cape290',
    120:'liner1912 escort248 lng bulk190 container364 tanker asev container escort161 kurofune usCruiser escort',
    300:'escort133 ferry224 ferry144 hibiki shimakaze yukikaze ropax mikasa',
    6000:'pleasure'
  };
  for(const [full,ids] of Object.entries(ranges))for(const id of ids.split(' '))assert.equal(turnScale(ships[id]),Number(full),id);
  // Traffic-only contacts and a missing ship keep the minimum range.
  assert.equal(turnScale(ships.jetfoil),30);
  assert.equal(turnScale(undefined),30);
});
test('port turns read left of zero, the needle stops at either end and reports the overrun',()=>{
  const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' != '+expected);
  assert.deepEqual(turnDeflection(0,30),{rate:0,position:0,over:false});
  const port=turnDeflection(-12*perMinute,30),starboard=turnDeflection(12*perMinute,30);
  near(port.rate,-12);near(port.position,-.4);
  near(starboard.rate,12);near(starboard.position,.4);
  assert.equal(port.over||starboard.over,false);
  assert.equal(turnDeflection(29.9*perMinute,30).over,false);
  for(const [yaw,end] of [[30.1*perMinute,1],[-30.1*perMinute,-1],[4678*perMinute,1],[-4678*perMinute,-1]]){
    const {position,over}=turnDeflection(yaw,30);
    assert.equal(position,end);assert.equal(over,true);
  }
  near(turnDeflection(-4678*perMinute,6000).position,-4678/6000);
});
test('thirty divisions a side put the figures at 10, 20 and 30 on the minimum range',()=>{
  const marks=turnMarks(30);
  assert.deepEqual(marks.map(m=>m.rate),[-30,-25,-20,-15,-10,-5,0,5,10,15,20,25,30]);
  assert.deepEqual(marks.map(m=>m.label),['30','','20','','10','','0','','10','','20','','30']);
  assert.deepEqual(turnMarks(120).filter(m=>m.rate>0&&m.label).map(m=>m.label),['40','80','120']);
  for(const full of ROT_RANGES){
    assert.ok(Number.isInteger(full/30),'minor division '+full);
    assert.deepEqual(turnMarks(full).filter(m=>m.label).map(m=>m.rate),[-3,-2,-1,0,1,2,3].map(n=>n*full/3));
  }
});
test('a missing reading rests at zero where the text shows a dash',()=>{
  for(const yaw of [NaN,Infinity,-Infinity,undefined,null]){
    assert.equal(turnRate(yaw),'—');
    assert.deepEqual(turnDeflection(yaw,30),{rate:null,position:0,over:false});
  }
});
// Just enough of the page for the readout, counting what it writes.
function bridge(t){
  let writes=0,en=false,query;
  const counted=target=>new Proxy(target,{set(o,key,value){writes++;o[key]=value;return true;}});
  const element=()=>{
    const names=new Set(),attributes={};
    return {style:counted({}),dataset:{},children:[],addEventListener(){},
      classList:{toggle(name,on){if(names.has(name)!==on){writes++;names[on?'add':'delete'](name);}},contains:name=>names.has(name)},
      getAttribute:name=>attributes[name]??null,setAttribute(name,value){writes++;attributes[name]=String(value);},
      replaceChildren(...children){writes++;this.children=children;}};
  };
  const ui={},$=id=>ui[id]??=element(),roomy={matches:true};
  globalThis.document={querySelectorAll:()=>[],createElement:element};
  globalThis.matchMedia=asked=>{query=asked;return roomy;};
  t.after(()=>{delete globalThis.document;delete globalThis.matchMedia;});
  const sim={own:{spec:ships.container,yawRate:0,x:0,z:0,heading:0},traffic:[]};
  const readout=setupBridgeReadout({$,tr:(ja,english)=>en?english:ja,getSim:()=>sim,isEnglish:()=>en,
    t:(id,v)=>{if($(id).textContent!==String(v))$(id).textContent=v;},
    openContact(){},refresh(){},view:{setQuality(){},highlightContact(){},visibleContacts:[]}});
  return {$,sim,readout,roomy,query,written:()=>writes,english(){en=true;},
    frame(yaw){sim.own.yawRate=yaw*perMinute;readout.update();}};
}
test('the gauge follows the own ship and language, and an unchanged frame writes nothing',t=>{
  const {$,sim,readout,written,english,frame}=bridge(t),gauge=$('rotGauge');
  readout.reset();
  assert.deepEqual(['aria-valuemin','aria-valuemax','aria-label'].map(gauge.getAttribute),['-120','120','回頭角速度計']);
  assert.match(gauge.getAttribute('title'),/左回頭は左.*±120°\/min$/);
  assert.deepEqual($('rotTicks').children.map(tick=>[tick.style.left,tick.textContent,tick.className??'']).filter((_,i)=>i%3===0),
    [['0%','120','figure'],['25%','',''],['50%','0','zero'],['75%','',''],['100%','120','figure']]);
  assert.equal($('rotNeedle').style.left,'50%');
  assert.equal($('rotFill').style.clipPath,'inset(0 50% 0 50%)');
  assert.equal(gauge.classList.contains('turning')||gauge.classList.contains('over'),false);
  frame(.04);
  assert.equal(gauge.classList.contains('turning'),false);
  frame(60);
  assert.equal($('rotNeedle').style.left,'75%');
  assert.equal($('rotFill').style.clipPath,'inset(0 25% 0 50%)');
  assert.deepEqual(['aria-valuenow','aria-valuetext'].map(gauge.getAttribute),['60','S 60.0°/min']);
  assert.equal(gauge.classList.contains('turning')&&!gauge.classList.contains('over'),true);
  const settled=written();
  frame(60);
  assert.equal(written(),settled);
  frame(-150);
  assert.equal($('rotNeedle').style.left,'0%');
  assert.equal($('rotFill').style.clipPath,'inset(0 50% 0 0%)');
  assert.deepEqual(['aria-valuenow','aria-valuetext'].map(gauge.getAttribute),['-150','P 150.0°/min']);
  assert.equal(gauge.classList.contains('over'),true);
  frame(NaN);
  assert.equal($('rotNeedle').style.left,'50%');
  assert.deepEqual(['aria-valuenow','aria-valuetext'].map(gauge.getAttribute),['0','—']);
  assert.equal(gauge.classList.contains('turning')||gauge.classList.contains('over'),false);
  // A paused voyage draws no frame, so the reset itself follows the language and the ship.
  frame(60);english();sim.own.spec=ships.pleasure;
  readout.reset();
  assert.deepEqual(['aria-valuemin','aria-valuemax','aria-label'].map(gauge.getAttribute),['-6000','6000','Rate-of-turn indicator']);
  assert.match(gauge.getAttribute('title'),/port left.*±6000°\/min$/);
  assert.deepEqual($('rotTicks').children.filter(tick=>tick.textContent).map(tick=>tick.textContent),['6000','4000','2000','0','2000','4000','6000']);
  assert.equal($('rotNeedle').style.left,'50.5%');
});
test('a window too small to show the gauge leaves it alone until there is room',t=>{
  const {$,readout,roomy,query,written,frame}=bridge(t),gauge=$('rotGauge');
  // The stylesheet opens the gauge under the condition the readout asks about.
  assert.ok(readFileSync(new URL('../src/bridge-readout.css',import.meta.url),'utf8').includes('@media'+query+'{'));
  roomy.matches=false;
  readout.reset();frame(30);
  const idle=written();
  frame(-30);
  assert.equal(written(),idle);
  assert.equal(gauge.getAttribute('aria-valuemax'),null);
  assert.equal($('rotTicks').children.length,0);
  roomy.matches=true;
  frame(-30);
  assert.deepEqual(['aria-valuemax','aria-valuenow'].map(gauge.getAttribute),['120','-30']);
  assert.equal($('rotTicks').children.length,13);
  assert.equal($('rotNeedle').style.left,'37.5%');
});
