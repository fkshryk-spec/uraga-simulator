import {callSites} from '../src/amami-calls.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import ships from '../data/ships.json' with {type:'json'};
import {globeAreas} from '../src/globe-areas.js';
import {itineraries,startWest} from '../src/western.js';
import {startSim} from '../src/simulation.js';

test('globe covers every sailing route and identifies each harbour separately',()=>{
  assert.deepEqual(new Set(globeAreas.map(g=>g.id)),new Set(['north',...Object.keys(itineraries)]));
  const ports=new Set();
  for(const g of globeAreas){
    assert.ok(g.name&&g.en&&Number.isInteger(g.part),g.id);
    assert.ok(Math.abs(g.lat)<=90&&Math.abs(g.lon)<=180,g.name);
    if(g.kind==='area')continue;
    assert.equal(g.kind,'port');
    assert.ok(g.portId&&!ports.has(g.portId),g.name);
    ports.add(g.portId);
  }
  for(const id of ['tokyo','chiba','kisarazu','yokohama','yokosuka','kawasaki'])assert.ok(ports.has(id),id);
});

import {ferryPorts} from '../src/sakura-route.js';
import {taneMarkers} from '../src/tane-route.js';

test('island ferry markers use the port coordinates in the charts',()=>{
  for(const id of ['ikiTsushima','ryukyu']){
    const stops=globeAreas.filter(g=>g.id===id&&g.kind==='port');
    assert.equal(stops.length,id==='ryukyu'?9+taneMarkers.length+callSites.length:4);
    for(const g of stops){
      const chartName=g.portId==='yoron'?'与論港':g.name;
      const point=[...itineraries[id].chart.ports,...ferryPorts,...taneMarkers,...callSites].find(p=>p.name===chartName);
      assert.ok(point,g.name);
      assert.deepEqual([g.lon,g.lat],[point.lon,point.lat],g.name);
    }
  }
});

test('globe selections start with valid vessel positions on the selected segments',()=>{
  for(const g of globeAreas){
    const ship=['iwoto','minamitori'].includes(g.id)?'container':undefined;
    const sim=g.id==='north'?startSim(ships,{features:[]},{},g.id):startWest(ships,g.id,ship,'archive',g.part);
    assert.equal(sim.mode,g.id,g.name);
    assert.ok(Number.isFinite(sim.own.x)&&Number.isFinite(sim.own.z),g.name);
  }
});
