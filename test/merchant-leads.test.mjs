import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};
import {startSim,makeCoast,advanceFrame} from '../src/simulation.js';
import {supplyAction} from '../src/bunker-service.js';
import {startWest} from '../src/western.js';
import {demand} from '../src/coastal-berth.js';
import {lineEnds,leadPlan,bollardLayout} from '../src/line-stations.js';
import {beginManualLines} from '../src/manual-lines.js';

const turn=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const cross=(a,b,c,d)=>turn(a,b,c)*turn(a,b,d)<-1e-7&&turn(c,d,a)*turn(c,d,b)<-1e-7;
function inspect(b,face,checkAngles=true){
  const plan=leadPlan(b,face,lineEnds(b,face,0),0);
  const s=Math.sin(b.heading),c=Math.cos(b.heading),n=bollardLayout(face.edge).count;
  assert.equal(plan.length,6);
  for(const [i,{ship,fairlead:f,shore:p,post,bight}] of plan.entries()){
    assert.ok(f);
    assert.ok(post>-.5&&post<n-.5,'target on the available edge');
    const along=(p.x-f.x)*s-(p.z-f.z)*c;
    const across=face.side*((p.x-f.x)*c+(p.z-f.z)*s);
    const angle=Math.atan2(across,Math.abs(along))*180/Math.PI;
    assert.ok(across>0);
    assert.equal(bight,i>=4);
    if(i===0||i===3)assert.ok((i===0?-1:1)*along>=.049*b.spec.length);
    if(i===1||i===2){
      assert.ok((i===1?1:-1)*along>0);
      if(checkAngles)assert.ok(Math.abs(angle-45)<5,'end line '+angle);
    }
    if(i>=4&&checkAngles)assert.ok(angle>84.5,'breast '+angle);
    for(const other of plan.slice(i+1)){
      const {ship:a,fairlead:g,shore:q}=other;
      for(const [x,y] of [[ship,f],[f,p]])for(const [u,v] of [[a,g],[g,q]]){
        assert.equal(cross(x,y,u,v),false,'line '+i+' intersects another line in plan');
      }
    }
  }
  return plan;
}

test('merchant lines · six leads stay ordered on either side and at both berth orientations',()=>{
  for(const spec of [ships.ropax,ships.ferry145,ships.cement499,ships.container,ships.vlcc,ships.jetfoil30]){
    const L=spec.length;
    for(const side of [-1,1])for(const dir of [-1,1])for(const raft of [false,true]){
      const edge={x:0,z:dir*L*.74,u:0,v:-dir*L*.74,nx:-side,nz:0,height:3,raftId:raft?'host':null};
      const b={x:-side*(spec.beam/2+1.3),z:0,spec,heading:0};
      const work={},face={side,edge,work};
      const plan=inspect(b,face);
      // Moving while the lines are tended must not change the receiving posts.
      b.z+=.4;
      assert.deepEqual(inspect(b,face,false).map(l=>l.shore),plan.map(l=>l.shore));
    }
  }
});

test('off-centre, short host and manual work · no crossing or out-of-bounds receiver',()=>{
  for(const spec of [ships.jetfoil,ships.box499,ships.bunker95,ships.pctc,ships.container400]){
    const L=spec.length;
    const b={x:spec.beam/2+1.6,z:.065*L,spec,heading:0};
    const edge={x:0,z:.4*L,u:0,v:-.4*L,nx:1,nz:0,height:6,raftId:'host'};
    const stations=[.16,.43,-.43,-.16,.3,-.3].map((at,i)=>({at,post:i%2,bight:i>=4}));
    const face={side:-1,edge,work:{manual:true,stations}};
    const before=structuredClone(stations);
    inspect(b,face,false);
    assert.deepEqual(stations,before);
  }
});

test('actual secured positions · oil coaster at Chiba and supply alongside ferry',()=>{
  const a=startWest(ships,'chiba','oil499','archive',127);
  a.driftOff=true;
  demand(a,1);advanceFrame(a,6);demand(a);advanceFrame(a,42);
  assert.ok(a.mooring.work.brake);assert.equal(a.mooring.side,1);
  const plan=inspect(a.own,a.mooring);
  assert.ok(beginManualLines(a));
  const {manual,stations}=a.mooring.work;
  for(const [i,{fairlead:f,shore:p,post}] of plan.entries()){
    assert.equal(stations[i].post,post);
    assert.equal(manual.rows[i].length,Math.hypot(p.x-f.x,p.z-f.z,p.y-f.y));
  }
  const b=startSim(ships,{features:[]},makeCoast(coast),'bunkerPractice');
  advanceFrame(b,.4);assert.ok(supplyAction(b));advanceFrame(b,56);
  assert.ok(b.mooring.work.brake);assert.equal(b.mooring.side,-1);
  inspect(b.own,b.mooring);
});

test('escort and patrol layouts are unchanged',()=>{
  for(const spec of [ships.escort,ships.escort150,ships.patrol428,ships.historic263]){
    const b={x:15,z:0,heading:0,spec},edge={x:0,z:-200,u:0,v:200,nx:1,nz:0,height:3};
    const face={side:-1,edge,work:{}},ends=lineEnds(b,face,0);
    const plan=leadPlan(b,face,ends,0);
    assert.deepEqual(plan.map(p=>p.ship),[0,0,1,1,0,1].map(i=>ends[i].ship));
    assert.ok(plan.every(p=>!p.extra&&!p.fairlead));
  }
});
