import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Scene,Vector3,Raycaster} from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};
const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hooks=registerHooks({resolve(id,context,next){
  return id==='three'?{url,shortCircuit:true}:next(id,context);
}});
const {navigationLights}=await import('../src/navigation-lights.js');
const {makeBoat}=await import('../src/boats.js');
hooks.deregister();
const rad=Math.PI/180;
const scene=new Scene(),update=navigationLights(scene);
const points=scene.getObjectByName('Vessel navigation lights');

function observe(spec,angle,heading,range,hull,eye=18){
  const b={id:'traffic',active:true,x:580,z:-300,heading:heading*rad,spec};
  const a=b.heading+angle*rad;
  const camera={position:new Vector3(b.x+range*Math.sin(a),eye,b.z-range*Math.cos(a))};
  if(hull){
    hull.position.set(b.x,0,b.z);hull.rotation.y=-b.heading;hull.updateMatrixWorld();
  }
  update({own:{},atPark:true,time:15,traffic:[b]},camera,new Map([[b.id,hull]]),'self',0,false,1);
  assert.equal(points.visible,true);
  const {position,lampColor,lampDepth}=points.geometry.attributes;
  return Array.from({length:points.geometry.drawRange.count},(_,i)=>{
    const tint=lampColor.getZ(i)>.5?'W':lampColor.getY(i)>.9?'G':'R';
    const pos=new Vector3().fromBufferAttribute(position,i);
    const distance=pos.distanceTo(camera.position);
    const depth=distance*lampDepth.getX(i);
    const local=pos.clone().sub(new Vector3(b.x,0,b.z)).applyAxisAngle(new Vector3(0,1,0),b.heading);
    return {tint,pos,local,distance,depth,from:camera.position};
  });
}

test('Night traffic sectors rotate with the bow, including the 360 degree seam, for every ship',()=>{
  for(const [id,spec] of Object.entries(ships))for(const heading of [0,97,359]){
    for(const angle of [-180,-112.51,-112.5,-90,-3,0,3,90,112.5,112.51,180]){
      const lights=observe(spec,angle,heading,350);
      const aft=Math.abs(angle)>112.5;
      const expected=aft?'W':(spec.length>=50?'WW':'W')+(angle===0?'RG':angle>0?'G':'R');
      assert.equal(lights.map(l=>l.tint).join(''),expected,id);
      for(const {tint,local,depth,distance} of lights){
        if(tint==='R')assert.ok(local.x<0,id);
        if(tint==='G')assert.ok(local.x>0,id);
        if(aft)assert.ok(local.z>spec.length*.49,id);
        assert.ok(distance>=depth&&distance-depth<=(tint==='W'?.351:.121),id);
      }
    }
  }
});

test('Container lamps have direct clear sightlines without pulling them through the cargo or hull',()=>{
  const hull=makeBoat('container',200,32);
  for(const range of [350,800,4000])for(const angle of [-180,-112.5,-90,-3,-2,-1,0,1,2,3,90,112.5,180]){
    const lights=observe(ships.container,angle,0,range,hull);
    for(const {pos,from,depth,tint} of lights){
      const ray=new Raycaster(from,pos.clone().sub(from).normalize(),.1,depth);
      assert.equal(ray.intersectObject(hull,true).length,0,[range,angle,tint].join('/'));
    }
  }
});
