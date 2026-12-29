import {homes} from './havana-homes.js';
// Havana-only civic scenery. See docs/scenery-havana.md.
// Road centrelines © OpenStreetMap contributors (ODbL 1.0), indexed by
// original way id. Pavement colour, street width and plants are estimates.
const streets={
  38719137:[[-82.332567,23.125414],[-82.332171,23.124991],[-82.332126,23.124943],[-82.33154,23.124325],[-82.330966,23.123682],[-82.330388,23.123035],[-82.329896,23.122449],[-82.329674,23.122186],[-82.329594,23.122057]],
  38719149:[[-82.332455,23.126893],[-82.332518,23.126951],[-82.333162,23.127545],[-82.33317,23.127552],[-82.333194,23.127578],[-82.33382,23.12815],[-82.334315,23.128573],[-82.334615,23.128853],[-82.335126,23.12932],[-82.335619,23.129733]],
  55214299:[[-82.344718,23.14457],[-82.344684,23.14457],[-82.344431,23.144572],[-82.344146,23.144578],[-82.343391,23.144569],[-82.343305,23.144565]],
  55214300:[[-82.343305,23.144565],[-82.343165,23.144546],[-82.342818,23.144499],[-82.34274,23.144531],[-82.342631,23.144645],[-82.342122,23.145319],[-82.34206,23.145398],[-82.341829,23.145849],[-82.341551,23.146385],[-82.341412,23.146651],[-82.341254,23.146872],[-82.341193,23.146957],[-82.341038,23.147069],[-82.340863,23.147153],[-82.340635,23.147172],[-82.34048,23.147148],[-82.339777,23.146969],[-82.339749,23.146961],[-82.339663,23.146939],[-82.339438,23.146873],[-82.338972,23.146717],[-82.338879,23.146717]],
  55214580:[[-82.343568,23.143151],[-82.34361,23.142995],[-82.343656,23.142894],[-82.343721,23.14283],[-82.343798,23.14277],[-82.343819,23.142714]],
  116960874:[[-82.343819,23.142714],[-82.343005,23.142736],[-82.342703,23.142721],[-82.342148,23.142645]],
  141710913:[[-82.343819,23.142714],[-82.34394,23.142719],[-82.344089,23.142725],[-82.344148,23.142712],[-82.344187,23.142673],[-82.34426,23.142441],[-82.34432,23.142268]],
  244455026:[[-82.336419,23.129772],[-82.336408,23.129731],[-82.336001,23.129241],[-82.335623,23.128795],[-82.335011,23.128089],[-82.334565,23.127566],[-82.334298,23.127261],[-82.334004,23.126952],[-82.333941,23.12689]],
  297553022:[[-82.335046,23.14659],[-82.33512,23.146549],[-82.335188,23.146499],[-82.335577,23.14604],[-82.335622,23.145993],[-82.335711,23.145892],[-82.335818,23.145773],[-82.335879,23.145686],[-82.335951,23.145551],[-82.335969,23.145505],[-82.336078,23.145234],[-82.336479,23.14418],[-82.33661,23.143922],[-82.336748,23.143747]],
  297553023:[[-82.336748,23.143747],[-82.337127,23.143462],[-82.337247,23.143379],[-82.337419,23.143291],[-82.338003,23.143054],[-82.338688,23.14281],[-82.339249,23.142553],[-82.33936,23.142522],[-82.339945,23.142471],[-82.340198,23.142473],[-82.340701,23.14255],[-82.34074,23.142557],[-82.340869,23.142568],[-82.34171,23.142559],[-82.341889,23.142588],[-82.342148,23.142645]],
  420149994:[[-82.336625,23.130999],[-82.336659,23.131127],[-82.336715,23.131348],[-82.336714,23.131471],[-82.336712,23.131626],[-82.336639,23.131964],[-82.33657,23.132326],[-82.336573,23.13252],[-82.336655,23.132846],[-82.336723,23.133069],[-82.336741,23.133126]],
  427319590:[[-82.343568,23.143151],[-82.343776,23.143193],[-82.343808,23.1432],[-82.343891,23.14322],[-82.344079,23.143273],[-82.344219,23.14333]],
  427319591:[[-82.342148,23.142645],[-82.342276,23.14271],[-82.342581,23.142838],[-82.342982,23.143024],[-82.343244,23.143088],[-82.343568,23.143151]],
  527550649:[[-82.335919,23.130008],[-82.336054,23.130113]],
  660234762:[[-82.335619,23.129733],[-82.335919,23.130008]],
  1099318793:[[-82.336054,23.130113],[-82.336395,23.130499],[-82.336541,23.13073],[-82.336574,23.130854],[-82.336625,23.130999]],
  1165562896:[[-82.333941,23.12689],[-82.333935,23.126883],[-82.333302,23.126224]],
};
export const landmarks={
  cristo:[-82.34495,23.14399],
  cabana:[-(82+20/60+58.92/3600),23+8/60+49.09/3600],
  casablanca:[-82.340338,23.142681],
  regla:[-82.336052,23.13145]
};
const {cos,sin,atan2,PI,hypot}=Math;
const cream=0xf9efd8,limestone=0xc3a881,shaded=0x55493d,slate=0x335565;
export function eastBank(lon,lat){
  return lon< -82.324&&((lon> -82.341&&lat>23.117&&lat<23.14)||
    (lon> -82.34695&&lat>=23.14&&lat<23.151));
}
export function clearMonuments(lon,lat){
  const [x,y]=landmarks.cabana,u=(lon-x)*101300,v=(y-lat)*110770;
  return Math.abs(.84*u+.54*v)<320&&Math.abs(.84*v-.54*u)<80||
    hypot((lon-landmarks.cristo[0])*101300,(lat-landmarks.cristo[1])*110770)<24;
}
function figure({local,street,height,face}){
  const p=local(landmarks.cristo),{at,put}=street(p,.94),y=height(p);
  // Terrace, stepped plinth and a 20 m distant marble silhouette. Custom
  // lofted rings avoid stacked boxes and use no downloaded mesh or picture.
  for(let j=0;j<3;j++)put(0,y+.5+j,0,10-j*1.4,1.02,10-j*1.4,j?cream:limestone);
  const pos=(x,h,z)=>{const [a,b]=at(x,z);return [a,y+3+h,b]};
  function ring(rows,col,fold=0){
    let prev;
    for(const [h,w,d,x=0,z=0] of rows){
      const row=[];
      for(let i=0;i<=24;i++){
        const a=i*PI/12,m=1+fold*sin(a*8+.32*h);
        row.push(pos(x+w*cos(a)*m,h,z+d*sin(a)*m));
        if(prev&&i)face([prev[i],prev[i-1],row[i-1],row[i]],col);
      }
      prev=row;
    }
  }
  const white=0xfff9eb;
  ring([[0,2.73,1.96],[1,2.68,2],[6.5,2.34,1.57],[10,1.87,1.42],[11,1.96,1.36],
    [14.3,2.52,1.33],[15.1,2.51,1.22],[15.8,1.02,.86],[17,.84,.84]],white,.079);
  ring([[15.7,.72,.83],[16.4,1.31,1.33,0,.14],[18,1.45,1.41],[19.2,1.19,1.2],[19.87,.68,.73],[20,.01,.01]],0xf9f1dd);
  ring([[9.7,.55,.63,-2.5,.02],[11.6,1.09,1.14,-2.65,0],[14.5,.99,1,-2.41],[15.5,.53,.67,-1.6]],white);
  ring([[11.3,.41,.33,-2.75,1.15],[13,.62,.63,-2.79,1.39],[15.2,.44,.49,-2.91,1.51],[16,.27,.25,-2.99,1.55]],white);
  ring([[9.2,.56,.61,2.31],[10.44,1.02,1.04,2.56,.4],[13.57,1,1.12,2.42,.03],[15.11,.58,.61,2.31]],white);
  put(1.6,y+13.05,1.25,2.7,1.25,1.05,white,1,0,0,.29);
}
function churches({local,street,height}){
  for(const [point,theta,regla] of [[landmarks.casablanca,.127,false],[landmarks.regla,.285,true]]){
    const p=local(point),{put}=street(p,theta),h=height(p),w=regla?15:11.5,L=regla?49:31.2;
    const a=regla?-1:1,y=h+(regla?11:8.3);
    put(0,(y+h)/2-3,0,w,y-h+6,L,regla?0xedd5a2:0xe1ba84);
    for(const side of [-1,1]){
      put(side*w*.245,y+1,0,w*.55,.55,L+.6,0xb76a48,0,0,0,-side*.29);
      put(side*w*.5,y-.33,0,.73,.63,L+.5,cream);
      for(let z=3-L/2;z<L/2;z+=5.6){
        put(side*w*.5,y-3,z,.3,3.9,1.64,slate);
        put(side*w*.5,y-4,z+2.25,.58,7.7,.82,cream);
      }
    }
    put(0,h+2.6,a*L*.5,3.44,5.1,.37,shaded);
    for(const i of [-1,1])put(i*2.3,h+3.35,a*L*.5,.61,6.8,.86,cream);
    const x=regla?4.33:0,z=a*(L*.5-2.68),r=regla?5.32:3.87;
    put(x,y+1.4,z,r,5.7,r,cream);
    for(const i of [-1,1])for(const j of [-1,1])
      put(x+i*r*.39,y+5.7,z+j*r*.39,.95,4,.95,cream);
    put(x,y+5.4,z,r*.53,1.81,r*.53,shaded,1);
    put(x,y+7.8,z,r+.52,.66,r+.52,cream);
    for(let k=0;k<6;k++)put(x,y+8.28+k*.42,z,r*(1-k*.16),.52,r*(1-k*.16),regla?0x7b9185:0xb98055,1);
    put(x,y+11.31,z,.24,2.24,.23,shaded);
    put(x,y+11.58,z,1.58,.24,.23,shaded);
  }
}
function terraces({local,street,height,dry,edge}){
  // Only the historic waterfront silhouette of La Cabaña; no interior.
  const {at}=street(local(landmarks.cabana),.57);
  const line=[[-297,24],[-242,40],[-197,34],[-174,59],[-134,57],[-116,35],
    [1,35],[18,59],[50,59],[69,34],[179,34],[196,53],[237,57],[252,39],[285,36]];
  for(let k=1;k<line.length;k++){
    const a=at(...line[k-1]),b=at(...line[k]);
    const dx=b[0]-a[0],dz=b[1]-a[1],l=hypot(dx,dz);
    const {at:along,put}=street(a,atan2(dz,dx));
    const count=Math.ceil(l/9),w=l/count;
    for(let i=0;i<count;i++){
      const x=(i+.5)*w,p=along(x,0);
      if(!dry(p)||edge(p)<12)continue;
      const y=height(p);
      put(x,y+.5,0,w+.38,12,7.5,i%3?0xb5a17f:0xc2ab89);
      put(x,y+6.6,0,w+.38,.52,8.25,0xe3d0a0);
      put(x,y+6.15,3.8,w+.38,.49,.33,0x846e52);
      put(x,y+7.36,3.12,w+.38,1.46,1.42,0xc8af83);
    }
  }
}

// Sidewalks are a ribbon fitted to each side of the hillside, rather
// than flat slabs spanning several metres of fall.
function roads({street,local,dry,height,face},mark){
  for(const road of Object.values(streets))for(let j=1;j<road.length;j++){
    const a=local(road[j-1]),b=local(road[j]);
    const x=b[0]-a[0],z=b[1]-a[1],length=hypot(x,z),{at}=street(a,atan2(z,x));
    const steps=Math.ceil(length/7);
    const row=u=>[-4.85,-3.3,3.3,4.85].map(v=>{
      const p=at(u,v);
      if(!dry(p))return null;
      const h=height(p)+.31;
      return [p[0],h,p[1]];
    });
    let last=row(0);
    for(let i=1;i<=steps;i++){
      const next=row(i*length/steps);
      for(let q=0;q<3;q++){
        const points=[last[q],next[q],next[q+1],last[q+1]];
        if(points.every(Boolean))face(points,q===1?0x837e72:0xd9c6a3);
      }
      mark(...at((i-.5)*length/steps,0),5);
      last=next;
    }
  }
}

const pastels=[0xf4cb86,0xe2ada0,0x8fbac0,0xf8ead7,0xc8d5ba,0xe2956c,
  0x81b6ae,0xbbd0d7,0xd8c599,0xd4c3ae,0xeee4cc,0xeac8a8,0xf6d199,0xe2b886];
const tiles=[0x9a5842,0xbc7657,0xcb8561,0xae653d,0x9f6047];
const roofs=[0xc6b99e,0x9c8c82,0x718585,0xe0d2b9,0xc09c80,0xae8264];
export function addNeighbourhoods(layer){
  const {dry,local,street,building,buildings,edge,tree,palm}=layer;
  let seed=4318;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  // A tiny spatial grid keeps roadside vegetation off roofs without
  // a full scan through the footprints for every tree.
  const occupied=new Map(),cell=(a,b)=>a*10000+b;
  function mark(x,z,r){
    for(let i=Math.floor((x-r-6)/48);i<=Math.floor((x+r+6)/48);i++)
      for(let j=Math.floor((z-r-6)/48);j<=Math.floor((z+r+6)/48);j++){
        const key=cell(i,j);if(!occupied.has(key))occupied.set(key,[]);
        occupied.get(key).push([x,z,r]);
      }
  }
  const free=([x,z],r)=>!occupied.get(cell(Math.floor(x/48),Math.floor(z/48)))?.some(
    ([a,b,d])=>(x-a)**2+(z-b)**2<(r+d)**2);
  figure(layer);churches(layer);terraces(layer);
  roads(layer,mark);
  for(const [index,lot] of buildings.concat(homes).entries()){
    const [lon,lat,W,D,H,bearing]=lot;
    if(!eastBank(lon,lat)||W<3||D<3)continue;
    if(clearMonuments(lon,lat))continue;
    const p=local([lon,lat]);
    if(!dry(p))continue;
    const chapel=Object.values(landmarks).some(ll=>ll[0]===lon&&ll[1]===lat);
    if(chapel){mark(...p,W/2);continue}
    // Structured residential streets on the hillside and at Regla.
    // Retain the source centre and bearing, clip oversized rectangles
    // towards their centre at the waterline. Do not fill vacant lots.
    const theta=(bearing-90)*PI/180,{at}=street(p,theta);
    let w=Math.min(W,92),d=Math.min(D,47);
    function fits(){
      return [-1,1].every(i=>dry(at(i*w/2,0))&&dry(at(0,i*d/2))&&
        [-1,1].every(j=>dry(at(i*w/2,j*d/2))));
    }
    while(d>3&&!fits()){w*=.88;d*=.88}
    if(d<=3)continue;
    const hill=lat>23.141&&lat<23.148,core=hill||lat>23.128&&lon< -82.332;
    const trim=core&&w>7&&d>5&&rand()<.77;
    const gable=d<28&&rand()<(hill?.52:.32);
    const tiers=Math.max(1,Math.min(hill?4:3,Math.round(H/4.8+rand()-.73)));
    const h=index>=buildings.length?H:tiers*(3.15+rand()*.44)+.68;
    building(p,w,d,h,theta,false,{tint:pick(pastels),roof:pick(gable?tiles:roofs),
      trim,gable,balcony:rand()<.52});
    mark(...p,hypot(w,d)*.47);
  }
  // Mixed canopy patches and occasional palms. Vary density with aspect
  // and keep both verandas and the civic silhouettes unoccluded.
  for(let j=0;j<4200;j++){
    const lon=-82.345+rand()*.0204,lat=j%5?23.141+rand()*.0095:23.122+rand()*.009;
    if(!eastBank(lon,lat)||clearMonuments(lon,lat))continue;
    const p=local([lon,lat]),[x,z]=p;
    const density=sin(x*.016+z*.022)+cos(x*.024-z*.019)+.71*sin(.068*z-.004*x);
    if(density<-.5&&rand()<.86)continue;
    const r=1.8+rand()**1.4*4.1;
    if(!free(p,r*.81)||!dry(p)||edge(p)<r+1)continue;
    if(j%18===0)palm(p,7.2+rand()*8);
    else tree(p,r);
    mark(...p,r*.44);
  }
  // The ravine and the hills behind the waterfront share the same ground
  // mesh. Cluster small crowns around high patches, away from quays,
  // mapped roofs, roads, monuments and the tank silhouette.
  for(let j=0;j<420;j++){
    const ridge=j<265;
    const x=ridge?-82.3466+rand()*.014:-82.324+rand()*.009;
    const y=ridge?23.142+rand()*.0039:23.129+rand()*.012;
    if(sin(x*4200+y*5710)+.7*cos(y*7600-x*3370)<-.48)continue;
    for(let k=0;k<8;k++){
      const lon=x+(rand()-.5)*.00061,lat=y+(rand()-.5)*.00054;
      if(clearMonuments(lon,lat)||lon< -82.34692)continue;
      const p=local([lon,lat]),r=2.3+rand()**2*5.6;
      if(!free(p,r*.76)||!dry(p)||edge(p)<36||layer.height(p)<(ridge?12:6))continue;
      tree(p,r);
      mark(...p,r*.41);
    }
  }
}
