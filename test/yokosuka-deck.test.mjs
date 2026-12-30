import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {fleetModel,mountFleet} from '../src/fleet-model.js';
import {deckSpots} from '../src/deck-air.js';
import {inVerny,prepareVerny,roseSeason} from '../src/verny.js';
import {addPlateauMesh} from '../src/plateau-lod2.js';
import coast from '../data/kanagawa-plateau.json' with {type:'json'};
import shapes from '../data/kanagawa-lod2.json' with {type:'json'};
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {GLTFLoader}=await import('../vendor/loaders/GLTFLoader.js');
hook.deregister();
async function decode(name){
  const b=readFileSync(new URL('../assets/'+name+'.glb',import.meta.url));
  const root=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');
  assert.match(root.asset.generator,/Blender/);
  return root.scene;
}
test('Park, quay and seasonal roses are paintable Blender meshes with JST seasons and unchanged shoreline',async()=>{
  const park=await decode('harbor/verny'),yard=await decode('harbor/service-yard');
  for(const m of ['Park','Boardwalk','Heritage','Trees','Garden','Lanterns','RosesCore','RosesSpring','RosesAutumn'])
    assert.ok(park.getObjectByName(m).geometry.attributes.color,m);
  const b=mountFleet(T,yard).boundingBox;
  assert.ok(b.max.x>365&&b.max.z>=170&&b.min.y<=-2.9&&b.max.y>15);
  assert.equal(roseSeason(Date.parse('2026-04-30T15:00:00Z')).RosesSpring,true);
  assert.equal(roseSeason(Date.parse('2026-10-05')).RosesAutumn,true);
  assert.deepEqual(Object.values(roseSeason(Date.parse('2027-01-06'))),[false,false,false]);
  assert.equal(inVerny(-8390,-3788),true);
  assert.equal(inVerny(-8390,-3990),false);
  const positions=[-8350,4,-3750,-8450,0,-3866.17,-8150,2,-3650,0,34,500];
  prepareVerny({positions});
  assert.deepEqual(positions,[-8350,.07,-3750,-8450,0,-3866.17,-8150,.07,-3650,0,34,500]);
});
test('Yokosuka west waterfront sections retain pavement, rails, waterfront and their local fittings',async()=>{
  for(const key of ['oppama','funako','yoshikura']){
    const root=await decode('harbor/'+key);
    for(const id of ['Pavement','Railway','Seawall','IslandCanopy','Lanterns',key==='yoshikura'?'SmallPier':'Yard']){
      const g=root.getObjectByName(id)?.geometry;
      assert.ok(g?.attributes.color?.count>0,key+' '+id);
      assert.equal(g.attributes.color.count,g.attributes.position.count);
      g.computeBoundingBox();
      const {min,max}=g.boundingBox;
      assert.ok([...min.toArray(),...max.toArray()].every(Number.isFinite));
      if(id==='SmallPier'){
        const corner=[-9057.4+9250,2.2,-4287.7+4550],end=[-9067+9250,2.2,-4265+4550];
        for(const p of [corner,end])assert.ok(g.boundingBox.distanceToPoint(new T.Vector3(...p))<.1);
        assert.ok(max.y>7&&max.y<8);
      }
    }
  }
});
test('Both poses of all four aircraft use the specified extents with tyres resting on the deck',async()=>{
  const dimensions={jetOpen:[13.6,4.9,18.3],podOpen:[13.6,4.9,18.3],domeOpen:[24.6,5.6,17.6],
    rotorOpen:[16.4,5.1,19.64],jetFold:[9.37,4.9,18.3],podFold:[9.47,4.9,18.3],
    domeFold:[10.86,5.6,17.6],rotorFold:[3.76,5.1,12.54]};
  const r=await decode('vehicles/deckair');
  for(const [m,sizes] of Object.entries(dimensions)){
    const g=mountFleet(T,r.getObjectByName(m)),bb=g.boundingBox;
    assert.ok(Math.abs(bb.min.y)<.001,m);
    bb.getSize(new T.Vector3()).toArray().forEach((n,i)=>assert.ok(Math.abs(n-sizes[i])<.015,m+' '+n));
    assert.ok(deckSpots[m].every(([x,z,a,h=20])=>h>=20&&h<20.1));
  }
});
test('Aircraft pack loads only for the carrier, is instanced across copies, and releases on restore',async()=>{
  const calls=[],load=k=>{calls.push(k);return decode(k);};
  const f=await fleetModel(T,{decode:load,packs:{usCarrier:'fleet/usCarrier',deckair:'vehicles/deckair'}});
  const ship=()=>{const g=new T.Group();g.add(new T.Mesh());return g;};
  const s=ship(),b=ship();
  f.apply(s);assert.deepEqual(calls,[]);
  const parent=new T.Group();parent.add(s,b);
  for(const o of [s,b]){o.userData.fleetKey='usCarrier';f.apply(o);}
  while(f.pending)await new Promise(r=>setTimeout(r,1));
  for(const o of [s,b]){
    f.apply(o);f.apply(o);
    assert.equal(o.children.length,2);
    assert.equal(o.children[1].children.length,10);
    assert.equal(o.children[1].getObjectByName('deckTechnician').count,8);
    assert.equal(o.children[1].getObjectByName('deckTractor').count,3);
    for(const m of o.children[1].children)assert.equal(m.count,deckSpots[m.name].length);
  }
  assert.equal(s.children[1].children[0].geometry,b.children[1].children[0].geometry);
  assert.deepEqual(calls,['fleet/usCarrier','vehicles/deckair']);
  f.apply(b,Infinity);assert.equal(b.children.length,1);
  f.dispose();assert.equal(s.children.length,1);
});
test('Measured roof surfaces preserve local heights, finite unit normals and valid vertex indices',()=>{
  let n=0;
  for(const [id,[,v,f]] of Object.entries(shapes)){
    const row=coast.roofs[id].slice();row.lod2=[v,f];
    const pos=[],index=[];
    assert.ok(addPlateauMesh(row,2,2,.5,pos,index,(x,y,z,nx,ny,nz)=>{
      pos.push(x,y,z);assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<.001);
    }));
    assert.ok(pos.every(Number.isFinite)&&index.every(i=>i>=0&&i<pos.length/3));
    n++;
  }
  assert.ok(n>=165);
});
