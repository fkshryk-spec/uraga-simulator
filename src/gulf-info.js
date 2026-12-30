import {gulfDimensions} from './gulf-dimensions.js';
import {apronPlan} from './atlantic-plans.js';

export function berthText(port,ship){
  if(port?.coastal)return [port.name,port.note,'選択船　全長 '+ship.length+'　幅 '+ship.beam+'　喫水 '+ship.draft+' m',
    port.kind==='loop'?'沖合一点係留（推定）':'模擬岸壁 '+apronPlan(port).width+' m　余長 '+(apronPlan(port).width-ship.length).toFixed(1)+' m',
    '実際の水深・水先・使用可否は要確認。'].join('\n');
  const a=gulfDimensions[port.key],b=apronPlan(port),off=b.buoy;
  const n=x=>+x.toFixed(2);
  const diff=(val,key)=>val==null?'未確認':n(val)+' m（差 '+n(val-key)+' m）';
  return [a.note,
    '選択船　全長 '+ship.length+'　幅 '+ship.beam+'　喫水 '+ship.draft+' m',
    '資料水深　'+diff(a.depth,ship.draft),
    ...(off?[]:['資料の船幅上限　'+diff(a.beam,ship.beam),
      '資料の係船延長　'+diff(a.length,ship.length),
      '参考航路幅　'+(a.channel??'—')+' m　模擬岸壁 '+b.width+' m']),
    '差は資料値から選択船の寸法を引いた参考値です。実際の海底と通航余裕は未確認です。'
  ].join('\n');
}
