import {shadeCrown} from './tree-crowns.js';
import {portForm} from './pier-parts.js';
import * as T from '../vendor/three.module.min.js';
// Tokyo Bay scenery. Shared world frame (metres, +z south), independent of
// the chart, traffic, route choices and the collision shoreline.
import {Group,InstancedMesh,Matrix4,Color,MeshLambertMaterial} from '../vendor/three.module.min.js';
import {createAriakeHalls,inAriakeHalls} from './ariake-halls.js';
import {createAriakeRail} from './ariake-rail.js';
import {createAriakeQuays} from './ariake-quays.js';
import {eastEdge,parkedCars} from './ariake-yard.js';
import {canopyShape} from './ariake-trees.js';

export function hasAriakeModel(x,z){
  if(x<1800||x>4800||z> -40400||z< -42800)return false;
  return inAriakeHalls(x,z) ||
    (x>3840&&x<3895&&z> -42169&&z< -42091);
}

// Forecourt dimensions follow the axes of the reclaimed land and measured roofs.
// The paving, low hedges, street furniture and road markings are illustrative.
function forecourt(halls){
  const slabs=[],gray=0x636c74,curb=0xb2ae9f,ivory=0xe1ded0;
  function block(x,y,z,w,h,d,col){
    const m=new Matrix4().makeScale(w,h,d);
    slabs.push([m.setPosition(x,y-halls.position.y,z),col]);
  }
  // Keep raised foundations within the halls. A full-width slab here would
  // cover the public road and hide the service lanes drawn on the terrain.
  block(0,2.32,0,97,1.74,99,0xa4a498);
  block(9,2.32,145,194,1.74,154,0xb4afa6);
  block(-52,2.31,335,89,1.72,194,0x90989e);
  block(370,2.31,65,269,1.72,97,0x92989d);
  block(415,2.31,-65,269,1.72,97,0x92989d);
  block(-113,2.23,-36,58,2.17,132,0x9b9c91);
  block(-116,3.34,168,10,.16,532,gray);
  block(24,3.33,-92,282,.16,12,gray);
  for(const x of [-121,-111])block(x,3.43,170,.38,.24,531,ivory);
  for(let i=-7;i<43;i++)block(-116,3.455,i*10,.36,.12,4,ivory);
  for(let i=-11;i<17;i++)block(i*10,3.45,-92,4,.15,.31,ivory);
  for(const z of [-66,36,241]){
    for(let x=-120;x<-111;x+=1.6)block(x,3.53,z,.85,.1,4.8,ivory);
  }
  for(let i=0;i<19;i++){
    const z=i*26-60;
    block(-108,3.92,z,.68,1.1,.68,0x454850);
    block(-108,7.2,z,.28,7.5,.28,0x516273);
    block(-109,10.98,z,2.3,.4,.68,ivory);
  }
  for(const side of [-1,1]){
    for(let i=0;i<15;i++){
      const z=i*19-51;
      if(z< -16||z>32){
        block(-102+side*3,3.58,z,4.3,.72,13.2,curb);
        block(-102+side*3,4.1,z,3.65,1,12.6,i%3?0x517345:0x648645);
      }
    }
  }
  for(let i=0;i<12;i++)block(-77,3.37,-55+i*8,41,.14,.63,0x767671);
  // Landscaping and parking use the same positions as the painted surface.
  let seed=5267;
  const next=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const paint=[0xe1e6e9,0xd0d2d1,0x417299,0x414850,0xf0ecdf,0xad483e,0x7f9395,0xc1c3c3];
  parkedCars((u,v,t)=>{
    const body=paint[Math.floor(t*paint.length)];
    block(u,3.37,v,1.9,1.31,4.57,body);
    block(u,4.1,v,1.82,.59,3.1,0x364852);
    block(u,4.47,v,1.7,.19,2.28,body);
  });
  const foliage=[];
  function tree(x,z){
    const h=4.4+next()*3.9;
    block(x,4.5,z,.4,4.9,.4,0x675440);
    foliage.push([new Matrix4().makeScale(.92*h,h,.86*h).setPosition(x,h*.8,z),
      [0x416731,0x5c8236,0x799646,0x48692f][Math.floor(next()*4)]]);
  }
  for(const [x,z0,z1,step] of [[8,265,434,11],[175,211,533,13],[-130,457,795,13]]){
    for(let z=z0;z<z1;z+=step)tree(x+next()*3-1.5,z+next()*3);
  }
  for(let x=219;x<475;x+=13)tree(x,158+next()*2);
  for(let x=200;x<345;x+=11)tree(x,575+(x-186)*.035+2*next());
  for(let x=-104;x<117;x+=17)tree(x,574);
  for(let x=214;x<290;x+=11)tree(x,366);
  for(let z=95;z<654;z+=16){
    if([121,174,251,378,577].some(turn=>Math.abs(z-turn)<11))continue;
    tree(151,z);
    block(151,3.26,z,5.3,1.2,13,0x567238);
    if(z%48===47){
      block(153,7.7,z,.4,10.8,.4,gray);
      block(153,13.1,z,7.3,.56,.64,ivory);
    }
  }
  for(let i=1;i<eastEdge.length;i++){
    const [a,b]=eastEdge[i-1],[u,v]=eastEdge[i],length=Math.hypot(u-a,v-b);
    const dx=(u-a)/length,dz=(v-b)/length;
    for(let d=10;d<length-8;d+=13){
      const x=a+d*dx,z=b+d*dz;
      const inset=23+next()*7;tree(x-inset*dz,z+inset*dx);
      block(x-3*dz,3.06,z+3*dx,1.5,1.7,1.5,0x48515b);
    }
  }
  const grove=new InstancedMesh(canopyShape(),new MeshLambertMaterial({vertexColors:true}),foliage.length);
  foliage.forEach(([m,col],i)=>{grove.setMatrixAt(i,m);grove.setColorAt(i,new Color(col));});
  grove.material.userData.crown=true;
  grove.name='東展示棟・構内道路と護岸の植栽';grove.layers.enable(12);halls.add(grove);
  const mesh=new InstancedMesh(portForm(T,'Plate'),new MeshLambertMaterial(),slabs.length),c=new Color();
  slabs.forEach(([m,col],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c.setHex(col));});
  mesh.name='展示棟前広場';mesh.layers.enable(12);halls.add(mesh);
}

export function ariakeWaterfront(scene){
  let group,trains;
  return (camera,own,clock,offset,active,epoch)=>{
    const {x,z}=camera.position;
    const distance=Math.hypot(x-3180,z+41740);
    if(!active||distance>8500){
      if(group)group.visible=false;
      return;
    }
    if(!group){
      group=new Group();
      group.name='東京港・有明と青海';
      const {daylight}=scene.userData;
      const halls=createAriakeHalls(group,daylight);
      halls.position.y=3.12;
      forecourt(halls);
      createAriakeQuays(group,daylight);
      trains=createAriakeRail(group,daylight);
      const mats=new Set();
      group.traverse(mesh=>{if(mesh.material)mats.add(mesh.material);});
      for(const m of mats){
        scene.userData.shadeAriake?.(m);
        if(m.userData.crown)shadeCrown(m);
      }
      scene.userData.ariake=group;
      scene.add(group);
    }
    group.visible=true;
    group.position.y=-offset;
    trains(own,clock,epoch);
  };
}
