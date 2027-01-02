import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {chart,initial,embark,move} from '../src/north-voyage.js';
import {loadLand,isLand,nearestShore} from '../src/north-land.js';
import {routes} from '../src/north-routes.js';
import {commercialTraffic} from '../src/coastal-water.js';
import {voyageTraffic} from '../src/north-traffic.js';

function site(id,fraction=.5){
  const t=chart(routes.find(r=>r.id===id)),at=t.length*fraction;
  const s={...embark(initial(t),t,Date.UTC(2027,0,2)),...t.position(at),at};
  return {s,t};
}

test('guarded fallback stays offshore and keeps hulls apart at 72 phases',async()=>{
  await loadLand('jp',x=>readFileSync(new URL('../assets/north/'+x+'.gz',import.meta.url),'base64'),{jp:'jp'});
  for(const id of ['jp-muroran-aomori','jp-west-hachinohe-back','jp-yokohama']){
    const {s,t}=site(id);
    let count=0;
    for(let i=0;i<72;i++){
      const seen=[{x:0,z:0,r:Math.hypot(s.ship.length,s.ship.beam)/2}];
      s.elapsed=i*600;
      voyageTraffic(s,t,null,(key,spec,x,z)=>{
        assert.ok(key.startsWith('ambient'));
        const p=move(s,x,z),r=Math.hypot(spec.length,spec.beam)/2;
        assert.ok(!isLand(p.lon,p.lat)&&!nearestShore(p.lon,p.lat,1800));
        for(const a of seen)assert.ok(Math.hypot(x-a.x,z-a.z)>=r+a.r+50);
        seen.push({x,z,r});
        count++;
      },s.elapsed);
    }
    assert.ok(count>0,id);
    for(const opts of [{dock:{}},{pivoting:true},{rejoining:true},{season:'drift'}]){
      voyageTraffic({...s,...opts},t,null,()=>assert.fail(id),0);
    }
  }
});

test('dedicated lanes reserve gaps, and harbour/ice routes keep their exclusions',()=>{
  for(const id of ['jp-beppu','jp-oita-back','jp-tempo','jp-quay-irie3','jp-hokkaido','jp-ice','jp-yokohama']){
    const {s}=site(id,({'jp-beppu':.04,'jp-oita-back':.97,'jp-yokohama':0})[id]??.5);
    assert.equal(commercialTraffic(s,()=>assert.fail(id),()=>false,0),true,id);
  }
  const {s}=site('jp-beppu',.04);
  assert.equal(commercialTraffic({...s,id:'jp-west-nagoya'},()=>assert.fail(),()=>false,0),true);
});
