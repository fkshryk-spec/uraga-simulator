import {portForm,portRound} from './pier-parts.js';
import {offset,move,rad,clamp} from './north-voyage.js';
import {nearestShore,isLand,landMeshHeight} from './north-land.js';
import {apronPlan,postXs} from './atlantic-plans.js';
import {rig,couplings,docksideHandlers} from './gulf-rig.js';
import {gulfTarget} from './gulf-targets.js';
import {ports,marks} from './north-routes.js';
import {snowPlow} from './north-plow.js';
import {havanaMorro} from './havana-morro.js';
import {cienCity,cienFront} from './cienfuegos.js';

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
const usPorts=new Set(['キーウェスト','マイアミ','ポート・エバーグレーズ','タンパ','ニューオーリンズ','サンフアン']);
const cuPorts=new Set(['ハバナ','マリエル','マタンサス','ヌエビタス','アンティージャ','シエンフエゴス','サンティアゴ・デ・クーバ','バタバノ']);
import {agedQuay} from './coast-finish.js';
export function waterfront(T,scene,tools,kit,snowCoat){
  const cube=portForm(T,'PierCap'),barrel=portRound(T,'Post',.5,.5,1),materials=new Map();
  const active=new Map(),art=new Set();
  // Blender dimensions in metres. Share vertex-colour geometry across all berths.
  const models=new Map();
  for(const source of [tools.atlantic,tools.fittings]){
    source?.updateMatrixWorld(true);
    source?.traverse(o=>{
      if(!o.isMesh)return;
      models.set(o.name,o.geometry.applyMatrix4(o.matrixWorld));
      o.material.dispose();
    });
  }
  function fixtures(group,kind,poses){
    if(!models.has(kind)||!poses.length)return false;
    const inst=new T.InstancedMesh(models.get(kind),tools.paint,poses.length);
    const pose=new T.Object3D();
    poses.forEach(([x,y,z,k=1,angle=0],i)=>{
      pose.position.set(x,y,z);if(Array.isArray(k))pose.scale.set(...k);else pose.scale.setScalar(k);pose.rotation.y=angle;
      pose.updateMatrix();inst.setMatrixAt(i,pose.matrix);
    });
    inst.name='Atlantic · '+kind;
    inst.castShadow=true;inst.receiveShadow=true;
    art.add(inst);group.add(inst);return true;
  }
  function solid(group,color,x,y,z,w,h,d,geo=cube,lit=false){
    if(!materials.has(color)){
      const mat=lit?new T.MeshBasicMaterial({color}):agedQuay(new T.MeshLambertMaterial({color}));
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
    if(site.model){
      fixtures(root,site.model,[[0,0,0,1,site.yaw]]);
      return {root,location:site};
    }
    if(large&&site.region==='jp'&&fixtures(root,'LightTower',[[0,0,0]])){
      solid(root,0xffffbf,0,17,0,3.56,.51,3.56,barrel,true);
      return {root,location:site};
    }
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
    if(port.kind==='barge'&&port.coastal)return;
    const root=new T.Group(),barges=port.kind==='barge',small=['small','fishing'].includes(port.kind);
    const canada=port.region==='nw',cuba=port.region==='cu',town=port.region==='is'||port.region==='fk';
    const city=/レイキャ|ハバナ|マイアミ|ムルマンスク|キングストン|モンテビデオ|ニューオーリンズ/.test(port.name);
    const us=port.gulf||usPorts.has(port.name),atlantic=us||cuPorts.has(port.name)||(port.coastal&&!barges);
    const target=gulfTarget(port),plan=atlantic&&models.has('QuayDeck')?apronPlan(port):null;
    root.name=port.name+'・港湾景観（模擬配置）';
    if(port.berth){
      // GLB carries the full apron and posts. Only the working lines and
      // crew are dynamic. Their anchor frame starts at the fender plane.
      root.rotation.y=target.theta;
      const deck=new T.Group();deck.position.set(0,2.9,.785);root.add(deck);
      return {root,location:target.point,crew:docksideHandlers(T,tools,deck),
        rig:rig(T,deck,port,models,tools.paint,art)};
    }
    if(port.kind==='loop'){
      if(!fixtures(root,'FloatingMooring',[[0,0,0]])){
        solid(root,0xe5ae32,0,.44,0,9,1.8,9,barrel);
        solid(root,0x293744,0,3,0,2,5,2,barrel);
      }
      // Keep the floating terminal northwest of the offshore departure point.
      return {root,location:target.point,rig:plan&&rig(T,root,port,models,tools.paint,art)};
    }
    const havana=port.name==='ハバナ',stanley=port.name==='スタンリー港';
    const antilla=port.name==='アンティージャ',seed=port.lat*9.3+port.lon*3.74;
    const scheme=Math.floor(hash(seed)*30);
    const tanker=port.kind==='lng'||port.kind==='crude';
    const yoko=port.name==='横浜・大さん橋';
    const cien=port.name==='シエンフエゴス';
    const industrial=!havana&&!cien&&(tanker||['container','cargo'].includes(port.kind));
    // The passenger wharves already form fingers in the Havana shoreline.
    // Keep the district on the old town side of the narrow piers.
    let shore=target?.shore??(barges?port:cien?cienFront:havana?{lon:-82.3456,lat:23.1369,bearing:175}:plan?.anchor?nearestShore(...plan.anchor,1800):nearestShore(port.lon,port.lat,9000));
    if(!shore)return;
    let theta=target?.theta??(barges?0:(90-shore.bearing)*rad);
    const at=(x,z)=>move(shore,x*Math.cos(theta)+z*Math.sin(theta),z*Math.cos(theta)-x*Math.sin(theta));
    const land=(x,z)=>{const v=at(x,z);return isLand(v.lon,v.lat);};
    if(!target&&!barges&&!havana&&!land(0,43))theta+=Math.PI;
    if(plan?.shift)shore={...shore,...at(plan.shift,0)};
    root.rotation.y=theta;
    const width=plan?.width??target?.width??(barges?200:port.name==='レイキャヴィーク'?650:cien?181.6:antilla?133:small?85:industrial?360:177);
    const apron=new T.Group();root.add(apron);apron.position.set(0,barges?2.45:2.9,target?.apronZ??(barges?0:-(plan?.setback??22)));
    if(cien)apron.position.z=-.5;
    const box=(...args)=>solid(apron,...args);
    // Dimensions and silhouettes estimated. 2024 FIPASS User Instructions,
    // diagram 4 (p.22): 3 north + 3 south and the east Ro-Ro unit.
    // Only the north-centre and north-east faces are working berths.
    const lots=new Map();
    const plot=(kind,x,z,w,d,h,tint,base=0,angle=0)=>{
      if(!lots.has(kind))lots.set(kind,[]);
      lots.get(kind).push({x,z,width:w,depth:d,height:h,tint,angle,base});
    };
    const padRows=[],postRows=[],slabs=[];
    if(barges){
      const pontoon=(x,z,w,d,colour)=>{
        if(models.has('PontoonSection')){
          const count=Math.ceil(w/12),step=w/count;
          for(let j=0;j<count;j++)slabs.push([x-w/2+(j+.5)*step,0,z,[step/12,1,d/32]]);
        }else box(colour,x,-2.08,z,w,4.16,d);
        for(let k=6;k<w;k+=11)padRows.push([x-w/2+k,-1.4,z-d/2-.13,[.41,2.63,.32],Math.PI]);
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
      fixtures(apron,'PontoonSection',slabs);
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
    }else if(plan&&!havana){
      const n=Math.ceil(width/24),w=width/n;
      fixtures(apron,'QuayDeck',Array.from({length:n},(_,j)=>[-width/2+(j+.5)*w,0,0,[w/24,1,(yoko?10:plan.depth)/68]]));
      const posts=postXs(width);
      fixtures(apron,'QuayPad',posts.map(x=>[x,-1.2,-.44]));
      fixtures(apron,'MooringPost',posts.map(x=>[x,0,.75]));
    }else if(!havana){
      const n=Math.ceil(width/24),w=width/n,depth=cien?166:68;
      if(!fixtures(apron,'ApronSection',Array.from({length:n},(_,j)=>
        [-width/2+(j+.5)*w,0,0,[w/24,1,depth/68]]))){
        box(0x99998f,0,-2.5,depth/2,width,5,depth);
      }
    }
    for(let i=2;!plan&&!havana&&i<width;i+=12){
      const x=i-width*.5+(barges?28:0);
      if(barges&&x>23&&x<33)continue;
      padRows.push([x,-1.2,target?.fenderZ??-.44,[1.2,2.23,target?.fenderDepth??.69],Math.PI]);
      postRows.push([x,0,.75,[.74,.73,.74]]);
    }
    if(!fixtures(apron,'PierPad',padRows))for(const [x,y,z,dims] of padRows)box(0x202c32,x,y,z,...dims);
    if(!fixtures(apron,'ShorePost',postRows))for(const [x] of postRows)box(0xe2a93e,x,.26,.75,.45,.52,.45,barrel);
    for(let x=-width*.42;!havana&&x<width*.46;x+=55){
      if(barges&&(x<-69||x>23&&x<33))continue;
      box(0x778998,x,6,15,.16,12,.16);
      box(0xffe3ad,x,12,15,1.2,.46,.7,cube,true);
    }
    const roofs=[0xf09874,0xa8cad3,0x8fadb1,0xefdcbd,0xeeeff2,0x92a5c2];
    const sheds=plan||barges||havana||cien?0:small?2:atlantic&&industrial?3+scheme%3:Math.floor(width/62);
    for(let j=0;j<sheds;j++){
      const x=(j+.5)*width/sheds-width/2;
      if(tanker&&atlantic&&j>0&&j<sheds-1)continue;
      const hall=atlantic&&port.kind==='cruise';
      const kind=hall&&j===1?'SpanHall':j===0?'PortOffice':j%3?'WarehouseGable':'WarehouseSaw';
      plot(kind,x,atlantic?42:39,
        width/sheds*(hall?.93:.77),small?16:30,small?7:10+hash(j+(atlantic?seed:0))*7,roofs[(j+(atlantic?scheme:0))%6]);
      box(0x676961,x,.015,barges?30:39,width/sheds*.8,.025,barges?23:small?18:33);
    }
    if(yoko){
      // The long axis follows the two long OSM edges (bay.json).
      // Retain the separate, simulated fender line used by the line handlers.
      const deck=new T.Group(),pivot=offset(shore,{lon:139.647760,lat:35.4516785});
      deck.position.set(pivot.x*Math.cos(theta)-pivot.z*Math.sin(theta),2.9,
        pivot.x*Math.sin(theta)+pivot.z*Math.cos(theta));
      deck.rotation.y=56.62*rad-theta;
      root.add(deck);
      const beam=(...args)=>solid(deck,...args);
      beam(0x69675d,0,-2.2,0,484,4.4,99);
      beam(0x344951,0,2.6,0,430,5.15,57);
      for(const side of [-1,1]){
        for(let i=0;i<=54;i++)beam(0xc2ceca,(i/54-.5)*430,2.6,side*28.7,.65,5.2,.65);
        beam(0xdcdace,0,.75,side*30,432,.28,1.1);
        for(let i=0;i<37;i++)beam(0x353535,i*13-234,-1.65,side*49.8,1.45,2.7,1.4);
      }
      // Broad ridges split the timber promenades and planted roof.
      const lift=t=>7.5+4.7*Math.sin(t*Math.PI)**2+1.6*Math.cos(t*4*Math.PI);
      for(let i=0;i<32;i++){
        const x=440*((i+.5)/32-.5),w=440/32,u=lift(i/32),v=lift((i+1)/32);
        for(const side of [-1,1]){
          const panel=beam(i>10&&i<20?0x788453:0xb99f78,x,(u+v)/2-.55,side*15,w+.35,1.3,30.5);
          panel.rotation.z=Math.atan2(v-u,w);
          panel.rotation.x=side*.084;
          beam(0xccc8b5,x,(u+v)*.25+1.8,side*28,w+.12,Math.max(.4,(u+v)/2-6),.65);
        }
      }
      combine(deck);
    }else if(plan&&!havana){
      const spans={GulfShed:64,CubaShed:48,PortAdmin:28,FerryHall:68,HabanaHall:48};
      const market=port.region==='jp'&&port.kind==='fishing',yard=/立神沖|崎辺/.test(port.name),bulk=port.name==='若浜・バルク';
      if(market)fixtures(apron,'Market',[[0,0,37,1]]);
      else if(yard)fixtures(apron,'Yard',[[0,0,51,.68,Math.PI/2]]);
      else if(bulk)fixtures(apron,'Silos',[[-20,0,67,1.08],[73,0,70,.95]]);
      else for(const [k,x,z,w] of plan.halls)fixtures(apron,k,[[x,0,z,[w/spans[k],1,1]]]);
      if(port.region==='jp'){
        if(port.kind==='ferry')fixtures(apron,'CarRamp',[[width*.395,0,14,.93]]);
        if(port.name.startsWith('小樽'))fixtures(apron,'CanalStore',[[-59,0,77,.93],[-22,0,77,1],[16,0,77,1]]);
        if(market&&width>=100)fixtures(apron,'PortAdmin',[[-width*.335,0,35,.58]]);
        if(/別府|浦河|釧路|三崎|比田勝|佐世保|志布志/.test(port.name)){
          const row=[];
          for(let i=0;i<Math.floor(width/52);i++)row.push([i*52-width/2+29,0,market?53:78,[1,port.name==='別府'?2.3+hash(i)*1.7:.65+hash(i)*.4,.87]]);
          fixtures(apron,'SeasideTown',row);
        }
      }
      fixtures(apron,'FreightTruck',(plan.lorries??[]).map((x,j)=>[x,0,tanker?16:23,1,j%2*Math.PI]));
      fixtures(apron,'PassengerGallery',(plan.walks??[]).map(x=>[x,0,10,small?.55:.88]));
      fixtures(apron,'QuayPalm',(plan.palms??[]).map((x,j)=>[x,0,19,.83+hash(j)*.27,x]));
      const tanks=plan.tanks??[],lng=port.kind==='lng';
      fixtures(apron,lng?'TankLNG':'TankBody',tanks.map(([x,z,r])=>[x,0,z,r/13]));
      fixtures(apron,'TankCrown',tanks.map(([x,z,r])=>[x,18.46*r/13,z,r/13]));
      if(tanker){
        const a=plan.arm;
        const stages=couplings(port).map(p=>p.base);
        fixtures(apron,'TransferStand',stages.map(x=>[x,0,4]));
        const supports=[];
        for(let x=-width/2+10;x<width/2;x+=13)supports.push([x,0,10]);
        for(let z=18;z<=64;z+=9)supports.push([a,0,z,1,Math.PI/2]);
        fixtures(apron,'PipeTrestle',supports);
        for(const n of [-1,0,1]){
          box(0xb4c1c7,0,3.22,10+n*.56,width-13,.45,.45);
          box(0xb4c1c7,a+n*.56,3.76,37,.45,.45,55);
          box(0x98abb4,a+n*.56,1.9,10,.47,3.72,.47,barrel);
        }
      }
    }else if(atlantic&&!havana&&!cien){
      const trucks=small?[[13,0,9,.76]]:industrial?[[-46,0,16],[33,0,16,1,Math.PI],[126,0,16]]:[[-4,0,5,.83]];
      fixtures(apron,'FreightTruck',trucks);
      if(tanker){
        const points=port.kind==='crude'?[-58,58]:[-84,0,84];
        fixtures(apron,'TransferArms',points.map(x=>[x,0,6]));
        for(const y of [1,1.75,2.5])box(0xb0b8bc,0,y,9,276,.41,.41);
        for(let x=-133;x<=133;x+=14)box(0x64717c,x,1.32,9,.56,2.64,.75);
        for(const x of [-29,29]){
          for(const y of [1,1.75,2.5])box(0xadbdc2,x,y,38,.52,.52,58);
          for(let z=11;z<=66;z+=10)box(0x586572,x,1.35,z,.9,2.7,.46);
        }
      }else if(!industrial&&!antilla){
        fixtures(apron,'PassengerGallery',small?[[-15,0,12,.63]]:port.name==='キーウェスト'?[[35,0,10]]:[[-36,0,10],[36,0,10]]);
      }
      if(!industrial&&!antilla){
        const palms=[];
        for(let x=6;x<width-3;x+=10+scheme%6)palms.push([x-width/2,0,21,.7+hash(x+seed)*.41,hash(x)*6]);
        fixtures(apron,'QuayPalm',palms);
      }
      const lane=industrial?13.3:3.12;
      for(let x=5;x<width;x+=8)box(0xebe3cc,x-width/2,.024,lane,4,.043,.15);
    }
    if((plan?.cranes||industrial)&&!tanker&&atlantic&&models.has('QuayGantry')){
      const cranes=plan?.cranes??(port.kind==='container'?[-123,-41,41,123]:{
        'マタンサス':[-93],'ヌエビタス':[-75,58],'シエンフエゴス':[-112,-26],
        'サンティアゴ・デ・クーバ':[-108,-8,97],'ニューオーリンズ':[-134,-24,74]
      }[port.name]||[-103,32]);
      fixtures(apron,'QuayGantry',cranes.map(x=>[x,0,0]));
      for(const z of [4,20])box(0x454e51,0,.04,z,width-.5,.1,.35);
      for(const [i,x] of cranes.entries()){
        for(let j=0;j<18+6*((i+scheme)%3);j++){
          const u=x+(x>width/2-51?-46:14)+j%6*6.3,v=7.1+Math.floor(j/6)%2*2.83;
          box([0x415f73,0xa45242,0x9d9a76,0x3e7680,0xb7bbac][(i*7+j)%5],u,1.32+2.6*Math.floor(j/12),v,6,2.6,2.5);
        }
      }
    }else if(industrial&&!tanker){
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
    if(cien)cienCity({deck:!!plan,apron,box,barrel,ground,shoreBase,fixtures,plot,roofs,hash});
    if(havana){
      // Existing old-town shore only. Never infer structures on the opposite bank.
      const row=[];
      // Model-space centres of the two old-town pier fingers in the cu
      // shoreline. Moving only inland from the nominal layout left a hall
      // in each gap. Also reject any footprint crossing back over water.
      const fingers=[-114,17];
      for(const [i,[k,nominal,z,w]] of (plan?.halls??[]).entries()){
        const x=fingers[i]??nominal;
        if(![-.51,-.25,0,.25,.51].every(u=>[-12,0,12].every(v=>ground(x+u*w,z+v)!=null)))continue;
        const base=shoreBase(x,z,w,22);
        if(base==null)continue;
        fixtures(apron,k,[[x,base+.16,z,[w/48,1,1]]]);
        const walk=shoreBase(x,52,48,11);
        if(walk!=null)row.push([x,walk+.16,52]);
      }
      fixtures(apron,'PassengerGallery',row);
    }
    if(atlantic&&(!port.coastal||Math.abs(port.lat)<28)&&!tanker&&!cien&&port.name!=='ニューオーリンズ'){
      const palms=[];
      for(let i=0;i<80;i++){
        const x=(i-39.5)*11,z=62+hash(seed+i)*4;
        const y=ground(x,z);
        if(y!=null&&(!industrial||Math.abs(x)>108))palms.push([x,y-.25,z,.6+hash(i+seed)*.66,hash(i)*6]);
      }
      fixtures(apron,'QuayPalm',palms);
    }
    if(!plan&&(tanker||canada||industrial)){
      const crowns=[];
      const n=port.gulf?3+scheme%3:tanker?4:canada?2:3;
      const r=port.gulf?(port.kind==='crude'?22:26+scheme%9):tanker?34:canada?6:13;
      for(let j=0;j<n;j++){
        const x=(j-(n-1)/2)*(2*r+3),d=69+r+(port.gulf&&j%2?scheme%19:0);
        const base=shoreBase(x,d,r*2.03,r*2.03);
        if(base==null)continue;
        box(0xc6c9c6,x,base+.7*r,d,2*r,1.4*r,2*r,barrel);
        box(0xf2efe1,x,base+1.4*r,d,2*r+.4,.52,2*r+.4,barrel);
        box(0x616b6e,x,base+.21*r,d,2*r+.2,.5,2*r+.2,barrel);
        if(port.gulf){
          for(let h=.33;h<1.38;h+=.29)box(0xacb4b5,x,base+h*r,d,2*r+.25,.25,2*r+.25,barrel);
          box(port.kind==='crude'?0x894c44:0x537887,x,base+1.28*r,d,2*r+.29,1.35,2*r+.29,barrel);
        }
        if(atlantic)crowns.push([x,base+1.4*r+.26,d,r/13]);
      }
      fixtures(apron,'TankCrown',crowns);
    }
    if(canada&&Object.hasOwn(runways,port.name)){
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
    const count=cien||yoko?0:port.gulf?60:barges?75:stanley?610:city?760:canada?96:small?165:335;
    const cols=city?39:stanley?47:canada?16:small?21:29;
    const compact=small||stanley||barges;
    for(let i=0;i<count;i++){

      if(port.gulf){
        const x=(i%10-4.5)*95+hash(seed+i)*22,z=206+Math.floor(i/10)*86+hash(i+seed)*21;
        const w=34+hash(i+seed*2)*37,d=18+hash(i+seed*3)*22;
        const base=shoreBase(x,z,w,d);if(base==null)continue;
        if((i+scheme)%5===1){
          for(const s of [-1,1]){
            const h=24+hash(seed+i+s)*32;
            box(0x819099,x+s*7,base+h*.5,z,6,h,6,barrel);
            for(let j=1;j<6;j++)box(0xd1d6d1,x+s*7,base+j*h/6,z,7,.68,7,barrel);
            box(0x854e3d,x+s*7,base+h-1,z,6.14,2.5,6.14,barrel);
          }
        }else if(i%3)plot(i%2?'SpanHall':'WarehouseGable',x,z,w,d,7+hash(i+seed)*15,roofs[1+i%5],base);
        continue;
      }
      const row=Math.floor(i/cols),col=i%cols;
      if(hash(i+seed)<(canada?.25:.08)||col%11===10)continue;
      const j=i+seed,step=compact?29:42;
      const x=(col-(cols-1)/2)*step+hash(j)*6+Math.sin(row*.32+seed)*8;
      const z=(plan?Math.max(114,plan.depth+22):barges?470:tanker?158:industrial||canada?113:84)+row*(compact?28:37)
        +Math.floor(row/5)*13+hash(j*13)*4;
      if(barges&&Math.abs(x-151)<30)continue;
      const hi=city&&!havana&&row>1&&hash(j*6)>.74;
      const residential=compact||town&&row>2;
      const kind=hi?'PortTower':cuba&&!us?'HabanaCasa':residential?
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
    let coaster,warp;
    if(!barges&&!havana&&!antilla&&!industrial&&tools.makeBoat&&(canada||town||small)){
      const length=small?17:26,beam=length*.24,x=width*.29;
      coaster=tools.makeBoat('fishing',length,beam);
      coaster.children[0].material=tools.paint;
      coaster.rotation.y=-Math.PI/2;
      coaster.position.set(x,-apron.position.y,-beam*.5-1.4);
      apron.add(coaster);
      const ends=[-1,1].map(side=>[x+side*.64*length,0,.72,.65]);
      fixtures(apron,'ShorePost',ends);
      // Two synthetic lines with a small catenary approximation. The bow and
      // stern ends move with the vessel; the land ends share the post sockets.
      if(models.has('BerthWarp')){
        const lines=new T.InstancedMesh(models.get('BerthWarp'),tools.paint,16);
        lines.name='Coaster warps';lines.frustumCulled=false;art.add(lines);apron.add(lines);
        const pose=new T.Object3D(),Y=new T.Vector3(0,1,0),vec=new T.Vector3();
        const p=Y.clone(),q=Y.clone(),a=Y.clone(),b=Y.clone();
        warp=()=>{
          let index=0;
          for(const [j,side] of [-1,1].entries()){
            p.set(beam*.5-1,apron.position.y-.66,-side*.4*length).applyQuaternion(coaster.quaternion).add(coaster.position);
            q.set(ends[j][0],.26,.72);a.copy(p);
            for(let k=1;k<=8;k++){
              const u=k/8;
              b.lerpVectors(p,q,u);b.y-=.65*u*(1-u);
              pose.position.lerpVectors(a,b,.5);vec.subVectors(b,a);
              pose.scale.set(.04,vec.length()+.002,.04);
              pose.quaternion.setFromUnitVectors(Y,vec.normalize());pose.updateMatrix();
              lines.setMatrixAt(index++,pose.matrix);a.copy(b);
            }
          }
          lines.instanceMatrix.needsUpdate=true;
        };
      }
    }
    const working=plan&&(tanker||port.coastal);
    return {root,location:shore,plow,coaster,warp,crew:working?docksideHandlers(T,tools,apron):null,
      rig:working?rig(T,apron,port,models,tools.paint,art):null};
  }
  function remove(record){
    record.castle?.dispose();
    record.plow?.dispose();
    record.crew?.dispose();
    if(record.coaster)tools.fleet.apply(record.coaster,Infinity);
    record.root.traverse(o=>{
      if(art.delete(o))o.dispose();
      if(o.isLine){o.geometry.dispose();o.material.dispose();}
    });
    record.root.removeFromParent();
  }
  const localSites=[
    ['RedSpan',139.6263,35.135,1.39],['BronzeSpan',144.3857,42.9815,.95],
    ['BlueSpan',129.7491,33.0556,.15],['BlueSpan',129.7496,33.0549,.15],
    ['CanalStore',140.9996,43.1991,.91],['CanalStore',140.9993,43.1994,.91],
    ['CanalStore',140.999,43.1997,.91],['CanalStore',140.9987,43.2000,.91],
  ].map(([model,lon,lat,yaw])=>({model,lon,lat,yaw,region:'jp'}));
  const sites=[...ports.filter(p=>p.kind!=='anchor'&&!(p.coastal&&p.kind==='barge')),...marks,...localSites];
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
      if((s.id==='me'||s.id==='me-japan')&&s.start===0&&['vlcc','vlccBlack'].includes(s.ship.id)&&!s.dock&&p.key==='me-ラス・タヌラ')continue;
      let a=active.get(p);
      const distance=offset(s,p).d;
      if(distance>17000){
        if(a){remove(a);active.delete(p);}
        continue;
      }
      // Refit foundations as finer terrain meshes replace the far relief.
      // Markers use the same terrain height, with floating marks at sea level.
      const marker=!!p.model||marks.includes(p)||p===headland;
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
        a.warp?.();
      }
      a.plow?.update(time,s.snow);
      // A marker may have no berth key, as may a boat in open water.
      const docking=p.key!=null&&s.dock?.key===p.key&&s.dock.phase!=='transit'?s:null;
      a.rig?.(docking,a.crew?.update(docking,time));
    }
  }
  return {draw,dispose(){
    active.forEach(remove);barrel.dispose();cube.dispose();
    models.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());kit.dispose();
  }};
}
