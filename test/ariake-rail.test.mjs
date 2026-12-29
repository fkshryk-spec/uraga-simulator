import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4} from '../vendor/three.module.min.js';
import {createAriakeRail} from '../src/ariake-rail.js';
import {project} from '../src/coordinates.js';

function sampleRail(){
  const scene=new Group();
  const run=createAriakeRail(scene,{value:1});
  return (time,lon,lat,radius=26,name='ゆりかもめ')=>{
    run(null,time);
    const mesh=scene.getObjectByName(name),m=new Matrix4(),center=project(lon,lat);
    const cars=[];
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,m);
      const [x,y,z]=m.elements.slice(12,15);
      assert.ok(y>0&&Number.isFinite(x)&&Number.isFinite(z));
      if(Math.hypot(x-center.x,z-center.z)<radius)cars.push([x,z,m.elements[0],m.elements[2]]);
    }
    return cars;
  };
}

test('Ariake rail scenery stops six cars at each of the three Yurikamome stations',()=>{
  const cars=sampleRail();
  for(const [lon,lat,time] of [[139.781315,35.6248,45],[139.7913,35.63021,57],[139.79334,35.63455,8]]){
    const atStation=cars(time,lon,lat);
    assert.equal(atStation.length,6);
    assert.deepEqual(cars(time+4,lon,lat),atStation);
  }
});

test('Two trains cross the canal in opposite directions, follow the curve, and replay deterministically',()=>{
  const cars=sampleRail(),bridge=[139.78547,35.62706],passing=cars(0,...bridge);
  assert.equal(passing.length,12);
  assert.equal(cars(15,...bridge).length,0);
  assert.equal(cars(15,139.78745,35.62815,31).length,6);
  assert.equal(cars(15,139.78353,35.62601,31).length,6);
  const turning=cars(104,139.79465,35.63245);
  assert.equal(turning.length,6);
  assert.ok(Math.abs(turning[0][2]-turning[5][2])>.1);
  for(const time of [150,150000,-150,0])assert.deepEqual(cars(time,...bridge),passing);
  assert.equal(cars(0,139.7917,35.6344,600,'りんかい線').length,0);
  assert.equal(cars(0,139.807,35.6417,110,'りんかい線').length,20);
});
