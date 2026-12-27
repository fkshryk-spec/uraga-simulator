import * as T from 'three';
import {swell} from './environment.js';
import {collectTracks,eachLeg} from './track-paths.js';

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
