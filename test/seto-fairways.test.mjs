import test from 'node:test';
import assert from 'node:assert/strict';
import {project,unproject} from '../src/coordinates.js';
import {westCoast} from '../src/western.js';
import {chevron,setoFairways,westMouthArrows} from '../src/seto-fairways.js';

const {routes,gate,divider}=setoFairways();
const byId=Object.fromEntries(routes.map(r=>[r.id,r]));
const ring=id=>byId[id].rings[0];
function inside({x,z},polygon){
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const a=polygon[i],b=polygon[j];
    if((a.z>z)!==(b.z>z)&&x<a.x+(b.x-a.x)*(z-a.z)/(b.z-a.z))hit=!hit;
  }
  return hit;
}

test('Seto has all eight fairways, the Mizushima port corner and the Kurushima exclusion',()=>{
  assert.deepEqual(routes.map(r=>[r.name,...r.rings.map(p=>p.length)]),[
    ['明石海峡航路',6],['備讃瀬戸東航路',12],['宇高東航路',6],['宇高西航路',6],
    ['備讃瀬戸北航路',15],['備讃瀬戸南航路',14],['水島航路',14],['来島海峡航路',15,7]
  ]);
  const {lon,lat}=unproject(ring('mizushima')[0]);
  assert.ok(Math.abs(lon-133.7704)<.0002&&Math.abs(lat-34.4413)<.0002);
  assert.ok(inside(project(132.99389,34.1186),byId.kurushima.rings[1]));
  assert.ok(inside(project(135.021,34.6168),ring('akashi')));
  assert.ok(inside(project(133.821,34.3771),ring('bisanNorth')));
  assert.ok(inside(project(133.8256,34.3632),ring('bisanSouth')));
});

test('Bisan north, south, east and crossing routes retain shared boundary points',()=>{
  const north=ring('bisanNorth'),south=ring('bisanSouth'),east=ring('bisanEast'),port=ring('mizushima');
  assert.deepEqual(north[14],east[6]);
  assert.deepEqual(south[0],east[5]);
  assert.deepEqual(north[0],south[13]);
  assert.deepEqual(north[1],south[12]);
  assert.deepEqual(port[4],north[11]);
  assert.deepEqual(port[9],north[10]);
  assert.deepEqual(port[6],south[11]);
  assert.deepEqual(port[7],south[10]);
});

test('four one-way routes carry arrows in the prescribed direction and clear of land',()=>{
  const {inland}=westCoast().index;
  const oneWay=routes.filter(r=>r.arrows.length);
  assert.deepEqual(Object.fromEntries(oneWay.map(r=>[r.id,r.way])),
    {ukoEast:'N',ukoWest:'S',bisanNorth:'W',bisanSouth:'E'});
  for(const {id,arrows,way} of oneWay){
    for(const a of arrows){
      assert.ok(({N:-a.uz,S:a.uz,E:a.ux,W:-a.ux})[way]>0,id);
      for(const p of chevron(a,72)){
        assert.ok(inside(p,ring(id)),id);
        assert.ok(!inland(p.x,p.z),id);
      }
    }
  }
});

test('Kurushima E line lies west of the separator and the arrows reverse on both sides',()=>{
  assert.ok(Math.max(...gate.map(p=>p.x))<Math.min(...divider.map(p=>p.x)));
  const [east,west]=divider;
  assert.ok(Math.abs(unproject(east).lon-(132+55/60+5/3600))<.0002);
  assert.ok(Math.abs(unproject(west).lon-(132+53/60+55/3600))<.0002);
  for(const flow of ['N','S']){
    const [south,north]=westMouthArrows(flow,divider);
    assert.ok(south.z>west.z&&north.z<east.z);
    assert.equal(north.ux<0,flow==='N');
    assert.equal(south.ux>0,flow==='N');
  }
});
