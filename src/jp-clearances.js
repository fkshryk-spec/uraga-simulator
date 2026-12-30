// Published references for model comparisons, in metres. BRIDGES-JP.md
// distinguishes design heights, posted numbers and local transit limits.
// These are never predictions of actual clearance at the time of passage.
// bands = [full width centred on the bridge, reference height], inside out.
import {nagoyaBridges} from './nagoya-bridge.js';
const tokyo='https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/23500_dai_88kai_1-2_2#page=55';
const yokohama='https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/kousokudoro/kennsetushi.files/0011_20250924.pdf#page=7';
const tsurumi='https://www.city.yokohama.lg.jp/kurashi/machizukuri-kankyo/doro/kousokudoro/kennsetushi.files/0012_20250924.pdf#page=7';
const ondo='https://www.kaiho.mlit.go.jp/07kanku/senzaki/07_keiziban/pdf/ondo_no_seto.pdf';
const honshi='https://www.jb-honshi.co.jp/corp_index/company/integrated_report/pdf/2024_booklet_disclosure_03.pdf#page=1';
const kurushima='https://www.jb-honshi.co.jp/shimanami/about/shimanami/p07.html';
const channel='略最高高潮面からの航路高';
const design='設計上の桁下空間。基準面は未確認';
const unknown=url=>({height:null,datum:'桁下高は未確認',url});

export const jpClearances={
  ...Object.fromEntries(Object.values(nagoyaBridges).map(b=>[b.name,b])),
  '横浜ベイブリッジ':{height:55,datum:design,url:yokohama,bands:[[260,55]]},
  '鶴見つばさ橋':{height:49,datum:design,url:tsurumi,bands:[[450,49]]},
  'レインボーブリッジ':{height:52,datum:channel,url:tokyo,bands:[[250,52],[300,50],[380,48.5],[500,42.7]]},
  '東京ゲートブリッジ':{height:52.2,datum:channel,url:tokyo,bands:[[310,52.2]]},
  '東京湾アクアブリッジ':unknown('https://www.pref.chiba.lg.jp/doukei/aqualine/aqualinegaiyou/index.html'),
  'あけみ橋':unknown('https://www.city.koto.lg.jp/470208/machizukuri/dorohashi/hashiichiran/kowankyoku/16696.html'),
  '新末広橋':unknown('https://www.city.koto.lg.jp/470208/machizukuri/dorohashi/hashiichiran/kowankyoku/16693.html'),
  'ゆりかもめ高架橋':unknown('https://www.yurikamome.co.jp/company/about.html'),
  'りんかい線高架橋':unknown('https://www.twr.co.jp/about/tabid/176/Default.aspx'),

  '音戸大橋':{height:23.5,datum:'満潮時の桁下表示',url:ondo},
  '第二音戸大橋':{height:39,datum:'海保案内図の表示。基準面は未確認',url:ondo},
  '明石海峡大橋':{height:65,datum:channel,url:honshi},
  '大鳴門橋':{height:41,datum:channel,url:honshi},
  '北備讃瀬戸大橋':{height:65,datum:channel,url:'https://www.jb-honshi.co.jp/seto-ohashi/shoukai/6kyou5.html'},
  '南備讃瀬戸大橋':{height:65,datum:channel,url:'https://www.jb-honshi.co.jp/seto-ohashi/shoukai/6kyou6.html'},
  '来島海峡第一大橋':{height:36,girder:46,datum:channel,url:honshi,girderUrl:kurushima},
  '来島海峡第二大橋':{height:65,datum:channel,url:kurushima},
  '来島海峡第三大橋':{height:65,datum:channel,url:kurushima},
  '関門橋':{height:61,girder:63,datum:'水先人会の制限高',url:'https://www.kaiho.mlit.go.jp/07kanku/moji/sub_page/11_tunami/sub_page/03_guideline/Z1_guidelinedata/Z100_H250925.pdf#page=11',girderUrl:'https://www.kaiho.mlit.go.jp/07kanku/moji/sub_page/11_tunami/sub_page/03_guideline/Z1_guidelinedata/Z100_H250925.pdf#page=11'}
};
