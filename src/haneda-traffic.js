// Exercise curves drawn from MLIT Tokyo Regional Civil Aviation Bureau's
// diagrams (pp. 1–6). All intermediate positions, speeds and times are
// estimates for scenery. These are not published fixes or ATC clearances.
// https://www.cab.mlit.go.jp/tcab/files/kankyo150505.pdf
const length=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const mix=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const clip=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const bearing=(a,b)=>(Math.atan2(b.x-a.x,a.z-b.z)+Math.PI*2)%(Math.PI*2);
const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Keep the final approach and ground roll exactly on the runway axis.
// Each rounded corner is sampled once. Distance rather than spline
// parameter determines aircraft speed through a turn.
function route(axis,outbound,straight,controls,local){
  const sign=outbound?1:-1;
  const point=d=>({x:axis.start.x+d*axis.ux,z:axis.start.z+d*axis.uz});
  const sequence=[point(0),point(sign*straight),...controls.map(p=>local(...p))];
  const samples=[{...sequence[0],d:0}];
  function append(p){
    const last=samples.at(-1),step=length(last,p);
    if(step>.001)samples.push({...p,d:last.d+step});
  }
  for(let i=1;i<sequence.length-1;i++){
    const [a,b,c]=sequence.slice(i-1,i+2);
    const radius=Math.min(length(a,b)*.48,length(b,c)*.48,i===1&&outbound?1300:5000);
    const first=mix(b,a,radius/length(a,b)),end=mix(b,c,radius/length(b,c));
    append(first);
    for(let j=1;j<=40;j++){
      const t=j/40;
      append(mix(mix(first,b,t),mix(b,end,t),t));
    }
  }
  append(sequence.at(-1));
  return {...axis,outbound,sign,samples,extent:samples.at(-1).d};
}

export function hanedaConfig(wind,epoch,visibility){
  const south=Math.cos(wind*Math.PI/180)<0;
  const hour=Number.isFinite(epoch)?((epoch/3600000+9)%24+24)%24:12;
  const night=hour>=23||hour<6;
  const peak=hour>=15&&hour<19||!south&&hour>=7&&hour<11.5;
  return [south?'S':'N',night?'night':peak?'peak':'day',visibility<5000?'low':'clear'].join('-');
}

export function hanedaPlan(frame,config,direction){
  const [flow,period,weather]=config.split('-');
  const peak=period==='peak',night=period==='night',low=weather==='low',routes=[];
  function add(name,runway,reverse,outbound,straight,points,phase,slot=166){
    const row=frame.axes.find(a=>a.airport==='RJTT'&&a.rwy===runway);
    if(!row)return;
    const a=route(direction(row,reverse),outbound,straight,points,frame.local);
    routes.push({...a,runway:name,phase,slot:night?slot*1.7:slot});
  }
  if(flow==='N'){
    // A/C arrivals from the Kisarazu side. C and D departures bend over
    // the bay. C turns towards the north earlier during peak operations.
    if(!night)add('34L','16R',true,false,18400,[[139.912,35.354],[139.818,35.226],[139.812,35.133]],-18);
    add('34R','16L',true,false,25700,[[140.003,35.291],[140.113,35.277],[140.252,35.481]],-66);
    add('34R','16L',true,true,4850,peak?
      [[139.814,35.602],[139.85,35.621],[139.855,35.72],[139.883,35.88]]:
      [[139.819,35.608],[139.927,35.609],[139.961,35.614],[139.986,35.672],[140.11,35.781]],27);
    add('05','05',false,true,4930,[[139.879,35.585],[139.909,35.587],[139.994,35.546],[139.953,35.469],[139.855,35.36]],6);
  }else if(peak){
    // Afternoon arrivals on A and C. One B departure bends south, and
    // one C departure turns back across the bay towards Chiba.
    add('16R','16R',false,false,20900,[[139.636,35.76],[139.643,35.845],[139.774,35.922]],-18);
    add('16L','16L',false,false,18100,low?
      [[139.68,35.74],[139.62,35.837],[139.817,35.943]]:
      [[139.675,35.76],[139.752,35.856],[139.983,35.793]],-70);
    add('22','04',true,true,3450,[[139.751,35.514],[139.774,35.382],[139.789,35.267]],12);
    add('16L','16L',false,true,10700,[[139.885,35.437],[139.993,35.492],[140.035,35.585]],24);
  }else{
    // South wind: visual over-water approaches from the east, longer
    // straight-in legs when visibility is poor.
    if(!night)add('22','04',true,false,4500,low?
      [[139.936,35.754],[140.072,35.885],[140.227,35.755]]:
      [[139.837,35.602],[140.039,35.602],[140.183,35.605],[140.269,35.397]],-18);
    add('23','05',true,false,low&&!night?19000:5400,low&&!night?
      [[140.01,35.704],[140.146,35.805],[140.197,35.912]]:
      [[139.906,35.581],[140.071,35.581],[140.204,35.59],[140.203,35.792]],-92);
    add('16L','16L',false,true,9150,[[139.868,35.441],[139.905,35.416],[139.992,35.477],[140.031,35.554]],29);
    if(!night)add('16R','16R',false,true,12400,[[139.855,35.388],[139.824,35.358],[139.737,35.391],[139.701,35.506]],9);
  }
  return routes;
}

function at(a,along){
  const d=along*a.sign;
  if(d<=0)return {x:a.start.x+along*a.ux,z:a.start.z+along*a.uz};
  const points=a.samples;
  let lo=0,hi=points.length-1;
  while(hi-lo>1){
    const m=(lo+hi)>>1;
    if(points[m].d>d)hi=m;else lo=m;
  }
  const p=points[lo],q=points[hi];
  return mix(p,q,(d-p.d)/(q.d-p.d));
}

function height(a,s){
  if(a.outbound)return Math.max(0,s-1280)*.070+clip(s-1280,0,4400)*.029;
  return Math.min(2050,Math.max(0,290-s)*.0524);
}

function sample(a,s,speed,type,code){
  if(s*a.sign>a.extent||!a.outbound&&s>2200)return null;
  const point=at(a,s),base=type==='wide'||type==='quad'?4.6:3.04;
  const hd=d=>bearing(at(a,d-100),at(a,d+100));
  const arc=angle(hd(s+450)-hd(s-450));
  const meanTurn=Math.abs(arc)<1e-6?0:arc*speed/900;
  const climb=(height(a,s+25)-height(a,s-25))*speed/50;
  const agl=height(a,s)+base;
  return {...point,y:agl+a.elev,agl,heading:hd(s),turn:meanTurn,speed,climb,type,code,runway:a.runway};
}

export function hanedaPassage(a,t,index){
  const wide=index%5===2,v=wide?78:72;
  const type=wide?'wide':'narrow',code=wide?'B789':'A320';
  if(a.outbound){
    if(t< -31||t>560)return null;
    const ramp=clip(t,0,150);
    const speed=t<0?v*(1+t/31):v+.39*ramp;
    const s=t<0?1280+v*t+v*t*t/62:1280+v*t+.39*ramp*(t-ramp*.5);
    return sample(a,s,speed,type,code);
  }
  if(t>25||t< -600)return null;
  const ramp=clip(-t,0,225);
  const speed=t>=0?v-2.2*t:v+.19*ramp;
  const s=t>=0?290+t*(v-1.1*t):290+t*v+.19*ramp*(t+ramp*.5);
  return sample(a,s,speed,type,code);
}

// An on-course fix can continue along a curved approach or departure.
// Reject high overflights, crossing tracks and the wrong vertical trend.
export function matchHaneda(routes,f){
  if(!routes?.length||f.y>3300||f.speed>170||f.speed<35)return null;
  let best=null,cost=Infinity;
  for(const a of routes){
    if(a.outbound?f.climb< -1:f.climb>1)continue;
    for(let i=1;i<a.samples.length;i++){
      const p=a.samples[i-1],q=a.samples[i],dx=q.x-p.x,dz=q.z-p.z;
      const heading=a.outbound?bearing(p,q):bearing(q,p);
      const diff=Math.abs(angle(heading-f.track));
      if(diff>.51)continue;
      const t=clip(((f.x-p.x)*dx+(f.z-p.z)*dz)/(dx*dx+dz*dz));
      const cross=length(mix(p,q,t),f);
      const s=a.sign*(p.d+(q.d-p.d)*t),vertical=Math.abs(f.y-a.elev-height(a,s));
      if(cross>Math.min(2300,260+Math.abs(s)*.13)||vertical>Math.min(780,110+Math.abs(s)*.058))continue;
      const score=cross+diff*2600+vertical;
      if(score<cost){cost=score;best={a,s};}
    }
  }
  return best;
}

export function followHaneda(f,t){
  const {a,s}=f.haneda;
  const period=clip(Math.abs(s)/Math.max(1,f.speed)*.38,8,65);
  const u=clip(t/period),blend=u*u*(3-2*u),target=a.outbound?135:72;
  const v=f.speed+(target-f.speed)*clip(t/175);
  const dist=t<=175?(v+f.speed)*t*.5:175*(target+f.speed)*.5+target*(t-175);
  const p=sample(a,s+dist,v,f.type,f.code);
  if(!p)return null;
  const offset=at(a,s);
  p.x+=(1-blend)*(f.x-offset.x);p.z+=(1-blend)*(f.z-offset.z);
  const y=f.y+(p.y-f.y)*blend+(1-blend)*t*f.climb;
  p.y=Math.max(a.elev+3,y);p.agl=p.y-a.elev;
  p.climb=f.climb+(p.climb-f.climb)*blend;
  p.heading=f.heading+angle(p.heading-f.heading)*blend;
  return p;
}

