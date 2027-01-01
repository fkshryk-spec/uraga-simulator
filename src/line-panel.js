import {beginManualLines,lineControlAllowed,lineAvailable,lineOrder} from './manual-lines.js';
import {berthingRange} from './quay-readout.js';

export function linePanel(panel){
  const open=document.createElement('button'),box=document.createElement('section');
  open.id='lineOpen';open.type='button';open.hidden=true;
  box.id='lineDesk';box.className='panel';box.hidden=true;
  const order=[
    ['take','取る','Take'],['ease','緩める','Ease'],['haul','張る','Haul'],['let','放す','Let go'],
    ['auto','自動で仕上げる','Finish automatically'],['clear','手動操船へ','Manoeuvre'],
    ['exit','離岸手順へ','Departure checks']
  ];
  const select=document.createElement('select'),status=document.createElement('output');
  box.append(select,status);panel.append(open);document.body.append(box);
  let current=null,show=false,stations;
  open.onclick=()=>{
    if(!current)return;
    if(!current.mooring?.work?.manual){if(!beginManualLines(current))return;show=true;}
    else show=!show;
  };
  const buttons=order.map(([key])=>{
    const el=document.createElement('button');el.type='button';el.dataset.line=key;
    el.onclick=()=>{if(current)lineOrder(current,key,+select.value)};
    box.append(el);return el;
  });
  return (s,tr,set,enabled)=>{
    const w=s.mooring?.work,m=w?.manual;
    current=enabled&&(m||lineControlAllowed(s))?s:null;
    open.hidden=!current;
    if(!m)show=false;
    box.hidden=!current||!m||!show;
    if(!current)return;
    set(open,!m?tr('索を操作','Handle lines'):show?tr('畳む','Hide'):tr('もやい操作','Lines'));
    if(box.hidden)return;
    select.setAttribute('aria-label',tr('係留索を選択','Select a line'));
    if(stations!==w.stations){
      stations=w.stations;
      const sequence=stations.length===8?[1,4,0,6,7,3,5,2]:[0,1,2,3,4,5];
      select.replaceChildren(...sequence.map(i=>new Option('',String(i))));
      select.value='4';
    }
    let count=0;
    for(const o of select.options){
      const {ja,en}=stations[o.value],r=m.rows[o.value];
      const state=r.release?tr('回収','Releasing'):r.age<0?tr('未','Free'):r.age<5?tr('作業中','Taking'):
        r.slack>.03?tr('緩み','Slack'):tr('張り','Taut');
      if(r.age>=5&&!r.release)count++;
      set(o,tr(ja,en)+' · '+state);
    }
    const i=+select.value,r=m.rows[i];
    const progress=m.active>=0?tr(stations[m.active].ja,stations[m.active].en)+' · '+Math.round(20*m.rows[m.active].age)+'%':
      m.blocked?tr('防舷材への接触を確認できず中断','Paused · no pad contact'):
      w.guardTugs&&count===1?tr('最後の索は仕上げ後に離岸操作で解除','Last line requires assisted departure'):
      r.age>=5?tr('緩み ','Slack ')+r.slack.toFixed(2)+' m':tr('索を選んで取る','Select and take a line');
    const gauges=berthingRange(s),fixed=gauges?.fender;
    const both=gauges?.auxiliary!=null;
    const gap=(both?tr('補助 ','Aux ')+gauges.auxiliary.toFixed(2)+' m · '+tr('固定 ','Fixed '):tr('防舷材まで ','Fender clearance '))+
      (fixed==null?'—':fixed.toFixed(2))+' m';
    set(status,count+'/'+m.rows.length+' · '+gap+'\n'+progress);
    order.forEach(([k,ja,en],j)=>{
      const el=buttons[j];
      el.hidden=k==='exit'&&!lineAvailable(w,k,i)||k==='clear'&&(count>0||m.active>=0||m.auto);
      el.disabled=!lineAvailable(w,k,i);
      set(el,k==='auto'&&m.auto?tr('仕上げを中断','Pause finishing'):tr(ja,en));
    });
  };
}
