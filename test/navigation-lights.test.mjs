import test from 'node:test';
import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import {Group,Scene,Vector3,Raycaster} from '../vendor/three.module.min.js';
import ships from '../data/ships.json' with {type:'json'};

const url=new URL('../vendor/three.module.min.js',import.meta.url).href;
const hooks=registerHooks({resolve(id,context,next){
  return id==='three'?{url,shortCircuit:true}:next(id,context);
}});
const {navigationAspect,navigationLights}=await import('../src/navigation-lights.js');
const {makeBoat}=await import('../src/boats.js');
hooks.deregister();

const rad=Math.PI/180;
const scene=new Scene(),update=navigationLights(scene);
const points=scene.getObjectByName('Vessel navigation lights');
function frame({angle=0,range=350,spec=ships.container,ship={},target=false,day=0,
                hull=new Group(),mooring=null}={}){
  const b={id:'ship',x:0,z:0,active:true,heading:0,spec,...ship};
  hull.rotation.y=-b.heading;
  const sim={own:b,atPark:target,traffic:target?[b]:[],mooring,time:45};
  const az=b.heading+angle*rad;
  const camera={position:new Vector3(range*Math.sin(az),18,-range*Math.cos(az))};
  update(sim,camera,new Map([[b.id,hull]]),b.id,day,false,1);
  const {position,lampColor,lampStrength,lampDepth}=points.geometry.attributes;
  const lights=Array.from({length:points.visible?points.geometry.drawRange.count:0},(_,i)=>{
    const [r,g,b]=new Vector3().fromBufferAttribute(lampColor,i).toArray();
    return {color:b>.5?'W':g>.95?'G':g>.4?'Y':'R',
      pos:new Vector3().fromBufferAttribute(position,i),
      level:lampStrength.getX(i),depth:lampDepth.getX(i)};
  });
  return {lights,camera,colors:lights.map(l=>l.color).join(''),
    count:code=>scene.getObjectByName('Day shape '+code)?.count??0};
}

test('school ships use their GLB wing housings and switch signal plans when the engine assists',()=>{
  for(const [id,x,y,z] of [
    ['cadetGinga',8.71,13.27,-19.25],['cadetSeiun',8.71,13.27,-18.38],
    ['cadetNippon',5.35,7.44,22.13],['cadetKaiwo',5.7,7.44,22.13]
  ]){
    const spec=ships[id],hull=makeBoat(id,spec.length,spec.beam);
    const show=(rig,day=0)=>frame({spec,hull,ship:{rig},day});
    const steam=show({mode:'steam',canvas:0});
    assert.equal(steam.colors,'WWRG',id);
    for(const [index,sign] of [[2,-1],[3,1]]){
      assert.ok(steam.lights[index].pos.distanceTo(new Vector3(sign*x,y,z))<.001,id);
    }
    if(!spec.squareRig)continue;
    const sail={mode:'sail',canvas:1};
    assert.equal(show(sail).colors,'RG');
    assert.equal(frame({angle:180,spec,hull,ship:{rig:sail}}).colors,'W');
    for(const rig of [{...sail,assist:true},{mode:'mix',canvas:.5}]){
      assert.equal(show(rig).colors,'WWRG');
      assert.equal(show(rig,1).count('V'),1);
    }
    assert.equal(show({mode:'steam',canvas:0},1).count('V'),0);
    assert.equal(show(sail,1).count('V'),0);
  }
});

test('sidelight overlap is symmetric across the bow, with a hard aft limit',()=>{
  for(const turn of [-360,0,360])for(const sign of [-1,1]){
    for(const degrees of [0,1,1.5,2,2.5,3,5,90,112.5,112.51,180]){
      const a=navigationAspect((turn+degrees*sign)*rad);
      const [near,far]=sign===1?[a.greenLevel,a.redLevel]:[a.redLevel,a.greenLevel];
      assert.equal(near,degrees<=112.5?1:0);
      if(degrees<=1)assert.equal(far,1);
      else if(degrees>=3)assert.equal(far,0);
      else if(degrees===2)assert.ok(Math.abs(far-.5)<1e-10);
      else assert.ok(degrees<2?far>.5&&far<1:far<.5&&far>0);
      assert.equal(a.stern,degrees>112.5);
      assert.equal(a.mast,!a.stern);
    }
  }
});

test('head-on sight rays clear the container stacks and side lights keep their projected mounting points',()=>{
  const hull=makeBoat('container',200,32);
  for(const angle of [0,1,-1,2,-2,3,-3,5,-5]){
    const {camera,lights,colors}=frame({angle,hull,target:true});
    assert.equal(colors,angle<=-3?'WWR':angle>=3?'WWG':'WWRG');
    for(const {color,pos,level,depth} of lights.slice(2)){
      assert.equal(Math.sign(pos.x),color==='R'?-1:1);
      assert.ok(depth>0&&depth<=1);
      const eye=camera.position;
      const ray=new Raycaster(eye,pos.clone().sub(eye).normalize(),.1,eye.distanceTo(pos)*depth);
      assert.equal(ray.intersectObject(hull,true).length,0,angle+' '+color);
      const far=angle*(color==='R'?1:-1)>1;
      assert.ok(Math.abs(level/(1-.24*350/5556)-(far?.5:1))<1e-6);
    }
  }
  assert.equal(frame({angle:-5,ship:{heading:.1}}).colors,'WWR');
  assert.equal(frame({angle:5,ship:{heading:359*rad}}).colors,'WWG');
  assert.equal(frame({range:5555}).colors,'WWRG');
  assert.equal(frame({range:5557}).colors,'WW');
  assert.equal(frame({range:11113}).colors,'');
});

test('every domestic power-ship template shows centreline mastheads, sidelights and the correct stern sector',()=>{
  for(const [key,spec] of Object.entries(ships)){
    const {lights,colors}=frame({spec});
    assert.equal(colors,spec.length>=50?'WWRG':'WRG',key);
    assert.equal(lights[0].pos.x,0);
    if(spec.length>=50){
      const [front,rear]=lights.map(l=>l.pos);
      assert.equal(rear.x,0);
      assert.ok(front.z<=-spec.length/4+.001,key);
      assert.ok(rear.z-front.z>=Math.min(100,spec.length/2)-.001,key);
      assert.ok(rear.y-front.y>=4.5,key);
    }
    assert.equal(frame({spec,angle:180}).colors,'W',key);
    assert.equal(frame({spec,ship:{navStatus:1}}).colors,spec.length>=50?'WW':'W',key);
    assert.equal(frame({spec,day:1,ship:{navStatus:1}}).count('B'),1,key);
  }
  assert.equal(frame({mooring:{work:{start:1}}}).colors,'');
  assert.equal(frame({mooring:{work:{start:1,release:44}}}).colors,'WWRG');
});

test('towing, special status and sailing plans reach the actual night and day drawing batches',()=>{
  const tug={length:30,beam:11,model:'tug'},sloop={length:15,beam:4,model:'oceanYacht'};
  for(const [ship,spec,bow,stern,shapes] of [
    [{navStatus:11,towLengthM:200},tug,'WWRG','WY',''],
    [{navStatus:11,towLengthM:201},tug,'WWWRG','WY','D'],
    [{navStatus:12},tug,'WWRG','W',''],
    [{towed:true,towLengthM:201},ships.container,'RG','W','D'],
    [{navStatus:2},ships.container,'RR','RR','BB'],
    [{navStatus:2,speed:3},ships.container,'RRRG','RRW','BB'],
    [{navStatus:3},ships.container,'RWR','RWR','BDB'],
    [{navStatus:3,speed:3},ships.container,'RWRWWRG','RWRW','BDB'],
    [{navStatus:4},ships.container,'RRRWWRG','RRRW','C'],
    [{navStatus:5},ships.container,'','',''],
    [{navStatus:7},{model:'fishing',length:24,beam:6},'RW','RW','H'],
    [{navStatus:7,speed:2},{model:'fishing',length:50,beam:10,fishingMethod:'trawl'},'GWWRG','GWW','H'],
    [{navStatus:8},sloop,'RG','W',''],
    [{underSail:true},sloop,'RG','W',''],
    [{motorSailing:true},sloop,'WRG','W','V']
  ]){
    const {lights,colors}=frame({ship,spec});
    assert.equal(colors,bow);
    if(bow==='GWWRG')assert.ok(lights[2].pos.y>lights[0].pos.y&&lights[2].pos.z>lights[0].pos.z);
    const aft=frame({ship,spec,angle:180});
    assert.equal(aft.colors,stern);
    if(stern==='WY')assert.ok(aft.lights[1].pos.y>aft.lights[0].pos.y);
    const d=frame({ship,spec,day:1});
    assert.equal(d.colors,'');
    for(const k of 'BDCHV')assert.equal(d.count(k),[...shapes].filter(s=>s===k).length);
  }
});
