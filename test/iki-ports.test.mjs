import {test} from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Group,Scene,Matrix4,Vector3} from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {nearbyQuays} from '../src/coastal-berth.js';
import {ikiAids,ikiPorts} from '../src/iki-ports.js';
import {voyageProjection} from '../src/offshore.js';
import {aidSources} from '../src/aid-sources.js';
import {signalAt} from '../src/mark-signals.js';
import {aidCard} from '../src/light-chart.js';
import {coasterLayouts} from '../src/coaster499.js';

const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {ikiScenery}=await import('../src/iki-scenery.js');
const {quayFittings,lineEnds,rollerDemand,fenderLayout}=await import('../src/quay-fittings.js');
hook.deregister();

const {local}=voyageProjection('ikiTsushima');
function alongside(sim,key){
  const {a,b}=ikiPorts[key],p=local(...a),q=local(...b);
  const heading=Math.atan2(q.x-p.x,p.z-q.z);
  Object.assign(sim.own,{x:(p.x+q.x)*.5-10*Math.cos(heading),z:(p.z+q.z)*.5-10*Math.sin(heading),heading});
  return nearbyQuays(sim).find(e=>e.key===key);
}

test('Iki · all four quays face water, concrete matches the visible starboard berth and lamps come on at night',()=>{
  const sim=startWest(ships,'ikiTsushima'),root=new Group(),scenery=ikiScenery(root);
  const origin=new Vector3(),matrix=new Matrix4();
  scenery.update({x:0,z:0},1);
  assert.ok(root.children.every(g=>!g.visible&&!g.children.length));
  for(const key of Object.keys(ikiPorts)){
    const e=alongside(sim,key),x=(e.u+e.x)*.5,z=(e.v+e.z)*.5;
    assert.ok(sim.coast.inland(x-e.nx*7,z-e.nz*7),key+' inland');
    assert.ok(!sim.coast.inland(x+e.nx*7,z+e.nz*7),key+' water');
    scenery.update(sim.own,1);
    const g=root.getObjectByName(ikiPorts[key].name);
    assert.equal(g.visible,true);
    assert.equal(g.children.length,4);
    assert.ok(g.children[0].count>100);
    assert.ok(g.children[1].count>=2);
    assert.equal(g.children[2].visible,true);
    assert.equal(g.children[3].material.uniforms.night.value,1);
    g.children[0].getMatrixAt(0,matrix);
    origin.set(0,.5,-.5).applyMatrix4(matrix);
    g.localToWorld(origin);
    assert.ok(origin.distanceTo(new Vector3(x,e.height,z))<.01);
    scenery.update(sim.own,0);
    assert.equal(g.children[2].visible,false);
  }
  scenery.dispose();
  assert.equal(root.children.length,0);
});

test('Iki · two working lines reach the centre of their shore posts at varying tide and disappear at cast-off',()=>{
  const sim=startWest(ships,'ikiTsushima'),scene=new Scene(),detail=quayFittings(scene);
  for(const key of ['hakata','gonoura','izuhara']){
    const edge=alongside(sim,key);
    detail.update(sim,0,1);
    assert.ok(scene.getObjectByName('防舷材・係船柱').children[1].count>0);
    sim.mooring={edge,side:1};
    for(const offset of [-1.2,1.8]){
      detail.update(sim,offset,0);
      const lines=lineEnds(sim.own,sim.mooring,offset);
      assert.notEqual(lines[0].post,lines[1].post);
      const posts=scene.getObjectByName('防舷材・係船柱').children[1];
      const rope=scene.getObjectByName('船首索・船尾索');
      assert.ok(rope.visible&&rope.count===24);
      for(const {ship,shore} of lines){
        assert.equal(ship.y,8.55);
        assert.ok(Math.abs(shore.y-(3.42-offset))<.001);
        let d=Infinity;
        for(let i=0;i<posts.count;i+=2){
          const m=new Matrix4();posts.getMatrixAt(i,m);
          const pt=posts.localToWorld(new Vector3().setFromMatrixPosition(m));
          d=Math.min(d,Math.hypot(shore.x-pt.x,shore.z-pt.z));
        }
        assert.ok(d<.002,key+' bollard');
      }
    }
    sim.mooring=null;detail.update(sim,0,1);
    assert.equal(scene.getObjectByName('船首索・船尾索').visible,false);
  }
  detail.dispose();assert.equal(scene.children.length,0);
});

test('Iki · all lights have sources and all four approaches have a named aid',()=>{
  assert.equal(ikiAids.length,new Set(ikiAids.map(a=>a.source)).size);
  for(const a of ikiAids){
    assert.ok(aidSources(a).links.length);
    assert.equal(signalAt(a.light,a.light.period+.1),a.light.tint);
    if(a.light.tint==='green')assert.match(aidCard(a).rows[0][1],/緑光/);
    if(a.character==='Fl(2)')assert.equal(signalAt(a.light,2.1),a.light.tint);
  }
  for(const p of Object.values(ikiPorts)){
    const {x,z}=local(...p.a);
    assert.ok(ikiAids.some(a=>{
      const q=local(a.lon,a.lat);
      return Math.hypot(x-q.x,z-q.z)<1800;
    }),p.name);
  }
});

test('line ends stay attached to the four 499 GT bitt layouts under heave, pitch and roll',()=>{
  const sim=startWest(ships,'ikiTsushima'),edge=alongside(sim,'hakata'),body=new Group();
  body.position.set(sim.own.x,.34,sim.own.z);
  body.rotation.set(-.015,-sim.own.heading,.11,'YXZ');
  for(const [key,{length:L,beam,deck}] of Object.entries(coasterLayouts)){
    sim.own.spec=ships[key];
    for(const side of [-1,1]){
      const ends=lineEnds(sim.own,{edge,side},.3,body);
      for(let i=0;i<ends.length;i++){
        const p=body.worldToLocal(ends[i].ship);
        assert.ok(Math.abs(p.x-side*(beam/2-.57))<1e-6);
        assert.ok(p.y>deck+.15&&p.y<deck+.58);
        assert.ok(Math.abs(p.z-(i===0?-.3*L-.35:.318*L+.35))<1e-6);
      }
    }
  }
});

test('fixed fender geometry varies by quay and interval follows the ship length with 5–20 m targets',()=>{
  for(const [u,shape] of [[65,'cylinder'],[145,'V'],[260,'cell']]){
    for(const L of [63,75,121,290]){
      const {form,spacing}=fenderLayout({x:0,z:0,u,v:0},L);
      assert.equal(form,shape);assert.ok(spacing>=5&&spacing<=Math.min(20,L*.2));
    }
  }
});

test('floating fenders extend as the hull approaches and consider tide and tugs',()=>{
  const sim=startWest(ships,'ikiTsushima'),scene=new Scene(),detail=quayFittings(scene);
  const e=alongside(sim,'gonoura'),x=sim.own.x,z=sim.own.z;
  const small={spec:ships.coastal499};
  assert.equal(rollerDemand(small,0),0);
  assert.equal(rollerDemand(small,-2),1);
  assert.equal(rollerDemand(small,0,{boats:[{}]}),1);
  sim.own.spec=ships.cape??{...ships.cargoFerry121,length:200};
  function size(distance){
    sim.own.x=x+distance*e.nx;sim.own.z=z+distance*e.nz;
    detail.update(sim,0,1);
    const mesh=scene.getObjectByName('浮遊防舷材').children[0];
    let max=0;
    for(let i=0;i<mesh.count;i+=3){
      const mat=new Matrix4();mesh.getMatrixAt(i,mat);
      max=Math.max(max,new Vector3().setFromMatrixScale(mat).y);
    }
    return max;
  }
  const far=size(240),mid=size(90),near=size(0);
  assert.ok(far<.01&&mid>far&&near>mid&&near>4);
  detail.dispose();
});
