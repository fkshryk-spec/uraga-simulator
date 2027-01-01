import {sadoStarts} from './sado-ports.js';
import {izuStarts} from './izu-ports.js';
import {callStarts} from './amami-calls.js';
import {taneStarts} from './tane-route.js';
import {nahaPart,nahaTitle,yamatoPart,yamatoTitle} from './naha-approach.js';
// Independent chart planes: neither overlapping ports nor a change of area
// may change the longitude/latitude of an existing voyage.
const course=(label,route,starts,opts={})=>({
  label,route,direction:['外洋航行','Passage'],tz:'Asia/Tokyo',utc:9,domestic:true,long:true,starts,...opts
});
const international={domestic:false,civilOnly:true,tz:'UTC',utc:0};
const tokyo=['東京港沖','Tokyo'],sea=['外洋から','Offshore'],approach=['島の手前','Approach'];
// Local, editable scenario times. Port approaches are estimates, not a timetable.
export const ikiNight=[['2027-01-02',23,30],['2027-01-03',2,0],['2027-01-03',5,0]];
Object.assign(ikiNight,{144:['2019-12-01',0,30],145:['2019-12-01',2,35],146:['2019-12-01',5,15]});
export const viaAshibe=part=>part===144||part===145||part===146;
export function ikiEpoch(part=0){
  const [day,h,m]=ikiNight[part]??ikiNight[0];
  return Date.parse(day+'T00:00:00+09:00')+60000*(h*60+m);
}
export const offshore={
  ryukyu:course(['奄美・沖縄航路','Amami / Okinawa'],
    ['鹿児島新港 → 奄美群島 → 本部 → 那覇','Kagoshima → Amami Islands → Motobu → Naha'],
    {0:['鹿児島新港出港','Kagoshima departure'],1:['名瀬港入港','Naze approach'],2:['亀徳港入港','Kametoku approach'],
      140:['和泊港入港','Wadomari approach'],141:['与論港・供利入港','Yoron · Tomori approach'],142:['本部港入港','Motobu approach'],143:['那覇港入港（北側）','Naha approach (north)'],[nahaPart]:nahaTitle,[yamatoPart]:yamatoTitle,...callStarts,
      181:['桜島フェリー　鹿児島本港 → 桜島港','Sakurajima Ferry · Kagoshima → Sakurajima'],
      182:['桜島フェリー　桜島港 → 鹿児島本港','Sakurajima Ferry · Sakurajima → Kagoshima'],...taneStarts},
    {direction:['南航','Southbound']}),
  syowa:course(['南極・昭和基地','Antarctica · Syowa'],
    ['横須賀 → フリーマントル → 昭和基地沖','Yokosuka → Fremantle → Syowa'],
    [['横須賀出港','Yokosuka departure'],['フリーマントル出港','Fremantle departure'],['南緯55°・初氷山','55°S · first iceberg'],['定着氷・ラミング','Fast ice · ramming'],['昭和基地沖接岸前','Syowa approach']],
    {...international,direction:['南極観測航海','Antarctic expedition']}),
  tsushimaRun:course(['対馬コース','Tsushima'],['博多 → 厳原 → 比田勝','Hakata → Izuhara → Hitakatsu'],[['博多沖','Hakata'],['壱岐の東','East of Iki'],['厳原沖','Izuhara']]),
  ikiTsushima:course(['壱岐・対馬 貨物フェリー','Iki & Tsushima · Freight ferry'],
    ['博多 → 芦辺／郷ノ浦 → 厳原','Hakata → Ashibe / Gonoura → Izuhara'],
    {0:['郷ノ浦経由 · 博多出港','Via Gonoura · Hakata'],1:['郷ノ浦新港入港','Gonoura approach'],2:['郷ノ浦経由 · 厳原入港','Via Gonoura · Izuhara'],
      144:['芦辺経由 · 博多出港','Via Ashibe · Hakata'],145:['芦辺港入港','Ashibe approach'],146:['芦辺経由 · 厳原入港','Via Ashibe · Izuhara']},
    {direction:['島の貨物便','Island freight']}),
  sadoRun:course(['佐渡島コース','Sado'],['新潟 ↔ 両津・直江津 ↔ 小木','Niigata ↔ Ryotsu / Naoetsu ↔ Ogi'],Object.assign([['新潟 → 両津','Niigata → Ryotsu'],['新潟 → 小木（自由練習）','Niigata → Ogi (practice)'],['両津湾口','Ryotsu Bay']],sadoStarts)),
  izuRun:course(['伊豆諸島コース','Izu Islands'],['大島 → 三宅島 → 御蔵島','Oshima → Miyake → Mikura'],Object.assign([tokyo,['横須賀沖','Yokosuka'],['大島沖','Off Oshima']],izuStarts,{350:['新島・模擬着浜（輸送艦80m級）','Niijima · beach exercise (80 m transport)']})),
  ogasawara:course(['小笠原コース','Ogasawara'],['東京 → 父島 → 母島','Tokyo → Chichijima → Hahajima'],[tokyo,sea,['父島沖','Chichijima']]),
  iwoto:course(['硫黄島コース','Ioto'],['父島 → 硫黄島沖','Chichijima → off Ioto'],[['父島沖','Chichijima'],sea,approach],{civilOnly:true}),
  minamitori:course(['南鳥島・最果てコース','Minamitorishima'],['東京 → 南鳥島沖','Tokyo → Minamitorishima'],[tokyo,sea,approach],{civilOnly:true}),
  aden:course(['アデン湾・IRTC','Gulf of Aden · IRTC'],['船団航行・東航／西航','Group transit'],[['東航','Eastbound'],['西航','Westbound'],['東航・中間点','Eastbound · midway']],international),
  redSea:course(['紅海・黒海縦断','Red Sea to Black Sea'],['ジブチ → スエズ → クリミア沖','Djibouti → Suez → off Crimea'],[['ジブチ','Djibouti'],['スエズ南口','Suez'],['ダーダネルス南口','Dardanelles']],international),
  blackFree:course(['黒海・アゾフ海','Black Sea & Sea of Azov'],['ボスポラス → オデーサ沖 → ケルチ → アゾフ海','Bosphorus → Odesa → Kerch → Azov'],[['ボスポラス北口','Bosphorus'],['オデーサ沖','Off Odesa'],['ケルチ海峡南口','Kerch Strait']],{...international,free:true,direction:['自由航行','Free sailing']})
};
// Separate northing bands keep the original projections unchanged.
// Each voyage uses a local equirectangular chart centred on its mean latitude.
const bands=[[140,32],[36,28],[34.5,44],[49,13.2]];
// Three local metric charts joined continuously over the open ocean.
// Piecewise eastings keep parallels straight; each endpoint uses its own
// metres per degree. Actual mileage between waypoints is computed on Earth.
function axis(origin,rows){
  let from=origin,offset=0;
  const scales=rows.map(([until,k])=>{
    const a={from,offset,k,until,end:offset+(until-from)*k};
    offset=a.end;from=until;return a;
  });
  return {
    local(value){const a=scales.find(r=>value<=r.until);return a.offset+(value-a.from)*a.k;},
    inverse(value){const a=scales.find(r=>value<=r.end);return a.from+(value-a.offset)/a.k;}
  };
}
const east=axis(39.615,[[41,40004],[55,48300],[108,53000],[114,72500],[117,94432],[125,109000],[134,106000],[Infinity,90945]]);
const north=axis(-69.005,[[-67,111551],[-36,111285],[-28,110888],[25,110635],[Infinity,110946]]);
const antarctic={
  local:(lon,lat)=>({x:east.local(lon),z:-1000000-north.local(lat)}),
  inverse:({x,z})=>({lon:east.inverse(x),lat:north.inverse(-1000000-z)})
};
export function voyageProjection(id){
  if(id==='syowa')return antarctic;
  const n=({redSea:1,blackFree:2,aden:3})[id]??0;
  const [x,y]=bands[n],base=n?4800000:1550000,offset=n===2?-2600000:n===3?2700000:0,scale=111320*Math.cos(y*Math.PI/180);
  return {local:(lon,lat)=>({x:offset+(lon-x)*scale,z:base+(y-lat)*110950}),
    inverse:({x:u,z:v})=>({lon:x+(u-offset)/scale,lat:y-(v-base)/110950})};
}
const japan=voyageProjection('izuRun'),world=voyageProjection('redSea'),black=voyageProjection('blackFree'),aden=voyageProjection('aden');
export const offshorePosition=p=>(p.z< -800000?antarctic:p.z<=2500000?japan:p.x< -1700000?black:p.x>2000000?aden:world).inverse(p);
