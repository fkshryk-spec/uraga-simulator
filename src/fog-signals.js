// Sound synthesis only. Never send a VHF message or activate a ship's horn.
// NGA examples use "Horn: Mo.(U) ev. 30s" or "Siren: 1 bl. ev. 20s".
// Unknown sequences remain text-only. Use published blast/silence pairs
// when present. Accent, timbre, range and absent intra-group times are estimates.
import {METRES_PER_NM} from './units.js';
const morse={A:'.-',B:'-...',C:'-.-.',D:'-..',E:'.',F:'..-.',G:'--.',H:'....',I:'..',J:'.---',K:'-.-',
  L:'.-..',M:'--',N:'-.',O:'---',P:'.--.',Q:'--.-',R:'.-.',S:'...',T:'-',U:'..-',V:'...-',W:'.--',X:'-..-',Y:'-.--',Z:'--..'};
export function fogPattern(source){
  const match=typeof source==='string'&&source.match(/\b(horn|siren|bell|diaphone|whistle)\s*:?\s*(?:mo\.?\s*\(\s*([a-z])\s*\)|(\d+)\s*(?:bl|str|blasts?)\.?)?\s*(?:ev\.?|every)?\s*([\d.]+)\s*s\b/i);
  if(!match)return null;
  const kind=match[1].toLowerCase(),period=Number(match[4]);
  if(!(period>0))return null;
  const pairs=Array.from(source.matchAll(/bl\.\s*([\d.]+)\s*s\s*[,;]\s*si\.\s*([\d.]+)\s*s/gi));
  if(!pairs.length){
    // U.S. entries often put the duration before the type of interval.
    pairs.push(...source.matchAll(/([\d.]+)s\s*bl\s*-\s*([\d.]+)s\s*si/gi));
    const single=source.match(/\(([\d.]+)s\s*bl\)/i);
    if(!pairs.length&&single&&match[3]==='1')pairs.push(['',single[1],period-Number(single[1])]);
  }
  const pulses=[];
  let cursor=0;
  if(pairs.length){
    for(const [,a,b] of pairs){
      pulses.push([cursor,cursor+Number(a)]);cursor+=Number(a)+Number(b);
    }
    if(cursor>period+.01)return null;
  }else{
    const word=match[2]?morse[match[2].toUpperCase()]:'.'.repeat(Math.min(20,Number(match[3]??1)));
    const unit=Math.min(.8,period/(4*word.length+1));
    for(const dot of word){
      const duration=(dot==='.'?1:3)*unit;
      pulses.push([cursor,cursor+duration]);
      cursor+=duration+unit;
    }
  }
  return {kind,period,pulses,estimated:!pairs.length};
}
const signals=new WeakMap();
export function fogSound(marks,ship,t,visibility,code){
  if(!marks)return null;
  const fog=visibility<1000||code===45||code===48;
  let list=signals.get(marks);
  if(!list){
    list=marks.filter(m=>m.fog&&!m.fogOnRequest).map(m=>({m,p:fogPattern(m.fog)})).filter(o=>o.p);
    signals.set(marks,list);
  }
  let strongest=0,sound=null;
  for(const {m,p} of list){
    if(!fog&&!m.fogContinuous)continue;
    const d=Math.hypot(m.x-ship.x,m.z-ship.z);
    const gain=Math.max(0,1-d/(2*METRES_PER_NM));
    if(!(gain>strongest))continue;
    const phase=t%p.period;
    if(!p.pulses.some(([from,to])=>phase>=from&&phase<to))continue;
    strongest=gain;
    sound={gain,frequency:({horn:193,siren:410,diaphone:147,whistle:570,bell:780})[p.kind]};
  }
  return sound;
}
