import {test} from 'node:test';
import assert from 'node:assert/strict';
import {startWest} from '../src/western.js';
import {bayRoutes} from '../src/world.js';
import {project} from '../src/coordinates.js';
import {safetyScan} from '../src/safety.js';
import {isDry} from '../src/waterways.js';
import ships from '../data/ships.json' with {type:'json'};
import coast from '../data/coast.json' with {type:'json'};

test('A 200 m hull clears the shared Tokyo coastline and the depth test on all exercises',()=>{
  for(const mode of Object.keys(bayRoutes))for(const part of mode.startsWith('bay')?[0,2]:[0]){
    const sim=startWest(ships,mode,'container','archive',part);
    const {path,geography}=sim.west;
    assert.equal(geography.polygons,coast.polygons);
    assert.ok(path.length>2);
    sim.traffic=[];
    for(let j=1;j<path.length;j++){
      const a=path[j-1],b=path[j],x=b.x-a.x,z=b.z-a.z;
      const n=Math.ceil(Math.hypot(x,z)/30);
      assert.ok(n>0);
      for(let i=0;i<=n;i++){
        Object.assign(sim.own,{x:a.x+x*i/n,z:a.z+z*i/n,heading:Math.atan2(x,-z)});
        const pos=mode+' '+part+' '+j+' '+i;
        assert.equal(!!sim.coast.outside(sim.own),false,pos);
        assert.equal(safetyScan(sim,0,0,()=>false,()=>false),null,pos);
      }
    }
  }
});
test('Eastern shoreline and uninterrupted shared water across the former seam',()=>{
  const sim=startWest(ships,'chiba','container');
  for(const [lon,lat,land] of [[139.99995,35.555,false],[140.00005,35.555,false],[140.067,35.584,false],[140.117,35.613,true]]){
    const p=project(lon,lat);
    assert.equal(!!sim.coast.inland(p.x,p.z),land);
    assert.equal(isDry({lon,lat}),land);
  }
});
