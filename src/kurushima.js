import {KNOT} from './units.js';
// 来島海峡・シミュレーション用。緯度経度は [経度, 緯度]、方位は真北から時計回り。
// 海上交通安全法施行令 別表第二 来島海峡航路
// https://laws.e-gov.go.jp/law/348CO0000000005/
// Approximate the short radial offsets with the local WGS84 radii.
const rad=Math.PI/180, eastM=92255, northM=110925;
function origin(nm,ns,em,es){return [132+em/60+es/3600,34+nm/60+ns/3600];}
function offset([x,y],azimuth,metres){
  return [x+metres*Math.sin(azimuth*rad)/eastM,y+metres*Math.cos(azimuth*rad)/northM];
}
const ryujin=origin(6,16,61,39),shiraishi=origin(6,25,59,0),uzu=origin(6,45,59,28);
const kojima=origin(7,36,58,53),ikada=origin(8,44,56,5),nagase=origin(7,5,59,46);
const uma=origin(7,7,59,38);
export const kurushimaLimits={
  outer:[
    offset(ryujin,156,2410),offset(ryujin,197,2520),offset(shiraishi,59,150),
    offset(uzu,299,1160),offset(kojima,59.5,640),offset(kojima,49,680),
    offset(ikada,26,1180),offset(ikada,301,1690),offset(ikada,326,2830),
    offset(ikada,18,2730),offset(kojima,58.5,2400),offset(nagase,101,440),
    offset(uzu,102,1180),offset(ryujin,197,880),offset(ryujin,131.5,1060)
  ],
  inner:[
    offset(uma,354,660),offset(uma,34,460),offset(uma,166,800),
    offset(uzu,180,140),offset(uzu,217,110),offset(uma,270,520),offset(uma,324,560)
  ]
};

// Keep the current field independent of the detour on the reference line.
const middleFlow=[
  [132.9181,34.163],[132.942,34.165],[132.987,34.141],[132.996,34.135],
  [132.9989,34.129],[132.9985,34.118],[132.999,34.112],[133.003,34.107],
  [133.023,34.094],[133.0366,34.0945]
];

// Eastbound examples inside the perimeter, branching at Uma-shima.
// These illustrative tracks and the channel gates below are training
// geometry, not promulgated traffic lanes, mandatory headings or waypoints.
export const kurushimaTracks={
  // Keep both headings off the simulated 10 m shoal. Missing depths remain unknown.
  middle:middleFlow.map((point,i)=>i===5?[132.9998,34.118]:point),
  west:[
    [132.9188,34.157],[132.941,34.159],[132.982,34.137],[132.989,34.132],
    [132.990,34.1285],[132.9843,34.1183],[132.986,34.1115],[132.990,34.107],
    [133.021,34.0855],[133.0374,34.088]
  ]
};

// Approximate signal station positions (0.1 arcmin) and indications:
// https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-05.pdf#page=7
export const kurushimaSignals=[
  ['大浜潮流信号所',59.3,5.4],['来島長瀬ノ鼻潮流信号所',62.0,6.6],
  ['津島潮流信号所',59.5,9.1],['来島大角鼻潮流信号所',56.5,8.4]
].map(([name,e,n])=>({name,lon:132+e/60,lat:34+n/60}));

function inside(lon,lat,ring){
  let hit=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const a=ring[i],b=ring[j];
    if((a[1]>lat)!==(b[1]>lat) && lon<a[0]+(b[0]-a[0])*(lat-a[1])/(b[1]-a[1]))hit=!hit;
  }
  return hit;
}
const {outer,inner}=kurushimaLimits;
// Cross sections between the nearest banks of the two channel mouths.
const midGate=[inner[0],outer[10],outer[11],outer[12],inner[2],inner[1]];
const westGate=[inner[0],outer[4],outer[3],outer[2],inner[4],inner[5],inner[6]];
// 施行規則5条の2。今治信号所046° と津島潮流信号所208°の間で、航路内のみ。
export const overtakingCuts=[[origin(5,25,59,16),46],[origin(9,7,59,30),208]];
// Clip each statutory ray to the two edges of the fairway. The chart
// and the test for a vessel inside the reach share the same rays.
export const noPassLines=overtakingCuts.map(([[x,y],az])=>{
  const u=Math.sin(az*rad),v=Math.cos(az*rad),hits=[];
  for(let i=0;i<outer.length;i++){
    const p=outer[i],q=outer[(i+1)%outer.length];
    const a=(p[0]-x)*eastM,b=(p[1]-y)*northM,c=(q[0]-p[0])*eastM,d=(q[1]-p[1])*northM;
    const det=u*d-v*c,t=(a*d-b*c)/det,k=(a*v-b*u)/det;
    if(t>=0&&k>=0&&k<=1)hits.push([x+t*u/eastM,y+t*v/northM]);
  }
  return hits;
});
export function insideRoute(lon,lat){return inside(lon,lat,outer)&&!inside(lon,lat,inner);}
export function noPass(lon,lat){
  return insideRoute(lon,lat)&&overtakingCuts.every(([[x,y],az])=>
    Math.sin(az*rad)*(lat-y)*northM-Math.cos(az*rad)*(lon-x)*eastM>=0);
}
// 小島・波止浜間との出入に限る演習線。通過船の四国側を通り、西口へは接続しない。
export const hashihamaExit=[
  [133.0376,34.0866],[133.0206,34.0842],[132.989,34.106],[132.985,34.1103],
  [132.9821,34.1171],[132.9802,34.1191],[132.977,34.1202],[132.974,34.1204]
];
function channelAt(lon,lat){
  if(inside(lon,lat,midGate))return 'middle';
  if(inside(lon,lat,westGate))return 'west';
  return null;
}
const unit=x=>Math.max(0,Math.min(1,x));
function smooth(x){x=unit(x);return x*x*(3-2*x);}
// Resolve a course ray against a transverse section at each bridge.
const targets={middle:[132.9963,133.00142,34.122],west:[132.98135,132.98936,34.115]};
function aimAt(lon,lat,heading,travel){
  if(!Number.isFinite(heading))return null;
  const x=Math.sin(heading*rad),y=Math.cos(heading*rad);
  if(travel==='east'?y>=-.05:y<=.05)return null;
  for(const [name,[lo,hi,n]] of Object.entries(targets)){
    const d=(n-lat)*northM/y;
    const at=lon+x*d/eastM;
    if(d>0&&d<4200&&at>lo&&at<hi)return name;
  }
  return null;
}

// Build piecewise tangents for a continuous, reversible current field.
function axis(path){
  const parts=path.slice(1).map(([e,n],i)=>{
    const [lon,lat]=path[i],x=(e-lon)*eastM,y=(n-lat)*northM,length=Math.hypot(x,y);
    return {lon,lat,x:x/length,y:y/length,length};
  });
  return (lon,lat)=>{
    let distance=Infinity,x=0,y=0;
    for(let i=0;i<parts.length;i++){
      const p=parts[i],dx=(lon-p.lon)*eastM,dy=(lat-p.lat)*northM;
      const run=Math.max(0,Math.min(p.length,dx*p.x+dy*p.y));
      const away=(dx-run*p.x)**2+(dy-run*p.y)**2;
      if(away>=distance)continue;
      distance=away;
      const a=parts[i-1]??p,b=parts[i+1]??p;
      const start=.5*smooth(1-run/Math.min(400,p.length/2));
      const end=.5*smooth(1-(p.length-run)/Math.min(400,p.length/2));
      x=p.x+(a.x-p.x)*start+(b.x-p.x)*end;
      y=p.y+(a.y-p.y)*start+(b.y-p.y)*end;
    }
    return {distance:Math.sqrt(distance),x,y};
  };
}
const middleAxis=axis(middleFlow),westAxis=axis(kurushimaTracks.west);

// Synthetic sinusoid starting at the chosen middle-channel maximum.
// No calendar phase or connection to the live JCG signal. The west channel
// lags ~20 min and peaks near 90% of middle-channel strength (MLIT Shikoku).
// https://www.pa.skr.mlit.go.jp/general/image/policy/kurushima/report_1.pdf#page=12
const halfCycle=6*3600+12*60;
// 第六管区海上保安本部 海洋情報部「来島海峡中水道 2026年」加工。
// https://www1.kaiho.mlit.go.jp/KAN6/2_kaisyo_new/tidal-current/forecast/kurushima2026.txt
// JST minute at slack, minute at maximum, signed knots (+S/-N).
// Adjacent days bound the advertised period, allowing for western lag.
const transitions=[
  [-42,162,-7.8],[351,550,9.6],[756,938,-6.9],[1124,1284,5.9],
  [1445,1649,-8.0],[1837,2034,9.6],[2240,2422,-6.9],[2606,2768,6.1],
  [2931,3135,-7.9],[3324,3517,9.3],[3723,3905,-6.7],[4088,4252,6.1],
  [4419,4622,-7.5]
];
const archiveStart=Date.parse('2026-12-25T00:00:00+09:00');
function archiveTide(seconds){
  // Repeat between matching north-going slacks outside the archive.
  const start=transitions[0][0],period=transitions.at(-1)[0]-start;
  const raw=480+seconds/60;
  const minute=raw>=start&&raw<start+period?raw:start+((raw-start)%period+period)%period;
  const i=transitions.findIndex(([when])=>when>minute);
  const [begin,peak,knots]=transitions[i-1];
  const end=transitions[i][0],rising=minute<peak;
  const phase=rising?(minute-begin)/(peak-begin):(end-minute)/(end-peak);
  const amplitude=Math.abs(knots)*Math.sin(Math.PI*.5*phase)/6;
  return {flow:knots<0?'N':'S',amplitude,turnIn:(end-minute)*60,trend:rising?'↑':'↓',
    slack:Math.min(minute-begin,end-minute)<=20,forecast:raw>=0&&raw<4320};
}
function tide(seconds,preset){
  if(preset==='archive')return archiveTide(seconds);
  const cycle=Math.floor(seconds/halfCycle+.5);
  const elapsed=seconds-(cycle-.5)*halfCycle;
  const north=(preset==='N')!==(cycle%2!==0);
  const turnIn=halfCycle-elapsed,trend=elapsed<halfCycle/2?'↑':'↓';
  const amplitude=Math.sin(Math.PI*elapsed/halfCycle);
  return {flow:north?'N':'S',amplitude,turnIn,trend,slack:Math.min(elapsed,turnIn)<=1200};
}

// 海上交通安全法20条。転流時の個別の管制指示は生成しない。
// https://www6.kaiho.mlit.go.jp/kurushima/info/tab/guide/guide_j/kouhou.htm
// Pass the previous return value's entry on each step of the same transit.
// flow is the starting preset, seconds always run from scenario start.
// Current-induced yaw estimate for the game. A spatially constant tide has
// zero moment. The cross-ship component (starboard positive) is sampled
// along the hull. Fit u_perp(s) = a + r*s by least squares at five stations.
// 小瀬・高瀬・飯島 (1998) 2.2  https://www.jstage.jst.go.jp/article/jin/99/0/99_KJ00004697024/_pdf#page=2
// 丹羽ほか (2002) 3.4–3.7 https://www.jstage.jst.go.jp/article/jin/106/0/106_KJ00004696552/_pdf#page=4
// The five-station fit and the use of the existing yaw lag are approximations,
// not coefficients measured on these ships. No artificial heading noise.
export function gradientRate(length,cross){
  if(!(length>0))return 0;
  const d=length/4;
  return (2*(cross(2*d)-cross(-2*d))+(cross(d)-cross(-d)))/(10*d);
}
export function tideYaw(lon,lat,heading,length,flow,seconds,epoch){
  const east=Math.sin(heading),north=Math.cos(heading);
  return gradientRate(length,s=>{
    const k=kurushima({lon:lon+east*s/eastM,lat:lat+north*s/northM,heading:heading/rad,flow,seconds,epoch});
    return k.knots*KNOT*Math.sin(k.bearing*rad-heading);
  });
}
export function kurushima({lon,lat,heading,travel='east',flow='N',seconds=0,entry=null,stw,epoch,hashihama=false}){
  // Absolute timestamp includes elapsed time. Training presets keep their
  // own simulation clock even if an absolute timestamp is also available.
  if(flow==='archive'&&Number.isFinite(epoch))seconds=(epoch-archiveStart)/1000-8*3600;
  const signal=tide(seconds,flow);
  const against=(travel==='east')===(signal.flow==='N');
  const normal=against||hashihama?'west':'middle';
  const inRoute=insideRoute(lon,lat);
  const channel=inRoute?channelAt(lon,lat):null;
  if(!channel)entry=null;
  else if(entry?.channel!==channel||entry.travel!==travel){
    entry={channel,travel,flow:signal.flow,valid:normal===channel};
  }
  const continuing=!!entry?.valid&&entry.flow!==signal.flow;
  const required=continuing?channel:normal;
  const aim=channel??aimAt(lon,lat,heading,travel);
  const warning=!!channel&&required!==channel;
  const mid=middleAxis(lon,lat),west=westAxis(lon,lat);
  const blend=smooth(.5+(mid.distance-west.distance)/700);
  const dx=mid.x+(west.x-mid.x)*blend,dy=mid.y+(west.y-mid.y)*blend;
  const off=Math.min(mid.distance,west.distance);
  const core=Math.hypot((lon-132.992)*eastM,(lat-34.119)*northM);
  const reach=1-smooth((off-350)/1800);
  const intensity=1-.86*smooth((core-950)/4700);
  const lag=1200*blend*(1-smooth((core-950)/1900));
  const local=tide(seconds-lag,flow);
  const bearing=(Math.atan2(dx,dy)/rad+(local.flow==='N'?540:360))%360;
  const knots=6*local.amplitude*(1-.1*blend)*reach*intensity;
  const signalKnots=6*signal.amplitude;
  // 海上交通安全法施行規則第9条. Use the simulated local current, in knots.
  const speedWarning=inRoute&&against&&Number.isFinite(stw)&&stw<knots+4;
  return {
    flow:signal.flow,turnIn:signal.turnIn,trend:signal.trend,signalKnots,forecast:!!signal.forecast,
    signal:[signal.flow,signal.slack?'×':Math.round(signalKnots),signal.turnIn<=3600?'↓̲':signal.trend].join(' '),
    localFlow:local.flow,knots,bearing,inRoute,required,channel,entry,continuing,
    against,aim,warning,speedWarning,minKnots:against&&inRoute?knots+4:null,hashihama,noPassing:inRoute&&noPass(lon,lat)
  };
}
