import * as T from 'three';

// A single depth-tested, camera-facing quad per streak. The repetition
// volume follows the observer, but every drop moves in world coordinates.
const capacity=12500;
function createField(){
  const geometry=new T.InstancedBufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3));
  geometry.setIndex([0,1,2,0,2,3]);
  let seed=932401;
  const seeds=Float32Array.from({length:capacity*4},()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  });
  geometry.setAttribute('drop',new T.InstancedBufferAttribute(seeds,4));
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    uniforms:{offset:{value:new T.Vector3()},wind:{value:new T.Vector2()},clock:{value:0},
      daylight:{value:1},strength:{value:0}},
    vertexShader:`
      attribute vec4 drop;
      uniform float clock,strength;
      uniform vec2 wind;
      uniform vec3 offset;
      varying float fade;
      varying vec2 st;
      void main(){
        vec3 cell=vec3(52.,32.,52.);
        vec3 fall=vec3(wind.x,-6.-5.*drop.w,wind.y);
        vec3 local=mod(drop.xyz*cell+fall*clock-offset,cell)-.5*cell;
        float d=length(local);
        float height=cameraPosition.y+local.y;
        float trail=mix(.018,.046,drop.w)*(.68+.48*strength);
        vec3 eye=mat3(viewMatrix)*(local-position.y*fall*trail);
        vec3 v=mat3(viewMatrix)*fall;
        vec2 tangent=v.xy*eye.z-eye.xy*v.z;
        vec2 sideways=vec2(-tangent.y,tangent.x)/max(.0001,length(tangent));
        eye.xy+=sideways*position.x*clamp(-eye.z*.00065,.004,.022);
        gl_Position=projectionMatrix*vec4(eye,1.);
        st=position.xy;
        fade=smoothstep(1.4,3.6,d)*(1.-smoothstep(12.,25.,d))*smoothstep(-.2,.3,height)
          *(.17+.26*drop.w)*(.52+.48*strength);
      }`,
    fragmentShader:`
      uniform float daylight;
      varying float fade;
      varying vec2 st;
      void main(){
        float a=fade*(1.-abs(st.x))*(1.-st.y*.86);
        gl_FragColor=vec4(mix(vec3(.35,.47,.57),vec3(.83,.90,.94),daylight),a);
      }`
  });
  const field=new T.Mesh(geometry,material);
  field.frustumCulled=false;
  field.renderOrder=13;
  field.name='Rain streaks';
  field.userData.isRain=true;
  return field;
}

export function rainfall(scene){
  let mesh;
  return {
    update(camera,time,rain,wind,from,day,hidden,low){
      const active=!hidden&&rain>0&&camera.position.y<310;
      if(!active){if(mesh)mesh.visible=false;return;}
      if(!mesh){mesh=createField();scene.add(mesh);}
      mesh.visible=true;
      const amount=Math.min(1,Math.sqrt(rain/24)),direction=(from??0)*Math.PI/180;
      const u=mesh.material.uniforms,p=camera.position;
      u.offset.value.set(p.x%52,p.y%32,p.z%52);
      const drift=Math.min(16,wind)*.75;
      u.wind.value.set(-Math.sin(direction)*drift,Math.cos(direction)*drift);
      u.clock.value=time;
      u.daylight.value=day;
      u.strength.value=amount;
      mesh.geometry.instanceCount=Math.round(capacity*(.05+.95*amount)*(low ? .4 : 1));
    },
    dispose(){
      if(!mesh)return;
      scene.remove(mesh);mesh.geometry.dispose();mesh.material.dispose();mesh=null;
    }
  };
}
