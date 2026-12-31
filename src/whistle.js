import {METRES_PER_NM as NM} from './units.js';
import {bridgeGain,bridgeOutput} from './bridge-mix.js';
// COLREG Annex III §1, forward reference ranges in still air. All world
// coordinates are metres, with +x east, +z south and heading clockwise.
const SOUND_SPEED=343, SAMPLE_RATE=24000;
// 海上衝突予防法第32条. Allow for attack and release above the 4 s floor.
export const LONG_BLAST=4.2;
export function whistleRange(ship){
  const l=ship.spec.length;
  return NM*(l>=200?2:l>=75?1.5:l>=20?1:.5);
}

function pitch({length:l,model}){
  if(l>=200)return l>=300?92:116;
  if(l>=75)return model==='escort'?156:model==='passenger'||model==='ferry'?222:178;
  if(l>=20)return model==='jetfoil'?362:298;
  return 490;
}

export const rangeAtAngle=(ship,angle)=>whistleRange(ship)*(.75+.25*Math.cos(angle));
export const soundSpeed=SOUND_SPEED;
export function whistleAt(source,listener){
  const x=listener.x-source.x,z=listener.z-source.z;
  const d=Math.hypot(x,z), from=source.heading??0, to=listener.heading??0;
  const cosine=d?(x*Math.sin(from)-z*Math.cos(from))/d:1;
  // Illustrative continuous directivity, not a measured horn polar pattern.
  const directivity=.75+.25*Math.max(-1,Math.min(1,cosine));
  const range=whistleRange(source)*directivity;
  const audible=d<=range;
  const pan=d?-(x*Math.cos(to)+z*Math.sin(to))/d:0;
  return {distance:d,range,delay:d/SOUND_SPEED,audible,
    gain:audible?directivity/(1+d/320):0,
    pan:Math.max(-1,Math.min(1,pan)),frequency:pitch(source.spec)};
}

let context;
const buffers=new Map(), voices=new Set();

// Call from a real user gesture, also when enabling remote sound before
// the first local blast. A blocked browser must never stop the simulation.
export function signalContext(){return context?.state==='running'||enableHorn()?context:null;}
export function enableHorn(){
  const Audio=globalThis.AudioContext??globalThis.webkitAudioContext;
  if(!Audio)return false;
  try{
    if(!context||context.state==='closed'){
      if(globalThis.navigator?.userActivation?.hasBeenActive===false)return false;
      context=new Audio();
      buffers.clear();
    }
    if(context.state==='suspended'||context.state==='interrupted'){
      if(globalThis.navigator?.userActivation?.isActive===false)return false;
      context.resume().catch(()=>{});
    }
    return true;
  }catch{return false;}
}

const smooth=x=>x>=1?1:x*x*(3-2*x);

// A single pneumatic blast. The valve opens first, the resonator locks on
// slightly later, and pressure falls away before the end of the signal.
function hornBuffer(hz,duration){
  const key=hz+'/'+duration;
  if(buffers.has(key))return buffers.get(key);
  const buffer=context.createBuffer(1,SAMPLE_RATE*duration,SAMPLE_RATE);
  const out=buffer.getChannelData(0), tau=Math.PI*2;
  const deep=hz<200, attack=deep ? .105 : .065, release=deep ? .15 : .09;
  let phase=0, seed=12345+hz, hiss=0, flutter=0;
  for(let i=0;i<out.length;i++){
    const time=i/SAMPLE_RATE, left=(out.length-1-i)/SAMPLE_RATE;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/2147483648-1;
    hiss+=.42*(noise-hiss);
    flutter+=.0017*(noise-flutter);
    const rise=smooth(time/attack), fall=smooth(left/release);
    const pressure=rise*fall;
    phase+=tau*hz/SAMPLE_RATE*(.938+.062*pressure+.03*flutter+.0018*Math.sin(31*time));
    const fundamental=Math.sin(phase);
    const brass=.47*fundamental+(deep ? .34 : .22)*Math.sin(2*phase+.5)
      +.145*Math.sin(3*phase-.2)+.097*Math.sin(4*phase+1.1)
      +.062*Math.sin(5*phase+.8)+.032*Math.sin(7*phase-.6);
    const air=hiss*(.037+.19*(1-pressure))*smooth(time/.012)*smooth(left/.035);
    out[i]=.84*Math.tanh(1.35*(brass*pressure*(1+.32*flutter)+air));
  }
  buffers.set(key,buffer);
  return buffer;
}

// Sound time stays in real seconds, independent of the simulation frame rate.
export function soundHorn(ship,duration,listener=null,volume=1){
  if(duration!==1&&!(duration>=4&&duration<=6))return false;
  const a=listener?whistleAt(ship,listener):
    {audible:true,frequency:pitch(ship.spec),gain:1,pan:0,delay:0,distance:0};
  if(!a.audible||!bridgeGain('whistle')||!enableHorn())return false;
  try{
    // Reserve headroom for overlapping blasts and a slot for the player.
    if(voices.size>=(listener?7:8))return false;
    const voice=context.createBufferSource(), gain=context.createGain();
    voice.buffer=hornBuffer(a.frequency,duration);
    gain.gain.value=.12*a.gain*Math.max(0,Math.min(1,volume));
    let tail=voice;
    if(listener){
      const filter=context.createBiquadFilter();
      filter.type='lowpass';
      filter.frequency.value=5200/(1+a.distance/700);
      filter.Q.value=.65;
      tail.connect(filter);tail=filter;
      if(context.createStereoPanner){
        const panner=context.createStereoPanner();
        panner.pan.value=.9*a.pan;
        tail.connect(panner);tail=panner;
      }
    }
    tail.connect(gain);
    gain.connect(bridgeOutput(context,'whistle'));
    voice.onended=()=>{voices.delete(voice);gain.disconnect();voice.disconnect();};
    voice.start(context.currentTime+a.delay);
    voices.add(voice);
    return true;
  }catch{return false;}
}

export function stopHorns(){
  for(const voice of voices)voice.stop();
  voices.clear();
}
