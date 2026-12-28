import test from 'node:test';
import assert from 'node:assert/strict';
import {drawChartMotion} from '../src/chart-motion.js';
import {groundVector,predictCPA,targetVector} from '../src/cpa.js';
import {KNOT,METRES_PER_NM} from '../src/units.js';
import {selectContact} from '../src/traffic-labels.js';

const colors={ink:'ink',muted:'muted',own:'own',ais:'ais',danger:'danger',
  selected:'selected',trail:'trail',deep:'deep'};
const own={heading:0,speed:5*KNOT,x:0,z:0,spec:{length:200,beam:32}};
const voyage={own,cog:90,sog:12,traffic:[],time:15,trail:[{x:-10,z:0}]};
const target={id:8,x:500,z:-100,heading:Math.PI/2,dx:0,dz:6*KNOT,active:true};
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} ≠ ${b}`);

function render(sim=voyage,options={}){
  const strokes=[],rotations=[],circles=[];
  let path,dash;
  const ctx={
    save(){},restore(){},translate(){},rotate(a){rotations.push(a);},
    arc(x,y,r){circles.push(r);},closePath(){},fill(){},
    beginPath(){path=[];},moveTo(x,y){path.push([x,y]);},lineTo(x,y){path.push([x,y]);},
    setLineDash(dashes){dash=dashes;},
    stroke(){strokes.push({color:this.strokeStyle,path,dash});}
  };
  const frame={w:1000,h:800,cx:0,cz:0,m:.1,minutes:3,traffic:true,trails:false,colors,...options};
  frame.x=p=>frame.w/2+(p.x-frame.cx)*frame.m;
  frame.y=p=>frame.h/2+(p.z-frame.cz)*frame.m;
  const hits=drawChartMotion(ctx,sim,frame);
  const lines=color=>strokes.filter(s=>s.color===color);
  const vector=color=>lines(color).find(s=>s.dash.length)?.path;
  return {strokes,rotations,circles,hits,lines,vector};
}

test('same simulation-time horizon on both true vectors, with separate heading lines',()=>{
  for(const minutes of [3,6,12])for(const rate of [1,20,2000]){
    const sim={...voyage,rate,traffic:[target]};
    const {lines,vector}=render(sim,{minutes});
    const [a,b]=vector('own'),[c,d]=vector('ais');
    close(b[0]-a[0],.1*METRES_PER_NM*12*minutes/60);close(b[1],a[1]);
    close(d[1]-c[1],.1*METRES_PER_NM*6*minutes/60);close(c[0],d[0]);
    const hdg=lines('ink')[0].path;
    assert.equal(hdg[0][0],hdg[1][0]);assert.ok(hdg[1][1]<hdg[0][1]);
    const tick=lines('own')[1].path;
    for(let i=1;i<=minutes;i++){
      const [left,right]=tick.slice((i-1)*2,i*2);
      close(left[0],a[0]+.1*METRES_PER_NM*12*i/60);
      close(left[0],right[0]);close((left[1]+right[1])/2,b[1]);
    }
  }
});

test('hull stays true scale, adding a locator only when small; zoom and pan preserve endpoints',()=>{
  const sim={...voyage,own:{...own,heading:1.2},sog:6};
  for(const m of [.01,.1,.4]){
    const {lines,rotations,vector,circles}=render(sim,{m,cx:300,cz:-120,mini:m<.1});
    const hull=lines('own').find(s=>s.path.length===5&&s.path[0][0]===0).path;
    assert.equal(rotations.at(-1),1.2);
    close(hull[2][1]-hull[0][1],200*m);close(hull[2][0]-hull[3][0],32*m);
    assert.equal(circles.length,m<.1?2:0);
    const [a,b]=vector('own');
    close(a[0],500-300*m);close(a[1],400+120*m);close(b[0]-a[0],.3*METRES_PER_NM*m);
  }
});

test('target tip agrees with CPA during give-way, no extrapolation of stopped or unknown targets',()=>{
  const sim={...voyage,sog:0,cog:null};
  const yielding={...target,x:20,z:-900,dx:0,dz:10,giveWayFactor:.5};
  const prediction=predictCPA(sim,yielding);
  assert.equal(prediction.seconds,180);assert.equal(prediction.distance,20);
  const {vector}=render({...sim,traffic:[yielding]});
  assert.equal(vector('own'),undefined);
  assert.deepEqual(vector('ais'),[[502,310],[502,400]]);
  for(const status of [{giveWayFactor:0},{voyage:{arrived:true}},{line:[],wait:6},{line:[],speed:0}]){
    assert.equal(render({...sim,traffic:[{...target,...status}]}).vector('ais'),undefined);
  }
  const missing={...sim,feed:{snapshot:{features:[{id:8,properties:{cog:null,sog:8,heading:null}}]}},
    traffic:[{...target,observed:true}]};
  assert.equal(predictCPA(missing,missing.traffic[0]).state,'missing');
  assert.equal(render(missing).vector('ais'),undefined);
  assert.equal(targetVector(sim,{...target,giveWayFactor:-1}),null);
  assert.equal(groundVector({cog:360,sog:12}),null);
  assert.equal(groundVector({cog:0,sog:102.3}),null);
});

test('only visible ship centres can be picked; selection and danger remain distinct',()=>{
  const sim={...voyage,traffic:[target,{...target,id:9,x:-9999},{...target,id:10,active:false},
    {...target,id:11,reference:true}],contactAlert:{id:8}};
  const {hits,lines,vector}=render(sim,{selected:target});
  assert.deepEqual(hits,[{x:550,y:390,ship:target}]);
  assert.ok(vector('danger'));
  assert.ok(lines('danger').some(s=>s.path.length===3));
  assert.ok(lines('selected').some(s=>s.path.length===12));
  assert.deepEqual(render(sim,{traffic:false}).hits,[]);
  assert.equal(render(sim,{traffic:false}).vector('danger'),undefined);
});

test('history preserves reported gaps, never splicing them onto a projected ship',()=>{
  const ship={...target,observed:true,seen:45000};
  const points=[0,1,2,3].map(i=>({time:10000*i,x:i*10,z:0,start:i===2}));
  const sim={...voyage,traffic:[ship],feed:{requestTrace:()=>({points})}};
  selectContact(sim,ship.id);
  const {lines}=render(sim,{trails:true,selected:ship});
  assert.deepEqual(lines('trail')[0].path,[[499,400],[500,400]]);
  assert.deepEqual(lines('muted')[0].path,[[500,400],[501,400],[502,400],[503,400]]);
  assert.deepEqual(render(sim,{trails:true,traffic:false}).lines('muted'),[]);
  assert.deepEqual(render(sim,{trails:false}).lines('trail'),[]);
});
