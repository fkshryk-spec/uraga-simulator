import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import ships from '../data/ships.json' with {type:'json'};
import {createBoat,setCruise} from '../src/dynamics.js';
import {shipHeight} from '../src/ship-height.js';
import {japanSpans,chartSpans} from '../src/bridge-spans.js';
import {jpClearances} from '../src/jp-clearances.js';
import {worldClearances} from '../src/world-clearances.js';
import {bridgeStep,bridgeTraffic,crossingText,chartClearance,ondoCivilian} from '../src/bridge-passage.js';
import {voyageProjection} from '../src/offshore.js';
import {project} from '../src/coordinates.js';

const charts=['blacksea','bosporus','dardanelles','newyork','panama','suez','redSea','chaophraya'].map(id=>{
  const {bridges}=JSON.parse(readFileSync(new URL('../data/'+id+'.json',import.meta.url),'utf8'));
  return {id,chart:{bridges,toLocal:id==='redSea'?voyageProjection(id).local:project}};
});

// Probe the signed normal to an actual deck. Distances are measured from the
// leading end of the model to the nearest deck edge. Vary travel direction and
// engine order independently so backing under a bridge exercises the stern.
const jp=name=>japanSpans.find(b=>b.name===name&&b.entry==null&&b.data!=null);
const ja=(j,e)=>j,en=(j,e)=>e;
function probe(b,spec,route,{side=1,astern=false,offset=0,from=30,to=22,step=10}={}){
  const heading=Math.atan2(b.v,b.u)+(side<0?Math.PI:0)+(astern?Math.PI:0);
  const point=gap=>{
    const t=side*(spec.length/2+b.edge+gap);
    return {x:b.x+b.u*offset-b.v*t,z:b.z+b.v*offset+b.u*t};
  };
  const p=point(from),q=point(to);
  const own=setCruise(createBoat(spec,p.x,p.z,heading),astern?-step:step);
  const sim={own,crossing:null,west:route?{route}:null,ocean:{fast:true}};
  const speed=own.speed;
  Object.assign(own,q,{routeSpeed:true});
  bridgeStep(sim,p.x,p.z,heading);
  return {sim,c:sim.crossing,own,speed,p,q,heading};
}

function checkStep(result,blocked,label){
  const {c,sim,own,speed,p,q,heading}=result;
  assert.equal(!!c?.stop,blocked,label);
  const point=blocked?p:q;
  assert.equal(own.x,point.x,label);
  assert.equal(own.z,point.z,label);
  assert.equal(own.heading,heading,label);
  assert.equal(own.speed,blocked?0:speed,label);
  assert.equal(sim.ocean.fast,!blocked,label);
  assert.equal(own.routeSpeed,!blocked,label);
  if(blocked){
    assert.ok(Number.isFinite(c.gap),label);
    for(const key of ['throttle','shaft','thrust','yawRate','starboardShaft','starboardThrust']){
      assert.equal(own[key],0,label+' '+key);
    }
  }
}

test('each Japanese and foreign crossing has a source, including unconfirmed clearances',()=>{
  const names=new Set(japanSpans.map(b=>b.name));
  assert.deepEqual(names,new Set(Object.keys(jpClearances)));
  const world=charts.flatMap(r=>r.chart.bridges);
  assert.deepEqual(new Set(world.map(b=>b.name)),new Set(Object.keys(worldClearances)));
  const locations=new Set(world.map(b=>[b.lon,b.lat,b.name].join('/')));
  assert.equal(locations.size,31);
  for(const [name,d] of Object.entries({...jpClearances,...worldClearances})){
    assert.match(d.url,/^https:\/\//,name);
    assert.ok(d.height===null||d.height>0,name);
    if(d.height===null)assert.match(d.datum,/未確認/,name);
  }
  for(const b of world){
    if(['swing','pontoon'].includes(b.kind)){
      assert.match(chartClearance(b,ja),/開放中/);
    }else if(worldClearances[b.name].height===null){
      assert.match(chartClearance(b,ja),/未確認/);
      assert.match(chartClearance(b,en),/unknown/i);
    }
  }
});

test('both directions at every span, ramp, railway segment and open leaf, including offshore and Black Sea repeats',()=>{
  const check=(b,route)=>{
    if(b.entry!=null)return;
    // Smallest playable boat fits all closed decks. The VLCC fits only the
    // Atlantic and Centennial bridges. Open leaves themselves stay solid.
    for(const side of [-1,1])for(const id of ['pleasure','vlcc']){
      const blocked=!!b.leaf||id==='vlcc'&&!['アトランティック橋','センテニアル橋'].includes(b.name);
      const tag=[route?.id??'Japan',b.name,b.segment,side,id].join(' ');
      for(const astern of [false,true]){
        const result=probe(b,ships[id],route,{side,astern,to:blocked?22:-90});
        checkStep(result,blocked,tag);
      }
    }
  };
  for(const b of japanSpans)check(b);
  for(const route of charts){
    for(const b of chartSpans(route.chart))check(b,route);
    // In Bangkok, neighbouring spans can already overlap the long hull
    // at the start of a probe. Verify those decks in isolation as well.
    if(route.id==='chaophraya')for(const entry of route.chart.bridges){
      const solo={...route,chart:{...route.chart,bridges:[entry]}};
      const [b]=chartSpans(solo.chart);
      const {c}=probe(b,ships.vlcc,solo);
      assert.ok(c.stop&&c.gap>0&&c.b.name===entry.name,entry.name);
    }
  }
});

test('Suez open leaves allow the channel between them, both in local and long voyage coordinates',()=>{
  for(const route of charts){
    for(const b of route.chart.bridges){
      if(!['swing','pontoon'].includes(b.kind))continue;
      const a=b.heading*Math.PI/180;
      const center={...route.chart.toLocal(b.lon,b.lat),u:Math.sin(a),v:-Math.cos(a),edge:0};
      for(const side of [1,-1]){
        checkStep(probe(center,ships.vlcc,route,{side,from:360,to:-580}),false,b.name);
      }
    }
  }
});

test('Ondo admits civilian and patrol craft within limits, excluding short naval vessels',()=>{
  const banned=new Set(['patrol428','jplh150','jplh140','jpl120','jpl95','jpl89','jpm72','jpm56','jps46','jps50','jpc35','jpc30','jpc23','jcl20','usnsc','usopc','usfrc','escort','escort190','escort197','escort248','escort161','escort150','escort133','destroyer118b','destroyer118a',
    'destroyer129','historic132','historic263','kurofune','usCruiser','usCarrier','lha257','carrier337','opv90','transport80','transport120',
    'battleship223','carrier261','carrier248','cruiser204a','cruiser204b','cruiser204c','cruiser201','cruiser162a','cruiser162b','cruiser175','destroyer134','destroyer118c',
    'carrier257b','carrier257a','light205b','light205a','light216','light193a','light193b','carrier219a','carrier219b','carrier260','carrier266']);
  for(const [id,spec] of Object.entries(ships)){
    assert.equal(ondoCivilian(spec),!banned.has(id),id);
    for(const b of japanSpans.filter(b=>b.ondo)){
      const gate=b.entry!=null,side=b.entry===1?-1:1;
      const label=b.name+' '+(gate?'entry ':'')+id;
      const reason=banned.has(id)&&!spec.patrol?'civil':gate?(spec.draft>5?'draft':null):
        shipHeight(spec).height>=(b.name==='音戸大橋'?23.5:39)?'height':null;
      const r=probe(b,spec,null,{side});
      checkStep(r,!!reason,label);
      if(reason)assert.equal(r.c.reason,reason,label);
      if(gate&&banned.has(id)&&!spec.patrol)checkStep(probe(b,spec,null,{side:-side}),false,label+' exit');
    }
  }
});

test('ship height, equality, hull width and a separate vessel restriction affect the decision',()=>{
  for(const [name,id,offset,blocked] of [
    ['明石海峡大橋','usCarrier',0,true],['明石海峡大橋','container364',0,false],
    ['大鳴門橋','ferry224',0,true],['関門橋','container364',0,false],
    ['レインボーブリッジ','liner1912',0,true],['レインボーブリッジ','escort',0,false],
    ['レインボーブリッジ','container',171,false],['レインボーブリッジ','container',175,true],
    ['レインボーブリッジ','pleasure',251,true]
  ])checkStep(probe(jp(name),ships[id],null,{offset}),blocked,name+' '+id+' '+offset);
  const r=charts.find(r=>r.id==='chaophraya');
  const b=chartSpans(r.chart).find(b=>b.name==='プミポン1橋');
  const hit=probe(b,ships.escort,r);
  checkStep(hit,true,b.name);
  assert.equal(hit.c.reason,'height');
  assert.equal(hit.c.limit,46.27);
  assert.match(crossingText(hit.c,ja).detail,/橋下高 未確認・通航上限 46\.27 m/);
  assert.match(chartClearance(b,ja),/橋下高 未確認・通航上限 46\.27 m/);
  assert.match(chartClearance(b,en),/Clearance unknown.*Vessel limit 46\.27 m/);
  const rama=r.chart.bridges.find(e=>e.name==='ラーマ3世橋');
  assert.match(chartClearance(rama,ja),/橋下高 34\.0 m・通航上限 32\.0 m/);
  checkStep(probe(b,ships.container,r),false,b.name);
});

test('lateral drift at constant deck distance stops at a lower band and a sustained set allows escape',()=>{
  const b=jp('レインボーブリッジ'),heading=Math.atan2(b.v,b.u);
  for(const side of [-1,1])for(const bank of [-1,1]){
    // Half-beam 16 m. 173 + 16 is within the 48.5 m band. 175 + 16
    // reaches the 42.7 m band, below the 44.91 m model height.
    const point=(lateral,normal)=>({
      x:b.x+b.u*lateral*bank-b.v*normal*side,
      z:b.z+b.v*lateral*bank+b.u*normal*side
    });
    const start=point(173,90);
    const own=setCruise(createBoat(ships.container,start.x,start.z,heading),4);
    const sim={own};
    Object.assign(own,point(175,90));
    bridgeStep(sim,start.x,start.z,heading);
    assert.equal(sim.crossing.reason,'height');
    assert.equal(sim.crossing.stop,true);
    assert.equal(sim.crossing.limit,42.7);
    assert.equal(own.speed,0);
    assert.equal(own.x,start.x);
    assert.equal(own.z,start.z);
    // Persisting drift pushes the hull towards the lower side of the
    // deck each step. A new order must still let it clear the structure.
    setCruise(own,-side*3);
    for(let normal=92;normal<=146;normal+=2){
      const {x,z}=own;
      Object.assign(own,point(175,normal));
      bridgeStep(sim,x,z,heading);
      assert.ok(!sim.crossing?.stop);
      assert.ok(Math.abs(own.speed)>0);
      const actual=side*((own.z-b.z)*b.u-(own.x-b.x)*b.v);
      assert.ok(Math.abs(actual-normal)<1e-6);
      const lateral=bank*((own.x-b.x)*b.u+(own.z-b.z)*b.v);
      if(normal<=138)assert.ok(Math.abs(lateral-173)<1e-6);
      if(normal>=144)assert.ok(Math.abs(lateral-175)<1e-6);
    }
  }
});

test('a scenery obstruction is labelled unknown in either language, never a charted height',()=>{
  for(const name of ['東京湾アクアブリッジ','あけみ橋','ゆりかもめ高架橋','りんかい線高架橋']){
    const result=probe(jp(name),ships.vlcc,null,{side:-1});
    checkStep(result,true,name);
    const {c}=result;
    assert.equal(c.reason,'mesh');
    assert.equal(c.limit,null);
    assert.match(crossingText(c,ja).detail,/橋下高 未確認/);
    assert.match(crossingText(c,en).detail,/Clearance unknown/);
  }
  const unlisted={...ships.pleasure,appearance:'unlisted-model'};
  const r=probe(jp('音戸大橋'),unlisted);
  checkStep(r,true,'unknown hull');
  assert.equal(r.c.reason,'unknownShip');
  assert.match(crossingText(r.c,ja).status,/船高 未確認/);
});

test('warn while approaching, brake before contact at different speeds and allow reversing clear',()=>{
  const b=jp('音戸大橋');
  for(const side of [-1,1])for(const astern of [false,true])for(const step of [.5,5,15]){
    const {c}=probe(b,ships.ropax,null,{side,astern,from:340,to:315,step});
    assert.equal(c.reason,'height');
    assert.equal(c.stop,false);
    const r=probe(b,ships.ropax,null,{side,astern,from:24.2,to:23.9,step});
    checkStep(r,true,'Ondo');
    assert.ok(r.c.gap>24);
    const {own,sim,p,heading}=r;
    // A side current while stopped must not suppress the warning.
    own.z+=.01;
    bridgeStep(sim,p.x,p.z,heading);
    assert.equal(sim.crossing.stop,true);
    assert.equal(own.z,p.z);
    setCruise(own,astern?2:-2);
    own.x=p.x-side*8*b.v;
    own.z=p.z+side*8*b.u;
    bridgeStep(sim,p.x,p.z,heading);
    assert.ok(!sim.crossing?.stop&&!sim.crossing?.reason);
    assert.ok(astern?own.speed>0:own.speed<0);
  }
});

test('a single accelerated step cannot bypass the whole deck or the chart index',()=>{
  const b=jp('明石海峡大橋');
  for(const side of [-1,1])for(const id of ['pleasure','vlcc']){
    const r=probe(b,ships[id],null,{side,from:2600,to:-3600});
    checkStep(r,id==='vlcc',id);
  }
});

test('traffic guard stops the same known tall civilian and releases the small boat',()=>{
  const b=jp('音戸大橋');
  for(const id of ['pleasure','ropax','escort']){
    const {p,q,heading}=probe(b,ships[id]);
    const t=Object.assign(createBoat(ships[id],p.x,p.z,heading),q,{speed:7,dx:1,dz:2,normal:3});
    bridgeTraffic({},t,p.x,p.z,heading);
    if(id==='pleasure'){
      assert.equal(t.x,q.x);
      assert.equal(t.speed,7);
    }else{
      assert.equal(t.routeHeld,true);
      assert.equal(t.z,p.z);
      assert.deepEqual([t.speed,t.dx,t.dz,t.normal],[0,0,0,0]);
    }
  }
});
