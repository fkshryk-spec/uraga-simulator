// Use the same eligible hulls as the main selector. The public class labels
// intentionally omit names and hull numbers, including in English.
import {periodKeys} from './carrier-register.js';
import ships from '../data/ships.json' with {type:'json'};
const terms={
  current:['現代','Modern'],historical:['歴史','Historical'],planned:['計画','Planned'],
  jp:['日本','Japan'],uk:['英国','United Kingdom'],us:['米国','United States'],
  transport:['輸送艦','Transport ship'],
  assault:['強襲揚陸艦','Amphibious assault ship'],patrol:['哨戒艦','Offshore patrol vessel'],escort:['護衛艦','Escort'],
  carrier:['航空母艦','Aircraft carrier'],cruiser:['巡洋艦','Cruiser'],
  lightCarrier:['軽空母','Light aircraft carrier'],
  heavyCruiser:['重巡洋艦','Heavy cruiser'],lightCruiser:['軽巡洋艦','Light cruiser'],
  destroyer:['駆逐艦','Destroyer'],paddle:['外輪船','Paddle steamer'],
  battleship:['戦艦','Battleship'],large:['大型歴史船','Large historic ship']
};
const classes={
  transport80:['current','jp','transport'],transport120:['current','jp','transport'],
  carrier337:['current','us','carrier'],lha257:['current','us','assault'],opv90:['current','uk','patrol'],usCarrier:['current','us','carrier'],usCruiser:['current','us','cruiser'],
  escort190:['planned','jp','escort'],kurofune:['historical','us','paddle'],
  historic132:['historical','jp','battleship'],historic263:['historical','jp','large'],
  destroyer129:['historical','jp','destroyer'],destroyer118a:['historical','jp','destroyer','A'],
  destroyer118b:['historical','jp','destroyer','B']
};
for(const id of ['escort','escort133','escort150','escort161','escort197','escort248'])classes[id]=['current','jp','escort'];
for(const id of periodKeys)classes[id]=['historical','jp',ships[id].carrierType,'· '+(ships[id].carrierPeriod||ships[id].periodExtra)];
const headings=[['時代','Era'],['国','Nation'],['艦種','Type'],['型','Class'],['全長','Length overall']];
export function navalChoices(vessels,en=false){
  const choices=[];
  for(const v of vessels){
    const meta=classes[v.id];
    if(!meta)continue;
    const [era,nation,type,variant]=meta;
    // A displayed length can be more precise than its hydrodynamic preset.
    const metres=v.name?.match(/([\d.]+)m級/)?.[1]??String(v.length);
    const label=metres+(en?' m class':'m級')+(variant?' '+variant:'');
    choices.push({id:v.id,path:[...[era,nation,type].map(k=>terms[k][+en]),label,metres+' m']});
  }
  return choices;
}

// Choosing an earlier field repopulates all following fields. A single result
// selects the actual underlying ship, not an independent preview choice.
export function showNavalPicker(box,vessels,hull,en){
  const rows=navalChoices(vessels,en);
  box.hidden=!rows.length;
  box.replaceChildren();
  if(!rows.length){box.open=false;return;}
  const summary=document.createElement('summary');
  summary.textContent=en?'Select a naval vessel · Japan only':'軍艦を選ぶ（国内限定）';
  box.append(summary);
  const form=document.createElement('div');
  form.style.cssText='display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px';
  box.append(form);
  const fields=headings.map(([ja,eng],index)=>{
    const label=document.createElement('label'),title=document.createElement('span'),field=document.createElement('select');
    title.textContent=en?eng:ja;
    field.id='atlasNaval'+index;
    field.onchange=()=>render(index);
    label.append(title,field);form.append(label);
    return field;
  });
  function render(changed=-1){
    const current=rows.find(r=>r.id===hull.value);
    let candidates=rows;
    for(const [i,field] of fields.entries()){
      if(i>changed){
        const options=[...new Set(candidates.map(r=>r.path[i]))];
        field.replaceChildren(new Option(en?'All':'すべて',''),...options.map(v=>new Option(v,v)));
        if(changed===-1&&current)field.value=current.path[i];
        else if(changed>=0&&options.length===1)field.value=options[0];
      }
      if(field.value)candidates=candidates.filter(r=>r.path[i]===field.value);
    }
    if(changed>=0&&candidates.length===1){
      hull.value=candidates[0].id;
      hull.dispatchEvent(new Event('change'));
      box.querySelector('#atlasNaval'+changed)?.focus({preventScroll:true});
    }
  }
  render();
}
