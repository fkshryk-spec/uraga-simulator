import {portForm} from './pier-parts.js';
import {wharfMaterial} from './shibaura.js';
import {tatsumiOrigin,quayYaw,roadBridge} from './tatsumi.js';

// Two rows of floodlights, aligned to scripts/tatsumi.py. Store a falloff
// curve instead of twenty real-time lights on every draw call.
function floodlights(T){
  const rows=[[125,186,291.8,398.1,516.2,586.4,697.6,867.2,1018],[118,219,302,395,441,531,634,730,842,942,1081]];
  const data=new Uint8Array(1024*2);
  rows.forEach((xs,r)=>{
    for(let i=0;i<1024;i++){
      const d=Math.min(...xs.map(x=>Math.abs(x-(i+.5)*1127/1024)));
      data[r*1024+i]=Math.round(255*Math.exp(-d*d/350));
    }
  });
  const map=new T.DataTexture(data,1024,2,T.RedFormat);
  map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

// Shared vertex-colour shader and atlas with Shibaura. One batch for
// the curved road crossing. The Rinkai tracks are already in ariake-rail.
function crossing(T,material){
  const blocks=[],pose=new T.Object3D(),col=new T.Color();
  const add=(x,y,z,w,h,d,paint,yaw=0,slope=0)=>{
    pose.rotation.order='YXZ';
    pose.rotation.set(0,yaw,slope);pose.position.set(x,y,z);
    pose.scale.set(w,h,d);pose.updateMatrix();
    blocks.push([pose.matrix.clone(),paint]);
  };
  for(let i=1;i<roadBridge.length;i++){
    const [x,a,h]=roadBridge[i-1],[u,b,k]=roadBridge[i];
    const yaw=Math.atan2(b-a,u-x),l=Math.hypot(u-x,b-a),slope=Math.atan2(k-h,l);
    const strip=(o,y,d,ht,c)=>add((x+u)/2+o*Math.sin(yaw),(h+k)/2+y,-(a+b)/2+o*Math.cos(yaw),l+1,ht,d,c,yaw,slope);
    strip(0,.82,18,1.64,0x6a797c);
    strip(0,1.71,18,.17,0x53595b);
    for(const o of [-8.65,0,8.65])strip(o,2.18,.5,.86,0xc4c5ba);
    for(const o of [-7.3,7.3])strip(o,1.81,.17,.02,0xeadaac);
    for(const o of [-8.3,8.3])strip(o,.61,.45,1.2,0x5c858f);
    if(i===1||i===4||i===6){
      add(x,(h-2)/2,-a,3.8,h+2,11,0x929592,yaw);
      add(x,h-.66,-a,5,1.4,16,0x848e8e,yaw);
    }
    if(i%2===1){
      add(x,h+5.6,-a+8,.17,8,.17,0xa7afb1);
      add(x,h+9.6,-a+7,.46,.21,2.35,0xd8dbd0);
    }
  }
  const g=portForm(T,'Steel');
  const attr=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3).fill(1),3);
  g.setAttribute('color',attr);
  const m=new T.InstancedMesh(g,material,blocks.length);
  blocks.forEach(([matrix,c],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,col.setHex(c));});
  m.name='新末広橋';m.layers.enable(12);
  return m;
}
export async function tatsumiModel(T,{scene,readPack,decode,loadSurface}){
  const model=await decode(TATSUMI_GLB,readPack);
  const material=wharfMaterial(T,loadSurface()),sources=new Set();
  // Constant contact shading below the transhipment canopy. Only
  // resolve concrete joints while they are wider than the pixel footprint.
  const prepare=material.onBeforeCompile,lightMap=floodlights(T),night={value:0};
  material.customProgramCacheKey=()=>'tatsumi-yard-1';
  material.onBeforeCompile=shader=>{
    prepare(shader);
    shader.uniforms.yardLamps={value:lightMap};shader.uniforms.yardNight=night;
    shader.fragmentShader='uniform sampler2D yardLamps; uniform float yardNight;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 yard=vec2(lpos.x,-lpos.z);
      vec2 pixel=max(fwidth(yard),vec2(.001));
      vec2 wall=abs(yard-vec2(344.125,54.675))-vec2(46.625,25.625);
      float inset=length(max(wall,vec2(0.)));
      float ground=1.-smoothstep(.1,1.65,lpos.y);
      float shade=(1.-smoothstep(.0,6.,inset))*ground;
      float under=(1.-smoothstep(45.,48.,abs(yard.x-344.)))*
        smoothstep(24.,30.,yard.y)*(1.-smoothstep(32.,35.,yard.y))*
        (1.-smoothstep(5.2,6.1,lpos.y));
      vec2 seam=abs(fract(yard/5.+.5)-.5)*5.;
      vec2 joint=(1.-smoothstep(vec2(.01),pixel+.02,seam))/(1.+9.*pixel);
      float dirt=ground*(1.-smoothstep(3.1,5.7,yard.y));
      diffuseColor.rgb*=1.-.30*shade-.31*under-.17*dirt-.24*ground*max(joint.x,joint.y);
    `);
    shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`
      #include <emissivemap_fragment>
      if(yardNight>.001 && yard.x>0. && yard.y>0. && yard.y<120.){
        float row=step(51.,yard.y);
        float dy=yard.y-mix(16.2,89.1,row);
        float beam=texture2D(yardLamps,vec2(yard.x/1127.,.25+.5*row)).r;
        float lamp=step(13.78,lpos.y)*step(lpos.y,14.43)*step(abs(dy+.506),.05)*step(.97,beam);
        float pool=beam*exp(-dy*dy/370.)*(1.-smoothstep(6.,14.,lpos.y));
        float canopy=(1.-smoothstep(45.,48.,abs(yard.x-344.)))*exp(-pow(abs(yard.y-26.)/6.,2.))*
          (1.-smoothstep(5.,6.2,lpos.y))*(.78+.21*cos((yard.x-344.)*.741));
        totalEmissiveRadiance+=yardNight*vec3(1.,.84,.57)*
          (vec3(lamp*2.)+diffuseColor.rgb*(.56*pool+canopy));
      }
    `);
  };
  const details=[];
  model.traverse(node=>{
    if(!node.isMesh)return;
    if(!node.geometry.hasAttribute('normal'))node.geometry.computeVertexNormals();
    sources.add(node.material);node.material=material;node.layers.enable(12);
    if(['IslandFreight','Vehicles'].includes(node.name))details.push(node);
    node.castShadow=node.name==='TransitShed'||node.name==='IslandFreight'||node.name==='Vehicles';
    node.receiveShadow=true;
  });
  for(const m of sources)m.dispose();
  const root=new T.Group(),bridge=crossing(T,material);
  root.name='辰巳ふ頭';root.add(model,bridge);model.position.y=3;
  root.rotation.y=quayYaw;root.visible=false;scene.add(root);
  return {
    update(visible,offset,day,range){
      root.visible=visible;
      if(!visible)return;
      root.position.set(tatsumiOrigin.x,-offset,tatsumiOrigin.z);
      for(const node of details)node.visible=range<1750;
      night.value=1-T.MathUtils.smoothstep(day,.12,.7);
      material.emissive.setScalar(.01*(1-day));
    },
    dispose(){
      scene.remove(root);root.traverse(node=>node.geometry?.dispose());
      bridge.dispose();lightMap.dispose();material.dispose();
    }
  };
}
