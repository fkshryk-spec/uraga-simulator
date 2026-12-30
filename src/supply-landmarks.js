import {landElevation,landMeshHeight,nearestShore,isLand} from './north-land.js';
import {offset,move} from './north-voyage.js';

// Coastal references. The craft are local illustrations, not AIS contacts.
// Select the offshore side of the coast for boats, the land side for stacks.
const flotilla=[
  ['nw','SupplyBarge',[
    [-77.96,72.697],[-94.92,74.69],[-95.88,68.63],[-105.052,69.115],[-115.12,67.84],[-133.03,69.45],
    [-165.42,64.476],[-162.60177,66.903939],[-164.1,67.57],[-160.05,70.65],[-156.8,71.35],[-148.45,70.42],[-143.605098,70.141]
  ]],
  ['ak','SupplyBarge',[[-166.55319,53.900684],[-149.9,61.239],[-152.37,57.777],[-146.36,61.1]]],
  ['me','TimberDhow',[[56.25,26.22],[58.578,23.638],[59.545,22.58],[55.26,25.28],
    [51.566,25.305],[47.92,29.37],[54.019,16.925],[44.987,12.77],[43.18,11.615]]],
  ['me','FlareTower',[[50.18,26.64],[51.59,25.94],[59.42,22.68],[49.71,27.004],[38.108545,24.042899]]]
];
export const supplySites=[
  ...flotilla.flatMap(([region,model,points])=>points.map(([lon,lat],i)=>({region,model,lon,lat,
    ground:model==='FlareTower',coastal:true,yaw:i*1.27+.43}))),
  ...[
    ['TableMassif',18.410,-33.959,-.18],
    ['CapeOld',18.49023,-34.35359,0,true],
    ['CapeNew',18.49719,-34.35706,0,true],
    ['Ravine',-5.7201,-15.9203,.46],
    ['Ravine',-5.7074,-15.9159,.21,false,[.7,.9,1]],
    ['DianaPeak',-5.700261,-15.972597,.47],
    ['Longwood',-5.68305,-15.95004,.77,true],
    ['GardenTomb',-5.69817,-15.95852,.32,true]
  ].map(([model,lon,lat,yaw,ground,scale])=>({region:'af',model,lon,lat,yaw,ground,scale})),
  ...Array.from({length:12},(_,i)=>({region:'af',model:'JamesTown',yaw:2.02,ground:true,
    ...move({lon:-5.7201,lat:-15.9203},(i%2?47:-47)+Math.floor(i/2)*33,110+Math.floor(i/2)*65)}))
];
function anchor(site){
  if(!site.coastal)return site;
  const shore=nearestShore(site.lon,site.lat,11000);
  for(const radius of (site.ground?[380,540,900]:[220,350,580]))for(let i=0;i<12;i++){
    const a=site.yaw+i*Math.PI/6;
    const p=move(site.ground?shore||site:site,radius*Math.cos(a),radius*Math.sin(a));
    if(isLand(p.lon,p.lat)!==site.ground)continue;
    if(!site.ground&&nearestShore(p.lon,p.lat,48))continue;
    return {...site,...p};
  }
  return null;
}
export function supplyLandmarks(T,scene,{runtime,readPack}={}){
  const items=[],models=new Map();
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const luminous=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide});
  let closed=false,region;
  function place(s){
    for(const site of supplySites){
      if(site.region!==s.region)continue;
      const p=anchor(site);
      if(!p)continue;
      const mesh=new T.Mesh(models.get(p.model),paint);
      mesh.name=p.model;
      mesh.receiveShadow=true;
      mesh.rotation.y=p.yaw;
      if(p.scale)mesh.scale.set(...p.scale);
      let flame;
      if(p.model==='FlareTower'){
        flame=new T.Mesh(models.get('GasFlame'),luminous);
        flame.position.y=71;mesh.add(flame);
      }
      scene.add(mesh);
      items.push({mesh,p,flame});
    }
    region=s.region;
  }
  if(runtime&&typeof SUPPLY_GLB!=='undefined')runtime.decode(SUPPLY_GLB,readPack).then(group=>{
    group.traverse(o=>{
      if(!o.isMesh)return;
      o.material.dispose();
      if(closed)o.geometry.dispose();
      else models.set(o.name,o.geometry);
    });
  }).catch(e=>console.warn('Supply harbour detail',e));
  function remove(){
    items.forEach(({mesh})=>scene.remove(mesh));
    items.length=0;
  }
  return {
    draw(s,time){
      if(closed||!models.size)return;
      if(s.region!==region){remove();place(s);}
      for(const {mesh,p,flame} of items){
        const {x,z,d}=offset(s,p);
        mesh.visible=d<(s.region==='af'?29600:12500);
        if(!mesh.visible)continue;
        const y=p.ground?landMeshHeight(p.lon,p.lat)??(isLand(p.lon,p.lat)?landElevation(p.lon,p.lat):0):0;
        mesh.position.set(x,y,z);
        if(flame){
          flame.rotation.z=.37+.14*Math.sin(time*3+p.lon);
          flame.scale.y=1+.14*Math.sin(time*3.75+p.lat);
        }else if(p.coastal){
          mesh.position.y=.097*Math.sin(time*.97+p.lon);
          mesh.rotation.x=.012*Math.sin(time*1.37+p.lat);
        }
      }
    },
    dispose(){
      closed=true;remove();
      for(const geo of models.values())geo.dispose();
      models.clear();
      paint.dispose();luminous.dispose();
    }
  };
}
