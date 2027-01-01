import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest,westCoast} from '../src/western.js';
import {commandHelm} from '../src/orders.js';
import {tick} from '../src/simulation.js';
import {KNOT} from '../src/dynamics.js';
import {ondoRoute,ondoStarts,ondoSpans,ondoInfo} from '../src/ondo.js';
import {project,unproject,fixedEpoch} from '../src/coordinates.js';
import {soundings,transitFloor,depthAt} from '../src/depth.js';
import {westernMarks,prepareWesternMarks} from '../src/west-marks.js';
import {aidCard,chartLight} from '../src/light-chart.js';
import {signalAt,topmark} from '../src/mark-signals.js';
import {routePacks} from '../src/area-loader.js';
import {panelSoundings} from '../src/water-panel.js';
import {civilianOnly,excluded} from '../src/passage-rules.js';

const boats=['pleasure','coastal499','box499','oil499','cement499'];

// Follow the exercise line using helm orders alone. The guide can switch
// legs before we reach a bend, so measure look-ahead from the previous
// leg until we pass the vertex. Smaller boats have a quicker rudder.
function steer(sim){
  const b=sim.own,{path,nav}=sim.west;
  const small=b.spec.model==='pleasure',look=small?55:112;
  let j=nav.i;
  const a=path[j-1],c=path[j];
  if(j>1&&(b.x-a.x)*(c.x-a.x)+(b.z-a.z)*(c.z-a.z)<0)j--;
  let p=path[j-1],q=path[j],dx=q.x-p.x,dz=q.z-p.z;
  let len=Math.hypot(dx,dz),d=look+((b.x-p.x)*dx+(b.z-p.z)*dz)/len;
  while(d>len&&j<path.length-1){
    d-=len;p=q;q=path[++j];
    dx=q.x-p.x;dz=q.z-p.z;len=Math.hypot(dx,dz);
  }
  const turn=Math.atan2(p.x+dx*d/len-b.x,b.z-p.z-dz*d/len)-b.heading;
  const error=(Math.atan2(Math.sin(turn),Math.cos(turn))-(small ? .12 : 8)*b.yawRate)*180/Math.PI-.08*b.actualRudder;
  const helm=Math.abs(error)<.65?0:Math.sign(error)*Math.min(small?5:20,5*(1+Math.floor(Math.abs(error)/3)));
  if(helm!==b.helm)commandHelm(b,helm);
}

function side(b,a){return (b.x-a.x)*Math.sin(a.theta)+(b.z-a.z)*Math.cos(a.theta);}
function along(b,a){return (b.x-a.x)*Math.cos(a.theta)-(b.z-a.z)*Math.sin(a.theta);}

for(const ship of boats){
  test('Ondo south approach → both bridges → Kure offshore · '+ship,()=>{
    const s=startWest(ships,'ondoKure',ship),b=s.own;
    const buoys=['B','A'].map(id=>westernMarks.find(m=>m.ondoPoint===id));
    const crossed=[],spans=ondoSpans.slice();
    assert.ok(buoys.every(m=>m&&b.z>m.z));
    assert.ok(ondoSpans.every(a=>side(b,a)>0));
    while(!s.ended&&!s.west.arrived&&s.time<3000){
      steer(s);
      const steps=ship==='pleasure'?1:4;
      for(let k=0;k<steps&&!s.ended&&!s.west.arrived;k++)tick(s,.25);
      if(buoys.length&&b.z<=buoys[0].z){
        const mark=buoys.shift();
        assert.ok(b.x-mark.x>b.spec.beam/2,mark.name+' to port');
        crossed.push(mark.ondoPoint);
      }
      const span=spans[0];
      if(span&&side(b,span)<=0){
        assert.ok(Math.abs(along(b,span))+b.spec.beam/2<30,span.name+' · central band');
        const depth=soundings(unproject(b),fixedEpoch,b.spec.draft);
        assert.equal(depth.bottom,5);
        assert.equal(depth.ukc,null);
        assert.equal(s.current,null);
        assert.deepEqual(panelSoundings(s,unproject(b),b.spec.draft),depth);
        crossed.push(span.name);spans.shift();
      }
    }
    assert.equal(s.ended,null,ship+' at '+s.time+' s · '+s.ended);
    assert.deepEqual(crossed,['B','音戸大橋','第二音戸大橋','A']);
    assert.ok(s.west.arrived&&s.west.nav.distance<220);
    const finish=project(132.54480,34.23630);
    assert.ok(Math.hypot(finish.x-b.x,finish.z-b.z)<220);
  });
}

test('Ondo · a single white lighthouse and two distinct entrance references',()=>{
  prepareWesternMarks();
  prepareWesternMarks();
  const towers=westernMarks.filter(m=>m.source==='NGA · M 5693');
  assert.equal(towers.length,1);
  const tower=towers[0],index=westCoast().index;
  assert.equal(tower.name,'音戸灯台');
  assert.deepEqual([tower.lon,tower.lat],[132+32/60+12/3600,34+11/60+57/3600]);
  assert.equal(index.inland(tower.x,tower.z),true);
  assert.deepEqual([tower.color,tower.focusHeight,tower.towerHeight],['white',38,9.4]);
  assert.equal(chartLight(tower),'Iso W 6s');
  assert.deepEqual([0,2.99,3,5.99,6].map(t=>signalAt(tower.light,t,0)),['white','white',null,null,'white']);
  const buoys=westernMarks.filter(m=>m.ondoPoint);
  assert.equal(buoys.length,2);
  for(const [id,name,lon,lat] of [
    ['A','音戸瀬戸北口灯浮標',132.53848505,34.20331761],
    ['B','音戸瀬戸南口灯浮標',132.53666667,34.19105314]
  ]){
    const m=buoys.find(m=>m.ondoPoint===id);
    assert.deepEqual([m.name,m.lon,m.lat],[name,lon,lat]);
    assert.equal(index.inland(m.x,m.z),false);
    assert.equal(topmark(m.color),'sphere');
    assert.equal(chartLight(m),'灯質未確認');
    assert.deepEqual(m.light.intervals,[]);
    assert.match(Object.fromEntries(aidCard(m).rows).注記,/基準点.*浮標位置・灯質は未確認/);
  }
});

test('Ondo · bridge axes, posted heights, design depths and unverified clearance',()=>{
  assert.deepEqual(ondoSpans.map(a=>[a.name,a.point,a.clearance,a.length]),[
    ['音戸大橋',[132.53747,34.19491],23.5,172],
    ['第二音戸大橋',[132.53888,34.19816],39,492]
  ]);
  for(const a of ondoSpans){
    assert.deepEqual({x:a.x,z:a.z},project(...a.point));
    assert.equal(westCoast().index.inland(a.x,a.z),false);
    const msg=ondoInfo({x:a.x,z:a.z+10},ja=>ja);
    assert.ok(msg.includes(a.name)&&msg.includes(a.clearance.toFixed(1))&&msg.includes('未確認'));
    for(const [dx,design] of [[0,5],[-29,5],[29,5],[-41,3],[41,3],[53,null]]){
      const p=unproject({x:a.x+dx,z:a.z});
      assert.equal(transitFloor(p),design);
      assert.equal(depthAt(p),design);
      const d=soundings(p,fixedEpoch,3.2);
      assert.equal(d.ondo,true);
      assert.deepEqual([d.bottom,d.depth,d.tide,d.ukc],[design,design,null,null]);
    }
  }
  const site=westernMarks.find(m=>m.ondoTower);
  assert.equal(depthAt(site),null);
});

test('Ondo · western and Kure packs, civilian and patrol fleet, all three starts',()=>{
  assert.deepEqual(routePacks('ondoKure'),['west','kure']);
  assert.equal(civilianOnly('ondoKure'),true);
  assert.equal(startWest(ships,'ondoKure').own.spec,ships.pleasure);
  const ids=Object.keys(ships);
  const allowed=[...boats,'jcl20','jpc23','jpc30','jpc35','jpm56','jps46','jps50','patrol428','usfrc'];
  assert.deepEqual(ids.filter(id=>!excluded('ondoKure',id)).sort(),allowed.slice().sort());
  for(const id of ids.filter(id=>!allowed.includes(id))){
    assert.throws(()=>startWest(ships,'ondoKure',id),RangeError,id);
  }
  const starts=[[132.53746,34.18905],[132.53746,34.19335],[132.53260,34.23192]];
  assert.equal(ondoStarts.length,starts.length);
  for(const id of allowed)for(const [part,point] of starts.entries()){
    const s=startWest(ships,'ondoKure',id,'archive',part),b=s.own;
    assert.equal(b.spec,ships[id]);
    assert.equal(b.speed,6*KNOT);
    assert.equal(s.west.path.length,ondoRoute.points.length);
    assert.deepEqual({x:b.x,z:b.z},project(...point));
    assert.equal(s.current,null);
    const displayed=panelSoundings(s,unproject(b),b.spec.draft);
    assert.deepEqual([displayed.depth,displayed.tide,displayed.ukc],[part===1?5:null,null,null]);
    tick(s,.25);
    assert.equal(s.ended,null,id+' · '+ondoStarts[part][0]);
  }
});
