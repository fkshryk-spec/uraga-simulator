import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import area from '../data/tsugaru.json' with {type:'json'};
import lines from '../data/atlas-lines.json' with {type:'json'};
import {project} from '../src/coordinates.js';
import {startWest} from '../src/western.js';

function longitudeAt(points,lat){
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],[u,v]=points[i];
    if((y-lat)*(v-lat)<=0)return x+(u-x)*(lat-y)/(v-y);
  }
  assert.fail('Parallel does not intersect the reference track');
}

test('Tsugaru tracks retain the two different west offsets at the Oma light parallel',()=>{
  const lat=41+33/60+17/3600,lon=140+54/60+42/3600;
  const rad=Math.PI/180,phi=lat*rad;
  const scale=6378137*rad*Math.cos(phi)/Math.sqrt(1-.00669437999014*Math.sin(phi)**2);
  const west=points=>(lon-longitudeAt(points,lat))*scale/1852;
  assert.ok(Math.abs(west(area.route)-10.1)<.001);
  assert.ok(Math.abs(west(area.opposite)-13.2)<.001);
  assert.deepEqual(lines.tsugaru,area.route.map(row=>row.map(value=>+value.toFixed(5))));
  const sim=startWest(ships,'tsugaru','ferry144');
  for(const [actual,expected] of [[sim.west.path,area.route],[sim.west.other,area.opposite]]){
    assert.equal(actual.length,expected.length);
    for(const [i,[x,y]] of expected.entries()){
      const p=project(x,y);
      assert.ok(Math.hypot(p.x-actual[i].x,p.z-actual[i].z)<.1);
    }
  }
  for(const [,y] of [...area.route,...area.opposite]){
    if(y>=Math.max(area.route[0][1],area.opposite.at(-1)[1])&&y<=Math.min(area.route.at(-1)[1],area.opposite[0][1])){
      assert.ok(longitudeAt(area.route,y)>longitudeAt(area.opposite,y),'Tracks exchange sides');
    }
  }
});
