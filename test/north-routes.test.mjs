import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {routes,ports,marks,notes} from '../src/north-routes.js';
import {loadLand,isLand,nearestShore,shoreCrosses} from '../src/north-land.js';
import {chart,initial} from '../src/north-voyage.js';
import arctic from '../data/fairway-arctic.json' with {type:'json'};
import original from '../src/coastal-voyages.json' with {type:'json'};

const find=id=>routes.find(r=>r.id===id);
const stops=id=>find(id).points.map(p=>p[2]).filter(Boolean);
const checkCoord=(x,y)=>assert.ok(Math.abs(x)<=180&&Math.abs(y)<=90);

test('geographic waypoints remain ordered and selectable on every passage',()=>{
  assert.equal(new Set(routes.map(r=>r.id)).size,routes.length);
  for(const region of ['ne','nw','is','fk','cu']){
    assert.equal(find(region).region,region);
    assert.ok(notes[region]&&ports.some(p=>p.region===region)&&marks.some(p=>p.region===region));
  }
  for(const p of [...ports,...marks]){
    checkCoord(p.lon,p.lat);
    assert.ok(p.name&&p.kind&&notes[p.region]);
  }
  for(const r of routes){
    assert.ok(r.note&&r.points[0][2]&&r.points.at(-1)[2]&&stops(r.id).length>=2,r.id);
    const t=chart(r);
    for(const [i,p] of t.points.entries()){
      checkCoord(p.lon,p.lat);
      assert.ok(!i||p.at>t.points[i-1].at,r.id+' '+i);
      assert.ok(!p.draft||p.name&&p.draft>0);
    }
  }
});
test('Arctic routes cross 180° on a short continuous leg and keep estuary branches separate',()=>{
  const ne=chart(find('ne'));
  assert.ok(ne.length>6200000&&ne.length<6800000);
  assert.ok(chart(find('nw')).length>4600000);
  const i=ne.points.findIndex(p=>p.lon<0);
  const a=ne.points[i-1],b=ne.points[i],mid=ne.position((a.at+b.at)/2);
  assert.ok(Math.abs(mid.lon)>179&&b.at-a.at<150000);
  for(const id of ['ne-ob','ne-yenisei','ne-khatanga','ne-pevek']){
    assert.ok(!stops('ne').includes(stops(id).at(-1)));
  }
  assert.ok(stops('nw').includes('ベロー海峡'));
  assert.ok(!stops('nw-deep').includes('ベロー海峡'));
});
test('island loops, international ferry and Falkland approaches',()=>{
  for(const id of ['is','cu-offshore','cu-coast']) assert.deepEqual(find(id).points.at(-1),find(id).points[0]);
  assert.ok(routes.filter(r=>r.region==='cu').length>=12);
  assert.ok(stops('cu-gulf').includes('タンパ'));
  assert.equal(stops('cu-gulf').at(-1),'ニューオーリンズ');
  assert.deepEqual(stops('fk-rio').slice(0,3),['ブエノスアイレス','ラプラタ川河口','モンテビデオ']);
  assert.equal(stops('is-ferry').at(-1),'セイジスフィヨルズル');
  assert.ok(!stops('is-ferry').includes('レイキャヴィーク'));
  for(const id of ['fk','fk-rio','fk-ushuaia']){
    assert.deepEqual(stops(id).slice(-4),['ポート・ウィリアム','ザ・ナローズ','スタンリー港','FIPASS']);
  }
});

// Exact segment crossing check on the same compressed shoreline used by
// the view. Sampling alone can miss a thin peninsula between steps.
function crosses(a,b,tiles){
  const x=a.lon,y=a.lat,dx=(b.lon-x+540)%360-180,dy=b.lat-y;
  const west=Math.min(x,x+dx),east=Math.max(x,x+dx);
  const south=Math.min(y,b.lat),north=Math.max(y,b.lat);
  for(let k=Math.floor(south);k<=north;k++)for(let j=Math.floor(west);j<=east;j++){
    const wrapped=((j+540)%360)-180,shift=j-wrapped;
    for(const {xy,minX,minY,maxX,maxY} of tiles.get(360*k+wrapped)?.rings??[]){
      if(minX+shift>east||maxX+shift<west||minY>north||maxY<south)continue;
      for(let u=0,v=xy.length-2;u<xy.length;v=u,u+=2){
        const px=xy[u]+shift-x,py=xy[u+1]-y,sx=xy[v]-xy[u],sy=xy[v+1]-xy[u+1];
        const d=dx*sy-dy*sx;
        if(!d)continue;
        const t=(px*sy-py*sx)/d,q=(px*dy-py*dx)/d;
        if(t>0&&t<1&&q>=0&&q<=1)return true;
      }
    }
  }
  return false;
}
test('reference tracks, default beam and waypoint discs clear the rendered shoreline',async()=>{
  const bad=[];
  for(const region of Object.keys(notes)){
    const pack=await loadLand(region,id=>readFileSync(new URL('../assets/north/'+id+'.gz',import.meta.url),'base64'),{[region]:region});
    for(const r of routes.filter(r=>r.region===region)){
      const t=chart(r),half=initial(t).ship.beam/2;
      assert.ok(half>0,r.id);
      for(const [i,p] of t.points.entries()){
        if(isLand(p.lon,p.lat)||i&&crosses(t.points[i-1],p,pack.tiles))bad.push([r.id,i,'centre']);
        if(i&&shoreCrosses(t.points[i-1],p,half))bad.push([r.id,i,'beam']);
        if(nearestShore(p.lon,p.lat,half+1)?.distance<=half)bad.push([r.id,i,'waypoint']);
      }
    }
  }
  assert.deepEqual(bad,[]);
});

test('Eastern Bering legs share one axis and pass south of the King Island avoidance area',()=>{
  const east=-(168+20.30/60),west=-(168+29.75/60);
  const names=rows=>rows.filter(p=>p[2]).map(p=>p.slice(2));
  for(const id of ['nw','nw-deep','nw-nome','nw-alaska']){
    const route=find(id),p=route.points.find(p=>p[2]==='ベーリング海峡');
    assert.ok(Math.abs(p[0]-(east+west)/2)<1e-8);
    assert.equal(p[1],65.86);
    for(const [x,y] of route.points.filter(p=>p[1]>=65.085&&p[1]<=66.44&&p[0]<-166)){
      assert.ok(x>west&&x<east,id+' '+x+' '+y);
    }
    if(id!=='nw-deep'){
      const turn=route.points.find(([lon,lat])=>lon===p[0]&&lat<65);
      assert.ok(turn[1]<64+51.01/60);
    }
    if(original[id]){
      assert.deepEqual(names(route.points),names(original[id]));
      assert.deepEqual(route.points.filter(p=>p[2]&&p[2]!=='ベーリング海峡'),original[id].filter(p=>p[2]&&p[2]!=='ベーリング海峡'));
    }
  }
  assert.deepEqual(find('nw').points.slice(-find('nw-nome').points.length),find('nw-nome').points);
  assert.deepEqual(find('ne').points.find(p=>p[2]==='ベーリング海峡'),[-169.47,65.88,'ベーリング海峡']);
  assert.deepEqual(find('nw').points.filter(p=>p[3]).map(p=>p[3]),[8,8,7.5]);
});

test('Arctic route notes only reference the identified documents',()=>{
  assert.deepEqual(arctic.map(r=>r.id),['bering','nwp']);
  for(const row of arctic){
    assert.equal(row.facts.signals,null);
    assert.equal(Object.keys(row.facts).length,10);
    for(const s of row.sources){
      assert.ok(s.page&&s.edition&&s.title&&s.accessed==='2027-01-01');
      assert.equal(new URL(s.url).protocol,'https:');
    }
    for(const pair of [...Object.values(row.facts),row.note].filter(Boolean)){
      assert.equal(pair.length,2);
      for(const s of pair){
        assert.match(s,/\[\d+\]$/);
        for(const [,n] of s.matchAll(/\[(\d+)\]/g))assert.ok(row.sources[Number(n)-1]);
      }
    }
  }
});
