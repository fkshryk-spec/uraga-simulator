import * as T from 'three';
import {GLTFLoader} from '../vendor/loaders/GLTFLoader.js';
import {terrain,localXY,ringsAt} from './embassy-land.js';

function dispose(root){
  if(!root)return;
  root.removeFromParent();
  root.traverse(m=>{m.geometry?.dispose();if(m.isInstancedMesh)m.dispose();
    for(const mat of [].concat(m.material||[])){mat.map?.dispose();mat.dispose()}});
}
const seaVertex='varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}';
const seaFragment=[
  'varying vec3 v;uniform float time;uniform vec2 dir;uniform float len;uniform float speed;',
  'float rnd(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}',
  'float n(vec2 p){vec2 f=fract(p),i=floor(p);f=f*f*(3.-2.*f);return mix(mix(rnd(i),rnd(i+vec2(1,0)),f.x),mix(rnd(i+vec2(0,1)),rnd(i+vec2(1)),f.x),f.y);}',
  'void main(){vec3 eye=normalize(cameraPosition-v);vec2 p=v.xz;',
  'float t=time*.35;vec2 st=p*vec2(.82,1.8);float wave=n(st*.65+t)*.53+n(st*1.56-t)*.31+n(st*3.8+t)*.16;',
  'float l=length(cameraPosition-v);float f=pow(1.-max(0.,eye.y),3.);',
  'vec3 a=mix(vec3(.022,.218,.255),vec3(.07,.357,.40),n(p*.026));',
  'vec3 c=mix(a,vec3(.5,.7,.79),f*(.34+wave*.7));',
  'c+=vec3(.2,.26,.25)*(wave-.49)+vec3(.47,.44,.33)*smoothstep(.81,.98,wave);',
  'vec2 uv=vec2(dot(p,vec2(-dir.y,dir.x)),-dot(p,dir))/len;',
  'float dist=abs(uv.x);float wake=abs(dist-(.070+.22*max(0.,uv.y+.24)));',
  'float foam=max(exp(-wake*21.)*smoothstep(-.5,-.17,uv.y),step(.4,uv.y)*exp(-dist*7.))*exp(-max(uv.y,0.)*.9);',
  'c=mix(c,vec3(.94,.98,.98),min(1.,speed*foam*smoothstep(.26,.68,wave)));',
  'c*=1.-.54*exp(-dist*13.)*(1.-smoothstep(.35,.57,abs(uv.y)));',
  'gl_FragColor=vec4(mix(c,vec3(.77,.825,.83),smoothstep(1600.,13300.,l)),1.);}'
].join('\n');
export function makeScene(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'low-power'});
  const scene=new T.Scene(),cam=new T.PerspectiveCamera(39,1,.21,44000);
  const sun=new T.DirectionalLight(0xffe2b6,2.5);sun.position.set(-.5,.85,.5);
  scene.add(sun,new T.HemisphereLight(0xd5e8ff,0xb9ae9b,1.85));
  scene.fog=new T.FogExp2(0xc5d5d8,.00022);
  const uniforms={time:{value:0},dir:{value:new T.Vector2()},speed:{value:0},len:{value:77}};
  const sea=new T.Mesh(new T.PlaneGeometry(42000,42000),new T.ShaderMaterial({uniforms,vertexShader:seaVertex,fragmentShader:seaFragment}));
  sea.rotation.x=-Math.PI/2;scene.add(sea);
  const sky=new T.Mesh(new T.SphereGeometry(25000,36,24),new T.ShaderMaterial({
    vertexShader:seaVertex,side:T.BackSide,
    fragmentShader:'varying vec3 v;void main(){vec3 p=normalize(v-cameraPosition);float h=max(p.y,0.);vec3 c=mix(vec3(.94,.89,.78),vec3(.225,.553,.747),1.-exp(-5.2*h));float d=distance(p,normalize(vec3(-.55,.31,.6)));gl_FragColor=vec4(c+vec3(1.,.7,.29)*(.4*exp(-4.*d)+1.-smoothstep(.027,.03,d)),1.);}'
  }));scene.add(sky);
  const loader=new GLTFLoader(),pivot=new T.Group();
  scene.add(pivot);
  let ship,pieces={},shore,shoreID,site,modelSerial=0,terrainSerial=0,az=1.4,el=.2,zoom=1,overview=false,city=false;
  function reset(){
    const {ax,az:z}=shore?.userData||{ax:-1,az:0};az=Math.atan2(-ax,-z);
    if(site==='yokohama')az-=.43;el=.155;zoom=1;overview=false;city=false;
  }
  let drag;
  canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY]};
  canvas.onpointermove=e=>{
    if(!drag)return;
    az-=(e.clientX-drag[0])*.008;el=Math.min(1.5,Math.max(.045,el+(e.clientY-drag[1])*.005));drag=[e.clientX,e.clientY];
  };
  canvas.onlostpointercapture=()=>drag=null;
  canvas.onwheel=e=>{e.preventDefault();zoom=Math.max(.4,Math.min(4,zoom*Math.exp(e.deltaY*.001)))};
  async function setShip(id,len){
    const serial=++modelSerial;
    const loaded=(await loader.loadAsync('embassy/'+id+'.glb')).scene;
    if(serial!==modelSerial){dispose(loaded);return}
    dispose(ship);ship=loaded;pivot.add(ship);uniforms.len.value=len;
    pieces=Object.fromEntries(['Sails','Furled','Wheels','Screw'].map(k=>[k,ship.getObjectByName(k)]));
    if(pieces.Screw)pieces.screwBase=pieces.Screw.position.y;
  }
  async function setPort(key,period){
    const id=key+'-'+period;if(id===shoreID){++terrainSerial;reset();return}
    const serial=++terrainSerial;
    const rings=key?await ringsAt(key,period==='modern'):null;
    if(serial!==terrainSerial)return;
    dispose(shore);site=key;shoreID=id;
    shore=key?terrain(key,rings,period):null;
    if(shore)scene.add(shore);
    reset();
  }
  let w=0,h=0;
  function draw(a,out,time,dt){
    const W=canvas.clientWidth,H=canvas.clientHeight;
    if(!W||!H)return;
    if(w!==W||h!==H){
      w=W;h=H;renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.6));
      renderer.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix();
    }
    if(shore){
      const [x,z]=localXY(site,a.lat,a.lon);shore.position.set(-x,0,-z);
    }
    const len=uniforms.len.value,hd=out.heading*Math.PI/180;
    pivot.rotation.set(.004*Math.sin(time*.83),-hd,.009*Math.cos(time*1.1)+out.heel*Math.PI/180,'YXZ');
    const {Wheels,Screw,Sails,Furled}=pieces;
    if(Sails){Sails.visible=out.canvas>.025;Sails.scale.y=.55+.45*out.canvas}
    if(Furled)Furled.visible=out.canvas<=.025;
    if(Wheels)Wheels.rotation.x-=dt*out.shaft*.12;
    if(Screw){Screw.rotation.z+=dt*out.shaft*1.4;Screw.position.y=pieces.screwBase*(1-1.27*out.lift)}
    uniforms.time.value=time;uniforms.speed.value=Math.min(1.25,out.speed*.29);uniforms.dir.value.set(Math.sin(hd),-Math.cos(hd));
    const {ax=0,az:z=0}=shore?.userData||{};
    const focus=city?1:overview?.57:0;
    const fx=focus*(ax+(shore?.position.x||0)),fz=focus*(z+(shore?.position.z||0));
    const dist=(city?320:overview?Math.max(720,1.72*Math.hypot(ax,z)):len*Math.max(1.55,2.06/cam.aspect))*zoom;
    const y=city?7:overview?2:len*.218,an=overview?Math.min(1.47,.60+el):el;
    cam.position.set(Math.sin(az)*Math.cos(an)*dist,y+Math.sin(an)*dist,Math.cos(az)*Math.cos(an)*dist);
    cam.position.x+=fx;cam.position.z+=fz;cam.lookAt(fx,y,fz);renderer.render(scene,cam);
  }
  return {draw,setShip,setPort,reset,overhead:()=>{const on=!overview;reset();overview=on},town:()=>{if(!shore)return;const on=!city;reset();city=on;if(city){az=Math.atan2(shore.userData.nx,shore.userData.nz)+.27;el=.28}},zoom:k=>zoom=Math.min(4,Math.max(.4,zoom*k))};
}
