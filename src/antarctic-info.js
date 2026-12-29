// Station reference point, not a quay. Map labels use the active voyage plane.
export const station={id:'syowa',name:'昭和基地',en:'Syowa Station',lat:-(69+25/3600),lon:39+35/60+1/3600};
export const treatyArea=lat=>Number.isFinite(lat)&&lat< -60&&lat>=-90;
const env='https://www.env.go.jp/nature/nankyoku/kankyohogo/';
const imo='https://www.imo.org/en/ourwork/';
export const antarcticLaw=[
  ['南極条約','南緯60度より南が対象です。南極を平和のために利用し、科学調査の自由を守ります。','環境省',env+'database/jyouyaku/giteisyo/pdf/nankyoku_jouyaku.pdf'],
  ['環境保護議定書','南極を自然保護地域とし、活動前に環境への影響を評価します。','環境省',env+'kankyou_hogo/pdf/jyouyaku/protocol_j.pdf'],
  ['MARPOL 特別海域','油の排出は原則禁止。ごみや汚水の排出条件は、種類や処理方法、場所で異なります。','IMO',imo+'environment/pages/special-areas-marpol.aspx'],
  ['極地コード','対象船には極海域での運航に応じた証書や運航マニュアルなどが必要です。','IMO',imo+'safety/pages/polar-code.aspx']
];
export function stationConditions(s={}){
  const w=s.weatherNow;
  const when=w&&w.date.slice(0,16).replace('T',' ')+' UTC';
  const forecast=w?(s.weatherSource==='forecast'?'予報':'保存予報・推定'):'予報欠測';
  const weather=w?w.temperature.toFixed(1)+' °C　風向 '+w.windDirection+'°　'+w.windSpeed.toFixed(1)+' m/s':'天候は推定です。';
  const extent=s.iceExtent==null?'欠測':(s.iceExtent/10000).toLocaleString('ja-JP')+'万 km²';
  return [
    [forecast+(w?'　'+when:''),weather,'Open-Meteo','https://open-meteo.com/'],
    ['南極の海氷域'+(s.iceDate?'　'+s.iceDate:''),extent+'。基地付近の氷厚・分布は推定です。','NSIDC','https://nsidc.org/data/g02135/versions/4'],
    ['白夜','例年11月下旬から1月下旬にかけて、夜も太陽が沈みません。','極地研','https://nipr-blog.nipr.ac.jp/jare/20211121post-188.html'],
    ['ブリザード','強い風で雪が舞い、見通しが悪くなります。ゲーム内の吹雪は模擬です。','気象庁','https://ds.data.jma.go.jp/antarctic/ant_yogo.html'],
    ['磁気コンパス','真北と磁北のずれは場所と時期で変わります。計器の方位は真北基準です。','NOAA','https://www.ncei.noaa.gov/products/world-magnetic-model/accuracy-limitations-error-model']
  ];
}
