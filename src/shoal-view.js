import * as T from 'three';
import {unproject} from './coordinates.js';
import {depthAt} from './depth.js';

// Exercise aid only. Same nominal 10 m threshold as shallowHull. Unknown
// soundings are never treated as zero, or used to draw a closing contour.
const STEP=16, HALF=192, N=2*HALF+1, STRIDE=24, SIDE=N*STEP;
const offset=(x,z)=>2*(z*N+x);

// Rolling, north-up RG8 grid. Red encodes signed depth around 10 m, green
// validity. Retain the overlap and sample only newly exposed strips at sea.
export function shoalGrid(read=depthAt){
  let data=new Uint8Array(N*N*2),spare=data.slice(),last,coast;
  const grid={data,segments:[],anchors:[],update};
  function update(own,index){
    const x0=(Math.round(own.x/STEP/STRIDE)*STRIDE-HALF)*STEP;
    const z0=(Math.round(own.z/STEP/STRIDE)*STRIDE-HALF)*STEP;
    if(last&&coast===index&&x0===last.x&&z0===last.z)return false;
    const dx=last&&coast===index?(x0-last.x)/STEP:N;
    const dz=last&&coast===index?(z0-last.z)/STEP:N;
    [data,spare]=[spare,data];
    for(let j=0;j<N;j++){
      const z=z0+j*STEP;
      for(let i=0;i<N;i++){
        const k=offset(i,j);
        if(i+dx>=0&&i+dx<N&&j+dz>=0&&j+dz<N){
          const from=offset(i+dx,j+dz);
          data[k]=spare[from];data[k+1]=spare[from+1];continue;
        }
        const x=x0+i*STEP,p={x,z};
        const d=read(unproject(p));
        if(!(d>0)||!Number.isFinite(d)||index.outside(p)||(d<=10&&index.inland(x,z))){
          data[k]=data[k+1]=0;continue;
        }
        data[k]=d<=10?Math.max(0,127-Math.round(12*(10-d))):Math.min(255,128+Math.round(12*(d-10)));
        data[k+1]=255;
      }
    }
    coast=index;last={x:x0,z:z0};grid.data=data;grid.origin=last;
    const {segments,anchors}=grid;
    segments.length=anchors.length=0;
    let count=0;
    // March the same bilinear grid used by the sea overlay. Ignore cells
    // touching missing data, including mixed land/water coastline cells.
    for(let j=0;j<N-1;j++)for(let i=0;i<N-1;i++){
      const k=offset(i,j),l=k+2*N;
      if(!data[k+1]||!data[k+3]||!data[l+1]||!data[l+3])continue;
      const a=data[k]-127.5,b=data[k+2]-127.5,c=data[l+2]-127.5,d=data[l]-127.5;
      if(Math.min(a,b,c,d)>0)continue;
      count++;
      const x=x0+i*STEP,z=z0+j*STEP;
      if(Math.max(a,b,c,d)<0){
        if(i%6===0&&j%6===0)anchors.push(x,z);
        continue;
      }
      const cuts=[];
      if((a<0)!==(b<0))cuts.push([x+STEP*a/(a-b),z]);
      if((b<0)!==(c<0))cuts.push([x+STEP,z+STEP*b/(b-c)]);
      if((c<0)!==(d<0))cuts.push([x+STEP*d/(d-c),z+STEP]);
      if((d<0)!==(a<0))cuts.push([x,z+STEP*a/(a-d)]);
      if(cuts.length===4&&a*c<b*d)cuts.push(cuts.shift());
      for(let n=0;n<cuts.length;n+=2)segments.push(...cuts[n],...cuts[n+1]);
    }
    grid.valid=count>0;
    return true;
  }
  return grid;
}

const range=`
  uniform vec2 boat;
  float visibility(vec2 p){return 1.-smoothstep(2470.,2840.,distance(p,boat));}
`;
const tint=`
  ${range}
  uniform sampler2D chart;
  uniform vec2 origin;
  varying vec3 wp;
  void main(){
    vec2 v=texture2D(chart,(wp.xz-origin)/${SIDE.toFixed(1)}).rg;
    float edge=clamp(1.7*fwidth(v.r),.006,.11);
    float fade=visibility(wp.xz);
    if(fade<=0.||v.g<.999||v.r>.5)discard;
    float rim=1.-smoothstep(.0,edge,.5-v.r);
    gl_FragColor=vec4(1.,.125+.12*rim,.11,fade*(.215+.51*rim));
  }
`;
// Wider at long range to keep the marker readable. The screen label and
// the mesh share a height model; no part of it changes safetyScan.
const WALL_SLOPE=.083, WALL_MIN=6, WALL_MAX=105;
const wallVertex=`
  varying float rise,nearFade;
  varying vec2 point;
  void main(){
    point=position.xz;
    rise=position.y;
    float d=distance(point,cameraPosition.xz);
    nearFade=smoothstep(4.,38.,d);
    float height=clamp(d*${WALL_SLOPE},${WALL_MIN.toFixed(1)},${WALL_MAX.toFixed(1)});
    vec3 p=vec3(point.x,mix(-1.6,height,rise),point.y);
    gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*(p-cameraPosition),1.);
  }
`;
const wallFragment=`
  ${range}
  varying float rise,nearFade;
  varying vec2 point;
  void main(){
    // Stable world-space strands across neighbouring contour segments.
    // Keep the waterline luminous; the transparent top reveals the skyline.
    float fade=visibility(point)*nearFade;
    if(fade<.001)discard;
    float y=clamp(rise,0.,1.);
    float aa=clamp(fwidth(y),.004,.06);
    float foot=1.-smoothstep(.0,.24,y);
    float line=1.-smoothstep(.006,.02+aa,abs(y-.105));
    vec2 uv=vec2(dot(point,vec2(.077,.064)),dot(point,vec2(-.054,.091)));
    float strand=.5+.25*(sin(uv.x+sin(uv.y*.6))+sin(uv.y-.9));
    float taper=1.-smoothstep(.18+.15*strand,1.,y);
    float glow=pow(strand,3.)*taper;
    float wash=1.-smoothstep(.0,.52,abs(y-.16));
    float stripe=1.-smoothstep(.015,.06+aa,abs(y-.29));
    float signal=.7*line+.22*stripe+.32*glow;
    vec3 rgb=vec3(1.,.10,.15)+signal*vec3(0.,.81,.49);
    float alpha=taper*(.22+.29*wash+.22*foot)+.41*signal;
    gl_FragColor=vec4(rgb,fade*min(alpha,.96));
  }
`;

export function makeShoals(scene,env){
  const grid=shoalGrid(),chart=new T.DataTexture(grid.data,N,N,T.RGFormat);
  chart.minFilter=chart.magFilter=T.LinearFilter;
  const boat={value:new T.Vector2()},origin={value:new T.Vector2()};
  const root=new T.Group();
  root.visible=false;scene.add(root);
  // Reuse the water's exact vertex transform and geometry. The decal follows
  // the swell and passes the depth test only on visible water, never hulls.
  const sea=env.water;
  const wash=new T.Mesh(sea.geometry,new T.ShaderMaterial({
    uniforms:{...env.uniforms,boat,origin,chart:{value:chart}},
    transparent:true,depthWrite:false,vertexShader:sea.material.vertexShader,fragmentShader:tint
  }));
  wash.rotation.copy(sea.rotation);wash.renderOrder=2;
  const wall=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({
    uniforms:{boat},side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:wallVertex,fragmentShader:wallFragment
  }));
  wall.material.forceSinglePass=true;
  wall.frustumCulled=false;wall.renderOrder=3;
  root.add(wash,wall);
  const label=document.createElement('div'),projected=new T.Vector3();
  label.className='shoalLabel';label.hidden=true;
  document.getElementById('labels').append(label);
  function refresh(){
    chart.image.data=grid.data;chart.needsUpdate=true;
    origin.value.set(grid.origin.x-STEP/2,grid.origin.z-STEP/2);
    const a=grid.segments,length=a.length/4*18;
    wall.visible=length>0;
    if(!length)return;
    let attr=wall.geometry.attributes.position;
    if(!attr||attr.array.length<length){
      wall.geometry.dispose();
      wall.geometry=new T.BufferGeometry();
      attr=new T.BufferAttribute(new Float32Array(18*2**Math.ceil(Math.log2(length/18))),3);
      wall.geometry.setAttribute('position',attr.setUsage(T.DynamicDrawUsage));
    }
    for(let i=0,j=0;i<a.length;i+=4){
      const x=a[i],z=a[i+1],u=a[i+2],v=a[i+3];
      attr.setXYZ(j++,x,0,z);attr.setXYZ(j++,u,0,v);attr.setXYZ(j++,x,1,z);
      attr.setXYZ(j++,x,1,z);attr.setXYZ(j++,u,0,v);attr.setXYZ(j++,u,1,v);
    }
    attr.needsUpdate=true;
    wall.geometry.setDrawRange(0,length/3);
  }
  function update(sim,clean){
    // The historic Ondo design section cannot define a present-day 10 m contour.
    if(clean||sim.mode==='ondoKure'){root.visible=false;label.hidden=true;return;}
    if(grid.update(sim.own,sim.coast))refresh();
    root.visible=grid.valid;
    if(!root.visible){label.hidden=true;return;}
    boat.value.set(sim.own.x,sim.own.z);
    wash.position.copy(sea.position);
  }
  function mark(camera,en,blocked,drawn,used,canvas){
    if(!root.visible)return;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    let best=Infinity,px,py;
    function consider(x,z,edge){
      const d=Math.hypot(x-boat.value.x,z-boat.value.y);
      if(d>2670)return;
      const height=edge?Math.min(WALL_MAX,Math.max(WALL_MIN,WALL_SLOPE*Math.hypot(x-camera.position.x,z-camera.position.z))) * .76:0;
      projected.set(x,height,z).project(camera);
      if(projected.z<0||projected.z>1)return;
      const u=(1+projected.x)*.5*w,v=(1-projected.y)*.5*h;
      if(u<85||u>w-85||v<Math.min(118,.2*h)||v>h*.73||blocked(u,v))return;
      if(drawn.some(p=>Math.abs(p.x-u)<134&&Math.abs(p.y-v)<37))return;
      const score=d+360*Math.abs(projected.x)+(edge?0:350)+(used.some(x=>Math.abs(x-u)<141)?1600:0);
      if(score<best){best=score;px=u;py=v;}
    }
    const {segments,anchors}=grid;
    for(let i=0;i<segments.length;i+=4)consider(segments[i],segments[i+1],true);
    for(let i=0;i<anchors.length;i+=2)consider(anchors[i],anchors[i+1],false);
    if(best===Infinity){label.hidden=true;return;}
    const text=en?'CAUTION  ·  10 m contour':'浅瀬注意　10 m等深線';
    if(label.textContent!==text)label.textContent=text;
    label.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px) translate(-50%,-100%)';
    label.hidden=false;
  }
  function dispose(){
    label.remove();root.removeFromParent();chart.dispose();wall.geometry.dispose();
    wall.material.dispose();wash.material.dispose();
  }
  return {root,grid,update,mark,dispose};
}
