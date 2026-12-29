import * as T from '../vendor/three.module.min.js';
import {portBuilding} from './port-models.js';

// Approximate finishes and equipment. The reference quay line, not the
// approach polyline, sets the quay orientation. All geometry in metres.
const asphalt=[0x7f8888,0x909290,0x848d91,0x8d9292,0x92958c,0x848b8c,0x858f91];
const trailers=[0xe5dfcf,0x55748b,0xebece9,0xa86850,0x588580,0x929eaa];
const charcoal=0x26313b, rubber=0x1d272e, steel=0x71828d, yellow=0xe8ae38;

function surface(source){
  if(!source || typeof document==='undefined')return null;
  const src=source.startsWith('data:') ? source : 'data:image/webp;base64,'+source;
  const t=new T.TextureLoader().load(src);
  t.wrapS=t.wrapT=T.RepeatWrapping;
  t.colorSpace=T.SRGBColorSpace;
  t.anisotropy=4;
  return t;
}

// The frontage has a port-local origin. Avoid writing 500 km offsets to
// Float32 vertex buffers or to an instance matrix for a hand rail.
function frontage(chart,line,approach,normal){
  const [a,b]=line.map(([lon,lat])=>chart.toLocal(lon,lat));
  const x=(b.x+a.x)/2,z=(b.z+a.z)/2;
  const dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz);
  const p=chart.toLocal(...approach[0]);
  const ref=normal || {x:p.x-x,z:p.z-z};
  const side=(dx*ref.z-dz*ref.x)<0 ? -1 : 1;
  const u=side*dx/L,v=side*dz/L;
  return {x,z,L,u,v,seaward:{x:-v,z:u},yaw:Math.atan2(-v,u)};
}

function instances(parent,rows,geometry,material,label){
  if(!rows.length)return;
  const m=new T.InstancedMesh(geometry,material,rows.length);
  const o=new T.Object3D(),color=new T.Color();
  rows.forEach(([x,y,z,w,h,d,c,rx=0,ry=0,rz=0],i)=>{
    o.position.set(x,y,z);o.scale.set(w,h,d);
    o.rotation.set(rx,ry,rz,'YXZ');o.updateMatrix();
    m.setMatrixAt(i,o.matrix);m.setColorAt(i,color.setHex(c));
  });
  m.name=label;m.computeBoundingSphere();
  parent.add(m);
  return m;
}

function lights(parent,dots){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(dots.flat(),3));
  const m=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    uniforms:{brightness:{value:0}},
    vertexShader:'void main(){vec4 v=modelViewMatrix*vec4(position,1.0);gl_Position=projectionMatrix*v;gl_PointSize=clamp(3600./max(1.,-v.z),4.,58.);}',
    fragmentShader:'uniform float brightness;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(1.,.8,.52,brightness*(exp(-5.*d*d)*.59+exp(-80.*d*d)));}'
  });
  const points=new T.Points(geo,m);
  points.name='埠頭作業灯';parent.add(points);
  return points;
}

function quay(port,f,name,seed,ground,concrete,secondary){
  const {x,z,L,u,v}=f;
  const g=new T.Group();
  g.position.set(x-port.x,0,z-port.z);g.rotation.y=f.yaw;g.name=name;
  port.root.add(g);
  const depth=secondary ? 12 : [24,44,19,18,15,19,21][seed];
  const points=[],cubes=[],tubes=[],lamps=[];
  const box=(...args)=>cubes.push(args);
  const post=(x,y,z,r,h,c)=>tubes.push([x,y,z,r,h,r,c]);
  const dockGround=(along,inland)=>ground(x+u*along+v*inland,z+v*along-u*inland);
  // Sample only the frontage; raised inland terrain can slope onto the
  // apron but should not lift an entire wharf to the height of a hillside.
  const h=Math.min(5.2,Math.max(3.25,...[-.43,-.18,.1,.38].map(t=>dockGround(L*t,2)+.18)));
  f.height=h;
  const slab=new T.BoxGeometry(L,h+5,depth);
  const uv=slab.attributes.uv,n=slab.attributes.normal;
  for(let i=0;i<uv.count;i++){
    const w=n.getX(i)?depth:L,dy=n.getY(i)?depth:h+5;
    uv.setXY(i,uv.getX(i)*w/9,uv.getY(i)*dy/9);
  }
  // One solid block. The working area lies behind the water's edge (local -Z).
  const apron=new T.Mesh(slab,new T.MeshLambertMaterial({map:concrete,color:concrete?0xe2e1db:0xafaead}));
  apron.name='係留岸壁';apron.position.set(0,(h-5)/2,-depth/2);g.add(apron);
  box(0,h+.065,-depth/2-1,L-.36,.13,depth-2.16,asphalt[seed]);
  box(0,h-.2,-.34,L-.04,.48,.84,0xd5d2c6);
  box(0,.11,.03,L-.08,1.32,.10,0x546660);
  box(0,.84,.036,L-.22,.19,.081,0x757e74);
  const sections=Math.max(8,Math.round(L/11.5)), span=L/sections;
  for(let j=0;j<sections;j++){
    const a=(j+.5)*span-L/2;
    box(a,h+.054,-1.62,span-.1,.094,.17,yellow);
    box(a,h+.183,-6.3,span*.48,.085,.14,0xe0e0d8);
    if(j>0)box(a-span/2,(h+.52)/2,.025,.12,h-1.37,.088,0x707978);
  }
  for(const sign of [-1,1]){
    const end=sign*(L/2-1);
    for(let i=0;i<6;i++)box(end-sign*i*.86,h-.18,.13,.86,.38,.12,i%2?charcoal:yellow);
    box(end,h+.38,-1.45,.16,.7,.16,steel);
    lamps.push([end,h+.78,-1.45,.38,.24,.37,0xffca6b]);
  }
  // Fender faces sit about 0.65 m proud of the wall. The bollards are
  // visual fittings only. They do not define a second collision plane.
  const count=Math.max(4,Math.round((L-10)/(secondary?21:16)));
  for(let j=0;j<=count;j++){
    const a=(j/count-.5)*(L-10);
    const fH=Math.min(3.6,h-.16);
    const y=h-.52-fH/2;
    box(a,y,.18,1.26,fH-.25,.37,charcoal);
    box(a,y,.44,1.89,fH,.26,rubber);
    for(let r=-1;r<=1;r++)box(a+r*.51,y,.59,.40,fH-.23,.11,0x35454c);
    for(const s of [-1,1]){
      box(a+s*.76,y,.59,.064,fH-.12,.09,steel);
      box(a+s*.83,h-.78,.27,.079,.89,.085,steel,.58,0,s*.42);
      for(const dy of [-1,1])box(a+s*.77,y+dy*(fH/2-.26),.661,.11,.11,.074,0xc8c8bf);
    }
    if(j%2===seed%2||j===count||j===0){
      const paint=(j+seed)%3===0?yellow:charcoal;
      box(a,h+.093,-.89,1.15,.186,.86,charcoal);
      for(const s of [-1,1]){
        post(a+s*.284,h+.388,-.89,.17,.50,paint);
        post(a+s*.302,h+.656,-.89,.23,.113,paint);
      }
    }
    if(j%5===2 && j<count){
      const xa=a+(L-10)/count*.5;
      for(const s of [-1,1]){
        post(xa+s*.33,h*.5,.232,.055,h+1.63,yellow);
        box(xa+s*.33,h+.797,-.05,.09,.09,.69,yellow);
      }
      for(let step=-.48;step<h+.57;step+=.38)box(xa,step,.22,.69,.056,.086,yellow);
    }
  }
  const poles=Math.max(2,Math.round(L/(secondary?53:41)));
  for(let j=0;j<poles;j++){
    const a=(j+.5)*L/poles-L/2;
    const base=-depth+1.55,rise=secondary?10.7:11.85+(seed%3);
    box(a,h+.55,base,.74,1.08,.74,0xbfbfb3);
    post(a,h+rise*.5,base,.146,rise,0xbac5c6);
    box(a,h+rise,base+1.32,.23,.24,2.95,steel);
    box(a,h+rise-.11,base+2.61,1.73,.27,.87,0x696f72);
    lamps.push([a,h+rise-.313,base+2.62,1.53,.18,.81,0xffe5b7]);
    points.push([a,h+rise-.545,base+2.69]);
  }
  // Cargo trailers are parked on the estimated apron, leaving the
  // central loading area and the edge free for the ferry.
  const loads=secondary?0:[4,6,3,2,1,4,4][seed];
  for(let j=0;j<loads;j++){
    const a=(j%2?1:-1)*(L*.5-14-15*Math.floor(j/2)),w=11.6;
    const d=-depth+6.15,base=h+.13;
    if(dockGround(a,-d)>h+.4)continue;
    const c=trailers[(seed*7+3*j+Math.floor(j/2))%trailers.length];
    box(a,base+1.07,d,w,.27,2.5,charcoal);
    box(a,base+2.48,d,w,2.56,2.47,c);
    box(a,base+3.79,d,w,.12,2.52,0xe5e7dd);
    for(let k=0;k<8;k++)box(a+(k-3.5)*1.42,base+2.48,d+1.257,.07,2.5,.085,0xa1adb0);
    for(const side of [-1,1])for(const offset of [-4.5,-3.31,4.5]){
      tubes.push([a+offset,base+.537,d+side*.96,.537,.45,.537,rubber,Math.PI/2]);
      tubes.push([a+offset,base+.537,d+side*1.182,.235,.1,.235,steel,Math.PI/2]);
    }
  }
  const steelwork=new T.MeshLambertMaterial();
  instances(g,cubes,new T.BoxGeometry(),steelwork,'防舷材・昇降はしご・荷役設備');
  instances(g,tubes,new T.CylinderGeometry(1,1,1,10),steelwork,'係船柱・照明柱・車輪');
  const bulbs=new T.MeshBasicMaterial();
  instances(g,lamps,new T.BoxGeometry(),bulbs,'埠頭照明器具');
  port.lighting.push({bulbs,glow:lights(g,points)});
}

function architecture(port,chart,item,seed,ground,concrete){
  const pos=chart.toLocal(...item.pos);
  const building=new T.Group();
  const {type}=item;
  // For the harbour crane the long measured axis follows the boom.
  // In the model the boom points out of the front (+Z), not along X.
  const w=type==='crane' ? item.depth : item.width;
  const d=type==='crane' ? item.width : item.depth;
  const nearest=port.fronts.reduce((best,f)=>
    Math.hypot(pos.x-f.x,pos.z-f.z)<Math.hypot(pos.x-best.x,pos.z-best.z) ? f : best);
  // The long facade is mapped as a bearing clockwise from north.
  // A half turn keeps that axis while making the entrance face the water.
  const a=(90-(item.angle??0))*Math.PI/180;
  const face=Math.sin(a)*nearest.seaward.x+Math.cos(a)*nearest.seaward.z;
  const yaw=type==='crane'?Math.PI-(item.angle??0)*Math.PI/180:a+(face<0?Math.PI:0);
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  const at=(dx,dz)=>ground(pos.x+dx*cos+dz*sin,pos.z-dx*sin+dz*cos);
  const terrain=[at(0,0),at(w*.4,0),at(-w*.4,0),at(0,d*.42),at(0,-d*.42)].sort((a,b)=>a-b);
  const base=Math.max(2.14,terrain[2]+.05);
  const h=item.height||({terminal:[14,12.1,9.3,10.6,7.3,12,13.4][seed],
    tank:Math.min(20,w*.79),warehouse:Math.min(14,5.2+d*.142),crane:42})[type];
  building.name=(port.data.name??'')+' '+({terminal:'旅客ターミナル',tank:'タンク',warehouse:'倉庫',crane:'クレーン'})[type];
  building.position.set(pos.x-port.x,base,pos.z-port.z);
  building.rotation.y=yaw;
  port.root.add(building);
  portBuilding(building,{...item,width:w,depth:d,height:h},seed,concrete);
  // Recess the foundations into the local mesh so a sampled embankment
  // cannot leave one end of a long warehouse suspended above the quay.
  const skirt=Math.max(1,base-terrain[0]+.6);
  const plinth=new T.Mesh(type==='tank'?new T.CylinderGeometry(w*.46,w*.46,skirt,20):
      new T.BoxGeometry(w-.57,skirt,d-.56),new T.MeshLambertMaterial({color:0x909690}));
  plinth.position.y=-skirt/2-.003;building.add(plinth);
  if(type==='terminal'){
    const rows=[], edge=d*.5-Math.min(4.8,d*.17);
    const count=Math.max(4,Math.round((w-2)/3.25));
    const pitch=(w-2.35)/count;
    const top=h*[.80,.84,.83,.83,.73,.84,.80][seed], floors=top>7?2:1,floor=top/floors;
    for(let j=0;j<count;j++){
      const x=pitch*(j+.5-count/2);
      if(floors===2 && (j+seed)%4!==1)
        rows.push([x,floor*1.445,edge+.143,pitch-.19,floor*.42,.05,j%2?0xf6dba4:0xe9edd9]);
      if(Math.abs(x)>Math.min(5,.17*w)+1.25 && (j+seed)%3)
        rows.push([x,.52+floor*.37,edge+.143,pitch-.19,floor*.42,.05,0xffe0aa]);
    }
    const lit=instances(building,rows,new T.BoxGeometry(),new T.MeshBasicMaterial(),'旅客棟の明かり');
    if(lit)port.windows.push(lit);
  }
}

export function nanseiScenery(parent,chart,ground=chart.ground){
  const concrete=surface(chart.concrete);
  const level=(x,z)=>{
    const m=ground?.(x,z);
    return Number.isFinite(m) ? m : 2.1;
  };
  const ports=chart.stops.map((data,seed)=>{
    const primary=frontage(chart,data.quay,data.approach);
    const others=(data.otherQuays||[]).map(q=>frontage(chart,q.quay,data.approach,primary.seaward));
    const root=new T.Group();root.name=(data.name??data.id)+'・埠頭';
    root.position.set(primary.x,0,primary.z);root.visible=false;parent.add(root);
    return {seed,data,root,x:primary.x,z:primary.z,fronts:[primary,...others],lighting:[],windows:[],walls:new Set()};
  });
  function build(port){
    const {data,root,seed}=port;
    port.fronts.forEach((f,k)=>quay(port,f,k?data.otherQuays[k-1].name:data.name,seed,level,concrete,k>0));
    for(const item of data.buildings||[])architecture(port,chart,item,seed,level,concrete);
    root.traverse(o=>{
      if(o.isMesh)o.layers.enable(12);
      if(o.material?.isMeshLambertMaterial)port.walls.add(o.material);
    });
    port.built=true;
  }
  return {
    update(b,night=0){
      const fade=T.MathUtils.clamp(Number(night)||0,0,1);
      for(const p of ports){
        p.root.visible=Math.hypot(b.x-p.x,b.z-p.z)<11500;
        if(!p.root.visible)continue;
        if(!p.built)build(p);
        if(p.lastNight===fade)continue;
        p.lastNight=fade;
        for(const m of p.walls)m.emissive.setRGB(.012,.017,.023).multiplyScalar(fade);
        for(const {bulbs,glow} of p.lighting){
          bulbs.color.setScalar(.43+.57*fade);
          glow.visible=fade>.04;glow.material.uniforms.brightness.value=fade;
        }
        for(const win of p.windows){
          win.visible=fade>.16;win.material.color.setScalar(.22+.78*fade);
        }
      }
    },
    dispose(){
      const materials=new Set();
      for(const {root} of ports){
        root.removeFromParent();
        root.traverse(o=>{
          o.geometry?.userData?.silhouette?.dispose();
          o.geometry?.dispose();if(o.material)materials.add(o.material);
          if(o.isInstancedMesh)o.dispose();
        });
      }
      materials.forEach(m=>m.dispose());
      concrete?.dispose();
      ports.length=0;
    }
  };
}
