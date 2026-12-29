// Independent chart planes: neither overlapping ports nor a change of area
// may change the longitude/latitude of an existing voyage.
const course=(label,route,starts,opts={})=>({
  label,route,direction:['外洋航行','Passage'],tz:'Asia/Tokyo',utc:9,domestic:true,long:true,starts,...opts
});
const international={domestic:false,civilOnly:true,tz:'UTC',utc:0};
const tokyo=['東京港沖','Tokyo'],sea=['外洋から','Offshore'],approach=['島の手前','Approach'];
// Local, editable scenario times. Port approaches are estimates, not a timetable.
export const ikiNight=[['2027-01-02',23,30],['2027-01-03',2,0],['2027-01-03',5,0]];
export function ikiEpoch(part=0){
  const [day,h,m]=ikiNight[part]??ikiNight[0];
  return Date.parse(day+'T00:00:00+09:00')+60000*(h*60+m);
}
export const nanseiStarts={
  0:['鹿児島新港 → 名瀬','Kagoshima → Naze'],
  1:['名瀬 → 亀徳','Naze → Kametoku'],
  2:['亀徳 → 和泊','Kametoku → Wadomari'],
  201:['和泊 → 与論','Wadomari → Yoron'],
  202:['与論 → 本部','Yoron → Motobu'],
  203:['本部 → 那覇','Motobu → Naha'],
  204:['那覇ふ頭 入港','Naha final approach']
};
export const nanseiIndex=part=>Math.max(0,Object.keys(nanseiStarts).indexOf(String(part)));
export const offshore={
  nansei:course(['鹿児島・沖縄航路','Kagoshima–Okinawa'],['鹿児島新港 → 名瀬 → 亀徳 → 和泊 → 与論 → 本部 → 那覇','Kagoshima → Naze → Kametoku → Wadomari → Yoron → Motobu → Naha'],nanseiStarts,{direction:['南航・7港','Southbound · 7 ports']}),
  tsushimaRun:course(['対馬コース','Tsushima'],['博多 → 厳原 → 比田勝','Hakata → Izuhara → Hitakatsu'],[['博多沖','Hakata'],['壱岐の東','East of Iki'],['厳原沖','Izuhara']]),
  ikiTsushima:course(['壱岐・対馬 深夜便','Iki & Tsushima · Night ferry'],
    ['博多 → 郷ノ浦新港 → 厳原','Hakata → Gonoura New Port → Izuhara'],
    [['博多出港','Hakata departure'],['郷ノ浦新港入港','Gonoura approach'],['厳原入港','Izuhara approach']],
    {direction:['深夜貨物便','Night freight ferry']}),
  sadoRun:course(['佐渡島コース','Sado'],['新潟 → 両津・小木','Niigata → Ryotsu or Ogi'],[['新潟 → 両津','Niigata → Ryotsu'],['新潟 → 小木','Niigata → Ogi'],['両津湾口','Ryotsu Bay']]),
  izuRun:course(['伊豆諸島コース','Izu Islands'],['大島 → 三宅島 → 御蔵島','Oshima → Miyake → Mikura'],[tokyo,['横須賀沖','Yokosuka'],['大島沖','Off Oshima']]),
  ogasawara:course(['小笠原コース','Ogasawara'],['東京 → 父島 → 母島','Tokyo → Chichijima → Hahajima'],[tokyo,sea,['父島沖','Chichijima']]),
  iwoto:course(['硫黄島コース','Ioto'],['父島 → 硫黄島沖','Chichijima → off Ioto'],[['父島沖','Chichijima'],sea,approach],{civilOnly:true}),
  minamitori:course(['南鳥島・最果てコース','Minamitorishima'],['東京 → 南鳥島沖','Tokyo → Minamitorishima'],[tokyo,sea,approach],{civilOnly:true}),
  aden:course(['アデン湾・IRTC','Gulf of Aden · IRTC'],['船団航行・東航／西航','Group transit'],[['東航','Eastbound'],['西航','Westbound'],['東航・中間点','Eastbound · midway']],international),
  redSea:course(['紅海・黒海縦断','Red Sea to Black Sea'],['ジブチ → スエズ → クリミア沖','Djibouti → Suez → off Crimea'],[['ジブチ','Djibouti'],['スエズ南口','Suez'],['ダーダネルス南口','Dardanelles']],international),
  blackFree:course(['黒海・アゾフ海','Black Sea & Sea of Azov'],['ボスポラス → オデーサ沖 → ケルチ → アゾフ海','Bosphorus → Odesa → Kerch → Azov'],[['ボスポラス北口','Bosphorus'],['オデーサ沖','Off Odesa'],['ケルチ海峡南口','Kerch Strait']],{...international,free:true,direction:['自由航行','Free sailing']})
};
// Separate northing bands keep the original projections unchanged.
// Each voyage uses a local equirectangular chart centred on its mean latitude.
const bands=[[140,32],[36,28],[34.5,44],[49,13.2],[129,29]];
export function voyageProjection(id){
  const n=({redSea:1,blackFree:2,aden:3,nansei:4})[id]??0;
  const [x,y]=bands[n],base=n&&n!==4?4800000:1550000,offset=n===4?-2800000:n===2?-2600000:n===3?2700000:0,scale=111320*Math.cos(y*Math.PI/180);
  return {local:(lon,lat)=>({x:offset+(lon-x)*scale,z:base+(y-lat)*110950}),
    inverse:({x:u,z:v})=>({lon:x+(u-offset)/scale,lat:y-(v-base)/110950})};
}
const nansei=voyageProjection('nansei'),japan=voyageProjection('izuRun'),world=voyageProjection('redSea'),black=voyageProjection('blackFree'),aden=voyageProjection('aden');
export const offshorePosition=p=>(p.z<=2500000?(p.x<-2000000?nansei:japan):p.x< -1700000?black:p.x>2000000?aden:world).inverse(p);
