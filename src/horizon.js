// Distant terrain on the WGS84 ellipsoid. The local chart stays in metres.
// Store ECEF offsets from a nearby origin to keep sufficient float precision.
import * as T from 'three';
import dem from '../data/west-dem.json' with {type:'json'};
import {unproject} from './coordinates.js';

const R=Math.PI/180, A=6378137, E2=.00669437999014;
export const summit={lon:138+43/60+39/3600,lat:35+21/60+39/3600,height:3776};
function ecef(lon,lat,h=0){
  const l=lon*R,p=lat*R,s=Math.sin(p),c=Math.cos(p),n=A/Math.sqrt(1-E2*s*s);
  return new T.Vector3((n+h)*c*Math.cos(l),(n+h)*c*Math.sin(l),(n*(1-E2)+h)*s);
}
function basis(lon,lat){
  const a=lon*R,b=lat*R,s=Math.sin(a),c=Math.cos(a),u=Math.sin(b),v=Math.cos(b);
  return new T.Matrix3().set(-s,c,0,v*c,v*s,u,u*c,u*s,-v);
}
const origin=ecef(139.75,35.25),peak=ecef(summit.lon,summit.lat,summit.height);
export function fujiDirection(point,height=0){
  const {lon,lat}=unproject(point);
  const d=peak.clone().sub(ecef(lon,lat,height)).applyMatrix3(basis(lon,lat));
  const metres=Math.hypot(d.x,d.z);
  return {bearing:(Math.atan2(d.x,-d.z)/R+360)%360,metres,altitude:Math.atan2(d.y,metres)/R};
}

export function addHorizon(scene,env){
  const {lon,lat,h}=dem,n=lon.length;
  const vertices=new Float32Array(h.length*3),indices=[];
  for(let i=0;i<h.length;i++){
    const x=i%n,y=Math.floor(i/n);
    ecef(lon[x],lat[y],h[i]).sub(origin).toArray(vertices,i*3);
    if(!x||!y||!(h[i]+h[i-1]+h[i-n]+h[i-n-1]))continue;
    indices.push(i-n-1,i-1,i,i-n-1,i,i-n);
  }
  const geom=new T.BufferGeometry();
  geom.setAttribute('position',new T.BufferAttribute(vertices,3));
  geom.setAttribute('elevation',new T.Float32BufferAttribute(h,1));
  geom.setIndex(indices);geom.computeVertexNormals();
  const u={
    frame:{value:new T.Matrix3()},eye:{value:new T.Vector3()},snow:{value:2400},
    rangeM:{value:100000},day:env.uniforms.daylight,cloud:env.uniforms.cloudCover,
    solarDir:env.uniforms.solarDir,noiseMap:env.uniforms.tex
  };
  const surface=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,
    vertexShader:`
      attribute float elevation;
      uniform mat3 frame;
      uniform vec3 eye;
      varying float height,range;
      varying vec3 slope;
      varying vec2 grid;
      void main(){
        vec3 ray=frame*(position-eye);
        slope=normalize(frame*normal);
        height=elevation;
        range=length(ray);
        grid=position.xy+position.z*vec2(.4,-.27);
        vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*ray,1.);
        // Give far peaks their own depth interval so the nearest ridge
        // occludes those behind it without enlarging the main frustum.
        clip.z=clip.w-200.;
        gl_Position=clip;
      }`,
    fragmentShader:`
      uniform float day,cloud,rangeM,snow;
      uniform vec3 solarDir;
      uniform sampler2D noiseMap;
      varying float height,range;
      varying vec3 slope;
      varying vec2 grid;
      void main(){
        if(height<2.0||range<900.)discard;
        vec3 normalW=normalize(slope);
        if(normalW.y<0.)normalW=-normalW;
        vec3 detail=texture2D(noiseMap,grid*.00019).rgb;
        float sun=clamp(dot(normalW,solarDir),0.,1.);
        float light=.5+.5*sun;
        float gullies=(detail.g-.5)*.18+(detail.r-.5)*.07;
        float snowCap=smoothstep(snow-140.,snow+250.,height+(normalW.y-.82)*1400.+gullies*1900.);
        vec3 rock=mix(vec3(.108,.207,.252),vec3(.222,.297,.40),smoothstep(700.,2200.,height));
        vec3 ice=mix(vec3(.49,.605,.762),vec3(1.,.992,.962),smoothstep(.29,.91,sun));
        vec3 col=mix(rock*light,ice,snowCap)+gullies*.33;
        float air=clamp(.20+.45*range/110000.+.20*cloud-.12*smoothstep(800.,3300.,height),.0,.92);
        col=mix(col,vec3(.762,.858,.94),air);
        float fade=smoothstep(.35,1.1,rangeM/range)*(1.-smoothstep(.71,1.,cloud));
        fade*=smoothstep(5.,175.,height);
        if(fade<.004)discard;
        col=mix(vec3(.032,.059,.102),col,day);
        gl_FragColor=vec4(col,fade);
      }`
  });
  // Draw immediately after the sky, before the mapped coast. The local
  // coast, buildings, ship and marks always win over this backdrop.
  surface.blending=T.CustomBlending;
  surface.blendSrc=T.SrcAlphaFactor;surface.blendDst=T.OneMinusSrcAlphaFactor;
  const mesh=new T.Mesh(geom,surface);
  mesh.name='Western ridges · GSI DEM';
  mesh.renderOrder=-8;mesh.frustumCulled=false;
  mesh.onAfterRender=renderer=>renderer.clearDepth();
  scene.add(mesh);
  return (camera,wx,epoch,plan)=>{
    const p=camera.position;
    mesh.visible=!plan && p.y<2000 && (wx?.visibility??100000)>4500;
    if(!mesh.visible)return;
    const {lon,lat}=unproject(p);
    u.frame.value.copy(basis(lon,lat));
    u.eye.value.copy(ecef(lon,lat,p.y).sub(origin));
    u.rangeM.value=wx?.visibility??125000;
    const m=new Date(epoch+32400000).getUTCMonth();
    u.snow.value=[2380,2220,2110,2030,2360,2750,3370,4210,4100,3150,2790,2450][m];
  };
}
