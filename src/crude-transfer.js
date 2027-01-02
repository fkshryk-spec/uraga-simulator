import {move,rad} from './north-voyage.js';

// Optional cargo operation for the Ras Tanura and Yanbu departures.
// Cargo, times and ballasting are illustrative. No change to ship specifications,
// hydrodynamics, steering, survey depths, warnings or the voyage speed limiter.
export const CARGO_T = 270000;
const connect = 480, pump = 20*3600, ramp = 3600, isolate = 600, recover = 600, release = 300;
const startDrain = connect+pump;
export const alongsideSeconds = startDrain+isolate+recover;
const cleared = alongsideSeconds+release, finish = cleared+300;
const unit = x => Math.min(1,Math.max(0,x));
const smooth = x => {const t=unit(x);return t*t*(3-2*t);};
export function hasOilBerth(s){
  return s?.region==='me' && (s.id==='me'||s.id==='me-japan'||s.id==='me-yanbu') && s.start===0 && (s.ship?.id==='vlcc'||s.ship?.id==='vlccBlack');
}
export function isCargoRecord(v){
  return Number.isFinite(v?.seconds)&&v.seconds>=0&&v.seconds<=finish&&
    typeof v.leaving==='boolean'&&typeof v.sailed==='boolean'&&
    (v.leaving?v.seconds>=alongsideSeconds:v.seconds<=alongsideSeconds)&&v.sailed===(v.seconds===finish);
}
export function secured(s){return !!s?.transfer && !s.transfer.sailed && hasOilBerth(s);}
export function beginTransfer(s){
  if(!hasOilBerth(s)||s.at!==0||s.speed!==0||s.dock||s.transfer||s.done)return false;
  s.transfer={seconds:0,leaving:false,sailed:false};
  s.order=0;s.pilot=false;s.helm=0;
  return true;
}
export function oilStatus(s){
  const c=s.transfer;
  if(!c||!hasOilBerth(s))return null;
  const t=c.seconds,u=unit((t-connect)/pump)*pump;
  // Integrated trapezoid, with an hour each for raising and easing the rate.
  const effective=u<ramp?u*u/(2*ramp):u<=pump-ramp?u-ramp/2:pump-ramp-(pump-u)**2/(2*ramp);
  const fraction=unit(effective/(pump-ramp));
  const phase=c.sailed?'away':c.leaving?(t<cleared?'release':'assist'):t<connect?'connect':
    t<startDrain?(u<ramp?'ramp':u<pump-ramp?'fill':'trim'):
    t<startDrain+isolate?'drain':t<alongsideSeconds?'stow':'ready';
  return {phase,fraction,tonnes:CARGO_T*fraction,lift:8*(1-fraction),
    tonnesHour:unit(Math.min(u,pump-u)/ramp)*CARGO_T*3600/(pump-ramp),
    arm:smooth(t/connect)*(1-smooth((t-startDrain-isolate)/recover)),
    lines:1-smooth((t-alongsideSeconds)/release),
    offset:70*smooth((t-cleared)/(finish-cleared)),
    timeLeft:Math.max(0,(c.leaving?finish:alongsideSeconds)-t)};
}
export function letGo(s){
  if(!secured(s)||s.paused||oilStatus(s).phase!=='ready')return false;
  s.transfer.leaving=true;
  s.rate=Math.min(20,s.rate);
  return true;
}
export function advanceCargo(s,seconds){
  if(!secured(s)||s.paused||s.done||!(seconds>0)||!Number.isFinite(seconds))return;
  const c=s.transfer;
  const end=c.leaving?finish:alongsideSeconds;
  const dt=Math.min(end-c.seconds,seconds);
  if(!(dt>0))return;
  // A short assisted move off the dolphins while the main engine is still
  // stopped. Integrate displacement, including stores resumed mid-assist.
  const delta=70*(smooth((c.seconds+dt-cleared)/300)-smooth((c.seconds-cleared)/300));
  if(delta){
    const dx=delta*Math.cos(s.heading*rad),dz=delta*Math.sin(s.heading*rad);
    Object.assign(s,move(s,dx,dz));s.driftX+=dx;s.driftZ+=dz;
  }
  c.seconds+=dt;
  s.elapsed+=dt;s.epoch+=1000*dt;
  if(c.leaving&&c.seconds>=finish){
    c.sailed=true;
    // Only the explicit cast-off / ahead order can start the engine.
    s.order=4;s.rate=Math.min(s.rate,5);
  }
}
export const transferLabels={
  connect:'荷役アームを接続中',ramp:'原油積み込み開始',fill:'原油積み込み中',
  trim:'仕上げ積み',drain:'送油停止・残油処理',stow:'荷役アームを格納中',
  ready:'積み込み完了・離桟待ち',release:'係留索を放しています',assist:'タグ支援で離桟中（模擬）',away:'離桟'
};
