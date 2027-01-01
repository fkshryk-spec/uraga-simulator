import {portPaint} from './paint.js';
import {portForm,portRound} from './pier-parts.js';
import {bollardLayout} from './line-stations.js';
import {breakwaters,kurama} from './izu-breakwaters.js';

// GSI optimal_bvmap-v1 WA faces in chart.ports and BldA footprints near the pier.
// TMG facility inventory 09ritour7 pp.205–206, Aogashima Village brochure p.4.
// Function of individual footprints, superstructure, colours and fittings are
// illustrative. No navigational lights, new collision shapes or berth permissions.
// Centre, approximate long axis, width, height, compass bearing, roof.
const terminals={
  takeshiba:[139.7629967,35.6544265,363,83,12,23.6,0x788b94],
  osanbashi:[139.64758,35.45155,401,65,10,33.5,0xa78760],
  motomachi:[139.352499,34.7519403,39,36,8,141,0xdde2db],
  okata:[139.3917459,34.7894509,30,25,10,134,0x6f8493],
  toshima:[139.275674,34.5316742,18,8,5,97,0x526770],
  niijima:[139.243125,34.369142,15,9,5,40,0x8a8067],
  nobushi:[139.215689,34.334796,22,11,5,60,0x526e78],
  kozushima:[139.131799,34.207985,48,29,8,111,0x76899a],
  miike:[139.563627,34.079762,26.1,28.7,13.7,-24.26,0x837c6a],
  mikura:[139.589323,33.895691,20,9,7.6,41,0x439e98],
  sokodo:[139.816438,33.122055,20,19,7.5,171,0x6a7b8b],
  aoga:[139.760019,32.447281,19,12,5,153,0x767879]
};
const stone=0xb5b0a3,ivory=0xe5e1d5,glass=0x3c525e,steel=0x5c6770,ochre=0xe1a638;

function batch(T,parent,name,cylinder=false,form='LowRise'){
  const rows=[],o=new T.Object3D(),up=new T.Vector3(0,1,0);
  function add(color){
    o.updateMatrix();
    rows.push([o.matrix.clone(),portPaint(new T.Color(color))]);
  }
  function box(x,y,z,w,h,d,color,pitch=0){
    o.position.set(x,y,z);o.rotation.set(0,0,pitch);
    o.scale.set(w,h,d);add(color);
  }
  function tilt(x,y,z,w,h,d,color,yaw,bank){
    o.position.set(x,y,z);o.rotation.set(bank,yaw,0,'YXZ');
    o.scale.set(w,h,d);add(color);
  }
  function rod(a,b,size,color){
    const p=new T.Vector3(...a),q=new T.Vector3(...b);
    o.position.lerpVectors(p,q,.5);o.scale.set(size,p.distanceTo(q),size);
    o.quaternion.setFromUnitVectors(up,q.sub(p).normalize());add(color);
  }
  function flush(){
    if(!rows.length)return;
    const shape=cylinder?portRound(T,'Post',.5,.5,1):portForm(T,form);
    const relief=['Revetment','Basalt','WaveArmour'].includes(form);
    const m=new T.InstancedMesh(shape,new T.MeshLambertMaterial({vertexColors:relief}),rows.length);
    rows.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color);});
    m.layers.enable(12);m.name=name;m.computeBoundingSphere();parent.add(m);
    return m;
  }
  return {box,rod,tilt,flush};
}

// A small estimated planting strip at Takeshiba, parallel to the ferry
// apron. The seaward four metres remain clear. Crown and cast shadow are
// independent comparisons, using the same irregular spacing and wind phase.
function promenade(T,parent,length,dry,y){
  const base=batch(T,parent,'promenade');
  const trees=[];
  for(const [lo,hi] of [[42,122],[187,289],[328,415]]){
    if(hi+7>=length)continue;
    for(let i=0;i<7;i++){
      const x=lo+(hi-lo)*(i+.5)/7+.92*Math.sin(lo+i*13.3),v=9.6+.38*Math.cos(i*7+lo);
      if(![x-5,x+5].every(u=>[.4,6,14].every(d=>dry(u,d)&&y(u,d)<3.06)))continue;
      const phase=x*.43;
      trees.push({x,v,phase,h:4.48+.59*Math.cos(x*.72),r:2.66+.41*Math.sin(phase)});
    }
    // Foundation supports only the landward side of the existing quay cap.
    if(trees.some(p=>p.x>=lo&&p.x<=hi)){
      base.box((lo+hi)/2,2.42,-8.45,hi-lo+12,1.16,10.7,0xb3ac9d);
    }
  }
  base.flush();
  if(!trees.length)return;
  let stems,crown,shadow;
  function grow(){
    const branches=batch(T,parent,'planters'),leaves=[];
    const {box,rod}=branches;
    for(const {x,v,h,r,phase} of trees){
      const z=-v;
      box(x,3.27,z,4.4,.54,2.48,0x908370);
      box(x,3.56,z,4.6,.15,2.63,0xc6bcaa);
      box(x,3.65,z,4.21,.08,2.29,0x655139);
      rod([x,3.56,z],[x+.18,h+2.44,z],.35,0x655541);
      for(let i=0;i<6;i++){
        const a=i*2.4+phase,dx=Math.sin(a),dz=Math.cos(a),up=.31*Math.sin(3.68*a);
        rod([x+.12,h+1.36+up,z],[x+dx*1.42,h+3.1+up,z+dz*1.25],.135,0x665740);
        leaves.push([x+dx*r*.55,h+3.36+up,z+dz*r*.54,r*.59,r*(.49+up*.25),r*.56,
          [0x508145,0x456c39,0x62853e,0x597a38,0x3a6339,0x4c6f33][i],phase+.24*i]);
        leaves.push([x+dx*r*.28,h+4.57+up,z+dz*r*.23,r*.5,r*.37,r*.46,
          [0x6f9545,0x89a950,0x689347][i%3],phase+.18*i]);
      }
      for(let i=0;i<9;i++){
        const a=i*2.4+phase;
        leaves.push([x+1.64*Math.cos(a),3.85+.09*Math.sin(a*3),z+.82*Math.sin(a),
          .59,.42,.43,i%3?0x578139:0x788c34,phase+.3*i]);
        if(Math.sin(a*2)>.12)leaves.push([x+1.64*Math.cos(a),4.22,z+.82*Math.sin(a),
          .24,.16,.24,Math.sin(a*5)>.4?0xe99990:0xe8c789,phase+.3*i]);
      }
    }
    stems=branches.flush();
    const geo=portForm(T,'Grove');
    crown=new T.InstancedMesh(geo,new T.MeshLambertMaterial({vertexColors:true}),leaves.length);
    const o=new T.Object3D();
    leaves.forEach(([x,h,z,w,a,d,color,phase],i)=>{
      o.position.set(x,h,z);o.scale.set(w,a,d);o.rotation.set(.21*Math.sin(phase),phase,.18*Math.cos(phase));
      o.updateMatrix();crown.setMatrixAt(i,o.matrix);crown.setColorAt(i,new T.Color(color));
    });
    crown.layers.enable(12);crown.name='plants';
    sway(crown,leaves.map(p=>p[7]),.16);
    parent.add(crown);
  }
  // Vertex animation stays within its own material. No extra scene lights,
  // shadow maps or per-frame instance matrix uploads.
  const clock={value:0};
  function sway(mesh,phases,amplitude){
    mesh.geometry.setAttribute('plantPhase',new T.InstancedBufferAttribute(new Float32Array(phases),1));
    mesh.material.customProgramCacheKey=()=>`izu-sway-${amplitude}`;
    mesh.material.onBeforeCompile=shader=>{
      shader.uniforms.izuTime=clock;
      shader.vertexShader='uniform float izuTime;attribute float plantPhase;\n'+shader.vertexShader
        .replace('#include <begin_vertex>',`#include <begin_vertex>
          transformed.x+=${amplitude.toFixed(3)}*(.3+.15*position.y)*sin(1.4*izuTime+plantPhase);
          transformed.z+=${amplitude.toFixed(3)}*.15*cos(1.92*izuTime+plantPhase);`);
    };
  }
  function shade(){
    // Soft-edged leaf clusters projected only onto the dry apron. Nearest
    // possible edge remains >0.5 m inland even under wind displacement.
    const patches=[];
    for(const {x,v,r,phase} of trees){
      for(let i=0;i<22;i++){
        const a=phase+i*2.4,t=r*Math.sqrt((i+.7)/22),size=.42+.47*(1+Math.sin(a*2.57));
        patches.push([x+1.1+t*Math.sin(a),-v+4.83+t*.86*Math.cos(a),size,phase+.25*i]);
      }
      patches.push([x+.59,-v+2.62,1.81,phase]);
    }
    const geometry=new T.CircleGeometry(1,9);
    geometry.rotateX(-Math.PI/2);
    const tint=[];
    for(let j=0;j<geometry.attributes.position.count;j++)tint.push(.035,.062,.104,j?.012:.48);
    geometry.setAttribute('color',new T.Float32BufferAttribute(tint,4));
    shadow=new T.InstancedMesh(geometry,new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false}),patches.length);
    const o=new T.Object3D();
    patches.forEach(([x,z,r,phase],i)=>{
      o.position.set(x,z>-3.5?3.074:3.064,z);o.scale.set(1.24*r,1,.89*r);
      o.rotation.y=.21*Math.sin(phase);o.updateMatrix();shadow.setMatrixAt(i,o.matrix);
    });
    shadow.name='shade';shadow.layers.enable(12);
    sway(shadow,patches.map(p=>p[3]),.34);
    parent.add(shadow);
  }
  return (plants,shadows)=>{
    if(plants&&!crown)grow();
    if(shadows&&!shadow)shade();
    if(crown)stems.visible=crown.visible=plants;
    if(shadow)shadow.visible=shadows;
    if(plants||shadows)clock.value=performance.now()*.001;
  };
}

// Local X runs along the surveyed face. v is positive towards land on either side.
function quay(T,parent,site,land,coast){
  const {a,dx,dz,length,side,key}=site;
  const root=new T.Group();
  root.position.set(a.x,0,a.z);root.rotation.y=-Math.atan2(dz,dx);
  parent.add(root);
  site.deck=root;
  const z=v=>-side*v;
  const at=(x,v)=>[a.x+dx*x-dz*z(v),a.z+dz*x+dx*z(v)];
  const dry=(x,v)=>coast.inland(...at(x,v));
  const y=(x,v)=>land.ground(...at(x,v));
  if(key==='takeshiba')site.prom=promenade(T,root,length,dry,y);
  const posts=batch(T,root,'bollards',true),wall=batch(T,root,'fenders');
  // For remote harbour views only. Near the player, berth-hardware provides
  // the actual line terminals and fenders at the same three-metre coping.
  const {count,cap}=bollardLayout({x:0,z:0,u:length,v:0});
  for(let i=0;i<count;i++){
    const x=length*(i+.5)/count;
    if(!dry(x,1))continue;
    const h=3;
    posts.box(x,h+.06,z(1),.87,.27,.87,0x43474a);
    posts.box(x,h+.38,z(1),.43,.64,.43,0x2a3135);
    posts.box(x,h+.72,z(1),.74,.14,.74,cap);
    wall.box(x,h*.42,z(.24),1.33,h*.9+.46,.5,0x242c30);
    wall.box(x,h-.15,z(.32),2,.34,.63,ochre);
    wall.box(x,h-.14,z(.32),.5,.37,.65,0x26292c);
  }
  site.remote=[posts.flush(),wall.flush()].filter(Boolean);
  // The distribution of freight plant and protection blocks is indicative.
  // Keep each footing on the surveyed dry side and the mooring face clear.
  if(key==='motomachi'){
    const crane=batch(T,root,'cargo-crane'),x=length*.57,v=z(23),h=Math.max(3,y(x,23)),green=0x317960;
    if(dry(x,23)&&dry(x+13,23)&&dry(x-21,23)){
      const {box,rod}=crane;
      for(const i of [-1,1])for(const j of [-1,1]){
        box(x+i*3.4,h+.2,v+j*3.1,2.2,1.2,1.8,steel);
        rod([x+i*3.4,h+.4,v+j*3.1],[x+i*1.35,h+6.2,v+j*1.35],.86,green);
      }
      box(x,h+6.8,v,6,1.5,6,green);
      box(x+2.7,h+9.1,v,6.4,3.2,4.1,green);
      box(x-2,h+8.5,v+1.95,2.5,2.3,2.1,ivory);
      box(x-2,h+8.93,v+1.95,2.6,.9,2.25,glass);
      for(const i of [-1,1]){
        const W=v+1.21*i;
        rod([x+4,h+10,W],[x+3,h+21,W],.44,green);
        rod([x-1,h+9,W],[x+3,h+21,W],.4,green);
        rod([x+3,h+21,W],[x-21,h+24,W],.12,steel);
        for(const j of [0,1])rod([x-1,h+9+j*1.7,W],[x-21,h+23+j*1.7,W],.32,green);
        for(let j=0;j<10;j++)rod([x-1-j*2,h+9+j*1.4+j%2*1.7,W],[x-3-j*2,h+10.4+j*1.4+(1-j%2)*1.7,W],.2,green);
      }
      box(x-21,h+24,v,1.2,1.8,3,green);
      rod([x-21,h+24,v],[x-21,h+11,v],.1,steel);
      box(x-21,h+10.5,v,.9,1.2,.95,ochre);
      crane.flush();
    }
  }
  if(key==='mikura'||key==='miike'){
    const units=batch(T,root,'armour-units',false,'WaveArmour');
    const walls=batch(T,root,'revetment-panels',false,'Revetment');
    site.wave=breakwaters(site,batch(T,root,'wave-guard',false,'Plate'),dry,y,units,walls);
    site.units=units.flush();site.panels=walls.flush();
    if(key==='miike')site.reef=kurama(site,batch(T,root,'kurama-ne',false,'Basalt'),dry,y);
  }
  // A boat hoist rather than a container gantry. Stow the boom parallel
  // to the quay, so it never extends into the vessel's approach.
  if(key==='aoga'){
    const crane=batch(T,root,'boat-hoist'),x=length*.29,v=z(8),h=y(x,8);
    if(dry(x,8)){
      const {box,rod}=crane;
      box(x,h+.7,v,5,2,4,stone);box(x,h+4,v,2,6,2,ochre);
      box(x,h+7.3,v,8,1.3,3,ochre);box(x-3,h+8.6,v,3,1.4,3,steel);
      box(x+1,h+8.9,v,2.4,2,2.3,ivory);box(x+1.2,h+9,v,2.1,1.3,2.4,glass);
      for(const s of [-1,1]){
        const w=v+s*.72;
        rod([x-3,h+8,w],[x,h+14,w],.25,ochre);
        rod([x+2,h+8,w],[x,h+14,w],.25,ochre);
        rod([x,h+14,w],[x+17,h+19,w],.1,steel);
        rod([x+2,h+7.6,w],[x+17,h+19,w],.32,ochre);
        rod([x+2,h+9,w],[x+17,h+20.4,w],.27,ochre);
        for(let i=0;i<10;i++)rod([x+2+i*1.5,h+7.6+i*1.14+(i%2)*1.4,w],
          [x+3.5+i*1.5,h+8.74+i*1.14+(1-i%2)*1.4,w],.17,ochre);
      }
      rod([x+17,h+19,v-.85],[x+17,h+19,v+.85],.6,ochre);
      rod([x+17,h+19,v],[x+17,h+12,v],.1,steel);box(x+17,h+11.7,v,.73,.84,.69,ochre);
      crane.flush();
    }
  }
  return ()=>{
    const slabs=batch(T,root,'paving');
    const vertices=[],indices=[],shades=[];
    let start=1,idx=0;
    // Fade an irregular wash line across the expansion joints, sampling the
    // same ground for both surfaces. No per-frame textures or random flicker.
    const end=length-1;
    while(start<end){
      const w=Math.min(3.9+1.45*Math.sin(idx*3.76+length),end-start);
      const u=start+w/2;
      if(w>.12&&dry(start,.35)&&dry(u,3.4)&&dry(start+w,3.4)&&dry(start,3.4)){
        const h=Math.max(3,y(u,1.6)),slope=(Math.max(3,y(start+w,1.6))-Math.max(3,y(start,1.6)))/w;
        slabs.box(u,h-.077,z(1.86),w-.055,.22,3.24,[0xbab5a9,0xaba89d,0xb1aea6,0xb4afa5,0xaaa99f][idx%5],Math.atan(slope));
        for(let step=0;step<=4;step++){
          const x=start+w*step/4,atEdge=vertices.length/3;
          const wash=1+.27*Math.sin(x*.67)+.21*Math.sin(x*1.57)+.11*Math.cos(x*2.01);
          for(const edge of [0,1]){
            const v=edge?wash:.26;
            vertices.push(x,Math.max(h+(x-u)*slope,y(x,v))+.052,z(v));
            shades.push(.08,.13,.16,edge?.04:.61);
          }
          if(step)indices.push(atEdge-2,atEdge,atEdge+1,atEdge-2,atEdge+1,atEdge-1);
        }
      }
      start+=w;idx++;
    }
    const paving=slabs.flush();
    if(!indices.length)return {};
    const geom=new T.BufferGeometry();
    geom.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(shades,4));geom.setIndex(indices);
    const wet=new T.Mesh(geom,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,depthWrite:false}));
    wet.name='wet';wet.layers.enable(12);wet.material.forceSinglePass=true;root.add(wet);
    return {paving,wet};
  };
}

// Broad overhanging passenger shelter. The BldA polygon bounds the eaves,
// not a 40 m solid block. Estimated recess, ridge and seaward balcony.
function passengerHall(T,terminal,w,d){
  const {box,tilt,rod,flush}=batch(T,terminal,'terminal',false,'Plate');
  const snow=0xf0efe6;
  box(0,-.51,0,w-.35,1.72,d-.35,stone);
  box(0,2.14,0,w-6,4.36,d-6,ivory);
  box(0,4.37,0,w-1.3,.48,d-1.3,snow);
  box(0,6.2,0,w-9,3.58,d-9,glass);
  for(const s of [-1,1]){
    box(0,2.14,s*(d/2-2.92),w-6.3,2.98,.22,glass);
    box(0,1.77,s*(d/2-2.72),5,2.92,.24,0x2c6483);
    box(0,3.85,s*(d/2-1.5),9.4,.43,3.53,snow);
    box(s*(w/2-2.96),2.34,0,.14,2.3,d*.65,glass);
    box(0,5.46,s*(d/2-.89),w-1.27,.13,.15,steel);
    box(s*(w/2-.89),5.46,0,.13,.15,d-1.27,steel);
    for(let j=-5;j<=5;j++){
      const x=j*(w-4)/10,t=j*(d-4)/10;
      box(x,4.28,s*(d/2-1.94),.46,8.43,.47,snow);
      box(s*(w/2-1.94),4.28,t,.47,8.43,.46,snow);
    }
  }
  box(0,8.36,0,w+2,.66,d+2,snow);
  // Four inclined faces and a set-back top storey. Use the same bevelled
  // Blender plate on every course, mitring the corners with diagonal ribs.
  const run=11.2,rise=4.68,diag=Math.hypot(run,rise);
  for(let side=0;side<4;side++){
    const yaw=side*Math.PI*.5,s=Math.sin(yaw),c=Math.cos(yaw);
    const half=(side%2?w:d)/2+1,span=(side%2?d:w)+2;
    for(let j=0;j<9;j++){
      const u=(j+.5)/9,offset=half-run*u;
      tilt(s*offset,8.72+u*rise,c*offset,span-2*run*j/9,.46,diag/9+.04,
        side%2?0xc9d2d2:0xe6e7de,yaw,Math.atan2(rise,run));
    }
    for(let j=-1;j<=1;j++)rod(
      [s*half+c*j*span/2,8.95,c*half-s*j*span/2],
      [s*(half-run)+c*j*(span/2-run),8.95+rise,c*(half-run)-s*j*(span/2-run)],.37,snow);
  }
  box(0,12.75,0,w-2*run+2,1.48,d-2*run+2,snow);
  box(0,13.96,0,w-2*run+1,1.34,d-2*run+1,glass);
  box(0,14.91,0,w-2*run+2.6,.68,d-2*run+2.6,snow);
  flush();
}

// The 49 m strip along the pier is the open walkway. The roughly square
// footprint inland is the hall. Heights and the stepped roof profile are
// estimated from the approach photograph, not measured elevations.
function miikeHall(T,terminal,w,d,roof){
  const {box,rod,tilt,flush}=batch(T,terminal,'terminal',false,'Plate');
  const trim=0xe9e4d7,shadow=0x39434a;
  box(0,-1.27,0,w-3,2.86,d-3,stone);
  box(0,1.52,-2,w-6,3.2,d-9,shadow);
  box(0,3.17,0,w-1.8,.45,d-1.8,ivory);
  box(0,4.68,0,w-4.8,3.1,d-5.3,glass);
  for(const side of [-1,1]){
    const x=side*(w/2-1.4),z=side*(d/2-1.4);
    box(0,3.85,z,w-2.5,1.4,.33,trim);
    box(x,3.85,0,.33,1.4,d-2.5,trim);
    box(0,5.66,side*(d/2-2.6),w-4.7,.19,.16,shadow);
    for(let i=-3;i<=3;i++){
      box(i*(w-6)/6,3.1,z-side*.6,.47,6.3,.49,ivory);
      box(x-side*.6,3.1,i*(d-6)/6,.49,6.3,.47,ivory);
      box(i*(w-6)/6,3.86,z+side*.18,.34,.22,.05,shadow);
      box(x-side*.92,5.26,i*(d-6)/6,.18,1.63,.24,trim);
    }
  }
  box(0,6.24,0,w,.42,d,trim);
  // Shallow skirt below the tall, faceted central lantern.
  for(let side=0;side<4;side++){
    const yaw=side*Math.PI/2,s=Math.sin(yaw),c=Math.cos(yaw);
    const half=(side%2?w:d)/2,span=side%2?d:w,run=half-3;
    for(let j=0;j<10;j++){
      const u=(j+.5)/10,r=half-run*u;
      tilt(r*s,6.57+2.34*u,r*c,span-(span-6)*j/10,.34,Math.hypot(run,2.34)/10+.08,
        roof,yaw,Math.atan2(2.34,run));
    }
    rod([s*half+c*span/2,6.77,c*half-s*span/2],[3*(s+c),9.12,3*(c-s)],.22,roof);
  }
  box(0,8.73,0,6.15,.51,6.15,roof);
  const front=d/2;
  for(const sign of [-1,1]){
    rod([0,9.02,front],[sign*2.86,6.57,front],.53,trim);
    tilt(sign*1.38,7.77,front-2,5,.24,3.76,roof,sign*Math.PI/2,.72);
    for(let j=0;j<5;j++)box(sign*(j+.5)*.48,7.53-j*.19,front-.3,.49,1.94-j*.38,.3,shadow);
  }
  box(0,6.58,front,5.96,.43,.54,trim);
  flush();
  function crown(g,y,color){
    const m=new T.Mesh(g,new T.MeshLambertMaterial({color}));
    m.position.y=y;m.layers.enable(12);terminal.add(m);
  }
  crown(portRound(T,'Tube',1.3,4.5,3.93),10.83,0x605a50);
  crown(portForm(T,'Dome',1.27,.77,1.27),12.78,0xb3bab9);
}
function miikeWalk(T,root,land,walk){
  const passage=new T.Group();
  passage.position.set(walk.x,land.ground(walk.x,walk.z),walk.z);
  passage.rotation.y=7.2*Math.PI/180;
  root.add(passage);
  const {box,flush}=batch(T,passage,'covered-walk',false,'Plate');
  for(const side of [-1,1]){
    box(0,.045,side*1.2,49,.21,2.4,0x779889);
    box(0,.06,side*2.51,49,.23,.22,0xbab7ab);
    box(0,3.44,side*1.12,49,.25,2.37,0xabbcae);
    box(0,3.36,side*2.23,49,.29,.17,0x6c9680);
    for(let j=-6;j<=6;j++)box(j*4,1.53,side*1.72,.21,3.72,.21,ivory);
  }
  flush();
}
function station(T,parent,site,land){
  const [,,w,d,h,bearing,roof]=site.shape,{x,z}=site.anchor;
  const terminal=new T.Group();
  terminal.position.set(x,land.ground(x,z),z);
  terminal.rotation.y=(90-bearing)*Math.PI/180;
  parent.add(terminal);
  if(site.key==='motomachi')return passengerHall(T,terminal,w,d);
  if(site.key==='miike')return miikeHall(T,terminal,w,d,roof);
  const {box,rod,flush}=batch(T,terminal,'terminal');
  const yokohama=site.key==='osanbashi',tokyo=site.key==='takeshiba';
  const levels=h>=7?2:1;
  box(0,-.35,0,w,1.6,d,stone);
  if(yokohama){
    // A continuous public roof with alternating rises on the two promenades.
    for(const s of [-1,1]){
      const profile=i=>h+.9*Math.cos(i*.92)+s*1.1*Math.sin(i*.53);
      for(let i=0;i<24;i++){
        const left=profile(i),right=profile(i+1),top=(left+right)/2;
        const step=w/24,u=step*(i+.5)-w/2;
        box(u,top/2-.6,s*d/4,step+.02,top-1,d/2-.5,glass);
        box(u,top-.5,s*d/4,step+.1,1.35,d/2+.12,roof,Math.atan((right-left)/step));
        box(u,top-1.6,s*(d/2-.12),.92,3.2,.9,ivory);
        rod([u-step/2,left+.32,s*(d/2-.8)],[u+step/2,right+.32,s*(d/2-.8)],.22,ivory);
        if(i>8&&i<16)box(u,top+.22,s*d*.21,step, .18,9,0x758553,Math.atan((right-left)/step));
      }
    }
  }else{
    box(0,h/2-.4,0,w,h,d,ivory);
    for(const s of [-1,1]){
      for(let j=0;j<levels;j++){
        const row=(j+.6)*h/levels;
        box(0,row,s*d/2,w*.92,h*.48/levels,.16,glass);
        const n=Math.ceil(w/(tokyo?10:3.7));
        for(let i=1;i<n;i++)box(w*.92*(i/n-.5),row,s*(d/2+.1),.22,h*.56/levels,.28,ivory);
      }
      const eave=d*.49+.85;
      box(0,3.24,s*eave,w*.85,.22,2.5,roof);
      const bays=tokyo?23:Math.max(2,Math.floor(w/5));
      for(let i=0;i<=bays;i++)box(w*.81*(i/bays-.5),1.46,s*(eave+.76),.19,3.52,.19,steel);
    }
    box(0,h-.38,0,w+.94,.51,d+1.16,roof);
    if(tokyo){
      for(const i of [-1,0,1])box(i*w*.27,h+.5,0,w*.13,1.5,13,stone);
    }else{
      box(-w*.24,h+.14,0,w*.2,.65,d*.33,steel);
      for(const s of [-1,1])box(w*.21,1.58,s*(d/2+.22),2.5,2.84,.22,glass);
    }
  }
  if(site.key==='mikura'){
    for(const i of [-1,1]){
      box(i*w*.255,h+.36,0,w*.55,.41,d+1.2,roof,-i*.16);
      for(let j=-2;j<=2;j++)box(i*w*.49,3.7,j*d*.23,.5,7.6,.5,stone);
    }
    box(0,h+1.2,0,.65,.4,d+1.25,steel);
  }
  if(site.key==='niijima'){
    // Evacuation platform and open flights. Location within the site estimated.
    for(const i of [-1,1])for(const j of [-1,1])box(i*5,6,j*3,.63,13,.63,stone);
    box(0,12.38,0,12,.7,8,ivory);
    for(const s of [-1,1])box(0,13.44,s*3.91,12,.2,.14,steel);
    for(let j=0;j<4;j++){
      const s=j%2?-1:1;
      rod([s*4,j*3,4.3],[-s*4,(j+1)*3,4.3],.88,stone);
      rod([s*4,j*3+1,4.3],[-s*4,(j+1)*3+1,4.3],.12,steel);
    }
  }
  flush();
}

// Individual lanes and parked vehicles are illustrative, not traffic data.
function marshal(T,parent,site,land,coast,local){
  const [lon,lat,w,d,bearing]=site.apron,p=local(lon,lat),theta=bearing*Math.PI/180;
  const group=new T.Group(),a=batch(T,group,'ferry-queue');
  const locate=(u,v)=>[p.x+u*Math.sin(theta)+v*Math.cos(theta),p.z-u*Math.cos(theta)+v*Math.sin(theta)];
  group.position.set(p.x,0,p.z);group.rotation.y=Math.PI/2-theta;parent.add(group);
  for(let j=0;j<Math.floor(d/4);j++){
    const z=2+4*j-d/2;
    for(let k=0;k<Math.floor(w/7);k++){
      const x=3.5+7*k-w/2,y=land.ground(...locate(x,z));
      if(![-3.45,3.45].every(u=>[-1.95,1.95].every(v=>{
        const pos=locate(x+u,z+v);
        return coast.inland(...pos)&&Math.abs(y-land.ground(...pos))<.5;
      })))continue;
      a.box(x,y-.22,z,6.99,.55,4,0x848886);
      a.box(x,y+.07,z-1.91,5,.025,.15,ivory);
      if((j*13+k*7)%5<3)continue;
      a.box(x,y+.6,z,4.5,.84,1.86,[0xbebfb6,0x486478,0xa45e4e,0x626b72][(j+k)%4]);
      a.box(x,y+1.23,z,2.73,.62,1.74,glass);
      a.box(x,y+1.56,z,2.7,.12,1.77,ivory);
    }
  }
  a.flush();
}

export function izuLandmarks(T,chart,group,land,coast,local){
  const sites=[];
  for(const {key,face,side,terminal,apron} of chart.ports??[]){
    const shape=terminal?[...terminal,0x647987]:terminals[key];
    if(!shape||face?.length!==2||Math.abs(side)!==1)continue;
    const [a,b]=face.map(p=>local(...p));
    const length=Math.hypot(b.x-a.x,b.z-a.z);
    if(!(length>5))continue;
    const [lon,lat]=shape,anchor=local(lon,lat);
    const walk=key==='miike'&&local(139.5646198,34.0799708);
    sites.push({a,dx:(b.x-a.x)/length,dz:(b.z-a.z)/length,length,key,side,anchor,shape,apron,
      walk:walk&&coast.inland(walk.x,walk.z)?walk:null,
      onLand:coast.inland(anchor.x,anchor.z)});
  }
  // Remove only the low-detail blocks corresponding to this model's footprint.
  const replaces=(x,z)=>sites.some(s=>{
    if(s.onLand&&Math.abs(x-s.anchor.x)<2&&Math.abs(z-s.anchor.z)<2)return true;
    if(!s.walk)return false;
    const dx=x-s.walk.x;
    return Math.abs(dx)<24.5&&Math.abs(z-s.walk.z+dx*.126)<2.3;
  });
  function update(eye,low,finish,own=eye,tideOffset=0){
    for(const s of sites){
      const distance=Math.hypot(s.a.x-eye.x,s.a.z-eye.z);
      const visible=distance<(low?3700:6700);
      if(visible&&!s.group){
        const root=new T.Group();root.name='izu-'+s.key;group.add(root);
        if(s.onLand)station(T,root,s,land);
        if(s.walk)miikeWalk(T,root,land,s.walk);
        if(s.apron)marshal(T,root,s,land,coast,local);
        s.makeFinish=quay(T,root,s,land,coast);s.group=root;
      }
      if(!s.group)continue;
      s.group.visible=visible;
      if(s.wave)s.wave.visible=distance<(low?1450:3100);
      if(s.units)s.units.visible=distance<(low?550:1940);
      if(s.panels)s.panels.visible=distance<(low?1450:3100);
      if(s.reef)s.reef.visible=distance<(low?950:2460);
      // Match the tide offset used by berth-hardware and quay-fittings.
      // Otherwise a falling tide can bury the finish beneath the coping.
      s.deck.position.y=-tideOffset;
      if(visible){
        const x=own.x-s.a.x,z=own.z-s.a.z,u=Math.min(s.length,Math.max(0,x*s.dx+z*s.dz));
        const remote=Math.hypot(x-u*s.dx,z-u*s.dz)>1220;
        for(const item of s.remote)item.visible=remote;
      }
      const near=visible&&distance<2000;
      s.prom?.(near&&(finish?.plants??!low),near&&(finish?.shade??!low));
      const pave=near&&(finish?.paving??!low),wet=near&&(finish?.wet??!low);
      if((pave||wet)&&!s.surfaces)s.surfaces=s.makeFinish();
      if(s.surfaces?.wet)s.surfaces.wet.visible=wet;
      if(s.surfaces?.paving)s.surfaces.paving.visible=pave;
    }
  }
  return {update,replaces};
}
