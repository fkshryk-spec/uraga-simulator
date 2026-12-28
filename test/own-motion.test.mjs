import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import coastData from '../data/coast.json' with {type:'json'};
import {makeCoast,setWater,startSim,tick} from '../src/simulation.js';
import {KNOT,METRES_PER_NM} from '../src/units.js';
import {ownMotion,trackInk} from '../src/own-motion.js';

function draw(sim){
  const parts=[[],[],[]];
  ownMotion(sim,sim.own,(x,z,tx,tz,k)=>parts[k].push({x,z,tx,tz}));
  return parts;
}
const coast=makeCoast(coastData);
const near=(a,b)=>assert.ok(Math.abs(a-b)<.001,a+' vs '+b);
for(const east of [0,1,-1])test('Uraga 3D: actual path, bow and 3-minute vector in '+east+' kt eastward set',()=>{
  const s=startSim(ships,{features:[]},coast,'cargo');
  const {x,z}=s.own;
  setWater(s,0,()=>({vx:east*KNOT,vz:0}));
  for(let i=0;i<60*45;i++)tick(s);
  const [past,heading,motion]=draw(s);
  assert.equal(s.ended,null);
  assert.equal(past.length,s.trail.length);
  near(past[0].x,s.own.x);near(past[0].z,s.own.z);
  near(past.at(-1).tx,x);near(past.at(-1).tz,z);
  near(s.own.x-x,east*KNOT*45);
  near(heading.at(-1).tx,s.own.x);
  assert.ok(heading.at(-1).tz<s.own.z);
  near(motion[0].tx,s.own.x+east*KNOT*180);
  near(motion[0].tz,s.own.z-12*KNOT*180);
  assert.notDeepEqual(trackInk[1],trackInk[2]);
  const before=structuredClone(s.trail);
  s.hideOwnMotion=true;
  assert.deepEqual(draw(s),[[],[],[]]);
  assert.deepEqual(s.trail,before);
  s.hideOwnMotion=false;
  assert.deepEqual(draw(s),[past,heading,motion]);
});
test('No false forward vector when stopped, backing or missing a COG',()=>{
  const s={own:{x:0,z:0,heading:0,spec:ships.container},groundSpeed:0,cog:null};
  assert.equal(draw(s)[2].length,0);
  s.groundSpeed=2;
  assert.equal(draw(s)[2].length,0);
  s.cog=180;
  near(draw(s)[2][0].tz,360);
  s.cover=true;
  assert.deepEqual(draw(s),[[],[],[]]);
});
test('3D limits trail length without truncating chart data or connecting teleports',()=>{
  const s={own:{x:0,z:0,heading:0,spec:ships.container},
    trail:Array.from({length:510},(_,i)=>({x:10*(510-i),z:0}))};
  near(draw(s)[0].at(-1).tx,2*METRES_PER_NM);
  assert.equal(s.trail.length,510);
  s.trail.splice(-5);
  assert.equal(draw(s)[0].length,0);
});
