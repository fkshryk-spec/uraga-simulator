import {portForm} from './pier-parts.js';
import {landElevation,landMeshHeight,nearestShore,isLand} from './north-land.js';
import {offset,move,rad} from './north-voyage.js';

// Mean spring range references, not daily predictions. The time and phase
// of the illustrative rise/fall must never enter the depth or squat model.
const references=[
  ['エイボンマウス',51.51,-2.72,12.2,68000],
  ['リバプール',53.42,-3.02,8,57000],
  ['ロンドン',51.505,-.075,6.6,22000],
  ['ティルベリー',51.45,.36,5.9,21500],
  ['シアネス',51.45,.75,5.2,26000],
  ['サウサンプトン湾',50.87,-1.37,4,29500],
  ['ハンバー',53.63,-.10,5.7,39000]
];
export function britishTide(s){
  let station,best=Infinity;
  for(const [name,lat,lon,range,limit] of references){
    const {d}=offset(s,{lon,lat});
    if(d<limit&&d<best){station={name,range};best=d;}
  }
  if(!station)return '潮汐 未確認';
  const phase=Number.isFinite(s.epoch)?Math.sin(s.epoch*Math.PI*2/44700000):NaN;
  const change=!Number.isFinite(phase)?'':Math.abs(phase)<.09?'潮位の変わり目':phase>0?'上げ潮':'下げ潮';
  return station.name+' 大潮差約'+station.range+'m'+(change?'・模擬'+change:'');
}
// Lat/lon, model height, daymark, flash cycle/number when verified.
// Sector lights intentionally have no omnidirectional white flash.
const lights=[
  ['ビーチーヘッド',50+44.025/60,14.488/60,33,true,20,2],
  ['ダンジネス',50+54.806/60,58.560/60,43,false,10,1],
  ['ニードルズ',50+39.734/60,-1-35.500/60,31,true],
  ['ナッシュポイント',51+24.050/60,-3-33.131/60,37,false],
  ['セントアンズヘッド',51+40.876/60,-5-10.422/60,13,false],
  ['サウススタック',53+18.403/60,-4-41.973/60,28,false,10,1],
  ['ブラックヘッド',54+46.016/60,-5-41.338/60,16,false,3,1],
  ['ベルロック',56+26.065/60,-2-23.230/60,36,false,5,1],
  ['ガードルネス',57+8.339/60,-2-2.916/60,37,false,20,2],
  ['リズモア',56+27.333/60,-5-36.449/60,26,false,10,1],
  ['ニーストポイント',57+25.40/60,-6-47.29/60,19,false,5,1],
  ['ホイ海峡上灯',58+56.137/60,-3-16.400/60,19,false],
  ['サンバラヘッド',59+51.231/60,-1-16.515/60,17,false,30,3]
];
export const britishSites=[
  ...lights.map(([name,lat,lon,h,b,cycle,count])=>({name,lon,lat,model:b?'BandedLight':'CoastLight',scale:[1,h/30,1],cycle,count,ground:true})),
  {name:'ドーバー城',lat:51.1293,lon:1.3216,model:'Keep',yaw:.34,ground:true},
  {name:'デュアート城',lat:56.4561,lon:-5.6548,model:'Keep',scale:[.45,.63,.39],yaw:1,ground:true},
  {name:'タワーブリッジ',lat:51.50555,lon:-.07528,model:'TowerBridge',yaw:110*rad},
  {name:'ハンバー橋',lat:53.7064,lon:-.4500,model:'Suspension',yaw:87*rad},
  {name:'セヴァーン橋',lat:51.6104,lon:-2.6417,model:'Suspension',scale:[.701,.89,.85],yaw:-35*rad},
  {name:'フォース鉄道橋',lat:55.9984,lon:-3.3876,model:'ForthRail',yaw:101*rad},
  {name:'ドーバー白亜の崖',lat:51.1306,lon:1.3405,end:{lat:51.1414,lon:1.3742}},
  {name:'ビーチーヘッド白亜の崖',lat:50.7384,lon:.231,end:{lat:50.7364,lon:.245}},
  {name:'ロンドンアレイ',lat:51.6439,lon:1.5536,wind:true},
  {name:'ウォルニー沖',lat:54.044,lon:-3.522,wind:true}
];

function chalkPanels(site){
  const {x,z,d}=offset(site,site.end);
  const points=[],n=Math.ceil(d/275);
  for(let i=0;i<=n;i++){
    const p=move(site,x*i/n,z*i/n);
    const q=nearestShore(p.lon,p.lat,450);
    points.push(q||p);
  }
  return points.slice(1).flatMap((b,i)=>{
    const a=points[i],ab=offset(a,b);
    if(ab.d<4)return [];
    const p=move(a,ab.x/2,ab.z/2);
    return [{...p,model:'Chalk'+i%3,yaw:Math.atan2(-ab.z,ab.x),
      scale:[(ab.d+9)/308,site.lat<51?1.44:1,.9]}];
  });
}
function turbines(site){
  const items=[];
  for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
    const p=move(site,930*i+269*j,810*j-231*i);
    if(isLand(p.lon,p.lat))continue;
    items.push({...p,model:'WindTower',yaw:.54,rotorPhase:i*1.47+j*2.3});
  }
  return items;
}

// Requires the pack only for the UK. Disposing during the asynchronous
// decode must not attach meshes to the next voyage.
export function britishLandmarks(T,scene,{runtime,readPack}={}){
  let closed=false;
  const models=new Map(),items=[];
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lamp=new T.MeshBasicMaterial({color:0xfff5cc});
  const lens=portForm(T,'Globe',1,1,1);
  function add(p){
    const mesh=new T.Mesh(models.get(p.model),paint);
    mesh.name=p.name||p.model;
    if(p.scale)mesh.scale.set(...p.scale);
    mesh.rotation.y=p.yaw||0;
    mesh.visible=false;
    mesh.receiveShadow=true;
    scene.add(mesh);
    const item={p,mesh};
    if(p.rotorPhase!==undefined){
      item.rotor=new T.Mesh(models.get('WindRotor'),paint);
      item.rotor.position.set(0,91,6);
      mesh.add(item.rotor);
    }
    if(p.cycle){
      item.flash=new T.Mesh(lens,lamp);
      item.flash.position.set(0,27,0);
      mesh.add(item.flash);
    }
    items.push(item);
  }
  if(runtime&&typeof BRITAIN_GLB!=='undefined')runtime.decode(BRITAIN_GLB,readPack).then(group=>{
    group.traverse(o=>{
      if(!o.isMesh)return;
      o.material.dispose();
      if(closed)o.geometry.dispose();
      else models.set(o.name,o.geometry);
    });
    if(closed)return;
    for(const site of britishSites){
      if(site.end)chalkPanels(site).forEach(add);
      else if(site.wind)turbines(site).forEach(add);
      else add(site);
    }
  }).catch(e=>console.warn('UK coastal detail',e));
  return {
    draw(s,time){
      const sec=Number.isFinite(s.epoch)?s.epoch/1000:time;
      for(const {p,mesh,rotor,flash} of items){
        if(Math.abs(s.lon-p.lon)>.57||Math.abs(s.lat-p.lat)>.26){mesh.visible=false;continue;}
        const {x,z,d}=offset(s,p);
        mesh.visible=d<(p.ground?18000:26000);
        if(!mesh.visible)continue;
        const y=p.ground?landMeshHeight(p.lon,p.lat)??(isLand(p.lon,p.lat)?landElevation(p.lon,p.lat):0):0;
        mesh.position.set(x,y,z);
        if(rotor)rotor.rotation.z=sec*.58+p.rotorPhase;
        if(flash){
          const phase=sec%p.cycle;
          flash.visible=phase<p.count*1.5&&phase%1.5<.42;
          flash.scale.setScalar(Math.max(2.25,d*.00095));
        }
      }
    },
    dispose(){
      closed=true;
      for(const {mesh} of items)scene.remove(mesh);
      items.length=0;
      for(const geo of models.values())geo.dispose();
      models.clear();
      lamp.dispose();lens.dispose();paint.dispose();
    }
  };
}
