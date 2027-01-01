import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {atlasCatalogue,detailsFor,englishRows,fits} from '../src/atlas-index.js';
import {taneStarts,taneShip,taneApproach,taneTrack,isTane,tanePort} from '../src/tane-route.js';
import {courseOf,integerPath} from '../src/guide-path.js';
import {commandSpeed,commandHelm} from '../src/orders.js';
import {setDocking,dockingOrder} from '../src/docking-drive.js';
import {landingAt,cargoStatus} from '../src/coastal-berth.js';
import {startWest,westInfo} from '../src/western.js';
import {advanceFrame} from '../src/simulation.js';
import {KNOT} from '../src/units.js';

const start=(part,key)=>startWest(ships,'ryukyu',key,'archive',part);
const parts=Object.keys(taneStarts).map(Number);
const rad=Math.PI/180,dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);

test('種子島・屋久島の4港と8航路は船型を区別し、各便の入港開始地点を持つ',()=>{
  const items=atlasCatalogue().filter(p=>isTane(p.id,p.part));
  assert.equal(items.filter(p=>p.port).length,4);
  assert.equal(items.filter(p=>!p.port).length,8);
  assert.deepEqual(parts,Array.from({length:16},(_,i)=>210+i));
  for(const p of items){
    assert.equal(p.z,'jp');
    assert.deepEqual(p.line,taneTrack(p.part));
    assert.equal(fits(p,taneShip(p.part)),'');
    assert.ok(fits(p,'ferry145'));
    assert.throws(()=>start(p.part,'ferry145'),RangeError);
    assert.equal(detailsFor(p).source,'TANE-PORTS');
    assert.match(detailsFor(p).depth,/未確認/);
    assert.match(JSON.stringify(englishRows(p)),/unverified/i);
    assert.deepEqual(taneTrack(taneApproach(p.part)),p.line.slice(-4));
    const sim=start(p.part);
    assert.equal(sim.own.spec,ships[taneShip(p.part)]);
    assert.deepEqual(sim.west.route.chart.route,p.line);
    assert.match(westInfo(sim,(ja,en)=>en).status,new RegExp(tanePort(p.part,true).en));
    advanceFrame(sim,10);
    assert.ok(!sim.ended);
  }
  const freight=start(222);
  assert.equal(Math.round(freight.own.heading/rad),55);
  assert.equal(freight.own.speed/KNOT,4);
  assert.equal(start(0).west.route.chart.ports.length,7);
});

test('往復8便の船体が元の経路と整数方位の案内線で陸に触れない',()=>{
  for(const part of parts.filter(i=>i!==taneApproach(i))){
    const sim=start(part),spec=sim.own.spec;
    for(const path of [sim.west.path,integerPath(sim.west.path)])for(let i=1;i<path.length;i++){
      const a=path[i-1],b=path[i],heading=courseOf(a,b)*rad,n=Math.ceil(dist(a,b)/5);
      for(let j=0;j<=n;j++){
        const p={x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n,heading,spec};
        if(sim.coast.outside(p)||sim.coast.ground(p))assert.fail(JSON.stringify({part,i,j,p}));
      }
    }
  }
});

test('貨物船の両港は右舷付けで係留・荷役判定が成立する（停船配置試験）',()=>{
  for(const part of [224,225]){
    const sim=start(part),port=tanePort(part,true),local=sim.west.route.chart.toLocal;
    const a=local(...port.a),b=local(...port.b),d=dist(a,b);
    const x=(b.x-a.x)/d,z=(b.z-a.z)/d,h=sim.own.spec.beam/2+2;
    Object.assign(sim.own,{x:(a.x+b.x)/2+z*h,z:(a.z+b.z)/2-x*h,
      heading:Math.atan2(x,-z),speed:0,thrust:0,throttle:0});
    sim.groundSpeed=0;
    assert.equal(landingAt(sim).side,1);
    advanceFrame(sim,3);
    assert.ok(!sim.ended&&sim.mooring);
    assert.equal(cargoStatus(sim),'ready');
  }
});

// Scripted helm and engine commands using only the ordinary state integrator.
// This is a repeatable control test, not an in-game automatic berthing mode.
function voyage(part){
  const sim=start(part),b=sim.own,path=sim.west.path,port=tanePort(part,true);
  const local=sim.west.route.chart.toLocal,a=local(...port.a),d=local(...port.b),length=dist(a,d);
  let dx=(d.x-a.x)/length,dz=(d.z-a.z)/length;
  const nx=dz,nz=-dx,x=(a.x+d.x)/2,z=(a.z+d.z)/2;
  if((x-path.at(-4).x)*dx+(z-path.at(-4).z)*dz<0){dx=-dx;dz=-dz;}
  const anbo=port.key==='anbo',gap=anbo?8.8:7.25;
  let index=1,peak=0;
  const last=path.length-(anbo?3:2);
  for(let t=0;t<11000&&!sim.ended&&!sim.mooring;t++){
    const left=(x-b.x)*dx+(z-b.z)*dz,from=dist(b,path[0]),to=dist(b,path.at(-1));
    const inDeparture=()=>part<213?index<11:from<1600;
    if(index<last&&dist(b,path[index])<(inDeparture()?42:to<2000?55:to<4000?130:330))index++;
    const approach=index>=last;
    const f=Math.min(50,Math.max(anbo?-36:-100,-left+32));
    const aim=approach?{x:x+dx*f+nx*gap,z:z+dz*f+nz*gap}:path[index];
    const fly=b.speed/KNOT>15;
    const course=Math.atan2(aim.x-b.x,b.z-aim.z)/rad;
    const e=((course-b.heading/rad+540)%360)-180-b.yawRate/rad*(fly?4.7:3.6);
    const abs=Math.abs(e),angle=Math.sign(e)*(abs>10?30:abs>6?20:abs>2?10:abs>(fly?1.1:.35)?5:0);
    if(angle!==b.helm)commandHelm(b,angle);
    commandSpeed(b,approach?(left>75?3:left>3?1:0):inDeparture()?6:from<2500?10:to<800?3:to<1500?6:to<4000?10:43);
    if(from<2500||to<2500)advanceFrame(sim,1);
    else advanceFrame(sim,.001,1000,null,true);
    peak=Math.max(peak,b.speed/KNOT);
  }
  assert.ok(!sim.ended&&sim.west.arrived&&sim.mooring,JSON.stringify({part,ended:sim.ended,time:sim.time}));
  if(port.pontoon){
    assert.equal(sim.mooring.edge.key,'tane-'+port.key);
    assert.ok(dist(sim.own,path.at(-1))<10,'stop alongside the pontoon, not an adjacent berth');
    assert.ok(Math.cos(b.heading)*-dz+Math.sin(b.heading)*dx>.98,'aligned with the actual boarding face');
    if(process.env.TANE_REVIEW)console.log(JSON.stringify({part,face:sim.mooring.edge.key,heading:b.heading/rad,
      speedKt:b.speed/KNOT,offTarget:dist(sim.own,path.at(-1)),gap:landingAt(sim).gap,time:sim.time}));
  }
  assert.ok(dist(sim.own,path.at(-1))<55);
  return peak;
}
for(const part of [210,211,212,213,214,215]){
  test(taneStarts[part][0]+' 通し航行・減速・もやい',()=>assert.ok(voyage(part)>42.9));
}

test('新港発055°の貨物フェリーが西之表でスラスター使用後に通常操船に戻り係留する',()=>{
  const sim=start(222),b=sim.own,path=sim.west.path,port=tanePort(222,true);
  const local=sim.west.route.chart.toLocal,a=local(...port.a),d=local(...port.b),length=dist(a,d);
  const dx=(a.x-d.x)/length,dz=(a.z-d.z)/length,x=(a.x+d.x)/2,z=(a.z+d.z)/2;
  let index=1,pulseAt=null,resumed=false;
  for(let t=0;t<16500&&!sim.ended&&!sim.mooring;t++){
    const left=(x-b.x)*dx+(z-b.z)*dz,to=dist(b,path.at(-1));
    const last=path.length-4;
    if(index<last&&dist(b,path[index])<(index<6?90:to<2000?130:300))index++;
    if(pulseAt===null&&to<175&&b.speed/KNOT>=2&&b.speed/KNOT<3&&!sim.west.arrived)pulseAt=t;
    const elapsed=pulseAt===null?0:t-pulseAt;
    if(elapsed===1)assert.ok(setDocking(sim,true));
    if(elapsed>=1&&elapsed<=6){
      if(elapsed===5)assert.ok(b.docking.actual.bow<0);
      assert.ok(dockingOrder(sim,{bow:elapsed<=4?-.2:0}));
    }else{
      if(elapsed===7){
        assert.ok(setDocking(sim,false));
        assert.ok(!b.docking);
        resumed=true;
      }
      const f=Math.min(100,Math.max(-390,-left+Math.max(68,Math.min(164,left*.52))));
      const aim=index>=last?{x:x+dx*f-dz*13.8,z:z+dz*f+dx*13.8}:path[index];
      const course=Math.atan2(aim.x-b.x,b.z-aim.z)/rad;
      const error=((course-b.heading/rad+900)%360)-180-b.yawRate/rad*13;
      const angle=Math.round(Math.max(-35,Math.min(35,error*1.6))/5)*5;
      if(angle!==b.helm)commandHelm(b,angle);
      commandSpeed(b,index<6?6:index<8?10:to>3000?19:to>2200?10:to>1600?6:to>1100?4:left>40?2.5:b.speed/KNOT>.65?-4:0);
    }
    if(dist(b,path[0])<2500||to<2500)advanceFrame(sim,1);
    else advanceFrame(sim,.003,1000,null,true);
  }
  assert.ok(resumed&&!sim.ended&&sim.west.arrived&&sim.mooring,JSON.stringify({pulseAt,resumed,ended:sim.ended,time:sim.time}));
  assert.ok(dist(sim.own,path.at(-1))<55);
});

test('高速船浮桟橋で停止したまま開始し、手動で離岸できる。入港開始は沖で前進',()=>{
  for(const part of [210,211,212,213]){
    const s=start(part),b=s.own,dock=tanePort(part),face=landingAt(s);
    assert.equal(face.edge.key,'tane-'+dock.key);
    assert.ok(face.parallel&&face.gap>2&&face.gap<3.8);
    assert.ok(Math.abs(face.along-face.len*.5)<1);
    assert.ok(Math.abs(face.len-40)<1);
    assert.ok(Math.abs(b.heading/rad-(part===213?209:89))<2.5);
    assert.equal(b.speed,0);
    advanceFrame(s,4);
    assert.ok(!s.mooring&&!s.ended);
    commandSpeed(b,3);advanceFrame(s,8);
    assert.ok(b.speed>0&&!s.ended);
    assert.ok(start(taneApproach(part)).own.speed>0);
  }
});
test('鹿児島東側の開口を通り、西之表は中央地区の南を回って北東へ入る',()=>{
  const out=taneTrack(210),back=taneTrack(213);
  assert.deepEqual(out,[...back].reverse());
  assert.ok(out.some(([x,y])=>x>130.573&&x<130.574&&y>31.5915&&y<31.5932));
  assert.ok(out.some(([x,y])=>x>130.985&&x<130.988&&y<30.729));
  assert.ok(out.at(-1)[1]>out.at(-2)[1]);
});
