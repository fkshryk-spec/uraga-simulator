import {offset,move,rad,clamp} from './north-voyage.js';
import {nearestShore,isLand,landMeshHeight} from './north-land.js';
import {ports,marks} from './north-routes.js';
import {snowPlow} from './north-plow.js';
import {havanaMorro} from './havana-morro.js';

// Public domain OurAirports runways.csv. Surveyed endpoints (longitude,
// latitude) and nominal gravel width, in metres. The embankments are inferred.
const runways={
  'ポンド・インレット':[-77.9738,72.678299,-77.959503,72.68840,30],
  'レゾリュート':[-94.977097,74.725502,-94.96160,74.708298,61],
  'グジョア・ヘイブン':[-95.8628,68.639198,-95.8367,68.631897,30],
  'ケンブリッジ・ベイ':[-105.154,69.112198,-105.123,69.103897,46],
  'トゥクトヤクトゥク':[-133.042374,69.43732,-133.009919,69.428878,30]
};

function hash(i){const n=Math.sin(i*17.31+12.4)*183437;return n-Math.floor(n);}
export function waterfront(T,scene,tools,kit,snowCoat){
  const cube=new T.BoxGeometry(),barrel=new T.CylinderGeometry(.5,.5,1,18),materials=new Map();
  const active=new Map(),art=new Set();
  function solid(group,color,x,y,z,w,h,d,geo=cube,lit=false){
    if(!materials.has(color)){
      const mat=lit?new T.MeshBasicMaterial({color}):new T.MeshLambertMaterial({color});
      if(!lit)snowCoat(mat);
      materials.set(color,mat);
    }
    const obj=new T.Mesh(geo,materials.get(color));group.add(obj);
    obj.position.set(x,y,z);obj.scale.set(w,h,d);return obj;
  }
  // Static quay fittings are instanced by colour. Terrain, markers and
  // moving snow clearance equipment retain their own transforms.
  function combine(parent){
    const batches=new Map();
    for(const obj of parent.children){
      if(!obj.isMesh||obj.isInstancedMesh)continue;
      const id=obj.geometry.id+'-'+obj.material.id;
      if(!batches.has(id))batches.set(id,[]);
      batches.get(id).push(obj);
    }
    for(const list of batches.values()){
      if(list.length<2)continue;
      const m=new T.InstancedMesh(list[0].geometry,list[0].material,list.length);
      list.forEach((o,i)=>{o.updateMatrix();m.setMatrixAt(i,o.matrix);o.removeFromParent();});
      m.receiveShadow=true;m.castShadow=true;parent.add(m);art.add(m);
    }
  }
  function beacon(site){
    const root=new T.Group(),large=site.kind==='light';
    const height=large?17:6,r=large?3.6:.95;
    solid(root,0xe4e0cd,0,height/2-1,0,r,height+2,r,barrel);
    solid(root,site.kind==='green'?0x007957:0xc84431,0,height*.72,0,r*1.05,height*.22,r*1.05,barrel);
    solid(root,0x364451,0,height,0,r*1.31,.42,r*1.31,barrel);
    if(site.kind!=='racon'){
      solid(root,site.kind==='green'?0x6dffba:site.kind==='red'?0xff6259:0xffebb1,0,height+.9,0,r*.82,1.6,r*.82,barrel,true);
      solid(root,0x6a3738,0,height+1.86,0,r,.36,r,barrel);
    }
    return {root,location:site};
  }
  function make(port){
    const root=new T.Group(),barges=port.kind==='barge',small=['small','fishing'].includes(port.kind);
    const canada=port.region==='nw',cuba=port.region==='cu',town=port.region==='is'||port.region==='fk';
    const city=/レイキャ|ハバナ|マイアミ|ムルマンスク|キングストン|モンテビデオ/.test(port.name);
    const havana=port.name==='ハバナ',stanley=port.name==='スタンリー港';
    const industrial=!havana&&['container','cargo','lng'].includes(port.kind);
    const tanker=port.kind==='lng';
    // The passenger wharves already form fingers in the Havana shoreline.
    // Keep the district on the old town side of the narrow piers.
    const shore=barges?port:havana?{lon:-82.3456,lat:23.1369,bearing:175}:nearestShore(port.lon,port.lat,9000);
    if(!shore)return;
    let theta=barges?0:(90-shore.bearing)*rad;
    const at=(x,z)=>move(shore,x*Math.cos(theta)+z*Math.sin(theta),z*Math.cos(theta)-x*Math.sin(theta));
    const land=(x,z)=>{const v=at(x,z);return isLand(v.lon,v.lat);};
    if(!barges&&!havana&&!land(0,43))theta+=Math.PI;
    root.rotation.y=theta;
    const width=barges?200:port.name==='レイキャヴィーク'?650:small?85:industrial?360:177;
    root.name=port.name+'・港湾景観（模擬配置）';
    const apron=new T.Group();root.add(apron);apron.position.set(0,barges?2.45:2.9,barges?0:-22);
    const box=(...args)=>solid(apron,...args);
    // Dimensions and silhouettes estimated. 2024 FIPASS User Instructions,
    // diagram 4 (p.22): 3 north + 3 south and the east Ro-Ro unit.
    // Only the north-centre and north-east faces are working berths.
    const lots=new Map();
    const plot=(kind,x,z,w,d,h,tint,base=0,angle=0)=>{
      if(!lots.has(kind))lots.set(kind,[]);
      lots.get(kind).push({x,z,width:w,depth:d,height:h,tint,angle,base});
    };
    if(barges){
      const pontoon=(x,z,w,d,colour)=>{
        box(colour,x,-2.18,z,w,4.17,d);
        box(0x563c38,x,-2.86,z,w+.1,1.38,d+.1);
        box(0x9e9e95,x,-.10,z,w+.22,.2,d+.18);
        box(0xe5b652,x,-.49,z-d/2-.07,w,.23,.14);
        for(let k=6;k<w;k+=11){
          const u=x-w/2+k;
          box(0x313d42,u,-1.4,z-d/2-.13,.41,2.63,.32);
        }
      };
      const cols=[-125,-23,79];
      for(const [j,x] of cols.entries()){
        pontoon(x,16,92,32,j?0x34454c:0x594c46);
        pontoon(x,62,92,32,0x42515a);
        box(0x65707a,x,-.44,39,26,.8,14.15);
        for(const z of [16,62])if(j<2)box(0x6c7375,x+51,-.44,z,10.2,.8,20);
        plot('WarehouseGable',x,64,77,23,11+j,[0x688da0,0xdde4dc,0x8497a4][j]);
        if(j!==1)plot(j===2?'PortLoft':'WarehouseGable',x,22,68,15,j===2?7:10,j?0x687f84:0x88959c);
        if(j===0)for(let k=-36;k<=36;k+=9)box(0xac6341,x+k,-.36,-.12,4,.58,.18);
      }
      pontoon(151,39,32,78,0x384657);
      box(0x6b7471,130,-.4,39,10.1,.71,56);
      for(let i=0;i<8;i++){
        const x=-51+(i%4)*13;
        box([0x51617c,0x8a534a,0x567563,0xb6b5ac][i%4],x,1.3+2.6*Math.floor(i/4),23,12,2.6,2.5);
      }
      // The simplified land mask puts the shoreline about 420 m south.
      // Locate the landward abutment instead of leaving a gap above water.
      let head=80;
      while(head<1000&&!land(151,head))head+=2;
      const span=head+16-78,mid=78+span/2;
      box(0x555f64,151,-.48,mid,9,.93,span+.3);
      for(const side of [-1,1]){
        box(0xdad6be,151+side*4.22,.85,mid,.13,.13,span);
        for(let z=78;z<head+16;z+=9)box(0x849197,151+side*4.22,.42,z,.12,.9,.12);
      }
      for(let j=0;j<5;j++)box(0x424f52,151,-2.3,78+(j+.5)*span/5,12,3.8,15);
      box(0x898580,151,-1.7,head+16,18,3.4,24);
      for(const x of [-171,167])box(0x2b3436,x,-1.28,0,4.7,2.6,3.2);
    }else if(!havana){
      box(0x796d62,0,-2.4,34,width,4.4,68);
      box(0x989c99,0,-.25,34,width+.8,.5,68.5);
      box(0xe8c878,0,.012,1.65,width,.029,.25);
    }
    for(let i=2;!havana&&i<width;i+=12){
      const x=i-width*.5+(barges?28:0);
      if(barges&&x>23&&x<33)continue;
      box(0x202c32,x,-1.2,-.44,1.2,2.23,.69);
      box(0x243239,x,.19,.75,.35,.4,.35,barrel);
      box(0xe2a93e,x,.42,.75,.51,.14,.51,barrel);
    }
    for(let x=-width*.42;!havana&&x<width*.46;x+=55){
      if(barges&&(x<-69||x>23&&x<33))continue;
      box(0x778998,x,6,15,.16,12,.16);
      box(0xffe3ad,x,12,15,1.2,.46,.7,cube,true);
    }
    const roofs=[0xf09874,0xa8cad3,0x8fadb1,0xefdcbd,0xeeeff2,0x92a5c2];
    const sheds=barges||havana?0:small?2:Math.floor(width/62);
    for(let j=0;j<sheds;j++){
      const x=(j+.5)*width/sheds-width/2;
      plot(j===0?'PortOffice':j%3?'WarehouseGable':'WarehouseSaw',x,barges?30:39,
        width/sheds*.77,barges?21:small?16:30,barges?6:small?7:10+hash(j)*7,roofs[j%6]);
      box(0x676961,x,.015,barges?30:39,width/sheds*.8,.025,barges?23:small?18:33);
    }
    if(industrial&&!tanker){
      for(let i=0;i<Math.min(5,width/120);i++){
        const x=(i-1)*86;
        const color=cuba?0x44788e:0xc46d39;
        for(const a of [-1,1])for(const b of [6,21]){
          box(color,x+7*a,19,b,1.7,38,1.7);
          box(0x414b51,x+7*a,1,b,3,2,5);
        }
        box(color,x,32,1,17,2.3,67);
        box(0xf1f1e0,x,29,9,6,4,12);
        for(const a of [-1,1]){
          box(0x42474a,x+7*a,37,-10,.18,.18,42).rotation.x=-.27;
          box(color,x+7*a,38,10,1.25,14,1.25);
        }
        for(let j=0;j<10;j++)box([0x415f73,0xa45242,0x9d9a76,0x3e7680][j%4],x-30+j%5*6.3,1.34+2.65*Math.floor(j/5),10,6,2.6,2.5);
      }
    }
    // Ground coordinates in the apron frame. The apron extends seaward
    // from the shore origin. Account for that offset when sampling every lot.
    const point=(x,z)=>at(x,z+apron.position.z);
    const ground=(x,z)=>{
      const p=point(x,z);
      if(!isLand(p.lon,p.lat))return null;
      return (landMeshHeight(p.lon,p.lat)??1.55)-apron.position.y;
    };
    const shoreBase=(x,z,w,d)=>{
      const h=ground(x,z);if(h==null)return null;
      const a=ground(x-w*.47,z-d*.48),b=ground(x+w*.47,z+d*.48),
        c=ground(x+w*.47,z-d*.48),e=ground(x-w*.47,z+d*.48);
      if([a,b,c,e].some(v=>v==null))return null;
      const top=Math.max(a,b,c,e,h),bottom=Math.min(a,b,c,e,h);
      if(top-bottom>Math.min(9,w*.55))return null;
      const level=Math.max(h,top-.44);
      const height=level-bottom+.55;
      box(0x777571,x,level-height/2,z,w*1.01,height,d*1.01);
      return level-.16;
    };
    if(tanker||canada||industrial){
      const n=tanker?4:canada?2:3,r=tanker?34:canada?6:13;
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*(2*r+3),d=69+r;
        const base=shoreBase(x,d,r*2.03,r*2.03);
        if(base==null)continue;
        box(0xc6c9c6,x,base+.7*r,d,2*r,1.4*r,2*r,barrel);
        box(0xf2efe1,x,base+1.4*r,d,2*r+.4,.52,2*r+.4,barrel);
        box(0x616b6e,x,base+.21*r,d,2*r+.2,.5,2*r+.2,barrel);
      }
    }
    if(canada){
      // Public gravel strips. Drape each short segment across the current
      // relief. Don't bridge any water the reduced coast puts under the strip.
      const [lon,lat,endLon,endLat,w]=runways[port.name];
      const a={lon,lat},b={lon:endLon,lat:endLat},axis=offset(a,b);
      const N=Math.ceil(axis.d/35);
      for(let i=0;i<N;i++){
        const p=move(a,axis.x*(i+.5)/N,axis.z*(i+.5)/N);
        if(!isLand(p.lon,p.lat))continue;
        const h=landMeshHeight(p.lon,p.lat);if(h==null)continue;
        const q=offset(shore,p),x=q.x*Math.cos(theta)-q.z*Math.sin(theta),
          z=q.x*Math.sin(theta)+q.z*Math.cos(theta)-apron.position.z;
        const y=h-apron.position.y,ry=-axis.heading*rad-theta;
        box(0x897d6f,x,y-1.84,z,w,4.26,axis.d/N+.6).rotation.y=ry;
        if(i%3===1)box(0xc9bd9e,x,y+.32,z,.8,.1,11).rotation.y=ry;
      }
    }
    // Vary block pitch and building type. Village houses occupy smaller
    // parcels than industrial sheds. Avoid facilities on unverified water.
    const count=barges?75:stanley?610:city?760:canada?96:small?165:335;
    const cols=city?39:stanley?47:canada?16:small?21:29;
    const seed=port.lat*9.3+port.lon*3.74,compact=small||stanley||barges;
    for(let i=0;i<count;i++){
      const row=Math.floor(i/cols),col=i%cols;
      if(hash(i+seed)<(canada?.25:.08)||col%11===10)continue;
      const j=i+seed,step=compact?29:42;
      const x=(col-(cols-1)/2)*step+hash(j)*6+Math.sin(row*.32+seed)*8;
      const z=(barges?470:tanker?158:industrial||canada?113:84)+row*(compact?28:37)
        +Math.floor(row/5)*13+hash(j*13)*4;
      if(barges&&Math.abs(x-151)<30)continue;
      const hi=city&&!havana&&row>1&&hash(j*6)>.74;
      const residential=compact||town&&row>2;
      const kind=hi?'PortTower':cuba?'HabanaCasa':residential?
        (hash(j+2)>.32?'WarehouseGable':'PortOffice'):i%2?'PortOffice':'PortLoft';
      const angle=hash(j+1)>.84?Math.PI/2:0;
      const width=compact?10+hash(j+8)*8:20+hash(j+9)*10,depth=compact?8+hash(j+7)*5:15+hash(j+7)*7;
      const base=shoreBase(x,z,angle?depth:width,angle?width:depth);
      if(base==null)continue;
      const height=hi?23+hash(j)*52:residential?4+hash(j*3)*5:8+hash(j*47)*11;
      plot(kind,x,z,width,depth,height,roofs[Math.floor(hash(j*8)*6)],base,angle);
    }
    combine(apron);
    for(const [kind,rows] of lots){
      const inst=kit.batch(kind,rows);snowCoat(inst.material);apron.add(inst);art.add(inst);
    }
    const plow=!cuba&&!barges?snowPlow(T,apron,width,tools):null;
    let coaster;
    if(!barges&&!havana&&!industrial&&tools.makeBoat&&(canada||town||small)){
      const length=small?17:26,beam=length*.24,x=width*.29;
      coaster=tools.makeBoat('fishing',length,beam);
      coaster.children[0].material=tools.paint;
      coaster.rotation.y=-Math.PI/2;
      coaster.position.set(x,-apron.position.y,-beam*.5-1.4);
      apron.add(coaster);
      for(const side of [-1,1]){
        const line=new T.BufferGeometry().setFromPoints([
          new T.Vector3(x+side*.4*length,-.66,-2.4),
          new T.Vector3(x+side*.64*length,.26,.72)]);
        const endpoint=new T.Line(line,new T.LineBasicMaterial({color:0xb9aa94}));
        apron.add(endpoint);
        box(0xe2a93e,x+side*.64*length,.18,.72,.41,.38,.41,barrel);
      }
    }
    return {root,location:shore,plow,coaster};
  }
  function remove(record){
    record.castle?.dispose();
    record.plow?.dispose();
    if(record.coaster)tools.fleet.apply(record.coaster,Infinity);
    record.root.traverse(o=>{
      if(art.delete(o))o.dispose();
      if(o.isLine){o.geometry.dispose();o.material.dispose();}
    });
    record.root.removeFromParent();
  }
  const sites=[...ports.filter(p=>p.kind!=='anchor'),...marks];
  const headland={region:'cu',lon:-82.357202,lat:23.150228};
  sites.push(headland);
  function morro(){
    const root=new T.Group(),visit=(x,z,fn)=>{
      const p=move(headland,x,z);return fn(p.lon,p.lat);
    };
    const castle=havanaMorro({T,root,project:()=>({x:0,z:0}),
      ground:(x,z)=>visit(x,z,landMeshHeight)??1.6,
      inland:(x,z)=>visit(x,z,isLand)});
    return {root,location:headland,castle};
  }
  function draw(s,time){
    for(const p of sites){
      if(p.region!==s.region)continue;
      let a=active.get(p);
      const distance=offset(s,p).d;
      if(distance>17000){
        if(a){remove(a);active.delete(p);}
        continue;
      }
      // Refit foundations as finer terrain meshes replace the far relief.
      // Markers use the same terrain height, with floating marks at sea level.
      const marker=marks.includes(p)||p===headland;
      const lod=distance<1700?0:distance<7500?1:2;
      if(a&&!marker&&lod!==a.lod&&Math.abs(distance-a.distance)>400){
        remove(a);active.delete(p);a=null;
      }
      if(!a){
        a=p===headland?morro():marker?beacon(p):make(p);
        if(!a)continue;
        a.lod=lod;a.distance=distance;scene.add(a.root);active.set(p,a);
      }
      const q=offset(s,a.location);
      const y=marker&&!a.castle&&isLand(p.lon,p.lat)?(landMeshHeight(p.lon,p.lat)??0):0;
      a.castle?.update({x:-q.x,z:-q.z},false,false,time);
      a.root.position.set(q.x,y,q.z);
      if(a.coaster){
        tools.fleet.apply(a.coaster,distance);
        a.coaster.position.y=-2.9+.09*Math.sin(time*.84);
        a.coaster.rotation.x=.012*Math.sin(time*.93);
      }
      a.plow?.update(time,s.snow);
    }
  }
  return {draw,dispose(){
    active.forEach(remove);barrel.dispose();cube.dispose();
    materials.forEach(m=>m.dispose());kit.dispose();
  }};
}
