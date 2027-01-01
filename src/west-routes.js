// Approximate training tracks, [longitude, latitude] in decimal degrees.
// NOT fairway boundaries, AIS trails, cleared soundings or sailing directions.
// Historical comparison only: 国土交通省 国土数値情報 航路 C20-59L (1984)
// https://nlftp.mlit.go.jp/ksj/gmlold/datalist/gmlold_KsjTmplt-C20.html
// JCG Bisan westbound flow and Kurushima western approach information:
// https://www6.kaiho.mlit.go.jp/bisan/info/tab/tokuchou.htm
// https://www.kaiho.mlit.go.jp/06kanku/safety/kurushima-keiroshitei.html
// https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2025.pdf#page=19
import {ondoRoute} from './ondo.js';
import {kurushimaTracks} from './kurushima.js';
import {etajimaRoutes} from './etajima-water.js';
import {bisanPorts} from './bisan-ports.js';
const reverse=points=>points.slice().reverse();
const akashi=[
  [135.132,34.557],[135.089,34.582],[135.0507,34.6045],
  [135.01,34.6271],[134.979,34.6254],[134.926,34.618]
];
const harima=[[134.856,34.582],[134.302,34.391],[134.269,34.388]];
// East lane, northern half → northern westbound lane under the Seto bridge.
const bisan=[
  [134.2213,34.404],[134.1359,34.436],[134.0568,34.4474],
  [134.0098,34.4268],[133.9308,34.412],[133.8376,34.3822],
  [133.823,34.3783],[133.807,34.378],[133.791,34.376],
  [133.7657,34.3647],[133.6817,34.3393],[133.6217,34.312],
  [133.584,34.299]
];
const hiuchi=[
  [133.551,34.289],[133.479,34.253],[133.386,34.169],[133.346,34.15],
  [133.264,34.143],[133.223,34.14],[133.16,34.134],[133.102,34.099],[133.065,34.093]
];
// Stay north of the two western AIS marks when coming from Naka Suido,
// south of them when coming from Nishi Suido. No segment cuts the B line.
const middleTrack=reverse(kurushimaTracks.middle).concat([[132.894,34.1603],[132.87,34.155]]);
const nishi=reverse(kurushimaTracks.west).concat([[132.894,34.1528],[132.87,34.15]]);
const aki=[
  [132.805,34.105],[132.745,34.091],[132.648,34.071],
  [132.591,34.05],[132.562,34.038],[132.493,34.025],[132.472,34.027],
  [132.461,34.043],[132.438,34.063],[132.424,34.079]
];
// Round Etajima via Hiroshima Bay and approach Kure from the north.
// Start/end offshore. No locks, berths, depth guarantee or port clearance.
const bay=[
  [132.359,34.082],[132.337,34.113],[132.332,34.174],
  [132.34,34.237],[132.353,34.275],[132.355,34.302],
  [132.398,34.3232],[132.468,34.338],[132.4775,34.325]
];
const kure=[
  [132.486,34.313],[132.493,34.3],[132.506,34.2845],[132.508,34.266],
  [132.507,34.245],[132.513,34.236],[132.526,34.235],[132.536,34.236],[132.5455,34.2372]
];
const hiroshima=[[132.4694,34.347],[132.4694,34.338],[132.479,34.325],...kure];
const approach=[...akashi,...harima,...bisan,...hiuchi];
// Stop the long training track offshore without moving the Kure departure.
const westCoast=[...aki,...bay,...kure.slice(0,-1),[132.5448,34.2363]];
const iyo=[
  [132.403,34.079],[132.445,34.067],[132.472,34.041],[132.479,34.008],[132.485,33.969],
  [132.4836,33.956],[132.484,33.933],[132.47,33.902],[132.377,33.837],[132.265,33.837],[132.203,33.821],
  [132.141,33.808],[132.108,33.764],[132.011,33.748],[131.908,33.758],
  [131.684,33.787],[131.461,33.817],[131.256,33.849],[131.13,33.886]
];
const kanmon=[
  [131.103,33.904],[131.06,33.946],[131.027,33.968],
  [131.005,33.978],[130.988,33.9755],[130.974,33.9695],[130.9602,33.9644],
  [130.948,33.953],[130.940,33.9451],[130.929,33.9185],
  [130.926,33.9125],[130.9223,33.9094],[130.912,33.9068],
  // Remain east of Mutsure-jima between the port and starboard marks.
  [130.905,33.9072],[130.900,33.9095],[130.895,33.9140],[130.8875,33.9240],
  [130.881,33.9315],[130.871,33.9400],[130.867,33.9475],[130.867,33.9540],
  [130.871,33.960],[130.8785,33.9685],[130.881,33.974],[130.881,33.997],[130.881,34.018]
];

const route=(name,en,points,westPoints)=>({name,en,points,...(westPoints?{westPoints}:{})});
export const westRoutes={
  akashiKure:route('明石海峡 → 呉港（備讃・来島）','Akashi to Kure via Bisan and Kurushima',
    [...approach,...middleTrack,...westCoast],[...approach,...nishi,...westCoast]),
  kureKanmon:route('呉港 → 伊予灘 → 関門海峡','Kure to Kanmon via Iyo Nada',
    [...reverse(kure),...reverse(bay),...iyo,...kanmon]),
  akashi:route('明石海峡・西航','Akashi westbound',akashi),
  bisan:route('備讃瀬戸・西航','Bisan Seto westbound',bisan),
  kurushima:route('来島海峡・西航','Kurushima westbound',middleTrack,nishi),
  kurushimaEast:route('来島海峡・東航','Kurushima eastbound',reverse(middleTrack),reverse(nishi)),
  kanmon:route('関門海峡・西航','Kanmon westbound',kanmon),
  hiroshima:route('広島湾 → 呉港','Hiroshima Bay to Kure',hiroshima),
  ondoKure:ondoRoute,
  ...etajimaRoutes,
  ...bisanPorts
};

// Visual approximations of suspended spans. Point is the centre of the
// main span. Bearing follows the deck axis, not the course of the vessel.
// Navigation heights are schematic; no tidal clearance check is implied.
// https://www.jb-honshi.co.jp/corp_index/company/integrated_report/pdf/2024_booklet_disclosure_03.pdf#page=1
// https://www.qsr.mlit.go.jp/content/900007421.pdf#page=20
// https://www.mlit.go.jp/policy/shingikai/content/002048306.pdf#page=41
// https://corp.w-nexco.co.jp/corporate/release/hq/h25/0912/
// Deck axes approximated from 国土地理院 地理院地図Vector (experimental_bvmap, z13).
// https://github.com/gsi-cyberjapan/gsimaps-vector-experiment
const bridge=(name,en,point,bearing,span,clearance,length,tower)=>({name,en,point,bearing,span,clearance,length,tower});
export const westBridges=[
  bridge('明石海峡大橋','Akashi Kaikyo',[135.021,34.6168],35.5,1991,65,3911,297),
  bridge('大鳴門橋','Onaruto',[134.6504,34.2386],69.6,876,41,1629,144),
  bridge('北備讃瀬戸大橋','Kita Bisan Seto',[133.821,34.3771],164.6,990,65,1538,184),
  bridge('南備讃瀬戸大橋','Minami Bisan Seto',[133.8256,34.3632],164.6,1100,65,1648,194),
  // 本四高速「来島海峡大橋」第一大橋の桁下高、略最高高潮面上。https://www.jb-honshi.co.jp/shimanami/about/shimanami/p07.html
  bridge('来島海峡第一大橋','Kurushima I',[133.0107,34.1252],65.5,600,46,960,149),
  bridge('来島海峡第二大橋','Kurushima II',[132.9985,34.1206],65.5,1020,65,1515,184),
  bridge('来島海峡第三大橋','Kurushima III',[132.9836,34.1149],65.5,1030,65,1570,184),
  bridge('関門橋','Kanmon',[130.9593,33.9614],122.49,712,61,1068,140.8)
];
