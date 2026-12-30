import {rad,metres,dx} from './watch-geo.js';
import {vesselKind} from './vessel-kind.js';
import {workFrames,workModel,workType} from './work-models.js';

export const colors={fishing:'#ffc65a',tanker:'#ff765d',container:'#54dfd9',cargo:'#91b6ff',ferry:'#f5f6ed',tug:'#f797d3',generic:'#b7c6d2'};
export const labels={fishing:['漁船','Fishing'],tanker:['タンカー','Tanker'],container:['コンテナ船','Container'],cargo:['貨物船','Cargo'],ferry:['フェリー','Ferry'],tug:['タグボート','Tug'],generic:['その他・不明','Other / unknown']};

// The observation map has more display categories than sailing traffic.
// Prefer explicit public subtypes. A code in 70–79 cannot identify a PCC,
// nor does a tanker code distinguish LNG. Do not infer from name or MMSI.
const extras={
  lng:['LNG船','LNG carrier','#c3a5f6',289.5,49],
  bulk:['ばら積み船','Bulk carrier','#b4af7c',190,32],
  pcc:['自動車運搬船','Vehicle carrier','#f2be69',180,30],
  cruise:['クルーズ船','Cruise ship','#c2e5ff',230,30],
  research:['調査船','Survey ship','#77d2b8',88,17],
  icebreaker:['砕氷船','Icebreaker','#ff9359',138,28],
  sail:['帆船','Sailing vessel','#e2d9ac',15,4],
  pleasure:['プレジャー','Pleasure craft','#90cef1',10,3.1]
};
for(const [key,[length,beam,,ja,en]] of Object.entries(workFrames)){
  if(key!=='worksGuard')extras[key]=[ja,en,'#f6b75e',length,beam];
}
extras.underwaterWork=['浚渫・水中作業','Dredging / underwater','#f6b75e',48,17];
for(const [kind,[ja,en,color]] of Object.entries(extras)){
  colors[kind]=color;labels[kind]=[ja,en];
}
const explicit=[
  ['lng',/\blng\b|liquefied natural gas|液化天然ガス/],
  ['pcc',/\bp(?:t)?c(?:t)?c\b|(?:car|automobile|vehicle) (?:transport|carrier)|vehicles carrier|自動車運搬|自動車専用/],
  ['bulk',/\bbulk(?:er)?\b|ばら積|バラ積|ばらづみ/],
  ['icebreaker',/\bice ?breaker\b|砕氷船/],
  ['research',/\b(?:research|survey|oceanographic|hydrographic)\b|調査船|観測船|測量船/],
  ['cruise',/\bcruise\b|クルーズ/],
  ['sail',/\bsail(?:ing|boat|ingboat)?\b|帆船|セーリング/],
  ['pleasure',/\bpleasure\b|\bmotor ?yacht\b|プレジャー/],
  ['ferry',/\bferr(?:y|ies)\b|ro ?pax|フェリー/],
  ['container',/\bcontainer(?:ship)?\b|コンテナ/],
  ['tanker',/\btanker\b|タンカー/],
  ['tug',/\btug(?:boat)?\b|曳船|タグボート/],
  ['fishing',/\b(?:fishing|trawler)\b|漁船/]
];
export function prepareHull(ship){
  const code=Number(ship.type),desc=String(ship.subtype??ship.type_name??'')
    .normalize('NFKC').toLowerCase().replace(/[-_]+/g,' ').trim();
  const named=workType(ship)??explicit.find(([,pattern])=>pattern.test(desc))?.[0];
  const kind=named??(code===36?'sail':code===37?'pleasure':vesselKind(ship));
  const hint=extras[kind];
  const length=hint&&ship.lengthEstimated?hint[3]:ship.length;
  const beam=hint&&ship.beamEstimated?length*hint[4]/hint[3]:ship.beam;
  const kindEstimated=kind==='underwaterWork'||!!(ship.observed&&!named&&(kind==='container'||kind==='ferry'||kind==='tug'&&code!==52));
  return {...ship,kind,length,beam,kindEstimated,color:colors[kind]};
}

// Model frames are in metres. watchScene scales every axis to the report
// before batching by design. Long range silhouettes never start a GLB load.
export function watchModel(kind,L,detail=true){
  if(Object.hasOwn(workFrames,workModel(kind)))return detail?workModel(kind):'traffic-generic';
  if(!detail){
    return ({bulk:'traffic-bulk',pcc:'traffic-vehicle',lng:'traffic-tanker',cruise:'traffic-ferry',
      sail:'oceanYacht',pleasure:'traffic-generic',research:'traffic-generic',icebreaker:'icebreaker'})[kind]??
      ('traffic-'+(Object.hasOwn(colors,kind)?kind:'generic'));
  }
  switch(kind){
    case 'container':return L>=383?'container400':L>=312?'container364':'cargo';
    case 'bulk':return L>=245?'cape290':'bulk190';
    case 'pcc':return L>=192?'pctc':'vehicleCarrier';
    case 'cruise':return L<154?'polarCruise':'cruise230';
    case 'ferry':return L<88?'ferry':L<122?'passenger':L<173?'ferry145':L<212?'ferry199':'ferry224';
    default:return ({tanker:'tanker',fishing:'fishing',tug:'tug',cargo:'generalCargo',lng:'lng',
      sail:'oceanYacht',pleasure:'pleasure',icebreaker:'icebreaker',research:'survey'})[kind]??'utility';
  }
}
export function visibleHulls(c,ships){
  const hits=[];
  for(const ship of ships){
    const [x,y]=c.project(ship.x,ship.y);
    const size=c.scale/metres(ship.lat);
    // Real metres at close range. Maintain recognisable scaled silhouettes at a distance.
    const exact=size*ship.length;
    const length=Math.max(exact,7+1.07*Math.sqrt(ship.length));
    const beam=Math.max(3.7,Math.min(length*.68,length*ship.beam/ship.length),Math.min(length*.34,6.5));
    const angle=(ship.heading-c.bearing)*rad;
    const along=Math.sin(angle),forward=-Math.cos(angle);
    const u=length*along,v=length*forward*c.pitch;
    const w=-beam*forward,h=beam*along*c.pitch;
    if(x+Math.abs(u)*.55+beam<0||y+Math.abs(v)*.55+beam<0||
      x-Math.abs(u)*.55-beam>c.width||y-Math.abs(v)*.55-beam>c.height)continue;
    hits.push({ship,x,y,u,v,w,h,beam,length,exact,up:c.up*beam});
  }
  return hits.sort((a,b)=>a.y-b.y);
}

export function pickHull(hits,x,y,tolerance){
  let choice=null,nearest=Infinity;
  for(const p of hits){
    const a=x-p.x,b=y-p.y+p.up*.12;
    const t=Math.min(.49,Math.max(-.49,(a*p.u+b*p.v)/(p.u*p.u+p.v*p.v)));
    const d=Math.hypot(a-p.u*t,b-p.v*t);
    if(d<Math.max(tolerance,p.beam*.59)&&d<nearest){nearest=d;choice=p.ship;}
  }
  return choice;
}

function model(ctx,p,chosen){
  const {ship:s,x,y,u,v,w,h,up,length}=p;
  const hull=[[-.51,-.43],[-.46,-.5],[.28,-.5],[.4,-.38],[.53,0],[.4,.38],[.28,.5],[-.46,.5],[-.51,.43]];
  function face(points,z,fill,edge){
    ctx.beginPath();
    for(const [a,b] of points)ctx.lineTo(x+u*a+w*b,y+v*a+h*b-up*z);
    ctx.closePath();ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.85;ctx.stroke();}
  }
  function solid(points,base,z,color,wall='#364e60',edge){
    if(up>1)for(let i=0;i<points.length;i++){
      const [a,b]=points[i],[e,f]=points[(i+1)%points.length];
      const px=x+u*a+w*b,py=y+v*a+h*b,qx=x+u*e+w*f,qy=y+v*e+h*f;
      if(qx>=px)continue;
      ctx.beginPath();ctx.moveTo(px,py-up*base);ctx.lineTo(qx,qy-up*base);
      ctx.lineTo(qx,qy-up*z);ctx.lineTo(px,py-up*z);ctx.closePath();ctx.fillStyle=wall;ctx.fill();
    }
    face(points,z,color,edge);
  }
  function box(a,b,l,d,z,color,wall){
    solid([[a-l/2,b-d/2],[a+l/2,b-d/2],[a+l/2,b+d/2],[a-l/2,b+d/2]],.2,z,color,wall);
  }
  const speed=s.sog;
  if(speed>1&&s.stopped==null&&![1,5,6].includes(s.navStatus)){
    const t=Math.min(2.6,.32+speed*.095);
    face([[-.4,-.31],[-.52-t,-.96],[-.48,-.53],[.09,-.49]],0,'#c6eee683');
    face([[-.4,.31],[-.52-t,.96],[-.48,.53],[.09,.49]],0,'#c6eee683');
    face([[-.48,-.3],[-.55-t*1.4,0],[-.48,.3]],0,'#bfe5ef42');
  }
  face(hull,-.13,'#061f35bb');
  solid(hull,0,.2,s.color,'#233845',chosen?'#fff1af':'#0e2940');
  const white='#f4f4eb',glass='#31556a';
  switch(s.kind){
    case 'lng':
      for(let j=0;j<4;j++){
        const a=-.225+.174*j;
        solid(Array.from({length:10},(_,i)=>[a+.079*Math.cos(i*.628),.355*Math.sin(i*.628)]),.2,.49,'#dedddd','#676684');
        box(a,0,.036,.17,.54,white);
      }
      box(-.383,0,.09,.82,.61,white);break;
    case 'bulk':
      for(let i=0;i<5;i++)box(-.24+i*.144,0,.119,.78,.32,'#91594c');
      box(-.38,0,.083,.79,.57,white);break;
    case 'pcc':
      box(-.035,0,.823,.9,.58,'#e4e8d9');box(.298,0,.1,.82,.68,glass);
      box(-.27,.25,.085,.18,.75,'#e4a451');break;
    case 'cruise':
      box(-.018,0,.824,.93,.58,white);box(0,0,.66,.71,.78,'#acd8dd');
      box(.26,0,.085,.76,.8,white);box(-.207,0,.1,.28,.94,'#dd8457');break;
    case 'research':
      box(.134,0,.39,.83,.55,white);box(.204,0,.12,.78,.7,glass);
      box(-.33,0,.049,.65,.69,'#f9b55e');break;
    case 'icebreaker':
      box(.064,0,.52,.92,.66,white);box(.212,0,.12,.91,.75,glass);
      box(-.31,0,.26,.81,.34,'#59798b');break;
    case 'sail':
      face([[-.31,.34],[.007,0],[.402,-.15]],.44,white);
      box(.02,0,.045,.08,1.69,glass);break;
    case 'pleasure':
      box(.073,0,.378,.76,.38,white);box(.066,0,.223,.63,.46,glass);break;
    case 'container':
      for(let i=0;i<5;i++)for(let j=0;j<(length>48?3:1);j++){
        box(-.236+i*.131,(j-1)*(length>48?.27:0),.115,length>48?.245:.72,.43,
          ['#397d93','#ff995d','#479590','#e3c485','#be6157'][(i+3*j)%5],'#294c5e');
      }
      box(-.37,0,.083,.82,.63,white);break;
    case 'tanker':
      box(.032,0,.71,.145,.27,'#ffd0a1');
      if(length>24)for(let i=0;i<4;i++)box(-.21+i*.16,0,.026,.68,.3,'#ffc2a8');
      box(-.382,0,.12,.75,.62,white);break;
    case 'cargo':
      for(let i=0;i<3;i++)box(-.175+i*.219,0,.19,.69,.29,'#40679d');
      box(-.381,0,.105,.78,.54,white);break;
    case 'ferry':
      box(-.05,0,.72,.81,.45,'#bbddf8');box(.065,0,.45,.72,.63,white);
      box(-.183,0,.084,.45,.76,'#ed8848');box(.22,0,.048,.67,.71,glass);break;
    case 'tug':
      box(.086,0,.43,.88,.56,glass);box(.115,0,.3,.68,.74,white);break;
    case 'fishing':
      box(-.27,0,.29,.67,.26,'#966535');box(.095,0,.28,.78,.5,white);
      if(length>25)box(.038,0,.05,.1,1.03,'#fdcb56');break;
    default:box(-.09,0,.33,.64,.47,white);
  }
  if(chosen){
    const d=length*.65+6;
    ctx.beginPath();ctx.ellipse(x,y,d,d*Math.max(.62,Math.abs(v/length)),0,0,2*Math.PI);
    ctx.strokeStyle='#ffdc86';ctx.lineWidth=1.8;ctx.stroke();
  }
}
function trail(ctx,cam,pts,color,dashed){
  ctx.beginPath();let prev=null;
  for(const p of pts){
    const xy=cam.project(p.x,p.y);
    if(!xy){prev=null;continue;}
    if(!prev||p.start||Math.abs(dx(p.x-prev.x))>.1)ctx.moveTo(...xy);
    else ctx.lineTo(...xy);
    prev=p;
  }
  ctx.lineWidth=2.2;ctx.strokeStyle=color;ctx.setLineDash(dashed?[5,4]:[]);ctx.stroke();ctx.setLineDash([]);
}
export function drawTrack(ctx,cam,chosen){
  if(chosen){
    if(chosen.track?.length)trail(ctx,cam,chosen.track,'#a0ffea',false);
    trail(ctx,cam,[chosen.origin,chosen],'#ffe1a2',true);
  }
}
export function drawHulls(ctx,cam,hits,chosen,hover,showNames){
  drawTrack(ctx,cam,chosen);
  for(const p of hits)if(p.ship!==chosen)model(ctx,p,false);
  const current=hits.find(p=>p.ship===chosen);
  if(current)model(ctx,current,true);
  drawNames(ctx,cam,hits,chosen,showNames);
}
export function drawNames(ctx,cam,hits,chosen,showNames){
  const current=hits.find(p=>p.ship===chosen);
  const labels=[];
  ctx.font='bold 12px system-ui';ctx.textBaseline='middle';ctx.textAlign='center';
  const nearby=showNames?hits.filter(p=>p!==current&&p.exact>=32&&(p.range??0)<2600)
     .sort((a,b)=>(a.range??0)-(b.range??0)||b.exact-a.exact):[];
  for(const p of [current,...nearby]){
    if(!p)continue;
    const {ship:s,x,y}=p;
    const msg=s.name+(s.observed&&s.reportedSog===null?'':'   '+s.sog.toFixed(1)+' kt');
    const width=ctx.measureText(msg).width+18;
    const cy=Math.max(16,y-24-Math.abs(p.v)/2-p.up*.95);
    if(labels.some(b=>Math.abs(x-b.x)<(b.width+width)/2+4&&Math.abs(cy-b.cy)<25))continue;
    ctx.fillStyle='#061c2ddc';ctx.beginPath();ctx.roundRect(x-width/2,cy-11,width,22,5);ctx.fill();
    ctx.fillStyle=s===chosen?'#ffdf91':s.color;ctx.fillText(msg,x,cy);
    labels.push({x,cy,width});
  }
}
