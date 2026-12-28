import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from '../vendor/three.module.min.js';
import data from '../data/blackFree.json' with {type:'json'};
import ships from '../data/ships.json' with {type:'json'};
import {makeCoast} from '../src/simulation.js';
import {voyageProjection} from '../src/offshore.js';
import {addBlackTerminals} from '../src/black-terminals.js';

const toLocal=voyageProjection('blackFree').local;
const xy=([lon,lat])=>{const {x,z}=toLocal(lon,lat);return [x,z];};
const [w,s,e,n]=data.bounds;
const coast=makeCoast({bounds:[...xy([w,n]),...xy([e,s])],polygons:data.polygons.map(ring=>ring.map(xy))});

test('Black Sea equipment streams on land and follows the ground when the terrain loads',()=>{
  const group=new T.Group(),land={ground:()=>2.1};
  const update=addBlackTerminals(T,group,{...data,toLocal},coast,land);
  assert.equal(data.ports.length,22);
  assert.equal(data.berths.length,data.ports.length);
  assert.equal(group.children.length,0);
  for(const [i,p] of data.ports.entries()){
    const at=toLocal(p.lon,p.lat);
    assert.ok(data.berths[i].length,p.name);
    update(at,false);
    const sites=group.children.filter(site=>site.visible&&site.name.startsWith(p.name+' ·'));
    assert.equal(sites.length,data.berths[i].length,p.name);
    for(const site of sites){
      assert.ok(coast.inland(site.position.x,site.position.z));
      assert.ok(site.isInstancedMesh&&site.count>10);
      assert.ok(site.instanceMatrix.array.every(Number.isFinite));
    }
  }
  const count=group.children.length;
  land.ground=()=>4.3;
  update(toLocal(data.ports[0].lon,data.ports[0].lat),false);
  assert.equal(group.children.length,count);
  assert.equal(group.children[0].position.y,4.3);
  update(toLocal(33,43),false);
  assert.ok(group.children.every(q=>!q.visible));
});

test('Black Sea route including Kerch and all start points clears a 200 m hull',()=>{
  for(let i=1;i<data.route.length;i++){
    const [x,z]=xy(data.route[i-1]),[u,v]=xy(data.route[i]),dx=u-x,dz=v-z;
    const steps=Math.ceil(Math.hypot(dx,dz)/50),heading=Math.atan2(dx,-dz);
    for(let j=0;j<=steps;j++){
      const p={x:x+dx*j/steps,z:z+dz*j/steps,heading,spec:ships.container};
      if(coast.ground(p)||coast.outside(p))assert.fail('leg '+i+' step '+j+'/'+steps);
    }
  }
});
