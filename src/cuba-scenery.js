import {portForm,portRound} from './pier-parts.js';
// Civil waterfront scenery. Anchor points and simplified outlines © OpenStreetMap
import {fittingAt} from './equipment-points.js';
// contributors, ODbL. Historical context: https://whc.unesco.org/en/list/204/
// All colours, facade details, profiles and cargo loads are illustrative.
// This visual layer never supplies positions or boundaries to the simulation.
const sand=0xc5a77d,light=0xe0ceb0,shade=0x8a755b,steel=0x405460,slate=0x506976;
const cream=0xe2ded0,ochre=0xc88c40,glass=0x314956,brick=0xaa5641;
const plaster=[0xd3ac78,0xc68264,0xa5c6bf,0xe7d7b9,0xd9b873,0xa9bccc,0xcc947e,0x9eb6a4];
const boxes=[0x994b40,0x3d7474,0x375669,0xbfad87,0xaa5334,0x497395,0xadbfc0];
const PI=Math.PI;
const tower=[-82.357202,23.150228];

// Each harbour is built once on approach. Keep the large packing-plane offset
// on the mesh itself, so the instance matrices retain sub-metre precision.
export function cubaScenery({T,root,project,ground,inland,mode,env,localHavana=false}){
  const ports=[],blocks=new Map();
  const bin=(x,z)=>Math.floor(x/256)*65536+Math.floor(z/256);
  const hull=portForm(T,'PierCap'),drum=portRound(T,'Post',.5,.5,1);
  const surface=new T.MeshLambertMaterial();
  const windows=new T.MeshLambertMaterial({emissive:0xffc16b,emissiveIntensity:0});
  const lantern=new T.MeshLambertMaterial({emissive:0xfff8e7,emissiveIntensity:0});
  function district(label,at,build){
    const {x,z}=project(...at);
    ports.push({label,x,z,build});
  }
  function construct(site){
    const cab=[];
    const obj=new T.Object3D(),unit=obj.position.clone().set(0,1,0);
    const sets=[[],[],[],[],[],[]]; // solid, round, close solid, close round, lit windows, beacon
    function add(kind,x,y,z,w,h,d,tint,angle=0,tilt=0,axis=null){
      obj.position.set(x,y,z);
      if(axis)obj.quaternion.setFromUnitVectors(unit,axis);
      else obj.rotation.set(tilt,angle,0,'YXZ');
      obj.scale.set(w,h,d);obj.updateMatrix();
      sets[kind].push([obj.matrix.clone(),tint]);
    }
    function loc(ll){
      const p=project(...ll);
      return [p.x-site.x,p.z-site.z];
    }
    function field(a,b){
      const [x,z]=loc(a),[endX,endZ]=b?loc(b):[x+1,z];
      const yaw=Math.atan2(z-endZ,endX-x),c=Math.cos(yaw),s=Math.sin(yaw);
      const xy=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
      const length=Math.hypot(endX-x,endZ-z);
      function box(u,y,v,w,h,d,col,type=0,rot=0,tilt=0){
        const [px,pz]=xy(u,v);
        add(type,px,y,pz,w,h,d,col,yaw+rot,tilt);
      }
      function bar([u1,y1,v1],[u2,y2,v2],w,col,kind=0){
        const [ax,az]=xy(u1,v1),[bx,bz]=xy(u2,v2);
        const d=unit.clone().set(bx-ax,y2-y1,bz-az);
        add(kind,(ax+bx)/2,(y1+y2)/2,(az+bz)/2,w,d.length(),w,col,0,0,d.normalize());
      }
      function height(u,v){
        const [a,b]=xy(u,v);return ground(a+site.x,b+site.z);
      }
      function dry(u,v){
        const [a,b]=xy(u,v);return inland(a+site.x,b+site.z);
      }
      function reserve(u,v,w,d){
        const [a,b]=xy(u,v),x=site.x+a,z=site.z+b,r=Math.hypot(w,d)/2;
        const record={x,z,c,s,w:w/2,d:d/2};
        for(let i=Math.floor((x-r)/256);i<=Math.floor((x+r)/256);i++)
          for(let j=Math.floor((z-r)/256);j<=Math.floor((z+r)/256);j++){
            const k=bin(i*256,j*256);
            if(!blocks.has(k))blocks.set(k,[]);
            blocks.get(k).push(record);
          }
      }
      const craneCab=(u,y,v)=>{const [x,z]=xy(u,v);cab.push([x,y,z,yaw]);};
      return {length,box,bar,dry,height,reserve,craneCab};
    }
    site.build(field);
    site.draws=[];
    sets.forEach((rows,i)=>{
      if(!rows.length)return;
      const near=i===2||i===3||i===4;
      const geom=i===1||i===3||i===5?drum:hull;
      const mesh=new T.InstancedMesh(geom,i===4?windows:i===5?lantern:surface,rows.length);
      const color=new T.Color();
      rows.forEach(([matrix,tint],k)=>{
        mesh.setMatrixAt(k,matrix);
        mesh.setColorAt(k,color.set(tint));
      });
      mesh.name=site.label+' · 景観（推定）';
      mesh.position.set(site.x,0,site.z);mesh.layers.enable(12);
      if(!i)for(const [x,y,z,theta] of cab)fittingAt(mesh,'CraneCab',x,y,z,theta,.697,1.16,.69);
      mesh.computeBoundingSphere();
      root.add(mesh);site.draws.push({mesh,near});
    });
  }
  if((mode==='havana'||mode==='cubaLoop')&&!localHavana){
    district('El Morro',tower,morro);
    district('Malecón',[-82.3644,23.1422],malecon);
    district('Habana Vieja · Regla · Casablanca',[-82.345,23.137],oldPort);
  }
  if(mode==='havana')district('Miami',[-80.155,25.766],miami);
  if(mode==='mariel'||mode==='cubaLoop'){
    district('Mariel',[-82.763,23.006],mariel);
    if(mode==='mariel')district('Port Everglades',[-80.116,26.082],everglades);
  }
  return {
    occupied(x,z){
      return blocks.get(bin(x,z))?.some(b=>{
        const u=x-b.x,v=z-b.z;
        return Math.abs(u*b.c-v*b.s)<b.w&&Math.abs(u*b.s+v*b.c)<b.d;
      })??false;
    },
    update(pos,low,plan,time=0){
      const sun=env?.uniforms?.solarDir.value.y??1,t=time%15;
      windows.emissiveIntensity=.75*Math.max(0,Math.min(1,(.04-sun)*10));
      // OSM way 242669481: Fl(2) W 15s. The pulse widths are estimates.
      lantern.emissiveIntensity=t<.45||(t>2.25&&t<2.7)?3:0;
      for(const port of ports){
        const d=Math.hypot(pos.x-port.x,pos.z-port.z);
        if(!port.draws&&d<(low?7500:11500))construct(port);
        if(port.draws)for(const {mesh,near} of port.draws)
          mesh.visible=near?!plan&&d<(low?2300:4200):d<(low?8000:12000);
      }
    },
    dispose(){
      for(const port of ports)for(const {mesh} of port.draws??[]){
        mesh.removeFromParent();mesh.dispose();
      }
      for(const obj of [hull,drum,surface,windows,lantern])obj.dispose();
    }
  };
}

// OSM 23918434 and 242669481. The old headland is a terraced stone mass;
// the location, 25 m tower height and paired flashes come from the map.
function morro(field){
  const rim=[[-82.357435,23.150227],[-82.35728,23.150279],[-82.357335,23.15041],
    [-82.35726,23.15051],[-82.35726,23.15066],[-82.35713,23.15073],[-82.35713,23.15082],
    [-82.35676,23.15096],[-82.35646,23.15097],[-82.35625,23.15036],[-82.3561,23.15048],
    [-82.3557,23.15015],[-82.35627,23.15011],[-82.35647,23.15005],[-82.35647,23.14996],
    [-82.3568,23.14999],[-82.35715,23.15014],[-82.357435,23.15018],[-82.357435,23.150227]];
  for(let i=1;i<rim.length;i++){
    const {length:l,box}=field(rim[i-1],rim[i]),h=i===1||i>=16?20:18+(i%4)*.6;
    box(l/2,4,1,l+2.5,12,6,shade);
    box(l/2,h/2,1,l+1,h,3.8,i%3?0xb4956d:0xa78a69);
    // Show the stone courses and the tide-darkened rock on the seaward face.
    box(l/2,h-.9,0,l+1,.64,6.5,light,2);
    box(l/2,5,1,l+1,1.35,6.5,0x8b755f,2);
    for(let x=1;x<l;x+=4.6){
      const v=Math.sin(i*x);
      box(x,1.3+v,1,8,5.4+v,10+v*3,0x70675a,3);
      box(x,7.1+v,1,5,5+v,6.3,0x9a8165,2);
      if(l>8)box(x,h+.5,1,2,.75,4.5,light,2);
    }
    box(l/2,h+.15,1,l+.6,.3,4.3,sand);
  }
  const {box,bar,reserve}=field(tower);
  reserve(55,-41,158,126);
  box(49,9,-31,104,18,68,sand);
  box(12,9,-5,53,18,18,sand);
  box(35,10,-58,75,20,32,0xbca784);
  box(35,22,-54,52,5,18,light);
  box(35,24.7,-54,54,.6,20,0xa0674f);
  for(let x=12;x<=59;x+=5)box(x,22,-44.9,1.45,2,.26,glass,2);
  for(const [y,r,h,tint,kind=1] of [
    [18,12,5,sand],[20.8,8.4,1.6,light],[23.5,6.8,5,0xc5ad8d],[30,6.2,10,0xd4c1a1],
    [36.6,5.65,4.3,0xd5c4aa],[38.65,6.5,.65,light],[39.2,7,.6,shade],
    [39.7,8.2,.6,light],[40.5,5.3,1.3,slate],[42.25,4.4,2.3,glass,5],
    [43.55,5.4,.35,steel],[43.95,4.8,.55,slate],[44.4,3.75,.5,steel],[44.75,2.5,.35,slate],[45.65,.3,1.6,steel]
  ])box(0,y,0,r,h,r,tint,kind);
  for(let i=0;i<16;i++){
    const angle=PI*i/8,x=3.85*Math.cos(angle),z=3.85*Math.sin(angle);
    bar([x,40,z],[x,41.1,z],.1,steel,2);
    bar([x,41.1,z],[3.85*Math.cos(angle+PI/8),41.1,3.85*Math.sin(angle+PI/8)],.1,steel,2);
  }
  for(let y=24;y<=36;y+=5)box(-3,y,0,.45,1.5,.57,glass,2);
  // Estimated low vegetation along the headland behind the historic tower.
  const bluff=field([-82.35605,23.14988],[-82.34895,23.14624]);
  let seed=937;
  const sample=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let i=0;i<340;i++){
    const u=bluff.length*sample(),v=-12-sample()*57+9*Math.sin(u/55);
    if(!bluff.dry(u,v))continue;
    const h=bluff.height(u,v);
    const r=4+sample()*10;
    bluff.box(u,h+.4,v,r,r*.6,r,[0x576940,0x596f52,0x495b3d,0x666e41][i%4],3,0,sample()*.36);
  }
}

// Rows of restored and faded facades on the water-facing edge. Road alignment
// follows OSM. Individual balconies, colours, windows and palms are estimates.
function street(field,a,b,side,back,depth,levels,width=18){
  const {box,bar,length,height,dry,reserve}=field(a,b);
  const n=Math.max(1,Math.floor(length/width)),w=length/n;
  for(let i=0;i<n;i++){
    const u=w*(i+.5),v=side*(back+depth/2);
    if(![-w*.44,w*.44].every(du=>[back,back+depth].every(dv=>dry(u+du,side*dv))))continue;
    const floor=height(u,v),floors=levels+(i*11+Math.floor(u))%3;
    const h=floor+floors*3.35+1,wall=plaster[(i*3+Math.floor(u))%plaster.length];
    const front=v-side*depth/2;
    reserve(u,v,w,depth);
    box(u,h/2-1,v,w-.35,h+2,depth,wall);
    box(u,h+.14,v,w+.12,.44,depth+.7,cream);
    box(u,h+.45,v,w-.95,.25,depth-1.1,shade,2);
    if(i%3)box(u-w*.18,h+1.55,v+side*2,w*.34,2.7,depth*.28,light,2);
    const bays=Math.max(2,Math.floor(w/4.1)),s=w/bays;
    for(let j=0;j<bays;j++){
      const x=u+(j-(bays-1)/2)*s;
      box(x,floor+1.7,front,s*.54,3.42,.34,glass,2);
      for(let k=1;k<floors;k++){
        const y=floor+2.2+k*3.35;
        box(x,y,front,s*.46,2.18,.32,(i+j+k)%2?0x2e4949:0x455768,(3*i+j+k)%5?2:4);
        if(k===1||k===floors-1){
          box(x,y-1.2,front-side*.6,s*.75,.24,1.43,cream,2);
          box(x,y-.66,front-side*1.25,s*.75,.7,.1,i%2?slate:cream,2);
        }
      }
    }
    if(i%3===1){
      const z=front-side*4,x=u+w*.3;
      if(!dry(x,z))continue;
      const y=height(x,z)+8+i%5;
      bar([x,0,z],[x+1,y,z],.48,shade,2);
      for(let k=0;k<6;k++){
        const co=Math.cos(k*PI/3),si=Math.sin(k*PI/3);
        bar([x+1,y,z],[x+1+co*3.9,y+(k%2?-.92:.86),z+si*3.9],.87,k%2?0x3d6539:0x5c7a39,2);
      }
    }
  }
}

function malecon(field){
  const road=[[-82.37054,23.14162],[-82.36898,23.14162],[-82.3667,23.14192],
    [-82.36479,23.1421],[-82.36314,23.14264],[-82.36145,23.14359],
    [-82.35991,23.14469],[-82.35889,23.14556],[-82.3586,23.14574]];
  for(let i=1;i<road.length;i++){
    const a=road[i-1],b=road[i],{box,height,dry,length:l}=field(a,b);
    const parts=Math.ceil(l/21),step=l/parts;
    for(let j=0;j<parts;j++){
      const u=(j+.5)*step,y=height(u,0)+.15;
      if(!dry(u,0))continue;
      box(u,y/2-.3,0,step+.22,y+.6,18,0x706f6b);
      box(u,y+.05,-.2,step,.06,.34,0xbfb69d,2);
      box(u,y-.3,-10.4,step+1,1.55,3.5,light);
      box(u,y/2,-12.1,step+1.2,y+2.1,1.8,0xb4a081);
      if(j%2===0){
        box(u,y+3.1,-10, .19,6.2,.19,steel,2);
        box(u,y+6.2,-10,.59,.45,.59,light,4);
      }
    }
    street(field,a,b,1,16,21,3);
  }
  const {box,height}=field([-82.35863,23.14547],[-82.3579,23.14536]);
  const y=height(0,0);
  box(0,13+y/2,0,48,26+y,52,0xbca489);
  for(let k=0;k<8;k++){
    box(0,y+3+k*3.05,0,48.6,1.9,52.5,0x46555a,2);
    box(0,y+4.4+k*3.05,0,49.8,.4,53,light);
  }
  box(0,y+28,0,42,4,33,cream);
}

// Twin pitches with a separate raised ridge and a dark, ribbed shed facade.
function shed(field,a,b,depth,h,roof){
  const {box,height,length:l,reserve}=field(a,b),y=Math.max(2.4,height(l/2,0));
  reserve(l/2,0,l+5,depth+4);
  box(l/2,y/2-1,0,l+5,y+2,depth+5,0x817a6d);
  box(l/2,y+h/2,0,l,h,depth,0xb8b29f);
  box(l/2,y+h-1.5,0,l+.2,1.84,depth+.32,slate);
  for(const side of [-1,1]){
    box(l/2,y+h+depth*.046,side*depth*.25,l+1,.75,depth*.526,roof,0,0,side*.183);
    for(let x=4;x<l;x+=10){
      box(x,y+h*.46,side*depth*.5,.58,h*.94,.6,cream,2);
      box(x+3,y+h*.31,side*depth*.5,4,h*.62,.21,steel,2);
    }
    for(let z=-depth*.4;z<depth*.46;z+=6)
      box(side===1?l:0,y+h*.37,z,.39,h*.7,4,glass,2);
  }
  box(l/2,y+h+depth*.096,0,l,.61,.78,cream,2);
}

function oldPort(field){
  // La Punta opposite El Morro, and the block front along Avenida del Puerto.
  const punta=field([-82.35757,23.14599],[-82.357,23.14615]);
  punta.reserve(0,0,82,68);
  punta.box(0,3.6,0,66,9.5,46,0xb29572);
  for(const u of [-27,27])for(const z of [-17,17]){
    punta.box(u,4,z,21,10,20,sand,0,PI/4);
    punta.box(u,9.2,z,21.5,.5,20.5,light,2,PI/4);
  }
  street(field,[-82.35349,23.1445],[-82.35015,23.14246],1,32,24,3);
  street(field,[-82.34966,23.14218],[-82.34805,23.13879],1,42,29,2);
  street(field,[-82.34804,23.13879],[-82.34765,23.13698],1,31,27,3);
  // Havana Cathedral's unequal bell towers. Regla and Casablanca's
  // neighbourhood churches mark the distinct shores across the harbour.
  for(const [lon,lat,size,tint] of [[-82.351804,23.14128,1,sand],[-82.336016,23.13136,.69,0xd6be85],
    [-82.340351,23.142691,.59,0xdab492],[-82.348423,23.137043,.92,0xba996f]]){
    const {box,height,reserve}=field([lon,lat],[lon+.001,lat+.0004]);
    const h=height(0,0),r=size;
    reserve(0,0,34*r,44*r);
    box(0,h/2+9*r,0,32*r,h+18*r,42*r,tint);
    box(0,h+17.8*r,0,33*r,.85,44*r,cream);
    box(0,h+18*r,-6*r,15*r,8*r,15*r,sand,1);
    for(let j=0;j<6;j++)box(0,h+(22+j)*r,-6*r,(15-j*1.66)*r,1.23*r,(15-j*1.66)*r,0x8d9e8d,1);
    for(const s of [-1,1]){
      const y=h+(s===1?30:27)*r;
      box(s*12*r,y/2,17*r,8*r,y,8*r,tint);
      box(s*12*r,y-4*r,17*r,8.27*r,4.8*r,3*r,glass,2);
      box(s*12*r,y-4*r,17*r,3*r,4.8*r,8.27*r,glass,2);
      box(s*12*r,y,17*r,9*r,1,9*r,light);
      box(s*12*r,y+1.5*r,17*r,5.4*r,3*r,5.4*r,tint,1);
    }
  }
  // OSM Sierra Maestra, La Machina, Santa Clara and the south cargo quay.
  shed(field,[-82.34779,23.13774],[-82.34594,23.13791],39,13,0x978d7b);
  shed(field,[-82.34725,23.13661],[-82.34568,23.13677],37,10,0xb98262);
  shed(field,[-82.34676,23.13546],[-82.34524,23.1356],33,11,0x947a67);
  shed(field,[-82.34928,23.1289],[-82.34844,23.128],19,9,0x938e80);
  street(field,[-82.34563,23.14253],[-82.34477,23.14205],-1,19,18,1);
  street(field,[-82.34398,23.14191],[-82.3405,23.14191],-1,42,21,2);
  street(field,[-82.33735,23.13074],[-82.3383,23.12999],-1,36,21,2);
  street(field,[-82.33598,23.13135],[-82.33458,23.13181],1,36,20,2);
  // Small quayside cranes rather than a second deep-sea container terminal.
  const east=field([-82.34167,23.12337],[-82.3372,23.12679]);
  const west=field([-82.3466,23.1261],[-82.35053,23.12299]);
  for(const quay of [east,west])for(const x of [58,148,240,335]){
    if(!quay.dry(x,-13))continue;
    const {box,bar}=quay,h=quay.height(x,-13)+13;
    box(x,h/2,-13,5,h,5,slate,1);
    box(x,h,-13,6,5,10,ochre);
    bar([x,h+1,-13],[x,h+29,-11],1.85,brick);
    bar([x,h,-13],[x,h+18,21],1.65,ochre);
    bar([x,h+29,-11],[x,h+18,21],.52,steel,2);
    bar([x,h+18,21],[x,h-1,21],.23,steel,2);
  }
}

// The four STS cranes on a ~702 m berth follow the JICA transport study,
// https://openjicareport.jica.go.jp/pdf/1000050716_02.pdf#page=59.
// Crane origins along each shore come from OSM. Truss and cargo details,
// luff angles and other dimensions are schematic and have no collision body.
function gantry(q,x,tint,raised){
  const {box,bar,reserve,height}=q;
  const y=height(x,-20),bridge=y+44,top=bridge+28;
  reserve(x,-18,39,41);
  const boomY=bridge+(raised?52:0),tip=raised?25:58;
  for(const side of [-1,1]){
    const u=x+side*9;
    for(const v of [-35,-7]){
      box(u,y+1,v,4,3.8,9,steel);
      box(u,y-.15,v,3.3,2,12,glass,2);
      bar([u,y+1,v],[x+side*6,bridge,v],2.65,tint);
      bar([u,y+3,v],[x+side*6,bridge-18,-21],1.06,tint,2);
    }
    const a=x+side*5.6;
    bar([u,bridge-16,-35],[u,bridge-16,-7],1.8,tint);
    bar([a,bridge,-35],[a,top,-12],1.62,tint);
    bar([a,bridge,-7],[a,top,-12],2.35,tint);
    bar([a,top,-12],[a,bridge,-53],.46,steel);
    bar([a,top,-12],[a,boomY,tip],.55,slate);
    bar([a,top,-12],[a,(bridge+boomY)/2,tip/2],.4,slate,2);
    box(a,bridge,-26,1.9,2.7,57,tint);
    bar([a,bridge,2],[a,boomY,tip],2.1,tint);
    bar([a,bridge+2.5,2],[a,boomY+2.5,tip],.49,cream,2);
    for(let k=0;k<10;k++)bar([a,bridge+(boomY-bridge)*k/10,2+(tip-2)*k/10],
      [a,bridge+2.5+(boomY-bridge)*(k+1)/10,2+(tip-2)*(k+1)/10],.3,cream,2);
    box(x,bridge-14,side===1?-7:-35,16,2.6,2.6,tint);
  }
  box(x,top,-12,13,2.8,2.4,cream);
  box(x,bridge+4,-42,13,6.8,12,cream);
  box(x,bridge+3.6,-42,13.2,1.8,12.2,slate,2);
  box(x,bridge-2,0,14,2,6,tint);
  box(x+5,bridge-4,0,3.3,4,3.3,cream,2);
  box(x+5,bridge-4,0,3.4,1.7,3.4,glass,2);
  q.craneCab(x+5,bridge-4,0);
  if(!raised){
    box(x,bridge,23,13,2.9,4.1,slate);
    for(const s of [-4,4]){
      bar([x+s,bridge,23],[x+s,bridge-14,23],.23,steel,2);
    }
    box(x,bridge-14,23,11,1.1,2.1,ochre,2);
  }
}

function quay(field,a,b,cranes,tint,rows){
  const q=field(a,b);
  const {length:l,box,height,dry,reserve}=q;
  const n=Math.round(l/26),w=l/n;
  for(let k=0;k<n;k++){
    const x=(k+.5)*w,y=height(x,-3)+.1;
    box(x,y/2-2,-2.8,w+.1,y+4,6,0x807b70);
    box(x,y,-2.8,w+.15,.34,6.2,0xc0b6a1);
    box(x,y-1.75,.3,2.6,3.82,1.1,0x2f3838,2);
    box(x+3,y+.53,-1,.8,.92,.8,ochre,2);
    if(k%5===2&&dry(x,-49)){
      reserve(x,-49,5,5);
      box(x,y+12,-49,.63,28,.63,slate);
      box(x,y+25,-49,6,1.2,1.6,light,4);
    }
  }
  for(let i=0;i<cranes.length;i++)gantry(q,cranes[i],tint,i%3===1);
  for(let j=0;j<rows;j++){
    const z=-59-j*23;
    for(let k=0;k<Math.floor((l-16)/13);k++){
      const x=14+k*13;
      if(k%8===7||!dry(x-6,z-6)||!dry(x+6,z+6)||!dry(x-6,z+6)||!dry(x+6,z-6))continue;
      reserve(x,z,13,14);
      const count=1+((k*3+Math.floor(k/3)+j*7)%4),y=height(x,z);
      const base=boxes[(j+k*3)%boxes.length];
      box(x,y+count*1.25-.46,z,11.9,count*2.5+.8,10.3,base);
      for(let r=0;r<count;r++)
        box(x,y+r*2.57+1.25,z+4.22,12.05,2.48,2.37,boxes[(j+5*k+r)%boxes.length],2);
    }
  }
}
function mariel(field){
  quay(field,[-82.76545,23.00432],[-82.75974,23.00784],[169,436,512,599],0x388483,6);
  const yard=field([-82.76545,23.00432],[-82.75974,23.00784]);
  for(let i=0;i<12;i++){
    const x=65+Math.floor(i/3)*157+(i%3)*29,z=-70-(i%3)*46;
    if(!yard.dry(x-8,z-11)||!yard.dry(x+8,z+11))continue;
    const y=yard.height(x,z);
    for(const dx of [-6,6]){
      for(const dz of [-10,10])yard.box(x+dx,y+7,z+dz,1.2,17,1.4,0x3d787c);
      yard.box(x+dx,y+15.3,z,1.8,1.7,24,cream);
    }
    yard.box(x,y+15.28,z,12,2,4,0x3d787c);
  }
  shed(field,[-82.76895,23.00444],[-82.76847,23.00446],29,10,0x9ea8a8);
  shed(field,[-82.76742,23.00643],[-82.76706,23.0065],25,8,0x8f9b9e);
}
function skyline(field,towers){
  // OSM tower centres and heights, simplified stepped profiles. Infill sits
  // in the regular scene tiles. No names or signage are rendered.
  for(const [lon,lat,h,w] of towers){
    const {box,height,dry,reserve}=field([lon,lat]);
    if(!dry(0,0))continue;
    reserve(0,0,w,w);
    const y=height(0,0),d=w*.71;
    box(0,y+h/2,0,w,h,d,0x718f9a);
    for(const s of [-1,1])box(s*w*.48,y+h/2,0,w*.09,h+3,d*1.03,cream);
    for(let j=4;j<h;j+=6){
      box(0,y+j,0,w*1.04,1.25,d*1.07,cream,2);
      if(j%5<2)box(0,y+j+1,0,w*.57,1.15,d*1.05,slate,4);
    }
    box(0,y+h-2,0,w+2,4,d+1.5,cream);
    box(0,y+h+1,0,w*.68,3,d*.73,slate);
  }
}
function miami(field){
  quay(field,[-80.161,25.76646],[-80.14722,25.76610],
    [67,103,184,357,436,568,685,967,1258,1345],0x397c94,5);
  quay(field,[-80.16415,25.76784],[-80.161,25.76646],[65,213,289],0x397c94,2);
  skyline(field,[[-80.19029,25.76319,265,45],[-80.18804,25.77071,249,47],
    [-80.18766,25.77227,233,49],[-80.19249,25.76608,220,44],[-80.19025,25.7852,212,46],
    [-80.19095,25.78079,207,36],[-80.1896,25.77128,197,43],[-80.1902,25.76503,190,44]]);
}
function everglades(field){
  quay(field,[-80.11554,26.06733],[-80.1154,26.07279],[171,336,449],0x3e7999,6);
  quay(field,[-80.11659,26.06536],[-80.11554,26.06733],[86,193],0x3e7999,2);
  quay(field,[-80.11545,26.07283],[-80.12272,26.07277],[54,160],0x3e7999,1);
  quay(field,[-80.12025,26.09547],[-80.12039,26.09989],[],slate,0);
  shed(field,[-80.12104,26.09793],[-80.121,26.09686],47,12,0xb8c4c4);
  shed(field,[-80.12249,26.09214],[-80.1216,26.09217],20,12,0x9faeb2);
  skyline(field,[[-80.10644,26.09591,99,48],[-80.10728,26.09656,75,43],
    [-80.10863,26.09632,48,37],[-80.10875,26.09525,48,32],[-80.10861,26.09712,42,33],
    [-80.10863,26.09802,42,37]]);
}
