import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Color,Scene,ShaderLib,MeshPhongMaterial} from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
import {vesselKinds} from '../src/vessel-kind.js';
import {finishHull,portPaint,matteEnamel,hullEnamel} from '../src/paint.js';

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
    assert.ok(white>.74&&white<.90,kind+' retains white paint with headroom');
    assert.ok(palette.has(0x234253)&&palette.has(stripe));
    assert.equal(geometry,makeBoat(kind).children[0].geometry);
    const shader=compile(material);
    assert.match(shader.vertexShader,/plate=position/);
    assert.match(shader.fragmentShader,/reflectedLight\.directSpecular \*=/);
    assert.match(shader.vertexShader,/dot\(transformedNormal,vViewPosition\)/);
  }
});

function checkFinish(boat,name){
  let count=0;
  boat.traverse(part=>{
    if(!part.isMesh)return;
    count++;
    const {material,geometry}=part;
    assert.ok(material.userData.matteEnamel,name);
    assert.ok(material.userData.hullEnamel,name);
    assert.equal(material.reflectivity,0,name);
    assert.ok(Math.max(...material.specular.toArray())<.005,name);
    const shader=compile(material);
    assert.match(shader.fragmentShader,/hemisphereLights\[0\]\.skyColor/);
    assert.match(shader.fragmentShader,/reflectedLight\.directDiffuse \*= finishGain/);
    assert.match(shader.fragmentShader,/reflectedLight\.directSpecular \*=/);
    const v=geometry.attributes.color;
    let peak=0;
    for(let i=0;i<v.count;i++)peak=Math.max(peak,Math.min(v.getX(i),v.getY(i),v.getZ(i)));
    assert.ok(peak>0&&peak<.90,name+' peak '+peak);
  });
  assert.ok(count>0,name);
}
test('all own-ship paints, including separate historic and carrier meshes, are low-glare',()=>{
  for(const [name,s] of Object.entries(ships))
    checkFinish(makeBoat(s.appearance??s.model,s.length,s.beam,s.variant),name);
});
test('traffic, patrol boats and low-detail silhouettes use the same finish',()=>{
  for(const kind of ['passenger','shirahama','tug','cargoFar','container364Far','vehicleCarrier',
    'generalCargo','utility','patrol','patrolSmall','fishing','traffic-bulk','traffic-vehicle',
    ...vesselKinds.map(k=>'traffic-'+k)])checkFinish(makeBoat(kind),kind);
});
test('paint rolloff preserves hue, dark glass and saturated safety colours',()=>{
  const array=new Float32Array([.8,.6,.4, .04,.06,.08, 1,.05,.01]);
  const original=array.slice();
  finishHull({attributes:{color:{array}}});
  assert.ok(array[0]<original[0]);
  assert.ok(Math.abs(array[0]/array[1]-4/3)<1e-6);
  assert.ok(Math.abs(array[0]/array[2]-2)<1e-6);
  assert.deepEqual(array.slice(3),original.slice(3));
  assert.equal(portPaint(new Color(0xda4c2e)).getHex(),0xda4c2e);
  assert.ok(portPaint(new Color(0xffffff)).r<.6);
});

test('white topsides keep diffuse colour independently of reflection and shore materials',()=>{
  const array=new Float32Array([1,1,1, .35,.39,.55]);
  finishHull({attributes:{color:{array}}});
  assert.ok(array[0]>.86&&array[0]<.90);
  assert.equal(array[0],array[1]);assert.equal(array[1],array[2]);
  assert.deepEqual(array.slice(3),new Float32Array([.35,.39,.55]));
  const ship=hullEnamel(new MeshPhongMaterial()),pier=matteEnamel(new MeshPhongMaterial());
  assert.notEqual(ship.customProgramCacheKey(),pier.customProgramCacheKey());
  assert.equal(ship.reflectivity,0);
  assert.deepEqual(ship.specular.toArray(),pier.specular.toArray());
  assert.match(compile(ship).fragmentShader,/finishPeak/);
  assert.doesNotMatch(compile(pier).fragmentShader,/finishPeak/);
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
  assert.match(shader.fragmentShader,/reflectedLight\.directSpecular \*=/);
  assert.equal(scene.getObjectByName('Vessel navigation lights').geometry.drawRange.count,2);
  ship.navStatus=0;
  update();
  assert.equal(hull.children[0].material,paint);
});
