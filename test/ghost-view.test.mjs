import assert from 'node:assert/strict';
import test from 'node:test';
import {registerHooks} from 'node:module';
import * as T from '../vendor/three.module.min.js';
import {ghostView,ghostShape} from '../src/ghost-view.js';
import {offset} from '../src/north-voyage.js';
const hook=registerHooks({resolve(id,ctx,next){
  if(id==='three')return {shortCircuit:true,url:new URL('../vendor/three.module.min.js',import.meta.url).href};
  return next(id,ctx);
}});
const {makeBoat}=await import('../src/boats.js');hook.deregister();
const c={clientWidth:900,clientHeight:600},r={left:3,top:31};
function fixture(local=true){
  const cam=new T.PerspectiveCamera(45,1.5,.3,30000);
  const scene=new T.Scene();
  const buttons=new Set(),layer={append(el){buttons.add(el)}};
  globalThis.document={createElement(){return {style:{},dataset:{},addEventListener(k,f){this[k]=f},setAttribute(k,v){this[k]=v},remove(){buttons.delete(this)}}}};
  cam.position.set(90,48,270);cam.lookAt(0,7.3,0);
  const v=ghostView(T,scene,makeBoat,{},layer,local?null:offset);
  const s={ghosts:[],lon:141,lat:38,solidifyGhost(id){this.solid=id;}};
  const g={label:'一般貨物船',id:'redacted',model:'generalCargo',length:100,beam:16,rate:2000,x:0,z:0,heading:0,lon:141,lat:38};
  const draw=fleet=>v.draw(s,cam,c,fleet,2,local,9000);
  return {g,s,scene,cam,v,buttons,draw};
}
test('solidification from a projected hull and from a label, with no state added to the local ship or label',()=>{
  const {g,s,cam,scene,v,buttons,draw}=fixture();
  draw();assert.equal(scene.children.length,0);
  s.ghosts=[g];draw();
  const boat=scene.children[0],label=[...buttons][0];
  assert.equal(label.textContent,'一般貨物船  ×2000');assert.equal(label.hidden,false);
  assert.equal(boat.children[0].material.opacity,.36);
  const p=new T.Vector3(0,7.3,0).project(cam);
  const tap=()=>v.pick((p.x+1)*450+r.left,(1-p.y)*300+r.top,r);
  assert(!v.pick(30,40,r));assert(tap());assert.equal(s.solid,g.id);
  s.solid=null;label.click({stopPropagation(){}});assert.equal(s.solid,g.id);
  g.solid=true;draw();assert(!tap());assert.equal(boat.children[0].material.opacity,1);
  assert.equal(makeBoat(g.model,100,16).children[0].material.opacity,1);
  s.ghosts=[];draw();assert.equal(buttons.size,0);assert.equal(scene.children.length,0);
  v.dispose();
});
test('Offshore coordinates and heading use metres and degrees, exclude domestic military models and reject external paths',()=>{
  const {g,s,scene,v,buttons,draw}=fixture(false);
  g.heading=90;g.lon+=.0003;
  const extra=['escort','usCarrier','mikasa','//outside/ship','__proto__'].map(model=>({...g,model,id:model}));
  s.ghosts=[g,...extra];
  let models=[];
  draw({geometryFor(k){models.push(k)}});
  assert.deepEqual(models,['generalCargo']);
  assert.equal(scene.children.length,1);
  const b=scene.children[0];
  assert(Math.abs(b.rotation.y+Math.PI/2)<1e-8);assert(b.position.x>25&&b.position.x<28);
  g.lon=137;draw();
  assert.equal(buttons.size,0);assert.equal(scene.children.length,0);
  assert.equal(ghostShape('escort',true),'escort');assert(!ghostShape('escort',false));v.dispose();
});
