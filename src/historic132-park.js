import {shadeCrown} from './tree-crowns.js';
import {portForm,portRound} from './pier-parts.js';
import * as T from 'three';
import {project} from './coordinates.js';

// The centre is halfway between the bow and stern vertices of the bundled
// PLATEAU footprint. The old waterline above MSL is a modelling estimate.
export const historic132Site={lon:139.67434066,lat:35.28518694,heading:8.68,deckBase:1.15};

// The generalised bay terrain renders 2.1 + 1.48 * DEM. Four inland grid
// nodes would otherwise lift the level pavement above the boarding stairs.
export function prepareHistoric132Ground(terrain){
  const p=terrain.positions;
  for(let i=0;i<p.length;i+=3){
    if((p[i]===-6950&&[-4050,-3950,-3850].includes(p[i+2]))||
       (p[i]===-7050&&p[i+2]===-4050))p[i+1]=Math.min(.11,p[i+1]);
  }
}

// Digitised landmarks in the GSI seamlessphoto / std mosaic, z18,
// top left tile (232777,103578). The axes are east and south, as in project().
function plan(x,y){
  const lon=(232777+x/256)*360/262144-180;
  const lat=Math.atan(Math.sinh(Math.PI*(1-2*(103578+y/256)/262144)))*180/Math.PI;
  return [(lon-historic132Site.lon)*91000,(historic132Site.lat-lat)*111000];
}
const along=([x,z],[u,v],t)=>[x+(u-x)*t,z+(v-z)*t];
const dist=([x,z],[u,v])=>Math.hypot(u-x,v-z);
const point=([x,z],y)=>new T.Vector3(x,y,z);

export function memorialPark(scene){
  const root=new T.Group(),center=project(historic132Site.lon,historic132Site.lat);
  root.name='三笠公園・固定展示護岸';
  root.position.set(center.x,0,center.z);scene.add(root);
  const cube=portForm(T,'Cabinet'),disc=portRound(T,'Post',.5,.5,1);
  const leaf=portForm(T,'Canopy',.5,.5,.5),pole=portRound(T,'Post',.5,.5,1);
  const batches=new Map(),obj=new T.Object3D(),up=new T.Vector3(0,1,0);
  const faces=[],colors=[],col=new T.Color();
  function push(shape,c){
    if(!batches.has(shape))batches.set(shape,[]);
    obj.updateMatrix();
    batches.get(shape).push([obj.matrix.clone(),c]);
  }
  function set(shape,[x,z],y,w,h,d,c,angle=0){
    obj.position.set(x,y,z);obj.scale.set(w,h,d);
    obj.rotation.set(0,angle,0);push(shape,c);
  }
  const box=(...a)=>set(cube,...a);
  const round=(p,y,w,h,c)=>set(disc,p,y,w,h,w,c);
  function beam(a,y,b,h,w,d,c,shape=cube){
    const u=point(a,y),v=point(b,h),length=u.distanceTo(v);
    if(length<.001)return;
    obj.position.lerpVectors(u,v,.5);
    obj.quaternion.setFromUnitVectors(up,v.sub(u).normalize());
    obj.scale.set(w,length,d);push(shape,c);
  }
  function strip(a,b,y,w,h,c){
    const d=dist(a,b);
    if(d<.001)return;
    box(along(a,b,.5),y,d+.02,h,w,c,-Math.atan2(b[1]-a[1],b[0]-a[0]));
  }
  function pad(pts,height,color){
    const triangles=T.ShapeUtils.triangulateShape(pts.map(v=>new T.Vector2(...v)),[]);
    col.setHex(color);
    for(const [i,j,k] of triangles)for(const n of [i,k,j]){
      faces.push(pts[n][0],height,pts[n][1]);colors.push(col.r,col.g,col.b);
    }
  }
  function edges(pts,fn,loop=false){
    for(let i=1;i<pts.length;i++)fn(pts[i-1],pts[i]);
    if(loop)fn(pts.at(-1),pts[0]);
  }
  const pts=a=>a.map(v=>plan(...v));
  const light=0xe0d8c4,concrete=0xa8a89e,rock=0x677078,rust=0x8d6651;
  const gunmetal=0x46545a,steel=0xc9d0cc,brick=0xb39578;
  const grass=0x819655,water=0x548889;
  const top=2.39;
  const shore=pts([[283,363],[376,348],[376,343],[419,335],[418,329],[430,327],
    [432,338],[664,301],[716,536],[703,543],[703,555],[727,559],[732,564],
    [739,613],[735,707],[733,721],[714,799],[677,860]]);
  const park=[...shore,...pts([[660,881],[589,909],[507,922],[512,897],[554,866],
    [563,799],[578,748],[582,677],[596,601],[594,518],[540,499],
    [487,493],[437,495],[345,513],[304,484]])];
  pad(park,top,0xb9b09e);
  const guard=(a,b,y,h=1.05)=>{
    const n=Math.ceil(dist(a,b)/2.55);
    for(let j=0;j<n;j++)box(along(a,b,j/n),y+h/2,.095,h,.095,gunmetal);
    for(const u of [.42,1])strip(a,b,y+u*h,.072,.075,steel);
  };
  function wall(a,b){
    strip(a,b,-.05,.86,4.93,rock);
    strip(a,b,.81,.95,1.06,0x797e75);
    strip(a,b,.18,.99,.63,0x435755);
    strip(a,b,1.78,1.03,.87,concrete);
    strip(a,b,2.36,1.35,.32,light);
    const n=Math.ceil(dist(a,b)/4);
    for(let j=0;j<n;j++)box(along(a,b,j/n),1.47,1.04,1.53,.14,0x788183,-Math.atan2(b[1]-a[1],b[0]-a[0]));
    guard(a,b,2.49);
  }
  edges(shore,wall);
  edges(park,(a,b)=>strip(a,b,2.15,.33,.49,concrete),true);
  const path=(a,w,h=top+.035,c=light)=>edges(pts(a),(u,v)=>strip(u,v,h,w,.06,c));
  path([[290,368],[661,307],[709,532]],3.8);
  path([[645,343],[559,396],[530,344]],5.6);
  path([[535,345],[567,403],[613,490],[607,517],[594,587]],6,.04+top,brick);
  const meadow=pts([[528,331],[657,314],[698,503],[636,501],[578,433]]);
  pad(meadow,top+.018,grass);
  const central=pts([[598,590],[659,575],[692,599],[664,780],[587,765]]);
  pad(central,top+.036,0xc3b5a1);
  for(let i=1;i<18;i++){
    const a=along(central[0],central[3],i/18),b=along(central[1],central[2],i/18);
    strip(a,b,top+.047,.126,.018,0x978f85);
  }
  // Curved, raised plinth and narrow parapet beside the earth-set hull.
  const angle=historic132Site.heading*Math.PI/180;
  const local=(x,z)=>[Math.cos(angle)*x-Math.sin(angle)*z,Math.sin(angle)*x+Math.cos(angle)*z];
  const scale=[[0,2.1],[8,7],[18,10.3],[37,13.1],[65,13.9],[91,13.3],[109,10.5],[121,7],[128,1.3]];
  const edge=s=>scale.map(([z,w])=>local(s*w,z-64));
  const apron=[...edge(1),...edge(-1).reverse()];
  pad(apron,2.56,0x8e9797);
  edges(apron,(a,b)=>{
    strip(a,b,2.475,.78,.22,0xc4c5bf);
    strip(a,b,2.61,.37,.11,0xd9d6c8);
  },true);
  // Port landing aft, with separate flights facing bow and stern.
  // Leave the vessel's port gangway plate 4 cm proud of the landing.
  const landing=historic132Site.deckBase+6.21;
  box(local(-11.32,38),landing-.15,3.75,.30,4.85,steel,-angle);
  for(const z of [36,40])for(const x of [-10.75,-12.65]){
    box(local(x,z),(landing+2.4)/2,.17,landing-2.4,.17,gunmetal);
  }
  guard(local(-13.15,35.6),local(-13.15,40.4),landing);
  for(const s of [-1,1]){
    const z=38+2.4*s,b=local(-11.87,z),end=local(-14.75,z+9.8*s);
    const right=[(end[1]-b[1])/dist(b,end),-(end[0]-b[0])/dist(b,end)];
    const at=(t,side=0)=>{const p=along(b,end,t);return [p[0]+side*right[0],p[1]+side*right[1]];};
    const y=t=>landing-(landing-top-.08)*t;
    for(let i=0;i<30;i++)strip(at(i/30),at((i+1)/30),y((i+1)/30)-.06,2.4,.15,steel);
    for(const side of [-1.14,1.14]){
      beam(at(0,side),y(0)-.24,at(1,side),y(1)-.24,.16,.22,gunmetal);
      for(const h of [.49,1.02])beam(at(0,side),y(0)+h,at(1,side),y(1)+h,.075,.075,light,pole);
      for(let j=0;j<=8;j++)box(at(j/8,side),y(j/8)+.42,.066,1.28,.066,light);
    }
  }
  // Stepped water terrace at the bow, and circular fountain by the stern.
  const arc=(p,r,a)=>[p[0]+r*Math.sin(a),p[1]-r*Math.cos(a)];
  const fountain=plan(607,823);
  round(fountain,2.46,36,.2,light);
  round(fountain,2.58,27,.20,gunmetal);
  round(fountain,2.69,26.6,.06,water);
  round(fountain,2.73,18.7,.33,concrete);
  round(fountain,2.95,17.8,.14,light);
  for(const t of [0,1.36,4.1])strip(arc(fountain,8.5,t),arc(fountain,13.8,t),2.93,2,.22,light);
  for(let i=0;i<36;i++)round(arc(fountain,11.6,i*Math.PI/18),2.82,.29,.24,steel);
  for(const [y,w,h,c] of [[3.2,5.8,.45,concrete],[3.59,4.5,.34,rock],[4.72,2.5,2.02,0x536064],[5.82,2.82,.2,0x485453]])box(fountain,y,w,h,w,c,.16);
  const stand=plan(637,600);
  for(let i=0;i<8;i++)for(let j=0;j<12;j++){
    const t=-.55+j*.087,r=16+i*1.95;
    const a=arc(stand,r,t),b=arc(stand,r,t+.088);
    strip(a,b,2.5+i*.13,2, .23+i*.26,0xb5a693);
    strip(a,b,2.65+i*.26,1.76,.13, i%2?0x719493:0x8aabab);
  }
  // Northern basin, low edge planting and paths.
  const pool=pts([[389,406],[393,389],[423,385],[438,398],[471,375],[494,382],[499,402],[528,408],[536,434],[513,445],[496,434],[465,447],[442,435],[414,441],[419,424]]);
  pad(pool,2.50,water);
  edges(pool,(a,b)=>strip(a,b,2.54,.96,.42,0xd8ccaf),true);
  for(let i=0;i<5;i++)strip(plan(445+i*8,435),plan(466+i*8,395),2.53,.21,.09,steel);
  path([[378,395],[390,469],[547,451],[554,394],[521,353],[415,358],[368,402]],4.8);
  const plaza=plan(646,346);
  round(plaza,2.55,23,.29,0xcac2ae);
  for(const s of [-1,1]){
    const foot=arc(plaza,7,s*1.19),tip=arc(plaza,2,s*.39);
    round(foot,3,3,.85,rock);
    beam(foot,3,tip,17,.48,.68,steel);
    beam(foot,3,arc(plaza,2,-s*.39),17,.19,.22,light);
  }
  // Sarushima landing, piles, rub strips, mooring bollards and access deck.
  const pier=(a,b,width,h)=>{
    const d=dist(a,b),dx=(b[1]-a[1])/d,dz=(a[0]-b[0])/d;
    const at=(t,w)=>{const p=along(a,b,t);return [p[0]+dx*w,p[1]+dz*w];};
    strip(a,b,h-.21,width,.42,0xb9ab93);
    for(const s of [-1,1]){
      const w=s*width/2;
      strip(at(0,w),at(1,w),h-.21,.21,.63,0x536268);
      for(let i=0;i<=Math.ceil(d/7);i++){
        const u=at(i/Math.ceil(d/7),w);
        round(u,h/2-.83,.56,h+1.7,0x344448);
        round(u,h+.14,.39,.31,rust);
        round(u,h+.31,.55,.10,gunmetal);
      }
    }
  };
  pier(plan(686,867),plan(806,724),2.1,2.33);
  pier(plan(782,751),plan(834,794),1.6,2.33);
  pier(plan(708,880),plan(745,828),3.4,2.31);
  pier(plan(745,828),plan(785,781),6.45,1.11);
  const rocks=pts([[734,707],[746,707],[774,737],[770,742],[759,742],[733,721]]);
  pad(rocks,2.31,rock);
  for(let i=0;i<26;i++){
    const p=along(rocks[0],rocks[2],i/26);
    for(const t of [-1,1])set(leaf,[p[0]+t*.85,p[1]+2-t*.74],2.15,2.1,1.5,1.8,i%3?rock:0x889197,i);
  }
  // Tree belts and shaded rest areas. Deterministic variations are visual.
  let seed=8214;
  function rnd(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;}
  function tree(p){
    const h=3.5+3.1*rnd();
    set(pole,p,2.3+h*.34,.31,h*.77,.34,0x665742);
    const a=rnd()*6.28;
    for(let i=0;i<4;i++){
      const r=i===3?0:h*.21;
      set(leaf,arc(p,r,a+i*2.094),2.33+h*(i===3?.97:.73),h*.74,h*.81,h*.65,
        [0x42603c,0x385839,0x526e3e,0x5e7a49][Math.floor(rnd()*4)],a+i);
    }
  }
  for(const line of [[[306,375],[326,484],[375,491],[455,467],[532,479],[589,501],[595,573]],
    [[381,446],[376,379],[416,350],[497,348],[549,385],[559,447]],[[675,495],[630,485],[585,403]],
    [[555,442],[448,452],[380,476]],[[583,612],[573,759],[559,831],[535,867]]]){
    edges(pts(line),(a,b)=>{
      const count=Math.ceil(dist(a,b)/6);
      for(let i=0;i<count;i++)tree(along(a,b,(i+.31*rnd())/count));
    });
  }
  const lights=pts([[286,369],[652,311],[705,530],[599,582],[586,774],[552,863]]);
  edges(lights.slice(0,3),(a,b)=>{
    const n=Math.ceil(dist(a,b)/22);
    for(let i=1;i<n;i++)lights.push(along(a,b,i/n));
  });
  for(const p of lights){
    set(pole,p,4.75,.13,4.9,.13,gunmetal);
    round(p,7.27,.63,.27,light);round(p,7.49,.73,.18,gunmetal);
  }
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const paving=new T.BufferGeometry();
  paving.setAttribute('position',new T.Float32BufferAttribute(faces,3));
  paving.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  paving.computeVertexNormals();
  const ground=new T.Mesh(paving,material);
  ground.name='広場・園路・展示台';root.add(ground);
  const mat=new T.MeshLambertMaterial();
  for(const [shape,items] of batches){
    const mesh=new T.InstancedMesh(shape,shape===leaf?shadeCrown(mat.clone()):mat,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,col.setHex(c));});
    mesh.computeBoundingSphere();mesh.name='護岸・階段・緑地・桟橋';root.add(mesh);
  }
  return root;
}
