import {airLights} from './air-lights.js';
import {flightPositions} from './air-traffic.js';
import {addHaneda} from './haneda.js';
import {project,unproject} from './coordinates.js';

const classes={ // length, span, diameter, swept wing offset, number of engines
  prop:[8.4,11,1.26,.2,1],business:[17,16,2.1,2.6,2],turbo:[27,27,2.8,.8,2],
  narrow:[38,35.8,3.9,6.6,2],wide:[63,62,5.9,12.5,2],quad:[73,78,7,15,4],heli:[13,13,2.35,0,1]
};
const smooth=(a,b,n)=>{const v=Math.max(0,Math.min(1,(n-a)/(b-a)));return v*v*(3-2*v);};
export function attitude(f){
  const fixed=f.type!=='heli',v=Math.max(1,f.speed),h=f.agl??f.y,up=f.climb>0;
  const gear=f.type==='prop'||fixed&&h<(up?95:650)&&f.speed<105;
  return {pitch:Math.atan2(f.climb,v)+(gear&&f.climb<0?.089:fixed&&up?.055:0),
    roll:-Math.atan(Math.max(-.85,Math.min(.85,v*f.turn/9.81))),gear,
    flaps:fixed&&h<(up?450:950)&&f.speed<111};
}
export function aircraftScene(T,scene,canvas){
  const models=new Map(),ramp=new T.Group(),fleets=new Map(),hits=[];
  const scratch=new T.Vector3();
  let airport,projection;
  scene.add(ramp);
  const basic=(color,alpha)=>new T.MeshBasicMaterial({color,transparent:true,opacity:alpha,depthWrite:false,side:T.DoubleSide});
  const grey=0xd6e4ec,navy=0x1b4559,white=0xf3f5f0;
  function template(type){
    const [L,B,D,sweep,n]=classes[type];
    const mesh=new T.Group();
    const body=(name,geo,color,x,y,z)=>{
      const m=new T.Mesh(geo,new T.MeshLambertMaterial({color,side:T.DoubleSide}));
      m.name=name;m.position.set(x,y,z);mesh.add(m);return m;
    };
    const fuselage=(name,r1,r2,z1,z2,color,x=0,y=0)=>{
      const m=body(name,new T.CylinderGeometry(r1,r2,z2-z1,12),color,x,y,(z1+z2)/2);
      m.rotation.x=-Math.PI/2;return m;
    };
    const plate=(name,points,color)=>{
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));
      g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();return body(name,g,color,0,0,0);
    };
    const helicopter=type==='heli',turboprop=type==='turbo'||type==='prop';
    const profile=helicopter?[[0,.02],[.07,.46],[.28,.50],[.42,.3],[.52,.12],[1,.044]]:
      [[0,.035],[.026,.33],[.063,.45],[.12,.5],[.69,.5],[.78,.43],[.93,.21],[1,.07]];
    for(let j=1;j<profile.length;j++){
      const [a,u]=profile[j-1],[b,v]=profile[j];
      fuselage('shell',D*u,D*v,L*(a-.5),L*(b-.5),j===1?navy:white);
    }
    // Cabin and cockpit glazing share one draw call. Bind every vertex to
    // the 12-sided shell, including the taper of the cockpit and aft cabin.
    const glass=[],indices=[];
    function pane(side,start,end,low,high){
      const index=glass.length/3;
      for(const [t,a] of [[start,low],[end,low],[end,high],[start,high]]){
        const i=profile.findIndex(([f])=>f>=t),[f1,r1]=profile[i-1],[f2,r2]=profile[i];
        const r=(r1+(r2-r1)*(t-f1)/(f2-f1))*D;
        const d=(r*Math.cos(Math.PI/12)/Math.cos(a%(Math.PI/6)-Math.PI/12))+.009;
        glass.push(side*d*Math.cos(a),d*Math.sin(a),L*(t-.5));
      }
      indices.push(index,index+1,index+2,index,index+2,index+3);
    }
    for(const side of [-1,1]){
      for(let j=0;j<3;j++)pane(side,.014+j*.018,.031+j*.018,.085,.52);
      if(helicopter){pane(side,.072,.221,-.24,.53);continue;}
      const count=type==='prop'?2:Math.floor(.63*L/(type==='business'?1.2:.74));
      for(let i=0;i<count;i++){
        const t=.14+i*.63/count;
        pane(side,t,t+.30/count,.06,.06+Math.min(.4,.72/D));
      }
    }
    const panes=new T.BufferGeometry();
    panes.setAttribute('position',new T.Float32BufferAttribute(glass,3));panes.setIndex(indices);
    mesh.add(new T.Mesh(panes,new T.MeshBasicMaterial({color:0x193444,side:T.DoubleSide})));
    const gear=new T.Group();gear.name='gear';mesh.add(gear);
    for(const x of [-D*.62,D*.62,0]){
      const height=type==='turbo'?2:type==='wide'?4.6:.78*D;
      const r=height*(x?.16:.116),len=height-r-D*.18;
      const part=new T.Mesh(new T.CylinderGeometry(.035*D,.04*D,len,6),new T.MeshLambertMaterial({color:0x748090}));
      part.position.set(x,-D*.18-len*.5,x?L*.06:-L*.33);gear.add(part);
      const tire=new T.Mesh(new T.CylinderGeometry(r,r,.18*D,10),new T.MeshLambertMaterial({color:0x222936}));
      tire.rotation.z=Math.PI/2;tire.position.copy(part.position);tire.position.y=r-height;gear.add(tire);
    }
    const rotor=(x,y,z,r,tail=false)=>{
      const disc=new T.Mesh(new T.CircleGeometry(r,20),basic(0x365269,.21));
      disc.position.set(x,y,z);if(tail)disc.rotation.y=Math.PI/2;else if(helicopter)disc.rotation.x=-Math.PI/2;
      mesh.add(disc);
    };
    if(helicopter){
      rotor(0,D*.8,-.19*L,B*.5);rotor(-.14,0,.46*L,D*.51,true);
      body('mast',new T.CylinderGeometry(.07,.12,D*.66,6),navy,0,D*.58,-L*.19);
    }else for(const s of [-1,1]){
      const tip=B*.5*s,up=D*.27,z=-L*.095,wing=type==='prop'||type==='turbo'?D*.33:-D*.2;
      plate('wing',[[0,wing,z],[tip,up,z+sweep],[tip,up,z+sweep+.038*L],[0,wing,L*.106]],grey);
      const edge=sweep+z+.038*L-.106*L;
      const axis=new T.Vector3(s*B*.5,up-wing,edge);
      const flap=body('flap'+s,new T.BoxGeometry(axis.length()*.42,.03*D,L*.03).translate(0,0,L*.014),
        0x92acc1,s*B*.172,wing+(up-wing)*.344,.106*L+edge*.344);
      flap.quaternion.setFromUnitVectors(new T.Vector3(s,0,0),axis.normalize());
      plate('tail',[[0,0,.32*L],[.2*B*s,.08*D,.42*L],[.2*B*s,.08*D,.461*L],[0,0,.445*L]],grey);
      for(let j=0;j<Math.floor(n/2);j++){
        const x=s*B*(.157+j*.145),y=wing+(up-wing)*Math.abs(x/tip)-.195*D,a=-.155*L+sweep*(.17+.25*j);
        fuselage('engine',D*.215,D*.16,a,a+L*.13,navy,x,y);
        fuselage('fan',D*.17,D*.135,a-.01,a+L*.13+.01,0x192430,x,y);
        if(turboprop)rotor(x,y,a-.2,D*.64);
      }
      if(type==='prop'&&s===1)rotor(0,0,-L*.51,D*.8);
    }
    plate('fin',[[0,0,.25*L],[0,D*1.97,.415*L],[0,D*1.97,.47*L],[0,0,.474*L]],0x168393);
    models.set(type,mesh);return mesh;
  }
  function group(type){
    const obj=new T.Group(),m=(models.get(type)??template(type)).clone(),[L,B,D,sweep]=classes[type];
    // Templates share geometry. Each pooled airframe needs independent
    // opacity so low visibility can dim its silhouette before culling it.
    const surfaces=[];
    m.traverse(o=>{
      if(!o.material)return;
      const mat=o.material=o.material.clone();
      surfaces.push([mat,mat.opacity,mat.transparent]);
    });
    obj.add(m);
    const tip=type==='heli'?[D*.5,0,-L*.2]:[B*.5,.27*D,sweep-.076*L], [tx,ty,tz]=tip;
    const nav=airLights(T,obj,[tx+.04,ty,tz],[0,0,.50*L+.04]);
    const lamps=[
      [0,.55*D,0,0xff3523],[0,-.55*D,0,0xff3523],[-.98*tx,ty,tz,0xffffff],[.98*tx,ty,tz,0xffffff]];
    const lights=lamps.map(([x,y,z,c])=>{
      const p=new T.Points(new T.BufferGeometry().setFromPoints([new T.Vector3()]),new T.PointsMaterial({
        color:c,sizeAttenuation:false,size:3,transparent:true,toneMapped:false,fog:false,depthWrite:false}));
      p.position.set(x,y,z);obj.add(p);return p;
    });
    const plume=new T.Mesh(new T.PlaneGeometry(1,1),basic(0xe1efff,0));
    plume.rotation.x=-Math.PI/2;obj.add(plume);scene.add(obj);
    const flaps=[m.getObjectByName('flap-1'),m.getObjectByName('flap1')].filter(Boolean)
      .map(flap=>({flap,hinge:flap.quaternion.clone()}));
    // Landing gear, controllable flaps, spinning discs and lamps remain
    // independent of the fixed airframe at both detail levels.
    const fixed=m.children.filter(o=>o.isMesh&&!o.name.startsWith('flap')&&o.geometry.type!=='CircleGeometry');
    return {obj,m,lights,nav,plume,surfaces,gear:m.getObjectByName('gear'),flaps,fixed};
  }
  function airframe(row,type,d,fleet){
    const reach=Math.max(1050,classes[type][1]*64);
    const near=d<reach*(row.detail?.visible?1.16:1);
    const key='air'+type[0].toUpperCase()+type.slice(1);
    const geometry=near&&fleet?.geometryFor?.(key);
    if(geometry&&!row.detail){
      const paint=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      row.surfaces.push([paint,1,false]);
      row.detail=new T.Mesh(geometry,paint);
      row.detail.name=key;row.m.add(row.detail);
    }
    if(!row.detail)return;
    if(geometry)row.detail.geometry=geometry;
    row.detail.visible=!!geometry;
    for(const section of row.fixed)section.visible=!geometry;
  }
  let down;
  canvas.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY];});
  canvas.addEventListener('pointerup',e=>{
    if(!down||Math.hypot(e.clientX-down[0],e.clientY-down[1])>6)return;
    const pick=hits.find(p=>Math.hypot(e.clientX-p.x,e.clientY-p.y)<15);
    const label=document.getElementById('airPick');
    if(!label)return;
    label.hidden=!pick;
    if(pick){label.textContent=pick.text;label.style.left=Math.min(innerWidth-190,pick.x+10)+'px';label.style.top=Math.max(12,pick.y-36)+'px';}
  });
  function draw(sim,camera,day,visibility,plan,fleet){
    for(const pool of fleets.values())for(const row of pool)row.obj.visible=false;
    hits.length=0;ramp.visible=false;
    if(sim.cover||plan||!sim.flights){const label=document.getElementById('airPick');if(label&&!label.hidden)label.hidden=true;return;}
    const pos=unproject(sim.own),local=sim.west?.geography.toLocal??project;
    if(Math.abs(pos.lat-35.55)<.42&&Math.abs(pos.lon-139.78)<.49){
      if(projection!==local){
        ramp.traverse(m=>{m.geometry?.dispose();m.material?.dispose();});ramp.clear();
        projection=local;airport=addHaneda(T,ramp,local);
      }
      ramp.visible=true;airport(day);
    }
    const used={},frames=flightPositions(sim),rect=canvas.getBoundingClientRect();
    for(const [i,f] of frames.entries()){
      if(!classes[f.type]||!Number.isFinite(f.x+f.y+f.z+f.heading))continue;
      const d=camera.position.distanceTo(scratch.set(f.x,f.y,f.z));
      const trans=Math.exp(-1.55*d/Math.max(250,visibility||30000))*(1-smooth(.72,1,d/camera.far));
      scratch.project(camera);
      if(scratch.z>1||scratch.z<0||Math.abs(scratch.x)>1.4||Math.abs(scratch.y)>1.4||trans<.003)continue;
      const index=used[f.type]??0;used[f.type]=index+1;
      if(!fleets.has(f.type))fleets.set(f.type,[]);
      const pool=fleets.get(f.type),row=pool[index]??(pool[index]=group(f.type));
      const {obj,m,lights,gear,plume,flaps}=row,a=attitude(f);
      obj.visible=true;obj.position.set(f.x,f.y,f.z);obj.rotation.set(a.pitch,-f.heading,a.roll,'YXZ');
      gear.visible=a.gear;
      for(const {flap,hinge} of flaps){
        flap.quaternion.copy(hinge);
        if(a.flaps)flap.rotateX(f.climb>0?.20:.49);
      }
      // Retain depth occlusion by the night silhouette for beacon and strobe light.
      const alpha=smooth(.003,.12,trans);
      m.visible=alpha>.001;
      if(m.visible)airframe(row,f.type,d,fleet);
      for(const [mat,base,blend] of row.surfaces){
        const transparent=blend||alpha<.999;
        if(mat.transparent!==transparent){mat.transparent=transparent;mat.needsUpdate=true;}
        mat.opacity=base*alpha;
      }
      const phase=sim.time+.37*i;
      const sector=row.nav.update(camera,day,visibility);
      for(const [j,p] of lights.entries()){
        const flash=j>1?phase%1.24<.085||(phase+.2)%1.24<.065:phase%1.35<.17;
        const face=j<2||!!(sector&(j===2?1:2));
        p.visible=face&&flash&&day<.98;
        p.material.opacity=trans*(1-smooth(.06,.98,day))*Math.min(1.4,1.6/(1+d/39000));
        p.material.size=(j>1?5:3)*Math.min(1.4,.62+6000/(d+1));
      }
      plume.visible=f.y>5500&&day>.1;
      if(plume.visible){
        const length=f.speed*9;
        plume.position.z=length*.5+classes[f.type][0]*.5;
        plume.scale.set(14,length,1);plume.material.opacity=.4*day*trans;
      }
      if(m.visible||row.nav.lamps.some(p=>p.visible)||lights.some(p=>p.visible))hits.push({x:rect.left+(scratch.x+1)*rect.width/2,y:rect.top+(1-scratch.y)*rect.height/2,text:f.code+' · '+Math.round(f.y)+' m · '+Math.round(f.speed*1.94384)+' kt'});
    }
  }
  return draw;
}
