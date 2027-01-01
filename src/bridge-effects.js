// Original, local bridge sound effects. No audio assets and no network.
import {signalContext} from './whistle.js';
import {bridgeOutput,bridgeGain} from './bridge-mix.js';

export const alarms={
  cpa:['衝突接近','Close approach','alarm'],
  depth:['浅瀬接近','Shallow water','alarm'],
  track:['航路逸脱','Off track','warning'],
  rudder:['操舵機異常','Steering fault','emergency'],
  engine:['機関異常','Engine fault','emergency'],
  caution:['注意の補助音','Optional caution cue','caution']
};
export const priorities={
  emergency:['緊急','Emergency'],alarm:['警報','Alarm'],
  warning:['警告','Warning'],caution:['注意','Caution']
};
export const patterns={
  short:['短音','Short',[1]],long:['長音','Prolonged',[4.2]],
  right:['右転・短1','Starboard · 1',[1]],left:['左転・短2','Port · 2',[1,1]],
  astern:['後進・短3','Astern · 3',[1,1,1]],
  warning:['警告・短5','Danger · 5',[1,1,1,1,1]],
  fog:['霧中・対水速力あり','Fog · making way',[4.2]],
  fogStopped:['霧中・対水停止','Fog · stopped',[4.2,4.2]],
  fogTow:['霧中・曳航中','Fog · towing',[4.2,1,1]]
};
// [pulses, duration, period, base frequency, sound character]
const effects={
  phone:[2,.51,.76,462,'phone'],call:[3,.32,.57,350,'buzz'],
  emergency:[8,.18,.224,865,'sweep'],alarm:[4,.26,.4,716,'pulse'],
  warning:[2,.18,.33,605,'pulse'],caution:[1,.17,.24,510,'soft'],
  watch1:[2,.29,.57,584,'pulse'],watch2:[4,.32,.51,647,'buzz'],
  watch3:[7,.28,.38,804,'sweep']
};
const wave=t=>Math.sin(t*2*Math.PI);
// Effect profiles for the simulator. Neither frequency nor timing is a
// recording or a manufacturer's specification. Direction never changes tone.
const ferries=new Set(['ferry73','ferry','izu118','cargoFerry121','ferry144','ferry145','ferry199','ferry224']);
export const telegraphCue=spec=>ferries.has(spec?.appearance)?'ferryBell':'telegraph';
export const telegraphTime=name=>name==='ferryBell'?.38:.34;
function buzzer(name,rate){
  const ferry=name==='ferryBell',duration=telegraphTime(name);
  const buf=new Float32Array(Math.round(rate*duration));
  const body=ferry?286:254,release=duration-.045;
  // Contact chatter, two casing resonances, then the plunger releasing.
  // Use one bounded waveform so rapid replacements cannot stack voices.
  let phase=0,seed=1557;
  for(let i=0;i<buf.length;i++){
    const t=i/rate;
    seed=(1664525*seed+1013904223)>>>0;
    const noise=seed/2147483648-1;
    phase+=body*(1-.09*Math.exp(-230*t)+.004*wave(46*t))/rate;
    const tooth=Math.tanh(2.25*wave(phase)+.54*wave(phase*2+.08));
    const metal=.19*wave(3*phase+.15)+.13*wave(5*phase)+.065*wave(8*phase+.09);
    const envelope=Math.min(1,t/.011)*Math.exp(-130*Math.max(0,t-release));
    const click=(.26*noise+.18*wave(1570*t))*Math.exp(-300*Math.abs(t-.004));
    const tail=t<release?0:(.11*noise+.09*wave(1041*t))*Math.exp(-105*(t-release));
    const rasp=(.72+.2*wave(49*t)+.058*wave(94*t))*(.64*tooth+metal+.045*noise);
    buf[i]=Math.min(1,t/.001,(duration-t)/.005)*Math.tanh(envelope*rasp+click+tail);
  }
  return buf;
}
export function soundSamples(name,rate=24000){
  if(name==='telegraph'||name==='ferryBell')return buzzer(name,rate);
  if(name==='bell'||name==='bellGong'){
    const buf=new Float32Array(Math.ceil(rate*(name==='bell'?5.29:10.43)));
    // Two distinct, rapidly struck metal bodies. Only one series per tap.
    for(const offset of (name==='bell'?[0]:[0,5.12])){
      const hz=offset?218:827;
      for(let j=0;j<24;j++){
        const start=Math.floor(rate*(offset+j*.207));
        for(let i=0;i<rate*.52;i++){
          const t=i/rate,f=hz*t;
          const env=Math.min(1,t*720)*Math.exp(-10*t);
          buf[i+start]+=env*(.39*wave(f)+.19*wave(f*1.53)+.12*wave(f*2.66));
        }
      }
    }
    return buf;
  }
  const [count,duration,period,hz,type]=effects[name];
  const buf=new Float32Array(Math.ceil(rate*((count-1)*period+duration)));
  for(let k=0;k<count;k++){
    const start=Math.floor(k*period*rate);
    for(let i=0;i<duration*rate;i++){
      const t=i/rate,a=hz*t;
      const env=Math.min(1,t/.009,(duration-t)/.034);
      let y;
      if(type==='buzz'){
        const contact=.68+.22*wave(49*t)+.06*wave(92*t);
        y=contact*Math.tanh(1.84*wave(a)+.68*wave(2*a+.04)+.49*wave(5*a));
      }else if(type==='phone')y=.48*(wave(a)+wave(t*523))*(.74+.24*wave(19*t));
      else if(type==='sweep')y=.78*wave(a+170*t*t/duration);
      else if(type==='soft')y=.52*wave(a)*Math.exp(-8*t);
      else y=.72*wave(a)+.15*wave(2*a);
      buf[start+i]=y*env;
    }
  }
  return buf;
}
export function makeEffects(){
  const active=new Map(),buffers=new Map();
  let context;
  function stop(channel){
    for(const [key,src] of active)if(!channel||key===channel){
      active.delete(key);
      try{src.stop();}catch{}
    }
  }
  function play(key,name){
    if(!bridgeGain(key)||document.hidden)return false;
    try{
      const ctx=signalContext();if(!ctx)return false;
      if(context!==ctx){buffers.clear();context=ctx;}
      let data=buffers.get(name);
      if(!data){
        const signal=soundSamples(name);
        data=ctx.createBuffer(1,signal.length,24000);
        data.getChannelData(0).set(signal);
        buffers.set(name,data);
      }
      stop(key);
      const src=ctx.createBufferSource(),level=ctx.createGain();
      src.buffer=data;level.gain.value=.14;
      src.connect(level);level.connect(bridgeOutput(ctx,key));
      src.onended=()=>{if(active.get(key)===src)active.delete(key);src.disconnect();level.disconnect();};
      src.start();active.set(key,src);
      return true;
    }catch{return false;}
  }
  return {play,stop};
}
