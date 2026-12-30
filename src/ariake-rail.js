// MLIT National Land Numerical Information (Railways 2024), CC BY 4.0.
// Extracted, joined and interpolated centre lines. See docs/ariake-rail.md.
import * as T from '../vendor/three.module.min.js';
import {installLandmark} from './landmark-model.js';
import {project} from './coordinates.js';

import {yuri,rinkai} from './ariake-lines.js';
import {yurikamome,stops as yuriStations} from './yurikamome-track.js';
import {operatingTrains,yuriHeight} from './yurikamome.js';
const rinkaiStations=[['東雲',139.80416,35.64082],['新木場',139.82660,35.64583]];
const stone=0xb2b1a8,steel=0x687e8a,shade=0x424f5a,ivory=0xebece8,
  glass=0x28465b,teal=0x16aab5,silver=0xcbd5db;
const {smoothstep,clamp}=T.MathUtils;

// Local X is the track tangent. Offset along local Z is to its right.
function line(points,stations){
  const knots=points.map(([lon,lat])=>{
    const p=project(lon,lat);
    return new T.Vector3(p.x,0,p.z);
  });
  const curve=new T.CatmullRomCurve3(knots);
  curve.arcLengthDivisions=2048;
  const length=curve.getLength(),samples=curve.getSpacedPoints(Math.ceil(length/2));
  function nearest(lon,lat){
    const {x,z}=project(lon,lat);
    let i=0,min=Infinity;
    samples.forEach((p,k)=>{
      const d=(p.x-x)**2+(p.z-z)**2;
      if(d<min){min=d;i=k;}
    });
    return i*length/(samples.length-1);
  }
  function frame(s){
    const t=clamp(s/length,0,1),p=curve.getPointAt(t),v=curve.getTangentAt(t);
    return {x:p.x,z:p.z,yaw:-Math.atan2(v.z,v.x)};
  }
  const stops=stations.map(([name,lon,lat])=>({name,s:nearest(lon,lat)}));
  return {length,frame,stops,nearest};
}

// Assemble once. The track and stations share one draw call, each running
// fleet one more, regardless of the number of moving carriages.
function parts(){
  const pos=[],norm=[],rgb=[],idx=[],color=new T.Color(),q=new T.Quaternion();
  const p=new T.Vector3(),euler=new T.Euler(),cube=new T.BoxGeometry();
  const {position,normal}=cube.attributes;
  let ox=0,oz=0,yaw=0;
  function at(f){ox=f.x;oz=f.z;yaw=f.yaw;}
  function box(x,y,z,len,height,width,paint,roll=0,pitch=0){
    const base=pos.length/3,cs=Math.cos(yaw),sn=Math.sin(yaw);
    q.setFromEuler(euler.set(roll,yaw,pitch,'YXZ'));
    color.setHex(paint);
    for(let i=0;i<position.count;i++){
      p.set(position.getX(i)*len,position.getY(i)*height,position.getZ(i)*width).applyQuaternion(q);
      pos.push(ox+x*cs+z*sn+p.x,y+p.y,oz-x*sn+z*cs+p.z);
      p.fromBufferAttribute(normal,i).applyQuaternion(q);
      norm.push(p.x,p.y,p.z);
      const ao=p.y<-.4?.6:p.y>.4?1:.84+.22*position.getY(i);
      rgb.push(color.r*ao,color.g*ao,color.b*ao);
    }
    for(const i of cube.index.array)idx.push(i+base);
  }
  // Share the cross-section at every join. Overlapping straight boxes
  // leave cracks on curves and their coplanar top faces shimmer in motion.
  function sweep(frames,low,high,paint,bounds){
    const start=pos.length/3;
    color.setHex(paint);
    for(const {x,z,yaw,offset,rise} of frames){
      const [a,b]=bounds(offset),cs=Math.cos(yaw),sn=Math.sin(yaw);
      for(const [dy,dz,ny,nz] of [[high,a,1,0],[high,b,1,0],[high,b,0,1],[low,b,0,1],
        [low,b,-1,0],[low,a,-1,0],[low,a,0,-1],[high,a,0,-1]]){
        const ao=ny>0?1:ny<0?.6:dy===low?.77:.92;
        pos.push(x+sn*dz,dy+rise,z+cs*dz);
        norm.push(nz*sn,ny,nz*cs);
        rgb.push(color.r*ao,color.g*ao,color.b*ao);
      }
    }
    for(let k=start;k<pos.length/3-8;k+=2)idx.push(k,k+1,k+8,k+1,k+9,k+8);
  }
  function finish(){
    const g=new T.BufferGeometry();
    g.setIndex(idx);
    for(const [key,array] of [['position',pos],['normal',norm],['color',rgb]]){
      g.setAttribute(key,new T.Float32BufferAttribute(array,3));
    }
    cube.dispose();
    return g;
  }
  return {box,at,sweep,finish};
}

function station(d,f,h,main){
  const {box}=d;
  d.at(f);
  const n=main?10:26,L=n*8;
  box(0,h-2.2,0,L,3.05,14.6,steel);
  box(0,h-2.05,0,L+.16,1.68,14.71,glass);
  box(0,h-.44,0,L+.7,.82,15.8,silver);
  box(0,h+.42,0,L,.83,5.34,stone);
  for(const side of [-1,1]){
    box(0,h+2.0,side*2.61,L,2.3,.14,glass);
    box(0,h+2.82,side*7.11,L,3.36,.15,0x587782);
    box(0,h+.62,side*7.12,L+.1,1.18,.26,silver);
    box(0,h+1.11,side*7.12,L+.3,.32,.34,main?teal:0x3268a9);
    box(0,h+4.64,side*7.19,L+.5,.61,.52,ivory);
    for(let i=0;i<3;i++){
      box(0,h+5.95-i*i*.19,side*(1.4+2.8*i),L+2,.41,2.91,silver,side*(.07+.14*i));
    }
    for(let i=-n/2;i<=n/2;i++){
      box(i*8,h+2.85,side*7.09,.34,4.35,.44,ivory);
      box(i*8,h+2.9,side*2.13,.38,5.46,.38,silver);
      box(i*8,h-2.05,side*7.37,.39,3.26,.28,stone);
    }
    box(side*(L/2-6),h-6.53,side*5.2,9,8.14,4.8,steel);
    box(side*(L/2+2.9),h-7.6,side*7.2,24,3.2,4.5,silver,0,-side*.38);
  }
}

function carriage(main,{box,finish}=parts()){
  const L=main?8.52:19.58,W=main?2.48:2.9;
  box(0,.51,0,L-.56,.81,W-.35,shade);
  box(0,1.36,0,L,1.18,W,silver);
  box(0,2.42,0,L-.04,1.2,W-.04,0x16394b);
  box(0,3.08,0,L-.05,.28,W,ivory);
  box(0,3.29,0,L-.35,.22,W-.32,ivory);
  box(0,3.48,0,L*.47,.22,1.36,0x9dafb6);
  box(0,1.74,0,L+.02,.31,W+.07,main?teal:0x1464a8);
  for(const sign of [-1,1]){
    box(sign*(L/2-.09),2.10,0,.32,1.62,W-.2,0x132e42,0,sign*.08);
    for(const k of [-1,1])box(sign*(L/2+.08),1.5,k*.73,.16,.2,.3,0xe3fafe);
    const count=main?2:4;
    for(let i=0;i<count;i++){
      const x=L*((i+.5)/count-.5);
      box(x,2.43,sign*W/2,1.36,1.39,.08,steel);
      box(x,2.45,sign*(W/2+.04),1.08,1.01,.07,0x264756);
      box(x,2.28,sign*(W/2+.07),.11,1.72,.07,silver);
      box(x+L/count*.46,2.41,sign*(W/2-.02),.16,1.17,.11,silver);
    }
  }
  return finish();
}

// Parallel road deck. Span and paved width from Koto's bridge inventory.
// Placement of supports, roadway level and luminaires are approximations.
function akemi(d,frame){
  d.at(frame);
  const {box}=d,offset=-10;
  box(0,8.3,offset,247,2.2,23.5,steel);
  box(0,9.5,offset,247,.45,24,stone);
  box(0,9.76,offset-2,247,.14,10,shade);
  for(const side of [-1,1]){
    box(0,10.05,offset+11.8*side,247,.77,.34,silver);
    box(0,10.51,offset+11.8*side,247,.18,.31,ivory);
    for(const x of [side*49,side*120]){
      box(x,3.18,offset-2,3.54,8.94,16.3,stone);
      box(x,1.03,offset-2,6.95,3.02,19.4,steel);
    }
  }
  for(let i=-5;i<=5;i++){
    box(i*22,12.26,offset-8,.21,5.03,.21,shade);
    box(i*22,14.8,offset-8,.71,1.25,.71,0xf7ebd7);
    box(i*22,15.46,offset-8,.86,.13,.86,steel);
    box(i*22,9.85,offset-2,7,.06,.2,silver);
  }
}

function viaduct(d,path,main){
  const {length,stops,frame}=path,{box}=d,h=main?18:13;
  const bridge=main?path.nearest(139.78547,35.62706):path.nearest(139.807,35.6417);
  const span=main?130:157;
  const level=main?yuriHeight:()=>h;
  function separation(s){
    const closest=Math.min(...stops.map(stop=>Math.abs(s-stop.s)));
    return 4.28-(main?2.405:2.14)*smoothstep(closest,main?40:104,main?158:265);
  }
  function pier(s){
    // Leave the suspended span and the crossing under the loop clear.
    if(main&&((s>4480&&s<5400)||Math.abs(s-4430)<18))return;
    const h=level(s);
    d.at(frame(s));
    box(0,h/2-2.25,0,2.8,h+1.5,2.97,stone);
    box(0,h-2.57,0,3.73,1.26,separation(s)*2+3.75,stone);
    box(0,h-3.62,0,3.2,.97,4.2,steel);
  }
  const n=Math.ceil(length/(main?8:23)),half=main?1.875:2.14;
  const frames=Array.from({length:n+1},(_,i)=>{
    const s=i*length/n;
    return {...frame(s),offset:separation(s),rise:level(s)-h};
  });
  d.sweep(frames,h-2.04,h-.72,steel,w=>[-w-half+.45,w+half-.45]);
  d.sweep(frames,h-.72,h,stone,w=>[-w-half,w+half]);
  for(const sign of [-1,1]){
    d.sweep(frames,h,h+.76,silver,w=>[sign*(w+half-.15)-.145,sign*(w+half-.15)+.145]);
    d.sweep(frames,h,h+.11,shade,w=>[sign*w-1.39,sign*w+1.39]);
  }
  for(let s=bridge-span;s>0;s-=32)pier(s);
  for(let s=bridge+span;s<length;s+=32)pier(s);
  for(const sign of [-1,1]){
    const s=bridge+sign*span*.39;
    pier(s);
    d.at(frame(s));
    box(0,1.07,0,6.8,3.7,8.5,steel);
  }
  for(const stop of stops)station(d,frame(stop.s),level(stop.s),main);
  if(main)akemi(d,frame(bridge));
  return {bridge,separation,level};
}

// Accelerate and brake linearly at each station. The continuous distance
// through each leg also works in a replay or when the simulation clock jumps.
function schedule(path,bridge,main){
  const v=main?14.1:20,ramp=main?14:19,dwell=main?16:22;
  const stops=[0,...path.stops.map(p=>p.s),path.length],legs=[];
  let elapsed=0,epoch=0;
  for(let i=1;i<stops.length;i++){
    const a=stops[i-1],b=stops[i],r=Math.min(ramp,(b-a)/v),travel=(b-a)/v+r;
    if(a<bridge&&bridge<b)epoch=elapsed+r/2+(bridge-a)/v;
    legs.push({a,b,r,start:elapsed,travel});
    elapsed+=travel+dwell;
  }
  function locate(t){
    for(const {a,b,r,start,travel} of legs){
      const u=t-start;
      if(u<r)return a+v*u*u/(2*r);
      if(u<travel-r)return a+v*(u-r/2);
      if(u<travel)return b-v*(travel-u)**2/(2*r);
      if(u<travel+dwell)return b;
    }
    return path.length;
  }
  return {epoch,elapsed,locate};
}

// Geometry in metres. The station scatter, track section bounds and car
// dimensions are also the input to scripts/landmark_profiles.mjs.
export function drawRailPlan(main,track,train){
  viaduct(track,main?line(yurikamome,yuriStations):line(rinkai,rinkaiStations),main);
  carriage(main,train);
}
export function createAriakeRail(scene,daylight){
  const scenery=parts(),material=new T.MeshLambertMaterial({vertexColors:true});
  const fleets=[],partsToFit=[];
  for(const main of [true,false]){
    const path=main?line(yurikamome,yuriStations):line(rinkai,rinkaiStations);
    const {bridge,separation,level}=viaduct(scenery,path,main);
    // Undated previews retain the original short Ariake loop. Live and
    // historical game clocks both use the full U01–U16 service.
    const preview=main?line(yuri,yuriStations.slice(9,12)):path;
    const previewBridge=main?preview.nearest(139.78547,35.62706):bridge;
    const {epoch,elapsed,locate}=schedule(preview,previewBridge,main);
    const cars=main?6:10,pitch=main?8.9:20,headway=150;
    const trains=Math.ceil(elapsed/headway);
    const mesh=new T.InstancedMesh(carriage(main),material,cars*(main?24:trains*2));
    mesh.name=main?'ゆりかもめ':'りんかい線';
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    mesh.boundingSphere=new T.Sphere(new T.Vector3(),0);
    for(let s=0;s<path.length;s+=50){
      const {x,z}=path.frame(s);
      mesh.boundingSphere.expandByPoint(new T.Vector3(x,level(s),z));
    }
    mesh.boundingSphere.radius+=90;
    scene.add(mesh);
    partsToFit.push({key:main?'GuidewayCar':'RailCar',mesh});
    const matrix=new T.Matrix4();
    fleets.push((time,startTime)=>{
      let n=0;
      const timed=main&&Number.isFinite(startTime),track=timed?path:preview;
      function place(center,sign){
        for(let j=0;j<cars;j++){
          const s=center+(j-(cars-1)/2)*pitch;
          if(s<0||s>track.length)continue;
          const {x,z,yaw}=track.frame(s),off=-sign*separation(timed||!main?s:s+bridge-previewBridge);
          matrix.makeRotationY(yaw);
          matrix.setPosition(x+off*Math.sin(yaw),(timed?level(s):main?18:13)+.07,z+off*Math.cos(yaw));
          mesh.setMatrixAt(n++,matrix);
        }
      }
      if(timed)operatingTrains(startTime+time*1000,path.stops,place);
      else for(const sign of [-1,1])for(let i=0;i<trains;i++){
        const t=T.MathUtils.euclideanModulo(time*sign+epoch,headway)+headway*i;
        if(t<elapsed)place(locate(t),sign);
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    });
  }
  const structure=new T.Mesh(scenery.finish(),material);
  structure.name='有明・高架軌道と駅';
  structure.layers.enable(12);
  scene.add(structure);
  if(typeof ARIAKE_GLB!=='undefined'){
    // Reinstate the modelling origin of the static guideway only. Running
    // car transforms continue to be sampled directly from the time table.
    partsToFit.push({key:'Track',mesh:structure,offset:[4000,0,-42000]});
    installLandmark(scene,ARIAKE_GLB,partsToFit);
  }
  function update(own,time,startTime){
    for(const run of fleets)run(time,startTime);
    material.emissive.setScalar(.016*(1-(daylight?.value??1)));
  }
  update(null,0);
  return update;
}
