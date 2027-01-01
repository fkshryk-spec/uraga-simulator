import {dressPoints} from './dress-lamps.js';
import {fabric} from './flag-fabric.js';
import {paintFlag} from './route-flag-paint.js';
import {foreign,historicWarship} from './passage-rules.js';

// Simulation event selected for this voyage. The date does not imply any
// statement about real operations. Automatic mode does not enable lamps.
const toFlags=line=>line.split('-').map(f=>/^\d$/.test(f)?'n'+f:f);
export const foreFlags=toFlags('4-D-C-1-L-E-5-U-X-9-F-S-answer-Y-J-3-R-N-7-W-V-2');
export const aftFlags=toFlags('7-E-I-3-M-L-8-S-R-1-W-V-0-Z-N-answer-C-G-8-K-O-2-F-T-5-U-Z-4-Y-P-0-X-H-D-9');
const civilFore=toFlags('U-1-G-E-4-X-N-9-S-D-2-K-P-3-Y');
const civilAft=toFlags('H-8-W-L-5-F-Z-7-J-R-0-V-M-6-C-I-3-T-B-4-Q');
const options=[
  ['off','切','Off'],
  ['holiday','祝日・記念日（自動）','Japanese observances (auto)'],
  ['welcome','入港歓迎（昼）','Welcome (day)'],
  ['review','観艦式（昼・夜）','Fleet review (day & night)'],
  ['ceremony','国家の大典（昼・夜）','State ceremony (day & night)'],
  ['lights','指定日の電灯艦飾（夜）','Designated illumination (night)']
];

export function dressHoliday(date){
  const m=date.getUTCMonth()+1,d=date.getUTCDate(),y=date.getUTCFullYear();
  if(m===7)return y===2020?d===23:y===2021?d===22:d>=15&&d<=21&&date.getUTCDay()===1;
  return (m===2&&(d===11||d===23))||(m===5&&d===3)||(m===11&&(d===1||d===3));
}
export function dressPhase(mode,ms,day){
  if(!mode||mode==='off'||!Number.isFinite(ms))return 'off';
  const local=new Date(ms+32400000);
  // daylight uses smoothstep(-6°,6°). Apparent sunset is about -0.83°.
  if(day<.397)return ['review','ceremony','lights'].includes(mode)?'lamps':'off';
  if(local.getUTCHours()<8||mode==='lights'||mode==='holiday'&&!dressHoliday(local))return 'off';
  return ['review','ceremony','welcome','holiday'].includes(mode)?'flags':'off';
}
export function mountDressOptions(box,sim,en=false){
  const panel=document.createElement('div'),label=document.createElement('label');
  label.textContent=en?'Full dress · Ship illumination ':'満艦飾・満船飾・電灯艦飾 ';
  const select=document.createElement('select');select.id='dressScene';
  for(const [key,ja,eng] of options)select.add(new Option(en?eng:ja,key));
  select.value=sim.dressScene||'off';
  select.onchange=()=>{sim.dressScene=select.value;};
  const desc=document.createElement('p');
  desc.textContent=en?'Simulated events · 08:00 JST to sunset. Separate civilian signal flags. Lights only after sunset on selected occasions.':'模擬行事です。昼は8時（日本時間）から日没まで。民間船は別配列の満船飾。夜の点灯は指定した行事だけです。';
  const source=document.createElement('a');
  source.href='https://www.mod.go.jp/j/press/shiritai/flag/';
  source.target='_blank';source.rel='noopener noreferrer';
  source.textContent=en?'Japan MOD · Full dress':'防衛省 · 満艦飾の説明と写真';
  label.append(select);panel.append(label,desc,source);box.append(panel);
}

// No foreign or historical warship ever receives a Japanese ensign.
// The visitor fleet is independent from the ordinary ship selector.
export function dressKind(spec,domestic=true,visiting=false){
  if(!spec||spec.cutter||spec.length<8||spec.guardType||spec.model==='servicePatrol'||(!visiting&&historicWarship(spec)))return null;
  if(visiting){
    if(!domestic||spec.id==='visitor07')return null;
    return spec.id==='visitor14'?'support':'navy';
  }
  if(spec.model==='escort'){
    if(!domestic||/^(us|lha257|opv90|destroyer129|destroyer118a|destroyer118b)/.test(spec.appearance??''))return null;
    return 'navy';
  }
  if(spec.naval||spec.model==='naval')return null;
  return 'civil';
}

// Work in each hull's own frame so the two attachment points, the wire
// and the cloth all move together under pitch, roll and heave.
export function measureDress(T,body,spec){
  const length=spec.length, half=length/2, binCount=96;
  if(!(length>0&&spec.beam>0))return null;
  const profile=Array.from({length:binCount},(_,i)=>({
    y:-Infinity,z:(i+.5)*length/binCount-half,r:0,deck:0
  }));
  const v=new T.Vector3(),matrix=new T.Matrix4();
  function sample(mesh,mat){
    const positions=mesh.geometry?.attributes?.position;
    if(!positions)return;
    for(let i=0;i<positions.count;i++){
      v.fromBufferAttribute(positions,i);
      if(mat)v.applyMatrix4(mat);
      if(v.y<0||Math.abs(v.z)>half*1.02)continue;
      const k=Math.min(binCount-1,Math.max(0,Math.floor((v.z+half)*binCount/length)));
      const row=profile[k],r=Math.abs(v.x);
      if(v.y>row.y){row.y=v.y;row.z=v.z;row.x=v.x;}
      if(r>row.r){row.r=r;row.deck=v.y;}
      if(r>=row.r*.94&&v.y<=length*.125)row.deck=Math.max(v.y,row.deck);
    }
  }
  if(body.isMesh)sample(body,null);
  else{
    body.updateWorldMatrix(true,true);
    matrix.copy(body.matrixWorld).invert();
    for(const part of body.children){
      if(!part.visible||part.userData?.lettering||['routeHoist','pilotHoist','fullDress','sternColours'].includes(part.name))continue;
      part.traverseVisible(mesh=>{
        if(mesh.isMesh)sample(mesh,new T.Matrix4().multiplyMatrices(matrix,mesh.matrixWorld));
      });
    }
  }
  const rows=profile.filter(p=>p.y>0);
  if(rows.length<3)return null;
  const crown=rows.reduce((a,b)=>a.y>b.y?a:b);
  // Main support is the actual top vertex. Auxiliary supports use the upper
  // convex profile, so a deckhouse or second mast cannot pierce the line.
  const margin=Math.min(3.6,Math.max(.38,length*.023));
  const main={...crown,top:crown.y+margin,x:crown.x};
  const cable=[],wires=[],masts=[main],flags=[];
  const anchor=p=>[p.x,p.top,p.z];
  const rod=(p,q)=>wires.push(...p,...q);
  const pole=p=>rod([p.x,p.y,p.z],anchor(p));
  pole(main);
  function side(dir){
    const list=rows.filter(r=>dir*(r.z-main.z)>.01).sort((a,b)=>dir*(a.z-b.z));
    if(!list.length)return null;
    const hull=[main];
    for(const row of list){
      const p={...row,x:0,top:row.y+margin};
      while(hull.length>1){
        const a=hull.at(-2),b=hull.at(-1);
        if((b.top-a.top)*Math.abs(p.z-b.z)>(p.top-b.top)*Math.abs(b.z-a.z))break;
        hull.pop();
      }
      hull.push(p);
    }
    const wire=[{p:anchor(main),d:0}];
    for(let k=1;k<hull.length;k++){
      const prev=hull[k-1],next=hull[k],a=anchor(prev),b=anchor(next);
      pole(next);
      if(k<hull.length-1&&next.y>main.y*.57&&Math.abs(next.z-main.z)>.115*length&&
        masts.every(m=>Math.abs(m.z-next.z)>.1*length)&&masts.length<4)masts.push(next);
      const span=Math.hypot(...a.map((c,j)=>b[j]-c));
      const sag=Math.min(margin*.18,span*.013);
      const n=Math.max(2,Math.ceil(span/1.3));
      for(let j=1;j<=n;j++){
        const t=j/n,p=a.map((v,i)=>v+(b[i]-v)*t);
        p[1]-=4*sag*t*(1-t);
        const last=wire.at(-1);
        rod(last.p,p);
        wire.push({p,d:last.d+Math.hypot(...p.map((v,i)=>v-last.p[i]))});
      }
    }
    cable.push(wire.map(n=>n.p));
    function at(distance){
      const k=wire.findIndex(v=>v.d>=distance);
      if(k<1)return k<0?wire.at(-1).p:wire[0].p;
      const a=wire[k-1],b=wire[k],t=(distance-a.d)/(b.d-a.d);
      return a.p.map((v,i)=>v+(b.p[i]-v)*t);
    }
    return {at,d:wire.at(-1).d};
  }
  const fore=side(-1),aft=side(1);
  if(!fore||!aft)return null;
  return {rows,margin,main,masts,cable,wires,fore,aft,flags};
}
export function hangFlags(plan,kind){
  const {fore,aft,flags,masts,margin,wires}=plan;
  const civil=kind==='civil';
  function row(codes,side){
    const step=side.d/codes.length,hoist=Math.min(step*.67,margin*.57);
    codes.forEach((code,i)=>{
      const d=(i+.5)*step, pennant=code[0]==='n'||code==='answer';
      const w=hoist*(pennant?.76:1);
      flags.push({code,a:side.at(d-w/2),b:side.at(d+w/2),fly:hoist*(pennant?1.35:.98)});
    });
  }
  row(civil?civilFore:foreFlags,fore);row(civil?civilAft:aftFlags,aft);
  if(!civil)for(const m of masts){
    const high=margin*.69;
    const a=[m.x,m.top+high,m.z],b=[m.x,m.top,m.z];
    wires.push(...a,...b);
    flags.push({code:kind==='support'?'national':'ensign',a,b,fly:high*1.5,top:true});
  }
  return flags;
}

const palette=[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ',...Array.from({length:10},(_,i)=>'n'+i),'answer','national','ensign'];
let textile,lineMaterial;
export function flagMaterial(T){
  if(textile)return textile;
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=640;
  const ctx=canvas.getContext('2d');
  if(!ctx)return null;
  palette.forEach((code,i)=>{
    const x=i%8*128+3,y=Math.floor(i/8)*128+3;
    if(code!=='national'&&code!=='ensign'){paintFlag(ctx,code,x,y,122,122);return;}
    ctx.save();ctx.translate(x,y);ctx.scale(122,122);
    ctx.fillStyle='#ffffff';ctx.fillRect(0,0,1,1);
    ctx.beginPath();ctx.rect(0,0,1,1);ctx.clip();
    ctx.fillStyle='#c71830';
    const cx=code==='ensign'?7/18:.5;
    if(code==='ensign')for(let n=0;n<16;n++){
      const angle=n*Math.PI/8;
      ctx.beginPath();ctx.moveTo(cx,.5);
      for(const a of [angle-Math.PI/32,angle+Math.PI/32])ctx.lineTo(cx+Math.cos(a),.5+1.5*Math.sin(a));
      ctx.closePath();ctx.fill();
    }
    ctx.beginPath();ctx.ellipse(cx,.5,code==='ensign'?1/6:.2,code==='ensign'?.25:.3,0,0,2*Math.PI);ctx.fill();
    ctx.restore();
  });
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  textile=new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.33,toneMapped:false});
  return textile;
}
// A single cloth buffer per vessel. Its first edge is pinned to the actual
// wire; the rest responds to gravity and a low-amplitude travelling ripple.
function cloth(T,group,plan,kind,gpu){
  const base=flagMaterial(T);
  if(!base)return;
  const motion=gpu?fabric(T,base):null;
  const items=hangFlags(plan,kind),uv=[],triangles=[],coarse=[],fly=[];
  const n=5;
  items.forEach(({code,fly:width,top},k)=>{
    const slot=palette.indexOf(code),x=slot%8,y=Math.floor(slot/8);
    for(let i=0;i<=n;i++){
      for(const j of [0,1]){
        uv.push((x+(3.5+121*i/n)/128)/8,1-(y+(3.5+121*j)/128)/5);
        fly.push(i/n,width,k*.29,top?0:1);
      }
      if(i<n){
        const a=(k*(n+1)+i)*2;
        triangles.push(a,a+1,a+2,a+1,a+3,a+2);
      }
    }
    const a=k*(n+1)*2,b=a+n*2;
    coarse.push(a,a+1,b,a+1,b+1,b);
  });
  const g=new T.BufferGeometry(),pos=new T.BufferAttribute(new Float32Array(uv.length/2*3),3);
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('position',pos.setUsage(T.DynamicDrawUsage));g.setIndex(triangles);
  const panel=new T.Mesh(g,motion?.mat??base);panel.name='signalCloth';group.add(panel);
  const line=new T.BufferGeometry();
  line.setAttribute('position',new T.Float32BufferAttribute(plan.wires,3));
  lineMaterial??=new T.LineBasicMaterial({color:0x9a9a8d,transparent:true,opacity:.82});
  group.add(new T.LineSegments(line,lineMaterial));
  if(motion){
    let k=0;
    for(const {a,b,fly} of items)for(let i=0;i<=n;i++)
      for(const p of [a,b])pos.setXYZ(k++,p[0]+fly*i/n,p[1],p[2]);
    pos.setUsage(T.StaticDrawUsage);
    g.setAttribute('fly',new T.Float32BufferAttribute(fly,4));
    g.setIndex(triangles.concat(coarse));
    g.computeBoundingSphere();g.boundingSphere.radius+=9;
    return (_,air)=>{
      motion.update(air);
      if(air.detail)g.setDrawRange(0,triangles.length);
      else g.setDrawRange(triangles.length,coarse.length);
    };
  }
  // Legacy CPU renderer, used without a configurable WebGL material.
  let last=-1;
  return t=>{
    if(Math.floor(15*t)===last)return;
    last=Math.floor(15*t);
    let v=0;
    items.forEach(({a,b,fly,top},k)=>{
      for(let i=0;i<=n;i++){
        const q=i/n,l=q*fly,phase=2.8*t-k*.29-5.6*q;
        const x=l*(.33+.16*Math.sin(phase)+.12*Math.sin(t*.9+k*.12));
        const y=l*(top?-.08+.065*Math.cos(phase):-.83+.07*Math.cos(phase));
        const z=l*(top?.9:.19+.08*Math.sin(phase*.72));
        for(const p of [a,b])pos.setXYZ(v++,p[0]+x,p[1]+y,p[2]+z);
      }
    });
    pos.needsUpdate=true;
    if(!g.boundingSphere){g.computeBoundingSphere();g.boundingSphere.radius+=6;}
  };
}

// Return the wire runs independently of Three.js. Lights are distributed by
// cumulative length, never once per vertex (a mesh-dependent density).
export function lampRuns(plan,spec){
  const {rows,main,masts,cable}=plan;
  const runs=cable.map(line=>line.slice());
  for(const mast of masts)runs.push([[mast.x,mast.y*.63,mast.z],[mast.x,mast.top,mast.z]]);
  const beam=spec.beam,length=spec.length;
  const contour=[];
  const n=32;
  for(let k=0;k<n;k++){
    const segment=rows.filter(r=>Math.min(n-1,Math.max(0,Math.floor(n*(.5+r.z/length))))===k);
    if(!segment.length)continue;
    const edge=segment.reduce((a,b)=>a.r>b.r?a:b);
    // Some models have a bridge wing beyond the side of the hull.
    const r=Math.min(beam*.505,edge.r+.08);
    const deck=Math.max(.52,Math.min(edge.deck+.38,main.y*.47));
    contour.push([r,deck,edge.z]);
  }
  if(contour.length>=2){
    const port=contour.map(([x,y,z])=>[-x,y,z]).reverse();
    runs.push([...contour,...port,contour[0]]);
  }
  // Roof and stack silhouettes follow high continuous parts of the profile.
  let roof=[];
  function finish(){
    if(roof.length>=2)for(const side of [-1,1]){
      const strip=roof.map(r=>[side*Math.min(.34*beam,r.r),r.y+.1,r.z]);
      const a=strip[0],b=strip.at(-1);
      runs.push([[a[0],roof[0].deck,a[2]],...strip,[b[0],roof.at(-1).deck,b[2]]]);
    }
    roof=[];
  }
  for(const row of rows){
    if(row.y>main.y*.34&&row.y<main.y*.79&&row.r>beam*.16){
      if(roof.length&&row.z-roof.at(-1).z>.04*length)finish();
      roof.push(row);
    }else finish();
  }
  finish();
  return runs;
}
export function spaceLights(points){
  const lengths=[0];
  for(let i=1;i<points.length;i++){
    const d=Math.hypot(...points[i].map((v,j)=>v-points[i-1][j]));
    lengths.push(lengths.at(-1)+d);
  }
  const total=lengths.at(-1);
  if(!total)return [];
  const count=Math.max(1,Math.round(total));
  const lights=[];
  let k=1;
  for(let i=0;i<count;i++){
    const s=total*i/count;
    while(k<points.length-1&&lengths[k]<=s)k++;
    const t=(s-lengths[k-1])/(lengths[k]-lengths[k-1]||1);
    lights.push(points[k-1].map((v,j)=>v+(points[k][j]-v)*t));
  }
  return lights;
}

function lights(T,group,plan,spec){
  const strings=lampRuns(plan,spec).map(spaceLights);
  const count=strings.reduce((total,line)=>total+line.length,0);
  const bulbs=dressPoints(T,group,'Contour lamps',count);
  strings.forEach((line,i)=>{
    for(const [x,y,z] of line)bulbs.add(x,y,z,[1,.90,.77],4,i<2?1.23:1);
  });
  bulbs.flush();
}

const dressed=new WeakMap();
export function drawDress(T,body,spec,kind,phase,t,air){
  let run=dressed.get(body);
  const mesh=body.isMesh?body:body.children[0],key=body.userData?.fleetReady;
  if(!kind||phase==='off'||!mesh){
    if(run)run.group.visible=false;
    return;
  }
  if(run&&(run.key!==key||run.hull!==mesh.geometry||run.kind!==kind||run.gpu!==!!air)){
    body.remove(run.group);
    run.group.traverse(o=>{
      o.geometry?.dispose();
      if(o.isPoints||run.gpu&&o.name==='signalCloth')o.material?.dispose();
    });
    dressed.delete(body);
    run=null;
  }
  if(!run){
    const plan=measureDress(T,body,spec);
    if(!plan)return;
    const group=new T.Group(),day=new T.Group(),night=new T.Group();
    group.name='fullDress';day.name='dressFlags';night.name='dressLamps';
    group.add(day,night);body.add(group);
    run={key,kind,group,plan,hull:mesh.geometry,day,night,gpu:!!air};
    dressed.set(body,run);
  }
  run.group.visible=true;
  run.day.visible=phase==='flags';run.night.visible=phase==='lamps';
  if(run.day.visible){
    run.update??=cloth(T,run.day,run.plan,kind,!!air);
    run.update?.(t,air);
  }else if(!run.night.children.length)lights(T,run.night,run.plan,spec);
}
export function drawOwnDress(T,body,sim,day,bow,air){
  if(!sim.dressScene&&!dressed.has(body))return;
  const kind=dressKind(sim.own.spec,!foreign(sim.mode)&&!foreign(sim.own.chartKey)&&sim.mode!=='world');
  const phase=bow||sim.cover?'off':dressPhase(sim.dressScene,sim.epoch+sim.time*1000,day);
  drawDress(T,body,sim.own.spec,kind,phase,sim.time,air);
}
