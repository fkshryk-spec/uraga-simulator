import test from 'node:test';
import assert from 'node:assert/strict';
import {bayMarks} from '../src/bay-aids.js';
import {harborLights,harborWalls} from '../src/port-marks.js';
import {markName,aidCard,chartLight} from '../src/light-chart.js';
import {signalAt} from '../src/mark-signals.js';
import {fitLightGround} from '../src/light-ground.js';
import terrain from '../data/terrain.json' with {type:'json'};

const byId=id=>bayMarks.find(m=>m.number===id);
test('JCG 2026 supplement 11 lists three fixed beacons, never floating buoys',()=>{
  for(const [id,code,range] of [[2065,'Fl G 4s',5],[2066,'Fl R 4s',4],[2076,'Fl G 3s',4]]){
    const m=byId(id);
    assert.equal(m.type,'beacon');
    assert.equal(m.focusHeight,8);
    assert.equal(m.light.rangeNm,range);
    assert.equal(chartLight(m),code);
    assert.match(aidCard(m).links[0][1],/1-11txt.pdf/);
  }
});
test('each fixed headland light rests on land, without moving a DEM vertex or a coastline',()=>{
  const p=terrain.positions.slice(),idx=terrain.indices.slice();
  fitLightGround(p,idx);
  assert.equal(p.length,terrain.positions.length+36);
  assert.equal(idx.length,terrain.indices.length+72);
  assert.deepEqual(p.slice(0,terrain.positions.length),terrain.positions);
  for(const id of [2026,2027,2030]){
    const m=byId(id);
    const ground=m.number===2030?56.1-16.235:m.focusHeight-m.towerHeight*11.585/14.81;
    let y;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      const x=p[b]-p[a],z=p[b+2]-p[a+2],u=p[c]-p[a],v=p[c+2]-p[a+2];
      const d=x*v-z*u,dx=m.x-p[a],dz=m.z-p[a+2];
      const s=(dx*v-dz*u)/d,t=(x*dz-z*dx)/d;
      if(s>=0&&t>=0&&s+t<=1){y=p[a+1]*(1-s-t)+p[b+1]*s+p[c+1]*t;break;}
    }
    assert.ok(Math.abs(y-ground)<.02,id+' at '+y+' expected '+ground);
  }
});
test('Yokosuka uses notice status in preference to an older light list',()=>{
  assert.ok(!bayMarks.some(m=>m.number===2072.35||m.source?.endsWith('M 6377.5')));
  const white=byId(2031),red=byId(2032);
  const t=Date.parse('2026-09-07T22:15:00+09:00');
  assert.equal(signalAt(white.light,.1,0,t-1),'green');
  assert.equal(signalAt(white.light,.1,0,t),null);
  assert.equal(signalAt(red.light,.1,0,t),'red');
  assert.equal(chartLight(white),'Fl G 3s');
  assert.match(Object.fromEntries(aidCard(white).rows).消灯通報,/復旧未確認/);
  assert.equal(Object.fromEntries(aidCard(byId(2030)).rows).灯高,'56.1 m');
  assert.equal(byId(2072.3).towerHeight,9.9);
  assert.equal(byId(2022).towerHeight,9.5);
  for(const id of [2022,2026,2027,2029,2030,2031,2032,2072.3,2082]){
    const light=byId(id);
    assert.doesNotMatch(markName(light,true),/[一-龠]|Tokyo Bay M /);
    assert.equal(bayMarks.filter(m=>m.number===id).length,1);
  }
});
test('Uraga leading line is 27 metres at 291°30′ in the game plane, with position uncertainty shown',()=>{
  const a=byId(2026),b=byId(2027);
  const east=b.x-a.x,north=a.z-b.z;
  assert.ok(Math.abs(Math.hypot(east,north)-27)<.002);
  assert.ok(Math.abs(Math.atan2(east,north)*180/Math.PI+360-291.5)<.002);
  assert.match(Object.fromEntries(aidCard(b,true).rows).Position,/estimated/);
  assert.equal(chartLight(b),'F G');
  assert.ok(b.focusHeight>a.focusHeight);
});
test('Yokosuka light heads meet the same centre lines as the chart and collision layer',()=>{
  for(const [index,id] of [2087,2073,2088].entries()){
    const lamp=harborLights.find(m=>m.number===id);
    assert.deepEqual({x:lamp.x,z:lamp.z},harborWalls[index].points.at(-1));
    assert.match(chartLight(lamp),/^Fl/);
    assert.match(Object.fromEntries(aidCard(lamp).rows)['形状・塗色'],/コンクリート/);
  }
});
