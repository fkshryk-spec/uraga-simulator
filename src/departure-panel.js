import {mayUnberth,startDeparture,departureOrder,checks,tugGuidance,tugProgress} from './unberth.js';
import {hullGap} from './hull-gap.js';
import {lineGaps} from './line-contact.js';
import {leads} from './mooring-work.js';

export function departurePanel(panel,cast,line){
  const box=document.createElement('section'),label=document.createElement('strong'),values=document.createElement('div'),keys=document.createElement('div');
  box.id='unberth';
  box.style.cssText='display:grid;gap:4px;max-width:min(82vw,520px);pointer-events:auto';
  values.style.cssText='font-variant-numeric:tabular-nums;color:#c1dce5;font-size:.94em';
  keys.style.cssText='display:flex;gap:5px;flex-wrap:wrap';
  box.append(label,values,keys);panel.append(box);
  const buttons={},shown=new Set();
  let active;
  function option(key,text,disabled=false){
    const btn=buttons[key]??=document.createElement('button');
    if(!btn.id){
      btn.id='depart-'+key;btn.type='button';
      btn.style.cssText='padding:6px 9px;color:#072938;background:#88e7dc;border:0;border-radius:5px;cursor:pointer';
      btn.onclick=()=>{
        if(!active)return;
        if(key==='begin'||key==='quick')startDeparture(active,key==='quick');
        else departureOrder(active,key);
      };
      keys.append(btn);
    }
    if(btn.textContent!==text)btn.textContent=text;
    btn.disabled=disabled;btn.style.opacity=disabled?'.55':'1';shown.add(btn);
  }
  return (s,tr,set)=>{
    const d=s.departure,ready=d||mayUnberth(s);
    active=ready?s:null;
    box.hidden=line.hidden=false;
    box.style.display=ready?'grid':'none';
    if(!ready){
      if(s.mooring&&s.mooring.work?.release==null&&s.mooring.edge.raftId==null&&tugGuidance(s).count>0)cast.hidden=true;
      return;
    }
    shown.clear();
    cast.hidden=line.hidden=true;
    let title='',info='';
    if(!d){
      title=tr('係留完了 · 出港手順を選択','All fast · choose departure');
      const f=s.mooring;
      if(f?.work?.padSlots){
        const {auxiliary,fixed,compression,source}=lineGaps(s.own,f);
        const metres=v=>v==null?'—':v.toFixed(2)+' m';
        const aux=auxiliary==null?'':tr('補助 ','Aux ')+metres(auxiliary)+
          tr('（圧縮 ',' (deflection ')+metres(compression)+tr('）',') ');
        info=aux+(source==='box'?tr('全幅推定 ','Beam est. '):'')+tr('固定 ','Fixed ')+metres(fixed);
      }
      option('begin',tr('出港から','Departure checks'));
      option('quick',tr('離岸から','Unberthing'));
    }else{
      const tg=tugProgress(s),plan=tugGuidance(s),b=s.own;
      const gaps=hullGap(b,d.side,[d.edge]);
      const dist=n=>n==null?'—':Math.max(0,n).toFixed(1)+' m';
      const gap=tr('船首 ','Bow ')+dist(gaps.bow)+tr('　船尾 ','  Stern ')+dist(gaps.stern);
      const factors=[b.spec.length+' m',plan.assist?tr('バウ有','Bow thruster'):tr('バウ無','No bow thruster'),
        plan.hazard&&tr('危険物想定','Hazardous cargo assumed'),plan.restricted&&tr('岸壁長制約','Short berth'),
        plan.impaired&&tr('主機制限','Engine restricted'),plan.wind>=10&&tr('強風','Strong wind'),
        plan.current>=.65&&tr('強潮流','Strong current')].filter(Boolean);
      const status=tr('タグ接続 ','Tugs made fast ')+tg.ready+tr(' · 必要 ',' · required ')+tg.need+tr('（推定）',' (est.)')+' · '+factors.join(' / ');
      const waiting=tg.ready<tg.need;
      const requireTug=()=>option('call',tg.pending?tr('タグ接近中','Tugs approaching'):tr('船首尾にタグ要請','Call tugs fore and aft'),!!tg.pending);
      if(d.phase==='checks'){
        const n=d.task;
        title=(n+1)+' / '+checks.length+tr('　模擬確認 · ','  Sim. check · ')+tr(...checks[n]);
        info=n===6?status:n===0?tr('喫水 ','Draught ')+(s.draft??b.spec.draft)?.toFixed(1)+' m':gap;
        if(n===5&&plan.yokohama)info=tr('横浜 · 水先人なしはタグ・綱取り艇を可能な限り要請','Yokohama · without pilot request tugs and line boats where possible');
        if(n===6&&plan.available&&tg.ready<2)requireTug();
        option('confirm',tr('確認して次へ','Confirm'),n===6&&waiting);
        option('cancel',tr('戻る','Back'));
      }else if(d.phase==='select'){
        title=waiting?tr('離岸前にタグを要請','Make tugs fast before letting go'):tr('もやいを減らす · 最後に残す索を選択','Single up · select the last line');
        info=plan.available?status:gap;
        if(d.noPad)info=tr('支点側に防舷材なし・別の離岸方法を選択','No pad at this end · choose another departure');
        if(plan.available&&tg.ready<2)requireTug();
        if(!waiting){
          option('bow',tr('後部索で船首を開く','Bow off · aft spring'));
          option('stern',tr('前部索で船尾を開く','Stern off · fwd spring'));
          option('direct',tr('全索を放す','Let go all'));
        }
        option('cancel',tr('戻る','Back'));
      }else if(d.phase==='single'){
        title=tr('順に放す · ','Let go · ')+tr(...leads[s.mooring.work.single.active??5].slice(0,2));
        info=gap+' · '+status;
      }else if(d.phase==='spring'){
        const bow=d.idx===3,side=d.side>0?tr('右舵','starboard'):tr('左舵','port');
        title=tr(...leads[d.idx].slice(0,2))+' · '+(d.open?
          (bow?tr('船首が開いた','Bow is clear'):tr('船尾が開いた','Stern is clear'))+tr(' · 機関停止',' · Stop engine'):
          d.windOn?tr('圧流 · 停止してタグ支援を検討','Set on · stop and consider tugs'):
          (bow?tr('船尾支点・後進','Stern fender · astern'):tr('船首支点・前進','Bow fender · ahead'))+' · '+side);
        info=gap+' · '+d.length.toFixed(2)+' m (+'+d.stretch.toFixed(2)+') · '+d.tension.toFixed(1)+tr(' kN 推定',' kN est.');
        if(!b.docking)option('ease',bow?tr('後進＋岸壁側へ舵','Astern + helm to quay'):tr('前進＋岸壁側へ舵','Ahead + helm to quay'));
        option('stop',tr('機関停止','Stop engine'));
        option('slip',tr('索を放し回収','Let go & recover'),!d.open&&!tg.ready||!!b.throttle||b.docking?.powered||Math.abs(d.power)>=.016||d.tension>=.5||waiting);
        if(waiting||plan.available&&tg.ready<2&&!d.open)requireTug();
      }else if(d.phase==='recover'){
        title=tr('スプリング回収中 · 機関使用不可','Recovering spring · engines blocked');
        info=gap;
      }else{
        title=d.clear?tr('岸壁から離れました','Clear of the berth'):d.mode==='bow'?tr('索収容 · 前進で離岸','Lines aboard · go ahead'):
          d.mode==='stern'?tr('索収容 · 後進で離岸','Lines aboard · go astern'):tr('全索収容 · 岸壁から離す','All lines aboard · move clear');
        info=gap;
        if(!b.docking&&d.mode!=='direct'&&!d.clear)option('way',d.mode==='bow'?tr('微速前進','Dead slow ahead'):tr('微速後進','Dead slow astern'));
        if(tg.called){
          option('pull',tr('タグ引け','Tugs pull'));
          option('stop',tr('タグ停止','Stop tugs'));
          option('push',tr('タグ押せ','Tugs push'));
        }
        if(d.clear&&tg.loaded)info+=tr(' · タグ停止後、張力と推力の低下を待つ',' · Stop tugs and wait for tension and thrust to drop');
        if(d.clear)option('letgo',tg.called?tr('タグ解放','Let go the tug'):tr('完了','Done'),tg.loaded);
      }
      if(waiting&&(d.phase==='single'||d.phase==='recover')){
        title=tr('索の回収を保留・タグ接続待ち','Line recovery paused · waiting for tugs');
        info=status;
        requireTug();
      }
      if(s.tugs?.result==='shore')info+=tr(' · タグ進路に陸地',' · Tug approach obstructed');
    }
    set(label,title);set(values,info);
    for(const btn of Object.values(buttons))btn.hidden=!shown.has(btn);
  };
}
