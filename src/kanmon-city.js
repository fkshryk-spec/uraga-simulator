import {portForm,portRound} from './pier-parts.js';
// MLIT Project PLATEAU Kitakyushu City 2020, CityGML v4.
// https://www.geospatial.jp/ckan/dataset/plateau-40100-kitakyushu-shi-2020
// Selected Moji-ku footprints with the published bldg:measuredHeight. The
// other shore (Shimonoseki) retains GSI polygons and estimated heights.
// All window patterns, materials and rooftop detailing are illustrative.
import * as T from 'three';
import {matteEnamel} from './paint.js';
import {kanmonCity as moji,westBuildings as gsi} from '#area-data';
import {project} from './coordinates.js';
import {siteForms} from './site-forms.js';

const key=([,x,z])=>x+','+z;
// The station canopy, warehouses, housing etc use the simulator's ordinary
// facade material. Keep the top of the high-rise for a dedicated model.
export function kanmonRoofs(buildings){
  if(!moji.roofs)return buildings.roofs;
  const heimat=moji.landmarks.heimat.roof;
  const overlap=new Set(moji.replace.map(([x,z])=>x+','+z));
  return buildings.roofs.filter(row=>!overlap.has(key(row)))
    .concat(moji.roofs.filter(row=>key(row)!==key(heimat)));
}

function makeParts(){
  const xyz=[],normals=[],rgb=[],faces=[];
  const cube=portForm(T,'Cabinet'),sphere=portForm(T,'Globe',1,1,1);
  const cylinder=portRound(T,'Tube',1,1,1);
  const q=new T.Quaternion(),v=new T.Vector3(),up=new T.Vector3(0,1,0),mat=new T.Matrix4();
  const normal=new T.Matrix3(),tint=new T.Color();
  function part(geo,point,size,rotation,color){
    tint.set(color);
    mat.compose(point,rotation,size);
    normal.getNormalMatrix(mat);
    const offset=xyz.length/3;
    for(let i=0;i<geo.attributes.position.count;i++){
      v.fromBufferAttribute(geo.attributes.position,i).applyMatrix4(mat);
      xyz.push(v.x,v.y,v.z);
      v.fromBufferAttribute(geo.attributes.normal,i).applyMatrix3(normal).normalize();
      normals.push(v.x,v.y,v.z);rgb.push(tint.r,tint.g,tint.b);
    }
    for(const k of geo.index.array)faces.push(offset+k);
  }
  const xyzPart=geo=>(x,y,z,w,h,d,c)=>part(geo,new T.Vector3(x,y,z),new T.Vector3(w,h,d),q.identity(),c);
  function beam(a,b,w,d,c){
    const p=new T.Vector3(...a),r=new T.Vector3(...b);
    const length=p.distanceTo(r);
    q.setFromUnitVectors(up,r.clone().sub(p).normalize());
    part(cube,p.lerp(r,.5),new T.Vector3(w,length,d),q,c);
  }
  function done(){
    const geo=new T.BufferGeometry();
    for(const [k,data] of [['position',xyz],['normal',normals],['color',rgb]])geo.setAttribute(k,new T.Float32BufferAttribute(data,3));
    geo.setIndex(faces);geo.computeBoundingSphere();
    cube.dispose();cylinder.dispose();sphere.dispose();
    return geo;
  }
  return {box:xyzPart(cube),ball:xyzPart(sphere),disc:xyzPart(cylinder),beam,done};
}
const steel=0xc7d0d2,white=0xe0e4e0,shadow=0x485664,glass=0x527985;

// https://www.yumetower.jp/pdf/tyukousei-03.pdf
// https://enec-n.energia.co.jp/enec_data/chikunetsu/heatpump/hp43/hp43-04.pdf
// Shimonoseki observation tower, 15 m square, 21 m sphere and 153 m total.
// Approximate site from https://mapcarta.com/W550189992 (OpenStreetMap).
function yume(){
  const {box,ball,disc,beam,done}=makeParts();
  box(0,65,0,14,137,14,glass);
  for(const s of [-1,1]){
    for(const x of [-7,0,7])for(const axis of [0,1]){
      const side=axis?[s*7.1,x]:[x,s*7.1];
      box(side[0],69,side[1],.77,130,.77,steel);
    }
    for(let y=15;y<127;y+=14){
      const end=y+14;
      beam([-6.8,y,s*7.1],[6.8,end,s*7.1],.33,.33,steel);
      beam([6.8,y,s*7.1],[-6.8,end,s*7.1],.33,.33,steel);
      beam([s*7.1,y,-6.8],[s*7.1,end,6.8],.33,.33,steel);
      beam([s*7.1,y,6.8],[s*7.1,end,-6.8],.33,.33,steel);
    }
  }
  for(let y=14;y<=126;y+=7)box(0,y,0,14.8,.52,14.8,steel);
  box(0,129,0,15,7,15,steel);disc(0,132,0,8.7,1.8,8.7,shadow);
  ball(0,142.5,0,10.5,10.5,10.5,0x5f879a);
  for(const dy of [-8.5,-5.5,-2,1.5,5,8.5]){
    const r=Math.sqrt(110.25-dy*dy)+.14;
    disc(0,142.5+dy,0,r,.32,r,steel);
  }
  for(let i=0;i<16;i++){
    const a=Math.PI*i/8;
    const at=t=>[10.6*Math.cos(t)*Math.cos(a),142.5+10.5*Math.sin(t),10.6*Math.cos(t)*Math.sin(a)];
    for(let j=-5;j<5;j++)beam(at(j*.26),at((j+1)*.26),.13,.13,white);
  }
  return done();
}

// The PLATEAU square footprint, measured height and public observation
// floor are real inputs. Floor bands and the upper drum are approximate.
// https://mojiko.info/spot/tenbo.html
// https://www.arakawa-yasuaki.com/gallery/Mojiko-Retro-Heimat.html
function retro(){
  const {box,disc,done}=makeParts();
  const [height,,,ax,az,bx,bz,cx,cz]=moji.landmarks.heimat.roof;
  const w=Math.hypot(ax-bx,az-bz)/2,d=Math.hypot(bx-cx,bz-cz)/2;
  box(0,50,0,w,110,d,0x3f535d);
  for(let i=0;i<=30;i++){
    const y=4+99*i/30;
    box(0,y,0,w+.27,1.5,d+.27,i%5===0?0xb6ac9d:0x887f73);
  }
  for(const s of [-1,1]){
    for(let i=-4;i<=4;i++){
      const thick=Math.abs(i)===4?1.42:i===0?.91:.35;
      box(i*w*.118,53,s*d*.5,thick,106,.34,0xaeaa9e);
      box(s*w*.5,53,i*d*.118,.34,106,thick,0xaeaa9e);
    }
  }
  box(0,104.9,0,w+.4,3.8,d+.4,glass);
  box(0,107.9,0,w+.55,2.2,d+.55,steel);
  box(0,110,0,w-.5,2,d-.5,shadow);
  disc(0,(height+109)/2,0,10,height-111,10,0xaca99c);
  box(0,(height+109)/2,4,20,height-111,10,0xbdb8ab);
  for(const y of [113,119,124])disc(0,y,0,10.2,.56,10.2,shadow);
  disc(0,height-1,0,11.2,2,11.2,0x606c71);
  return done();
}

// Roof details aligned to the GSI Karato Market and Kaikyokan outlines.
// https://www.citta-materia.org/2005/05/23/下関市地方卸売市場唐戸市場/
// https://media.d-department.com/wp/wp-content/uploads/2020/03/200313_Simonoseki-WS_04.pdf#page=4
function karato(){
  const {box,beam,done}=makeParts();
  box(0,.45,0,89,1.2,70,0x738353);
  for(const s of [-1,1]){
    box(0,.74,s*35,91,1.65,2.3,steel);
    box(s*44,.7,0,2,1.25,70,steel);
    box(0,-5,s*40.6,81,9.5,1.4,0x985340);
    box(0,-3.4,s*41.4,81,2.1,.25,shadow);
  }
  for(let i=-5;i<=5;i++){
    const x=i*7.8;
    for(const s of [-1,1]){
      box(x,4,s*26,.57,9,.57,white);
      beam([x,1.15,s*6],[x,8.3,s*26],.26,.26,steel);
      beam([x,1.15,s*35],[x,8.3,s*26],.26,.26,steel);
      box(x,-5.4,s*41.5,.73,11,.6,0xcbaf93);
    }
  }
  return done();
}
function aquarium(){
  const {box,ball,done}=makeParts();
  ball(-1,-2.8,0,62,9,24,white);
  ball(-8,-1.3,0,37,9.7,20,0xbdcbce);
  for(let i=-4;i<=4;i++)box(i*9,-1.2,0,1,.8,45,white);
  return done();
}

function groundRoof(site,row){
  const [height,x,z]=row;
  let ground=site.ground(x,z);
  for(let i=3;i<row.length;i+=2)ground=Math.max(ground,site.ground(x+row[i]/2,z+row[i+1]/2)-height+.6);
  return ground+height;
}

export function kanmonDetails(root,site){
  if(!moji.landmarks)return null;
  const heimat=moji.landmarks.heimat.roof;
  const yumePt=project(130.92974,33.9498);
  const features=[
    ['海峡ゆめタワー',yumePt.x,yumePt.z,.093,yume,null],
    ['門司港レトロハイマート',heimat[1],heimat[2],-Math.atan2(heimat[6]-heimat[4],heimat[5]-heimat[3]),retro,null],
    ['唐戸市場',-801178,143561,.677,karato,true],
    ['海響館',-801492,143809,1.16,aquarium,true]
  ].map(([name,x,z,angle,create,roof])=>({name,x,z,angle,create,
    roof:roof&&gsi.roofs.find(r=>r[1]===x&&r[2]===z)}));
  let material;
  return (x,z,plan)=>{
    for(const f of features){
      const visible=!plan&&Math.hypot(x-f.x,z-f.z)<(f.roof?6800:14500);
      if(visible&&!f.mesh){
        material??=matteEnamel(new T.MeshPhongMaterial({vertexColors:true}));
        f.mesh=new T.Mesh(f.create(),material);
        f.mesh.name=f.name;
        f.mesh.rotation.y=f.angle;
        f.mesh.position.set(f.x,f.roof?groundRoof(site,f.roof):site.ground(f.x,f.z),f.z);
        root.add(f.mesh);
        const key=f.create===yume?'yume':f.create===retro?'retro':f.create===karato?'karato':'aquarium';
        siteForms(root,'kanmon',[{key,mesh:f.mesh}]);
      }
      if(f.mesh)f.mesh.visible=visible;
    }
  };
}
