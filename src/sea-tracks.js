import * as T from 'three';
import {swell} from './environment.js';
import {collectTracks,eachLeg} from './track-paths.js';
import {ownMotion,trackInk} from './own-motion.js';

// One dynamic draw for the own-ship track, heading line and ground vector.
// Maintain a fine edge against bright water and foam at any camera distance.
export function ownSeaTracks(scene,waves){
  const capacity=1024,geo=new T.InstancedBufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute([0,-1,0,0,1,0,1,-1,0,1,1,0],3));
  geo.setIndex([0,1,2,2,1,3]);
  const vertices=new Float32Array(capacity*5);
  const buffer=new T.InstancedInterleavedBuffer(vertices,5).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('beginAt',new T.InterleavedBufferAttribute(buffer,2,0));
  geo.setAttribute('finish',new T.InterleavedBufferAttribute(buffer,2,2));
  geo.setAttribute('styleId',new T.InterleavedBufferAttribute(buffer,1,4));
  const mat=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,forceSinglePass:true,depthWrite:false,
    uniforms:{time:waves.time,swellGain:waves.swellGain,longWave:waves.longWave,waveOrigin:waves.waveOrigin,
      viewportPx:{value:new T.Vector2()},clipNear:{value:0},ink:{value:trackInk.map(c=>new T.Vector3(...c).divideScalar(255))}},
    vertexShader:swell+`
      uniform float clipNear;
      uniform vec2 viewportPx;
      attribute vec2 beginAt,finish;
      attribute float styleId;
      varying float across,style;
      vec4 eye(vec2 p){
        float level=surface(p).y+.045;
        return vec4(mat3(viewMatrix)*(vec3(p.x,level,p.y)-cameraPosition),1.);
      }
      void main(){
        vec4 a=eye(beginAt),b=eye(finish);
        if(a.z>=-clipNear&&b.z>=-clipNear){gl_Position=vec4(2.,2.,2.,1.);return;}
        if(a.z>-clipNear)a=mix(a,b,(a.z+clipNear)/(a.z-b.z));
        if(b.z>-clipNear)b=mix(b,a,(b.z+clipNear)/(b.z-a.z));
        vec4 p=projectionMatrix*a,q=projectionMatrix*b;
        vec2 d=(q.xy/q.w-p.xy/p.w)*viewportPx;
        vec2 n=vec2(-d.y,d.x)/max(length(d),.00001);
        across=position.y;
        style=styleId;
        gl_Position=mix(p,q,position.x);
        gl_Position.xy+=across*n*gl_Position.w*(styleId>1.5?4.4:3.6)/viewportPx;
      }`,
    fragmentShader:`
      uniform vec3 ink[3];
      varying float across,style;
      void main(){
        float edge=abs(across);
        vec3 color=mix(ink[int(style+.5)],vec3(.012,.11,.16),smoothstep(.38,.73,edge));
        gl_FragColor=vec4(color,(style<.5?.73:.91)*(1.-smoothstep(.63,1.,edge)));
      }`
  });
  const mesh=new T.Mesh(geo,mat);
  mesh.visible=false;mesh.frustumCulled=false;mesh.renderOrder=11;
  mesh.userData.isTrack=true;
  scene.add(mesh);
  let count=0;
  function append(x,z,u,v,style){
    if(count>=capacity)return;
    const j=5*count;
    vertices[j]=x;vertices[j+1]=z;vertices[j+2]=u;vertices[j+3]=v;vertices[j+4]=style;
    count++;
  }
  return (sim,b,camera,canvas,clean)=>{
    count=0;
    if(!clean)ownMotion(sim,b,append);
    mesh.visible=count>0;
    if(!count)return null;
    geo.instanceCount=count;
    buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*5);buffer.needsUpdate=true;
    mat.uniforms.viewportPx.value.set(canvas.clientWidth,canvas.clientHeight);
    mat.uniforms.clipNear.value=camera.near*1.01;
    return {vertices,count};
  };
}

// A single depth-tested one-pixel layer shared by both rendering paths.
export function seaTracks(scene,uniforms){
  const material=new T.ShaderMaterial({
    uniforms:{time:uniforms.time,swellGain:uniforms.swellGain,longWave:uniforms.longWave,
      waveOrigin:uniforms.waveOrigin,tint:{value:new T.Color('#ffda76')}},
    transparent:true,depthTest:true,depthWrite:false,
    vertexShader:swell+`
      void main(){
        vec3 p=position;
        p.y+=surface(p.xz).y;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      uniform vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,.59);
        #include <colorspace_fragment>
      }`
  });
  const line=new T.LineSegments(new T.BufferGeometry(),material);
  line.frustumCulled=false;
  line.userData.isTrack=true;
  line.visible=false;
  scene.add(line);
  let vertices=new Float32Array(0),size=0;
  function append(x,z){
    if(size+3>vertices.length){
      const larger=new Float32Array(Math.max(768,vertices.length*2));
      larger.set(vertices);vertices=larger;
      line.geometry.dispose();
      line.geometry=new T.BufferGeometry();
      line.geometry.setAttribute('position',new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage));
    }
    vertices[size++]=x;vertices[size++]=.035;vertices[size++]=z;
  }
  return function update(sim,ships,minutes){
    const tracks=collectTracks(sim,ships,minutes);
    let available=0,pending=0;
    size=0;
    for(const track of tracks){
      if(track.status==='waiting'||track.status==='loading')pending++;
      const start=size;
      let phase=0;
      eachLeg(track,(a,b)=>{
        const dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);
        if(!length)return;
        const {x,y}=uniforms.waveOrigin.value;
        const step=Math.hypot(a.x-x,a.z-y)<length+110?2:100;
        // Dash in world space so a camera pan cannot move simulated tracks.
        for(let s=0;s<length;){
          const gap=!track.observed&&phase>=24;
          const end=Math.min(length,s+step,track.observed?Infinity:s+(gap?36:24)-phase);
          if(end<=s)break;
          if(!gap){
            append(a.x+dx*s/length,a.z+dz*s/length);
            append(a.x+dx*end/length,a.z+dz*end/length);
          }
          phase=(phase+(end-s))%36;s=end;
        }
      });
      if(size>start)available++;
    }
    line.visible=size>0;
    if(size){
      line.geometry.setDrawRange(0,size/3);
      const position=line.geometry.attributes.position;
      position.clearUpdateRanges();position.addUpdateRange(0,size);position.needsUpdate=true;
    }
    return {minutes,pending,available,count:tracks.length};
  };
}
