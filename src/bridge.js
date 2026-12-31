import {whistleRange,soundHorn,stopHorns,LONG_BLAST} from './whistle.js';
import {bridgeGain} from './bridge-mix.js';
import {signalTraffic} from './giveway.js';
import {formatDistance} from './distance.js';
import {dateFmt,timeFmt} from './coordinates.js';
import {historyInput} from './morning.js';

const $=id=>document.getElementById(id);
export const jstInput=ms=>dateFmt.format(ms)+'T'+timeFmt.format(ms).slice(0,5);
export function parseJST(text){
  const stamp=Date.parse(text+':00+09:00');
  return Number.isFinite(stamp)&&jstInput(stamp)===text?stamp:NaN;
}
export function setupHistory(start,tr){
  const modal=$('historyPanel'),input=$('pastTime');
  $('history').onclick=()=>{
    $('history').blur();
    input.max=jstInput(Date.now());
    $('historyError').textContent='';
    modal.showModal();
  };
  for(const [key,h] of [['todayEight','08'],['todayNight','20']])$(key).onclick=()=>{
    const now=Date.now(),eight=Date.parse(dateFmt.format(now)+'T'+h+':00:00+09:00');
    input.value=jstInput(eight>now?eight-86400000:eight);
  };
  for(const [key,n] of [['previousDay',1],['previousWeek',7]]){
    $(key).onclick=()=>{
      const at=parseJST(input.value);
      input.value=jstInput((Number.isFinite(at)?at:Date.now())-n*86400000);
    };
  }
  $('historyCancel').onclick=()=>modal.close();
  $('historyForm').onsubmit=e=>{
    e.preventDefault();
    const at=parseJST(input.value);
    if(!Number.isFinite(at)||at>Date.now()){
      $('historyError').textContent=tr('過去の日時を指定してください。','Choose a past date and time.');return;
    }
    let ids;
    try{ids=historyInput($('pastShips').value);}
    catch{$('historyError').textContent=tr('MMSIは9桁で12隻までです。','Enter up to twelve 9-digit MMSIs.');return;}
    modal.close();
    start(at,ids);
  };
  return modal;
}
// The simulation and chart still receive a signal on a muted or blocked device.
export function issueHorn(sim,duration){
  const {spec,x,z,heading}=sim.own;
  sim.signal={spec,x,z,heading,start:performance.now(),duration};
  const counts=sim.traffic?signalTraffic(sim,sim.signal.start):{reach:0,small:0,fishing:0};
  return {...counts,played:soundHorn(sim.own,duration)};
}
export function setupHorn(getSim,tr){
  let timer=null,poll=null;
  function clear(){
    clearInterval(poll);
    clearTimeout(timer);
    $('hornFeedback').hidden=true;
    for(const id of ['hornShort','hornLong'])$(id).classList.remove('playing');
  }
  function cancel(){clear();stopHorns();getSim().signal=null;}
  function play(long){
    const sim=getSim();if(sim.ended)return;
    cancel();
    const duration=long?LONG_BLAST:1;
    const {played,reach,small,fishing}=issueHorn(sim,duration);
    const feedback=$('hornFeedback');
    feedback.textContent=tr('推定範囲内 ','Within range ')+reach+tr('隻',' vessels')+
        (small?tr('（航行中の小型艇',' (moving pleasure craft ')+small+tr('隻）',')'):'')+
        (fishing?tr('（操業漁船',' (fishing boats ')+fishing+tr('隻）',')'):'');
    $(long?'hornLong':'hornShort').classList.add('playing');
    if(!played)feedback.textContent+=' · '+(bridgeGain('whistle')?tr('音声を再生できません','Audio unavailable'):tr('消音中','Muted'));
    const lead=long?tr('長音1回 · 例 狭水道の死角','1 long · e.g. blind bend'):
      tr('短音1回 · 互いに見えるときの動力船の右転','1 short · turning to starboard in sight');
    const detail=feedback.textContent,signal=sim.signal;
    let previous;
    function update(){
      if(getSim()!==sim||sim.signal!==signal)return clear();
      const phase=signal.response||'none';
      if(phase===previous)return;
      previous=phase;
      const note=phase==='waiting'?tr('前方船へ伝搬中','Travelling to CPU vessel'):
        phase==='moving'?tr('CPU船が退避中','CPU moving clear'):
        phase==='hold'?tr('CPU船の退避余地なし','CPU unable to move clear'):
        phase==='clear'?tr('CPU船が退避動作を終了','CPU manoeuvre ended'):'';
      feedback.textContent=lead+' · '+detail+(note?' · '+note:'');
    }
    update();poll=setInterval(update,200);
    feedback.hidden=false;
    timer=setTimeout(clear,signal.response?8500:4600);
  }
  for(const id of ['hornShort','hornLong'])$(id).onclick=()=>{$(id).blur();play(id==='hornLong');};
  $('hornInfo').onclick=()=>{
    const own=getSim().own;
    const reach=whistleRange(own);
    $('hornSummary').textContent=tr('自船・正船首方向 約 ','Own whistle · forward ≈ ')+formatDistance(reach)+'\n'+
      tr('真横 約 ','Beam ≈ ')+formatDistance(reach*.75)+tr('　船尾 約 ',' · Astern ≈ ')+formatDistance(reach*.5)+
      tr('（方向補正は推算）',' (estimated)');
    $('hornPanel').showModal();
  };
  $('hornClose').onclick=()=>$('hornPanel').close();
  return {play,cancel};
}
