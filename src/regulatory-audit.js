import {regions,sailingRegions} from './world.js';
import {foreignAudit} from './foreign-audit.js';
import {jpRouteAudit} from './jp-route-audit.js';
import {lngEvidence} from './lng-rules.js';
import {pilotBoarding} from './pilot-boarding.js';
import {passageAudit} from './passage-audit.js';

export const auditLabels={
  speed:'速力制限',pilot:'水先強制',vts:'通航方式・VTS',size:'船型・喫水・UKC',boarding:'水先人乗船位置'
};
export const fieldKeys=Object.keys(auditLabels);
const field=(url,note)=>({url,note});
const pilotUrl='https://www.pilot.or.jp/districts/outline.html';
const pilotLaw='https://laws.e-gov.go.jp/law/339CO0000000354';
const baySource='https://www6.kaiho.mlit.go.jp/tokyowan/info/tab/riyounotebiki.pdf#page=42';
const kanmonSource='https://www6.kaiho.mlit.go.jp/kanmon/info/tab/marine_guide_2026.pdf#page=3';
const harbourLaw='https://laws.e-gov.go.jp/law/323M40000800029';
const general=field(pilotUrl,'指定水域は原則1万総トン以上。対象外船・免除あり。');
const outside=field(pilotLaw,'施行令の強制水先の港・水域の列挙外。任意の水先利用は別。');
const district=field(pilotLaw,'水先区の設定あり。施行令の強制水先の対象港・水域の列挙外。');
const tokyo=field(pilotUrl,'東京湾の指定水域。横須賀・川崎以外は原則1万総トン以上。対象外船・免除あり。');
const yokosuka=field(pilotUrl,'横須賀は原則300総トン以上。国際航海に従事しない日本船は1,000総トン以上。対象外船・免除あり。');
const bayVts=field(baySource,'東京湾海上交通センター。入湾時の通報・港内の進路信号は行先と航路による。');
const port=(name,pilot=tokyo,vts=bayVts)=>({name,pilot,vts});
const control=(site,name)=>field('https://www6.kaiho.mlit.go.jp/tokyowan/control_'+site+'.html',name+'の港内管制信号。現示は演習用。');
const local={
  havana:{
    pilot:field('https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf#page=59','ハバナ港の外国商船は原則水先。免除あり。入港演習は乗船済みで開始。'),
    speed:field('https://msi.nga.mil/api/publications/download?key=16694491%2FSFH00000%2FPub147bk.pdf#page=59','NGA Pub.147 ハバナ港。港内は安全に操船できる最低速力、上限6 kt。入港前にモロ信号所へ連絡。'),
    extra:'米国の許可・適用除外等を前提とする模擬航路。曳船の一律条件は未確認。建物・要塞の外観、浮標位置と水色は景観用の推定。'},
  mariel:{
    pilot:field('https://api-gaceta.eltoque.com/files/goc-2025-ex86.pdf#page=18','マリエル港決議98/2025第25・26・30条。入出港等は原則水先。全長200mちょうどの乗船距離は未確認。'),
    extra:'2014年規則は2025年決議で廃止。米国の許可・適用除外等を前提とする模擬航路。フロリダキーズ船舶回避区域を避けて設定。'},
  cubaLoop:{extra:'沿岸・沖合とも周回用の模擬コースです。島全域の通航条件は未確認です。'},
  bayTokyo:port('東京港',tokyo,control('tokyo','東京区')),
  bayFunabashi:port('千葉港・船橋方面',tokyo,control('chiba','千葉港')),
  chiba:port('千葉港',tokyo,control('chiba','千葉港')),
  bayKisarazu:port('木更津港沖'),bayYokosuka:port('横須賀港',yokosuka),
  bayKurihama:port('横須賀港・久里浜',yokosuka),
  yokohama:port('横浜港',tokyo,control('yokohama','横浜区')),
  kawasaki:port('川崎港',field(pilotUrl,'川崎は原則3,000総トン以上。危険物積載船等は別条件。'),
    field(harbourLaw,'港則法施行規則・別表第二、第四。川崎航路の信号と通報。')),
  ondoKure:{
    vts:field('https://www.kaiho.mlit.go.jp/07kanku/senzaki/07_keiziban/pdf/ondo_no_seto.pdf',
      '呉海上保安部の案内図。対象船の経路指定と桁下表示を確認。ゲームの白破線は練習用。'),
    extra:'桁下表示は音戸大橋23.5 m、第二音戸大橋39.0 m。現地の潮流・水深・余裕高と船別の通航可否は未確認。'
  },
  kanmon:{name:'関門海峡・早鞆瀬戸',
    pilot:field(pilotUrl,'通峡は原則1万総トン以上。港域は原則3,000総トン以上。危険物・若松区等は別条件。'),
    vts:field(kanmonSource,'右側航行・早鞆瀬戸の指定区間の追越し禁止。'),
    speed:field(kanmonSource,'早鞆瀬戸の逆潮時に汽船は潮流＋4 kt以上。速力上限は未確認。'),
    size:field('http://www.kanmon-pilot.jp/pdf/hyojyunnew.pdf#page=5','水先人会の標準・II 通過船。昼330 m、夜295 m、最大喫水11.40 m、UKC 15%。逆潮時の水先標準は＋5 kt。法定上限とは別。')},
  aomori:{pilot:outside},hakodate:{pilot:district},niigata:{pilot:district},maizuru:{pilot:district},maizuruEast:{pilot:district},sendai:{pilot:district},oarai:{pilot:outside},
  kiiOsaka:{name:'紀伊水道・大阪湾',pilot:general,extra:'大阪湾の指定水域に限ります。'},
  ...Object.fromEntries(Object.entries(jpRouteAudit).map(([id,r])=>[id,{...r,pilot:['uraga','nakanose'].includes(id)?tokyo:general}]))
};
// Keep cases such as a confirmed ship reporting threshold and an unknown UKC
// distinct. No URL is assigned to a missing item, even on a reviewed route.
export function normalizeAudit(id,record={}){
  const fields={};
  for(const key of fieldKeys){
    const f=record[key];
    const ok=!!f?.note&&/^https?:\/\//.test(f.url);
    fields[key]=ok?{...f,verified:true}:{verified:false,url:null,note:''};
  }
  const count=fieldKeys.filter(k=>fields[k].verified).length;
  const status=count===5&&record.status==='確認済み'?'確認済み':count||record.status==='部分確認'||record.status==='確認済み'?'部分確認':'未確認';
  return {id,name:record.name??regions[id]?.label[0]??id,status,fields,count,summary:record.status??null,
    extra:record.extra,signal:record.signal,report:record.report};
}
const names={
  tsugaru:'津軽海峡',miyako:'宮古島・平良港',hiroshima:'広島湾・呉港',ondoKure:'音戸瀬戸・呉港沖',etajimaIn:'江田島湾・切串・小用',
  kiiNaruto:'紀伊水道・鳴門',naruto:'鳴門海峡',harima:'播磨灘',himeji:'姫路港沖',awaji:'淡路島周回',
  okayama:'岡山水道・岡山港',uno:'宇野港',takamatsu:'高松港',tamashima:'水島港・玉島地区',
  blackFree:'黒海・アゾフ海',harumi:'東京港・晴海',singaporeStrait:'シンガポール海峡'
};
const registry={};
for(const id of new Set([...sailingRegions,...Object.keys(names),...Object.keys(local)])){
  const raw=foreignAudit[id]??local[id]??passageAudit[id]??{};
  const boarding=raw.boarding??(regions[id]?.domestic!==false?pilotBoarding(id==='uraga'?'cargo':id):null);
  const gas=lngEvidence[id];
  const report=gas&&raw.report?{...raw.report,note:raw.report.note+'。'+gas.note,
    sources:[...new Set([...(raw.report.sources??[]),...gas.sources])]}:raw.report;
  registry[id]=normalizeAudit(id,{...raw,name:raw.name??names[id],boarding,report});
}
registry.kanmonEast=normalizeAudit('kanmonEast',{...local.kanmon,name:'関門海峡・東航',boarding:pilotBoarding('kanmonEast')});
export const auditRegistry=registry;
// Scenario aliases name the area for the initial passage. A related waterway
// is listed separately, never used as proof of a port-specific restriction.
const aliases={
  bunkerPractice:'yokohama',anchorPractice:'yokohama',tugPractice:'yokohama',harumi:'bayTokyo',yokosuka:'bayYokosuka',historic132:'bayYokosuka',
  yoshikura:'bayYokosuka',taura:'bayYokosuka',bay:'bayTokyo',kureKanmon:'kanmon',
  kurushimaEast:'kurushima',akashiKure:'akashi',bisan:'bisanEast',etajimaOut:'etajimaIn',
  kirikushiUjina:'etajimaIn',ujinaKirikushi:'etajimaIn',koyoKure:'etajimaIn',kureKoyo:'etajimaIn'
};
import {patrolIds} from './patrol-register.js';
import {periodKeys} from './carrier-register.js';
const tokyoScenarios=new Set('cadetGinga cadetSeiun cadetNippon cadetKaiwo cargo container364 container400 lng cape290 roro cable bunker95 coastal499 box499 oil499 cement499 north south inbound outbound encounter harumiRun kurofune historic263 destroyer118a destroyer118b patrol428 opv90 transport80 transport120 lha257 carrier337 escort197 escort248 escort150 escort161 escort133 usCruiser usCarrier destroyer129 escort190 jetfoil30 ferry73 ropax izu118 cargoFerry121 ferry144 ferry145 ferry199 cruise230 ferry224 tanker vlcc liner1912 free pivot outside ferry vhfFerry fast'.split(' '));
for(const key of patrolIds)for(const suffix of ['','-south','-free'])tokyoScenarios.add(key+suffix);
for(const key of [...periodKeys,'cutter9','cutterWhite','pinnace'])tokyoScenarios.add(key);
export function rulesFor(mode){
  const id=mode?.split('-').at(-1);
  return registry[aliases[id]??id]??(tokyoScenarios.has(id)?registry.uraga:normalizeAudit(id??'—'));
}
export function routeReviews(mode){
  const r=rulesFor(mode);
  const linked={
    akashiKure:['bisanEast','bisanNorth','kurushima'],bisan:['bisanNorth','bisanSouth'],
    uno:['ukoEast'],takamatsu:['ukoWest'],tamashima:['mizushima'],okayama:['bisanEast'],
    redSea:['suez','dardanelles','bosporus'],bayTokyo:['uraga','nakanose'],bayFunabashi:['uraga','nakanose'],
    chiba:['uraga','nakanose'],yokohama:['uraga'],kawasaki:['uraga'],bayYokosuka:['uraga'],bayKurihama:['uraga']
  };
  const ids=linked[mode]??(r.id==='uraga'?['nakanose']:[]);
  return [r,...ids.map(key=>registry[key])];
}
export function statusText(r,en){
  return r.status==='確認済み'?(en?'Rules checked':'法規確認済み'):r.status==='部分確認'?(en?'Rules partly checked':'法規は部分確認'):(en?'Rules unverified':'法規未確認');
}

