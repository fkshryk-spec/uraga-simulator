import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planLegs,nearbySheets,trialCSV} from '../src/passage-plan.js';
import {sheets} from '../src/passage-review.js';
import {bayTrialLine} from '../src/bay-trial-line.js';
import {routes} from '../src/north-routes.js';
import {zone} from '../src/zones.js';
import {project} from '../src/coordinates.js';
import {atlasCatalogue} from '../src/atlas-index.js';
test('Trial legs use the short path at the date line and preserve route-specific arrival times',()=>{
  const path=[[179,0],[-179,0],[-179,0],[-178,0]];
  const legs=planLegs(path,12);
  assert.equal(legs[1].bearing,90);
  assert.equal(legs[2].bearing,null);
  assert.equal(planLegs([...path].reverse(),12)[1].bearing,270);
  assert.ok(Math.abs(legs[1].length-120.081)<.01);
  assert.equal(legs[3].hours,legs[3].total/12);
  const timed=planLegs(path,18,[0,10,10,16]);
  const csv=trialCSV(timed,Date.UTC(2026,11,31,22));
  assert.match(csv,/not_for_navigation/);
  assert.ok(csv.endsWith('2027-01-01T14:00:00.000Z\r\n'));
  assert.deepEqual(planLegs([[1,NaN]],12),[]);
  assert.deepEqual(planLegs(path,0),[]);
});
test('Tokyo planning reuses the steering lanes on either side of the median',()=>{
  for(const mode of ['auto','south']){
    const row=bayTrialLine(mode);
    const idx=mode==='auto'?0:4;
    const a=row[idx],b=row[idx+1];
    const pos=project((a[0]+b[0])/2,(a[1]+b[1])/2);
    const r=zone({...pos,heading:mode==='auto'?0:Math.PI,speed:1});
    assert.equal(r.id,'uraga');assert.equal(r.north,mode==='auto');
  }
  assert.deepEqual(bayTrialLine('free'),[]);
  assert.deepEqual(atlasCatalogue().find(p=>p.main).line,bayTrialLine('auto'));
});
test('Review sheets distinguish empty fields and record the source of each check',()=>{
  assert.equal(new Set(sheets.map(s=>s.id)).size,6);
  for(const row of sheets){
    assert.equal(Object.keys(row.facts).length,10);
    for(const entry of Object.values(row.facts)){
      if(entry===null)continue;
      assert.equal(entry.length,2);
      for(const v of entry)assert.ok(typeof v==='string'&&v.length>0);
    }
    for(const ref of row.sources){
      assert.match(ref.url,/^https:\/\//);
      assert.ok(ref.edition&&ref.page&&ref.accessed==='2027-01-01');
    }
  }
  for(const id of ['ne','nw']){
    const track=routes.find(r=>r.id===id);
    assert.ok(nearbySheets(track,track.points).includes('bering'));
    assert.equal(nearbySheets(track,track.points).includes('nwp'),id==='nw');
    assert.ok(planLegs(track.points,12).at(-1).total>2300);
  }
});
