import test from 'node:test';
import assert from 'node:assert/strict';
import {project} from '../src/coordinates.js';
import {westCoast} from '../src/western.js';
import {osakaSites,osakaTraffic,osakaTrafficPosition} from '../src/osaka-landmarks.js';

test('Aji River opens to Osaka Bay, both banks remain land',()=>{
  const {index}=westCoast();
  for(const [lon,lat,land] of [[135.431,34.6589,false],[135.434,34.6599,false],[135.431,34.661,true],[135.431,34.6562,true]]){
    const {x,z}=project(lon,lat);
    assert.equal(!!index.inland(x,z),land);
  }
  for(const [name,lon,lat] of osakaSites){
    if(['Minato','Namihaya','Quay','Signal'].includes(name))continue;
    const {x,z}=project(lon,lat);
    assert.ok(index.inland(x,z),name);
  }
});
test('Aji and Osaka model traffic centre tracks remain on water over each loop',()=>{
  const {index}=westCoast();
  for(const [i,[name,,,,,period]] of osakaTraffic.entries())for(let j=0;j<=period;j++){
    const [,lon,lat,angle]=osakaTrafficPosition(i,j);
    const {x,z}=project(lon,lat);
    assert.ok(Number.isFinite(angle)&&!index.inland(x,z),name+' '+j);
  }
});