// [longitude, latitude] along the in-game quay with dry land on the right.
// © OpenStreetMap contributors (ODbL). Berth choice and height: IKI-PORTS.md.
export const ikiPorts={
  hakata:{name:'博多',en:'Hakata',a:[130.38756,33.60285],b:[130.38663,33.60437],height:3},
  gonoura:{name:'郷ノ浦新港',en:'Gonoura',a:[129.679489,33.745573],b:[129.677192,33.746846],height:3},
  izuhara:{name:'厳原',en:'Izuhara',a:[129.292504,34.196302],b:[129.291605,34.197305],height:3},
  ashibe:{name:'芦辺',en:'Ashibe',a:[129.753199,33.808691],b:[129.751867,33.80871],height:3}
};

// NGA Pub. 112. As in the island survey, flash duration and spacing within
// groups are illustrative. Colour, period and flash count are from the list.
const lights=[
  // No., display name, EN, lon, lat, tint, character, period, range, focus, tower height
  ['5282','博多港西防波堤北灯台','Hakata W detached breakwater N',130.3819,33.6181,'red','Fl',3,7,17,18.9],
  ['5282.2','博多港・西防波堤','Hakata W breakwater',130.3832,33.5998,'green','Fl',4,9,8,7.9],
  ['5282.40','博多港・南防波堤','Hakata S breakwater',130.3778,33.606,'red','FFl',4,10,11,9.1],
  ['5276','能古島','Nokono Shima',130.3039,33.6377,'white','Iso',6,12,31,11.9],
  ['5275.20','志賀島港・防波堤','Shika Shima Ko breakwater',130.3115,33.6583,'red','Fl',3,4,8,6.1],
  ['5275.40','志賀島・北防波堤','Shika Shima N breakwater',130.3176,33.6647,'red','Fl',3,5,10,6.1],
  ['5261.74','壱岐・イルカ埼','Iruka Saki',129.7163,33.7052,'white','Fl(2)',6,12,31,10.1],
  ['5261.80','郷ノ浦港口・ゴ瀬','Go Se',129.6939,33.7077,'white','Fl',3,3,11,7.9],
  ['5259.25','郷ノ浦港北防波堤灯台','Gonoura N breakwater',129.6833,33.7424,'green','Fl',3,3,14,9.1],
  ['5259.27','郷ノ浦港・防波堤','Gonoura breakwater',129.6773,33.74,'red','Fl',3,5,13,7.9],
  ['5259','壱岐・長島','Naga Shima',129.6302,33.7226,'white','Fl',4,7,49,7.3],
  ['5259.20','大島港・東防波堤','Oshima Ko E breakwater',129.6415,33.7367,'red','Fl',3,3,12,9.1],
  ['5259.32','壱岐・フノリ瀬','Hunori Se',129.6406,33.7475,'red','Fl',4,5,13,null],
  ['5259.34','壱岐・ウ瀬','Iki U Se',129.6449,33.7533,'white','Fl(2)',6,7,14,7.9],
  ['5261.20','芦辺港・北防波堤','Ashibe N breakwater',129.7596,33.8083,'red','Fl',3,3,13,9.1],
  ['5261.30','芦辺港・外防波堤','Ashibe outer breakwater',129.7657,33.8075,'red','Fl(2)',6,5,16,10.1],
  ['5261.40','芦辺港・南防波堤','Ashibe S breakwater',129.7604,33.8066,'green','Fl',3,3,13,9.1],
  ['5047','耶良埼灯台','Yara Zaki',129.2987,34.1944,'white','Iso',6,8,45,6.1],
  // Tsushima Coast Guard Office, 34°11′28.0″ N / 129°17′58.7″ E.
  [null,'厳原港北防波堤灯台','Izuhara N breakwater',129+17/60+58.7/3600,34+11/60+28/3600,'red','Fl(2)',6,4.5]
];
export const ikiAids=lights.map(([id,name,en,lon,lat,tint,character,period,rangeNm,focusHeight,towerHeight])=>{
  const color=tint==='red'?'red':'white';
  const intervals=character==='Iso'?[[0,period/2]]:character==='Fl(2)'?[[0,.5],[2,2.5]]:[[0,.5]];
  const light={tint,period,rangeNm,intervals};
  if(character==='FFl')light.fixedRangeNm=6;
  const source=id?'NGA Pub. 112 · M '+id:
    'https://www.kaiho.mlit.go.jp/07kanku/tsushima/oshirase/toudai/toudai_photo/600600iduhara_kitabou/iduhara_kitabou.htm';
  const m={name,en,lon,lat,source,color,light,character,type:'lighthouse',estimated:true,regionA:false};
  if(id)m.tower=id==='5259.32'?'Red beacon':color==='red'?'Red tower':'White tower';
  if(focusHeight)m.focusHeight=focusHeight;
  if(towerHeight)m.towerHeight=towerHeight;
  return m;
});
