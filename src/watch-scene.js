import {sunPosition} from './globe-geo.js';
import {watchLand} from './watch-land.js';
import {dx,metres,latitude,longitude,clamp,rad} from './watch-geo.js';
import {coastalAppearance,nearJapaneseCoast} from './coastal-merchant.js';
import {watchModel} from './watch-vessels.js';

// The earth stays in double-precision Mercator. The graphics origin is the
// camera's target so even a workboat near the date line has metre precision.
const vs=`varying vec3 point;
void main(){vec4 w=modelMatrix*vec4(position,1.);point=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const noise=`
float hash(vec2 p){
  vec3 s=fract(p.xyx*vec3(.103,.113,.109));
  s+=dot(s,s.yzx+17.13);return fract((s.x+s.z)*s.y);
}
float noise(vec2 p){
  vec2 a=floor(p),b=fract(p);b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),mix(hash(a+vec2(0,1)),hash(a+1.),b.x),b.y);
}`;
const sea=noise+`
varying vec3 point;
uniform vec2 phase;
uniform float solar;
uniform float t;
uniform float haze;
void main(){
  vec3 look=point-cameraPosition;
  float range=length(look);look/=range;
  vec2 p=point.xz+phase;
  vec2 qrot=mat2(.8,-.6,.6,.8)*p;
  float large=.53*noise(qrot*.00061)+.30*noise(p*vec2(.0015,.0022))+.17*noise(qrot*vec2(.004,.006));
  float w=noise(p*vec2(.065,.16)+t*.33)-.5;
  float detail=(noise(p*vec2(.31,.92)+t*.51)-.5)*(1.-smoothstep(80.,1400.,range));
  float swell=(w+detail*.88)*(1.-smoothstep(650.,7400.,range));
  vec3 N=normalize(vec3(.048*swell,1.,.135*swell));
  vec3 sun=normalize(vec3(.53,.29,-.85));
  float glint=clamp(dot(reflect(look,N),sun),.0,1.);
  float facing=pow(1.-clamp(dot(-look,N),.0,1.),3.5);
  vec3 body=mix(vec3(.044,.225,.307),vec3(.077,.378,.457),large);
  vec3 c=mix(body,vec3(.53,.72,.835),facing*.92)+swell*.093;
  c+=vec3(1.,.91,.72)*(.13*pow(glint,18.)+.63*pow(glint,260.)+1.2*pow(glint,2200.));
  c=mix(c,vec3(.786,.841,.851),smoothstep(.19,1.31,range*haze));
  gl_FragColor=vec4(c*mix(vec3(.16,.26,.36),vec3(1.),solar),1.);
}`;
const sky=noise+`varying vec3 point;
uniform float solar;
void main(){
  vec3 d=normalize(point-cameraPosition);
  vec3 sun=normalize(vec3(.53,.29,-.85));
  float dotSun=max(dot(d,sun),0.);
  vec3 c=mix(vec3(.839,.879,.89),vec3(.185,.474,.74),pow(clamp(d.y*1.68,0.,1.),.68));
  vec2 p=d.xz/max(.05,d.y)*vec2(1.6,2.8);
  float vapor=.58*noise(p)+.25*noise(p*2.4)+.12*noise(p*6.9)+.05*noise(p*18.);
  c=mix(c,vec3(.978,.971,.956),.82*smoothstep(.495,.75,vapor)*smoothstep(.06,.30,d.y));
  c+=vec3(1.,.89,.65)*(.19*pow(dotSun,11.)+.47*pow(dotSun,225.)+smoothstep(.99991,.99999,dotSun));
  gl_FragColor=vec4(c*mix(vec3(.085,.16,.28),vec3(1.),solar),1.);
}`;
const wake=noise+`varying vec2 st;uniform float t;
void main(){
  float y=st.y,x=abs(st.x-.5);
  float n=noise(vec2(st.x*40.,(y-t*.12)*89.));
  float line=abs(x-.084-y*.405);
  float foam=exp(-line*53.)*.55+exp(-x*11.)*(.29+.78*n);
  float a=foam*(1.-smoothstep(.02,1.,y))*smoothstep(.0,.038,y)*(.18+.77*n);
  gl_FragColor=vec4(.86,.967,.975,a);
}`;
export function watchScene(T,canvas,makeBoat,map,signal,nearFleet){
  const panel=document.createElement('canvas');
  panel.id='obsPerspective';panel.style.pointerEvents='none';
  const renderer=new T.WebGLRenderer({canvas:panel,antialias:true,alpha:false,powerPreference:'high-performance'});
  panel.hidden=true;canvas.before(panel);
  const scene=new T.Scene(),eye=new T.PerspectiveCamera(46,1,.6,150000);
  scene.background=new T.Color(0xd6dfe2);scene.fog=new T.FogExp2(0xc3d4de,.000145);
  const skyLight=new T.HemisphereLight(0xe1f2ff,0x8c9eac,1.9),sun=new T.DirectionalLight(0xffedd8,2.75);
  sun.position.set(.53,.68,-.85);scene.add(skyLight,sun);
  const land=watchLand(T,scene,map,signal);
  const phase=new T.Vector2(),uniforms={solar:{value:1},t:{value:0},phase:{value:phase},haze:{value:0}};
  const seaMesh=new T.Mesh(new T.PlaneGeometry(170000,170000).rotateX(-Math.PI/2),
    new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:sea}));
  const vault=new T.Mesh(new T.PlaneGeometry(140000,140000),
    new T.ShaderMaterial({uniforms,vertexShader:vs,fragmentShader:sky,depthWrite:false}));
  vault.renderOrder=-2;scene.add(vault,seaMesh);
  const trailMaterial=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms,
    vertexShader:`varying vec2 st;void main(){st=vec2(uv.x,1.-uv.y);gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:wake});
  const trailPlane=new T.PlaneGeometry(1,1).rotateX(-Math.PI/2);
  const fleets=new Map(),pivot=new T.Object3D(),v=new T.Vector3(),pt=new T.Vector3(),forward=new T.Vector3();
  let metric=0,range=0,aw=0,ah=0;
  function batch(key,close=false){
    const id=close?'near-'+key:key;
    let b=fleets.get(id);
    if(!b){
      const hull=key==='wake'?null:makeBoat(key,100,16);
      const model=hull?.children[0];
      const geo=model?model.geometry.clone():trailPlane;
      const mat=model?new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}):trailMaterial;
      b={geo,mat,n:0,base:model?.scale,limit:0,paint:close?model.material:null,
        far:!close&&nearFleet&&hull?.userData.silhouette};fleets.set(id,b);
    }
    // Poll once per visible design. The main view owns the decoder, GLB
    // cache and atlas. Only the viewer's instanced geometry and paint are
    // disposed here. Keep the procedural hull while a model is streaming.
    if((b.paint||b.far)&&!b.n){
      const fleet=nearFleet();
      const geometry=b.far?fleet?.silhouette?.(b.far):fleet?.geometryFor?.(key);
      if(geometry){
        b.geo.dispose();
        b.geo=geometry.clone();
        if(b.paint){
          b.mat.dispose();
          b.mat=b.paint.clone();
          b.mat.onBeforeCompile=b.paint.onBeforeCompile;
          b.mat.customProgramCacheKey=b.paint.customProgramCacheKey;
          b.paint=null;
        }
        b.far=null;
        if(b.mesh){b.mesh.geometry=b.geo;b.mesh.material=b.mat;}
      }
    }
    if(b.n>=b.limit){
      const old=b.mesh;
      b.limit=Math.max(16,b.limit*2);
      b.mesh=new T.InstancedMesh(b.geo,b.mat,b.limit);
      b.mesh.frustumCulled=false;b.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      if(old){
        b.mesh.instanceMatrix.array.set(old.instanceMatrix.array);
        if(old.instanceColor)for(let i=0;i<b.n;i++){
          const col=new T.Color();old.getColorAt(i,col);b.mesh.setColorAt(i,col);
        }
        old.removeFromParent();old.dispose();
      }
      scene.add(b.mesh);
    }
    return b;
  }
  function item(b,x,z,angle,sx,sy,sz,y=0){
    pivot.position.set(x,y,z);pivot.rotation.y=-angle;pivot.scale.set(sx,sy,sz);
    pivot.updateMatrix();b.mesh.setMatrixAt(b.n++,pivot.matrix);
  }
  const project=(x,z,h=0)=>{pt.set(x,h,z).project(eye);return [(pt.x+1)*aw*.5,(1-pt.y)*ah*.5];};
  function ground(i,j,cam){
    v.set(2*i/aw-1,1-2*j/ah,.5).unproject(eye).sub(eye.position).normalize();
    if(v.y>=-.001)return null;
    const t=Math.min(45000,-eye.position.y/v.y);
    return {x:cam.x+(eye.position.x+t*v.x)/metric,y:cam.y+(eye.position.z+t*v.z)/metric};
  }
  function draw(cam,ships,own,clock,ahead){
    if(aw!==cam.width||ah!==cam.height){
      aw=cam.width;ah=cam.height;eye.aspect=aw/ah;
      renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(aw,ah,false);
    }
    metric=metres(latitude(cam.y));
    const a=cam.bearing*rad;
    const plane=ah*.5/Math.tan(eye.fov*.5*rad);
    range=plane*metric/cam.scale;
    const height=Math.max(8,range*cam.pitch);
    const aim=Math.min(14,range*.03)*cam.up;
    eye.position.set(-Math.sin(a)*range*cam.up,height+aim,Math.cos(a)*range*cam.up);
    eye.rotation.set(-(90-cam.tilt)*rad,-a,0,'YXZ');
    // At high altitude reserve enough depth precision to distinguish a
    // 75 cm quay from the ocean even when seen straight down.
    eye.near=Math.max(.25,range*.004);eye.updateProjectionMatrix();eye.updateMatrixWorld();
    eye.getWorldDirection(forward);vault.position.copy(eye.position).addScaledVector(forward,63000);
    vault.quaternion.copy(eye.quaternion);
    const haze=1/Math.max(10700,range*2.3);
    scene.fog.density=haze;uniforms.haze.value=haze;
    phase.set((cam.x*40075016.686)%8000,(cam.y*40075016.686)%8000);
    uniforms.t.value=clock%300000/1000;
    if(nearFleet){
      const [sx,sy,sz]=sunPosition(clock),lat=latitude(cam.y)*rad,lon=longitude(cam.x)*rad;
      const elev=sy*Math.sin(lat)+(sx*Math.sin(lon)+sz*Math.cos(lon))*Math.cos(lat);
      const f=clamp((elev+.14)/.33,0,1);
      const light=uniforms.solar.value=f*f*(3-2*f);
      skyLight.intensity=.37+1.53*light;sun.intensity=.23+2.52*light;
      scene.fog.color.setHex(0xc3d4de).multiplyScalar(.06+.94*light);
    }
    const state=land.draw(cam,metric,ahead),hits=[];
    for(const b of fleets.values())b.n=0;
    function ship(s,player){
      const x=dx(s.x-cam.x)*metric,z=(s.y-cam.y)*metric;
      const depth=v.set(x,0,z).sub(eye.position).dot(forward);
      if(depth<.5||depth>Math.max(16800,range*2.2))return;
      const exact=s.length*plane/depth;
      const [px,py]=project(x,z);
      const margin=Math.max(12,exact);
      if(px< -margin||px>aw+margin||py< -margin||py>ah+margin)return;
      const h=s.heading*rad,boost=player?1:Math.max(1,(6+Math.sqrt(s.length)*.67)/Math.max(.01,exact));
      const l=s.length*boost,w=s.beam*boost;

      if(!player){
        const [u0,v0]=project(x-.5*l*Math.sin(h),z+.5*l*Math.cos(h));
        const [u1,v1]=project(x+.5*l*Math.sin(h),z-.5*l*Math.cos(h));
        const beam=w*plane/depth;
        hits.push({ship:s,x:px,y:py,u:u1-u0,v:v1-v0,beam,length:l*plane/depth,exact,range:depth,up:beam*.92*cam.up});
      }
      if(nearFleet&&s.observed&&s.reportedCog==null&&s.reportedHeading==null)return;
      const detailedHull=player||exact>48;
      const base=watchModel(s.kind,s.length,detailedHull);
      const kind=detailedHull&&nearJapaneseCoast(longitude(s.x),latitude(s.y))
        ?coastalAppearance(base,s.length,player?null:s.id,player||exact>115):base;
      const b=batch(kind,!!nearFleet&&exact>115),scale=b.base;
      item(b,x,z,h,w/16*scale.x,Math.sqrt(l*w/1600)*scale.y,l/100*scale.z);
      if(nearFleet&&(s.observed||b.mesh.instanceColor)){
        const fade=s.observed?clamp(1-(clock-s.seen)/3150000,.28,1):1;
        if(!b.mesh.instanceColor&&b.n>1)for(let i=0;i<b.n-1;i++)b.mesh.setColorAt(i,new T.Color(1,1,1));
        b.mesh.setColorAt(b.n-1,new T.Color(fade,fade,fade));b.mesh.instanceColor.needsUpdate=true;
      }
      if(s.sog>1.2&&s.stopped==null&&![1,5,6].includes(s.navStatus)){
        const len=l*clamp(s.sog*.18,.75,3),off=l*.38+len*.5;
        item(batch('wake'),x-Math.sin(h)*off,z+Math.cos(h)*off,h,w*3.6,1,len,Math.max(.07,depth*.00017));
      }
    }
    for(const s of ships)ship(s,false);
    if(own)ship(own,true);
    for(const b of fleets.values()){b.mesh.count=b.n;b.mesh.instanceMatrix.needsUpdate=true;}
    renderer.render(scene,eye);
    return {hits: hits.sort((a,b)=>b.range-a.range),state,project:(u,v,h=0)=>{
      const x=dx(u-cam.x)*metric,z=(v-cam.y)*metric;
      if(pt.set(x,h,z).sub(eye.position).dot(forward)<.5)return null;
      return project(x,z,h);
    }};
  }
  signal.addEventListener('abort',()=>{
    for(const b of fleets.values()){b.mesh.dispose();b.geo.dispose();b.mat.dispose();}
    for(const m of [seaMesh,vault]){m.material.dispose();m.geometry.dispose();}
    if(!fleets.has('wake')){trailPlane.dispose();trailMaterial.dispose();}
    renderer.dispose();renderer.forceContextLoss();panel.remove();
  },{once:true});
  return {draw,ground,panel,renderer,prepare:land.prepare,clear(){aw=0;land.clear();}};
}
