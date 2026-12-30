// Hull dimensions and section count from the public design outline.
// Air draft, trim law and force-to-speed response are simulation estimates.
export const windLNG={id:'windlng',name:'硬翼帆2基搭載LNG運搬船',length:294.9,beam:46.4,draft:11.9,speed:19.5,model:'lng'};
const rad=Math.PI/180,kt=1852/3600,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const wrap=x=>((x+180)%360+360)%360-180;
const gap=(p,lat,lon)=>Math.hypot(p.lat-lat,wrap(p.lon-lon)*Math.cos(lat*rad))*111195;

// Design references and channel approximation in WIND-LNG.md.
// Never extrapolate a reference bridge height to other crossings.
export function sailZone(s,ports){
  if(s.id==='sa-neo'){
    const [name,limit]=s.lat>9.16?['アトランティック橋',75]:
      s.lat>8.975?['センテニアル橋',80]:['アメリカ橋',61.3];
    return {reason:'運河内',name,limit};
  }
  if(s.id==='af-suez'&&s.lat>29.7&&s.lat<31.6&&s.lon>32&&s.lon<33)
    return {reason:'運河内',name:'スエズ運河平和橋',limit:70};
  if(s.id==='uk-thames'&&s.lon<.41)return {reason:'橋梁区間'};
  if(s.region==='cn'&&gap(s,22.29,113.76)<15500)return {reason:'橋梁区間'};
  if(s.dock||ports.some(p=>p.region===s.region&&!/水道|海峡|航路|大西洋|インド洋|岬|沖$|岬角|方面/.test(p.name)&&
    Math.abs(p.lat-s.lat)<.03&&gap(s,p.lat,p.lon)<3000))return {reason:'港内'};
  return {};
}
export function wingStep(s,w,dt,ports){
  const a=s.wing??={armed:true,angle:0,extent:0,leeway:0};
  const z=sailZone(s,ports);
  const relative=wrap(w.windDir-s.heading)*rad;
  const ahead=s.speed*kt+w.windMS*Math.cos(relative);
  const cross=w.windMS*Math.sin(relative);
  const aws=Math.hypot(ahead,cross);
  const from=Math.atan2(cross,ahead)/rad,side=from<0?-1:1,beta=Math.abs(from);
  const reason=z.reason||(w.windMS>=21?'強風':'');
  const open=!reason&&a.armed;
  const target=open?clamp((21-w.windMS)/7,.3,1):0;
  const trim=clamp(17-.28*aws,10,16);
  const orientation=open?side*clamp(beta-trim,0,90):0;
  const rate=dt*(target>a.extent?1/95:1/65);
  a.extent+=clamp(target-a.extent,-rate,rate);
  a.angle+=clamp(wrap(orientation-a.angle),-dt*3,dt*3);
  const area=2*49*15*a.extent*.92;
  const q=.5*1.225*aws*aws*area/1000; // kN
  const attack=(from-a.angle)*rad;
  const lift=clamp(2.3*Math.sin(2*attack),-1.12,1.12);
  const drag=.065+1.06*Math.sin(attack)**2;
  const fy=-q*(lift*Math.cos(from*rad)+drag*Math.sin(from*rad));
  a.thrust=q*(lift*Math.sin(from*rad)-drag*Math.cos(from*rad));
  a.leeway+=(clamp(fy*.00094,-.35,.35)-a.leeway)*(1-Math.exp(-dt/24));
  a.assist=clamp(a.thrust*.005,-.9,1.9);
  a.air=Math.max(55,41.44+31.56*a.extent);
  a.status=reason?reason+(a.extent>.001?'・自動格納中':'・格納'):
    !a.armed?(a.extent>.001?'格納中':'格納'):a.extent+.001<target?'展開中':target<.999?'縮帆':'展開';
  a.reason=reason;a.limit=z.limit;a.bridge=z.name;a.wind=aws;
  return a;
}
export function wingReadout(s){
  const a=s.wing;
  if(!a)return '';
  const side=a.leeway<0?'左':'右';
  const overhead=a.limit?a.bridge+' 桁下 '+a.limit+' m'+(a.air>=a.limit?'・高さ超過':''):'橋梁制限 未確認';
  return '硬翼帆×2 '+a.status+' '+Math.round(a.extent*100)+'% / '+Math.round(a.angle)+'°　'+
    '帆力 '+Math.round(a.thrust)+' kN・'+side+'流れ '+Math.abs(a.leeway/kt).toFixed(2)+' kt'+(s.pilot?'（自動補正）':'')+
    '\n水面上 '+a.air.toFixed(1)+' m・'+overhead+' ／ 推定・実航海不可';
}

// Generic membrane carrier and nested, independently articulated GLB wing sections.
export function windRig(T,runtime,readPack,pack,closed){
  let rig,model,failed=false;
  const dispose=()=>model?.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();}});
  runtime.decode(pack,readPack).then(root=>{
    model=root;
    if(closed()){dispose();return;}
    const wings=[];
    const hull=root.getObjectByName('MembraneHull');
    if(!hull)throw new Error('Membrane hull missing');
    const stage=[0,1,2].map(i=>root.getObjectByName('Wing'+i));
    if(stage.some(x=>!x))throw new Error('Wing section missing');
    root.traverse(o=>{if(o.isMesh){
      o.material.dispose();
      o.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      o.castShadow=true;o.receiveShadow=true;
    }});
    for(const z of [-75,36]){
      const wing=new T.Group();wing.position.set(0,24,z);
      for(const part of stage)wing.add(z<0?part.clone():part);
      root.add(wing);wings.push(wing);
    }
    rig=wings;
  }).catch(e=>{failed=true;console.warn('Wind assist model unavailable',e);});
  function draw(self,s){
    s.wingModel=failed?'failed':rig?'ready':'loading';
    if(!rig)return;
    if(!model.parent){self.children[0].visible=false;self.add(model);}
    const {angle=0,extent=0}=s.wing??{};
    for(const wing of rig){
      wing.rotation.y=-angle*Math.PI/180;
      wing.children[1].position.y=.22+15.78*extent;
      wing.children[2].position.y=.44+31.56*extent;
    }
  }
  draw.dispose=dispose;
  return draw;
}
