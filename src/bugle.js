// Original short signalling effect for the historical exercise. No samples
// or historical melody. The same Web Audio path is used as the whistle.
import {signalContext} from './whistle.js';
import {bridgeGain,bridgeOutput} from './bridge-mix.js';
export function bugleSignal(rate){
  const data=new Float32Array(Math.ceil(4.85*rate));
  let seed=36,breath=0;
  const tau=2*Math.PI;
  const notes=[[0,.34,3],[.41,.16,3],[.61,.53,4],[1.25,.28,5],[1.61,.80,6],
    [2.71,.23,4],[3.02,.26,5],[3.36,1.08,6]];
  for(const [start,dur,partial] of notes){
    let phase=0;
    for(let i=0;i<rate*dur;i++){
      const t=i/rate,tail=dur-t;
      const env=Math.min(1,t/.017,tail/.047)*(.90+.11*Math.exp(-t*18)-.10*t);
      seed=(1664525*seed+1013904223)>>>0;
      const hiss=seed/2147483648-1;
      breath+=.25*(hiss-breath);
      const bend=1-.048*Math.exp(-t*110)-.009*Math.exp(-tail*45)+.0026*Math.sin(tau*t*5.25)+.002*breath;
      phase+=tau*116.54*partial*bend/rate;
      let y=0;
      for(let j=1;j<=10;j++){
        const a=Math.pow(.68,j-1)*Math.pow(env,.24*j);
        y+=a*Math.sin(phase*j+.37*j);
      }
      data[Math.round(start*rate)+i]=env*(.124*y+(.004+.056*Math.exp(-t*53))*breath);
    }
  }
  for(const delay of [.046,.111,.172]){
    const n=Math.round(delay*rate);
    for(let i=n;i<data.length;i++)data[i]+=.081*data[i-n];
  }
  return data;
}
let live;
export function silenceBugle(){
  if(!live)return;
  const {node,gain,ctx}=live,at=ctx.currentTime;
  gain.gain.cancelScheduledValues(at);
  gain.gain.setValueAtTime(gain.gain.value,at);
  gain.gain.linearRampToValueAtTime(0,at+.015);
  node.stop(at+.017);live=null;
}
export function readyBugle(){return !!signalContext();}
export function soundBugle(){
  silenceBugle();
  if(!bridgeGain('call'))return false;
  const ctx=signalContext();
  if(!ctx)return false;
  const data=bugleSignal(ctx.sampleRate),buf=ctx.createBuffer(1,data.length,ctx.sampleRate);
  buf.copyToChannel(data,0);
  const node=ctx.createBufferSource(),gain=ctx.createGain();
  node.buffer=buf;gain.gain.value=.62;node.connect(gain);gain.connect(bridgeOutput(ctx,'call'));
  live={node,gain,ctx};
  node.onended=()=>{if(live?.node===node)live=null;node.disconnect();gain.disconnect();};
  node.start();return true;
}
