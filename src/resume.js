import {voyageLog,resumeRestriction} from './voyage-log.js';
import {timeFmt} from './coordinates.js';

const $=id=>document.getElementById(id);
const stamp=p=>timeFmt.format(p.state.epoch+Math.round(p.time*1000))+' JST';

// A choice is inert until confirmed. Never replace the live scene to preview a save.
export function setupResume({getSim,tr,readControls,paint,quiet}){
  const log=voyageLog(readControls), dialog=$('voyageLog'), select=$('resumePoint');
  const restriction=p=>resumeRestriction(getSim(),p,tr(false,true));
  function begin(){
    const sim=getSim();
    if(!sim.atPark&&!sim.ended)log.save(sim);
    $('logOpen').disabled=!log.pages.length;
  }
  function clear(){
    if(dialog.open)dialog.close();
    log.clear();select.replaceChildren();
    $('logOpen').disabled=true;
  }
  function ending(){
    const sim=getSim(),p=log.pages[log.tenBack(sim.time)];
    $('resumeTen').hidden=$('endReview').hidden=!p;
    if(!p)return;
    const reason=restriction(p);
    $('resumeTen').disabled=!!reason;
    if(reason){
      $('resumeLabel').textContent=reason;
      $('resumeWhen').textContent='';
      return;
    }
    $('resumeLabel').textContent=p.time<1?tr('出航時点に戻る','Back to departure'):tr('約10分前から再開','Resume ~10 min earlier');
    $('resumeWhen').textContent=stamp(p)+tr('　1倍速・一時停止',' · Paused at 1×');
  }
  function open(){
    if(!log.pages.length||dialog.open)return;
    const sim=getSim();
    quiet();
    const choices=log.pages.map((page,i)=>{
      const sec=Math.max(0,Math.round(sim.time-page.time));
      const minutes=Math.floor(sec/60),seconds=String(sec%60).padStart(2,'0');
      const age=page.time<1?tr('出航時','Departure'):tr(minutes+'分'+seconds+'秒前',minutes+'m '+seconds+'s ago');
      const reason=restriction(page),option=new Option(stamp(page)+'　·　'+(reason||age),String(i));
      option.disabled=!!reason;
      return option;
    });
    select.replaceChildren(...choices.reverse());
    const preferred=String(log.tenBack(sim.time));
    const eligible=choices.filter(o=>!o.disabled);
    select.value=eligible.find(o=>o.value===preferred)?.value??eligible[0]?.value??preferred;
    $('logResume').disabled=!eligible.length;
    dialog.showModal();
  }
  function resume(i){
    if(!log.pages[i]||restriction(log.pages[i]))return;
    quiet();
    const controls=log.resume(getSim(),i);
    if(dialog.open)dialog.close();
    $('ending').hidden=true;
    paint(controls);
  }
  $('logOpen').onclick=open;
  $('endReview').onclick=open;
  $('resumeTen').onclick=()=>resume(log.tenBack(getSim().time));
  $('logClose').onclick=()=>dialog.close();
  $('logResume').onclick=()=>resume(+select.value);
  return {log,begin,clear,ending,open,isOpen:()=>dialog.open};
}
