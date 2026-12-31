import {portForm,portRound} from './pier-parts.js';
// Tokyo waterfront, WGS84 plan from OpenStreetMap contributors (ODbL).
// See docs/ariake-quays.md for feature IDs and which details are estimates.
import * as T from '../vendor/three.module.min.js';
import {installLandmark} from './landmark-model.js';
import {project} from './coordinates.js';
import {portPaint} from './paint.js';
import {canopyShape} from './ariake-trees.js';
import {fittingAt} from './equipment-points.js';

const stone=0x999891, edge=0xc5c0b2, shadow=0x495458, rubber=0x262b30,
  white=0xe2e4df, metal=0x8b999b, steel=0x455966, glass=0x3c687b, amber=0xeba841;

// The two reclaimed districts have nearly parallel quay faces. X follows
// the cruise berth SE and v points NE, inland from the passenger waterfront.
function batch(root,name,key){
  const group=new T.Group(),pieces=[[],[],[]],verts=[],colors=[];
  group.name=name;root.add(group);
  const up=new T.Vector3(0,1,0);
  const point=([x,y,v])=>new T.Vector3(x,y,-v);
  function block(x,y,v,w,h,d,tint,kind=0,angle=0){
    const q=new T.Quaternion().setFromAxisAngle(up,angle);
    pieces[kind].push([new T.Matrix4().compose(point([x,y,v]),q,new T.Vector3(w,h,d)),tint]);
  }
  function strut(a,b,w,tint,d=w){
    const start=point(a),delta=point(b).sub(start),len=delta.length();
    const q=new T.Quaternion().setFromUnitVectors(up,delta.clone().normalize());
    pieces[0].push([new T.Matrix4().compose(start.addScaledVector(delta,.5),q,new T.Vector3(w,len,d)),tint]);
  }
  function quad(a,b,c,d,tint){
    const color=portPaint(new T.Color(tint));
    for(const p of [a,b,c,c,d,a]){
      verts.push(p[0],p[1],-p[2]);colors.push(color.r,color.g,color.b);
    }
  }
  function finish(){
    for(let i=0;i<pieces.length;i++){
      const part=pieces[i];
      if(!part.length)continue;
      const shape=i===0?portForm(T,'Plate'):i===1?portRound(T,'Post',.5,.5,1):canopyShape();
      const mesh=new T.InstancedMesh(shape,new T.MeshLambertMaterial({vertexColors:i===2}),part.length);
      if(i===2)mesh.material.userData.crown=true;
      part.forEach(([matrix,tint],j)=>{
        mesh.setMatrixAt(j,matrix);
        mesh.setColorAt(j,portPaint(new T.Color(tint)));
      });
      mesh.layers.enable(12);mesh.name=name;group.add(mesh);
    }
    if(verts.length){
      const shape=new T.BufferGeometry();
      shape.setAttribute('position',new T.Float32BufferAttribute(verts,3));
      shape.setAttribute('color',new T.Float32BufferAttribute(colors,3));
      shape.computeVertexNormals();
      const roof=new T.Mesh(shape,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}));
      roof.name=name+'・屋根';roof.layers.enable(12);group.add(roof);
      if(typeof ARIAKE_GLB!=='undefined')installLandmark(root,ARIAKE_GLB,[{key,mesh:roof}]);
    }
  }
  return {block,strut,quad,finish,fitting:(...args)=>fittingAt(group,...args)};
}

function planting({block},seed){
  const greens=[0x578342,0x4f7151,0x7c994f,0x889959,0x416b55,0x567e47];
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function tree(x,v,y=3){
    const h=5.4+5.5*rnd(),w=h*(.72+rnd()*.38);
    block(x,y+h*.17,v,.46,h*.98,.46,0x634f3f);
    const tint=greens[Math.floor(rnd()*greens.length)];
    block(x,y+h*.78,v,w,h*.89,w,tint,2,rnd()*3);
    block(x+w*.23,y+h*.62,v-w*.15,w*.82,h*.67,w*.79,tint,2,rnd()*3);
  }
  return {tree,rnd};
}

function berth({fitting},x1,x2,y,v,spacing){
  const count=Math.ceil((x2-x1)/spacing);
  for(let i=0;i<count;i++){
    const x=x1+(x2-x1)*(i+.5)/count;
    fitting('PierPad',x,y-2.45,.73-v,0,2.5,3.9,1.26);
    fitting('ShorePost',x+4,y,-v-1.1,0,1.27,1.15,1.1);
  }
}

function terminal(draw){
  const {block,strut,quad}=draw;
  // 371 m continuous apron plus the NW mooring extension. Do not stretch
  // the full-width slab into the isolated mooring point.
  block(185.5,3,15,371,2.2,30,stone);
  block(185.5,3.75,-.25,371,.59,.72,edge);
  block(144.6,3,51.5,252,2.2,43,0xaba9a0);
  block(29,3,75,20,2.2,4,stone);
  block(185.5,2.05,0,371,.5,.85,shadow);
  for(let i=0;i<25;i++){
    const x=6+i*15;
    for(const v of [2,24,68]){
      if(v>24&&(x<19||x>270))continue;
      block(x,-.6,v,2.3,6.4,2.3,steel,1);
    }
  }
  berth(draw,0,371,4.1,0,23);
  block(-49,3,5,18,2.2,10,stone);
  for(const x of [-55,-43])block(x,-.4,5,3,5.4,3,steel,1);
  strut([-40,3.55,5],[-27,3.55,27],3,metal);
  strut([-27,3.55,27],[1,3.55,17],3,metal);
  block(429,1.1,2.4,107,3.4,4.8,stone);
  // Road viaduct and separate pedestrian connection to the park.
  const road=[[25,77],[25,215],[29,246],[37,268],[53,300],[69,340],[76,375],[76,400]];
  for(let i=1;i<road.length;i++){
    const [x,v]=road[i-1],[u,w]=road[i],len=Math.hypot(w-v,u-x),angle=Math.atan2(w-v,u-x);
    const width=i<4?12:16;
    block((x+u)/2,3.23,(v+w)/2,len+1.55,1.6,width,shadow,0,angle);
    for(const sign of [-1,1])strut([x+sign*width/2,4.36,v],[u+sign*width/2,4.36,w],.76,edge);
    for(let k=0;k<len;k+=32)block(x+k*(u-x)/len,.2,v+k*(w-v)/len,3,5,3,stone,1);
  }
  block(10,3.33,36.5,19,1.5,17,stone);
  block(-2,3.35,64,44,1.5,10,edge,0,1.905);
  block(65,1,114,50,1.5,9,metal);
  block(44,2.6,92,3,1.7,39,white);
  for(const x of [184,235,273,316,389,464]){
    const len=x>380?124:70;
    block(x,1,260-len/2,8,1.6,len,stone);
    for(let i=0;i<len;i+=14)for(const s of [-1,1])
      draw.fitting('PierPad',x+4.07*s,1,i-255,s*Math.PI/2,1.1,2,.46);
  }
  // Terminal facade, 4 levels. Alternating gallery, deep glazing and deck.
  block(140,8.9,51.4,139.5,9.6,41.4,steel);
  block(140,18.6,53,138,9.9,36,glass);
  for(const y of [9.4,15,21.3]){
    block(140,y,51.5,140.2,.95,43.4,white);
    block(140,y-.71,30.35,140,.44,.9,shadow);
  }
  block(140,12.2,30.5,140,3.3,1.1,glass);
  block(140,17.8,31.4,139,4.4,3.7,glass);
  for(let i=0;i<=20;i++){
    const x=70+7*i;
    block(x,13.5,29.5,.56,18.8,.74,white);
    block(x,23.4,34.7,.46,5.1,.7,metal);
  }
  for(const x of [91,119,160,188]){
    for(const j of [-1,1])strut([x,4.2,28],[x+j*6.7,14.6,28],1.12,white);
  }
  block(52,9,35,36,9.8,6,white);
  block(52,11.2,31.8,36,3.2,.5,glass);
  // A smooth flared roof rising towards the northeast, continuous eave,
  // soffit and high clerestory. Height measured from the terminal ground.
  const roof=(u,v)=>[140+u*(76+3*v),26.2+6.5*v+(4.2+2.2*v)*u*u,26+51*v];
  const down=([x,y,v],h)=>[x,y-h,v];
  for(let i=0;i<24;i++){
    const l=i/12-1,r=(i+1)/12-1,a=roof(l,0),b=roof(r,0),c=roof(r,1),d=roof(l,1);
    quad(a,b,c,d,0xcbd3d7);
    quad(down(a,1.45),down(b,1.45),down(c,1.45),down(d,1.45),0x91795e);
    for(const [p,q] of [[a,b],[c,d],...(i===0?[[d,a]]:i===23?[[b,c]]:[])]){
      quad(p,q,down(q,1.45),down(p,1.45),white);
    }
  }
  // Glazed enclosure is recessed from both the apron and the roof tips.
  // Fit each segment to the soffit, leaving an open observation terrace.
  function panel(x,v){
    const d=(v-26)/51;
    return [x,roof((x-140)/(76+d*3),d)[1]-1.35,v];
  }
  function curtain(a,b){
    quad([a[0],23.36,a[2]],[b[0],23.36,b[2]],b,a,0x476e7c);
  }
  for(const v of [36,70])for(let i=0;i<20;i++)curtain(panel(71+6.9*i,v),panel(71+6.9*(i+1),v));
  for(const x of [71.1,208.9])curtain(panel(x,36),panel(x,70));
  for(let i=0;i<=10;i++){
    const x=71+i*13.8;
    for(const [v,d] of [[36,.2],[70,.86]]){
      const h=roof((x-140)/78,d)[1]-21.5;
      block(x,21+h/2,v,.84,h,.84,white);
    }
  }
  for(const x of [92,189]){
    for(const side of [-1,1]){
      block(x+side*3,9,8,1,10,1,metal);
      block(x+side*3,5,8,1.8,1.9,4,rubber);
    }
    block(x,13,8,8,4.6,7.4,white);
    block(x,13.3,4.2,7,2,.38,glass);
    block(x,14.6,21,5.2,4.7,21,white);
    for(const sign of [-1,1])block(x+sign*2.7,14.6,21,.35,2.3,21,glass);
  }
  // Forecourt: rail tracks for the boarding bridges, sheltered exterior
  // gallery and a scalloped line of shade below the observation deck.
  for(const v of [6,11])block(144,4.16,v,194,.15,.49,steel);
  block(140,20.94,28.85,141,.55,4.76,steel);
  block(140,21.5,26.53,142,.97,.48,white);
  block(140,22.62,26.79,141,1.26,.22,0x708e9b);
  for(let i=0;i<20;i++){
    const x=73.5+7*i;
    block(x,11.1,29.86,6.1,1.3,.68,i%3?0x588496:0x416b81);
    block(x,5.89,30.54,5.9,3.33,.54,i%5?0x31475a:0xa8b5b4);
    block(x,17.7,29.32,.38,4.21,.54,0xa7bac0);
  }
  for(const x of [70,210]){
    block(x,15.16,51.6,1,1.35,43.5,white);
    for(const v of [38,48,58,68])block(x,13,v,1.1,17,1.23,edge);
  }
  for(const x of [36,61,230,266,349]){
    block(x,11.6,26,.39,15,.39,steel);
    block(x,19.2,26,3.4,.88,.75,metal);
    block(x,19.18,25.5,2.7,.6,.32,white);
  }
  // Higashiyashio greenway, Aomi north wharf and two OSM wooded areas.
  const {tree,rnd}=planting(draw,1358);
  block(-7,2.36,238,15,4.33,306,0x799154);
  block(-108,2.25,135,166,4.8,28,0x758c51,0,.04);
  for(let i=0;i<38;i++)tree(-3-rnd()*8,91+i*7.8,4.45);
  for(let i=0;i<25;i++)tree(-25-i*6.7,130+rnd()*18,4.3);
  for(let i=0;i<21;i++)tree(141+rnd()*17,256+i*6.7,4.6);
  for(let i=0;i<20;i++)if(i<7||i>10)tree(6+i*7.4,395+rnd()*12,5.2);
}

function canal(draw){
  const {block,quad,strut}=draw;
  // Metres along the OSM coast, including the step between the two reaches
  // on the opposite side. The centre of the canal remains unobstructed.
  for(const [a,b,v,slope,side] of [[51,1127,2386.2,.0027,1],[150,723,2087.1,-.0068,-1],[723,1112,2083.2,.0126,-1]]){
    const middle=(a+b)/2,n=Math.ceil((b-a)/22),step=(b-a)/n;
    const at=x=>v+slope*(x-a);
    block(middle,1.05,at(middle)+1.55*side,b-a,4.8,5.5,stone,0,slope);
    block(middle,3.35,at(middle)+2.6*side,b-a,.54,7.8,edge,0,slope);
    block(middle,.65,at(middle)-1.38*side,b-a,1.1,.52,shadow,0,slope);
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*step,z=at(x);
      block(x,1.81,z-1.27*side,.52,3,.44,0x797b71);
      if(side<0||x>575) {
        const yaw=slope+(side<0?Math.PI:0);
        draw.fitting('PierPad',x+4,1.6,-at(x+4)+1.5*side,yaw,1.55,3.6,1.1);
        draw.fitting('ShorePost',x+6,3.62,-at(x+6)-side,yaw,1.28,1.06,1);
      }
    }
  }
  block(50,1.02,2131,5,4.8,512,stone);
  block(50,3.46,2131,6,.46,512,edge);
  block(36,1.4,2245,24,4.6,278,0x758852);
  block(101,1.96,2401,97,3.63,25,0xb9ada0);
  block(200,1.4,2398,130,4.6,16,0x758852);
  // Gentle slope from the promenade to the pavement by the exhibition halls.
  function slope(a,b,v,w,y,h,tint){
    quad([a,y,v],[b,y,v],[b,h,w],[a,h,w],tint);
  }
  slope(138,572,2394,2424,4.1,4.96,0x779555);
  slope(57,138,2394,2424,4.08,4.96,0xaba694);
  slope(57,572,2387,2394,3.79,4.09,0xc7b598);
  block(314.5,3.83,2424,515,2.23,1,0x938e7c);
  block(95.5,3.87,2430,5,2.28,32,0xcab6a3);
  block(95.5,3.48,2449,5,1.53,6,0xafa99f);
  // Ariake waterbus stop, distinctive stepped footprint + curved canopy.
  block(102,7.25,2408,64,8.5,12,0x5e6b75);
  block(118,7.25,2396,43,8.5,13,0x6b7881);
  block(118,8.8,2389.4,42.8,3.2,.54,glass);
  block(118,6.8,2388.9,44,.82,2.3,white);
  block(83,7.65,2396,27,7.8,12,0x7b888b);
  block(83,8.32,2389.74,27,3.7,.75,glass);
  block(83,11.59,2396,28,.7,13.5,0xb9c2bf);
  block(83,6.19,2388.9,28,.8,3.2,0xc8cac1);
  block(97,11.73,2409,67,.59,11.5,metal);
  for(let i=0;i<5;i++)block(71+5.9*i,7.5,2389.25,.83,8.39,.91,edge);
  for(let i=0;i<8;i++){
    const x=100.5+5*i;
    block(x,5.19,2389.16,3.84,2.9,.54,i===4?0x84a3ab:0x344e58);
    block(x,8.78,2388.88,.31,3.42,.42,metal);
  }
  for(let i=0;i<9;i++)block(98+5*i,7.6,2388.84,.55,8,.69,edge);
  for(let i=0;i<14;i++){
    const arch=k=>[97+3*k,11.83+3*Math.sin(k*Math.PI/14)];
    quad([...arch(i),2387],[...arch(i+1),2387],[...arch(i+1),2406],[...arch(i),2406],white);
    quad([...arch(i),2389.11],[...arch(i+1),2389.11],[100+3*i,11.33,2389.11],[97+3*i,11.33,2389.11],glass);
    strut([...arch(i),2387],[...arch(i+1),2387],.57,0xbfcacd);
  }
  block(124,1.15,2352,10,1.5,42,shadow);
  block(124,2,2352,10.3,.35,42.2,edge);
  for(let i=0;i<6;i++)for(const x of [120,128])block(x,4.15,2334+7*i,.47,4.45,.47,steel);
  block(124,6.55,2352,8.9,.57,41,0x537381);
  for(const x of [119.55,128.45]){
    block(x,6.45,2352,.27,.86,41.3,edge);
    const s=Math.sign(x-124);
    for(let i=0;i<7;i++)draw.fitting('PierPad',124+s*5.13,1.13,-2352+6*i-18,s*Math.PI/2,5.95,.78,.42);
    block(x,3.12,2361,.18,.21,23.3,white);
    for(const v of [2337,2368])block(x,2.16,v,.81,5.93,.81,steel,1);
    strut([x,2.44,2372],[x,3.79,2387],.47,metal);
  }
  block(124,7.1,2380,6,.66,16,0x69818a);
  for(const x of [121.5,126.5]){
    for(const v of [2373,2386])block(x,4.6,v,.4,4.75,.4,metal);
    strut([x,3.24,2372],[x,4.9,2388],.2,white);
  }
  quad([122,2.14,2372],[126,2.14,2372],[126,3.72,2389],[122,3.72,2389],metal);
  // Ariake west pier park. Walk locations follow OSM paths. Repeated
  // planting and individual fittings are a schematic treatment.
  block(416,1.57,2406,319,4.72,31.4,0x728555);
  block(416,3.92,2391.1,320,.39,6,0xc4af91);
  slope(297,546,2410.5,2413.5,4.7,4.8,0xc5b493);
  for(const [x,v,u,w] of [[333,2412,383,2392],[453,2393,526,2406],[526,2406,546,2406],[546,2406,546,2412]]){
    const slopeAt=p=>Math.max(4.2,4.23+(p-2394)*.029);
    const dy=(u-x)/Math.hypot(u-x,w-v)*1.4,dx=-(w-v)/Math.hypot(u-x,w-v)*1.4;
    const path=(a,b,s)=>[a+s*dx,slopeAt(b+s*dy),b+s*dy];
    quad(path(x,v,1),path(u,w,1),path(u,w,-1),path(x,v,-1),edge);
  }
  for(const y of [4.31,4.94])block(360,y,2387.3,430,.17,.2,metal);
  for(let i=0;i<108;i++)block(146+4*i,4.24,2387.3,.2,1.5,.26,steel);
  for(let i=0;i<11;i++){
    const x=280+i*28;
    block(x,6.9,2395,.32,6.2,.32,steel);
    block(x,10.1,2395,1.3,.55,1.3,white);
    block(x+3,4.4,2394.5,3.3,.76,.7,0x996c4e);
  }
  for(let i=0;i<12;i++){
    const a=i*Math.PI/6,h=3.4+.85*(i%4);
    block(405+5*Math.cos(a),3.92+h/2,2401+5*Math.sin(a),1.13,h,1.13,edge);
  }
  const {tree,rnd}=planting(draw,123456);
  for(let i=0;i<77;i++){
    const x=143+5.5*i+rnd()*3;
    tree(x,2417+rnd()*4,4.82);
    if(Math.abs(x-405)>11&&rnd()>.19)tree(x,2397+rnd()*7,4.17);
    if(i%6!==0)block(x,4.75,2395,6.2,1.22+rnd()*.78,2.7,i%3?0x689449:0x809e49,2);
  }
  for(let i=0;i<34;i++){
    tree(34+rnd()*8,2106+i*8.4,3.72);
    tree(21+rnd()*8,2106+i*8.4,4.08);
  }
  for(let i=0;i<14;i++){
    tree(57+5.9*i,2419,4.67);
    if(i<5)tree(58,2394+i*4.4,4.04);
  }
  // Elevated pedestrian connection on the landward side of the stop.
  block(95,8.05,2430,5.4,.91,32,edge);
  for(const x of [92.4,97.6])block(x,9.03,2430,.32,1.18,32,metal);
  for(const v of [2418,2433,2445])block(95,6.3,v,1.6,3.55,1.6,stone);
  for(let i=0;i<20;i++)block(95,5.66-i*.115,2446+i*.4,5.5,5.17-i*.23,.4,edge);
}

export function roofPlans(emit){
  for(const build of [terminal,canal]){
    build({block(){},strut(){},fitting(){},quad(a,b,c,d,tint){
      emit(build===terminal?'CruiseRoof':'CanalRoof',tint,[a,b,c,d].map(([x,y,v])=>[x,y,-v]));
    }});
  }
}
export function createAriakeQuays(scene,daylight){
  const origin=project(139.7698724,35.6183289),end=project(139.7721297,35.6155487);
  const frame=new T.Group();
  frame.name='青海・有明の水際';
  frame.position.set(origin.x,0,origin.z);
  frame.rotation.y=-Math.atan2(end.z-origin.z,end.x-origin.x);
  for(const x of [92,189])fittingAt(frame,'PassengerLink',x,4.1,-8);
  scene.add(frame);
  for(const [name,build] of [['東京国際クルーズターミナル',terminal],['有明西ふ頭公園・有明客船ターミナル',canal]]){
    const draw=batch(frame,name,build===terminal?'CruiseRoof':'CanalRoof');
    build(draw);
    draw.finish();
  }
}
