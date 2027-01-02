import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes} from '../src/north-routes.js';
import {loadLand,isLand,shoreCrosses} from '../src/north-land.js';
import {chart,offset} from '../src/north-voyage.js';
import {gulfTraffic} from '../src/gulf-traffic.js';
import lanes from '../src/aden-lanes.json' with {type:'json'};
import {beginTransfer,advanceCargo,secured,letGo,oilStatus,isCargoRecord,alongsideSeconds} from '../src/crude-transfer.js';

const west=chart(routes.find(r=>r.id==='me-yanbu'));
const east=chart(routes.find(r=>r.id==='me-japan'));
const setup=()=>loadLand('me',()=>readFileSync(new URL('../assets/north/me.gz',import.meta.url),'base64'),{});

test('Oil voyages retain separate origins, straits and a common offshore finish',async()=>{
  await setup();
  for(const [track,places] of [[west,['ヤンブー','紅海','ハニシュ','バブ・エル','IRTC西端','IRTC東端','マラッカ','シンガポール','東京湾口']],
    [east,['オマーン湾','ロンボク','マカッサル','東京湾口']]]){
    let i=-1;
    for(const place of places){
      const j=track.stages.findIndex(p=>p.name.includes(place));
      assert.ok(j>i,place);
      i=j;
    }
    for(let j=1;j<track.points.length;j++){
      const a=track.points[j-1],b=track.points[j];
      assert.ok(!isLand(a.lon,a.lat)&&!isLand(b.lon,b.lat)&&!shoreCrosses(a,b,Math.hypot(330,60)/2),track.route.id+' segment '+j);
    }
  }
  assert.equal(offset(east.points.at(-1),west.points.at(-1)).d,0);
  assert.ok(offset(east.points[0],west.points[0]).d>1e6);
});

test('Loading survives pause, accelerated time and a saved tug manoeuvre without automatic cast-off',()=>{
  for(const track of [west,east]){
    const s={...track.points[0],id:track.route.id,region:'me',start:0,ship:{id:'vlccBlack'},
      speed:0,epoch:0,elapsed:0,driftX:0,driftZ:0,rate:2000};
    assert.equal(beginTransfer(s),true);
    assert.equal(letGo(s),false);
    s.paused=true;
    advanceCargo(s,86400);
    assert.equal(s.elapsed,0);
    s.paused=false;
    advanceCargo(s,7200);
    assert.equal(oilStatus(s).phase,'fill');
    assert.ok(oilStatus(s).tonnes>0&&oilStatus(s).tonnes<270000);
    advanceCargo(s,86400);
    assert.equal(s.elapsed,alongsideSeconds);
    assert.equal(oilStatus(s).tonnes,270000);
    assert.equal(oilStatus(s).phase,'ready');
    assert.equal(letGo(s),true);
    advanceCargo(s,467);
    const resume=JSON.parse(JSON.stringify(s));
    assert.equal(isCargoRecord(resume.transfer),true);
    assert.equal(oilStatus(resume).phase,'assist');
    advanceCargo(resume,86400);
    assert.ok(!secured(resume));
    assert.equal(resume.order,4);
    assert.ok(Math.abs(offset(track.points[0],resume).d-70)<.01);
  }
});
function contains(p,poly){
  let hit=false;
  for(let i=1;i<poly.length;i++){
    const [x,y]=poly[i-1],[u,v]=poly[i];
    if((p.lat<y)!==(p.lat<v)&&p.lon<x+(p.lat-y)*(u-x)/(v-y))hit=!hit;
  }
  return hit;
}
test('Hanish, Bab el-Mandeb and Gulf of Aden simulated merchant streams stay on their respective sides',async()=>{
  await setup();
  for(const [index,zone] of lanes.entries()){
    const stage=west.stages.find(p=>p.name.includes(['ハニシュ','バブ・エル','IRTC西端'][index]));
    const seen=new Set();
    for(const f of [0,.2,.5,.8,1])for(let j=0;j<6;j++){
      const at=stage.at+f*(west.stages[west.stages.indexOf(stage)+1].at-stage.at);
      const s={id:west.route.id,region:'me',...west.position(at),at,elapsed:at/7+328*j};
      gulfTraffic(s,(id,ship,p)=>{
        if(!id.startsWith('red-'))return;
        const back=id.startsWith('red--');
        assert.ok(!contains(p,zone.separation),zone.id+' '+id);
        assert.ok(!contains(p,back?zone.outbound:zone.inbound),zone.id+' '+id);
        if(contains(p,back?zone.inbound:zone.outbound))seen.add(back);
      },38000);
    }
    assert.equal(seen.size,2,zone.id);
  }
});
