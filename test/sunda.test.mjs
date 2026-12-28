import assert from 'node:assert/strict';
import test from 'node:test';
import ships from '../data/ships.json' with {type:'json'};
import {project,unproject} from '../src/coordinates.js';
import {itineraries,startWest} from '../src/western.js';
import {excluded,inBoundary} from '../src/passage-rules.js';
import {routePacks} from '../src/area-loader.js';
import {foreignFeatures} from '../src/overseas.js';
import {isAid} from '../src/light-chart.js';

const chart=itineraries.sunda.chart;
const {route,opposite,crossings,tss}=chart;
const legs=points=>points.slice(1).map((b,i)=>[points[i],b]);
const xy=q=>project(...q);
function intersections(a,b){
  const hits=[];
  for(const [[x,y],[x2,y2]] of legs(a))for(const [[u,v],[u2,v2]] of legs(b)){
    const dx=x2-x,dy=y2-y,du=u2-u,dv=v2-v;
    const det=dx*dv-dy*du;
    if(!det)continue;
    const i=((u-x)*dv-(v-y)*du)/det,j=((u-x)*dy-(v-y)*dx)/det;
    if(i>=0&&i<=1&&j>=0&&j<=1)hits.push([x+dx*i,y+dy*i]);
  }
  return hits;
}
test('Sunda has a separate lazy chart, civil departure, and both tracks clear the modelled coast',()=>{
  assert.deepEqual(routePacks('sunda'),['sunda']);
  assert.ok(excluded('sunda','escort'));
  assert.equal(excluded('sunda','container'),'');
  const sim=startWest(ships,'sunda','container');
  assert.equal(sim.own.spec.length,200);
  assert.deepEqual(sim.west.path,route.map(xy));
  for(const line of [route,opposite,...crossings.map(c=>c.points)]){
    const ferry=line!==route&&line!==opposite;
    const spec=ferry?{length:100,beam:20}:sim.own.spec;
    for(const [p,q] of legs(line)){
      const a=xy(p),b=xy(q);
      const {lon,lat}=unproject(a);
      assert.ok(Math.hypot(lon-p[0],lat-p[1])<1e-7);
      const dx=b.x-a.x,dz=b.z-a.z,heading=Math.atan2(dx,-dz);
      const steps=Math.ceil(Math.hypot(dx,dz)/40);
      for(let j=0;j<=steps;++j){
        const boat={x:a.x+dx*j/steps,z:a.z+dz*j/steps,heading,spec};
        assert.ok(!sim.coast.outside(boat)&&!sim.coast.ground(boat));
      }
    }
  }
});
test('Sunda KM 130/2020 annexes I and III: lane directions, separator and ferry precaution area',()=>{
  assert.equal(tss.exact,true);
  assert.equal(tss.separation.length,2);
  // Coordinates are degrees and decimal minutes. A southern latitude is negative.
  const p=(lat,lon)=>[+(105+lon/60).toFixed(8),+(-5-lat/60).toFixed(8)];
  assert.deepEqual(tss.separation[0],[p(48.89,51.31),p(49.06,51.58),p(51.34,50.16),p(51.17,49.89),p(48.89,51.31)]);
  assert.deepEqual(tss.separation[1],[p(53.65,48.56),p(57.04,46.46)]);
  assert.equal(intersections(route,opposite).length,0);
  for(const track of [route,opposite]){
    for(const edge of [...tss.separation,...tss.north,...tss.south])assert.equal(intersections(track,edge).length,0);
    for(const lat of [-5.93,-5.834]){
      const cut=[[105.70,lat],[105.90,lat]];
      const [[lon]]=intersections(track,cut);
      const boundaries=tss.separation.flatMap(edges=>intersections(edges,cut)).map(([x])=>x);
      assert.ok(boundaries.length);
      assert.ok(track===route?lon>Math.max(...boundaries):lon<Math.min(...boundaries));
    }
    assert.equal(crossings.length,2);
    for(const crossing of crossings){
      const hits=intersections(track,crossing.points);
      assert.equal(hits.length,1);
      const [[lon,lat]]=hits;
      assert.ok(inBoundary({lon,lat},tss.precaution[0]));
    }
  }
  assert.equal(intersections(crossings[0].points,crossings[1].points).length,0);
});
test('Sunda uses terrain peaks on land, georeferenced imagery and published Rakata and Cikoneng rhythms',()=>{
  const {coast}=startWest(ships,'sunda','container');
  const {lon,lat,h}=chart.elevation;
  assert.equal(lon.length*lat.length,h.length);
  assert.equal(Buffer.from(chart.ortho.split(',')[1],'base64').toString('ascii',8,12),'WEBP');
  assert.match(chart.credits.ortho,/CC BY 4.0/);
  const {ports,marks}=foreignFeatures(chart);
  for(const name of ['Rakata','Anak Krakatau']){
    const peak=ports.find(port=>port.en===name);
    assert.ok(coast.inland(peak.x,peak.z));
    assert.ok(peak.elevation>0);
    assert.equal(h[lat.indexOf(peak.lat)*lon.length+lon.indexOf(peak.lon)],peak.elevation);
  }
  assert.ok(marks.filter(isAid).length>=40);
  assert.deepEqual(marks.find(m=>m.source==='NGA · Q 0927.50').light.intervals,[[0,1]]);
  const {light}=marks.find(m=>m.source==='NGA · Q 1050');
  assert.equal(light.period,29);
  assert.deepEqual(light.intervals,[[0,.4],[7,7.4]]);
  for(const mark of marks.filter(isAid)){
    const {period,intervals}=mark.light;
    assert.ok(intervals.length&&intervals.every(([x,y])=>0<=x&&x<y&&y<=period),mark.name);
  }
});
