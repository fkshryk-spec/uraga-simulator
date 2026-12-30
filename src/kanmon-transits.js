import {METRES_PER_NM} from './units.js';
import * as T from 'three';
import {kanmonTransits as inventory} from '#area-data';
import {project} from './coordinates.js';
import {kanmonHeight} from './kanmon-terrain.js';
import {daylight} from './marks.js';
import {leadingForm} from './site-forms.js';

const mark=m=>({...m,...project(m.lon,m.lat)});
// The chart projection is anisotropic. Use the same projected pair for the
// bearing comparison, cross-track distance and rendering, with the published
// true bearing retained separately for the instruments.
function projectTransit(pair){
  const front=mark(pair.front),rear=mark(pair.rear);
  const x=rear.x-front.x,z=rear.z-front.z,d=Math.hypot(x,z);
  return {...pair,front,rear,ux:x/d,uz:z/d};
}

export const kanmonTransits=[];
export function prepareKanmonTransits(){
  for(let i=kanmonTransits.length;i<inventory.length;i++)kanmonTransits.push(projectTransit(inventory[i]));
}
prepareKanmonTransits();

// These gates only decide which pair to identify in the HUD. They are not
// published luminous sectors or navigational limits.
export function transitFor({x,z,heading}){
  if(!Number.isFinite(heading))return null;
  let selected=null,best=Infinity;
  const east=Math.sin(heading),south=-Math.cos(heading);
  for(const t of kanmonTransits){
    const dx=t.front.x-x,dz=t.front.z-z,alignment=east*t.ux+south*t.uz;
    const along=dx*t.ux+dz*t.uz,offset=dx*t.uz-dz*t.ux;
    if(along<100||along>6200||alignment<.82||dx*east+dz*south<0)continue;
    if(Math.abs(offset)>Math.min(660,100+.15*along))continue;
    const score=Math.abs(offset)/Math.max(along,600)+.000018*along+2*(1-alignment);
    if(score<best){best=score;selected={...t,offset,along};}
  }
  return selected;
}

// Each tower is a single static mesh. Its origin is the centre of the lamp,
// and local +Z points seaward, along the reverse of the transit.
function tower(height,id,rear,material){
  const vertices=[],colors=[],white=0xf6f6ec,edge=0x62727b,base=0x9a9c95;
  const col=new T.Color();
  function tri(a,b,c,tint){
    vertices.push(...a,...b,...c);col.setHex(tint);
    for(let i=0;i<3;i++)colors.push(col.r,col.g,col.b);
  }
  function quad(a,b,c,d,tint){tri(a,b,c,tint);tri(c,d,a,tint);}
  function tube(y0,y1,r0,r1,tint,n=12){
    const p=(i,y,r)=>[Math.sin(i*2*Math.PI/n)*r,y,Math.cos(i*2*Math.PI/n)*r];
    for(let i=0;i<n;i++){
      const a=p(i,y0,r0),b=p(i+1,y0,r0),c=p(i+1,y1,r1),d=p(i,y1,r1);
      quad(a,b,c,d,tint);
      tri([0,y1,0],d,c,tint);
    }
  }
  function beam(a,b,r,tint){
    const u=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize();
    const v=new T.Vector3(Math.abs(u.x)<.9?1:0,Math.abs(u.x)<.9?0:1,0);
    v.cross(u).normalize().multiplyScalar(r);
    const w=new T.Vector3().crossVectors(v,u);
    const corners=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>
      new T.Vector3(...p).addScaledVector(v,i).addScaledVector(w,j).toArray());
    const c=corners(a),d=corners(b);
    for(let i=0;i<4;i++)quad(c[i],d[i],d[(i+1)%4],c[(i+1)%4],tint);
  }
  tube(-height-2,-height+.44,2.52,2.26,base);
  if((id==='shimonoseki'&&rear)||id==='oseto-no-2'){
    const count=Math.ceil(height/3.6),dy=(height-2.3)/count;
    const p=(i,j)=>[i%4<2?-1.17:1.17,-height+dy*j,i%4===0||i%4===3?-1.17:1.17];
    for(let i=0;i<4;i++){
      beam(p(i,0),p(i,count),.17,white);
      for(let j=0;j<count;j++){
        beam(p(i,j),p(i+1,j+1),.078,white);
        beam(p(i+1,j),p(i,j+1),.078,white);
      }
    }
  }else tube(-height,-2.3,1.84,1.34,white);
  tube(-2.42,-2.03,2.12,2.12,white);
  tube(-2.03,1.45,.55,.55,edge);
  tube(-1.21,-1.13,2,2,white);
  for(let i=0;i<10;i++){
    const x=1.95*Math.sin(i*Math.PI/5),z=1.95*Math.cos(i*Math.PI/5);
    beam([x,-2,z],[x,-1.15,z],.055,white);
  }
  // Approximate dayboards and horizontal light bars, with dark backing.
  const diamond=id==='shimonoseki'&&rear;
  const sign=rear&&id!=='oseto-no-1'?-1:1;
  const panel=(s,z,color)=>{
    const a=[0,s*sign,z],b=[-s,-s*.76*sign,z],c=[s,-s*.76*sign,z];
    if(diamond)quad(a,[-s,0,z],[0,-s*sign,z],[s,0,z],color);
    else tri(a,b,c,color);
  };
  panel(2.35,1.08,white);panel(1.88,1.12,0x394346);
  for(let j=-2;j<=2;j++){
    const y=.28*j,r=diamond?1.56-Math.abs(y):.93-.49*y*sign;
    quad([-r,y-.089,1.15],[r,y-.089,1.15],[r,y+.089,1.15],[-r,y+.089,1.15],0xffcf43);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  g.computeVertexNormals();
  return new T.Mesh(g,material);
}

export function addTransits(root){
  const group=new T.Group();
  group.name='Kanmon leading lights';group.visible=false;root.add(group);
  const towers=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  const lamps=[],positions=[],directions=[],ranges=[];
  const geo=new T.BufferGeometry();
  const glow=new T.ShaderMaterial({
    transparent:true,depthWrite:false,toneMapped:false,
    uniforms:{day:{value:1},dpi:{value:Math.min(2,globalThis.devicePixelRatio||1)}},
    vertexShader:`
      attribute vec2 axis;
      attribute float reach;
      uniform float dpi,day;
      varying float alpha;
      void main(){
        vec3 toEye=cameraPosition-position;
        float d=max(length(toEye),.01);
        float angle=dot(toEye.xz/d,axis);
        // Artistic falloff only. The reference does not give sector widths.
        alpha=smoothstep(.82,.998,angle)*(1.-smoothstep(.68*reach,reach,d));
        alpha*=mix(1.,.73,day);
        gl_Position=projectionMatrix*viewMatrix*vec4(position+2.35*toEye/d,1.);
        gl_PointSize=clamp(7.+6400./d,7.,38.)*dpi;
      }`,
    fragmentShader:`
      varying float alpha;
      uniform float day;
      void main(){
        float r=length(gl_PointCoord-vec2(.5))*2.;
        if(r>1.||alpha<.001)discard;
        float core=1.-smoothstep(.12,.30,r);
        float haze=exp(-5.*r*r)*mix(.53,.16,day);
        gl_FragColor=vec4(mix(vec3(1.,.53,.008),vec3(1.,.88,.18),core),alpha*max(core,haze));
        #include <colorspace_fragment>
      }`
  });
  let loaded=false;
  function build(ground){
    for(const pair of kanmonTransits){
      for(const m of [pair.front,pair.rear]){
        const {x,z}=m;
        // Beyond the visible tile ring the high-resolution DEM is still
        // available. Avoid anchoring far lights to the unloaded sea plane.
        const meshHeight=ground?.(x,z);
        const base=meshHeight>2.1?meshHeight:Math.max(2.1,kanmonHeight(x,z,2.1));
        // Keep at least six metres above the sampled mesh if DEM and the
        // approximate light position conflict. Do not change the source data.
        const y=Math.max(m.height,base+6);
        const mesh=tower(y-base,pair.id,m===pair.rear,towers);
        mesh.position.set(x,y,z);mesh.rotation.y=Math.atan2(-pair.ux,-pair.uz);
        mesh.name=m.name;group.add(mesh);
        leadingForm(group,mesh,lamps.length,m.height,y-base);
        lamps.push(mesh);
        positions.push(x,y,z);directions.push(-pair.ux,-pair.uz);ranges.push(METRES_PER_NM*m.rangeNm);
      }
    }
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('axis',new T.Float32BufferAttribute(directions,2));
    geo.setAttribute('reach',new T.Float32BufferAttribute(ranges,1));
    const lights=new T.Points(geo,glow);
    lights.name='Kanmon fixed yellow';group.add(lights);
    loaded=true;
  }
  return (sim,camera,clean,ground)=>{
    const eye=camera.position;
    const centre=kanmonTransits[1].front;
    group.visible=eye.y<1700&&Math.hypot(eye.x-centre.x,eye.z-centre.z)<31000;
    if(!group.visible)return;
    if(!loaded)build(ground);
    for(const tower of lamps)tower.visible=tower.position.distanceTo(eye)<12500;
    // F Y is steady. The HUD visibility switch does not hide real structures.
    glow.uniforms.day.value=daylight(sim.epoch+sim.time*1000,eye);
  };
}
