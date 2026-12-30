import {portForm,portRound} from './pier-parts.js';
// Havana local scenery only. Shore and pier polygons © OpenStreetMap
// contributors (ODbL), same waterline as data/cuba.json. The terminal and
// house profiles, colours, heights and moorings are scenic estimates.
// JICA, National Transport Master Plan for Cuba, fig. 4.5.5 (Sierra Maestra).
// No piloting, depth or navigation data is inferred from the artwork.
import {crownGeometry} from './havana-city.js';
import {fittingAt} from './equipment-points.js';
import {eastBank} from './havana-neighbourhoods.js';
import {homes as additionalHomes} from './havana-homes.js';

const {sin,cos,hypot,atan2}=Math;
const stone=0xe5d4ad,sun=0xffefc5,iron=0x364749,glass=0x28505c,rubber=0x2b3130;
const roofs=[0x657b81,0xa36447,0x88675b];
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

// Piers 414877385/398/396, buildings 415366060, 358554268 and 241185592.
// The third pier has a narrow return along its south face. Keep the hall inland.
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
  const geometry=[portForm(T,'PierCap'),portRound(T,'Post',.5,.5,1),crownGeometry(T)];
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
    return {at,put,post,theta};
  }
  function axis(a,b){
    const x=b[0]-a[0],z=b[1]-a[1];
    return {...frame(a,atan2(z,x)),length:hypot(x,z)};
  }
  const walls=edgesOfHarbour(shore);
  // Generic moving equipment only. A long dry commercial quay supplies
  // a plausible apron, not a record of a particular machine at a site.
  const equipment=[],cabs=[],moor=[];
  function fitting(f,L,y){
    const {at,put,post}=f,u=L*.42,p=at(u,13);
    const {lon,lat}=unproject({x:p[0]+o.x,z:p[1]+o.z});
    if(lon<=-82.341||lat>23.143||lat<23.117||L<127||
       equipment.length>=6||equipment.some(([x,z])=>hypot(x-p[0],z-p[1])<315))return;
    for(const v of [-26,0,26])for(const t of [3,15,24]){
      const q=at(u+v,t);
      if(!dry(q)||Math.abs(level(q)-y)>1.2)return;
    }
    // Keep a clear space around buildings and the passenger ferry.
    if(buildings.some(([x,z,w,d])=>hypot((x-lon)*101300,(z-lat)*110770)<26+hypot(w,d)*.5))return;
    equipment.push(p);
    const tint=equipment.length%2?0xc58c49:0x698e91;
    put(u,y-.18,13,50,.65,21,0xa99d8a);
    if(equipment.length%3===0){
      // Short haul-out rails and supports on the apron, clear of water.
      for(const sign of [-1,1]){
        put(u+sign*3.1,y+.31,13,.37,.31,20,iron,1);
        for(const v of [6,10,14,18]){
          put(u+sign*3.1,y+.77,v,1.6,.82,1.93,0xa4683c,1);
          put(u+sign*2.86,y+1.28,v,2.4,.44,1.6,iron,1,0,0,sign*.28);
        }
      }
      return;
    }
    // The jib pivots in a vertical plane. Keep it over the apron.
    const x=u-9;
    for(const s of [-1,1]){
      put(u,y+.23,13+s*3.6,46,.19,.28,iron,1);
      for(const t of [-1,1]){
        put(x+s*4,y+.9,13+t*3.6,3.64,1.37,1.16,iron,1);
        put(x+s*3.27,y+5.61,13+t*3.6,1.1,9.52,1.16,tint,0,0,0,s*.165);
      }
    }
    put(x,y+10.15,13,10,1.54,10,tint);
    post(x,y+12.3,13,5.9,3.9,iron,0);
    put(x-1.3,y+15.43,13,11,2.65,6.7,tint);
    put(x+1.7,y+17.91,10.9,3.1,2.67,2.51,glass);
    const [a,b]=at(x+1.7,10.9),[c,d]=at(x+2.7,10.9);
    cabs.push([a,y+17.91,b,atan2(b-d,c-a)]);
    put(x+1.7,y+19.35,10.9,3.39,.37,2.89,stone,1);
    put(x-5,y+18.37,13,3.6,3.66,6.8,0x62665d);
    function beam(a,b,c,d,w,col,lod=0,z=13){
      put(x+(a+c)/2,y+(b+d)/2,z,hypot(c-a,d-b),w,w,col,lod,0,0,atan2(d-b,c-a));
    }
    beam(-5,19,-1,28,.87,tint);beam(2,16,-1,28,.76,tint);
    beam(-1,28,21,34.4,.2,iron,1);beam(3,16,21,34.4,.66,tint);
    beam(3,18.6,21,35.1,.57,tint);
    for(let j=0;j<9;j++)beam(3+2*j,16+j*2.04,5+2*j,20.43+j*1.83,.23,tint,1);
    beam(21,34,21,24,.16,iron,1);
    put(x+21,y+23.64,13,.68,1.19,.68,iron,1);
  }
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
    fitting(f,L,y);
    const n=Math.ceil(L/13);
    for(let k=0;k<n;k++){
      const u=(k+.5)*L/n;
      if(!dry(at(u,1.3)))continue;
      if(L>25&&dry(at(u,3.15))&&Math.abs(level(at(u,3))-y)<.45){
        put(u,y-.18,2.03,L/n+.02,.49,3,0xbab09e,1);
        put(u,y+.071,2.94,L/n-.33,.061,.16,0xe4c677,2);
        put(u,y-.71,-.32,.09,1.52,.13,0x534f47,2);
      }
      const [px,pz]=at(u,-.61),[bx,bz]=at(u,1.1);
      moor.push(['PierPad',px,1.05,pz,Math.PI-f.theta,1.15,2.38,.78]);
      moor.push(['ShorePost',bx,y+.135,bz,-f.theta,.91,.91,.91]);
      if(k%4===2){
        const [lx,lz]=at(u+2,-.36);
        moor.push(['PierLadder',lx,y+.135,lz,Math.PI-f.theta]);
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
  // Emboque de Luz (OSM 352160584). No hall on the opposite landing:
  // the local record for way 1204506608 is building=ruins.
  {
    const a=[-82.347215,23.133881],b=[-82.346987,23.133813],w=24;
    const f=axis(to(a),to(b)),{length:L,put,at}=f,y=level(at(L/2,0));
    put(L/2,y+1.6,0,L,5.2,w-2,0xedc989);
    gable(f,L,w,y+4.2,.24,0x629098);
    for(let k=1;k<L;k+=3.5)for(const side of [-1,1])put(k,y+2.2,side*(w/2-.88),2.5,3.37,.56,glass);
    for(let z=-w/2+2;z<w/2-1;z+=3)put(L,y+1.9,z,.29,3.7,2.27,iron);
  }
  // Muelle flotante: OSM 450281322 and 513379912.
  for(const [a,b,w] of [
    [[-82.347586,23.132347],[-82.34716,23.132202],11.7],
    [[-82.34687,23.13278],[-82.34737,23.13160],8],
    [[-82.34682,23.13388],[-82.34656,23.133806],4.1]
  ]){
    const {length:L,put,post,at,theta}=axis(to(a),to(b));
    put(L/2,.47,0,L,.77,w,0x867563);
    for(const s of [-1,1])for(let i=1;i<L;i+=6){
      post(i,.44,s*w*.49,.42,2.36,iron);
      post(i,1.65,s*w*.49,.45,.2,sun);
      const [px,pz]=at(i,s*w*.52);
      moor.push(['PierPad',px,.37,pz,(s<0?Math.PI:0)-theta,1.35,.56,.43]);
    }
  }
  // Distant abstract silhouettes for one broad OSM aggregation cell.
  // No per-site locations, dimensions, contents, pipes or labels.
  {
    const f=frame(to([-82.325,23.135]),-.37);
    for(let j=0;j<15;j++){
      const p=f.at((j%5-2)*49+rand()*10,(Math.floor(j/5)-1)*51+rand()*10);
      if(!dry(p)||edge(p)<26)continue;
      const y=level(p),d=31+rand()*10,h=10+rand()*6;
      part(p,y+h*.5-1,d,h+2,d,pick([0xe8e3d5,0xc8c9b8,0xdbd6c7]),0,0,1);
      part(p,y+h+.25,d+.33,.56,d+.33,0x9a9b94,0,0,1);
    }
  }
  const green=[0x617c44,0x68834d,0x476039,0x4a7449,0x738845,0x435a34,0x50734b];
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
  function occupied(x,z){
    const {lon,lat}=unproject({x,z});
    return eastBank(lon,lat)||(lon> -82.3479&&lon< -82.345&&lat>23.135&&lat<23.1383);
  }
  // Walls now share the OSM facade atlas with the old town. Keep the
  // same real lots clear when scattering trees further down the shore.
  const homes=buildings.concat(additionalHomes).filter(([lon,lat])=>eastBank(lon,lat)&&lat<23.136&&lon< -82.325)
    .map(([lon,lat,w,d])=>[...to([lon,lat]),hypot(w,d)/2]);
  // Small shaded streets and planted gaps along the Regla waterfront.
  // These are approximate streetscape elements, kept behind the quays.
  const waterfront=axis(to([-82.338126,23.134079]),to([-82.337475,23.133268]));
  for(let j=0;j<380;j++){
    const s=rand()*590-75,d=rand()*405+11,p=waterfront.at(s,-d);
    if(!dry(p)||edge(p)<9||homes.some(([x,z,r])=>hypot(p[0]-x,p[1]-z)<r+4))continue;
    tree(p);
  }
  for(const {rows,type,detail} of batches.values()){
    const m=new T.InstancedMesh(geometry[type],type===2?leaves:solid,rows.length);
    rows.forEach(([mat,tint],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,rgb.set(tint))});
    m.position.set(o.x,0,o.z);m.name='Bahía de La Habana · 岸壁と街並み（外観は推定）';
    m.layers.enable(12);m.computeBoundingSphere();root.add(m);
    if(!type&&!detail)for(const row of moor)fittingAt(m,...row);
    if(!type&&!detail)for(const [x,y,z,yaw] of cabs)fittingAt(m,'CraneCab',x,y,z,yaw,.652,.777,.527);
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
