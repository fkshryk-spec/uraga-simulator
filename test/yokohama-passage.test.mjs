import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes} from '../src/north-routes.js';
import {chart,initial,embark,advance} from '../src/north-voyage.js';
import {loadLand,shoreCrosses,isLand} from '../src/north-land.js';
import {project,zone,centre,closest} from '../src/zones.js';
import {inBayLane} from '../src/bay-rules.js';
import waypoints from '../scripts/coastal-waypoints.json' with {type:'json'};

const ids=['jp-yokohama','jp-yokohama-back'];
const lookup=id=>routes.find(r=>r.id===id);
const simPoint=p=>({...project(p.lon,p.lat),heading:p.heading*Math.PI/180,speed:1});
test('Osanbashi departures have an independent southbound track and keep the same stops',()=>{
  const [to,from]=ids.map(lookup);
  assert.deepEqual(from.points[0],to.points.at(-1));
  assert.deepEqual(from.points.filter(p=>p[2]).map(p=>p[2]),['横浜・大さん橋','横浜航路','浦賀水道北口']);
  assert.notDeepEqual(from.points,to.points.slice().reverse());
  for(const r of [to,from]){
    assert.equal(routes.filter(x=>x.id===r.id).length,1);
    assert.deepEqual(r.points,waypoints.jp[r.id]);
    assert.equal(initial(chart(r)).ship.id,'cruise230');
  }
});
for(const id of ids)test(id+' traverses the fairway on its own side and clears the coast',async()=>{
  await loadLand('jp',key=>readFileSync(new URL('../assets/north/'+key+'.gz',import.meta.url),'base64'),{jp:'jp'});
  const track=chart(lookup(id)),sel=initial(track),north=id===ids[0];
  const beam=sel.ship.beam;
  for(let i=1;i<track.points.length;i++){
    assert.equal(shoreCrosses(track.points[i-1],track.points[i],beam/2),false,'beam at leg '+i);
  }
  let port=0,fairway=0,previous,clear=Infinity;
  for(let at=0;at<track.length;at++){
    const p=simPoint(track.position(at));
    const z=zone(p,previous);
    previous=z;
    if(inBayLane(p)?.id==='yokohamaPort')port++;
    assert.equal(z.wrong,false,'wrong way at '+at);
    assert.notEqual(z.id,'nakanose');
    if(z.id==='uraga'){
      assert.equal(z.north,north);
      clear=Math.min(clear,closest(p,centre,false).distance);
      fairway++;
    }
  }
  // Do not "fix" the result by stopping at the gate or deleting a stage.
  assert.ok(fairway>5000&&port>5000);
  assert.ok(clear>beam/2);
  const own=embark(sel,track,Date.UTC(2026,8,20));
  let last;
  // Check the stretch shared by both directions alongside the first two
  // Nakanose West marks. The inbound turn for Yokohama comes afterwards.
  const a={lat:35+22/60+55/3600,lon:139+42/60+30/3600};
  const b={lat:35+24/60+25/3600,lon:139+43/60+20/3600};
  let along=0;
  for(let i=0;i<15000&&!own.done;i++){
    const before=own.at;
    advance(own,track,{},1,isLand);
    if(own.lat>=a.lat&&own.lat<=b.lat){
      const mid=a.lon+(b.lon-a.lon)*(own.lat-a.lat)/(b.lat-a.lat);
      assert.ok(north?own.lon>mid:own.lon<mid);
      along++;
    }
    if(own.lat>=a.lat&&own.lat<=35.42)assert.ok(own.at>before,'stopped at the turn west of Nakanose');
    last=zone(simPoint(own),last);
    assert.equal(last.wrong,false);
    assert.equal(isLand(own.lon,own.lat),false);
  }
  assert.ok(along>0);
  assert.ok(own.done);
});
