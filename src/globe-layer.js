import {globeProjection,sunPosition,smooth,restricted} from './globe-geo.js';
import {longitude,latitude,rad} from './watch-geo.js';

// Analytic orthographic sphere: no seam, no polygon edges near the limb.
const frag=`
varying vec2 st;
uniform vec2 aspect;
uniform vec3 east,north,front,sun;
uniform float lightReady;
uniform sampler2D dayImg,nightImg;
float hash(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
}
void main(){
 vec2 p=(st-.5)*aspect;
 float r=length(p),aa=max(.000001,fwidth(r));
 vec2 cell=gl_FragCoord.xy/23.;
 float star=hash(floor(cell));
 vec3 bg=mix(vec3(.00055,.0012,.003),vec3(.003,.011,.027),exp(-2.*max(0.,r-.9)));
 bg+=step(.83,star)*(.025+.28*pow(star,60.))*(1.-smoothstep(.008,.066,length(fract(cell)-.15-.7*vec2(star,fract(star*51.)))));
 vec3 n=normalize(front*sqrt(max(0.,1.-r*r))+p.x*east+p.y*north);
 float sunlit=dot(n,sun);
 float day=smoothstep(-.16,.23,sunlit);
 vec2 ll=vec2(atan(n.x,n.z),asin(clamp(n.y,-1.,1.)));
 vec2 uv=ll*vec2(.15915494309,.31830988618)+.5;
 vec2 dx=dFdx(uv),dy=dFdy(uv);
 dx.x-=round(dx.x);dy.x-=round(dy.x);
 vec3 rgb=textureGrad(dayImg,uv,dx,dy).rgb;
 vec3 city=textureGrad(nightImg,uv,dx,dy).rgb*lightReady;
 vec3 land=pow(rgb,vec3(2.18));
 float glow=pow(max(0.,1.-abs(r-1.)),90.);
 vec3 blue=vec3(.07,.42,.98);
 vec3 shade=land*vec3(.042,.077,.14)+vec3(.0014,.005,.014);
 vec3 c=mix(shade,land*(.65+max(0.,sunlit)*.60)+vec3(.003,.014,.025),day);
 c+=city*vec3(1.85,1.07,.52)*(1.-day);
 c+=vec3(.11,.045,.019)*(1.-smoothstep(0.,.14,abs(sunlit)))*.36;
 c+=blue*(pow(min(r,1.),14.)*.19+.50*glow)*(.14+.86*day);
 bg+=blue*(.16*glow+.034*pow(max(0.,2.-r),23.))*(.19+.81*day);
 gl_FragColor=vec4(mix(c,bg,smoothstep(1.-aa,1.+aa,r)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`;
export function orbitLayer(T,renderer,signal,update){
 const scene=new T.Scene(),eye=new T.PerspectiveCamera();
 const sky=new T.PlaneGeometry(2,2);
 const U={};
 for(const key of ['east','north','front','sun'])U[key]={value:new T.Vector3()};
 U.aspect={value:new T.Vector2()};U.lightReady={value:0};
 U.dayImg={value:null};U.nightImg={value:null};
 const mat=new T.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:frag});
 const mesh=new T.Mesh(sky,mat);mesh.frustumCulled=false;scene.add(mesh);
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMappingExposure=1.05;
 const textures=[];
 let high=false,failed=false,full=false;
 async function read(key){
   try{
     const src=await T.earth(key);
     if(signal.aborted)return;
     const img=new Image();img.src=src;await img.decode();if(signal.aborted)return;
     if(key==='low'&&full)return;
     const tex=new T.CanvasTexture(img);
     tex.wrapS=T.RepeatWrapping;tex.anisotropy=2;
     textures.push(tex);
     if(key==='lights'){U.nightImg.value=tex;U.lightReady.value=1;}
     else{U.dayImg.value=tex;if(key==='high')full=true;}
     update();
   }catch{failed=true;update();}
 }
 read('low');read('lights');
 signal.addEventListener('abort',()=>{sky.dispose();mat.dispose();for(const tex of textures)tex.dispose();},{once:true});
 let prior='';
 function draw(cam,clock){
   if(cam.zoom>3.25&&!high){high=true;read('high');}
   const pr=globeProjection(cam);
   const size=cam.width+' '+cam.height;
   if(size!==prior){
     renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(cam.width,cam.height,false);prior=size;
   }
   for(const key of ['east','north','front'])U[key].value.fromArray(pr[key]);
   U.aspect.value.set(cam.width/pr.r,cam.height/pr.r);U.sun.value.fromArray(sunPosition(clock));
   renderer.render(scene,eye);
   return {...pr,ready:!!U.dayImg.value,failed,full};
 }
 return {draw,reset(){prior='';}};
}

// A tapered line in the actual projected COG, increasingly dim with report age.
export function traces(ctx,projection,ships,clock,zoom){
 const hits=[];
 for(const ship of ships){
   const lon=longitude(ship.x),lat=latitude(ship.y);
   if(restricted(lon,lat))continue;
   const xy=projection.project(lon,lat);if(!xy)continue;
   const [x,y]=xy;if(x<0||y<0||x>ctx.canvas.width||y>ctx.canvas.height)continue;
   const a=ship.cog*rad,missing=ship.observed&&ship.reportedCog==null;
   const end=projection.project(lon+.001*Math.sin(a)/Math.max(.01,Math.cos(lat*rad)),lat+.001*Math.cos(a));
   if(!end)continue;
   const angle=Math.atan2(end[1]-y,end[0]-x),len=11+smooth((zoom-3)/7)*8;
   ctx.save();ctx.translate(x,y);ctx.rotate(missing?0:angle);
   ctx.globalAlpha=ship.observed?Math.max(.23,1-(clock-ship.seen)/2400000):.8;
   ctx.lineWidth=1.8;ctx.strokeStyle=ship.color;
   if(missing){ctx.strokeRect(-2.5,-2.5,5,5);}
   else{
     const trail=ctx.createLinearGradient(-len,0,1,0);
     trail.addColorStop(0,'transparent');trail.addColorStop(.73,ship.color);trail.addColorStop(1,'#f0ffff');
     ctx.shadowBlur=4;ctx.shadowColor=ship.color;
     ctx.fillStyle=trail;ctx.beginPath();ctx.moveTo(-len,0);ctx.lineTo(-1,-1.6);ctx.lineTo(2,0);ctx.lineTo(-1,1.6);ctx.fill();
   }
   ctx.restore();
   hits.push({ship,x,y,u:len*Math.cos(angle),v:len*Math.sin(angle),beam:4,length:len,up:0});
 }
 return hits;
}
