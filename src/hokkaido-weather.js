// Coastal observations are distinct from the simulated offshore visibility.
// Coordinates in degrees and minutes from the JMA AMeDAS station table.
// See HOKKAIDO-WEATHER.md for source, coverage, and estimation limits.
export const hokkaido=s=>s.region==='jp'&&s.lat>=41.5;
const stations=[
 [11016,'稚内',45,24.9,141,40.7],[11291,'北見枝幸',44,56.4,142,35.1],[13181,'羽幌',44,21.8,141,42],
 [13277,'留萌',43,56.7,141,37.9],[16091,'小樽',43,10.9,141,.9],[16252,'寿都',42,47.7,140,13.4],
 [17036,'雄武',44,34.8,142,57.8],[17112,'紋別',44,20.7,143,21.3],[17341,'網走',44,1,144,16.7],
 [18273,'根室',43,19.8,145,35.1],[19432,'釧路',42,59.1,144,22.6],[20751,'広尾',42,17.6,143,19],
 [21187,'苫小牧',42,37.4,141,32.8],[21323,'室蘭',42,18.7,140,58.5],[22327,'浦河',42,9.7,142,46.6],
 [23232,'函館',41,49,140,45.2],[24217,'江差',41,52,140,7.4]
].map(([id,name,a,b,c,d])=>({id,name,lat:a+b/60,lon:c+d/60}));
const weather=['晴','曇','煙霧','霧','降水','霧雨','着氷性霧雨','雨','着氷性雨','みぞれ','雪','凍雨','霧雪','断続雨','断続雪','ひょう','雷'];
const rad=Math.PI/180;
const distance=(p,s)=>111.195*Math.hypot(p.lat-s.lat,(p.lon-s.lon)*Math.cos(s.lat*rad));
export function nearestJMA(s){
  let best=null,range=18;
  if(!hokkaido(s))return null;
  for(const p of stations){
    const d=distance(p,s);
    if(d<range){best=p;range=d;}
  }
  return best;
}
const valid=a=>Array.isArray(a)&&a[1]===0&&Number.isFinite(a[0]);
export function decodePoint(station,data,key,at){
  const v=data?.[key]?.visibility,wx=data?.[key.slice(0,10)+'0000']?.weather;
  if(!valid(v)||v[0]<0||v[0]>100000)return null;
  const temp=data[key].temp;
  return {station,at,visibility:v[0],sky:valid(wx)?weather[wx[0]]:null,
    temp:valid(temp)&&temp[0]>-60&&temp[0]<50?temp[0]:null,
    atText:key.slice(8,10)+':'+key.slice(10,12)};
}
export async function loadJMA(s,signal){
  const station=nearestJMA(s);
  if(!station||s.weather!=='live'||s.season!=='today'||Math.abs(s.epoch-Date.now())>30*60000)return null;
  const get=async file=>{
    const r=await fetch('https://www.jma.go.jp/bosai/amedas/data/'+file,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error('AMeDAS unavailable');
    return r;
  };
  const t=(await (await get('latest_time.txt')).text()).trim(),at=Date.parse(t);
  if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+09:00$/.test(t)||!Number.isFinite(at)||at>s.epoch+3e5||s.epoch-at>35*60000)return null;
  const key=t.slice(0,19).replace(/\D/g,''),block=String(3*Math.floor(+key.slice(8,10)/3)).padStart(2,'0');
  const r=await get('point/'+station.id+'/'+key.slice(0,8)+'_'+block+'.json');
  return decodePoint(station,await r.json(),key,at);
}
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export function hokkaidoSea(s,w,record){
  if(!hokkaido(s))return;
  const {lat,lon}=s,d=new Date(s.epoch+9*3600e3),mon=d.getUTCMonth()+1;
  const t=s.epoch/3600000;
  // Offshore summer fog banks. Only fill missing weather. Never replace a fresh forecast.
  if(s.weather==='manual')w.visibilityText='視程は手動設定';
  else if(s.weather==='live'&&s.season==='today'&&record&&s.epoch-record.at<=35*60000&&
    s.epoch>=record.at-3e5&&distance(s,record.station)<=18){
    w.visibility=clamp(record.visibility,60,50000);
    const sky=record.sky,at=record.atText;
    w.visibilityText='気象庁 '+record.station.name+' '+at+' JST 視程'+record.visibility+'m'+
      (sky?'・'+at.slice(0,2)+'時 '+sky:'')+' ／ 海上は推定';
    const recent=sky&&s.epoch-record.at+Number(at.slice(3))*60000<=3600000;
    if(Number.isFinite(record.temp))w.temp=record.temp;
    if(recent){
      if(/雪/.test(sky))w.kind='降雪';
      else if(/雨|降水/.test(sky))w.kind=sky==='凍雨'?'凍雨':'雨';
      else w.kind=sky==='晴'?'晴れ':sky==='曇'?'曇り':sky;
      w.cloud=w.kind==='晴れ'?15:Math.max(84,w.cloud);
      w.snow=w.kind==='降雪'?Math.max(.15,w.snow):0;
      w.precip=['雨','降雪','凍雨','みぞれ'].includes(w.kind)?Math.max(.15,w.precip):0;
    }
    if(w.visibility<1000&&['晴れ','曇り'].includes(w.kind))w.kind='視程低下';
    else if(w.visibility>=1000&&w.kind==='霧')w.kind='海上推定';
  }else{
    w.visibilityText=w.visibilityModel?'視程は数値予報':'視程は推定';
    if(!w.visibilityModel&&mon>=5&&mon<=9&&lat<43.42&&lon>141.9&&w.snow<.1){
      const moisture=.48+.35*Math.cos(t*.112+lon*1.7)+.17*Math.sin(t*.26-lat*3.4);
      const bank=clamp((moisture-(mon===5||mon===9?.51:.25))/.35);
      w.visibility=Math.min(w.visibility,270+13500*(1-bank)**3);
      if(w.visibility<1000){w.kind='霧';w.cloud=Math.max(w.cloud,91);w.humidity=Math.max(w.humidity,98);}
    }
  }
  w.fogAlert=w.visibility<1000;
  // No polar convoy or ice-class assumptions. A light, isolated February drift
  // off Kushiro is a hypothetical event, not a claim of an annual landfall.
  const okhotsk=clamp((lat-43.45)/.42)*clamp((lon-141.7)/1.1);
  const pacific=clamp((lon-143.36)/1.0)*clamp((lat-42.23)/.53)*clamp((43.68-lat)/.45);
  const day=(mon-1)*30.44+d.getUTCDate(),season=clamp((day-5)/31)*clamp((111-day)/33);
  if(s.dock||mon>4||!(season>0)||Math.max(okhotsk,pacific)<.03)return;
  const push=clamp(-Math.sin(w.windDir*rad)*.08+.12*Math.sin(lon*5+lat+t*.08)+.82,.5,1);
  const plume=s.season==='drift'?clamp((day-30)/7)*clamp((96-day)/24):0;
  const conc=season*push*Math.max(7.9*okhotsk,1.65*pacific*plume);
  if(conc<.08)return;
  const east=w.currentKt*Math.sin(w.currentDir*rad)-w.windMS*.036*Math.sin(w.windDir*rad)+(okhotsk>.4?.21:-.17);
  const north=w.currentKt*Math.cos(w.currentDir*rad)-w.windMS*.036*Math.cos(w.windDir*rad)-.19;
  w.pack={conc,driftKt:Math.hypot(east,north),driftDir:(Math.atan2(east,north)/rad+360)%360,
    size:(.45+.45*okhotsk)*(.64+.36*season),thickness:.12+.43*season*okhotsk,
    pressure:0,snow:.04,ships:[],name:okhotsk>.4?'オホーツク海':'道東沖・漂着例'};
}
export const packText=a=>a?a.name+' 流氷 '+a.conc.toFixed(1)+'/10・漂流 '+
  Math.round(a.driftDir%360)+'° '+a.driftKt.toFixed(1)+' kt（推定）':'';

// North-up plan of the actual scene actors, not an AIS or radar receiver.
export function fogDisplay(canvas,s,traffic){
  const c=canvas.getContext('2d'),r=116,axis=128;
  c.save();c.translate(axis,axis);
  c.clearRect(-128,-128,256,256);
  c.fillStyle='#042629';c.beginPath();c.arc(0,0,r,0,2*Math.PI);c.fill();
  c.strokeStyle='#478883';c.lineWidth=1.6;
  for(const radius of [r/3,r*2/3,r]){
    c.beginPath();c.arc(0,0,radius,0,2*Math.PI);c.stroke();
  }
  c.beginPath();c.moveTo(0,-r);c.lineTo(0,r);c.moveTo(-r,0);c.lineTo(r,0);c.stroke();
  const h=s.heading*rad;
  c.strokeStyle='#ffce79';c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(r*Math.sin(h),-r*Math.cos(h));c.stroke();
  c.fillStyle='#e1ffee';c.font='bold 22px sans-serif';c.textAlign='center';c.fillText('N',0,31-r);
  c.beginPath();c.arc(0,0,6,0,2*Math.PI);c.fill();
  c.fillStyle='#75ffc1';c.shadowBlur=8;c.shadowColor='#30df8b';
  for(const [x,z]of traffic){
    if(Math.hypot(x,z)>5556)continue;
    c.beginPath();c.arc(x*r/5556,z*r/5556,6,0,2*Math.PI);c.fill();
  }
  c.restore();
}
