import {finishHull,hullEnamel} from './paint.js';
// Nine-metre pulling boat. Dimensions and reference photo (white lapstrakes,
// Red sweeps, white shirt and cap on the school boat, navy on the grey hull.
// https://cdn-ak.f.st-hatena.com/images/fotolife/k/kuchinotsu/20180530/20180530132637.jpg
// https://www.mod.go.jp/nda/img/cadetlife/events_and_daily_schedule/annual/cutter-002.jpg
// https://www.nda.ac.jp/ed/tantei/whatcutter.html
// https://www.nda.ac.jp/ed/tantei/images/0029.jpg
// Dark gunwales over pale planks in R5eastjapan/kaiage.jpg and syuttei.jpg
// https://www.nda.ac.jp/ed/tantei/R5eastjapan.html
// Seats 1/2 at the bow, odd to starboard, two standing aft. Oar lengths
// refer to a school example. Fit, dress, rig and motion timing are estimates.
// https://www.cutterjapan.com/pamphlet/34.pdf#page=12
// https://www.miyazaki-c.ed.jp/miyazakikaiyo-h/top%20gyouji/Taro13-cutter.pdf#page=1
// https://www.jmets.ac.jp/tateyama/education/contents.html
// https://www.mod.go.jp/msdf/s-tc/contents/diary/r6aki/6.11.6-12.5tantei.pdf#page=5
// Same local metres as boats.js, -Z forward. No simulation state is written.
import {pinStations,pinOutline} from './pinnace.js';
import {pullCenters} from './cutter-stroke.js';
const models=new WeakMap();
const ivory=0xf3f2e8,ash=0xd3d9d7,oak=0xab7244,wood=0x5e3826,iron=0x455158;
const shorts=0x162339,hair=0x211d1b,skin=0xc98c64;
const pi=Math.PI,rad=pi/180,sides=[-1,1];
const unit=a=>Number.isFinite(a)?Math.max(0,Math.min(1,a)):0;
function smooth(x,a,b){
  const t=unit((x-a)/(b-a));
  return t*t*(3-2*t);
}

// Batch permanent fittings into one coloured mesh. Poseable body sections
// and the sweeps reuse a handful of instanced geometries.
function builder(T){
  const m=new T.Matrix4(),q=new T.Quaternion(),v=new T.Vector3(),up=new T.Vector3(0,1,0);
  const vec=(...a)=>new T.Vector3(...a),c=new T.Color();
  const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,8,5);
  const rod=new T.CylinderGeometry(1,1,1,8);
  let xyz=[],rgb=[];
  function point(x,y,z){xyz.push(x,y,z);rgb.push(c.r,c.g,c.b);}
  function quad(color,a,b,d,e){
    c.setHex(color);
    for(const p of [a,b,d,a,d,e])point(...p);
  }
  function primitive(g,tint,center,sx,sy,sz,rot=q.identity()){
    c.setHex(tint);m.compose(center,rot,vec(sx,sy,sz));
    const pos=g.attributes.position;
    for(const i of g.index.array){
      v.fromBufferAttribute(pos,i).applyMatrix4(m);point(v.x,v.y,v.z);
    }
  }
  const box=(t,x,y,z,a,b,d)=>primitive(cube,t,vec(x,y,z),a,b,d);
  const oval=(t,x,y,z,a,b,d)=>primitive(ball,t,vec(x,y,z),a,b,d);
  function bar(t,a,b,r){
    const d=vec(...b).sub(vec(...a)),l=d.length();
    primitive(rod,t,vec(...a).lerp(vec(...b),.5),r,l,r,q.setFromUnitVectors(up,d.normalize()));
  }
  function bake(){
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
    g.computeVertexNormals();finishHull(g);xyz=[];rgb=[];return g;
  }
  return {quad,box,oval,bar,bake};
}

function shell(g,civil){
  const {quad,bar,box,oval}=g;
  const gunwale=civil?ivory:0x22354b,planking=civil?ivory:0xacbdc8;
  // z, half beam, sheer, keel
  const frames=[[-4.5,.026,.74,.14],[-4.25,.32,.69,-.03],[-3.75,.62,.62,-.19],
    [-3.13,.86,.57,-.26],[-2.5,1.016,.54,-.3],[-1.7,1.14,.51,-.32],
    [-.85,1.205,.50,-.33],[0,1.225,.5,-.33],[.85,1.215,.5,-.33],
    [1.65,1.17,.51,-.32],[2.55,1.09,.535,-.29],[3.45,.966,.565,-.19],
    [4.04,.846,.594,-.12],[4.5,.73,.62,-.06]];
  function frame(z){
    const i=frames.findIndex(a=>a[0]>=z),a=frames[i-1],b=frames[i];
    return b.map((k,j)=>a[j]+(k-a[j])*(z-a[0])/(b[0]-a[0]));
  }
  function profile([z,w,y,k],sign,u,inset=0){
    return [sign*Math.max(0,(w-inset)*Math.sqrt(u*(2-u))*(.82+.18*u)),k+u*(y-k),z];
  }
  for(const s of sides){
    for(let i=1;i<frames.length;i++){
      const a=frames[i-1],b=frames[i];
      for(let j=0;j<9;j++){
        const t=j/9,u=(j+1)/9;
        const pa=profile(a,s,u,.024),pb=profile(b,s,u,.024);
        const tint=j===8?gunwale:j<3?(civil?ash:0x869aa9):planking;
        quad(tint,profile(a,s,t),profile(b,s,t),pb,pa);
        quad(civil?0xaeb8bc:0x83959f,pa,pb,profile(b,s,u),profile(a,s,u));
        if(j>2)quad(ash,profile(a,s,t,.052),profile(b,s,t,.052),
          profile(b,s,u,.052),profile(a,s,u,.052));
        if(i===frames.length-1)quad(tint,profile(b,s,t),profile(b,s,u),[0,pb[1],pb[2]],
          [0,profile(b,s,t)[1],pb[2]]);
      }
      quad(gunwale,profile(a,s,1),profile(b,s,1),profile(b,s,1,.09),profile(a,s,1,.09));
      bar(gunwale,profile(a,s,.94,.02),profile(b,s,.94,.02),.024);
      bar(ash,profile(a,s,.06),profile(b,s,.06),.043);
      if(i>1&&i<frames.length-1)
        bar(ivory,profile(b,s,.46,.09),profile(b,s,.995,.07),.032);
    }
    bar(iron,[s*.07,.02,-3.5],[s*.07,.02,4.29],.012);
    for(let i=0;i<6;i++){
      const z=-2.15+i;
      bar(oak,[s*.16,.10,z],[s*.63,.10,z],.034);
    }
  }
  // Floorboards, bow and transom caps, short keel and rounded bow fenders.
  for(let i=-6;i<=6;i++){
    const a=-3.67+.034*i*i,b=4.4-.017*i*i;
    box(i%2?0xc5b7a5:0xcfc2ad,i*.113,.008,(a+b)/2,.107,.048,b-a);
  }
  box(gunwale,0,.585,4.45,1.46,.077,.10);
  bar(planking,[0,.115,-4.47],[0,.74,-4.47],.048);
  if(civil)for(let i=0;i<4;i++)oval(0xefac32,0,.26+i*.124,-4.498,.118,.068,.074);
  const stations=[];
  for(let i=0;i<6;i++){
    const seat=-2.75+i,lock=seat+.35;
    const [,w,h]=frame(lock);
    const span=(frame(seat)[1]-.075)*1.9;
    box(0xd7c2a2,0,.27,seat,span,.071,.316);
    box(0xb79b77,0,.25,seat+.151,span,.065,.028);
    for(const s of [1,-1]){
      const x=(w-.045)*s;
      box(iron,x,h+.01,lock,.084,.048,.182);
      for(const v of [-1,1])bar(iron,[x,h,lock+v*.068],[x,h+.136,lock+v*.068],.018);
      box(ivory,.49*s,.136,seat,.07,.24,.15);
      stations.push({s,seat,x,y:h+.077,z:lock,length:i===0||i===5?4.2:4.3});
    }
  }
  return stations;
}

function bodies(g,stations){
  const {bar,oval,box}=g;
  for(const {s,seat} of stations){
    for(const t of sides){
      const x=s*.377+.091*t;
      bar(shorts,[x,.373,seat],[x,.422,seat+.28],.089);
      bar(skin,[x,.42,seat+.29],[x,.443,seat+.39],.071);
      oval(skin,x,.433,seat+.384,.075,.075,.075);
      bar(skin,[x,.431,seat+.38],[x,.115,seat+.535],.058);
      oval(shorts,x,.085,seat+.596,.069,.056,.134);
    }
  }
  // The helmsman has a hand on the tiller. The caller stands behind him.
  for(const [x,z] of [[-.274,3.31],[.24,3.945]]){
    for(const t of sides){
      bar(shorts,[x+t*.083,.81,z],[x+t*.141,.535,z-.04],.084);
      bar(skin,[x+t*.14,.54,z-.039],[x+t*.227,.105,z],.061);
      oval(shorts,x+t*.227,.084,z-.059,.069,.055,.14);
    }
  }
  // Two wooden cradles take the sweeps when sailing.
  for(const s of sides)for(const z of [-1.72,1.77])
    box(wood,s*.88,.348,z,.25,.044,.094);
}

function torso(g,shirt){
  const {bar,oval}=g;
  oval(shorts,0,.007,0,.185,.111,.125);
  oval(shirt,0,.261,0,.194,.292,.133);
  oval(shirt,0,.441,0,.215,.11,.121);
  bar(skin,[0,.49,0],[0,.574,.017],.064);
  oval(shorts,0,.517,.002,.103,.025,.094);
}
function head(g,civil){
  const {bar,box,oval}=g;
  oval(skin,0,.639,.022,.099,.129,.113);
  oval(hair,0,.696,-.001,.105,.088,.113);
  oval(skin,0,.632,.13,.018,.025,.019);
  for(const s of sides){
    oval(skin,.1*s,.634,0,.018,.032,.021);
    oval(hair,.039*s,.653,.127,.01,.006,.006);
  }
  bar(ivory,[0,.684,0],[0,.719,0],.114);
  if(civil){
    oval(ivory,0,.728,.008,.121,.083,.129);
    oval(ivory,0,.694,.125,.113,.013,.105);
    return;
  }
  box(ivory,0,.678,-.118,.045,.041,.037);
  bar(ivory,[0,.684,-.114],[.062,.62,-.157],.014);
}

function sweep(g){
  const {bar,quad}=g;
  // Local +X from loom grip to tip. The outer paddle has curved shoulders.
  bar(oak,[0,0,0],[.445,0,0],.025);
  bar(0xc33728,[.44,0,0],[3.54,0,0],.037);
  bar(0x36281f,[.83,0,0],[1.2,0,0],.043);
  const ribs=[[3.42,.03,.033],[3.58,.069,.021],[3.82,.092,.016],
    [4.16,.105,.012],[4.25,.099,.011],[4.3,.07,.01]];
  for(let i=1;i<ribs.length;i++){
    const [a,y,z]=ribs[i-1],[b,h,d]=ribs[i];
    for(const s of sides){
      quad(i===4?oak:wood,[a,-y,s*z],[a,y,s*z],[b,h,s*d],[b,-h,s*d]);
      quad(oak,[a,s*y,z],[a,s*y,-z],[b,s*h,-d],[b,s*h,d]);
    }
  }
}

function sailingRig(g,add){
  // Approximate 6.5 m rig. Jib and main are separate curved, seamed panels.
  const mast=-1.24;
  g.bar(oak,[0,.01,mast],[0,6.5,mast],.063);
  g.bar(iron,[0,6.18,mast],[0,6.33,mast],.073);
  g.bar(ash,[0,.73,-4.42],[0,6.27,mast],.012);
  for(const s of sides)g.bar(ash,[s, .52,-.8],[0,6.22,mast],.011);
  const spar=add('CutterSpar');
  function sail(name,base,height,width,head,pos){
    for(let i=0;i<10;i++)for(let j=0;j<9;j++){
      function uv(x,y){
        const w=width+(head-width)*y;
        return [.082*w*Math.sin(pi*x),y*height,x*w];
      }
      const a=i/10,b=(i+1)/10,c=j/9,d=(j+1)/9;
      g.quad(i%2?0xf4ebce:0xfff6dd,uv(a,c),uv(b,c),uv(b,d),uv(a,d));
      if(!j)g.bar(oak,uv(a,0),uv(b,0),.028);
      if(!i)g.bar(ivory,uv(0,c),uv(0,d),.021);
      if(i===9)g.bar(ash,uv(1,c),uv(1,d),.012);
    }
    const mesh=add(name);mesh.position.set(0,base,pos);return mesh;
  }
  const main=sail('CutterMain',1.54,4.62,3.84,.98,mast);
  const jib=sail('CutterJib',1.25,4.85,-2.43,-.022,mast-.075);
  return {spar,main,jib};
}

export function createCutter(T,civil=false,pin=false){
  const group=new T.Group(),g=builder(T);
  const material=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:11});
  hullEnamel(material);
  group.name=pin?'Pinnace':civil?'CutterWhite':'Cutter9';
  Object.assign(group.userData,pin?{length:9.3,beam:2.6,fleetKey:'pinnace'}:{length:9,beam:2.45,fleetKey:civil?'cutterWhite':'cutter9'});
  function add(name,n){
    const obj=n?new T.InstancedMesh(g.bake(),material,n):new T.Mesh(g.bake(),material);
    obj.name=name;
    if(n){obj.instanceMatrix.setUsage(T.DynamicDrawUsage);obj.frustumCulled=false;}
    group.add(obj);return obj;
  }
  const stations=pin?pinStations():shell(g,civil);
  const count=stations.length+2;
  const outline=pin?pinOutline(T,g,material):null;
  if(pin)group.add(outline.group);
  bodies(g,stations);add(pin?'PinnaceLegs':'CutterHull');
  g.bar(iron,[0,-.19,0],[0,.99,0],.04);
  g.box(ash,0,-.065,.132,.053,.63,.267);
  g.bar(wood,[0,.98,0],[0,.98,-1.085],.028);
  const tiller=add('CutterTiller');
  tiller.position.z=pin?4.64:4.49;
  const shirt=pin?0x264467:civil?ivory:0x182d52;
  torso(g,shirt);const bodiesMesh=add('CutterCrew',count);
  if(pin){
    // Sleeveless flotation vests share each rower's pose, including the
    // two people aft. Leave the moving shoulders clear of the collar.
    g.oval(ivory,0,.302,0,.218,.240,.151);
    for(const t of sides)g.box(ivory,t*.102,.355,.083,.136,.292,.114);
    g.oval(iron,0,.211,0,.220,.044,.158);
    const vests=add('PinnaceVests',count);
    vests.instanceMatrix=bodiesMesh.instanceMatrix;
    const colours=[0xf26037,0xfcbd34,0xf47b29,0x3675a5,0xe84224,0xf4b01b];
    for(let i=0;i<count;i++)vests.setColorAt(i,new T.Color(colours[(i*5+Math.floor(i/2))%colours.length]));
  }
  head(g,civil);const heads=add('CutterHeads',count);
  sweep(g);const oars=add('CutterOars',stations.length);
  g.bar(shirt,[0,0,0],[0,.62,0],.072);
  g.bar(skin,[0,.62,0],[0,1,0],.053);
  g.oval(shirt,0,0,0,.073,.20,.073);
  const upper=add('CutterSleeves',count*2);
  g.bar(skin,[0,0,0],[0,1,0],.047);
  g.oval(skin,0,.012,0,.054,.16,.054);
  g.oval(skin,0,1,0,.054,.182,.056);
  const lower=add('CutterForearms',count*2);
  const rig=pin?outline:sailingRig(g,add);
  g.oval(0xd7f9f7,0,0,0,.027,.04,.027);
  const drops=add('CutterSpray',stations.length*3);
  const state={stations,bodies:bodiesMesh,heads,tiller,oars,upper,lower,drops,rig};
  models.set(group,animate(T,state));
  updateCutter(group,{});
  return group;
}

// Solve arms between moving shoulders and both actual grip points. The
// elbow bends down and out. The temporary vectors stay local to this hull.
function animate(T,{stations,bodies,heads,tiller,oars,upper,lower,drops,rig}){
  const vec=()=>new T.Vector3(),p=vec(),d=vec(),k=vec(),b=vec(),grip=vec(),pivot=vec();
  const base=vec(),elbow=vec(),axis=vec(),bend=vec(),up=vec().set(0,1,0);
  const scale=vec(),m=new T.Matrix4(),q=new T.Quaternion(),body=new T.Matrix4();
  const neck=new T.Matrix4(),shift=new T.Matrix4().makeTranslation(0,-.552,0);
  function limb(mesh,i,a,end){
    axis.subVectors(end,a);
    scale.set(1,axis.length(),1);
    q.setFromUnitVectors(up,axis.normalize());
    mesh.setMatrixAt(i,m.compose(a,q,scale));
  }
  function arm(i,s,target){
    const n=2*i+(s>0?1:0);
    base.set(.178*s,.445,0).applyMatrix4(body);
    axis.subVectors(target,base);
    const dist=axis.length();
    axis.normalize();
    bend.set(.56*s,-.67,i<stations.length?-.63:.63);
    bend.addScaledVector(axis,-bend.dot(axis)).normalize();
    elbow.lerpVectors(base,target,.5).addScaledVector(bend,Math.sqrt(Math.max(0,.33**2-dist**2/4)));
    limb(upper,n,base,elbow);limb(lower,n,elbow,target);
  }
  return boat=>{
    const r=boat.rig,canvas=unit(r?.canvas),phase=unit(boat.rowPhase);
    const only=r?.mode==='sail'&&!r.assist;
    const power=only?0:unit(boat.rowPower),sail=canvas>0||only||r?.mode==='mix';
    const rack=sail&&power===0;
    const turn=boat.rowDirection<0?-1:1;
    // Integrate the same three pulses as the stroke drive, then feather.
    let pull=0;
    for(const center of pullCenters)pull+=smooth(phase,center-.09,center+.09)/3;
    const reach=(1-2*(pull-smooth(phase,.68,1)))*turn*(power ? .45+.55*power : 0);
    const bite=power?smooth(phase,0,.094)*(1-smooth(phase,.606,.68)):0;
    const pitch=.555*reach;
    const roll=(1-bite)*1.38;
    if(rig.trim)rig.trim(boat);
    else{
      rig.spar.visible=sail;
      for(const mesh of [rig.main,rig.jib]){
        mesh.visible=canvas>.001;
        mesh.scale.y=Math.max(.001,canvas);
      }
      const yard=Math.max(-65,Math.min(65,r?.yard||0));
      rig.main.rotation.y=-yard*rad;
      rig.jib.rotation.y=yard*.28*rad;
    }
    drops.visible=bite>.012;
    // Look toward the caller while hinging about the hips.
    neck.makeRotationX(-pitch*.76).setPosition(0,.552,0).multiply(shift);
    for(let i=0;i<stations.length;i++){
      const {s,x,y,z,seat,length}=stations[i];
      const inside=Math.abs(x)-.106;
      const tipHeight=.292-(.411+.124*power)*bite;
      const dip=Math.asin((y-tipHeight)/(length-inside));
      const sweepAngle=-.568*reach;
      d.set(s*Math.cos(sweepAngle)*Math.cos(dip),-Math.sin(dip),Math.sin(sweepAngle)*Math.cos(dip));
      pivot.set(x,y,z);
      p.copy(pivot).addScaledVector(d,-inside);
      if(rack){
        const n=Math.floor(i/2);
        p.set(s*(.81+.088*(n%3)),.411+.091*Math.floor(n/3),-2.16);
        d.set(0,0,1);
      }
      k.crossVectors(d,up).normalize();
      b.crossVectors(k,d).applyAxisAngle(d,s*roll);
      k.crossVectors(d,b);
      oars.setMatrixAt(i,m.makeBasis(d,b,k).scale(scale.set(length/4.3,1,1)).setPosition(p));
      body.makeRotationX(pitch).setPosition(s*.377,.374,seat);
      bodies.setMatrixAt(i,body);
      heads.setMatrixAt(i,m.multiplyMatrices(body,neck));
      for(const t of sides){
        if(rack)grip.set(s*.377+t*.103,.512,seat+.32);
        else grip.copy(p).addScaledVector(d,.209+t*s*.141);
        arm(i,t,grip);
      }
      if(drops.visible)for(let j=0;j<3;j++){
        const t=(phase*6+j/3+(i%3)*.08)%1;
        const water=Math.min(length-inside,y/-d.y);
        grip.copy(pivot).addScaledVector(d,water);
        grip.x+=s*t*.19;grip.y=.023+bite*.13*4*t*(1-t);grip.z+=t*.39*turn;
        drops.setMatrixAt(i*3+j,m.makeScale(1,1-t*.8,1).setPosition(grip));
      }
    }
    const rudder=Math.max(-35,Math.min(35,boat.actualRudder||0))*rad;
    tiller.rotation.y=rudder;
    const helm=stations.length,caller=helm+1;
    body.makeRotationZ(rudder*.45).multiply(m.makeRotationY(pi)).setPosition(-.274,.81,3.31);
    bodies.setMatrixAt(helm,body);heads.setMatrixAt(helm,body);
    arm(helm,-1,grip.set(-Math.sin(rudder),.98,tiller.position.z-Math.cos(rudder)));
    arm(helm,1,grip.set(-.445,.921,3.025));
    body.makeRotationY(pi).setPosition(.24,.81,3.945);
    bodies.setMatrixAt(caller,body);heads.setMatrixAt(caller,body);
    arm(caller,-1,grip.set(.334,1.392,3.746));
    arm(caller,1,grip.set(-.12,1.16+power*.344*Math.cos(phase*pi*2),3.53));
    for(const mesh of [oars,bodies,heads,upper,lower,drops])mesh.instanceMatrix.needsUpdate=true;
  };
}

export function updateCutter(group,boat){
  models.get(group)?.(boat);
}
