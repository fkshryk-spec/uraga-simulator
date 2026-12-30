import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {readOvation,localProbability,parseKp,activity,feeds,fetchAurora,skyTransmission,describeAurora,auroraField,northern,estimatedLevel,along} from '../src/north-aurora.js';
import {routes} from '../src/north-routes.js';
import {chart,initial,embark,limits,sampleState,fleet} from '../src/north-voyage.js';
import {celestial} from '../src/celestial.js';

const now=Date.UTC(2026,9,13,0,20), hour=3600000;
const fix={lon:-.5,lat:70.5,region:'ne',season:'today',epoch:now,rate:1,heading:0};
const example={'Observation Time':'2026-10-13T00:10:00Z','Forecast Time':'2026-10-13T00:56:00Z',
  coordinates:[[359,70,0],[359,71,40],[0,70,10],[0,71,50],[0,72,-1],[30,97,0]]};
const grid=readOvation(example);
const clock=[{time_tag:'2026-10-13T00:00:00',Kp:3.33}];
const observed=parseKp(clock,'observed');
const predicted=[['time_tag','kp','observed'],['2026-10-13 00:00:00','3.67','estimated'],['2026-10-13 03:00:00','5','predicted']];
const forecast=parseKp(predicted,'forecast');
const record={at:now,oval:grid,observed,forecast};
test('NOAA grid interpolates the date seam and distinguishes no data from zero',()=>{
  assert.equal(localProbability(grid,-.5,70.5),25);
  assert.equal(localProbability(grid,359.5,70.5),25);
  assert.equal(localProbability(grid,-1,70),0);
  assert.equal(localProbability(grid,0,72),null);
  assert.equal(localProbability(grid,0,71.5),null);
  assert.equal(readOvation({...example,'Forecast Time':'broken'}),undefined);
  assert.equal(readOvation({...example,coordinates:[]}),undefined);
  assert.equal(localProbability(grid,180,89),null);
});
test('near-real simulation at 1× can use a short term forecast, other dates and rates use estimates',()=>{
  assert.equal(activity(fix,record,now).map,grid);
  for(const changes of [{season:'winter'},{epoch:now+24*hour},{epoch:now-24*hour},{rate:5},{rate:14400},{lon:10}]){
    assert.equal(activity({...fix,...changes},record,now).map,null);
  }
  assert.equal(activity(fix,{...record,at:now-hour},now).map,null);
  assert.equal(activity(fix,{...record,oval:{...grid,forecast:now-hour}},now).map,null);
  assert.equal(activity(fix,undefined,now).map,null);
  assert.equal(activity({...fix,season:'aurora'},record,now).kp,5);
});
test('Kp records use matching UTC intervals, source priority and old/new JSON formats',()=>{
  assert.equal(activity(fix,record,now).kp,3.33);
  assert.equal(activity(fix,{at:now,forecast},now).kpSource,'暫定');
  assert.equal(activity({...fix,epoch:now+3*hour},record,now).kpSource,'予報');
  assert.equal(activity({...fix,epoch:now+3*hour},record,now).kp,5);
  assert.equal(activity({...fix,epoch:now+9*hour},record,now).kpSource,'仮定');
  for(const v of [null,-1,10,'','no'])assert.deepEqual(parseKp([{...clock[0],Kp:v}],'observed'),[]);
});
test('OVATION varies with bearing, not with camera direction',()=>{
  const rows=Array.from({length:360*91},(_,i)=>[Math.floor(i/91),i%91,i%91>71?90:0]);
  const r={...record,oval:readOvation({...example,coordinates:rows})};
  const north=auroraField(fix,r,now),south=auroraField({...fix,heading:180},r,now);
  assert.equal(north.local,0);assert.equal(north.ahead,90);assert.equal(south.ahead,0);
  assert.ok(north.strength(0)>north.strength(180));
  assert.equal(north.strength(0),south.strength(0));
  assert.ok(along({lat:72,lon:179.9},90,320).lon>180);
  assert.match(describeAurora(north,-.2).detail,/NOAA SWPC 取得 2026-10-13 00:20 UTC/);
});
test('NOAA queries preserve independent Kp fallback and send no credentials',async()=>{
  const seen=new Set();
  const data=await fetchAurora(undefined,async (url,options)=>{
    seen.add(url);assert.equal(options.credentials,'omit');
    if(url===feeds.oval)throw Error('offline');
    return {ok:true,json:async()=>url===feeds.observed?clock:predicted};
  });
  assert.equal(seen.size,3);
  for(const url of seen)assert.ok(readFileSync(new URL('../src/shell.html',import.meta.url),'utf8').includes(url));
  assert.equal(data.oval,undefined);assert.deepEqual(data.observed,observed);assert.deepEqual(data.forecast,forecast);
  assert.match(describeAurora(activity(fix,{...data,at:now},now),-.3).label,/推定/);
});
test('daylight and midnight sun suppress aurora, dusk, moon, haze and cloud attenuate it',()=>{
  const d={lon:0,lat:79};
  const midnight=celestial(Date.UTC(2026,5,21),d).sun[1],noon=celestial(Date.UTC(2026,11,21,12),d).sun[1];
  assert.ok(midnight>0&&noon<0);
  assert.equal(skyTransmission(midnight,0,2,14000),0);
  assert.equal(skyTransmission(0,0,0,14000),0);
  const dark=skyTransmission(-.3,0,0,14000);
  for(const args of [[-.065,0,0,14000],[-.3,.8,0,14000],[-.3,0,75,14000],[-.3,0,0,850]]){
    const v=skyTransmission(...args);assert.ok(v>0&&v<dark);
  }
  assert.ok(skyTransmission(noon,0,2,14000)>0);assert.equal(skyTransmission(-.3,0,100,14000),0);
  assert.ok(estimatedLevel(0,60,now,8)>estimatedLevel(0,60,now,2));
  assert.equal(estimatedLevel(0,40,now,9),0);
  for(const id of ['ne','nw','no'])assert.equal(northern(id),true);
  for(const id of ['cu','fk','gulf'])assert.equal(northern(id),false);
});
for(const [id,start] of [['ne',4],['nw',1]])test('ice, snowfall, convoy and northern lights preset for '+id,()=>{
  const route=chart(routes.find(r=>r.id===id));
  const opts={...initial(route),start,season:'aurora',formation:'normal',role:'tail',mode:'manual',manual:4,
    weather:'manual',phenomenon:'降雪',rate:1,ship:fleet(id).find(v=>v.id==='research')};
  const s=embark(opts,route),{w,ice}=sampleState(s),a=auroraField(s);
  assert.ok(!ice.blocked&&!limits(opts,route).error&&ice.ships.length>1&&ice.conc===4);
  assert.ok(w.cloud===24&&w.kind==='降雪'&&w.snow>0);
  const sun=celestial(s.epoch,s).sun[1];
  assert.ok(sun<-.15&&a.strength(s.heading)>.15&&a.exhibit&&!a.map);
  assert.match(describeAurora(a,sun).label,/演出・推定/);
});
