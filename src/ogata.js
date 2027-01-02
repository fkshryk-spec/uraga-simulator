// Ogata harbour. Local X is east along the apron, Z is toward the sea.
// See OGATA.md for published schedules and the assumptions in the holiday scene.
import {ogataCentre,ogataAxis as axis} from './ogata-frame.js';
export {ogataCentre};
const tau=Math.PI*2;
const arrival=13*3600+5*60;
const clamp=x=>Math.max(0,Math.min(1,x));
export function ogataActivity(epoch,time=0){
  const date=new Date(epoch+1000*(time+32400));
  const m=date.getUTCMonth()+1,d=date.getUTCDate();
  const seconds=date.getUTCHours()*3600+date.getUTCMinutes()*60+date.getUTCSeconds()+date.getUTCMilliseconds()/1000;
  const holiday=m===12&&d===31,season=m===11&&d>=24||m===12||m<=2;
  const run=seconds-arrival;
  const stop=[[395,405],[485,570],[785,880],[985,1035],[1115,1125]]
    .find(([a,b])=>a*60<=seconds&&b*60>seconds&&!(a===395&&m===1&&d<=3));
  const age=stop?seconds-stop[0]*60:-1,remaining=stop?stop[1]*60-seconds:0;
  const down=stop?clamp(Math.min(age,remaining)/9):0;
  const cars=holiday&&seconds>=43200?Math.min(12,Math.max(0,Math.floor((run-35)/35)+1)):0;
  return {seconds,run,holiday,season,cars,alongside:!!stop,down,age,remaining};
}
function transit(points,t){
  let i=1;
  while(i<points.length-1&&points[i][0]<t)i++;
  const [a,x,z]=points[i-1],[b,u,v]=points[i],k=clamp((t-a)/(b-a));
  return [x+(u-x)*k,z+(v-z)*k,x===u&&z===v?Math.PI:-Math.atan2(v-z,u-x)];
}
const laneway=[[0,64,-15],[6,57,-15],[11,55,-19],[19,55,-38],[22,51,-43.5],[27,41,-43.5],[31,36,-39],[39,36,-20],[43,32,-16],[65,17,-16],[90,17,-16],[94,11,-15],[98,6,-11],[104,-10,-7],[115,-35,-7],[137,-88,-7],[144,-96,-14],[155,-96,-22]];
export function pickupCar(index,run){
  const t=run-35-35*index;
  if(t>155)return null;
  if(t>=0)return transit(laneway,t);
  const slot=Math.floor(index/4),p=index%4,x=64+7*p,z=-15-7*slot;
  if(t<=-20)return [x,z,Math.PI];
  // Crawl to the common entrance while the preceding vehicle leaves.
  return transit([[-20,x,z],[-13,64,z],[-6,64,-15],[0,64,-15]],t);
}
export async function ogata(T,{scene,readPack,decode}){
  const decoded=await decode(OGATA_GLB,readPack),models=new Map();
  decoded.traverse(o=>{if(o.isMesh){models.set(o.name,o.geometry);o.material.dispose();}});
  const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const lamps=paint.clone(),root=new T.Group(),quay=new T.Group(),craft=new T.Group();
  root.name='Ogata';root.visible=false;root.rotation.y=-axis;
  root.add(quay,craft);scene.add(root);
  function add(name,parent=quay,lit=false){
    const mesh=new T.Mesh(models.get(name),lit?lamps:paint);
    mesh.name=name;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  add('Apron');add('Poles');add('Lighting',quay,true);
  add('Floating',root);add('Ferry',craft);add('FerryLights',craft,true);
  const ramp=add('Ramp',craft);ramp.position.set(0,1.92,41.91);
  const batches=new Map(),dummy=new T.Object3D();
  for(const [key,geo] of models){
    if(!/^(Car|Person|Skiff|Box|Stack)/.test(key))continue;
    const o=new T.InstancedMesh(geo,paint,72);
    o.name=key;o.receiveShadow=true;o.frustumCulled=false;o.count=0;root.add(o);batches.set(key,o);
  }
  function instance(key,x,z,h,yaw=0,scale=1){
    const o=batches.get(key);
    if(o.count>=72)throw Error('Ogata batch capacity exceeded');
    dummy.position.set(x,h,z);dummy.rotation.y=yaw;dummy.scale.setScalar(scale);
    dummy.updateMatrix();o.setMatrixAt(o.count++,dummy.matrix);
  }
  const crew=(id,x,z,h,yaw)=>instance('Person'+id,x,z,h,yaw,1.02);
  function draw(s,time=0){
    root.visible=!!s;if(!s)return;
    const center=s.projection(...ogataCentre),ship=s.projection(s.lon,s.lat);
    const range=Math.hypot(ship.x-center.x,ship.z-center.z);
    root.visible=range<6500;if(!root.visible)return;
    root.position.set(center.x,0,center.z);
    const off=s.offset||0,y=3.32-off;
    quay.position.y=-off;
    const a=ogataActivity(s.epoch||0,time),lit=1-clamp(s.day??1);
    root.userData.activity=a;
    paint.emissive.setRGB(.06*lit,.05*lit,.037*lit);
    lamps.emissive.setRGB(1.9*lit,1.41*lit,.71*lit);
    craft.visible=!!s.moored&&a.alongside;
    ramp.rotation.x=-.009+(1-a.down)*1.21;
    for(const o of batches.values())o.count=0;
    // Small local boats kept clear of the harbour entrance.
    for(let i=0;i<15;i++)instance('Skiff'+(i%2),-83+i*4.25,5.3+.29*Math.sin(i),.092*Math.sin(i+time),.04*Math.cos(i),.86+.08*Math.cos(i*.4));
    for(let i=0;i<18;i++)instance('Skiff'+(i%2),42.9,6+i*5.13,.1*Math.sin(i+time),-Math.PI/2+.07*Math.sin(i),.94+.06*Math.cos(i));
    for(let i=0;i<7;i++)instance('Skiff'+(i%2),-100+i*5,86+i*1.49,.09*Math.sin(i+time),-Math.PI*.92,.95);
    if(range<2800){
      const busy=a.holiday&&a.run>=-3600&&a.run<610;
      for(let i=0;i<35;i++)if(i!==5&&(busy||i%3===1))
        instance('Car'+(i%5),-106.74+i*2.53,-29,y+.017,Math.PI*.5);
      if(a.holiday&&a.run>=-3600){
        for(let i=0;i<12;i++){
          const car=pickupCar(i,a.run);if(!car)continue;
          const [x,z,yaw]=car;
          instance('Car'+((i*7+2)%5),x,z,y+(x>53?.19:.065),yaw);
        }
      }
      if(busy){
        for(const [x,z,theta] of [[51,-32,2],[61,-20,1.7],[33,-23,.25],[20,-12,1.75],[5,-6,2.18]])
          crew(0,x,z,y+.19,theta+.43*Math.sin(.79*time));
      }
      if(a.season){
        const stacks=a.holiday?Math.max(3,15-a.cars):3;
        for(let i=0;i<stacks;i++)instance('Stack',9.6+1.7*(i%5),-4.23-Math.floor(i/5)*1.83,y,.02*Math.sin(i));
        const at=a.run-100,index=Math.floor(at/35),dt=at-35*index;
        const passing=busy&&index>=0&&index<12&&dt<25;
        const approach=passing?clamp(Math.min(dt,25-dt)/9):0;
        const xx=14.65+approach*1.34,zz=-9.05-5.55*approach;
        crew(1,xx,zz,y+.037*Math.abs(Math.sin(5*time)),passing&&dt<15?Math.PI/2:-Math.PI/2);
        if(passing&&dt<12)instance('Box',xx,zz-.47,y+1.01);
        for(let i=0;i<2;i++){
          const step=(time+i*3.8)%14,f=clamp(1-Math.abs(step-7)/5.9);
          const x=11.2+i*1.77,z=-9.1-f*3.62;
          crew(1,x,z,y+.037*Math.abs(Math.sin(time*5)),step<7?Math.PI/2:-Math.PI/2);
          if(step<7)instance('Box',x,z-.47,y+1.02);
        }
      }
      if(craft.visible){
        for(let i=0;i<4;i++)instance('Car'+i,1.81*(i%2?1:-1),49+6*Math.floor(i/2),1.94,Math.PI*.5,.96);
        if(a.season)for(let j=0;j<2;j++)instance('Stack',j*1.9-.94,45.2,1.91);
        if(a.age>=9&&a.remaining>12){
          for(let i=0;i<9;i++){
            const elapsed=a.age-9-i*1.8;
            if(elapsed<0||elapsed>47)continue;
            const [x,z,r]=transit([[0,-2,43],[7,-2,34],[17,-1.4,23],[35,-1,0],[47,-11,-9]],elapsed);
            crew(2+i%2,x,z,z>23?1.94:2.53+clamp((23-z)/23)*(.87-off),r);
          }
        }
        for(let i=0;i<2;i++){
          const clock=(time+i*7)%18,z=43+4*Math.cos(clock*tau/18);
          crew(i,2.42,z,1.91,clock<9?Math.PI/2:-Math.PI/2);
          if(clock<9&&a.season)instance('Box',2.42,z-.49,2.92);
        }
      }
    }
    for(const o of batches.values()){o.visible=o.count>0;o.instanceMatrix.needsUpdate=true;}
  }
  return {draw,dispose(){
    scene.remove(root);paint.dispose();lamps.dispose();
    for(const m of models.values())m.dispose();
    for(const o of batches.values())o.dispose();
  }};
}
