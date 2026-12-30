import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,Matrix4,Vector3,PerspectiveCamera,Raycaster} from '../vendor/three.module.min.js';
import {bridgeLook} from '../src/bridge-camera.js';
import {setupBridgeInterior} from '../src/bridge-readout.js';
import ships from '../data/ships.json' with {type:'json'};
import {startWest} from '../src/western.js';
import {landingAt} from '../src/coastal-berth.js';
const resolver=registerHooks({resolve(id,context,next){
  return id==='three'?{shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href}:next(id,context);
}});
const {wheelhouse,showWheelhouse}=await import('../src/wheelhouse.js');
const {quayFittings,lineEnds}=await import('../src/quay-fittings.js');
const {handlingPhase}=await import('../src/line-handlers.js');
resolver.deregister();

test('Interior defaults off, survives reloads and works with storage blocked',()=>{
  const memory=new Map();
  const host={localStorage:{getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)}};
  const label={},notice={hidden:true};
  let refreshes=0;
  const button={querySelector:()=>label,setAttribute:(k,v)=>button[k]=v};
  let read;
  function load(storage=host){
    read=setupBridgeInterior(button,notice,()=>refreshes++,storage);
  }
  function check(enabled){
    assert.equal(button['aria-pressed'],String(enabled));
    assert.equal(label.textContent,enabled?'ON':'OFF');
    assert.equal(showWheelhouse(bridgeLook(),true,1,false,read()),enabled);
  }
  load();check(false);assert.equal(memory.size,0);
  button.onclick();check(true);load();check(true);
  button.onclick();check(false);load();check(false);assert.ok(notice.hidden);
  memory.set('uraga.bridge.interior','unknown');
  load();check(false);
  load({get localStorage(){throw Error('blocked');}});
  check(false);button.onclick();check(true);assert.equal(notice.hidden,false);
  assert.equal(refreshes,3);
});

test('Generic bridge is clear on each wing, both magnifications and outer view',()=>{
  assert.equal(showWheelhouse(bridgeLook(),true,1,false),false);
  assert.ok(showWheelhouse(bridgeLook(),true,1,false,true));
  for(const wing of [-1,1])assert.equal(showWheelhouse(bridgeLook(wing),true,1,false,true),false);
  for(const optics of [7,20])assert.equal(showWheelhouse(bridgeLook(),true,optics,false,true),false);
  assert.equal(showWheelhouse(bridgeLook(),false,1,false,true),false);
  assert.equal(showWheelhouse(bridgeLook(),true,1,true,true),false);
  for(const yaw of [-Math.PI,Math.PI/2])assert.equal(showWheelhouse({...bridgeLook(),yaw},true,1,false,true),false);
});

test('Bridge keeps centre rays open on phone and desktop without changing eye, FOV, helm or engine',()=>{
  const scene=new Scene(),room=wheelhouse(scene);
  const b=Object.freeze({x:121,z:-42,heading:0,rudder:10,throttle:.45});
  const targets=[{x:110,z:-5100,active:true},{x:130,z:-6010,active:true},{x:0,z:0,active:false}];
  const anchor=new Vector3(13,14,650);
  for(const aspect of [.63,1.6,2.05])for(const expanded of [true,false]){
    const camera=new PerspectiveCamera(55,aspect,.075,32000);
    camera.position.copy(anchor);camera.rotation.set(-.17,.8,.013,'YXZ');
    camera.updateMatrixWorld();const q=camera.quaternion.clone();
    room.update(camera,bridgeLook(),b,targets,.65,expanded,0);
    scene.updateMatrixWorld(true);
    assert.equal(camera.fov,55);assert.ok(camera.position.equals(anchor)&&camera.quaternion.equals(q));
    for(const x of [-.20,0,.20]){
      const ray=new Raycaster();ray.setFromCamera({x,y:0},camera);
      assert.equal(ray.intersectObject(room.cabin,true).length,0);
    }
    assert.ok(room.cabin.getObjectByName('海図台'));
    assert.equal(room.cabin.getObjectByName('レーダー').children[0].count,1);
    assert.ok(room.cabin.getObjectByName('操舵輪').rotation.z<0);
    assert.ok(room.cabin.getObjectByName('テレグラフ').rotation.x<0);
  }
});

test('Two pairs handle the moorings on the simulation clock, reach the bollards and let go',()=>{
  const sim=startWest(ships,'chiba','coastal499','archive',127);
  const scene=new Scene(),fittings=quayFittings(scene);
  sim.berthFace=landingAt(sim);
  assert.ok(sim.berthFace.parallel&&sim.berthFace.gap<10);
  fittings.update(sim);
  const crew=scene.getObjectByName('係留作業員・船上と岸上');
  assert.ok(crew.visible&&crew.children.length===2);
  assert.ok(crew.children.every(mesh=>mesh.count>0&&mesh.count<=mesh.instanceMatrix.count));
  assert.equal(scene.getObjectByName('船首索・船尾索'),undefined);
  const {side,edge}=sim.berthFace;
  sim.mooring={side,edge};sim.tieSince=10;
  const clock=t=>{sim.time=t;fittings.update(sim,0,1);scene.updateMatrixWorld(true);};
  clock(11.5);
  const line=scene.getObjectByName('船首索・船尾索');
  const end=i=>{
    const m=new Matrix4();line.getMatrixAt(i*12+11,m);
    return new Vector3(0,.5,0).applyMatrix4(m).applyMatrix4(line.matrixWorld);
  };
  const points=lineEnds(sim.own,sim.mooring,0).map(pair=>new Vector3().copy(pair.shore));
  assert.ok(end(0).distanceTo(points[0])>3);
  clock(12.6);
  assert.ok(handlingPhase(sim,0).send>handlingPhase(sim,1).send);
  const frame=Array.from(crew.children[0].instanceMatrix.array),mid=end(0);
  clock(12.6);
  assert.deepEqual(Array.from(crew.children[0].instanceMatrix.array),frame);
  assert.ok(end(0).equals(mid));
  clock(13.8);
  assert.ok(handlingPhase(sim,0).receive>.99);
  assert.ok(end(0).y>points[0].y);
  assert.ok(frame.some((v,i)=>Math.abs(crew.children[0].instanceMatrix.array[i]-v)>.1));
  clock(17);
  for(const i of [0,1])assert.ok(end(i).distanceTo(points[i])<.011);
  sim.mooring=null;sim.berthFace=null;clock(18);
  assert.ok(!crew.visible&&!line.visible);
  fittings.dispose();assert.equal(scene.children.length,0);
});
