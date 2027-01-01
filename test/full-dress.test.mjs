import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as T from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import visit from '../data/visit-fleet.json' with {type:'json'};
import {drawDress,dressPhase,dressKind,foreFlags,aftFlags,measureDress,hangFlags,lampRuns,spaceLights} from '../src/full-dress.js';

function load(id){
  const bytes=readFileSync(new URL('../assets/'+id+'.glb',import.meta.url));
  const end=20+bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,end));
  const hulls=new Map();
  for(const node of doc.nodes){
    if(node.mesh==null)continue;
    const a=doc.accessors[doc.meshes[node.mesh].primitives[0].attributes.POSITION];
    const buf=doc.bufferViews[a.bufferView];
    const verts=new Float32Array(bytes.buffer,bytes.byteOffset+end+8+(buf.byteOffset||0)+(a.byteOffset||0),a.count*3);
    const shape=new T.BufferGeometry();shape.setAttribute('position',new T.BufferAttribute(verts,3));
    hulls.set(node.name,new T.Mesh(shape));
  }
  return hulls;
}
test('Full dress is opt-in and holiday flags and evening lamps are independent',()=>{
  const phase=(scene,date,time='08:00',day=1)=>dressPhase(scene,Date.parse('2027-'+date+'T'+time+':00+09:00'),day);
  for(const date of ['02-11','02-23','05-03','07-19','11-01','11-03']){
    assert.equal(phase('off',date),'off');
    assert.equal(phase('holiday',date,'07:59'),'off');
    assert.equal(phase('holiday',date),'flags');
    assert.equal(phase('holiday',date,'19:00',0),'off');
  }
  assert.equal(phase('holiday','07-18'),'off');
  assert.equal(phase('review','01-01','19:00',0),'lamps');
  assert.equal(phase('welcome','01-01'),'flags');
  assert.equal(phase('welcome','01-01','19:00',0),'off');
  assert.equal(dressKind(ships.escort150,false),null);
  assert.equal(dressKind(ships.usCarrier),null);
  assert.equal(dressKind(ships.container),'civil');
  assert.equal(dressKind({id:'visitor14',length:30},true,true),'support');
});
test('Visitor GLBs anchor wires to mesh peaks, with separate masthead flags & nominal 1 m lamps',()=>{
  const hulls=load('harbor/visit-fleet');
  for(const spec of visit){
    const kind=dressKind(spec,true,true);
    if(!kind){assert.equal(spec.id,'visitor07');continue;}
    const hull=hulls.get(spec.id),plan=measureDress(T,hull,spec);
    assert.ok(plan,spec.id);
    const flags=hangFlags(plan,kind);
    assert.deepEqual(flags.slice(0,57).map(f=>f.code),[...foreFlags,...aftFlags]);
    assert.equal(flags.length,57+plan.masts.length);
    assert.equal(flags.at(-1).code,kind==='support'?'national':'ensign');
    assert.ok(flags.every(f=>f.a[1]>0&&f.b[1]>0&&f.fly>0));
    assert.ok(flags[0].a[2]>flags[21].b[2]);
    assert.ok(flags[22].a[2]<flags[56].b[2]);
    const rows=lampRuns(plan,spec).map(spaceLights);
    assert.ok(rows.flat().length>spec.length*2.5);
    for(const line of rows)for(let i=1;i<line.length;i++){
      assert.ok(Math.hypot(...line[i].map((v,k)=>v-line[i-1][k]))<1.51);
    }
  }
});
test('Animated fabric stays pinned. Day, night and off reuse one rig and never mutate hull vertices',()=>{
  const prior=globalThis.document;
  try{
    const ctx=new Proxy({},{get:()=>()=>{}});
    globalThis.document={createElement:()=>({getContext:()=>ctx})};
    const hull=load('fleet/escort150').get('escort150');
    const body=new T.Group();body.add(hull);
    const original=hull.geometry.attributes.position.array.slice();
    drawDress(T,body,ships.escort150,'navy','flags',10);
    const g=body.getObjectByName('fullDress');
    const pos=g.getObjectByName('signalCloth').geometry.attributes.position;
    const before=pos.array.slice();
    drawDress(T,body,ships.escort150,'navy','flags',11);
    assert.notDeepEqual(before,pos.array);
    for(let i=0;i<pos.count;i+=12)assert.deepEqual(pos.array.slice(i*3,i*3+6),before.slice(i*3,i*3+6));
    drawDress(T,body,ships.escort150,'navy','lamps',11);
    assert.equal(g.getObjectByName('dressFlags').visible,false);
    assert.ok(g.getObjectByName('Contour lamps').geometry.drawRange.count>450);
    drawDress(T,body,ships.escort150,'navy','off',11);
    assert.equal(g.visible,false);
    assert.deepEqual(hull.geometry.attributes.position.array,original);
    assert.equal(body.children.length,2);
  }finally{globalThis.document=prior;}
});
test('Civilian GLB uses an alternate hoist without masthead ensigns or company flags',()=>{
  const hull=[...load('fleet/cargo').values()][0];
  const plan=measureDress(T,hull,ships.container);
  const flags=hangFlags(plan,dressKind(ships.container));
  assert.equal(flags.length,36);
  assert.ok(flags.every(f=>/^(?:n[0-9]|[A-Z])$/.test(f.code)&&!f.top));
});
