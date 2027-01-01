// Selected comparisons from the 2014 Tokyo port plan. These are not weights
// for the routing graph. Do not infer matches for ambiguous port names.
const tokyoNM=new Map([
  ['HHE',448],['HIJ',483],['HKT',818],['IWK',477],['KWS',22],['NAH',878],
  ['NGO',223],['OSA',371],['SBS',534],['TMK',562],['UKB',365],['YKK',221],['YOK',24]
]);
const jcg='https://www1.kaiho.mlit.go.jp/';
const publications=[
  ['水路図誌使用の手引 2026年6月 p.7','JCG publications guide · Jun 2026, PDF p.7',jcg+'pic/zushitebiki_20260605.pdf#page=7'],
  ['水路書誌一覧 2025年10月 p.1','JHA catalogue · Oct 2025, p.1','https://www.jha.or.jp/jp/shop/info/pdf/Pub_List_JPS.pdf#page=1'],
  ['本州南・東岸水路誌 追補第3 p.176','Honshu supplement 3 · replacement p.176',jcg+'shoshi/tsuiho/pdf/101/101-2020-03.pdf#page=19'],
  ['灯台表 第1巻 追加表第20号索引 p.1','List of Lights Vol. 1 · 2026 supplement 20 index, p.1',jcg+'shoshi/toudai/%282026%291-20index.pdf#page=1'],
  ['三管区水路通報 2026年第7号112項','JCG District 3 · Notice 112, week 7 of 2026',jcg+'KAN3/tuho/2026/pdffile/202607.pdf#page=8']
];

export function appendPublications(host,fromCode,toCode,nauticalMiles,en=false){
  const label=(ja,eng)=>en?eng:ja;
  const reference=tokyoNM.get(fromCode==='TYO'?toCode:toCode==='TYO'?fromCode:null);
  const compare=reference!==undefined&&Number.isFinite(nauticalMiles)&&nauticalMiles>0;
  const panel=document.createElement('details');
  const add=(tag,text)=>{
    const el=document.createElement(tag);
    el.textContent=text;
    panel.append(el);
    return el;
  };
  const link=(ja,eng,url)=>{
    const a=add('a',label(ja,eng));
    a.href=url;a.target='_blank';a.rel='noopener';
    a.style.display='block';
  };
  add('summary',compare?label('公表距離との比較・資料','Distance comparison & sources'):label('航路資料・確認範囲','Route sources & coverage'));
  if(compare){
    const diff=Number((nauticalMiles-reference).toFixed(1));
    const delta=(diff>0?'+':'')+diff.toFixed(1);
    add('strong',label('模擬 ','Model ')+nauticalMiles.toFixed(1)+' NM · '+label('公表 ','Published ')+reference+' NM · '+label('差 ','Difference ')+delta+' NM');
    link('東京都・東京港港湾計画資料（その1）2014年11月 p.9','Tokyo port plan, Vol. 1 · Nov 2014, PDF p.9',
      'https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/22654_tokyo-kouwankeikaku1-1#page=9');
    add('div',label(
      '東京港起点の旧資料を逆方向も含め比較。模擬の港外点と公表値の基点・経由地は異なる可能性があります。航程・ETAの代用はできません。',
      'Historic distances from Tokyo are shown for either direction. Model offshore points and published endpoints or via points may differ. Do not substitute these figures for route length or ETA.'));
  }
  add('div',label(
    '2027-01-01参照。近海・大洋航路誌と距離表は目録・手引のみ確認。本誌の経路・距離は未照合。',
    'Accessed 2027-01-01. Coastal and ocean route books and distance tables were identified from guides and catalogues only. Their tracks and distances remain unverified.'));
  for(const source of publications)link(...source);
  add('div',label(
    '追補・標識・通報は東京湾の一部を確認。選択した全区間の現況は未確認。実航海には使用できません。',
    'Selected supplements, aids and notices checked in Tokyo Bay only. Current conditions along the full route are unverified. Not for navigation.'));
  host.append(panel);
}
