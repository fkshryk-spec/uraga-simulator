import test from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {dist,tick} from '../src/simulation.js';
import {project,unproject} from '../src/coordinates.js';
import {createDepartureFeeds,applyCapture,fallbackTraffic} from '../src/feeds.js';
import {safeWater} from '../src/traffic-water.js';
import {foreignFeatures} from '../src/overseas.js';
import {signalAt} from '../src/mark-signals.js';
import {routePacks} from '../src/area-loader.js';
import {boundsAt} from '../src/ais.js';
import {chartLanes,chartGoal} from '../src/traffic-charts.js';
import {excluded} from '../src/passage-rules.js';
import {merchantReport} from '../src/merchant-port.js';

test('Djibouti is an optional, bounded merchant-only port with three reciprocal passages',()=>{
  assert.deepEqual(routePacks('djibouti'),['djibouti']);
  for(const id of ['bulk190','container','tanker','container364','vlcc'])assert.equal(excluded('djibouti',id),'');
  for(const id of ['escort','escort133','usCarrier','pleasure'])assert.ok(excluded('djibouti',id));
  assert.ok(excluded('newyork','bulk190'));
  const lanes=chartLanes(startWest(ships,'djibouti','container'));
  assert.equal(chartGoal(lanes,'DJ JIB'),'djibouti');
  assert.equal(chartGoal(lanes,'Doraleh Multipurpose Port'),'dmp');
  assert.equal(chartGoal(lanes,'Djibouti Old Port'),'oldport');
  for(const [part,back] of [[0,2],[11,12],[13,14]]){
    const sim=startWest(ships,'djibouti','bulk190','archive',part);
    assert.ok(sim.freeSailing);
    assert.deepEqual(sim.west.other,startWest(ships,'djibouti','container','archive',back).west.path);
    fallbackTraffic(sim,[{x:0,z:0,spec:{model:'escort'}}]);
    assert.deepEqual(sim.traffic.map(t=>t.spec.appearance).sort(),['bulk190','container','tanker','vehicleCarrier']);
    assert.ok(sim.traffic.every(t=>t.exercise&&t.active&&safeWater(sim,t,t)));
  }
});

test('Djibouti keeps only merchant reports across fresh and cached snapshots',()=>{
  const sim=startWest(ships,'djibouti','bulk190'),now=Date.now();
  const {lon,lat}=unproject(sim.west.path[10]);
  const specs=[{ship_type:70},{type:35},{type:0},{type:70,name:'TEST NAVY'},{type:80,ship_type:35},{type:70,military:true}];
  assert.ok(merchantReport({type:80}));
  const features=specs.map((values,i)=>({type:'Feature',id:i+1,geometry:{type:'Point',coordinates:[lon,lat]},
    properties:{name:'TEST ONLY',source:'aishub',kind:'vessel',length:92,beam:15,cog:140,sog:0,heading:140,
      seen:new Date(now).toISOString(),...values}}));
  const record=entries=>({snapshot:{type:'FeatureCollection',features:entries},fetched:now});
  applyCapture(sim,record(features));
  assert.ok(sim.feed.real&&sim.traffic.length===1&&sim.traffic[0].observed);
  assert.throws(()=>applyCapture(sim,record(features.slice(1))),/No merchant/);
});

test('Djibouti buoys are afloat and the commercial cranes, tanks and silos are ashore',()=>{
  const sim=startWest(ships,'djibouti'),chart=sim.west.route.chart;
  const {cranes,tanks,silos}=chart.equipment,marks=foreignFeatures(chart).marks;
  assert.equal(chart.marks.length,17);
  assert.equal(marks.length,17+chart.survey.length);
  const buoys=marks.filter(m=>m.type==='buoy');
  assert.equal(buoys.length,9);
  assert.ok(buoys.every(p=>!sim.coast.inland(p.x,p.z)));
  assert.deepEqual([cranes.length,tanks.length,silos.length],[28,29,2]);
  for(const p of [...cranes,...tanks,...silos]){
    const {x,z}=project(p.lon,p.lat);
    assert.ok(sim.coast.inland(x,z));
  }
});

const sail=(part=0)=>startWest(ships,'newyork','container','archive',part);
test('Rotterdam approach covers the open storm barrier and published leading light rhythms',()=>{
  const sim=startWest(ships,'rotterdam','container','archive',1);
  const {ports,marks}=foreignFeatures(sim.west.route.chart);
  assert.ok(dist(sim.own,ports.find(p=>p.landmark==='barrier'))<500);
  const a=marks.find(m=>m.llno==988).light;
  assert.deepEqual([1,3,5].map(t=>signalAt(a,t,112)),['white',null,'white']);
  assert.equal(chartGoal(chartLanes(sim),'NL RTM'),'rotterdam');
});
test('Singapore strait shares the port download but has its own limits, TSS, AIS bounds and crossing traffic',()=>{
  const sea=part=>startWest(ships,'singaporeStrait','container','archive',part);
  const port=startWest(ships,'singapore'),sim=sea(0),back=sea(2);
  assert.deepEqual(routePacks(sim.mode),['singapore']);
  assert.notDeepEqual(boundsAt(port.own),boundsAt(sim.own));
  assert.equal(boundsAt(sim.own),boundsAt(back.own));
  assert.equal(port.coast.closed.length,1);
  assert.equal(sim.coast.closed.length,0);
  const {chart}=sim.west.route;
  assert.deepEqual(back.west.path,sim.west.other);
  assert.equal(foreignFeatures(chart).lines.filter(l=>l.deep).length,2);
  const a=chart.marks.find(m=>m.en==='Pulau Takong Kecil').light;
  assert.deepEqual([0,1,2,3].map(t=>signalAt(a,t,70)),['red',null,'red',null]);
  assert.equal(signalAt(a,0,45),'white');
  const lanes=chartLanes(sim);
  assert.equal(chartGoal(lanes,'TANAH MERAH'),'batam-n-end');
  assert.equal(chartGoal(lanes,'SG SIN'),'singapore');
  fallbackTraffic(sim,[]);
  for(const id of ['batam-n-end','batam-s-end'])checkMotion(sim,sim.traffic.find(t=>t.voyage?.id===id));
});
function checkMotion(sim,ship){
  assert.ok(ship?.active&&ship.speed>0&&safeWater(sim,ship,ship));
  const {x,z}=ship;
  for(let i=0;i<600;i++)tick(sim);
  assert.equal(sim.ended,null);
  assert.ok(ship.active&&dist(ship,{x,z})>15&&safeWater(sim,ship,ship));
}

test('New York chart draws both Newark lanes, fairway boundaries and harbour bridges',()=>{
  const {chart}=sail().west.route;
  const {lines,bridges,marks}=foreignFeatures(chart);
  const branch=chart.extraRoutes.find(p=>p.id==='newark');
  const paths=[branch.route,branch.opposite].map(points=>points.map(p=>project(...p)));
  assert.deepEqual(lines.filter(l=>l.branch).map(l=>l.points),paths);
  assert.deepEqual([sail(9).west.path,sail(10).west.path],paths);
  assert.ok(lines.some(l=>l.channel&&l.loop&&l.points.length>=3));
  for(const name of ['Verrazzano','Bayonne'])assert.ok(bridges.some(b=>b.en.includes(name)));
  assert.ok(marks.some(m=>m.en?.startsWith('Ambrose Channel')));
});

for(const [part,destination,edge] of [[0,'US NYC','newyork in'],[9,'US EWR','newark in']]){
  test('New York synthetic AIS fix follows '+edge+' without refetching',async t=>{
    const sim=sail(part),path=sim.west.path;
    const i=path.findIndex(p=>dist(p,sim.own)>2400);
    const a=path[i],b=path[i+1],{lon,lat}=unproject(a);
    const cog=(Math.atan2(b.x-a.x,a.z-b.z)*180/Math.PI+360)%360;
    const report={type:'Feature',id:1,geometry:{type:'Point',coordinates:[lon,lat]},
      properties:{kind:'vessel',source:'aishub',name:'TEST ONLY',type:70,length:50,beam:11,
        seen:new Date().toISOString(),cog,sog:7,destination}};
    const fetch=t.mock.method(globalThis,'fetch',async()=>Response.json({type:'FeatureCollection',features:[report]}));
    const load=createDepartureFeeds();
    const request=own=>load(own,'capture',{},'fair',Date.now()).record;
    const record=await request(sim.own);
    applyCapture(sim,record);
    assert.equal(sim.feed.real,true);
    assert.equal(sim.traffic.length,1);
    const [ship]=sim.traffic;
    assert.ok(ship.observed&&dist(ship,a)<.01);
    assert.equal(ship.voyage?.source,'ais');
    assert.equal(ship.voyage.edges.at(-1).id,edge);
    checkMotion(sim,ship);
    assert.equal((await request(sail(2).own)).snapshot,record.snapshot);
    assert.equal(fetch.mock.callCount(),1);
  });
}

test('New York AIS outage allows simulated traffic on a safe lane',async t=>{
  const sim=sail();
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:503}));
  await assert.rejects(createDepartureFeeds()(sim.own,'capture',{},'fair',Date.now()).record,/HTTP 503/);
  fallbackTraffic(sim,[]);
  assert.ok(!sim.feed.real&&sim.traffic.every(t=>t.exercise&&!t.observed));
  checkMotion(sim,sim.traffic.find(t=>t.active&&t.speed>0));
});

test('New York free sailing stops at the offshore edge',()=>{
  const sim=sail(),{coast,own}=sim;
  const [,,east,south]=coast.bounds;
  Object.assign(own,{x:east-1,z:south-500,heading:Math.PI/2});
  assert.ok(sim.freeSailing&&!coast.outside(own)&&!coast.ground(own));
  for(let i=0;i<60;i++)tick(sim);
  assert.equal(sim.ended,'edge');
  const {x,z}=own;
  assert.ok(x>=east&&x<east+.1);
  tick(sim);
  assert.equal(dist(own,{x,z}),0);
});
