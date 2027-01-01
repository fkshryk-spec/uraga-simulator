import {tideAt} from './tide.js';
import {estimateDepth} from './shore-depth.js';
import {inBayGrid,bayDepth} from './bay-depth.js';
import {soundings,depthWarning,depthEvidence,coarseDepth} from './depth.js';
export {soundings};
import {unproject,timeFmt,dateFmt} from './coordinates.js';
import {formatDistance} from './distance.js';

const signed=m=>(m>=0?'+':'')+m.toFixed(2)+' m';
const num=m=>Number.isFinite(m)?m.toFixed(1)+' m':'—';
const HOUR=3600000;
// dateFmt/timeFmt are JST. Apply only the difference to local civil time.
const local=(ms,tide)=>ms+((tide?.utc??9)-9)*HOUR;
const turnTime=tide=>timeFmt.format(local(tide.next.ms,tide)).slice(0,5);
const now=sim=>sim.epoch+sim.time*1000;
// Outside the published cross-section the exercise must not display the
// generic harbour depth, a neighbouring sounding or a computed UKC.
export function panelSoundings(sim,pos,draft){
  const data=soundings(pos,now(sim),draft);
  if(sim.mode!=='ondoKure'||data.ondo)return data;
  return {tide:null,bottom:null,depth:null,ukc:null,estimated:false,ondo:true};
}
export function sampleLevel(sim,t,tr){
  const draft=sim.draft??sim.own.spec.draft;
  const {tide,ukc,bottom,depth,estimated,ondo,kisarazu}=panelSoundings(sim,unproject(sim.own),draft);
  sim.level=tide;
  if(sim.mode==='irago'){
    const channel=sim.west.nagoyaChannel;
    const design=channel===0?tr('東航路 公表15〜16 m · ','East 15–16 m published · '):
      channel===1?tr('北航路 公表10〜12 m · ','North 10–12 m published · '):'';
    t('tideStatus',design+tr('現況水深は未確認','Actual depth unknown'));
    const btn=document.getElementById('waterDetails');
    btn.title=tr('名古屋港の航路諸元','Nagoya channel dimensions');btn.classList.remove('urgent');return;
  }
  if(kisarazu){
    t('tideStatus',tr('西岸壁7〜12号 公表11 m · 現地点は未確認','West 7–12 · 11 m published, local depth unknown'));
    const btn=document.getElementById('waterDetails');btn.classList.remove('urgent');
    btn.title=tr('岸壁の水深は未確認','Quay depth unknown');return;
  }
  if(ondo){
    t('tideStatus',depth==null?tr('現在地の水深は未確認','Local depth unknown'):tr('整備水深 ','Design depth ')+num(depth)+tr(' · 現況未確認',' · present depth unknown'));
    const button=document.getElementById('waterDetails');
    button.title=tr('音戸瀬戸の整備諸元','Ondo design dimensions');
    button.classList.remove('urgent');return;
  }
  const evidence=depthEvidence(unproject(sim.own));
  const low=!!depthWarning(evidence?.depth,draft)||sim.shallowWarning;
  const unknown=tr('水深未確認','Depth unverified');
  const label=tide?tr('潮位 ','Tide ')+tr(tide.name,englishStation(tide.name))+' '+tide.level.toFixed(2)+' m '+(tide.trend>0?'↑':tide.trend<0?'↓':'→'):tr('潮位データ範囲外','Tide unavailable');
  if(tide?.next){
    t('tideStatus',unknown+' · '+tr('推算潮位 ','Tide est. ')+tide.level.toFixed(2)+' m LAT '+(tide.trend>0?'↑':tide.trend<0?'↓':'→'));
    t('projectionNote',(tide.next.high?tr('次の満潮 ','High '):tr('次の干潮 ','Low '))+turnTime(tide)+' · '+tide.next.level.toFixed(2)+' m');
    const button=document.getElementById('waterDetails');
    button.title=tr('現地の満干潮と潮位曲線','Local tide predictions and curve');
    button.classList.remove('urgent');
    return;
  }
  const reading=evidence?tr('公表岸壁水深 ','Berth depth ')+num(evidence.depth)+(sim.depthUnverified?' · '+unknown:''):unknown;
  t('tideStatus',reading+' · '+label+(low?tr(' · 浅水注意',' · Shallow'):''));
  const button=document.getElementById('waterDetails');
  button.classList.toggle('urgent',low);
  button.title=evidence?tr('公表水深と喫水の差 ','Published depth minus draft ')+num(evidence.depth-draft):tr('船底余裕は未確認','Under-keel clearance unverified');
}
function plot(svg,pos,at,tr){
  const station=tideAt(at,pos);
  const stamp=dateFmt.format(local(at,station));
  const midnight=Date.parse(stamp+'T00:00:00Z')-(station?.utc??9)*HOUR;
  const data=Array.from({length:145},(_,i)=>tideAt(midnight+i*HOUR/6,pos)?.level);
  const present=data.filter(Number.isFinite);
  if(!present.length){svg.replaceChildren();return;}
  const high=Math.ceil(Math.max(...present)*2+.2)/2;
  const low=Math.floor(Math.min(...present)*2-.2)/2;
  const X=h=>43+20.5*h,Y=m=>115-100*(m-low)/(high-low);
  let html='';
  for(const h of [0,4,8,12,16,20,24]){
    const x=X(h);
    html+='<path d="M'+x+' 15 V115" stroke="#234755"/><text x="'+x+'" y="135" text-anchor="middle">'+String(h).padStart(2,'0')+'</text>';
  }
  for(const m of [low,(low+high)/2,high]){
    const y=Y(m);
    html+='<path d="M43 '+y+' H535" stroke="#325463"/><text x="35" y="'+(y+4)+'" text-anchor="end">'+m.toFixed(2)+'</text>';
  }
  let path='';
  data.forEach((v,i)=>{if(Number.isFinite(v))path+=(Number.isFinite(data[i-1])?'L':'M')+X(i/6).toFixed(2)+' '+Y(v).toFixed(2)+' ';});
  html+='<path stroke="#8cebd9" stroke-width="2.6" fill="none" d="'+path+'"/>';
  const hour=(at-midnight)/HOUR,x=X(hour),level=tideAt(at,pos)?.level;
  if(Number.isFinite(level))html+='<path d="M'+x+' 12 V115" stroke="#ffe09f" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="'+Y(level)+'" r="4.6" fill="#ffe09f"/>';
  svg.setAttribute('aria-label',stamp+' '+(station?.zone??'JST')+' '+tr('代表地点の潮位曲線','station tide curve'));
  svg.innerHTML=html;
}
import {englishStation} from './helm-language.js';
export function waterPanel(getSim,tr,refresh){
  const dialog=document.createElement('dialog');
  dialog.id='waterPanel';dialog.className='panel';
  dialog.innerHTML=`<div class="title"><h2></h2><button id="waterClose">×</button></div>
  <div id="tideName"></div><svg id="tidePlot" viewBox="0 0 555 145" role="img"></svg>
  <div id="waterReadings"></div>
  <label><span id="draftLabel"></span> <input type="number" id="draftValue" min="0.1" max="35" step="0.1"> m</label>
  <button id="draftReset"></button><p id="depthNote"></p>
  <div id="tideCredit" hidden>© Commonwealth of Australia 2025, Bureau of Meteorology · <a href="https://www.bom.gov.au/oceanography/projects/ntc/Tidal_Information_Conditions_of_Use.pdf" target="_blank" rel="noopener" data-en="Modified predictions · disclaimers §1(a,b)">潮汐予測を加工・免責事項 §1(a,b)</a></div>`;
  document.body.append(dialog);
  const $=name=>document.getElementById(name);
  function readings(){
    const sim=getSim(),pos=unproject(sim.own),at=now(sim);
    const {tide,bottom,depth,ukc,estimated,ondo,kisarazu}=panelSoundings(sim,pos,sim.draft??sim.own.spec.draft);
    const au=sim.mode==='darwin'||sim.mode==='cairns';
    const clock=tide??(au?(sim.mode==='darwin'?{zone:'ACST',utc:9.5}:{zone:'AEST',utc:10}):null);
    const stamp=local(at,clock),time=dateFmt.format(stamp)+' '+timeFmt.format(stamp)+' '+(clock?.zone??'JST');
    $('tideName').textContent=time+'  ·  '+(tide?tr(tide.name,englishStation(tide.name))+tr(' 表基準 ',' local datum ')+tide.level.toFixed(2)+' m  ·  '+formatDistance(tide.distance*1000):tr('潮位データ範囲外','Tide unavailable'));
    if(tide?.next)$('tideName').textContent=time+' · '+tr(tide.name,englishStation(tide.name))+tr(' 推算潮位 ',' estimated tide ')+tide.level.toFixed(2)+' m LAT';
    if(ondo)$('tideName').textContent=time+tr(' · 潮位と潮流は未確認',' · local tide and current unknown');
    $('tidePlot').toggleAttribute('hidden',!tide);
    if(tide)plot($('tidePlot'),pos,at,tr);
    $('tideCredit').hidden=!au;
    if(au){
      const link=$('tideCredit').querySelector('a');
      link.textContent=tr('潮汐予測を加工・免責事項 §1(a,b)',link.dataset.en);
      $('depthNote').textContent=tr('現地2026年12月25〜29日。最低天文潮位（LAT）基準。公表満干潮間は半余弦で推定。湾内の場所による差、高潮、船体沈下は未反映。現在地点の海底水深と実際の船底余裕は未判定。実航海には使用不可。','25–29 Dec 2026 local time. Heights above LAT, cosine interpolation between published predictions. Spatial variation, surge and squat omitted. Local depths and actual clearance unknown. Not for navigation.');
    }
    if(ondo){
      dialog.querySelector('h2').textContent=tr('音戸瀬戸の整備諸元','Ondo design dimensions');
      $('depthNote').textContent=tr('音戸大橋付近の整備断面をゲーム内の水道に適用。現在の水深、潮流、船底・橋下の余裕は未確認。実航海には使用不可。','The bridge design section is used in the simulated strait. Actual depths, flow and clearances are unknown. Not for navigation.');
    }
    if(kisarazu){
      dialog.querySelector('h2').textContent=tr('木更津港・君津地区','Kisarazu · Kimitsu');
      $('depthNote').textContent=tr('千葉県の資料で日本製鉄西岸壁7〜12号は水深11 m。全天候岸壁と進入水域の現況水深は未確認です。この水域には粗い海底格子や最寄りの水深を適用していません。実航海には使用できません。','Chiba Prefecture gives 11 m for west quays 7–12 only. Inner berth depth unknown. The coarse grid and nearby estimates are omitted. Not for navigation.');
    }
    const cells=kisarazu?[['西岸壁7〜12号・県公表','West 7–12 · published','11 m'],['現況水深','Depth',tr('未確認','Unknown')],['船底余裕','UKC',tr('未確認','Unknown')]]:ondo?[
      ['本航路の整備幅','Design width','60 m'],['本航路の整備水深','Main design depth','5 m'],
      ['補助航路の整備水深','Side design depth','3 m'],['現況・船底余裕','Actual depth / UKC',tr('未確認','Unknown')]
    ]:au?(tide?[
      ['当日の干潮・最低','Lowest low',tide.low.toFixed(2)+' m'],
      ['当日の満潮・最高','Highest high',tide.high.toFixed(2)+' m'],
      ['当日の潮位差','Daily range',(tide.high-tide.low).toFixed(2)+' m'],
      [(tide.next.high?'次の満潮 ':'次の干潮 ')+turnTime(tide),(tide.next.high?'High ':'Low ')+turnTime(tide),tide.next.level.toFixed(2)+' m']
    ]:[]):[
      ['近傍推定・参考のみ','Nearby estimate only',num(estimateDepth(pos,sim.coast)?.depth)],
      estimated?['航行水域・基準水深','Model bed depth',num(bottom)]:['海底格子の水深','Grid depth',num(bottom)],
      ['平均海面との差','Sea level vs MSL',tide?signed(tide.offset):'—'],
      estimated?['想定水深（補正後）','Adjusted depth',num(depth)]:['推算水深','Est. depth',num(depth)],
      ['公表水深と喫水の差','Published depth minus draft',depthEvidence(pos)?num(depthEvidence(pos).depth-(sim.draft??sim.own.spec.draft)):tr('水深未確認','Depth unverified')]
    ];
    if(inBayGrid(pos)&&!kisarazu&&!au&&!ondo&&sim.mode!=='irago'){
      const fine=bayDepth(pos),legacy=coarseDepth(pos);
      const unknown=tr('未確認','Unknown');
      cells[1]=['防災科研 GtTM · 2″','NIED GtTM · 2″',fine==null?unknown:num(fine)];
      cells.splice(0,1,['GEBCO · 15″ 比較用','GEBCO · 15″ comparison',legacy==null?unknown:num(legacy)]);
      if(estimated)cells.push(['ゲーム上の基準水深','Model bed depth',num(bottom)]);
      $('depthNote').textContent=tr('東京湾・浦賀水道の推定水深。GtTM（2020年、約51×62 m）を使用し、GEBCO（2026年、約379×463 m）を比較表示。水深未確認。欠測・陸との境界には格子値を補いません。指定水域には航行用の補正があり、座礁判定は公表水深のある区間に限ります。実航海不可。','Estimates only. Depth unverified. GtTM 2020 (~51 × 62 m), with GEBCO 2026 (~379 × 463 m) for comparison. Masked cells stay blank. Model corrections may apply. Only published berth depths can trigger grounding. Not for navigation.');
    }
    const chiba=pos.lon>=140.088&&pos.lon<=140.102&&pos.lat>=35.591&&pos.lat<=35.595;
    if(sim.mode==='irago'){
      dialog.querySelector('h2').textContent=tr('名古屋港・航路の公表値','Nagoya · published dimensions');
      cells.splice(0,cells.length,
        ['東航路・水深','East · depth','15–16 m'],['東航路・幅','East · width','580–610 m'],
        ['北航路・水深','North · depth','10–12 m'],['北航路・幅','North · width','200–400 m'],
        ['現況水深・船底余裕','Actual depth / UKC',tr('未確認','Unknown')]);
      $('depthNote').textContent=tr('愛知県の2025年4月公表諸元。2020年の水路誌追補では東航路の幅580〜1,060 m、北航路の水深10〜14 m。現在地の水深や入港可否は判定できません。実航海不可。',
        'Aichi, April 2025. JCG 2020 lists east width 580–1,060 m and north depth 10–14 m. No spot soundings or entry clearance. Not for navigation.');
      for(const [label,url] of [[tr(' 愛知県',' Aichi'),'https://www.pref.aichi.jp/uploaded/attachment/632522.pdf#page=25'],
        [tr(' 海上保安庁',' JCG'),'https://www1.kaiho.mlit.go.jp/shoshi/tsuiho/pdf/101/101-2020-08.pdf#page=42']]){
        const link=document.createElement('a');link.target='_blank';link.rel='noopener';link.href=url;link.textContent=label;
        $('depthNote').append(link);
      }
    }
    if(chiba){
      cells.unshift(['中央ふ頭 A〜E・所定水深','A–E design depth','10 m'],['中央ふ頭 F〜H・所定水深','F–H design depth','12 m']);
      $('depthNote').textContent=tr('千葉県公表の岸壁諸元です。接岸位置は推定です。格子による推定値と実際の水深は異なる場合があります。実航海不可。','Chiba Prefecture design values. Berth position and local readings are estimates. Not for navigation.');
    }
    if(kisarazu||chiba){
      const a=document.createElement('a');a.target='_blank';a.rel='noopener';
      a.href=kisarazu?'https://www.pref.chiba.lg.jp/kouwan/shingikai/chiba-cnp/documents/260331cnpkeikaku.pdf#page=10':'https://www.pref.chiba.lg.jp/kouwan/futou/chiba/dezu.html';
      a.textContent=tr(' 千葉県の資料',' Chiba Prefecture');$('depthNote').append(a);
    }
    $('waterReadings').replaceChildren(...cells.map(([jp,en,value])=>{
      const cell=document.createElement('div'),b=document.createElement('b');
      b.textContent=value;cell.append(tr(jp,en),b);return cell;
    }));
    $('draftLabel').textContent=tr('喫水','Draft')+(sim.draft!=null?tr('（入力値）',' · custom'):sim.own.spec.draftEstimate?tr('（想定）',' · assumed'):tr('（公表要目）',' · nominal'));
  }
  $('waterDetails').onclick=()=>{
    const sim=getSim();
    dialog.querySelector('h2').textContent=tr('潮位と船底余裕','Tide and under-keel clearance');
    $('waterClose').ariaLabel=tr('閉じる','Close');
    $('draftValue').value=sim.draft??sim.own.spec.draft??'';
    $('draftReset').textContent=tr('初期値に戻す','Reset draft');
    $('depthNote').textContent=tr('気象庁の天文潮位（2026年12月〜2027年1月）とGEBCOの約400 m格子から概算。潮位欠測時は平均海面を使用。航路・入出港経路・港内・錨地の指定水域では、補正後の水深を10.5 m以上かつ喫水＋1 m以上と仮定します。船底余裕は水深から喫水を引いた値です。波・船体沈下は未反映。近傍推定は表示専用。実航海には使用不可。','JMA tides (Dec 2026–Jan 2027) and GEBCO (~400 m grid). Mean sea level if tides are unavailable. Modelled passages, harbours and anchorages assume at least 10.5 m and draft + 1 m after tide correction. Static UKC is depth minus draft. Waves and squat omitted. Nearby estimates are for display only. Not for navigation.');
    readings();dialog.showModal();
  };
  $('draftValue').oninput=()=>{
    const box=$('draftValue');
    if(!box.value||!box.checkValidity())return;
    getSim().draft=box.valueAsNumber;readings();refresh();
  };
  $('draftReset').onclick=()=>{
    const s=getSim();delete s.draft;$('draftValue').value=s.own.spec.draft??'';readings();refresh();
  };
  $('waterClose').onclick=()=>dialog.close();
  return dialog;
}
