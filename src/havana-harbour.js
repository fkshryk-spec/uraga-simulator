// Havana local scenery only. Shore and pier polygons © OpenStreetMap
// contributors (ODbL), same waterline as data/cuba.json. The shed and
// house profiles, colours, heights and moorings are scenic estimates.
// JICA, National Transport Master Plan for Cuba, fig. 4.5.5 (Sierra Maestra).
// No piloting, depth or navigation data is inferred from the artwork.
import {crownGeometry} from './havana-city.js';

const {sin,cos,hypot,atan2}=Math;
const stone=0xe5d4ad,sun=0xffefc5,iron=0x364749,glass=0x28505c,rubber=0x2b3130;
const roofs=[0x657b81,0xa36447,0x88675b];
const chalk=[0xbfa986,0xd7ba88,0xc9cdbe,0xc88964,0x94b9b0,0xe0ce99,0xacb7b6];
const ll=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];

// Civil quays share vertices with the coast. Never span a recessed berth
// with a chord. The promenade, rocky headland and the open sea stay clear.
export function edgesOfHarbour(shore){
  const result=[];
  for(const line of shore)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],[x,y]=ll(a,b,.5);
    if(y>23.144||y<23.108||x< -82.362||x> -82.32)continue;
    if(y>23.1383&&x< -82.348&&a[0]<= -82.348&&b[0]<= -82.348||y>23.142&&x< -82.3466)continue;
    if(a[0]!==b[0]||a[1]!==b[1])result.push([a,b]);
  }
  return result;
}

// OSM ways 414877385/398/396 and 415366060. The third pier has a long
// narrow return along the south face: keep the end of its shed well inland.
export const passengerPiers=[
  [[-82.347696,23.137759],[-82.345962,23.137909],39,13.5],
  [[-82.347212,23.136633],[-82.345627,23.136773],37,10],
  [[-82.346710,23.135476],[-82.345246,23.135606],33,9.6]
];
export function havanaHarbour({T,root,project,unproject,ground,inland,shore,buildings,terrain,env,canopy}){
  const o=project(-82.344,23.138),to=p=>{const a=project(...p);return [a.x-o.x,a.z-o.z]};
  const dry=([x,z])=>inland(o.x+x,o.z+z),level=([x,z])=>ground(o.x+x,o.z+z);
  const edge=([x,z])=>terrain.range(o.x+x,o.z+z);
  let seed=118;
  const rand=()=>((seed=Math.imul(seed,16807)>>>0)/4294967296);
  const pick=a=>a[Math.floor(rand()*a.length)];
  const tmp=new T.Object3D(),rgb=new T.Color(),batches=new Map(),meshes=[];
  const solid=new T.MeshLambertMaterial(),leaves=canopy?.(T,env)??solid;
  const geometry=[new T.BoxGeometry(),new T.CylinderGeometry(.5,.5,1,10),crownGeometry(T)];
  const ranges=[5900,2700,1100];
  function part([x,z],y,w,h,d,color,rot,detail=0,type=0,pitch=0,roll=0){
    tmp.rotation.set(pitch,rot,roll,'YXZ');tmp.position.set(x,y,z);
    tmp.scale.set(w,h,d);tmp.updateMatrix();
    // Split small fittings into cells. Large volumes can share a draw.
    const key=[type,detail,detail===2?Math.floor(x/700):0,detail===2?Math.floor(z/700):0].join('/');
    let b=batches.get(key);
    if(!b)batches.set(key,b={type,detail,rows:[]});
    b.rows.push([tmp.matrix.clone(),color]);
  }
  function frame(a,theta){
    const u=cos(theta),v=sin(theta);
    const at=(x,z)=>[a[0]+x*u-z*v,a[1]+z*u+x*v];
    const put=(x,y,z,w,h,d,col,lod=0,kind=0,pitch=0,roll=0)=>part(at(x,z),y,w,h,d,col,-theta,lod,kind,pitch,roll);
    const post=(x,y,z,w,h,c,lod=1)=>put(x,y,z,w,h,w,c,lod,1);
    return {at,put,post};
  }
  function axis(a,b){
    const x=b[0]-a[0],z=b[1]-a[1];
    return {...frame(a,atan2(z,x)),length:hypot(x,z)};
  }
  const walls=edgesOfHarbour(shore);
  for(const [a,b] of walls){
    const A=to(a),B=to(b);
    let f=axis(A,B);
    const L=f.length;
    if(L<.4)continue;
    if(!dry(f.at(L/2,1)))f=axis(B,A);
    const {put,post,at}=f,y=level(at(L/2,.75));
    if(y>5.6||y<.4)continue;
    put(L*.5,(y-1.5)*.5,.19,L+.08,y+1.5,.95,pick([0x948a77,0x918879,0x988e80,0x8d8172]));
    put(L*.5,.12,-.30,L,.86,.15,0x485754,1);
    put(L*.5,y-.09,.35,L+.09,.45,1.58,0xcbc1a8);
    if(L<10)continue;
    const n=Math.ceil(L/13);
    for(let k=0;k<n;k++){
      const u=(k+.5)*L/n;
      if(!dry(at(u,1.3)))continue;
      put(u,1.05,-.55,1.15,2.38,.66,rubber,1);
      put(u,1.05,-.92,.75,1.88,.16,0x414a4b,2);
      put(u,y+.18,1.1,.83,.2,.66,iron,2);
      post(u,y+.49,1.1,.42,.57,0x323939,2);
      post(u,y+.82,1.1,.61,.14,0xe1ae50,2);
      if(k%4===2){
        for(const s of [-1,1])put(u+2+s*.34,1,-.43,.09,3.5,.12,0xf2a939,2);
        for(let j=0;j<9;j++)put(u+2,j*.32,-.46,.72,.07,.12,0xc79942,2);
      }
      if(k%4===1&&dry(at(u,5))&&edge(at(u,4))>2.4){
        post(u,y+3.65,3.8,.18,7.3,iron);
        put(u,y+7.3,3.48,.42,.2,1.22,iron,1);
        put(u,y+7.14,3.12,.37,.15,.73,sun,1);
      }
    }
  }
  // A pair of sloping roof planes, solid gables, raised ridge and standing
  // seams. x runs along the ridge, with both gables facing the ends.
  function gable({put},L,d,y,slope,col){
    const lift=slope*d/2;
    for(const side of [-1,1]){
      const pitch=side*Math.atan(slope);
      put(L/2,y+lift/2,side*d/4,L+1,.45,hypot(lift,d/2)+1.1,col,0,0,pitch);
      for(let i=2;i<L;i+=4)put(i,y+lift/2+.22,side*d/4,.10,.11,hypot(lift,d/2)+.85,stone,2,0,pitch);
      for(let k=0;k<9;k++)put(side<0?.22:L-.22,y+lift*(k+.5)/9,0,.7,lift/9+.03,d*(1-(k+.5)/9),stone);
    }
    put(L/2,y+lift+.23,0,L+1.8,.38,.88,stone,1);
  }
  function pier([a,b,d,h],i){
    const f=axis(to(a),to(b)),{put,at,length:L}=f;
    const y=level(at(L*.56,0)),wall=i===0?0xe2cc99:0xc5b9a5;
    put(L/2,y+.05,0,L+5,.25,d+7,0xb5ad9d);
    put(L/2,y+(h-2)/2,0,L,h+2,d,wall);
    gable(f,L,d,y+h,.21,roofs[i]);
    const count=Math.round(L/8);
    for(const side of [-1,1]){
      const z=side*d/2;
      put(L/2,y+1,z,L,2,.66,0x827265);
      put(L/2,y+h-1.1,z,L,.81,.83,sun);
      put(L/2,y+h*.49,z,L,.42,1.23,sun);
      put(L/2,y+h*.47,z+side*1.34,L,.26,2.9,roofs[i],1,0,side*.09);
      for(let k=0;k<count;k++){
        const x=(k+.5)*L/count;
        put(x,y+h*.72,z,6.54,h*.29,.36,glass);
        put(x,y+h*.22,z,5.73,h*.43,.38,i===0?0x435352:0x665749);
        put(x,y+h*.72,z,6.66,.22,.61,stone,1);
        put(x-L/count/2,y+h*.49,z,.69,h,.95,stone);
        for(const m of [-2,0,2])put(x+m,y+h*.72,z,.22,h*.3,.53,stone,1);
        if(i===0)put(x,y+h*.24,z,.18,h*.46,.49,stone,1);
      }
      // Lantern strip along the centre of the roof.
      put(L/2,y+h+d*.108,side*3.3,L-12,1.8,.42,iron);
      put(L/2,y+h+d*.108+.98,side*1.76,L-10,.33,4,roofs[i],0,0,side*.22);
      for(let x=7;x<L-5;x+=4)put(x,y+h+d*.108,side*3.48,.31,1.93,.47,stone,1);
    }
    for(let j=-2;j<=2;j++){
      const z=j*d/5.25;
      put(L,y+h*.44,z,.43,h*.76,d*.155,inkColor(i));
      put(L+.2,y+h*.46,z,.69,.46,d*.17,stone);
      for(const n of [-1,0,1])put(L+.25,y+h*.67,z+n*1.39,.69,h*.38,.19,stone,1);
      put(L,y+h*.51,z+d*.086,1,h,.66,sun);
    }
    put(L+.67,y+h-.19,0,1.75,.49,d+1,sun);
    put(L+1.3,y+h*.47,0,3.14,.39,d+1,roofs[i]);
    if(!i){
      // A recessed arcade and taller customs hall at the landward end.
      put(6,y+7.2,0,19,16,45,stone);
      put(6,y+15.7,0,20.3,.64,47,sun);
      for(const side of [-1,1]){
        put(6,y+8,side*20,9,18,8,0xdbc892);
        put(6,y+17.23,side*20,10,.74,9,sun);
        for(let j=0;j<3;j++)put(10.55,y+13,side*20+j*2-2,.39,4,.89,glass);
      }
    }
  }
  function inkColor(i){return i?0x526560:glass}
  passengerPiers.forEach(pier);
  // Emboque de Luz, the opposing Regla landing, and the T-shaped
  // Muelle flotante: OSM 352160584, 1204506608, 450281322, 513379912.
  for(const [a,b,w] of [
    [[-82.347215,23.133881],[-82.346987,23.133813],24],
    [[-82.336956,23.130886],[-82.336803,23.131065],11]
  ]){
    const f=axis(to(a),to(b)),{length:L,put,at}=f,y=level(at(L/2,0));
    put(L/2,y+1.6,0,L,5.2,w-2,0xedc989);
    gable(f,L,w,y+4.2,.24,0x629098);
    for(let k=1;k<L;k+=3.5)for(const side of [-1,1])put(k,y+2.2,side*(w/2-.88),2.5,3.37,.56,glass);
    for(let z=-w/2+2;z<w/2-1;z+=3)put(L,y+1.9,z,.29,3.7,2.27,iron);
  }
  for(const [a,b,w] of [
    [[-82.347586,23.132347],[-82.34716,23.132202],11.7],
    [[-82.34687,23.13278],[-82.34737,23.13160],8],
    [[-82.34682,23.13388],[-82.34656,23.133806],4.1]
  ]){
    const {length:L,put,post}=axis(to(a),to(b));
    put(L/2,.47,0,L,.77,w,0x867563);
    for(const s of [-1,1])for(let i=1;i<L;i+=6){
      post(i,.44,s*w*.49,.42,2.36,iron);
      post(i,1.65,s*w*.49,.45,.2,sun);
      put(i,.37,s*w*.52,1.35,.56,.43,rubber);
    }
  }
  // Regla: an illustrative row of four generic sheds on the town side.
  // Dimensions and colours are for the scenery only.
  const row=axis(to([-82.338126,23.134079]),to([-82.337475,23.133268]));
  const inRow=p=>{
    const a=row.at(54,-40);
    return hypot(p[0]-a[0],p[1]-a[1])<96;
  };
  const green=[0x617c44,0x68834d,0x476039,0x4a7449];
  function tree(p){
    if(!dry(p)||edge(p)<4)return;
    const r=2.6+rand()*2.85,y=level(p);
    part(p,y+2,.48,6.6,.48,0x736042,0,1,1);
    part(p,y+5.6,r*2.1,r*1.88,r*2.2,pick(green),rand()*6,1,2);
    for(let i=0;i<5;i++){
      const a=i*1.25+rand()*.34,w=r*(.7+rand()*.81);
      part([p[0]+cos(a)*r*.69,p[1]+sin(a)*r*.69],y+4.9+rand()*2,w,w*.86,w,pick(green),rand()*6,1,2);
    }
  }
  for(let j=0;j<4;j++){
    const s=3+j*35,f=axis(row.at(s,-18),row.at(s,-64)),{put,at}=f;
    const L=[46,50,49,43][j],w=[25,26,28,25][j],h=[10.5,12,11,10.2][j];
    const y=level(at(0,0)),col=[0xdbc89e,0xb3c3bd,0xe1bc91,0xd2c7b2][j];
    const paint=[0x526e71,0xa95f44,0x64777b,0x738686][j];
    put(L/2,y+(h-4)*.5,0,L,h+4,w,col);
    put(L/2-3,y+.03,0,L+12,.23,w+2,0xb8ac97);
    gable(f,L,w,y+h,.26,paint);
    for(const side of [-1,1]){
      const z=side*w/2;
      put(L/2,y+h-.9,z,L,.41,.78,stone);
      for(let i=0;i<8;i++){
        put((i+.5)*L/8,y+h-2.47,z,L/8-1.35,1.56,.41,glass);
        put(i*L/8,y+h*.49,z,.58,h,.78,stone,1);
      }
      const a=side*w*.21;
      put(0,y+3.71,a,.43,7.42,7.9,iron);
      put(-.24,y+3.45,a,.23,6.9,7.3,paint);
      for(let i=0;i<6;i++)put(-.38,y+.8+i*1.08,a,.09,.086,7.3,iron,2);
      put(-1.23,y+7.87,a,3,.27,10,sun);
      put(-.14,y+h*.49,side*(w/2-.54),.79,h,.85,stone);
    }
    for(let k=0;k<4;k++)put(-.21,y+h+.4+.41*k,0,.4,.23,6.8-.7*k,iron,1);
    for(const x of [31,44])tree(at(x,w*.5+3.45));
    for(const m of [-1,1]){
      for(const i of [.25,.43,.69,.86])put(i*L,y+h+w*.065+.25,m*w/4,1.88,.17,w*.32,0x96aaa9,1,0,m*.254);
      for(let k=0;k<3;k++)put(.1,y+8.81,m*(3.4+k*2.3),.42,1.12,1.7,glass);
      put(-1.4,y+.21,m*w*.45,3,.46,1.33,iron,1);
    }
  }
  function district(lon,lat){
    return lon< -82.324&&((lon> -82.341&&lat>23.117&&lat<23.14)||
      (lon> -82.345&&lat>=23.14&&lat<23.151));
  }
  function occupied(x,z){
    const {lon,lat}=unproject({x,z});
    return district(lon,lat)||(lon> -82.3479&&lon< -82.345&&lat>23.135&&lat<23.1383);
  }
  // A service drive follows the warehouse apron.
  for(let k=0;k<15;k++){
    const x=10*k-8,p=row.at(x,-9);
    if(!dry(p)||edge(p)<5)continue;
    const y=level(p);
    row.put(x,y-.11,-9,10.05,.36,6.3,0x77716a);
    row.put(x,y+.1,-9,3.5,.071,.16,0xdccba2,2);
    row.put(x,y+.16,-12.2,10,.23,.39,stone,1);
    if(k===1||k===13){
      row.put(x,y+1.48,-13.7,5.68,2.93,2.6,0x91a9a2,1);
      row.put(x+3.96,y+1.18,-13.7,2.31,2.4,2.6,0xe8e0c7,1);
      row.put(x+3.96,y+1.95,-13.7,2.35,.75,2.68,glass,1);
      for(const j of [-2,1.86,4.4])row.put(x+j,y+.53,-13.7,1.05,.96,2.68,rubber,1);
    }
  }
  const homes=[];
  for(const [lon,lat,W,D,H,brg] of buildings){
    if(!district(lon,lat))continue;
    const p=to([lon,lat]),f=frame(p,(brg-90)*Math.PI/180),{at,put}=f;
    const w=Math.min(W,29),d=Math.min(D,23);
    if(inRow(p)||!dry(p)||[-1,1].some(i=>[-1,1].some(j=>!dry(at(i*w/2,j*d/2)))))continue;
    homes.push([...p,hypot(w,d)/2]);
    const n=Math.min(3,Math.max(1,Math.round(H/3.5))),h=n*3.35+.8,y=level(p);
    put(0,y+(h-5)/2,0,w,h+5,d,pick(chalk));
    put(0,y+h,0,w+.66,.5,d+.66,pick([0xad7d62,0x998470,0xcab9a0,0xb5ad94]));
    put(0,y+h+.65,0,w*.4,1.3,d*.56,stone,1);
    const columns=Math.max(1,Math.floor(w/3.9));
    for(const side of [-1,1]){
      const z=side*d*.5;
      for(let k=0;k<n;k++){
        put(0,y+.33+3.35*k,z,w,.36,.42,stone,1);
        for(let i=0;i<columns;i++){
          const x=((i+.5)/columns-.5)*w,door=!k&&i===0;
          put(x,y+(door?1.42:2.1)+k*3.35,z,door?1.9:1.37,door?2.84:1.65,.31,glass,1);
        }
      }
      if(rand()<.48)tree(at(side*(w*.5+3),d*.3));
    }
  }
  // Small shaded streets and planted gaps along the Regla waterfront.
  // These are approximate streetscape elements, kept behind the quays.
  for(let j=0;j<850;j++){
    const s=rand()*590-75,d=rand()*405+11,p=row.at(s,-d);
    if(inRow(p)||!dry(p)||edge(p)<9||homes.some(([x,z,r])=>hypot(p[0]-x,p[1]-z)<r+4))continue;
    tree(p);
  }
  for(const {rows,type,detail} of batches.values()){
    const m=new T.InstancedMesh(geometry[type],type===2?leaves:solid,rows.length);
    rows.forEach(([mat,tint],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,rgb.set(tint))});
    m.position.set(o.x,0,o.z);m.name='Bahía de La Habana · 岸壁と街並み（外観は推定）';
    m.layers.enable(12);m.computeBoundingSphere();root.add(m);
    meshes.push({m,r:ranges[detail],detail});
  }
  return {occupied,update(pos,low,plan){
    for(const {m,r,detail} of meshes){
      const b=m.boundingSphere;
      m.visible=(!plan||!detail)&&hypot(pos.x-o.x-b.center.x,pos.z-o.z-b.center.z)<r*(low?.67:1)+b.radius;
    }
  },dispose(){
    for(const {m} of meshes){m.removeFromParent();m.dispose()}
    for(const g of geometry)g.dispose();
    solid.dispose();if(leaves!==solid)leaves.dispose();
  }};
}
