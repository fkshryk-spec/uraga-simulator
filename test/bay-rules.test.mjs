import test from 'node:test';
import assert from 'node:assert/strict';
import {project,unproject} from '../src/coordinates.js';
import {inside,zone} from '../src/zones.js';
import {bayPassages,bayInfo,inBayLane,kawasakiBlast,priorReport} from '../src/bay-rules.js';
import {bayAnchorages,drawBayChart,quarantine} from '../src/bay-rules-chart.js';
import {selfIntent,contactIntent,teachingArea} from '../src/route-signal-plan.js';
import {availableSounds} from '../src/route-signals.js';
import {anchoringPlan} from '../src/anchor.js';

const examples=[[139.687,35.449],[139.783,35.506],[139.818,35.564],[140.055,35.585]];
const ship=i=>({...project(...examples[i]),heading:0,speed:4,spec:{model:'container',length:200},active:true});
test('京浜・千葉4航路は施行規則別表第二の並び、川崎の起算点は累積',()=>{
  assert.deepEqual(bayPassages.map(p=>p.ring.length),[10,6,6,7]);
  for(const [i,r] of bayPassages.entries()){
    const own=ship(i);
    assert.equal(inBayLane(own),r,r.name);
    assert.equal(teachingArea(unproject(own)),r.id);
    assert.equal(anchoringPlan({own,freeSailing:true,traffic:[],epoch:0,time:0}).block,'lane');
    assert.equal(bayInfo({own},false).name,r.name);
    assert.equal(bayInfo({own,west:{geography:{mode:'suez'}}},false),null);
  }
  const kw=unproject(bayPassages[1].ring[2]);
  assert.ok(Math.abs(kw.lon-139.79966)<.00002&&Math.abs(kw.lat-35.50572)<.00002);
  assert.equal(inBayLane(project(139.815,35.39)),null);
});
test('航路の閾値は事前通報用。GT不明を排水量で代用しない',()=>{
  for(const [i,r] of bayPassages.entries()){
    const length=[160,null,300,140][i],gt=i===2?5000:1000;
    if(length){
      assert.equal(priorReport(r,{length}),true);
      assert.equal(priorReport(r,{length:length-1}),false);
    }
    assert.equal(priorReport(r,{model:'tanker',gt}),true);
    assert.equal(priorReport(r,{model:'tanker',gt:gt-1}),false);
    assert.equal(priorReport(r,{model:'tanker',displacementTons:80000}),null);
  }
  assert.equal(kawasakiBlast({model:'cargo',gt:4999}),false);
  assert.equal(kawasakiBlast({model:'cargo',gt:5000}),true);
  assert.equal(kawasakiBlast({model:'tanker',gt:1000}),true);
  assert.equal(kawasakiBlast({model:'cargo'}),null);
});
test('入出港・追越し用の汽笛、行会いの警告、港別進路旗とAIS記号',()=>{
  const sim={own:ship(2),mode:'harumiRun'};
  assert.equal(selfIntent(sim).row.flags,'2H');
  assert.deepEqual(availableSounds(selfIntent(sim),1).map(x=>x.pattern),['-.','-..']);
  assert.deepEqual(availableSounds(selfIntent({own:ship(1)}),1).map(x=>x.pattern),['--']);
  assert.deepEqual(availableSounds(selfIntent({own:ship(3)}),1),[]);
  assert.match(bayInfo({...sim,traffic:[{...sim.own,heading:Math.PI,z:sim.own.z-40}]},false).warning,/右側/);
  const ids=['YOK/HM','KWS/SU','TYO/R','CHB/D'];
  for(const [i,code] of ids.entries()){
    const own=ship(i),boat={...own,voyage:{},destinationRaw:'JP '+code};
    const row=contactIntent(boat);
    assert.equal(row.flags,'2'+code.split('/')[1]);
    assert.equal(selfIntent({own,routeSignalSelection:{area:row.area,id:row.id}}).row,row);
    assert.equal(contactIntent({...boat,destinationRaw:'JP '+ids[(i+1)%4]}),null);
  }
});
test('湾奥パックでも浦賀・中ノ瀬の対水12ノット・方向表示を継続',()=>{
  for(const [lon,lat,id] of [[139.78,35.23,'uraga'],[139.74,35.34,'nakanose']]){
    const own={...project(lon,lat),heading:0,speed:5};
    const z=zone(own);
    assert.equal(z.id,id);
    assert.equal(bayInfo({own,zone:z,west:{geography:{mode:'bay'}}},false).status,'STW 12 kt');
  }
});
test('京浜20錨地、検疫6区域を区別し海図に6航路を描画',()=>{
  assert.equal(new Set(bayAnchorages.map(q=>q.id)).size,20);
  assert.equal(quarantine.length,6);
  for(const a of [...bayAnchorages,...quarantine])assert.ok(a.radius>0||inside(a.center,a.ring),a.id);
  assert.ok(!inside(quarantine.at(-1).center,bayAnchorages.find(a=>a.id==='K2').ring));
  const labels=new Set();
  const ctx=new Proxy({fillText:text=>labels.add(text)},{get:(o,k)=>o[k]??(()=>{})});
  drawBayChart(ctx,1000,900,.009,x=>480+x*.009,z=>650+z*.009,false,true,()=>{});
  for(const name of ['浦賀水道航路','中ノ瀬航路',...bayPassages.map(q=>q.name)])assert.ok(labels.has(name));
});
