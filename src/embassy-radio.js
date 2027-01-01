// Optional modern overlays. No position broadcast, persistent cache, track
// reconstruction or imitation AIS when a scene has no receiver coverage.
// https://openwaters.io/ais/faq/license/   https://openwaters.io/api/ais/
// https://navcen.uscg.gov/international-vhf-marine-radio-channels-freq
import {observerAIS,observerSource} from './observer-ais.js';
import {LONG_BLAST,soundHorn,stopHorns} from './whistle.js';

const wrap=lon=>lon-360*Math.floor((lon+180)/360);
const utc=ms=>new Date(ms).toISOString().slice(0,19).replace('T',' ')+' UTC';
const reasons={empty:'条件に合う受信船位がありません',network:'通信・配信エラー',
  rate:'取得回数の制限中です。時間を置いて再試行してください',invalid:'応答の形式が不正です'};
const fresh=30*60*1000;

export function setupHistoricRadio(host,read){
  host.innerHTML=`
    <h3>現代の AIS</h3>
    <button type="button" data-get>周辺の AIS を取得</button>
    <button type="button" data-clear disabled>消去</button>
    <small style="display:block">押したときだけ、航行中の海域の範囲を Open Waters に送ります。民間船の受信位置を静止表示します。史実の船位・航海用情報ではありません。</small>
    <small data-result role="status" style="display:block">未取得</small>
    <details>
      <summary>現代 AIS の出典・利用条件</summary>
      <a href="https://openwaters.io/ais/faq/license/" target="_blank" rel="noopener noreferrer">Open Waters AIS</a>
      <small data-credit style="display:block;overflow-wrap:anywhere"></small>
    </details>
    <h3>国際 VHF（模擬）</h3>
    <button type="button" data-call>CH16 呼出</button>
    <button type="button" data-report disabled>CH13 船位連絡</button>
    <button type="button" data-end disabled>終了</button>
    <small data-vhf role="status" style="display:block">画面内の交信例です。実際の送受信はありません。</small>
    <h3>汽笛</h3>
    <button type="button" data-short>短音 1秒</button>
    <button type="button" data-long>長音 ${LONG_BLAST}秒</button>
    <button type="button" data-stop>止める</button>
    <small data-horn role="status" style="display:block">ボタンで合成音を鳴らします。</small>`;
  const el=k=>host.querySelector('[data-'+k+']');
  let marks=[],snapshot,centre,version=0,calling=false;
  function reset(message){
    marks=[];snapshot=centre=null;
    el('credit').replaceChildren();
    el('result').textContent=message;
    el('get').disabled=false;el('clear').disabled=true;
  }
  function showSources(sources){
    const credits=el('credit');
    credits.replaceChildren();
    // Only links from the bundled attribution constants are rendered.
    for(const text of sources){
      const line=document.createElement('p');
      for(const part of text.split(/(https:\/\/[^\s)]+)/g)){
        if(!part.startsWith('https://')){line.append(part);continue;}
        const a=document.createElement('a');
        a.href=part;a.textContent=part;a.target='_blank';a.rel='noopener noreferrer';line.append(a);
      }
      credits.append(line);
    }
  }
  function tick(){
    if(!snapshot)return;
    const {lat,lon}=read();
    if(Math.abs(lat-centre.lat)>1||Math.abs(wrap(lon-centre.lon))>1){
      reset('取得した範囲を出ました。再取得してください。');return;
    }
    const now=Date.now();
    const kept=snapshot.reports.filter(s=>s.seen>=now-fresh);
    if(!kept.length){reset('船位の受信から30分経過しました。再取得してください。');return;}
    if(kept.length===marks.length)return;
    snapshot.reports=kept;
    marks=kept.map(({lat,lon})=>({lat,lon}));
    const newest=kept.reduce((t,s)=>Math.max(t,s.seen),0);
    const sources=[...new Set(kept.map(s=>observerSource(s.source)))];
    showSources(sources);
    el('result').textContent='現代 AIS '+marks.length+'隻'+(snapshot.partial?'（一部）':'')+
      ' ｜ 取得 '+utc(snapshot.at)+' ｜ 最新受信 '+utc(newest)+' ｜ 受信後30分以内';
  }
  el('clear').onclick=()=>{version++;reset('消去しました');};
  el('get').onclick=async()=>{
    const token=++version;
    reset('取得中…');
    const {lat,lon}=read();
    if(!Number.isFinite(lat)||Math.abs(lat)>90||!Number.isFinite(lon)){
      reset('航行地点を確認できません。');return;
    }
    // Integer tile centre hides fine movement. observerAIS wraps the dateline.
    centre={lat:Math.round(lat),lon:Math.round(wrap(lon))};
    el('get').disabled=true;el('clear').disabled=false;
    try{
      const {lat:y,lon:x}=centre;
      const data=await observerAIS([x-1,y-1,x+1,y+1]);
      if(token!==version)return;
      if(data.fallback||data.tooWide||!data.ships.length){
        reset('AIS 未取得 ｜ '+(reasons[data.reason]??'対象海域の情報がありません'));return;
      }
      snapshot={at:data.at,partial:data.truncated,
        reports:data.ships.filter(s=>s.observed).map(({lat,lon,seen,source})=>({lat,lon,seen,source}))};
      el('get').disabled=false;
      tick();
    }catch{if(token===version)reset('AIS 未取得 ｜ '+reasons.network);}
  };
  function call(on,message){
    calling=on;el('call').disabled=on;el('report').disabled=el('end').disabled=!on;
    el('vhf').textContent=message;
  }
  el('call').onclick=()=>call(true,'模擬 CH16 ｜ こちら航行船。船位の連絡を希望します。応答例「了解、CH13へ」');
  el('report').onclick=()=>{
    if(!calling)return;
    const {lat,lon,heading,speed}=read();
    if(![lat,lon,heading,speed].every(Number.isFinite))return;
    const east=wrap(lon),course=Math.round((heading%360+360)%360)%360;
    el('vhf').textContent='模擬 CH13 ｜ 自船 '+Math.abs(lat).toFixed(3)+(lat<0?'°S ':'°N ')+
      Math.abs(east).toFixed(3)+(east<0?'°W':'°E')+'　船首 '+String(course).padStart(3,'0')+
      '°　速力 '+speed.toFixed(1)+' kt。応答例「受信しました」';
  };
  el('end').onclick=()=>call(false,'模擬交信を終了しました。');
  function whistle(duration){
    const {length}=read();
    const ok=soundHorn({spec:{length:Number.isFinite(length)?length:77.32}},duration,null,.28);
    el('horn').textContent=ok?'合成汽笛 ｜ '+duration+'秒':'消音中、または再生できません。';
  }
  el('short').onclick=()=>whistle(1);
  el('long').onclick=()=>whistle(LONG_BLAST);
  el('stop').onclick=()=>{stopHorns();el('horn').textContent='停止しました。';};
  return {tick,positions:()=>marks};
}
