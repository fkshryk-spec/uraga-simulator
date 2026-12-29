import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Matrix4} from '../vendor/three.module.min.js';
import {createAriakeRail} from '../src/ariake-rail.js';
import {project} from '../src/coordinates.js';
import {stops} from '../src/yurikamome-track.js';
import {operatingTrains,stationMinutes} from '../src/yurikamome.js';

const date=(day,time)=>Date.parse('2026-12-'+day+'T'+time+':00+09:00');
test('All 16 Yurikamome platforms receive a six-car first service in each direction',()=>{
  const scene=new Group(),update=createAriakeRail(scene,{value:1});
  const train=scene.getObjectByName('ゆりかもめ'),matrix=new Matrix4();
  assert.equal(stops.length,16);
  assert.equal(stops[0][0],'新橋');assert.equal(stops.at(-1)[0],'豊洲');
  for(const reverse of [false,true]){
    const epoch=date(25,reverse?'05:15':'05:45');
    stops.forEach(([name,lon,lat],i)=>{
      const t=reverse?32-stationMinutes[i]:stationMinutes[i];
      const centre=project(lon,lat);
      update(null,Math.max(0,t*60-7),epoch);
      let cars=0;
      for(let j=0;j<train.count;j++){
        train.getMatrixAt(j,matrix);
        const [x,y,z]=matrix.elements.slice(12,15);
        assert.ok(Number.isFinite(x+y+z)&&y>0);
        if(Math.hypot(x-centre.x,z-centre.z)<35)cars++;
      }
      assert.ok(cars===6||cars===12,name+' '+cars);
    });
  }
});

test('JST clock selects weekday, weekend, post-midnight Ariake and closed hours',()=>{
  const line=stops.map((_,i)=>({s:i*1000}));
  function positions(day,time){
    const trains=[];
    operatingTrains(date(day,time),line,(s,dir)=>trains.push([s,dir]));
    return trains;
  }
  assert.ok(positions(25,'08:45').length>positions(26,'08:45').length);
  assert.ok(positions(26,'00:32').some(([s,dir])=>s===15000&&dir===-1));
  assert.deepEqual(positions(26,'00:46'),[]);
  assert.deepEqual(positions(26,'05:14'),[]);
  assert.deepEqual(positions(26,'05:15'),[[15000,-1]]);
  assert.ok(positions(26,'05:35').every(([s,dir])=>s>0&&s<15000&&dir===-1));
});
