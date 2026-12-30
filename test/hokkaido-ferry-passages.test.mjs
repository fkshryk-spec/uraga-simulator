import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes,ports} from '../src/north-routes.js';
import {advance,chart,embark,initial,offset} from '../src/north-voyage.js';
import {loadLand,shoreCrosses,isLand,nearestShore} from '../src/north-land.js';
import {northEnglish as en} from '../src/north-en.js';

const pairs=[
  ['muroran-aomori','muroran',['青森']],
  ['west-hachinohe','tomakomai',['八戸']],
  ['west-sendai','tomakomai',['仙台']],
  ['west-oarai','tomakomai',['大洗']],
  ['west-nagoya','tomakomai',['仙台','名古屋']],
  ['east-akita','tomakomai-east',['秋田']],
  ['east-niigata','tomakomai-east',['秋田','新潟西']],
  ['east-tsuruga','tomakomai-east',['敦賀']],
  ['east-tsuruga-via','tomakomai-east',['秋田','新潟西','敦賀']]
];
const get=id=>routes.find(r=>r.id==='jp-'+id);
const pack=await loadLand('jp',key=>readFileSync(new URL('../assets/north/'+key+'.gz',import.meta.url),'base64'),{jp:'jp'});

test('Hokkaido ferry services start at the correct harbour and keep both Tsuruga services distinct',()=>{
  for(const [id,local,calls] of pairs){
    const start=get(local+'-back').points,route=get(id);
    assert.deepEqual(route.points.slice(0,start.length),start);
    assert.deepEqual(route.points.filter(p=>p[2]?.endsWith('港・フェリー')).map(p=>p[2]),
      calls.map(p=>p+'港・フェリー'));
    assert.equal(route.localOnly,false);
    assert.equal(route.points.some(p=>p[2]==='津軽海峡'),!id.startsWith('west-'));
    if(id==='east-tsuruga-via'){
      assert.match(get(id+'-back').name,/新潟・秋田経由/);
      assert.match(en(get(id+'-back').name),/via Niigata and Akita/);
    }
    for(const p of [route.points[0],route.points.at(-1)]){
      const matches=ports.filter(q=>q.region==='jp'&&q.name===p[2]);
      assert.equal(matches.length,1);
      assert.equal(matches[0].lon,p[0]);
      assert.equal(matches[0].lat,p[1]);
    }
  }
});

test('Hokkaido ferry routes pass through the east harbour entrance and under Hakucho Bridge',()=>{
  const entrance=get('tomakomai-east'), bridge=get('muroran');
  assert.equal(entrance.localOnly,true);
  assert.ok(entrance.points.some(([x,y])=>x>141.769&&x<141.771&&y>42.582&&y<42.584));
  assert.ok(bridge.points.some(([x,y])=>Math.abs(x-140.950084)<.0001&&Math.abs(y-42.352899)<.0001));
});

for(const base of ['muroran','tomakomai','tomakomai-east',...pairs.map(([id])=>id)]){
  test('Hokkaido ferry · '+base+' · shore corridor and passage in both directions',()=>{
    assert.deepEqual(get(base+'-back').points,get(base).points.toReversed());
    for(const id of [base,base+'-back']){
      const r=get(id), t=chart(r), stop=t.points.at(-1);
      assert.doesNotMatch(en(r.name)+en(r.note),/[ぁ-ゖァ-ヶ一-龠]/);
      assert.ok(pack.tiles.has(Math.floor(stop.lat)*360+Math.floor(stop.lon)),'Missing coastal tile');
      if(!stop.name.endsWith('沖'))assert.ok(nearestShore(stop.lon,stop.lat,500),'Missing shore at arrival');
      for(const [i,p] of t.points.entries()){
        assert.equal(isLand(p.lon,p.lat),false,'Land at waypoint '+i);
        if(i)assert.equal(shoreCrosses(t.points[i-1],p,20),false,'Land within 20 m at leg '+i);
      }
      const s=embark({...initial(t),weather:'manual',phenomenon:'晴れ'},t,Date.UTC(2026,5,20,1));
      s.order=s.ship.speed;
      const deadline=4*86400;
      while(!s.done&&s.elapsed<deadline){
        advance(s,t,{},120,isLand);
        assert.equal(isLand(s.lon,s.lat),false,'On land during passage');
      }
      assert.ok(s.done&&s.speed===0&&offset(s,stop).d<.1,'Failed to arrive at '+id);
      assert.equal(s.goal,stop.name);
    }
  });
}
