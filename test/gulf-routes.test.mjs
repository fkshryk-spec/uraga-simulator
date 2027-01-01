import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes} from '../src/north-routes.js';
import {gulfPorts} from '../src/gulf-ports.js';
import {gulfTarget} from '../src/gulf-targets.js';
import {offset} from '../src/north-voyage.js';
import {advance,chart,embark,fleet,groupFor,initial,limits,panamaHandoff,shape} from '../src/north-voyage.js';
import {loadLand,isLand,nearestShore} from '../src/north-land.js';

const gulf=routes.filter(r=>r.gulf);
const hulls=fleet('gulf');
test('Departure and the rendered quay face or offshore buoy are distinct on all nine charts',async()=>{
  await loadLand('cu',id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64'),{cu:'cu'});
  for(const p of gulfPorts){
    const t=gulfTarget(p);
    assert.ok(t.range>90&&t.range<370,p.key);
    assert.ok(!isLand(t.point.lon,t.point.lat),p.key);
    if(p.kind==='loop'){
      const delta=offset(p,t.point);
      assert.ok(t.buoy&&Math.abs(delta.x+177)<.01&&Math.abs(delta.z+177)<.01);
      assert.ok(!t.edge);
    }else{
      // The 3D scene applies Y rotation to the apron and fender positions.
      const dz=t.apronZ+t.fenderZ-t.fenderDepth/2;
      const delta=offset(t.shore,t.point);
      assert.ok(Math.abs(delta.x-dz*Math.sin(t.theta))<.01);
      assert.ok(Math.abs(delta.z-dz*Math.cos(t.theta))<.01);
      for(const edge of t.edge)assert.ok(Math.abs(offset(t.point,edge).d-t.width/2)<.02);
    }
  }
});
test('Nine US energy origins connect to two different gates on the chart',async()=>{
  await loadLand('cu',id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64'),{cu:'cu'});
  assert.equal(gulfPorts.length,9);
  assert.equal(gulf.length,18);
  for(const port of gulfPorts){
    assert.ok(!isLand(port.lon,port.lat));
    const shore=nearestShore(port.lon,port.lat,2500);
    if(port.kind==='loop')assert.equal(shore,null);
    else assert.ok(shore.distance>100&&shore.distance<1000,port.key);
    const departures=gulf.filter(r=>r.key===port.key);
    assert.deepEqual(departures.map(r=>r.exit).sort(),['east','west']);
    for(const r of departures){
      const t=chart(r),stops=t.stages.map(s=>s.name);
      assert.equal(groupFor(r),'gulf');
      assert.deepEqual(r.points[0],[port.lon,port.lat,port.name]);
      const opts=initial(t);
      assert.equal(opts.ship.id,port.kind==='loop'?'vlcc':port.kind==='lng'?'lng':'crude');
      assert.ok(!limits(opts,t).error);
      if(r.exit==='east')assert.deepEqual(stops.slice(-2),['フロリダ海峡','大西洋・欧州方面']);
      else assert.deepEqual(stops.slice(-3),['ユカタン海峡','カリブ海','コロン沖・パナマ運河北口']);
    }
  }
});
test('No ULCV or military hull, no deep VLCC inland and no bypass to the historic locks',()=>{
  assert.equal(hulls.filter(h=>h.patrol&&h.model==='servicePatrol').length,17);
  assert.deepEqual(hulls.filter(h=>!h.patrol).map(h=>h.id),['crude','lng','vlcc']);
  for(const ship of hulls){
    const file=readFileSync(new URL('../assets/fleet/'+shape(ship)+'.glb',import.meta.url));
    assert.equal(file.toString('ascii',0,4),'glTF');
    assert.match(JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12))).asset.generator,/Blender/);
  }
  for(const r of gulf){
    const t=chart(r),opts=initial(t);
    for(const id of ['escort','container400'])assert.ok(limits({...opts,ship:{id}},t).error);
    for(const ship of hulls){
      const s={...opts,ship,done:true};
      assert.equal(!!limits(s,t).error,ship.id==='vlcc'&&r.key!=='loop');
      assert.equal(panamaHandoff(s,t),ship.id==='crude'&&r.exit==='west'?'tanker':null);
      assert.equal(panamaHandoff({...s,done:false},t),null);
      assert.equal(panamaHandoff({...s,end:1},t),null);
    }
  }
  assert.deepEqual(gulf.find(r=>r.exit==='west').points.at(-1).slice(0,2),
    JSON.parse(readFileSync(new URL('../data/panama.json',import.meta.url))).route[0]);
});
test('All eighteen assisted passages run from the selected terminal to the designated outlet',()=>{
  for(const r of gulf){
    const track=chart(r),opts={...initial(track),weather:'manual',phenomenon:'晴れ'};
    const s=embark(opts,track);
    advance(s,track,{},14*86400);
    assert.ok(s.done,r.id);
    assert.equal(s.at,track.length);
    assert.ok(Math.abs(s.lon-r.points.at(-1)[0])<1e-6);
    assert.ok(Math.abs(s.lat-r.points.at(-1)[1])<1e-6);
  }
});
