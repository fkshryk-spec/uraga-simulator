import {portForm,portRound} from './pier-parts.js';
import * as T from 'three';

// A generic visual impression, shared across ships. It is intentionally
// independent of the exterior model, the view origin and the helm controls.
export function showWheelhouse(look,bow,optics,covering,enabled=false){
  return enabled&&bow&&!covering&&!look.wing&&optics===1&&Math.abs(look.yaw)<1.22&&Math.abs(look.rise)<.80;
}

export function wheelhouse(scene){
  const cabin=new T.Group(),console=new T.Group(),wheel=new T.Group(),lever=new T.Group();
  cabin.name='船橋・推定配置';console.name='操船卓';wheel.name='操舵輪';lever.name='テレグラフ';
  scene.add(cabin);cabin.add(console);console.add(wheel,lever);
  const material=new T.MeshBasicMaterial({vertexColors:true,fog:false,toneMapped:false});
  const steel=0x607982,casework=0x344a54,trim=0x9eaeb0,graphite=0x15242e,black=0x0c171c;
  const green=0x5ae7c2,white=0xe7ece4,red=0xe85b47,amber=0xf2bb58;
  const shape=[portForm(T,'Cabinet'),portRound(T,'Tube',.5,.5,1)];
  const pose=new T.Object3D(),tint=new T.Color(),sets=new Map();
  // Baked face shading stays stable under changing sea light and shadows.
  for(const geo of shape){
    const {normal,position}=geo.attributes,light=[];
    for(let i=0;i<normal.count;i++){
      const f=.71+.18*normal.getY(i)+.11*normal.getZ(i)-.15*normal.getX(i)+.17*position.getY(i);
      light.push(f,f,f);
    }
    geo.setAttribute('color',new T.Float32BufferAttribute(light,3));
  }
  function piece(group,x,y,z,w,h,d,color,rx=0,rz=0,round=0){
    pose.position.set(x,y,z);pose.rotation.set(rx,0,rz,'ZXY');pose.scale.set(w,h,d);pose.updateMatrix();
    if(!sets.has(group))sets.set(group,[[],[]]);
    sets.get(group)[round].push([pose.matrix.clone(),color]);
  }
  const box=(...p)=>piece(console,...p);
  const disc=(x,y,z,w,d,c,g=console)=>piece(g,x,y,z,w,d,w,c,Math.PI/2,0,1);
  function dial(x,y,z,r){
    disc(x,y,z,r*2.32,.016,black);disc(x,y,z+.009,r*2,.007,white);
    for(let k=-4;k<=4;k++){
      const a=.47*k;
      box(x+.79*r*Math.sin(a),y+.79*r*Math.cos(a),z+.014,.0018,.007,.003,k>2?red:graphite,0,-a);
    }
    box(x-.17*r,y+.22*r,z+.016,.002,.98*r,.004,red,0,.6);
    disc(x,y,z+.018,.009,.005,black);
  }
  // Thin forward mullions and sill. No glass overlay over the sea.
  for(const s of [-1,1]){
    for(const x of [.83,1.62]){
      piece(cabin,s*x,0,-.60,.016,3.4,.022,casework,0,s*.046);
      piece(cabin,s*(x-.004),0,-.587,.003,3.4,.006,trim,0,s*.046);
    }
  }
  box(0,-.58,-.29,4.4,.26,.30,casework);box(0,-.445,-.27,4.44,.015,.37,steel);
  box(0,-.53,-.08,1.78,.33,.28,graphite);
  box(0,-.411,.025,1.79,.073,.31,steel);box(0,-.442,.18,1.79,.014,.02,trim);
  box(-.015,-.349,.033,.374,.259,.19,casework);
  box(-.015,-.224,.034,.392,.013,.203,steel);
  box(-.015,-.294,.136,.345,.119,.016,graphite);
  for(let i=0;i<3;i++)dial(-.125+i*.111,-.292,.146,.041);
  // Three spokes with a hand grip and a brass index at midships.
  wheel.position.set(-.015,-.353,.193);wheel.rotation.x=-.16;
  disc(0,0,0,.09,.072,black,wheel);disc(0,0,.041,.071,.02,trim,wheel);disc(0,0,.055,.041,.01,graphite,wheel);
  for(let i=0;i<48;i++){
    const a=i*Math.PI/24,s=Math.sin(a),c=Math.cos(a);
    piece(wheel,s*.132,c*.132,.026,.020,.018,.022,i===0?amber:black,0,-a);
    if(i%16===8)piece(wheel,s*.08,c*.08,.018,.021,.096,.012,trim,0,-a);
  }
  disc(.105,.079,.063,.027,.08,black,wheel);
  disc(.105,.079,.105,.022,.006,steel,wheel);
  // Port radar. Echoes are drawn only for contacts actually in the simulation.
  const radar=new T.Group();radar.name='レーダー';radar.position.set(-.416,-.287,.027);
  radar.rotation.x=-.15;console.add(radar);
  piece(radar,0,0,-.055,.396,.306,.095,graphite);piece(radar,0,0,0,.364,.279,.013,black);
  disc(-.027,0,.011,.252,.008,0x092b31,radar);
  for(let i=0;i<60;i++){
    const a=i*Math.PI/30;
    piece(radar,-.027+.12*Math.sin(a),.12*Math.cos(a),.019,.0018,i%5?.005:.012,.002,i%5?0x449287:green,0,-a);
  }
  for(let i=1;i<=3;i++){
    const r=i*.037;
    for(let j=0;j<48;j++){
      const a=j*Math.PI/24;
      piece(radar,-.027+r*Math.sin(a),r*Math.cos(a),.017,.132*r,.0017,.001,0x308678,0,-a);
    }
  }
  piece(radar,-.027,.056,.021,.0016,.111,.002,green);
  piece(radar,-.027,0,.021,.228,.0016,.002,0x327169);
  for(let k=0;k<7;k++){
    piece(radar,.14,.105-k*.035,.012,.056,.020,.01,0x183941);
    piece(radar,.131,.105-k*.035,.019,.024,.003,.004,k===0?amber:green);
    piece(radar,.157,.105-k*.035,.019,.008,.003,.004,green);
  }
  const echoes=new T.InstancedMesh(shape[0],material,48);
  echoes.frustumCulled=false;radar.add(echoes);
  for(let i=0;i<48;i++)echoes.setColorAt(i,tint.set(0xb8ff83));
  for(let k=0;k<8;k++){
    disc(-.570+k*.043,-.453,.19,.032,.024,black);
    disc(-.570+k*.043,-.453,.207,.021,.009,k===6?amber:steel);
  }
  // Starboard engine order lever and detents.
  box(.31,-.38,.101,.205,.168,.139,casework);box(.31,-.374,.175,.18,.122,.012,graphite);
  for(let j=0;j<3;j++)box(.26+.05*j,-.351,.184,.034,.017,.012,[green,amber,red][j]);
  for(let f of [-1,1]){
    box(.31+f*.044,-.288,.106,.04,.04,.13,steel);
    for(let i=0;i<9;i++)box(.31+f*.045,-.267,.05+.014*i,i===4?.028:.018,.004,.003,i===4?amber:white);
  }
  lever.position.set(.31,-.299,.112);
  piece(lever,0,.091,0,.017,.172,.018,trim);
  piece(lever,0,.168,0,.120,.039,.044,black);
  piece(lever,0,.179,.011,.105,.012,.026,steel);
  // Illustrative chart table with a folded sheet, coastline and parallel ruler.
  const chart=new T.Group();chart.name='海図台';chart.position.set(.662,-.338,.019);
  chart.rotation.x=.31;console.add(chart);
  piece(chart,0,0,0,.493,.053,.364,0x835737);
  piece(chart,0,.027,0,.476,.013,.35,0xb89261);
  piece(chart,0,.036,0,.443,.006,.309,0xc9e1db);
  for(let k=0;k<16;k++){
    const l=.064+.04*Math.sin(k*.8)+.015*Math.sin(k*2);
    piece(chart,-.212+l*.5,.04,.135-k*.018,l,.004,.019,0xcab986);
    piece(chart,-.206+l,.041,.135-k*.018,.014,.005,.019,0x6babb2);
  }
  for(let i=-3;i<=3;i++)piece(chart,.057*i,.044,0,.002,.002,.29,0x839b9c);
  for(let i=-2;i<=2;i++)piece(chart,0,.044,.052*i,.42,.002,.002,0x839b9c);
  for(let i=0;i<2;i++)piece(chart,.082,.050,.045+.037*i,.194,.008,.02,0xc29c54);
  for(const x of [0,.156])piece(chart,x,.058,.063,.008,.008,.067,graphite);
  for(const [parent,batches] of sets)for(let i=0;i<batches.length;i++){
    const batch=batches[i];if(!batch.length)continue;
    const mesh=new T.InstancedMesh(shape[i],material,batch.length);
    batch.forEach(([matrix,color],k)=>{mesh.setMatrixAt(k,matrix);mesh.setColorAt(k,tint.set(color));});
    parent.add(mesh);
  }
  cabin.visible=false;
  return {cabin,update(camera,look,b,traffic,day,expanded,shift){
    cabin.visible=true;
    const width=Math.min(1,camera.aspect/1.12);
    cabin.position.copy(camera.position);cabin.quaternion.copy(camera.quaternion);
    cabin.rotateY(look.yaw);cabin.translateZ(-1.6);
    cabin.scale.set(width,width,width);
    // Fold out of the way as the observer looks along the deck or up.
    const clear=T.MathUtils.smoothstep(Math.abs(look.rise),.025,.47)
      +T.MathUtils.smoothstep(Math.abs(look.yaw),.24,.88);
    console.position.y=-(clear*.68+1.67*shift+(1-width)*.62)/width+(expanded?.042:-.087);
    material.color.setScalar(.29+.71*day);
    wheel.rotation.z=-b.rudder*Math.PI/35;
    lever.rotation.x=-b.throttle*.76;
    const ct=Math.cos(b.heading),st=Math.sin(b.heading);
    echoes.count=0;
    for(const t of traffic){
      if(!t.active)continue;
      const x=t.x-b.x,z=t.z-b.z;
      if(!(x*x+z*z<5556**2))continue;
      const r=.109/5556;
      pose.position.set(-.027+(x*ct+z*st)*r,(x*st-z*ct)*r,.024);
      pose.rotation.set(0,0,0);pose.scale.set(.005,.006,.002);pose.updateMatrix();
      echoes.setMatrixAt(echoes.count++,pose.matrix);
      if(echoes.count>=48)break;
    }
    echoes.instanceMatrix.needsUpdate=true;
  }};
}
