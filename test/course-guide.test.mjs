import test from 'node:test';
import assert from 'node:assert/strict';
import {centre,entrance,routes} from '../src/zones.js';
import {courseGuide,channelCourse,courseText,offsetText} from '../src/passage.js';

function ship(a,b,metres){
  const x=b.x-a.x,z=b.z-a.z,k=metres/Math.hypot(x,z);
  return {x:(a.x+b.x)/2-z*k,z:(a.z+b.z)/2+x*k,heading:Math.PI/2};
}

test('Uraga: each buoy interval has a true course, reversed for the reciprocal passage',()=>{
  const courses=['000°','325°','325°','325°','325°'];
  const reciprocal=['180°','145°','145°','145°','145°'];
  for(let i=0;i<centre.length-1;i++){
    const own=ship(centre[i],centre[i+1],55.56);
    const sim={own,mode:'cargo',zone:{id:'uraga',north:true}};
    const north=channelCourse(sim),south=channelCourse({...sim,mode:'south'});
    assert.equal(courseText(north.current),courses[i]);
    assert.equal(courseText(south.current),reciprocal[i]);
    const diff=angle=>Math.abs(((angle-parseInt(courseText(angle),10)+540)%360)-180);
    assert.ok(diff(north.current)<.31&&diff(south.current)<.31);
    assert.equal(offsetText(north.offset,false,'nm'),'右 0.03 NM');
    assert.equal(offsetText(south.offset,false,'nm'),'左 0.03 NM');
    own.heading+=Math.PI;
    assert.equal(courseGuide(sim).current,north.current);
    assert.equal(courseGuide(sim).offset,north.offset);
  }
});

test('Outgoing leg at a waypoint, independent of which side of the divider the vessel occupies',()=>{
  const sim={zone:{id:'uraga',north:false},own:centre[1],mode:'north'};
  assert.equal(courseText(courseGuide(sim).current),'325°');
  assert.equal(courseText(courseGuide({...sim,mode:'south'}).current),'180°');
  assert.equal(offsetText(courseGuide(sim).offset,false,'nm'),'線上');
  assert.equal(offsetText(-2,false,'nm'),'左 2 m');
  assert.equal(offsetText(914.4,true,'yd'),'R 1,000 yd');
  assert.equal(offsetText(-914.4,true,'m'),'L 914 m');
});

test('Pilot approach, fairway and onward route use the displayed path. No phantom free-sailing course',()=>{
  const sim={zone:{id:'uraga'},own:centre[0],mode:'cargo',trip:{pilotApproach:true,pilotLeg:entrance}};
  assert.equal(courseGuide(sim).path,entrance);
  sim.trip.pilotApproach=false;
  assert.equal(courseGuide(sim).path,centre);
  assert.equal(courseGuide({...sim,zone:{id:'nakanose'}}).path,routes[1].axis);
  for(const props of [{mode:'free'},{freeSailing:true},{cover:true},{west:{path:centre,tide:{noGuide:true}}},{west:{path:[]}}])
    assert.equal(channelCourse({...sim,...props}),null);
});
