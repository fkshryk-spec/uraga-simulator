import {portForm} from './pier-parts.js';
import * as T from 'three';
import {world} from '#area-data';
import {voyageProjection} from './offshore.js';
import {ikiPorts} from './iki-ports.js';

// Coordinates for the GSI footprints are metres from the middle of each
// quay. +X follows the frontage from a to b, +Z goes inland. Keeping a
// separate origin per port retains centimetre detail this far from Tokyo.
const {local}=voyageProjection('ikiTsushima');
const paint=[0xcacabd,0xc4c1b8,0xdedbcf,0xb8b5ab,0xd1c5ad,0xa2b1ba,0xe3d5c5];
const roofs=[0x516777,0x405365,0x8e7766,0x485365,0x795b54,0x627373];
const trucks=[0xe1e3db,0xd19764,0x58859b,0xd3d2c9,0x558688];

// A small falloff map for unshadowed pools of light on the apron.
function spotMap(){
  const bytes=new Uint8Array(32*32*4);
  for(let i=0;i<1024;i++){
    const r=Math.hypot(i%32-15.5,(i>>5)-15.5)/16;
    bytes.set([255,255,255,Math.round(255*Math.max(0,1-r*r)**3)],i*4);
  }
  const tex=new T.DataTexture(bytes,32,32);
  tex.magFilter=tex.minFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// The light sources themselves stay less than 2 m wide. A soft additive
// bloom keeps them visible from the water without a shadow map per lamp.
function lampGlows(locations){
  const shape=new T.BufferGeometry();
  shape.setAttribute('position',new T.Float32BufferAttribute(locations.flat(),3));
  const points=new T.Points(shape,new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{night:{value:0}},
    vertexShader:`
      varying float visibility;
      void main(){
        vec4 view=modelViewMatrix*vec4(position,1.);
        visibility=1.-smoothstep(350.,3200.,-view.z);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp(14.+2400./max(1.,-view.z),9.,78.);
      }`,
    fragmentShader:`
      uniform float night;
      varying float visibility;
      void main(){
        float r=length(2.*gl_PointCoord-1.);
        float halo=pow(max(0.,1.-r),3.);
        gl_FragColor=vec4(1.,.83,.57,night*visibility*(halo*.7+exp(-230.*r*r)));
      }`
  }));
  points.name='作業灯の光';return points;
}

function build(port,ground){
  const {group,x:X,z:Z,u,v,length:L,height:h,key}=port;
  const floor=(x,z)=>ground(X+u*x-v*z,Z+v*x+u*z);
  const parts=[],glass=[],pools=[],glows=[];
  const box=(x,y,z,w,H,d,c,yaw=0,pitch=0)=>parts.push([x,y,z,w,H,d,c,yaw,pitch]);
  const lamp=(x,y,z,w,H,d,c,yaw=0)=>glass.push([x,y,z,w,H,d,c,yaw,0]);
  const pool=(x,y,z,w,d,c)=>pools.push([x,y,z,w,d,1,c,0,-Math.PI/2]);
  function batch(rows,geometry,material,name){
    const mesh=new T.InstancedMesh(geometry,material,rows.length);
    const obj=new T.Object3D(),color=new T.Color();
    rows.forEach(([x,y,z,w,h,d,c,yaw,pitch],i)=>{
      obj.rotation.set(pitch,yaw,0,'YXZ');
      obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.updateMatrix();
      mesh.setMatrixAt(i,obj.matrix);mesh.setColorAt(i,color.set(c));
    });
    mesh.name=name;mesh.computeBoundingSphere();group.add(mesh);
    return mesh;
  }
  const yard=key==='gonoura',depth=yard?48:14;
  // The concrete edge coincides with the mooring plane. Bollards and
  // suspended fenders use the same coordinates in quay-fittings.js.
  box(0,h/2-2,depth*.5,L,h+4,depth,0x838888);
  box(0,h-.22,.34,L,.44,.82,0xbdb5a8);
  box(0,.36,0,L,1.25,.14,0x415255);
  box(0,h+.02,depth*.5,L,.04,depth-1.9,0x636d73);
  for(let x=-L*.5+5;x<L*.5-4;x+=10){
    box(x,h*.43,.04,9.78,h*.79,.16,0x868988);
    box(x,h+.07,2.6,9.7,.055,.14,0xecc454);
    box(x,h+.07,8,5,.055,.14,0xe0e2d9);
  }
  for(const sign of [-1,1]){
    const x=sign*(L/2-2);
    for(let j=0;j<5;j++)box(x-sign*j*1.1,h-.22,-.082,1.1,.4,.05,j%2?0x303335:0xefa941);
    box(x,h+.68,1.7,.25,1.3,.25,0x556268);
    lamp(x,h+1.42,1.7,.52,.3,.52,0xffbf69);
  }
  // Lines, trailers and loading aprons are scenic approximations. The
  // ramp landing alongside the ship's aft quarter is kept unobstructed.
  function trailer(x,z,i){
    box(x,h+1.22,z,11.6,.35,2.48,0x394249);
    box(x,h+2.58,z,11.6,2.48,2.42,trucks[i%trucks.length]);
    for(const s of [-1,1]){
      box(x-5.81,h+2.52,z+s*.57,.06,2.28,.09,0x71808a);
      box(x,h+1.59,z+s*1.21,11.54,.11,.07,0xe3d9b3);
      for(const xx of [-4.9,-3.7,4.7])box(x+xx,h+.56,z+s*.9,.97,1.08,.55,0x252c35);
    }
  }
  if(yard){
    box(0,h-.22,70,L-36,.42,48,0x868681);
    for(let i=0;i<12;i++){
      const x=-91+i*16;
      box(x,h+.08,28,.16,.06,21,0xd3d4c5);
      if(i===4||i===8)continue;
      trailer(x+8,23+(i%3)*4,i);
      if(i%2)trailer(x+8,38,i+1);
    }
  }else{
    for(let i=0;i<3;i++)trailer(L*.5-9-i*14,11.8,i+2);
  }
  const n=Math.max(4,Math.round(L/32));
  for(let i=0;i<n;i++){
    const x=(i+.5)*L/n-L/2,z=yard?17:14;
    if(x< -26&&x> -42)continue;
    const y=Math.max(h,floor(x,z));
    box(x,y+6,z,.26,12,.26,0x9ca3a4);
    box(x,y+12,z-1,.28,.23,2.35,0x87959c);
    box(x,y+11.86,z-2,1.68,.22,.93,0x59636b);
    lamp(x,y+11.65,z-2.36,1.53,.28,.76,i%2?0xffebc5:0xffd798);
    glows.push([x,y+11.58,z-2.82]);
    pool(x,h+.14,depth/2,50,depth,0xffca88);
    if(yard){
      box(x,h+8,45,.35,16,.35,0x8d9ca6);
      box(x,h+16,45,3.2,.5,1,0x59636b);
      lamp(x,h+15.8,44.4,2.84,.46,.5,0xfff0cd);
      glows.push([x,h+15.74,43.9]);
      pool(x,h+.13,32,45,31,0xffdbb6);
    }
  }

  // Heights, fenestration and roof finishes stand in for missing attributes.
  const homes=world.ikiTsushima?.ikiBldg?.[key]??[];
  homes.forEach(([x,z,w,d,deg],i)=>{
    const a=deg*Math.PI/180,c=Math.cos(a),s=Math.sin(a),base=Math.max(1.8,floor(x,z));
    const depot=w>32&&d>11,storeys=depot?1:1+(i*13%3);
    const H=depot?7+Math.min(9,d*.17):3.22*storeys+.5;
    const y=base+H,roof=roofs[i%roofs.length];
    box(x,y-H*.5-2,z,w,H+4,d,paint[i%paint.length],-a);
    const ridge=depot?Math.min(d*.14,3):Math.min(d*.27,2.5);
    const run=d/2+.38,slant=Math.hypot(ridge,run);
    for(const side of [-1,1]){
      box(x-s*side*run/2,y+ridge/2,z+c*side*run/2,w+.7,.33,slant+.17,roof,-a,side*Math.atan2(ridge,run));
      const front=side*(d/2+.095),px=x-s*front,pz=z+c*front;
      if(depot){
        box(px,y-2.2,pz,w-.45,.68,.21,0x485c68,-a);
        if(Math.hypot(x,z)<170){
          for(let j=-w/2+5;j<w/2-3;j+=9.4){
            box(px+c*j,base+2.4,pz+s*j,5.85,4.8,.27,0x72858f,-a);
            lamp(px+c*j,y-2.2,pz+s*j,4.5,.52,.32,0xffda98,-a);
            box(px+c*j-s*side*.6,base+5.05,pz+s*j+c*side*.6,6.4,.24,1.6,roof,-a);
          }
        }
      }else for(let f=0;f<storeys;f++){
        box(px,y-1.85-f*3.2,pz,w*.78,1.11,.23,0x4d606e,-a);
        if((i+f)%3)lamp(px,y-1.85-f*3.2,pz,Math.min(2.5,w*.5),.85,.32,
          (i+f)%4===0?0xb6dcfb:0xf6c58d,-a);
      }
    }
    // Recessed end panels beneath the pitched roof.
    for(let j=0;j<3;j++)box(x,y+ridge*(2*j+1)/6,z,w-.15,ridge/3,d*(5-2*j)/6,paint[i%paint.length],-a);
  });
  port.masonry=batch(parts,portForm(T,'LowRise'),new T.MeshLambertMaterial(),'岸壁と港の建物');
  port.lamps=batch(glass,portForm(T,'Lens'),new T.MeshBasicMaterial(),'埠頭灯と窓');
  port.pools=batch(pools,new T.PlaneGeometry(),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,map:spotMap()
  }),'路面の明かり');
  port.glow=lampGlows(glows);group.add(port.glow);
}

export function ikiScenery(root,ground=()=>3){
  const ports=Object.entries(ikiPorts).map(([key,{a,b,name,height}])=>{
    const p=local(...a),q=local(...b),dx=q.x-p.x,dz=q.z-p.z,length=Math.hypot(dx,dz);
    const x=(q.x+p.x)*.5,z=(q.z+p.z)*.5;
    const group=new T.Group();group.name=name;
    group.position.set(x,0,z);group.rotation.y=-Math.atan2(dz,dx);root.add(group);
    return {key,group,x,z,u:dx/length,v:dz/length,length,height};
  });
  return {
    update(own,night){
      for(const p of ports){
        const distance=Math.hypot(own.x-p.x,own.z-p.z);
        p.group.visible=distance<8500;
        if(!p.group.visible)continue;
        if(!p.lamps)build(p,ground);
        p.masonry.material.color.setScalar(1+night*2.4);
        p.masonry.material.emissive.setRGB(.008,.012,.017).multiplyScalar(night);
        p.lamps.material.color.setScalar(.25+.75*night);
        p.glow.visible=night>.05;
        p.glow.material.uniforms.night.value=night;
        p.pools.visible=night>.05;
        p.pools.material.opacity=.52*night;
      }
    },
    dispose(){
      for(const {group} of ports){
        group.removeFromParent();
        for(const mesh of group.children){
          mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();mesh.dispose?.();
        }
      }
    }
  };
}
