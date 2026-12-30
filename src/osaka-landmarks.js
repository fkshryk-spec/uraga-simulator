// Osaka Bay scenery, nominal metres. Original models, no corporate branding.
// See OSAKA-BAY.md for survey data, generalisations and limitations.
const rad=Math.PI/180;
export const osakaSites=[
  ['WheelBase',135.43095,34.65617,43],
  ['OceanHall',135.42892,34.65455,43],
  ['Terminal',135.42983,34.65528,43],
  ['Park',135.43254,34.65735,40],
  ['Park',135.43226,34.65691,42,[.71,.86,.78]],
  ['Minato',135.43809,34.64469,62.4],
  ['Namihaya',135.44994,34.64405,-88],
  ['Sakishima',135.41465,34.6381,-10],
  ['Signal',135.422222,34.622222,0],
  ['Signal',135.4025,34.620278,0],
  // Municipal ferry piers and the central jetty. Quay front faces local +Z.
  ['Quay',135.43191,34.65786,222,[.55,1,.82]],
  ['Quay',135.42843,34.65897,24,[.59,1,.82]],
  ['Quay',135.42763,34.65198,21],
  ['Quay',135.42667,34.65160,21],
  ['Quay',135.42581,34.65128,21,[.71,1,1]],
  ...Array.from({length:5},(_,k)=>['Quay',135.42850+k*.000753,34.65517+k*.00055,222,[.97,1,1]]),
  // Opposite bank of the Aji River.
  ...Array.from({length:5},(_,k)=>['Quay',135.42414+k*.000994,34.65742+k*.000363,24]),
  ['Coaster',135.43393,34.66655,19],
  ['Lagoon',135.43393,34.66655,0],
  ['SoundStage',135.43307,34.6656,15],
  ['SoundStage',135.4323,34.66681,23],
  ['SoundStage',135.43489,34.66542,11],
  ['SoundStage',135.43548,34.66422,-36,[1.2,1.17,1.14]],
  ['SoundStage',135.43323,34.6643,32,[1.1,1.31,1.65]],
  ['SoundStage',135.4314,34.6647,23,[.97,1.48,1.09]],
  ['SoundStage',135.43032,34.6665,12],
  ['Park',135.432,34.6638,20,[2.7,1.4,.95]],
  ['Park',135.42914,34.6653,67,[1.8,1.14,.97]],
  // Maishima, Yumeshima and Sakishima shoreline scenery.
  ...Array.from({length:4},(_,i)=>['Shed',135.397+.00125*i,34.6641+.00044*i,24,[1.36,1,1.37]]),
  ...Array.from({length:4},(_,i)=>['PortCrane',135.39468+.0015*i,34.64615+.00092*i,-48]),
  ...Array.from({length:4},(_,i)=>['Shed',135.39292+.0015*i,34.64722+.00092*i,35,[1.4,1.2,1.72]]),
  ['Office',135.41074,34.6392,26,[1.9,2.9,1.1]],
  // Kobe, Uozakihama. General waterfront buildings and apron only.
  ...Array.from({length:4},(_,i)=>['Quay',135.2844+.00102*i,34.70360+.0001*i,7.5]),
  ['Office',135.28652,34.70490,-82,[.88,1.24,.8]],
  ['Shed',135.28666,34.70424,7.5,[.42,.63,.74]],
  ['Shed',135.28497,34.70427,7.5,[.89,1.13,1.95]],
  ['Shed',135.28587,34.70478,97.5,[2.78,1.4,1.76]],
  ['Office',135.28666,34.70561,7.5,[1.2,1.1,1.14]],
  ['Office',135.28675,34.70588,7.5,[.52,.74,.56]],
  ['Shed',135.28680,34.70628,7.5,[1.7,1.4,1.78]]
];
// Local moving scenery. Not AIS, not a timetable or a clearance signal.
export const osakaTraffic=[
  ['RiverFerry',135.43175,34.65796,135.42842,34.65886,174],
  ['CoastalPassenger',135.42537,34.65612,135.42967,34.65700,585],
  ['CoastalContainer',135.3772,34.6386,135.4028,34.6408,1430]
];
function shipPose(row,t){
  const [model,x,y,u,v,cycle]=row;
  const phase=(t%cycle)/cycle;
  const leg=phase<.5?phase*2:2-phase*2;
  const f=(1-Math.cos(Math.PI*leg))*.5;
  const yaw=Math.atan2((v-y)*111000,(u-x)*91000);
  // The passenger and container ships are represented on alternating legs.
  // Ease their heading during the two slow end turns. A municipal crossing
  // uses a double-ended vessel, with no turn.
  const turn=model==='RiverFerry'?0:Math.atan2(.10*Math.cos(phase*Math.PI*2),Math.sin(phase*Math.PI*2));
  return [model,x+(u-x)*f,y+(v-y)*f,(yaw+turn)/rad];
}
export function osakaTrafficPosition(i,time){return shipPose(osakaTraffic[i],time+53*i);}
function makePort(T,scene,decoded){
  const models=new Map(),fixed=[],ships=[],wheel=[],dummy=new T.Object3D();
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const signal=new T.MeshBasicMaterial({vertexColors:true,color:0xafffc6});
  const root=new T.Group();
  root.name='Osaka Bay';
  root.visible=false;
  decoded.traverse(o=>{
    if(!o.isMesh)return;
    models.set(o.name,o.geometry);o.material.dispose();
  });
  function add(model,parent=root,material=paint){
    const o=new T.Mesh(models.get(model),material);
    o.name=model;o.receiveShadow=true;
    parent.add(o);return o;
  }
  for(const site of osakaSites){
    const [model,,,yaw,scale]=site,o=add(model);
    o.rotation.y=yaw*rad;
    if(scale)o.scale.set(...scale);
    if(model==='WheelBase'){
      const rim=add('WheelRim',o);rim.position.y=61;
      const cabins=new T.InstancedMesh(models.get('Cab'),paint,60);
      cabins.name='Gondolas';cabins.frustumCulled=false;cabins.position.y=61;
      o.add(cabins);wheel.push({rim,cabins});
    }
    if(model==='Signal')add('FreeMark',o,signal).position.y=28;
    fixed.push([site,o]);
  }
  osakaTraffic.forEach(([name])=>ships.push(add(name)));
  scene.add(root);
  function draw(s,time){
    root.visible=!!s&&s.lon>135.09&&s.lon<135.65&&s.lat>34.48&&s.lat<34.85;
    if(!root.visible)return;
    const project=s.projection||((lon,lat)=>({x:(lon-s.lon)*111195*Math.cos((lat+s.lat)*.5*rad),z:(s.lat-lat)*111195}));
    const origin=project(s.lon,s.lat);
    function place(row,node,afloat){
      const [model,lon,lat,yaw]=row;
      const {x,z}=project(lon,lat);
      const d=Math.hypot(x-origin.x,z-origin.z);
      node.visible=d<(/Minato|Namihaya|Sakishima|WheelBase/.test(model)?18000:9700);
      if(!node.visible)return;
      const zero=/Minato|Namihaya|Quay|Signal/.test(model);
      const ground=zero?0:s.ground?.(x,z)??2.1;
      node.position.set(x,afloat?0:ground-(s.offset||0),z);
      node.rotation.y=yaw*rad;
    }
    for(const [site,node] of fixed)place(site,node,false);
    ships.forEach((o,i)=>place(osakaTrafficPosition(i,time),o,true));
    for(const {rim,cabins} of wheel){
      if(!rim.parent.visible)continue;
      rim.rotation.z=(time%900)*Math.PI/450;
      for(let i=0;i<60;i++){
        const angle=i*Math.PI/30+rim.rotation.z;
        dummy.position.set(50*Math.cos(angle),50*Math.sin(angle),0);
        dummy.updateMatrix();cabins.setMatrixAt(i,dummy.matrix);
      }
      cabins.instanceMatrix.needsUpdate=true;
    }
  }
  return {draw,dispose(){
    scene.remove(root);
    for(const {cabins} of wheel)cabins.dispose();
    for(const g of models.values())g.dispose();
    models.clear();paint.dispose();signal.dispose();
  }};
}
export async function osakaModel(T,{scene,decode,readPack}){
  return makePort(T,scene,await decode(OSAKA_GLB,readPack));
}
export function osakaLandmarks(T,scene,{runtime,readPack}){
  let layer,closed=false;
  osakaModel(T,{scene,readPack,decode:runtime.decode}).then(result=>{
    if(closed)result.dispose();else layer=result;
  }).catch(e=>console.warn('Osaka Bay',e));
  return {draw(s,time){layer?.draw(s,time);},dispose(){closed=true;layer?.dispose();}};
}
