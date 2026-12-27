import test from 'node:test';
import assert from 'node:assert/strict';
import {CatmullRomCurve3,Vector3} from '../vendor/three.module.min.js';
import coast from '../data/coast.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import anchorages from '../data/anchorages.json' with {type:'json'};
import {project,positionText,unproject,fixedEpoch} from '../src/coordinates.js';
import {harborPaths} from '../src/harbor-depth.js';
import {harborWalls} from '../src/port-marks.js';
import {depthAt,soundings,depthWarning} from '../src/depth.js';
import {depthChart} from '../src/depth-chart.js';
import {advanceFrame,makeCoast,startSim,touch} from '../src/simulation.js';
import {setCruise} from '../src/dynamics.js';
import {safetyScan,shallowHull} from '../src/safety.js';

// Geometry regression for the simulator only. This is neither a navigational
// route nor a claim that a particular rudder order can produce these turns.
const index=makeCoast(coast),spec=ships.container;
const entrance=harborPaths.find(l=>l.name.startsWith('本港沖')).points;
const basin=harborPaths.find(l=>l.name.startsWith('本港・')).points;
const origin=project(139+40.393/60,35+18.170/60),course=273*Math.PI/180;
function relative(forward,right){
  const s=Math.sin(course),c=Math.cos(course);
  return {x:origin.x+forward*s+right*c,z:origin.z-forward*c+right*s};
}
function northOfPier(){
  // Two bends around the projecting structures, then merge into the same
  // fairway. Local coordinates are metres ahead and to starboard.
  const r=350,d=r*Math.SQRT1_2;
  return [origin,relative(35,0),relative(d,r-d),relative(r,r),
    relative(2*r-d,r+d),...entrance.slice(2)];
}

export function yokosukaTrack({fromScreenshot=false,offset=0,reverse=false}={}){
  const path=fromScreenshot?northOfPier():entrance;
  const points=[...path,...basin.slice(1)].map(p=>new Vector3(p.x,0,p.z));
  const curve=new CatmullRomCurve3(points);
  curve.arcLengthDivisions=1000;
  const count=Math.ceil(curve.getLength()/4),track=[];
  for(let i=0;i<=count;i++){
    const t=curve.getUtoTmapping(i/count),p=curve.getPoint(t),v=curve.getTangent(t);
    // Keep the full offset through the entrance. Taper back to the same
    // centreline before the narrower southbound leg past the inner piers.
    const u=Math.min(1,Math.max(0,(t*(points.length-1)-(path.length-4))/2));
    const side=offset*(1-u*u*(3-2*u));
    track.push({x:p.x-v.z*side,z:p.z+v.x*side,spec});
  }
  if(reverse)track.reverse();
  for(let i=0;i<track.length;i++){
    const a=track[i-1]??track[i],b=track[i+1]??track[i];
    track[i].heading=Math.atan2(b.x-a.x,a.z-b.z);
  }
  if(fromScreenshot&&!offset)track[reverse?count:0].heading=course+(reverse?Math.PI:0);
  return track;
}

function checkPassage(options){
  const sim={coast:index,traffic:[]};
  for(const own of yokosukaTrack(options)){
    sim.own=own;
    const hit=safetyScan(sim,2*Math.sin(own.heading),-2*Math.cos(own.heading),touch);
    if(hit)assert.fail(`${hit} at ${positionText(own)} ${JSON.stringify(options)}`);
    // The runtime accepts unknown depths. For this regression, require all
    // nine soundings across the bow, midships and stern to be present too.
    if(shallowHull(own,p=>depthAt(p)??0))
      assert.fail(`Missing hull depth at ${positionText(own)} ${JSON.stringify(options)}`);
  }
}

test('Yokosuka | 200 × 32 m container, 140 m of entrance offsets, inbound and outbound',()=>{
  assert.deepEqual([spec.length,spec.beam],[200,32]);
  assert.deepEqual(entrance.at(-1),basin[0]);
  for(const reverse of [false,true])for(let offset=-70;offset<=70;offset+=10)
    checkPassage({offset,reverse});
});

test('Yokosuka | diverted track from the reported 273° position reaches the basin and returns',()=>{
  for(const reverse of [false,true])checkPassage({fromScreenshot:true,reverse});
});

test('Yokosuka | simulated 200 m ship reaches the inner harbour by helm alone and can leave',()=>{
  // Drive the game physics against the geometry fixture. No traffic or
  // external current. After spawning, only issue 5-degree helm commands.
  for(const reverse of [false,true])for(const fromScreenshot of [false,true]){
    const track=yokosukaTrack({fromScreenshot,reverse});
    const sim=startSim(ships,{features:[]},index,'cargo'),b=sim.own;
    Object.assign(sim,{traffic:[],freeSailing:true,epoch:fixedEpoch});
    Object.assign(b,track[0]);
    setCruise(b,6);
    const distance=p=>Math.hypot(b.x-p.x,b.z-p.z);
    let i=0;
    while(sim.time<1800&&distance(track.at(-1))>=35){
      while(i+1<track.length&&distance(track[i+1])<distance(track[i]))i++;
      const target=track[Math.min(track.length-1,i+48)];
      const diff=Math.atan2(target.x-b.x,b.z-target.z)-b.heading-b.yawRate*8;
      const curve=2*380*Math.sin(diff)/Math.max(45,distance(target));
      const order=Math.sign(curve)*Math.min(35,30*Math.abs(curve*1.7)**(1/.45));
      b.rudder=b.helm=5*Math.round(order/5);
      advanceFrame(sim,1);
      assert.equal(sim.ended,null);
      assert.ok(soundings(unproject(b),sim.epoch+sim.time*1000,spec.draft).ukc>=1);
    }
    assert.ok(distance(track.at(-1))<35);
  }
});

test('Clearance | the 10 m reference alone never ends a voyage',()=>{
  assert.equal(depthWarning(9.9,5.5),'caution');
  assert.equal(depthWarning(10,5.5),null);
  assert.equal(depthWarning(5.5,5.5),'caution');
  assert.equal(depthWarning(5.49,5.5),'shoal');
  assert.equal(depthWarning(12.9,13),'shoal');
  assert.equal(depthWarning(13.99,13),'caution');
  assert.equal(depthWarning(14,13),null);
  assert.equal(depthWarning(null,20),null);
});

test('Yokosuka | the model preserves clearance after tide for both deep drafts',()=>{
  for(const draft of [13,20]){
    let adjusted=false;
    for(const epoch of [fixedEpoch,fixedEpoch+6*3600000]){
      for(const p of [...entrance,...basin,origin]){
        const {depth,ukc,bottom,tide}=soundings(unproject(p),epoch,draft);
        assert.ok(tide&&Number.isFinite(bottom),positionText(p));
        assert.ok(depth>=draft+1,`${positionText(p)} · ${draft} m draft`);
        assert.equal(ukc,depth-draft);
        assert.equal(depthWarning(depth,draft),null);
        if(bottom+tide.offset<draft+1)adjusted=true;
      }
    }
    assert.ok(adjusted,'include at least one sounding where tide-adjusted depth needs the model allowance');
  }
});

test('Chart | the 10 m warning follows a modelled water boundary inside a coarse shallow cell',()=>{
  const site=anchorages.find(p=>p.name.endsWith('SN01A')),own=project(site.lon,site.lat);
  let drawing=true,start,nearest=Infinity;
  const labels=[];
  const ctx={
    save(){},restore(){},beginPath(){},setLineDash(){},strokeText(){},translate(){},scale(){},arc(){},quadraticCurveTo(){},
    stroke(){drawing=false;},fillText(text){labels.push(text);},
    moveTo(x,y){start=[x,y];},
    lineTo(x,y){
      if(!drawing)return;
      // Two metres per pixel, with the anchorage at (300,300).
      nearest=Math.min(nearest,Math.hypot(x+start[0]-600,y+start[1]-600));
    }
  };
  depthChart(ctx,{own,west:true},600,600,.5,x=>(x-own.x)/2+300,z=>(z-own.z)/2+300,false);
  assert.ok(Math.abs(nearest-350)<1,'the contour should trace the 350 m model radius');
  assert.ok(labels.some(label=>/注意.*10 m/.test(label)));
});

test('Yokosuka | the pier on the original straight track and breakwaters still block the hull',()=>{
  const blocked=p=>safetyScan({coast:index,traffic:[],own:{...p,heading:course,spec}},0,0,touch);
  // The centre point lies in water but the port bow overlaps a pier.
  const first=relative(570,0);
  assert.equal(index.inland(first.x,first.z),false);
  assert.equal(blocked(first),'land');
  for(const wall of harborWalls){
    const [a,b]=wall.points;
    assert.equal(blocked({x:(a.x+b.x)/2,z:(a.z+b.z)/2}),'land',wall.name);
  }
});
