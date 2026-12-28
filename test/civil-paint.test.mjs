import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Color,Scene,ShaderLib} from '../vendor/three.module.min.js';

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hook=registerHooks({resolve(id,context,next){
  return id==='three'?{url,shortCircuit:true}:next(id,context);
}});
const {makeBoat}=await import('../src/boats.js');
const {navigationLights}=await import('../src/navigation-lights.js');
hook.deregister();

function compile(material){
  const {vertexShader,fragmentShader}=ShaderLib.phong;
  const shader={vertexShader,fragmentShader,uniforms:{}};
  material.onBeforeCompile(shader);
  return shader;
}

test('ferry paint has daylight headroom without bleaching the dark windows or stripes',()=>{
  for(const [kind,stripe] of [['ferry144',0x126260],['ferry224',0x24415c]]){
    const {geometry,material}=makeBoat(kind).children[0];
    assert.ok(material.shininess<=10);
    assert.ok(Math.max(...material.specular.toArray())<.01);
    const palette=new Set(),v=geometry.attributes.color;
    let white=0;
    const c=new Color();
    for(let i=0;i<v.count;i++){
      c.fromBufferAttribute(v,i);
      white=Math.max(white,Math.min(c.r,c.g,c.b));
      palette.add(c.getHex());
    }
    assert.ok(white>.44&&white<.52);
    assert.ok(palette.has(0x234253)&&palette.has(stripe));
    assert.equal(geometry,makeBoat(kind).children[0].geometry);
    const shader=compile(material);
    assert.match(shader.vertexShader,/plate=position/);
    assert.match(shader.fragmentShader,/reflectedLight\.directSpecular\/=/);
  }
});

test('civilian LODs share low-glare paint independently of escort finishes',()=>{
  const paint=makeBoat('ferry144').children[0].material;
  for(const kind of ['ferry224','ferry','passenger','shirahama','jetfoil','tug','cargo','cargoFar',
    'container364','container364Far','bulk190','vehicleCarrier','tanker','lng','liner1912','pleasure',
    'traffic-container','traffic-ferry','traffic-bulk','traffic-vehicle']){
    assert.equal(makeBoat(kind).children[0].material,paint,kind);
  }
  const other=makeBoat('escort').children[0].material;
  assert.notEqual(other,paint);
  assert.notEqual(other.customProgramCacheKey(),paint.customProgramCacheKey());
  assert.doesNotMatch(compile(other).fragmentShader,/reflectedLight\.directSpecular\/=/);
});

test('anchored ferry keeps its soft highlights and independent night lighting',()=>{
  const scene=new Scene(),lights=navigationLights(scene),hull=makeBoat('ferry144');
  const ship={spec:{length:144,beam:23,appearance:'ferry144'},x:0,z:0,heading:0,navStatus:1};
  const paint=hull.children[0].material;
  const update=()=>lights({own:ship,traffic:[]},{position:{x:0,z:250}},new Map([['own',hull]]),'own',0,false,1);
  update();
  const anchored=hull.children[0].material;
  assert.notEqual(anchored.customProgramCacheKey(),paint.customProgramCacheKey());
  const shader=compile(anchored);
  assert.equal(shader.uniforms.deckLevel.value,1);
  assert.match(shader.fragmentShader,/reflectedLight\.directSpecular\/=/);
  assert.equal(scene.getObjectByName('Vessel navigation lights').geometry.drawRange.count,2);
  ship.navStatus=0;
  update();
  assert.equal(hull.children[0].material,paint);
});
