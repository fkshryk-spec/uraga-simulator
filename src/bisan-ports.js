// lon/lat in decimal degrees. The lines are approximate exercises across
// the existing Seto water, not tracks for navigation or observed traffic.
// 港則法施行規則 別表第二 水島港 港内航路
// https://laws.e-gov.go.jp/law/323M40000800029
// Offsets in true degrees/metres from 水島信号所 (34°28′43″ N 133°45′31″ E)
// and 太濃地島 (34°26′52″ N 133°45′12″ E), respectively 282/875,
// 35/1075, 97/1090 and 271/1285, 2/1140, 89/275. Close along the shared
// Mizushima traffic route gate (vertices 1, port limit corner, 13).
export const mizushimaInner=[
  [133.7492941,34.4802507],[133.7600436,34.4557158],[133.7651058,34.4465797],
  [133.7704174,34.4413329],[133.7703021,34.4412407],[133.7615415,34.4421958],
  [133.7563254,34.4478210],[133.7537663,34.4580482],[133.7446251,34.4788125]
];
// 六管区水路通報 令和6年10項 / 令和3年510項 (no №6 in the published set).
// 灯台表第1巻 2024年追加表第2号 4254: Fl(2) G 6s for №1.
// For the other buoys do not invent a rhythm. Render their daytime profiles
// and mark the missing characteristic in the inventory.
const markNotice='https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2024/2402.pdf#page=2';
export const mizushimaBuoys=[
  [1,45.7,26.5],[2,45.9,26.8],[3,45.4,26.9],[4,45.6,27.3],
  [5,45.2,27.5],[7,44.7,28.7],[8,45,28.8]
].map(([id,x,y])=>({
  name:'水島港港内航路第'+id+'号灯浮標',id,type:'buoy',lon:133+x/60,lat:34+y/60,
  color:id%2?'green':'red',precision:'0.1′',
  source:id===3?'https://www1.kaiho.mlit.go.jp/KAN6/tuho/bkn/2021/2147.pdf#page=2':markNotice,
  ...(id===1?{rhythm:'Fl(2) G 6s',lightColor:'green',flashes:2,period:6,
    lightSource:'https://www1.kaiho.mlit.go.jp/shoshi/toudai/%282024%291-02txt.pdf'}:
    {rhythm:'灯質未確認 / unverified light',unverifiedLight:true})
}));

// 瀬戸内海水路誌 追補 pp.226,235,238. Use the northbound half on the
// approach from Bisan North and pass north of the Nochi islands for Tamashima.
// https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/103/103-2023-06.pdf#page=14
const mizushimaApproach=[
  [133.9308,34.412],[133.8376,34.3822],[133.823,34.3783],[133.814,34.378],
  [133.809,34.38],[133.8032,34.387],[133.7952,34.4063],
  [133.7835,34.4252],[133.7672,34.4422],[133.762,34.4474],[133.757,34.4582]
];
// From the east of 岡山第1号灯浮標 through the gap between ツブシ礁 and 鼻面埼.
export const okayamaChannel=[
  [134.064,34.568],[134.059,34.581],[134.049,34.586],[134.044,34.593],
  [134.038,34.599],[134.026,34.602],[134.0125,34.600],[134.003,34.599],
  [133.992,34.5983],[133.98,34.5978],[133.975,34.598]
];
// Exercise circles only. Neither designated anchorages nor surveyed depths.
export const bisanAnchorages=[
  {name:'岡山水道沖・演習錨地（推定）',en:'Okayama approach · practice anchorage (est.)',lon:134.073,lat:34.559,radius:450,estimated:true},
  {name:'岡山港・演習錨地（推定）',en:'Okayama · practice anchorage (est.)',lon:134.004,lat:34.606,radius:270,estimated:true}
];
const route=(name,en,points)=>({name,en,points});
const takamatsuPort=[[134.052,34.355],[134.0534,34.36],[134.0533,34.3635]];
const east=['備讃瀬戸東航路','Bisan East'],inner=['水島港内航路南口','Mizushima inner channel · S entrance'];
export const bisanStarts={
  mizushima:[east,inner,['水島地区手前','Approach to Mizushima']],
  tamashima:[east,inner,['玉島地区手前','Approach to Tamashima']],
  okayama:[['備讃瀬戸北航路','Bisan North'],['岡山水道入口','Okayama Suido entrance'],['岡山港手前','Approach to Okayama']],
  uno:[['高松港','Takamatsu'],['宇高東航路北口','Uko East · N end'],['宇野港手前','Approach to Uno']],
  takamatsu:[['宇野港','Uno'],['宇高西航路南口','Uko West · S end'],['高松港手前','Approach to Takamatsu']]
};
export const bisanPorts={
  mizushima:route('水島航路 → 水島港・水島地区','Mizushima route to Mizushima',[
    ...mizushimaApproach,[133.7524,34.470],[133.7488,34.480],[133.748,34.486]
  ]),
  tamashima:route('水島航路 → 水島港・玉島地区','Mizushima route to Tamashima',[
    ...mizushimaApproach,[133.748,34.462],[133.727,34.465],[133.708,34.471],
    [133.694,34.475],[133.684,34.48],[133.674,34.482]
  ]),
  uno:route('高松港 → 宇高東航路 → 宇野港','Takamatsu to Uno via Uko East',[
    ...takamatsuPort,[134.045,34.374],[134.012,34.389],
    [133.988574,34.40313],[133.985748,34.427702],[133.973089,34.448154],
    [133.966,34.451],[133.957,34.451],[133.953,34.456],[133.9516,34.463],
    [133.949,34.471],[133.949,34.48],[133.951,34.4885]
  ]),
  takamatsu:route('宇野港 → 宇高西航路 → 高松港','Uno to Takamatsu via Uko West',[
    [133.951,34.4885],[133.947,34.479],[133.946,34.47],[133.949,34.463],[133.948,34.453],
    [133.941283,34.430295],[133.948324,34.404494],[133.983235,34.39224],
    [134.016,34.381],[134.046,34.372],...takamatsuPort.slice().reverse()
  ]),
  okayama:route('備讃瀬戸 → 岡山水道 → 岡山港','Bisan Seto via Okayama Suido to Okayama',[
    [133.8376,34.3822],[133.823,34.3783],[133.812,34.378],[133.806,34.376],
    [133.8045,34.372],[133.806,34.365],[133.809,34.360],[133.826,34.366],
    [133.853,34.383],[133.935,34.405],[134.014,34.421],[134.029,34.427],
    [134.024,34.466],[134.028,34.497],[134.0255,34.506],[134.03,34.523],
    [134.056,34.544],...okayamaChannel
  ])
};
