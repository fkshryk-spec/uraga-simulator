import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {makeCoast,startSim,tick} from '../src/simulation.js';
import {changeHeading} from '../src/steady.js';
import {turningRadius,yawTime,KNOT} from '../src/dynamics.js';
import {panBridge,bridgePose} from '../src/bridge-camera.js';
import {excluded} from '../src/passage-rules.js';
import {sourceLedger} from '../src/ship-sources.js';
import ships from '../data/ships.json' with {type:'json'};
import coastline from '../data/coast.json' with {type:'json'};

const land=makeCoast(coastline);
const html=readFileSync(new URL('../src/shell.html',import.meta.url),'utf8');
const dimensions=[
  [248,38,23.5,7.1,19950,112000],
  [161,21,12,6.2,7250,100000],
  [133,16.3,9,4.7,3900,70000]
];
for(const [length,beam,depthM,draft,displacementTons,powerPS] of dimensions){
  const id='escort'+length, p=ships[id], base=ships.escort;
  test(id+' has one separate extras entry, dimensions and traceable handling assumptions',()=>{
    assert.equal(html.split('value="'+id+'" data-extra').length,2);
    assert.deepEqual([p.length,p.beam,p.depthM,p.draft,p.displacementTons,p.powerPS],
      [length,beam,depthM,draft,displacementTons,powerPS]);
    assert.equal(p.name,'護衛艦 '+length+'m級');
    assert.equal(p.shafts,2);
    assert.equal(p.maxKnots,30);
    assert.equal(p.appearance,id);
    assert.equal(p.sternMark,undefined);
    assert.equal(p.handlingEstimate,true);
    assert.ok(excluded('suez',id));
    assert.equal(excluded('tokyo',id),'');
    const credit=sourceLedger.vessels[id];
    assert.equal(credit.name[0],p.name);
    assert.equal(credit.refs[0].title[0],'海上自衛隊の公表諸元');
    assert.ok(credit.refs[0].url.startsWith('https://www.mod.go.jp/msdf/equipment/ships/'));
    assert.ok(credit.refs[0].scope[0].includes('全長 '+length+' m'));
    const k=length/base.referenceLength;
    assert.ok(Math.abs(p.thrustLag-base.thrustLag*k*(length===133?1.1:1))<1e-5);
    assert.ok(Math.abs(p.shiftDelay-base.shiftDelay*k)<1e-5);
    assert.equal(p.stopRatio,base.stopRatio);
    for(const kt of [8,12,20]){
      const speed=kt*KNOT;
      for(const response of [turningRadius,yawTime])
        assert.ok(Math.abs(response(p,speed)/response(base,speed)-k)<1e-6);
    }
  });
  test(id+' full pan returns to the bow, with clear wings and stern',()=>{
    for(const [w,h] of [[393,852],[852,393]]){
      const look={yaw:0,rise:0};
      for(let step=1;step<=4;step++){
        panBridge(look,Math.min(540,w*.68)/2,0,w,h);
        const pose=bridgePose(p,look);
        if(step%2)assert.ok(Math.abs(pose.x)>p.beam/2);
        if(step===2)assert.ok(pose.z>p.length/2);
        if(step===4)assert.ok(Math.abs(pose.yaw)<1e-6&&pose.z<0);
      }
    }
  });
  test(id+' completes the northbound passage with scheduled ships and without current',()=>{
    const s=startSim(ships,{features:[]},land,id);
    assert.equal(s.own.spec,p);
    assert.equal(s.mode,'north');
    assert.ok(s.traffic.length>0);
    let ordered=false;
    for(let i=0;i<180000&&!s.ended;i++){
      if(!ordered&&s.own.z<=-430){
        for(let j=0;j<7;j++)assert.ok(changeHeading(s.own,-5));
        ordered=true;
      }
      tick(s);
      assert.ok(!s.over);
    }
    assert.equal(s.ended,'passed');
    assert.ok(s.own.z<-8700&&ordered);
    assert.ok(!s.trip.yokoExit);
  });
}
