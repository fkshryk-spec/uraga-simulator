// Civil round-trip illustrations. Coordinates in [longitude, latitude].
// Hubs: OurAirports airports.csv (public domain). Bend points are estimates,
// not fixes, flight plans, an airspace service or a list of scheduled flights.
import hubs from '../data/air-hubs.json' with {type:'json'};

export const airHubs=hubs;
export const airCities={
  HND:'羽田',NRT:'成田',KIX:'関西',ICN:'仁川',HKG:'香港',LHR:'ロンドン',FRA:'フランクフルト',
  CDG:'パリ',AMS:'アムステルダム',SIN:'シンガポール',DEL:'デリー',DXB:'ドバイ',IST:'イスタンブール',
  SYD:'シドニー',JFK:'ニューヨーク',LAX:'ロサンゼルス',SEA:'シアトル',SFO:'サンフランシスコ',
  YVR:'バンクーバー',ATL:'アトランタ',GRU:'サンパウロ',JNB:'ヨハネスブルク',BKK:'バンコク',
  TPE:'台北',BNE:'ブリスベン',KUL:'クアラルンプール',AKL:'オークランド',MEX:'メキシコシティ',
  CGK:'ジャカルタ',SCL:'サンティアゴ',HNL:'ホノルル',CPT:'ケープタウン',NBO:'ナイロビ',
  CAI:'カイロ',DOH:'ドーハ',MIA:'マイアミ',MAD:'マドリード',PEK:'北京',PVG:'上海',YYZ:'トロント',
  ZRH:'チューリッヒ',FCO:'ローマ'
};

// Japan → Europe via Alaska and Greenland. Return via the southern Caucasus,
// Central Asia, China and the Yellow Sea. The two hand-drawn corridors avoid
// Russia and Ukraine even with the seasonal displacement below.
// https://www.aviationwire.jp/archives/246092
// https://travel.watch.impress.co.jp/docs/news/1393102.html
const north=[[148,38],[162,44],[176,50],[-165,57],[-150,64],[-125,72],[-90,77],[-56,73],[-28,66],[-13,59]];
const south=[[12,48],[20,45],[29,40],[39,39],[48,39],[60,40],[74,40],[87,38],[103,37],[116,36],[124,35],[130,35]];
const pacific=[[147,38],[162,44],[176,49],[-166,54],[-148,58]];
const westPacific=[[-144,54],[-164,51],[179,47],[161,41],[148,37]];
export const airPairs=[
  ['HND','LHR',north,south],['HND','CDG',north,south],['HND','FRA',north,south],['NRT','AMS',north,south],
  ['HND','JFK',[...pacific,[-124,58],[-100,52]], [[-94,50],[-117,55],...westPacific]],
  ['HND','LAX',[[152,37],[177,42],[-161,42],[-139,39]],[[-136,43],[-158,46],[179,45],[154,39]]],
  ['HND','SFO',[[154,39],[177,44],[-161,45],[-141,42]],[[-144,46],[-165,48],[177,46],[154,40]]],
  ['HND','SEA',pacific,westPacific],['NRT','YVR',pacific,westPacific],
  ['NRT','HNL',[[158,32],[180,28]],[[-177,32],[158,35]]],
  ['HND','SIN',[[132,30],[124,20],[114,10]],[[114,7],[121,16],[130,26]]],
  ['HND','BKK',[[128,30],[115,24],[106,19]]],['HND','SYD',[[143,18],[148,0],[151,-18]]],
  ['HND','ICN',[[135,36],[131,37]]],['NRT','TPE',[[132,31],[125,27]]],
  ['KIX','PVG',[[130,33],[126,31]]],['KIX','HKG',[[127,30],[120,25]]],
  ['ICN','LAX',[[135,36],...pacific.slice(0,3),[-155,46],[-136,42]],[[-138,45],[-161,48],[178,47],[157,41],[137,36]]],
  ['PEK','SIN',[[115,28],[112,16],[106,5]]],['TPE','HKG',[[118,23]]],
  ['HKG','LHR',[[102,29],[85,35],[66,38],[49,39],[37,39],[25,42],[12,47]],south.slice(0,-3)],
  ['SIN','LHR',[[95,14],[80,26],[63,38],[48,39],[35,39],[20,44],[11,48]],[[13,47],[26,41],[39,39],[58,39],[75,30],[90,18]]],
  ['SIN','SYD',[[116,-9],[131,-22],[144,-29]]],['SIN','CGK',[[105,-2]]],
  ['SIN','KUL',[[102,2]]],['KUL','BNE',[[116,-5],[131,-17],[144,-23]]],
  ['DEL','DXB',[[69,26],[61,24]]],['DEL','LHR',[[68,37],[52,39],[38,39],[24,42],[10,47]]],
  ['DXB','JNB',[[48,12],[42,0],[34,-14]]],['DOH','NBO',[[46,17],[42,7]]],
  ['IST','CAI',[[29,36]]],['IST','FCO',[[21,41]]],['FRA','ZRH',[[8,48.5]]],
  ['LHR','JFK',[[-14,53],[-33,53],[-53,49]],[[-56,46],[-37,50],[-18,51]]],
  ['CDG','YYZ',[[-19,53],[-40,54],[-62,49]],[[-60,47],[-39,51],[-15,51]]],
  ['AMS','ATL',[[-17,53],[-40,51],[-65,43]]],['LHR','CPT',[[7,32],[13,11],[15,-13]]],
  ['MAD','GRU',[[-14,28],[-23,11],[-34,-6]]],['JFK','LAX',[[-90,41],[-105,38]]],
  ['ATL','MEX',[[-90,28],[-96,23]]],['MIA','GRU',[[-66,12],[-57,-5]]],
  ['LAX','AKL',[[-134,18],[-151,0],[-167,-20]]],['SYD','SCL',[[172,-48],[-157,-59],[-121,-60],[-91,-51]],
    [[-92,-47],[-120,-55],[-149,-54],[177,-45]]]
];

const rad=Math.PI/180;
const delta=(a,b)=>((b-a+540)%360)-180;
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x));

// A deliberately bounded jet-stream model. West-to-east, stronger and
// farther equatorward in winter. North/south seasons swap at the equator.
// https://www.noaa.gov/jetstream/global/jet-stream
function weather(lat,month,wind){
  const winter=Math.cos(month*Math.PI/6)*Math.sign(lat);
  const core=42-8*winter;
  const influence=Math.exp(-(((Math.abs(lat)-core)/18)**2));
  return {winter,westerly:(122+42*winter)*influence*wind};
}

function leg(start,end,controls,month,wind){
  const direct=[hubs[start],...controls,hubs[end]];
  const points=direct.map(([lon,lat],i)=>{
    if(i===0||i===direct.length-1)return [lon,lat];
    const {winter,westerly}=weather(lat,month,wind);
    const east=delta(direct[i-1][0],direct[i+1][0])>0;
    // Eastbound tracks approach the core; westbound ones offset away.
    const side=Math.sign(lat)||1;
    const offset=side*clamp(-.52*winter+(east?-.58:.72)*westerly/120,-1.25,1.25);
    const scale=Math.min(1,(Math.abs(delta(direct[i-1][0],lon))+Math.abs(delta(lon,direct[i+1][0])))/22);
    return [lon,lat+scale*offset];
  });
  const samples=[{lon:points[0][0],lat:points[0][1],km:0,hours:0}];
  for(let i=1;i<points.length;i++){
    const [x,y]=points[i-1],dx=delta(x,points[i][0]),dy=points[i][1]-y;
    const steps=Math.ceil(Math.max(1,Math.abs(dx),Math.abs(dy)));
    for(let n=1;n<=steps;n++){
      const prev=samples.at(-1),lat=y+dy*n/steps,lon=prev.lon+dx/steps;
      const mid=(prev.lat+lat)/2,ex=dx/steps*Math.cos(mid*rad),magnitude=Math.hypot(ex,dy/steps);
      const distance=magnitude*rad*6371;
      const speed=880+weather(mid,month,wind).westerly*ex/(magnitude||1);
      samples.push({lon,lat,km:prev.km+distance,hours:prev.hours+distance/speed,speed});
    }
  }
  const {hours,km}=samples.at(-1);
  return {start,end,samples,hours,km};
}

export function airTrip(pair,month=0,wind=1){
  const [a,b,out,inward]=pair;
  const outward=leg(a,b,out,month,wind);
  const home=leg(b,a,inward||[...out].reverse(),month,wind);
  return {outward,home,hours:outward.hours+home.hours};
}

export function flightAt(trip,hours){
  const returning=hours>=trip.outward.hours;
  const part=returning?trip.home:trip.outward;
  const t=clamp(returning?hours-trip.outward.hours:hours,0,part.hours);
  const points=part.samples;
  let i=1;
  while(i<points.length-1&&points[i].hours<t)i++;
  const p=points[i-1],q=points[i],ratio=(t-p.hours)/(q.hours-p.hours||1);
  return {part,returning,lon:p.lon+(q.lon-p.lon)*ratio,lat:p.lat+(q.lat-p.lat)*ratio,
    km:p.km+(q.km-p.km)*ratio,speed:q.speed,from:p,to:q};
}
