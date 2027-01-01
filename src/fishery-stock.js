// Stylised coastal schools. Coefficients, mixtures and kg are game estimates.
// Environmental readings are optional: a missing value never becomes an observation.
const fish={
  sardine:['マイワシ','Sardine',15],anchovy:['カタクチイワシ','Anchovy',21],
  bass:['スズキ','Sea bass',18],mackerel:['サワラ','Spanish mackerel',20],
  flatfish:['カレイ類','Flatfish',13],bream:['タイ類','Bream',19],
  octopus:['マダコ','Octopus',17],horse:['アジ類','Horse mackerel',22],
  squid:['イカ類','Squid',17]
};
const method={
  set:[.12,'horse','sardine','anchovy'],pair:[.25,'anchovy','sardine','bass'],
  trawl:[.21,'flatfish','bass','bream'],purse:[.38,'sardine','anchovy','horse'],
  drift:[.16,'mackerel','horse','bass'],gill:[.16,'bass','bream','flatfish'],
  pots:[.06,'octopus'],longline:[.08,'bream','bass','squid'],
  dive:[.03,'octopus','bream'],komase:[.13,'anchovy','sardine','squid'],
  raft:[0,'bream','horse']
};
const clamp=(n,a,b)=>Math.max(a,Math.min(n,b));
export function composition(area,month,temp,kind){
  const mix=method[kind].slice(1).map((key,i)=>{
    const affinity=Number.isFinite(temp)?Math.exp(-(((fish[key][2]-temp)/9)**2)):1;
    const local=area==='tokyo'&&key==='bass'?2.4:area==='seto'&&key==='mackerel'?2.3:
      area==='sagami'&&['anchovy','sardine'].includes(key)?1.7:area==='kagoshima'&&key==='horse'?1.55:1;
    const season=key==='mackerel'&&month>=4&&month<=6?2.3:
      fish[key][2]>=19?(month>=5&&month<=10?1.5:.78):(month<=4||month>=11?1.45:.85);
    return {key,w:(3-i*.68)*affinity*local*season};
  }).sort((a,b)=>b.w-a.w);
  const total=mix.reduce((sum,a)=>sum+a.w,0);
  let left=100;
  mix.forEach((a,i)=>{a.pct=i===mix.length-1?left:Math.round(100*a.w/total);left-=a.pct;});
  return mix;
}
function footprint(g){
  let area=0;
  for(let i=1;i<g.ring.length;i++){
    const [a,b]=g.ring[i-1],[c,d]=g.ring[i];area+=a*d-b*c;
  }
  if(area)return Math.abs(area)/2;
  return g.nets.concat(g.ropes).reduce((sum,path)=>{
    const [x,z]=path[0],[u,v]=path.at(-1);return sum+Math.hypot(x-u,z-v)*Math.min(5,g.depth);
  },0);
}
export function initStock(p,area,s,sample){
  const g=p.g,[x,z]=g.school,month=new Date((s.epoch||0)+9*3600000+s.time*1000).getUTCMonth()+1;
  const env=s.feed?.weather,temp=env?.seaTemperature,current=env?.currentSpeed;
  const bed=sample?.(p,[x,z]),adjacent=sample?.(p,[x+100,z]);
  const slope=bed>0&&adjacent>0?Math.min(1,Math.abs(bed-adjacent)/20):0;
  const season=month>=4&&month<=10;
  const mix=composition(area,month,temp,g.method);
  const floor=fish[mix[0].key][2],warm=Number.isFinite(temp)?Math.exp(-(((temp-floor)/9)**2)):.55;
  const currentFit=Number.isFinite(current)?Math.exp(-(((current-.5)/.6)**2)):.5;
  const habitat=clamp(.2+.25*warm+.12*currentFit+.15*slope+(season?.1:.04)+(g.method==='set'?.1:0),.2,1);
  const depth=g.method==='trawl'?Math.max(1,g.depth-1):Math.min(4,bed>1?bed*.6:4);
  p.school={x,z,radius:14+habitat*9,heading:Number.isFinite(env?.currentTo)?env.currentTo*Math.PI/180-p.h:0,
    speed:.3+Math.min(1.4,current||0)*.3,density:habitat,habitat,depth,mix,species:mix[0].key,
    bed,area:footprint(g),kg:0,escape:0,elapsed:0,at:s.time};
}
export function updateStock(p,s,disturbed){
  const sh=p.school,dt=Math.max(0,s.time-sh.at),kind=p.g.method;
  sh.at=s.time;
  if(!dt)return;
  const active=p.mine?Math.abs(s.own.speed)<4.2:!['trawl','pair'].includes(kind)||p.moving;
  const effort=active?method[kind][0]*Math.min(1,sh.area/(Math.PI*sh.radius**2)):0;
  // Closed-form flow through a finite stock. Separate emigration from catch.
  const flee=disturbed?.048:.00032,regroup=disturbed?.0001:.004;
  const fishing=effort*(1-sh.escape*.82)/100;
  const rate=flee+regroup+fishing,limit=sh.habitat*regroup/rate;
  const integral=limit*dt+(sh.density-limit)*(-Math.expm1(-rate*dt))/rate;
  sh.kg+=Math.max(0,integral)*fishing*sh.area*.018;
  sh.density=clamp(limit+(sh.density-limit)*Math.exp(-dt*rate),0,1);
  sh.escape=clamp(sh.escape+((disturbed?.96:.14)-sh.escape)*(-Math.expm1(-dt/13)),0,1);
  if(active)sh.elapsed+=dt;
}
export function schoolText(p,en,short=false){
  const sh=p.school;
  const mix=sh.mix.slice(0,short?1:3).map(({key,pct})=>fish[key][+!!en]+' '+pct+'%').join(' / ');
  const catchLabel=p.g.method==='raft'?'':' · '+sh.kg.toFixed(1)+' kg';
  return mix+catchLabel+(short?'':' · '+Math.round(sh.elapsed)+(en?' s':'秒')+' · '+(en?'depth ':'群深')+sh.depth.toFixed(1)+' m');
}
