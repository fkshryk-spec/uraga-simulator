import test from 'node:test';
import assert from 'node:assert/strict';
import {KNOT} from '../src/dynamics.js';
import {startWest} from '../src/western.js';
import {project} from '../src/coordinates.js';
import {streamAt} from '../src/passage-flow.js';
import {passageCurrent} from '../src/passage-current-field.js';
import ships from '../data/ships.json' with {type:'json'};
import grid from '../data/passage-currents.json' with {type:'json'};
const ms=Date.parse('2027-01-02T00:00+09:00');
test('Bisan and Irago water use the existing signed reference series and maintain slack and reversal',()=>{
  for(const [mode,name,x,y] of [['bisan','備讃瀬戸',133.95,34+25/60],['irago','伊良湖水道',136.988,34.581]]){
    const sim=startWest(ships,mode,'container'),p=project(x,y);
    Object.assign(sim.own,p);
    const signs=new Set();
    for(let h=0;h<48;h++){
      const t=ms+h*1800000,ref=streamAt(name,t);
      const flow=sim.west.water(t,p.x,p.z);
      assert.ok(Math.abs(flow.speed/KNOT-Math.abs(ref.v))<1e-6);
      assert.ok(Math.abs(Math.hypot(flow.vx,flow.vz)-flow.speed)<1e-7);
      assert.equal(Math.sign(-flow.vx)||0,Math.sign(ref.v)||0);
      if(mode==='irago')assert.ok(Math.abs(flow.vx-flow.vz)<1e-7);
      signs.add(Math.sign(ref.v));
    }
    assert.ok(signs.has(-1)&&signs.has(1));
  }
});

test('hourly surface vectors interpolate components, include cross flow and stay independent of own heading',()=>{
  for(const [mode,group] of Object.entries(grid.groups)){
    const sim=startWest(ships,mode,'container');
    for(const [x,y,values] of group){
      const p=project(x,y);
      Object.assign(sim.own,p);
      assert.equal(values.length,grid.hours*2);
      for(const h of [0,.5,113.5,grid.hours-1]){
        const t=grid.epoch+h*3600000;
        sim.own.heading=0;
        const flow=sim.west.water(t,p.x,p.z);
        sim.own.heading=Math.PI;
        const back=sim.west.water(t,p.x,p.z);
        assert.ok(flow.source.includes('SMOC'),mode);
        assert.equal(back.vx,flow.vx);
        assert.equal(back.vz,flow.vz);
        const expected=i=>(values[2*Math.floor(h)+i]+values[2*Math.ceil(h)+i])/200;
        assert.ok(Math.abs(flow.vx-expected(0))<.00001);
        assert.ok(Math.abs(flow.vz+expected(1))<.00001);
      }
      for(const t of [grid.epoch-1,grid.epoch+3600000*(grid.hours-1)+1,NaN])
        assert.equal(passageCurrent(x,y,t),null);
    }
  }
  assert.equal(passageCurrent(139.78,35.25,ms),null);
  assert.equal(passageCurrent(140.72,40.87,ms),null);
});
