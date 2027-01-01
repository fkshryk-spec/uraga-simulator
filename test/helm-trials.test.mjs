import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import records from '../data/ship-sources.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {createBoat,setCruise,stepBoat,KNOT,merchantGear} from '../src/dynamics.js';
import {startSim,makeCoast,tick,STEP} from '../src/simulation.js';
import {editRig,stepRig,polar} from '../src/wind-rig.js';
import {setAutomatic} from '../src/auto-steering.js';
import {excluded} from '../src/passage-rules.js';
import {dockingGear} from '../src/docking-drive.js';

const close=(x,y,tol)=>assert.ok(Math.abs(x-y)<tol,x+' vs '+y);
const shore=makeCoast(coast);
function trial(p,kts,angle){
  const b=setCruise(createBoat(p),kts);
  b.helm=b.rudder=angle;
  if(!angle)b.throttle=-1;
  let advance;
  for(let i=0;i<30*700;i++){
    stepBoat(b,1/30);
    if(!angle&&b.speed<=0)return {reach:-b.z,seconds:(i+1)/30};
    if(!advance&&Math.abs(b.heading)>=Math.PI/2)advance=-b.z;
    if(Math.abs(b.heading)>=Math.PI)return {advance,diameter:Math.abs(b.x),kts:b.speed/KNOT};
  }
  assert.fail(p.appearance+' trial timed out');
}

test('Motor cadets · independent turn and crash-stop reference conditions',()=>{
  const g=ships.cadetGinga,b=ships.cadetSeiun;
  const t=trial(g,18.65,35);
  close(t.advance,263,3);close(t.diameter,326,3);close(t.kts,9.4,.4);
  close(trial(g,18.65,-35).diameter,300,4);
  close(trial(b,10,35).kts,4,.25);
  close(trial(b,10,-35).kts,3.6,.25);
  for(const [v,x,seconds] of [[8,276,121.4],[20.5,884,157.1]]){
    const r=trial({...b,maxKnots:Math.max(v,b.maxKnots)},v,0);
    close(r.reach,x,5);close(r.seconds,seconds,1.5);
  }
});

test('Coast guard handling · Uraga and overseas access, with naval and icebreaker limits intact',()=>{
  const hulls=Object.values(ships).filter(p=>p.guardType);
  assert.equal(hulls.length,16);
  for(const id of ['opv90','escort150','usCarrier'])assert.ok(excluded('singaporeStrait',id),id);
  for(const p of hulls){
    const key=p.appearance;
    assert.ok(merchantGear(p)&&p.patrol&&p.handlingEstimate);
    assert.ok(p.name.includes(String(p.length))&&p.name.includes(p.guardType));
    for(const mode of ['singaporeStrait','north','auckland','aden'])assert.equal(excluded(mode,key),'',mode+' '+key);
    for(const mode of ['syowa','ne','nw'])assert.ok(excluded(mode,key),mode+' '+key);
    const insideOndo=['jpm56','jps46','jps50','jpc35','jpc30','jpc23','jcl20','usfrc'].includes(key);
    assert.equal(!excluded('ondoKure',key),insideOndo,'Ondo bridge height and draft '+key);
    assert.equal(records.vessels[key].name[0],p.name);
    assert.ok(records.vessels[key].refs.every(r=>new URL(r.url).protocol==='https:'));
    assert.equal(dockingGear(p).bow,p.bowJet);
    const b=createBoat(p);b.throttle=1;
    for(let t=0;t<1500;t+=.2)stepBoat(b,.2);
    close(b.speed/KNOT,p.maxKnots,.02);
    assert.ok(trial(p,p.maxKnots,35).diameter>p.length);
    assert.ok(trial(p,p.maxKnots,0).reach>p.length);
  }
  close(trial(ships.usnsc,25,20).diameter,705*.9144,2);
  close(trial(ships.usnsc,28,0).reach,3.5*ships.usnsc.length,2);
});

function bark(key,order={},speed=8){
  const s=startSim(ships,{features:[]},shore,key);
  s.traffic=[];
  setCruise(s.own,speed);
  stepRig(s,STEP);
  editRig(s,{mode:'sail',from:67,ms:10,...order});
  return s;
}
function integrate(s,seconds){
  for(let i=0;i<seconds/STEP;i++){stepRig(s,STEP);stepBoat(s.own,STEP)}
}
for(const key of ['cadetNippon','cadetKaiwo']){
  test(key+' · yard trim, reefing, headwind, heel, leeway and harbour interlock',()=>{
    const s=bark(key),b=s.own,r=b.rig;
    assert.equal(r.canvas,0);assert.equal(dockingGear(b.spec).kind,'twin');
    integrate(s,25);assert.equal(r.canvas,1);
    assert.ok(b.sailHeel>0&&b.windDrive.sway<0);
    const target=polar(b,r);
    assert.ok(target>0&&polar(b,{...r,yard:r.yard-80})<target*.25);
    assert.equal(polar(b,{...r,from:0}),0);
    editRig(s,{ms:20});integrate(s,20);assert.equal(r.canvas,.25);
    b.docking={};stepRig(s,STEP);assert.equal(r.mode,'steam');assert.equal(r.canvas,0);
    editRig(s,{mode:'mix'});assert.equal(r.mode,'steam');
  });
  test(key+' · course change by tacking or wearing and recovery from a missed tack',()=>{
    for(const maneuver of ['tack','wear']){
      const s=bark(key,{maneuver});
      integrate(s,440);
      assert.equal(s.own.rig.maneuver,'');
      assert.ok(maneuver==='tack'?s.own.heading>2:s.own.heading<-.65);
    }
    const s=bark(key,{maneuver:'tack',from:42},.5);
    integrate(s,110);assert.equal(s.own.rig.maneuver,'failed');assert.ok(s.own.speed<0);
    editRig(s,{mode:'mix'});s.own.throttle=.45;integrate(s,65);assert.ok(s.own.speed>0);
    assert.equal(s.own.rig.maneuver,'');
  });
  test(key+' · automatic engine assist uses through-water speed when the lever is at stop',()=>{
    const s=bark(key,{from:0,upwind:'engine'});assert.ok(setAutomatic(s,'hold'));
    for(let i=0;i<120;i++)tick(s,STEP);
    assert.ok(s.own.rig.assist&&s.own.throttle>0);
    editRig(s,{upwind:'tack'});
    for(let i=0;i<120;i++)tick(s,STEP);
    assert.equal(Math.abs(s.own.rig.tack),1);assert.equal(s.own.throttle,0);
  });
}
