import test from 'node:test';
import assert from 'node:assert/strict';
import {world} from '../src/area-data.js';
import {bayMarks,timberLight} from '../src/bay-aids.js';
import {westernMarks} from '../src/west-marks.js';
import {harborLights} from '../src/port-marks.js';
import {aidCard,chartLight,isAid,showAid} from '../src/light-chart.js';

test('Tokyo timber breakwater light has two primary references and distinct tower and lamp elevations',()=>{
  const c=aidCard(timberLight);
  assert.equal(c.status,'確認済み');
  const row=Object.fromEntries(c.rows);
  assert.match(row.灯質,/単閃赤光.*毎3秒に1閃光.*Fl R 3s/);
  assert.equal(row.位置,'35.61750°N  139.81778°E');
  assert.equal(row.光達距離,'7 NM');
  assert.equal(row.灯高,'12 m');
  assert.equal(row.塔高,'8.5 m');
  assert.equal(row['形状・塗色'],'赤色塔形');
  assert.match(row.注記,/実航海不可/);
  assert.deepEqual(c.links.map(([,url])=>new URL(url).hostname),['www1.kaiho.mlit.go.jp','msi.nga.mil']);
  assert.equal(aidCard(timberLight,true).status,'Verified');
  assert.equal(aidCard({...timberLight,towerHeight:null}).status,'一部確認');
});

test('rendering-only light, range, focal height and paint defaults never become observations',()=>{
  const examples=bayMarks.filter(m=>m.light?.estimated);
  for(const m of examples){
    assert.equal(chartLight(m),'灯質未確認');
    assert.equal(aidCard(m).rows[0][1],'灯質未確認');
  }
  const buoy=bayMarks.find(m=>m.name==='東京東第9号灯浮標');
  const row=Object.fromEntries(aidCard(buoy).rows);
  assert.match(row.灯質,/単閃緑光/);
  assert.equal(row.光達距離,'未確認');
  assert.equal(row.灯高,'未確認');
  const mark={type:'beacon',color:'red',light:{character:'Fl R 3s',rangeNm:3},source:'javascript:alert(1)'};
  const unknown=aidCard(mark);
  assert.equal(unknown.status,'未確認');
  assert.equal(unknown.rows[0][1],'灯質未確認');
  assert.equal(Object.fromEntries(unknown.rows)['形状・塗色'],'未確認');
  assert.equal(unknown.links.length,0);
  assert.equal(showAid({type:'virtual'}),false);
  assert.equal(showAid(null),false);
});

test('all stored physical aid cards link to sources, with local numbers kept distinct from USCG LLNR',()=>{
  const routes=Object.values(world).flatMap(c=>[c,...Object.values(c.routes??{})]);
  const records=[...bayMarks,...westernMarks,...harborLights.map(m=>({...m,type:'lighthouse'})),
    ...routes.flatMap(c=>[...c.marks??[],...c.survey??[]])].filter(isAid);
  for(const m of records){
    const c=aidCard(m);
    assert.ok(c.links.length,m.name);
    for(const [label,url] of c.links){
      assert.ok(label);
      assert.equal(new URL(url).protocol,'https:');
    }
    assert.doesNotMatch(JSON.stringify(c.rows),/undefined|NaN/);
    if(m.unverifiedLight)assert.equal(c.rows[0][1],'灯質未確認');
    if(m.rangeEstimate)assert.equal(Object.fromEntries(c.rows).光達距離,'未確認');
    if(m.focusEstimated)assert.equal(Object.fromEntries(c.rows).灯高,'未確認');
  }
  const fixed=id=>world[id].marks.find(m=>m.llno);
  assert.match(aidCard(fixed('rotterdam')).links[0][1],/defensie\.nl/);
  assert.match(aidCard(fixed('newyork')).links[0][1],/uscg\.gov/);
});
