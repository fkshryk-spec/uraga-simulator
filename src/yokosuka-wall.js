import {portForm,portRound} from './pier-parts.js';
import {METRES_PER_NM} from './units.js';
import * as T from 'three';
import {fittingAt} from './equipment-points.js';
import data from '../data/yokosuka-wall.json' with {type:'json'};
import shoreline from '../data/coast.json' with {type:'json'};
import {project} from './coordinates.js';

// Geographic centre lines and signal positions are shared with the chart.
// Widths, freeboards and lantern details are visual estimates. See YOKOSUKA-LIGHTS.md.
const red=0xc92c22,trim=0xf44432,white=0xe3e5e0,glass=0x243945,steel=0x586164;
const stations=data.lights.map(light=>({...light,...project(light.lon,light.lat)}));
export function wallFlash(light,seconds,day,distance){
  if(day>=.5||distance>light.range*METRES_PER_NM)return false;
  const phase=seconds%light.period;
  return light.flashes.some(at=>phase>=at&&phase<at+light.duration);
}

// Each assembly has one batch of coloured concrete and steel parts per shape.
function parts(root,material){
  const bins=new Map(),pose=new T.Object3D();
  function piece(kind,hex,x,y,z,w,h,d,yaw=0){
    if(!bins.has(kind))bins.set(kind,[]);
    pose.position.set(x,y,z);pose.scale.set(w,h,d);pose.rotation.set(0,yaw,0);pose.updateMatrix();
    bins.get(kind).push([pose.matrix.clone(),hex]);
  }
  const box=(...args)=>piece('box',...args);
  function round(hex,x,y,z,r,h,ratio=1){
    piece(ratio,hex,x,y,z,r,h,r);
  }
  function finish(){
    const color=new T.Color();
    for(const [kind,rows] of bins){
      const geometry=kind==='box'?portForm(T,'PierCap'):portRound(T,'Post',kind,1,1);
      const mesh=new T.InstancedMesh(geometry,material,rows.length);
      rows.forEach(([matrix,tint],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color.setHex(tint));});
      root.add(mesh);
    }
  }
  return {box,round,finish};
}

function seawalls(parent,material){
  const {box,finish}=parts(parent,material);
  for(const wall of data.walls){
    const axis=wall.points.map(p=>project(...p)),w=wall.width;
    for(let i=1;i<axis.length;i++){
      const a=axis[i-1],b=axis[i],dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz),n=Math.ceil(length/10),span=length/n,yaw=-Math.atan2(dz,dx);
      const ux=dx/length,uz=dz/length;
      for(let k=0;k<n;k++){
        const s=(k+.5)*span,x=a.x+s*ux,z=a.z+s*uz;
        const seed=Math.sin(k*77+i*32),stone=seed>.5?0x827e73:seed<-.3?0x696e6b:0x787971;
        const facing=(c,y,h,width,off=0,len=span+.04)=>box(c,x-uz*off,y,z+ux*off,len,h,width,yaw);
        // JCG warns that the exposed sections of the NE wall are not
        // separate structures. Its submerged part stays in the same mesh.
        const dip=wall.dips?.some(([leg,lo,hi])=>i===leg&&s/length>=lo&&s/length<=hi);
        const top=wall.submerged?(dip?-.44:.47+.29*Math.sin(k*.39)+seed*.09):w>10?2.1:1.25;
        facing(0x444943,(top-3.5)/2,top+3.5,w);
        facing(stone,top-.18,.36,w-.38,0,span-.08);
        if(dip)continue;
        facing(0x99968c,top+.11,.22,w*.71,0,span-.09);
        if(!wall.submerged){
          facing(0x8c8982,top+.43,.86,.76,-w*.39);
          facing(0xbcb5a6,top+.91,.12,.99,-w*.39,span-.045);
        }
        if(k%3===0)facing(steel,top-.3,1.2,.12,w*.497,.54);
      }
    }
  }
  finish();
}

function buildTower(lamp,material){
  const root=new T.Group(),{box,round,finish}=parts(root,material);
  root.name=lamp.name;root.position.set(lamp.x,0,lamp.z);
  const item={...lamp,type:'lighthouse',towerHeight:lamp.height,focusHeight:lamp.focal,
    rhythm:lamp.character,light:{rangeNm:lamp.range},source:'海上保安庁・灯台表 '+lamp.number};
  root.userData.aidTargets=[{item,x:lamp.x,z:lamp.z,base:lamp.focal-lamp.height,top:lamp.focal+1,radius:2.5}];
  const h=lamp.focal,paint=lamp.color==='green'?white:red;
  function gallery(y,r){
    fittingAt(root,'GalleryStruts',0,y,0,0,r/2.18,1,r/2.18);
    round(paint,0,y-.12,0,r,.24);
    const step=Math.PI/8;
    for(let j=0;j<16;j++){
      const a=j*step,b=a+step/2,w=r*.94;
      box(paint,w*Math.cos(a),y+.48,w*Math.sin(a),.054,.96,.054,-a);
      for(const lift of [.45,.96]){
        const m=w*Math.cos(step/2);
        box(paint,m*Math.cos(b),y+lift,m*Math.sin(b),.06,.06,2*w*Math.sin(step/2)+.03,-b);
      }
    }
  }
  if(lamp.number===2087){
    // Square concrete tower and the attached equipment rooms.
    box(0x635f55,0,-.27,0,17.9,5.8,16.4);
    box(0x9d9688,0,2.83,0,18.1,.48,16.6);
    for(const [x,z,w,d,height] of [[-4.45,1.6,4.4,7.8,3.35],[1,-4.1,8.7,3.1,6.35],[4.4,1.6,3.9,7.8,3.35]]){
      box(red,x,3+height/2,z,w,height,d);
      box(trim,x,3.1+height,z,w+.34,.28,d+.34);
      box(steel,x,4.1,z+d/2+.03,1.17,2.1,.1);
      for(const s of [-1,1])box(glass,x+s*(w*.36),5.3,z+d/2+.03,.56,.7,.09);
    }
    box(red,0,10.65,0,4.74,15.2,4.74);
    for(let j=0;j<4;j++){
      const a=j*Math.PI/2;
      for(const y of [8.5,12.1,15.7]){
        const pane=(c,r,w,h)=>box(c,r*Math.sin(a),y,r*Math.cos(a),w,h,.1,a);
        pane(trim,2.38,.83,1.33);pane(glass,2.45,.6,1.1);
      }
    }
    box(trim,0,17.97,0,5.55,.38,5.55);
    gallery(h-1.62,3.53);
    round(red,0,h-1.14,0,1.44,.99);
    round(glass,0,h,0,1.32,1.34);
    for(let k=0;k<12;k++){
      const a=k*Math.PI/6;
      box(trim,1.32*Math.cos(a),h,1.32*Math.sin(a),.07,1.39,.07);
    }
    round(red,0,h+.78,0,1.57,.21);
    round(red,0,h+1.15,0,1.5,.59,.1);
  }else{
    const green=lamp.color==='green';
    const base=green?1.86:3.48;
    box(0x625f59,0,(base-2)/2,0,green?8.8:12,base+2,green?8.8:13);
    box(0xaba79a,0,base-.12,0,green?9:12.2,.26,green?9:13.2);
    if(green){
      round(white,0,base+1.96,0,1.68,4,.53);
      round(white,0,(base+4+h-1.4)/2,0,.89,h-1.4-base-4,1.8);
    }else{
      box(red,0,base+1.7,0,4,3.4,4);
      box(trim,0,base+3.45,0,4.35,.23,4.35);
      box(steel,0,base+1.1,2.04,1,2.2,.1);
      round(red,0,(base+3.5+h-1.36)/2,0,.82,h-1.36-base-3.5);
    }
    gallery(h-1.12,1.9);
    round(paint,0,h-.75,0,.62,.76);
    round(glass,0,h,0,.44,.72);
    round(paint,0,h+.45,0,.55,.2,.65);
  }
  finish();
  return root;
}

function beacons(root){
  const geo=new T.BufferGeometry();
  const active=new T.BufferAttribute(new Float32Array(stations.length),1).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('activeLight',active);
  geo.setAttribute('position',new T.Float32BufferAttribute(stations.flatMap(p=>[p.x,p.focal,p.z]),3));
  geo.setAttribute('color',new T.Float32BufferAttribute(stations.flatMap(p=>p.color==='red'?[1,.025,.008]:[.02,1,.19]),3));
  const mat=new T.ShaderMaterial({
    transparent:true,depthWrite:false,vertexColors:true,
    uniforms:{alpha:{value:0},ratio:{value:1}},
    vertexShader:`
      attribute float activeLight;
      varying vec3 tint;
      uniform float ratio;
      void main(){
        vec4 pos=modelViewMatrix*vec4(position,1.);
        float d=length(pos.xyz);
        pos.xyz*=1.-min(.45,1.63/max(d,.01));
        gl_Position=projectionMatrix*pos;
        gl_PointSize=clamp(9.+5200./max(1.,d),9.,52.)*ratio;
        tint=activeLight*color;
      }`,
    fragmentShader:`
      varying vec3 tint;
      uniform float alpha;
      void main(){
        float r=2.*length(gl_PointCoord-.5);
        if(r>=1.||dot(tint,tint)<.01)discard;
        float core=1.-smoothstep(.13,.32,r);
        gl_FragColor=vec4(mix(tint,vec3(1.),core*.29),alpha*max(core,.66*exp(-5.*r*r)));
        #include <colorspace_fragment>
      }`
  });
  const points=new T.Points(geo,mat);
  points.name='横須賀港の防波堤灯火';
  root.add(points);
  return (camera,seconds,day,ratio)=>{
    const eye=camera.position;
    let any=false;
    stations.forEach((s,i)=>{
      const lit=wallFlash(s,seconds,day,Math.hypot(s.x-eye.x,s.z-eye.z));
      active.setX(i,lit?1:0);any||=lit;
    });
    points.visible=any;
    if(any){
      active.needsUpdate=true;
      mat.uniforms.alpha.value=1-T.MathUtils.smoothstep(day,.04,.5);
      mat.uniforms.ratio.value=ratio;
    }
  };
}

// The cut and the two headlands keep the existing OSM footprint. Individual
// sections, fences and landing are inferred from water-level photographs.
// GLB axes: +X along the edge, -Z seaward. No changes to navigable geometry.
export function attachShoreEdges(root,pack){
  const geometries=new Map(),batch=new Map(),pose=new T.Object3D();
  pack.traverse(o=>{if(o.isMesh)geometries.set(o.name,o.geometry);});
  const put=(name,x,z,h,yaw=0,sx=1,sz=1)=>{
    if(!geometries.has(name))throw Error('Missing shoreline section '+name);
    pose.position.set(x,h,z);pose.rotation.set(0,yaw,0);pose.scale.set(sx,1,sz);
    pose.updateMatrix();
    if(!batch.has(name))batch.set(name,[]);
    batch.get(name).push(pose.matrix.clone());
  };
  // Keep the section map local to this survey. A re-sampled coastline may
  // have a different vertex count, in which case retain the base shore.
  const head=([x,z])=>x===-8847.5&&z===-5192.9;
  const cut=shoreline.polygons.find(p=>p.some(head));
  const first=cut?.findIndex(head);
  const pointAt=i=>cut[(first-61+i+cut.length)%cut.length];
  if(cut&&pointAt(2)[0]===-8482.5&&pointAt(118)[0]===-9566.5){
    for(let i=2;i<=117;i++){
      if(i>9&&i<22)continue; // narrow connecting deck
      const [x,z]=pointAt(i),[u,v]=pointAt(i+1);
      const dx=u-x,dz=v-z,len=Math.hypot(dx,dz),yaw=-Math.atan2(dz,dx);
      if(len<3.1)continue;
      const n=Math.max(1,Math.round(len/6));
      for(let k=0;k<n;k++){
        const at=(name,f,scale)=>put(name,x+dx*f,z+dz*f,0,yaw,scale);
        const t=(k+.5)/n;
        const rock=(i>=32&&i<=35)||(i>=72&&i<=75)||(i>=80&&i<85);
        const piles=(i<=9||i>=26&&i<=27||i>=59&&i<=60&&t<.7||i>=68&&i<=71||i>=107);
        const kind=rock?'Ledge'+(k%2):piles?'Pile':
          i===66&&k===2?'Spout':(13*i+k)%27===11?'Drain':'Salt';
        at(kind,k/n,len/n/6);
        if(i===66&&k===3)at('Slip',t,1);
      }
    }
  }
  for(const wall of data.walls){
    const axis=wall.points.map(p=>project(...p));
    for(let i=1;i<axis.length;i++){
      const a=axis[i-1],b=axis[i],dx=b.x-a.x,dz=b.z-a.z;
      const length=Math.hypot(dx,dz),n=Math.ceil(length/10),yaw=-Math.atan2(dz,dx);
      for(let k=0;k<n;k++){
        const t=(k+.5)/n;
        const dip=wall.dips?.some(([leg,lo,hi])=>i===leg&&t>=lo&&t<=hi);
        const h=wall.submerged&&!dip?-.19+.22*Math.sin(.39*k)+.07*Math.sin(77*k+32*i):0;
        put(!wall.submerged?'Crown':dip?'Drowned':'Stone',
          a.x+dx*k/n,a.z+dz*k/n,h,yaw,length/n/10);
      }
    }
  }
  for(const lamp of stations)put('Aid'+lamp.number,lamp.x,lamp.z,0);
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  for(const [name,instances] of batch){
    const mesh=new T.InstancedMesh(geometries.get(name),mat,instances.length);
    mesh.name='Edge_'+name;
    instances.forEach((matrix,j)=>mesh.setMatrixAt(j,matrix));
    root.add(mesh);
  }
}

export function makeYokosukaWalls(scene){
  const root=new T.Group();
  root.name='横須賀港の防波堤';
  root.visible=false;
  scene.add(root);
  let update,legacy,loading=false;
  return function stream(camera,seconds,day,offset,west,ratio=1){
    const eye=camera.position;
    root.visible=!west&&stations.some(p=>Math.hypot(p.x-eye.x,p.z-eye.z)<14600);
    if(!root.visible)return;
    if(!update){
      const material=new T.MeshLambertMaterial();
      legacy=new T.Group();root.add(legacy);
      seawalls(legacy,material);
      for(const station of stations){
        const tower=buildTower(station,material);
        (root.userData.aidTargets??=[]).push(...tower.userData.aidTargets);
        delete tower.userData.aidTargets;
        legacy.add(tower);
      }
      update=beacons(root);
    }
    if(!loading&&Math.hypot(eye.x+8100,eye.z+5300)<5800&&scene.userData.decodeLandmark&&typeof SHORE_EDGES_GLB!=='undefined'){
      loading=true;
      scene.userData.decodeLandmark(SHORE_EDGES_GLB).then(pack=>{
        attachShoreEdges(root,pack);
        legacy.visible=false;
      }).catch(()=>{legacy.visible=true;});
    }
    root.position.y=-offset;
    update(camera,seconds,day,ratio);
  };
}
