import {test} from 'node:test';
import assert from 'node:assert/strict';
import chart from '../data/losangeles.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import atlas from '../data/atlas-lines.json' with {type:'json'};
import survey from '../data/light-survey.json' with {type:'json'};
import {project} from '../src/coordinates.js';
import {startWest} from '../src/western.js';

const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
function crosses(a,b,c,d){
  return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
}
const legs=chart.route.slice(1).map((b,i)=>[chart.route[i],b]);
test('Los Angeles · crosses entrance lights and channel buoy pairs on an estimated track',()=>{
  const mark=id=>{
    const p=survey.losangeles.find(a=>a.source.includes('LLNR '+id+' '));
    return [p.lon,p.lat];
  };
  for(const [a,b] of [[3108,3109],[135,3115],[3117,3118]])
    assert.equal(legs.filter(([c,d])=>crosses(mark(a),mark(b),c,d)).length,1);
  for(const i of [8,9]){
    const [a,b]=legs[i].map(p=>project(...p));
    const bearing=360+Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI;
    assert.ok(Math.abs(bearing-295.8)<.1);
  }
  assert.deepEqual(chart.route.toReversed(),chart.opposite);
  assert.deepEqual(atlas.losangeles,chart.route.map(p=>p.map(v=>+v.toFixed(5))));
});
test('Los Angeles · neither direction crosses the model shore, including at hull-scale samples',()=>{
  for(const [a,b] of legs)for(const ring of chart.polygons)
    for(let j=0;j<ring.length;j++)assert.ok(!crosses(a,b,ring[j],ring[(j+1)%ring.length]));
  for(const key of ['container','container400'])for(const part of [0,1,2]){
    const s=startWest(ships,'losangeles',key,'archive',part);
    assert.ok(!s.coast.ground(s.own));
    const path=s.west.path;
    for(let i=1;i<path.length;i++){
      const a=path[i-1],dx=path[i].x-a.x,dz=path[i].z-a.z,heading=Math.atan2(dx,-dz);
      const n=Math.ceil(Math.hypot(dx,dz)/5);
      for(let j=0;j<=n;j++){
        const q={x:a.x+dx*j/n,z:a.z+dz*j/n,heading,spec:s.own.spec};
        assert.ok(!s.coast.ground(q)&&!s.coast.outside(q));
      }
    }
  }
});
