import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {getCourse,voyages} from '../src/embassy-route.js';
import {begin,advance,remaining} from '../src/embassy-run.js';
import stops from '../data/embassy-stops.json' with {type:'json'};

const mark=id=>stops[id].slice(1,3);
const legs=Object.values(voyages).flat();
const path=leg=>[mark(leg.from),...leg.via,mark(leg.to)];
const sequence=legs=>[legs[0].from,...legs.map(x=>x.to)];
const coasts=new Map();
function coast(id){
  if(!coasts.has(id)){
    const file=new URL('../data/embassy-coasts/'+id+'.json',import.meta.url);
    coasts.set(id,JSON.parse(readFileSync(file,'utf8')).map(ring=>{
      const xs=ring.map(p=>p[0]),ys=ring.map(p=>p[1]);
      return {id,ring,w:Math.min(...xs),e:Math.max(...xs),s:Math.min(...ys),n:Math.max(...ys)};
    }));
  }
  return coasts.get(id);
}
const japan=new Set(voyages.bay.flatMap(l=>[l.from,l.to]).concat(['shinagawa','tsukiji']));
function charts(leg){
  const keys=[leg.from,leg.to].flatMap(id=>japan.has(id)?['edo','bay']:[id]);
  return [...new Set(keys)].flatMap(coast);
}
const side=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
// Exclude antimeridian segments from local lon/lat clipping. All local
// harbour polygons lie well clear of that part of the Pacific.
function afloat(a,b,map){
  if(Math.abs(a[0]-b[0])>180)return;
  for(const {ring,w,e,s,n,id} of map){
    if(a[0]<w&&b[0]<w||a[0]>e&&b[0]>e||a[1]<s&&b[1]<s||a[1]>n&&b[1]>n)continue;
    let inside=false;
    for(let i=0,j=ring.length-1;i<ring.length;j=i++){
      const c=ring[j],d=ring[i];
      if((c[1]>a[1])!==(d[1]>a[1])&&a[0]<(d[0]-c[0])*(a[1]-c[1])/(d[1]-c[1])+c[0])inside=!inside;
      if(side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0)
        assert.fail(id+' crossing '+a+' to '+b);
    }
    if(inside)assert.fail(id+' on land at '+a);
  }
}
test('Course uses the short way across the date line and behaves at coincident fixes',()=>{
  const east=getCourse(0,179.5,0,-179.5),west=getCourse(0,-179.5,0,179.5);
  assert.ok(Math.abs(east.distance-111195)<1);
  assert.equal(east.bearing,90);assert.equal(west.bearing,270);assert.equal(west.distance,east.distance);
  assert.deepEqual(getCourse(35,180,35,-180),{bearing:0,distance:0});
  assert.ok(Number.isFinite(getCourse(-30,0,30,180).distance));
});
test('Three linked itineraries, three land transitions and no invented landfalls',()=>{
  assert.equal(legs.length,25);
  assert.deepEqual(sequence(voyages.mission),'yokohama honolulu sanfrancisco panama colon washington philadelphia newyork mindelo luanda cape batavia onrust hongkong shinagawa tsukiji'.split(' '));
  assert.deepEqual(sequence(voyages.crossing),'uraga sanfrancisco mare sanfrancisco uraga'.split(' '));
  assert.deepEqual(sequence(voyages.bay),'kurihama uraga kannon hashirimizu saru yokosuka yokohama'.split(' '));
  assert.deepEqual(legs.filter(l=>l.rail).map(l=>l.from),['panama','washington','philadelphia']);
  for(const trip of Object.values(voyages))trip.forEach((leg,i)=>{
    if(i)assert.equal(leg.from,trip[i-1].to);
    assert.ok(leg.note.length>0);
    if(leg.rail)assert.deepEqual(leg.via,[]);
    const line=path(leg);
    for(const [lat,lon] of line)assert.ok(Math.abs(lat)<90&&Math.abs(lon)<=180);
    for(let i=1;i<line.length;i++)assert.ok(getCourse(...line[i-1],...line[i]).distance>150);
  });
});
test('All 22 sailing centre lines avoid the local port land polygons, including both Tokyo Bay layers',()=>{
  for(const leg of legs.filter(l=>!l.rail)){
    const chart=charts(leg),p=path(leg).map(([lat,lon])=>[lon,lat]);
    for(let i=1;i<p.length;i++)afloat(p[i-1],p[i],chart);
    afloat(p.at(-1),p.at(-1),chart);
  }
});
function exercise(leg,mode){
  let a=begin(leg);
  const chart=charts(leg),dt=voyages.bay.includes(leg)||leg.ship==='kobune'?5:60;
  for(let i=0;i<350000&&!a.done;i++){
    if(i===12)a=JSON.parse(JSON.stringify(a));
    const before=[a.lon,a.lat];
    advance(a,leg,dt,{mode,from:280,ms:8,engine:1,auto:true});
    if(!leg.rail)afloat(before,[a.lon,a.lat],chart);
  }
  assert.ok(a.done&&remaining(a,leg)<80,mode+' '+leg.from+' to '+leg.to+' at '+a.index);
  if(leg.rail)assert.equal(a.seconds,0);
  else assert.ok(a.seconds>0);
}
test('Normal voyage integrator reaches every stop by power, checking sampled ship tracks as well as centre lines',()=>{
  for(const leg of legs)exercise(leg,'steam');
});
test('Sailing and mixed automatic steering in narrow approaches where offshore tacks could cross the shore',()=>{
  for(const mode of ['sail','mix']){
    for(const leg of [...voyages.bay,...voyages.crossing.slice(1,3)])exercise(leg,mode);
  }
});
test('Mixed tacks follow the changing great-circle course west of Hawaii',()=>{
  const leg=voyages.crossing.at(-1),i=leg.via.findIndex(([,lon])=>lon===-165);
  assert.ok(i>=0);
  const start=leg.via[i],initial=getCourse(...start,...leg.via[i+1]),a=begin(leg);
  [a.lat,a.lon]=start;
  a.index=i+1;
  a.rig.heading=initial.bearing;
  const radius=6371008.8;
  for(let n=0;n<350&&a.index===i+1;n++){
    advance(a,leg,3600,{mode:'mix',engine:1,from:280,ms:8});
    if(a.index!==i+1)break;
    const p=getCourse(...start,a.lat,a.lon);
    const offset=Math.sin(p.distance/radius)*Math.sin((p.bearing-initial.bearing)*Math.PI/180);
    assert.ok(Math.abs(radius*Math.asin(offset))<500);
  }
  assert.equal(a.index,i+2);
});
