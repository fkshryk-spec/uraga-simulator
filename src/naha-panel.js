import {nahaFlags,nahaSignals,nahaStage} from './naha-approach.js';
import {paintHoist} from './route-flag-paint.js';
import {signalAt} from './mark-signals.js';

const legs=[
  ['防波堤外側','Outside breakwaters'],['唐口通過','Tokuchi entrance'],
  ['那覇水路入口','Channel entrance'],['那覇ふ頭へ','To Naha Wharf']
];
export function nahaPanel(){
  let node,stage,language;
  function install(){
    node=document.createElement('details');node.id='nahaPanel';
    node.innerHTML='<summary><span></span> <i></i> <i></i> <b></b></summary><section></section>';
    document.body.append(node);
  }
  function update(tr){
    const box=node.querySelector('section');
    box.replaceChildren();
    const line=(s,tag='div')=>{
      const el=document.createElement(tag);el.textContent=s;box.append(el);return el;
    };
    line(tr('新港第1防波堤 南側 · 干ノ瀬と浅ノ瀬の間','South of Shinko No. 1 · Hino-se / Asano-se'));
    line(tr('標識　灯浮標1・4・5号 ／ 導灯は仮想','Aids · buoys 1, 4, 5 / virtual leading lights'));
    line(tr('水深未確認 · 推定経路 · 実航海不可','Depth unknown · simulated · not for navigation'),'strong');
    line(tr('速力　他船に危険を及ぼさない速力（数値未確認）','Speed · avoid danger to traffic, numeric limit unverified'));
    line(tr('那覇・那覇第二信号所　模擬1信','Naha stations 1 & 2 · simulated signal 1'),'h4');
    for(const s of nahaSignals)line(tr(...s.name));
    line(tr('500総トン以上は事前通報対象 · ゲームは送信なし','≥500 GT advance report · game sends no messages'));
    line(tr('進路表示　2代・N ／ JP NAH N','Intent · 2nd substitute + N / JP NAH N'),'h4');
    const flags=line('');
    for(const [code,jp,en] of nahaFlags){
      const entry=document.createElement('span');
      const canvas=document.createElement('canvas');
      paintHoist(canvas,code);
      entry.append(canvas,tr(code[0]+'代・'+code[1]+' '+jp,code+' '+en));flags.append(entry);
    }
  }
  return (sim,tr,visible)=>{
    if(!visible||!sim.west?.route?.nahaEntry){
      if(node)node.hidden=true;
      return;
    }
    if(!node)install();
    node.hidden=false;
    const next=nahaStage(sim),lang=tr('日','en');
    if(language!==lang||stage!==next){
      if(language!==lang)update(tr);
      language=lang;stage=next;
      node.querySelector('summary span').textContent=tr(...legs[stage]);
      node.querySelector('summary b').textContent=tr('模擬1信・2代N','Sim. 1 · 2N');
    }
    node.classList.toggle('flash',!!signalAt(nahaSignals[0],sim.time));
  };
}
