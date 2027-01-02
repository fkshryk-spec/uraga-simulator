// Visual models only. Sources and uncertainty in OCEAN.md.
// Buoy offsets are an interpretation of a non-navigational illustration.
import {workshop} from './gulf-skiff.js';
import {offset,move} from './north-voyage.js';
const iron=0xe7e5d6,shadow=0x535453,cream=0xcdbfa7;
const M=111195;
const hill={lon:56.53828,lat:26.476935};
export function gulfAids(berth,route){
  // Fictional oil facility limit floats. The IRTC is not marked by buoys.
  if(route==='me-yanbu')return [[-640,-610],[800,300],[1610,910]].map(([x,z],i)=>({
    ...move(berth,x,z),code:'Y'+(i+1),color:0xffbf17,chart:'#ffcf42',period:4+i,light:4.65
  }));
  return [
    {...move(berth,2300,-5100),code:'H',color:0xffbf16,chart:'#ffd150',period:3,light:4.65},
    {...move(berth,2600,-5100),code:'20',color:0xeb2b22,chart:'#ff7564',period:1,light:4.65},
    {...move(hill,5,-15),code:'Didamar',color:0xfff6df,chart:'#fff5de',period:10,base:49.5,light:21.48}
  ];
}
export function markLit(mark,t){
  const phase=(t%mark.period+mark.period)%mark.period;
  // Observed period and colour, illustrative flash durations and phase.
  return mark.base?phase<.35||phase>=2&&phase<2.35:phase<(mark.period===1?.37:.55);
}
function signalTower(g,x,z,y,w,h,n,steps,base,top,stripe){
  const pt=(i,j)=>{
    const a=i*Math.PI*2/n,r=w*(1-.58*j/steps);
    return [x+Math.cos(a)*r,y+j*h/steps,z+Math.sin(a)*r];
  };
  for(let i=0;i<n;i++){
    for(let j=0;j<steps;j++){
      const tint=stripe&&j%2?top:base;
      g.strut(tint,pt(i,j),pt(i,j+1),n===6?.32:.19);
      g.line(tint,pt(i,j),pt(i+1,j+1),.14);
      g.line(tint,pt(i+1,j),pt(i,j+1),.14);
      g.line(tint,pt(i,j+1),pt(i+1,j+1),.19);
      if(!j)g.box(cream,...pt(i,j),1.16,2.8,1.16);
    }
  }
}
function lighthouse(g){
  // Approximate setting on the reconstructed crest. The white 24 m
  // hexagonal lattice, keeper room and gallery distinguish the main tower.
  g.rounds(cream,0,0,[[-3.6,4.5],[.1,4.3],[.18,0]],6);
  signalTower(g,0,0,0,4.05,13.5,6,3,iron,iron,false);
  g.rounds(iron,0,0,[[-.1,.96],[13.55,.96],[13.8,3.05],[17.7,3.05],[17.8,0]],12);
  g.rounds(shadow,0,0,[[16.1,3.08],[17.1,3.08]],12);
  g.rounds(iron,0,0,[[17.6,3.72],[18.04,3.72],[18.05,2.36],[20.03,2.18]],18);
  g.hoop(iron,0,19.03,0,3.53,.08,false,20);
  g.rounds(0x526474,0,0,[[20,2.14],[22.45,2.14]],16);
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,x=Math.cos(a),z=Math.sin(a);
    for(const [r,h,b] of [[3.53,1.13,18],[2.14,2.53,20],[3.05,1.12,16.04]])g.box(iron,r*x,b+h*.5,r*z,.13,h,.13);
  }
  g.rounds(iron,0,0,[[22.4,2.52],[22.76,2.45],[23.79,.44],[24,0]],18);
  // Secondary masts and utility huts estimated from the 2025 IALA image.
  for(const [x,z,y,h] of [[-12,-22,-6.85,39],[22,15,-3.95,37]]){
    signalTower(g,x,z,y,1.8,h,4,7,0x9e4837,0xbdb9af,true);
    g.box(shadow,x,y+h,z,2.88,.38,2.88);
    g.box(iron,x,y+h+1.24,z,.18,2.4,.18);
    g.box(cream,x+5,y+1.22,z-2,6.4,5.82,4.6);
    g.box(iron,x+5,y+4.22,z-2,6.8,.38,5.08);
    g.box(0x635751,x+5,y+1.92,z-4.34,1.3,2.36,.12);
  }
}
function pillar(g,m){
  const c=m.color;
  g.rounds(0x302e2b,0,0,[[-1.3,.55],[-.42,1.45],[.17,1.44]],16);
  g.rounds(c,0,0,[[.09,1.47],[.72,1.47],[1.03,.97],[1.06,0]],16);
  g.hoop(0x505653,0,.28,0,1.42,.09,false,16);
  g.rounds(c,0,0,[[1,.54],[2.63,.48],[3.75,.36],[3.81,0]],12);
  for(let i=0;i<4;i++){
    const a=i*Math.PI*.5;
    g.strut(c,[.92*Math.sin(a),1,.92*Math.cos(a)],[.33*Math.sin(a),3.85,.33*Math.cos(a)],.085);
  }
  g.rounds(c,0,0,[[3.82,.64],[3.95,.64],[4,.14],[4.65,.14],[4.76,0]],10);
  g.rounds(cream,0,0,[[3.1,.43],[3.46,.41]],12);
  if(m.code==='20')g.rounds(c,0,0,[[4.91,.51],[5.8,.51],[5.81,0]],10);
  else for(const s of [-1,1])g.strut(c,[-.56,5.39-s*.56,0],[.56,5.39+s*.56,0],.2,.145);
}
function beacon(T,root,mark){
  const lamp=new T.BufferGeometry();
  lamp.setAttribute('position',new T.Float32BufferAttribute([0,mark.light,0],3));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{colour:{value:new T.Color(mark.color)},gain:{value:0}},
    vertexShader:`void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      gl_PointSize=clamp(135./sqrt(max(-p.z*.005,1.)),6.,28.);
      gl_Position=projectionMatrix*p;
      gl_Position.z-=.018;
    }`,
    fragmentShader:`uniform vec3 colour;uniform float gain;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(colour*gain,(1.-smoothstep(.0,1.,d))*(.36+.64*(1.-smoothstep(.1,.32,d))));
      }`
  });
  const glow=new T.Points(lamp,material);
  glow.renderOrder=4;
  root.add(glow);
  return glow;
}
export function gulfMarks(T,scene,berth,detailed,route){
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const aids=gulfAids(berth,route).filter(m=>!m.base||detailed).map(mark=>{
    const g=workshop(T);
    if(mark.base)lighthouse(g);else pillar(g,mark);
    const node=new T.Mesh(g.finish(),mat);
    node.name=mark.code;
    scene.add(node);
    return {mark,node,light:beacon(T,node,mark)};
  });
  return {
    draw(s,day,time){
      for(const {mark,node,light} of aids){
        const {x,z,d}=offset(s,mark);
        node.visible=d<(mark.base?36000:10500);
        if(!node.visible)continue;
        node.position.set(x,mark.base??.12+.15*Math.cos(time*1.42+mark.lon*M),z);
        if(!mark.base)node.rotation.z=.079*Math.sin(time*1.26+mark.lon*M);
        light.visible=day<.78&&markLit(mark,time);
        light.material.uniforms.gain.value=(1.03-day)*Math.min(1,9600/Math.max(d,1));
      }
    },
    dispose(){
      for(const {node,light} of aids){scene.remove(node);node.geometry.dispose();light.geometry.dispose();light.material.dispose();}
      mat.dispose();
    }
  };
}
