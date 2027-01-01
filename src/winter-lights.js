// Optional virtual countdown. Yokosuka cancelled the actual 2027 event.
// The date and barge centre come from the in-game notice; the choreography,
// timing within the five-minute window and wire runs are illustrative.
import * as T from 'three';
import {dressPoints} from './dress-lamps.js';
import {project} from './coordinates.js';
import {notices} from './notice-data.js';
import {soundHorn,LONG_BLAST} from './whistle.js';

const notice=notices.find(n=>n.kind==='fireworks'&&n.id==='936');
const barge=notice?.points[0]&&project(...notice.points[0]);
const seconds=notice?(Date.parse(notice.windows[0][1])-Date.parse(notice.windows[0][0]))/1000:300;
const shells=500, interval=(seconds-5)/shells;
const seed=i=>{const x=Math.sin(i*74.357+91.13)*19823.63;return x-Math.floor(x)};
const colors=[[1,.61,.24],[.46,.75,1],[1,.16,.29],[.53,1,.71],[1,.43,.8],[1,.87,.62]];
const incandescent=[1,.74,.43];
const additive={transparent:true,depthWrite:false,blending:T.AdditiveBlending};
const points=(group,name,n)=>dressPoints(T,group,name,n);

// Station heights in the actual GLBs, measured at the bridge/deck edges.
// Positive local z is aft. No assumption of an identical mast for all hulls.
const stations={
 //   bridge z, roof, half-width, intermediate spar(s) [z,y]
 visitor01:[-15,17.2,5.1,[24,37.1]],visitor02:[-52,21.8,8.8,[-42,33.8]],
 visitor03:[-23,15.4,6.1,[24,19]],visitor04:[-26,19.2,6.5,[31,22.8]],
 visitor05:[-31,18.4,7.6,[9,24.7]],visitor06:[-25,16.7,6.5,[26,21.2]],
 visitor07:[-17,16.5,5.2],guest:[-20,16,6.5,[36.5,23.1]]
};
function decorate(b,lamps){
 const s=b.spec??b,L=(b.length??s.length)/2,B=(b.beam??s.beam)/2;
 const id=s.id??b.id, [bridge,roof,width,extra]=stations[id==='visitor08'?'visitor01':id==='visitor09'?'visitor06':id]??stations.guest;
 const bow=(s.bowHeight??9.3)+.88,stern=(s.sternHeight??5.2)+.88;
 const mid=stern+.40, mast=[0,(s.mastHeight??37.1)+.12,s.mastZ??-7.3];
 const C=Math.cos(b.heading),S=Math.sin(b.heading);
 function run(nodes,level){
  for(let k=1;k<nodes.length;k++){
   const [a,h,w]=nodes[k-1], [x,y,z]=nodes[k];
   const n=Math.max(1,Math.round(Math.hypot(x-a,y-h,z-w)));
   for(let j=0;j<n;j++){
    const t=j/n,u=a+(x-a)*t,v=w+(z-w)*t;
    lamps.add(b.x+C*u-S*v,h+(y-h)*t,b.z+S*u+C*v,incandescent,4,level);
   }
  }
 }
 const supports=[[0,bow+1.25,-L*.98],mast,[0,stern+1.25,L*.99]];
 if(extra)supports.splice(extra[0]<mast[2]?1:2,0,[0,extra[1]+.25,extra[0]]);
 run(supports,1.25);
 for(const side of [-1,1]){
  const a=side*(B+.08),u=side*width;
  run([[0,bow,-L],[a*.39,bow-.35,-.89*L],[a*.76,bow-1.15,-.69*L],
   [a*.98,mid+1.1,-.4*L],[a,mid,-.21*L],[a,mid,.55*L],[a*.95,stern,.79*L],[a*.85,stern,L],[0,stern,L]],.87);
  run([[u,mid+1,bridge-4],[u,roof,bridge-4],[u,roof,bridge+4],[u,mid+1,bridge+4]],.98);
 }
 for(const z of [bridge-4,bridge+4])run([[-width,roof,z],[width,roof,z]],.98);
 return [b.x-S*mast[2],mast[1]*.72,b.z+C*mast[2]];
}

// Evaluate only living shells from scenario time. Seeking, pausing and fast
// forward never enqueue a backlog, nor change any simulation state.
function bursts(t,sparks){
 if(!barge||t<0||t>=seconds)return;
 const last=Math.min(shells-1,Math.floor(t/interval));
 const streams=64;
 for(let i=Math.max(0,last-9);i<=last;i++){
  const age=t-i*interval, lift=1.35+seed(i+912)*.36, dt=age-lift;
  if(dt>2.95)continue;
  const color=colors[Math.floor(seed(i+73)*colors.length)];
  const x=barge.x+22*(seed(i+72)-.5), z=barge.z+13*(seed(i+128)-.5);
  const dx=88*(seed(i+311)-.5),dz=66*(seed(i+23)-.5),apex=68+76*seed(i+803);
  if(dt<0){
   for(let j=0;j<13;j++){
    const u=(age-j*.016)/lift;
    if(u<0)break;
    sparks.add(x+dx*u,2+apex*(1.32*u-.32*u*u),z+dz*u,incandescent,j?3:9,1.25-j*.085);
   }
   continue;
  }
  const flash=2*Math.exp(-dt*12);
  if(flash>.01)sparks.add(x+dx,apex+2,z+dz,incandescent,17,flash);
  const v=23+seed(i+482)*16,drift=seed(i)*2-1;
  for(let j=0;j<streams;j++){
   const phi=j*2.39996323+i,a=1-(j+.5)*2/streams;
   const q=Math.sqrt(1-a*a),ex=q*Math.cos(phi),ez=q*Math.sin(phi);
   const life=1.6+1.25*seed(i*streams+j);
   const speed=v*(j%5===0?.64:1);
   for(let k=0;k<5;k++){
    const u=dt-k*.055;
    if(u<0||u>life)continue;
    const r=speed*(1-Math.exp(-1.04*u));
    sparks.add(x+dx+r*ex+drift*u,2+apex+r*a-4.905*u*u,z+dz+r*ez,
     j%5===0?incandescent:color,k?3.5:6.2,(1-(u/life)**2)*(k?.66-k*.12:1.44));
   }
  }
 }
}

function beams(root,shapes){
 const cone=shapes('Ray'),bulb=shapes('Lamp');
 if(!cone?.geometry||!bulb?.geometry)return ()=>{};
 const mat=new T.ShaderMaterial({...additive,side:T.DoubleSide,
  vertexShader:`varying vec3 radial,eye;
    varying float reach;
    void main(){
      reach=-position.z;
      mat4 m=modelViewMatrix*instanceMatrix;
      radial=mat3(m)*vec3(position.xy,0.);
      vec4 p=m*vec4(position,1.);
      eye=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
  fragmentShader:`varying vec3 radial,eye;
    varying float reach;
    void main(){
      float edge=abs(dot(normalize(eye),radial))/max(length(radial),.0001);
      float spread=.12*pow(max(0.,1.-reach),2.);
      gl_FragColor=vec4(.66,.84,1.,spread*smoothstep(.03,.9,edge));
    }`});
 mat.forceSinglePass=true;
 const rays=new T.InstancedMesh(cone.geometry,mat,24);
 const lights=new T.InstancedMesh(bulb.geometry,new T.MeshBasicMaterial({color:0xe7f8ff,toneMapped:false}),24);
 for(const mesh of [rays,lights]){mesh.frustumCulled=false;mesh.count=0;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);root.add(mesh)}
 const dummy=new T.Object3D(),forward=new T.Vector3(0,0,-1),aim=new T.Vector3();
 return (origins,t)=>{
  const n=t>=0&&t<seconds?Math.min(origins.length,24):0;
  for(let k=0;k<n;k++){
   const [x,y,z]=origins[k],sweep=t*.31+.47*k;
   const az=Math.atan2(barge.x-x,z-barge.z)+Math.sin(sweep)*.85;
   aim.set(Math.sin(az),.55+.33*Math.sin(sweep*.8),-Math.cos(az)).normalize();
   dummy.position.set(x,y,z).addScaledVector(aim,.9);dummy.quaternion.setFromUnitVectors(forward,aim);
   dummy.scale.set(14,14,335);dummy.updateMatrix();rays.setMatrixAt(k,dummy.matrix);
   dummy.scale.setScalar(.48);dummy.updateMatrix();lights.setMatrixAt(k,dummy.matrix);
  }
  lights.count=rays.count=n;
  if(n)lights.instanceMatrix.needsUpdate=rays.instanceMatrix.needsUpdate=true;
 };
}

function horn(sim,ships){
 const doc=globalThis.document;
 if(!doc||doc.hidden||sim.paused||!doc.getElementById('launchSound')?.checked||
    !globalThis.navigator?.userActivation?.hasBeenActive)return;
 const gain=Number(doc.getElementById('ambienceVolume')?.value)/100;
 if(!(gain>0)||!sim.own)return;
 for(const ship of ships.slice(0,3)){
  if(ship.spec?.length)soundHorn(ship,LONG_BLAST,sim.own,gain*.64);
 }
}

export function winterLights(root,shapes){
 let layer,lamps,sparks,sweep,previous,origins=[],layout='';
 return function update(sim,ships,yearTime){
  const before=previous;
  previous=yearTime;
  if(!Number.isFinite(yearTime)||yearTime< -10800||yearTime>=3600||!ships?.length){
   if(layer)layer.visible=false;
   return;
  }
  if(!layer){
   layer=new T.Group();layer.name='Virtual countdown';root.add(layer);
   lamps=points(layer,'Deck and mast lights',16384);
   sparks=points(layer,'Display shells',4096);
   sweep=beams(layer,shapes);
  }
  layer.visible=true;
  const state=ships.map(b=>[b.id,b.x,b.z,b.heading,b.length].join(',')).join(';');
  if(state!==layout){
   layout=state;origins=ships.map(b=>decorate(b,lamps));lamps.flush();
  }
  bursts(yearTime,sparks);sparks.flush();
  sweep(origins,barge?yearTime:-1);
  if(before<0&&yearTime>=0&&yearTime<5)horn(sim,ships);
 };
}
