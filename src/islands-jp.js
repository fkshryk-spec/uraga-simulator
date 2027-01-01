// Reference overlay only. These are simplified land fragments from MLIT N03,
// not the GSI natural-island census. No chart, collision or land-mask mutation.
export const islandSources=[
 {label:'島名・陸片名の一部を照合・加工 © OpenStreetMap contributors',url:'https://www.openstreetmap.org/copyright',license:'ODbL 1.0'},
 {label:'国土交通省・国土数値情報 N03 行政区域 2025年1月（統合・簡略化）',url:'https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-N03-2025.html',license:'CC BY 4.0'},
 {label:'国土地理院・面積調 令和7年7月 付3 島面積（照合・加工）',url:'https://www.gsi.go.jp/KOKUJYOHO/MENCHO/backnumber/GSI-menseki20250701.pdf#page=85',license:'PDL 1.0'},
 {label:'国土地理院・地名集日本 2021（照合・加工）',url:'https://www.gsi.go.jp/kihonjohochousa/gazetteer.html',license:'PDL 1.0'},
 {label:'国土交通省・離島振興対策実施地域一覧 令和8年4月（令和2年国調人口を参照）',url:'https://www.mlit.go.jp/kokudoseisaku/chirit/content/001886615.pdf',license:'PDL 1.0'},
 {label:'GeoNames JP.zip · ISL / LTHSE / PRT（位置照合・加工）',url:'https://www.geonames.org/export/',license:'CC BY'},
 {label:'国土地理院・日本の島の数（集計方法）',url:'https://www.gsi.go.jp/kihonjohochousa/islands_index.html',license:'PDL 1.0'},
 {label:'国土交通省・離島の現状 p.11',url:'https://www.mlit.go.jp/page/content/001746941.pdf#page=11',license:'PDL 1.0'},
 {label:'海上保安庁・灯台一覧（八丈島・佐渡）',url:'https://www.kaiho.mlit.go.jp/soshiki/koutsuu/toudai/card/map03.html',license:'灯台の有無のみ'},
 {label:'東京都・東京の島々',url:'https://sakana.metro.tokyo.lg.jp/shima_no_kurashi/kyouin/shimajima.html',license:'人口の有無のみ'},
 {label:'東京都港湾局・伊豆・小笠原諸島の交通',url:'https://www.kouwan.metro.tokyo.lg.jp/documents/d/kouwan/09ritour6#page=5',license:'港の有無のみ'},
 {label:'東京都八丈支庁・管内概況',url:'https://www.soumu.metro.tokyo.lg.jp/documents/d/soumu/4961_28jigyougaiyou#page=149',license:'無人化の事実のみ'},
 {label:'佐渡汽船・時刻表',url:'https://www.sadokisen.co.jp/reservation/timetables/',license:'港の有無のみ'},
 {label:'対馬市・地勢',url:'https://www.city.tsushima.nagasaki.jp/material/files/group/37/heiseisanjyuuitinennsyoubounennpou.pdf#page=6',license:'島の分割のみ'},
 {label:'国土交通省・日本の港一覧',url:'https://www.mlit.go.jp/kankocho/cruise/jp/list/index.html',license:'港の有無のみ'}
];
const reference={A:'面積調 PDF p.',G:'地名集日本 PDF p.',R:'離島振興一覧 PDF p.',N:'GeoNames ISL #',L:'GeoNames LTHSE #',Q:'GeoNames PRT #',B:'対馬市・地勢（島全体の名称）',S:'佐渡汽船',H:'八丈支庁',M:'国交省・離島の現状',T:'東京都・東京の島々',J:'東京都港湾局',C:'海上保安庁・灯台',P:'国交省・日本の港'};
const credit=ids=>['国土交通省 N03 2025（加工）',...(ids?ids.split(',').map(k=>reference[k[0]]+k.slice(1)):[])].join(' ／ ');

// Encoded signed lon/lat deltas in millionths of a degree. The seed point
// and the (implicit) last edge are stored only once per ring.
function outline(s,x,y,scale){
 let i=0;
 function read(){
   let n=0,shift=0,b;
   do{
     b=s.charCodeAt(i++)-63;
     if(!Number.isInteger(b)||b<0||b>63||shift>=30)throw Error('Invalid island outline');
     n|=(b&31)<<shift;
     shift+=5;
   }while(b&32);
   return (n>>>1)^-(n&1);
 }
 const ring=[];
 while(i<s.length){
   x+=read();y+=read();
   ring.push([x/scale,y/scale]);
 }
 if(ring.length<3)throw Error('Incomplete island outline');
 ring.push(ring[0]);
 return ring;
}
export function decodeIslands({rows,prefs,scale,edition,islandNames}){
 if(scale!==1e6||!Array.isArray(rows)||!Array.isArray(prefs))throw Error('Invalid island data');
 const supplement=edition&&islandNames?.outlineEdition===edition?islandNames.names:null;
 return rows.map(([x,y,p,a,poly,name,reading,en,f=0,ids],i)=>{
   const point={id:'jp-'+i,lon:x/scale,lat:y/scale,pref:prefs[p],area:a/1e6,
     name:name||null,reading:reading||null,en:en||null,inhabited:f&1?true:f&8?false:null,
     port:f&2?true:null,light:f&4?true:null,source:credit(ids),estimated:true};
   // Bind an ODbL record only to its original N03 component and exact anchor.
   // Never infer population, port, light or natural-island status from a name.
   const m=!name&&supplement?.[i];
   if(Array.isArray(m)&&m[0]===x&&m[1]===y&&typeof m[2]==='string'&&m[2]&&
      typeof m[3]==='string'&&typeof m[4]==='string'&&/^[wr][1-9]\d*$/.test(m[5])){
     point.name=m[2];point.reading=m[3]||null;point.en=m[4]||null;
     const feature=(m[5][0]==='w'?'way/':'relation/')+m[5].slice(1);
     point.source+=' ／ © OpenStreetMap contributors · ODbL 1.0 · '+feature;
     point.osmUrl='https://www.openstreetmap.org/'+feature;
   }
   // Decode on demand: distant/hidden outlines do not allocate vertex arrays.
   let ring;
   return Object.defineProperty(point,'ring',{enumerable:true,get(){return ring??=outline(poly,x,y,scale);}});
 });
}
let pending;
export function loadIslands(){
 if(!pending)pending=(async()=>{
  for(const path of ['./islands-jp.json','./data/islands-jp.json']){
   try{
    const response=await fetch(path);
    if(response.ok){
      const base=await response.json();
      const islandNames=await fetch(path.replace('islands-jp','island-names-osm'))
        .then(r=>r.ok?r.json():null).catch(()=>null);
      return decodeIslands({...base,islandNames});
    }
   }catch{/* Development and published paths differ. */}
  }
  pending=null;
  throw Error('Island data unavailable');
 })();
 return pending;
}
