import {boatFrame} from './atlas-store.js';
import {createBoat,setCruise,stepBoat,KNOT} from './dynamics.js';
import {commandSpeed,commandHelm} from './orders.js';
import {historicWarship} from './passage-rules.js';
import {domesticHull,domesticNote} from './coastal-fleet.js';
import {latitude,longitude,metres,wrap,rad,clamp} from './watch-geo.js';

// An isolated free run. Only the single-vessel hydrodynamics are shared with
// the scripted passages. No scenario, speed gate, traffic collision or UKC.
export function newVoyage(spec,point,heading){
  if(domesticHull(spec))throw new RangeError(domesticNote(false));
  if(historicWarship(spec))throw new RangeError('世界航行では民間船のみ選択できます');
  const b=createBoat(spec,0,0,heading*rad);
  setCruise(b,10);
  const own={...point,id:'own',name:'',kind:'container',length:spec.length,beam:spec.beam,heading,sog:10};
  function update(dt){
    while(dt>0){
      const step=Math.min(.1,dt);dt-=step;
      stepBoat(b,step);
      const k=metres(latitude(own.y));
      own.x=wrap(own.x+b.x/k);own.y=clamp(own.y+b.z/k,.00001,.99999);
      b.x=b.z=0;
    }
    own.sog=b.speed/KNOT;own.heading=(b.heading/rad%360+360)%360;
  }
  return {b,own,update,helm:angle=>commandHelm(b,angle),speed:kt=>commandSpeed(b,kt)};
}
export function worldControls(root,el,tr,spec,place){
  root.classList.add('worldRun');
  const box=document.createElement('div');
  box.id='obsPilot';box.className='glass';
  tr.html(box,tr=>`
   <div id="obsLimit">${tr('自由航行 · 水深・法規・港湾設備の再現は保証しません。座礁・速度制限・衝突判定なし。','Free sailing · Depths, rules & ports not verified. No grounding, speed or collision checks.')}</div>
   <div class="row" id="obsSetup"><span>${tr('海面を選択','Pick water')}</span>
    <label>${tr('針路','Heading')} <input type="number" required id="obsHdg" min="0" max="359" value="295">°</label>
    <button id="obsLaunch">${tr('中央に自船を配置','Start here')}</button>
   </div>
   <div id="obsRun" hidden>
    <div class="row"><b>${tr('コンテナ船 200 m','Container ship · 200 m')}</b><strong id="obsReadout"></strong>
     <button id="obsSave">${tr('保存','Save')}</button><button id="obsCentre">${tr('自船へ','Follow')}</button><button id="obsReset">${tr('再配置','Relocate')}</button></div>
    <div class="row">
    <label>${tr('機関','Engine')} <select id="obsPower">${[-5,0,6,10,13,16,21.5].map(k=>'<option '+(k===10?'selected':'')+' value="'+k+'">'+k+' kt</option>').join('')}</select></label>
    <div id="obsHelm">${[-30,-15,0,15,30].map(a=>'<button type="button" data-rudder="'+a+'">'+(a===0?tr('中央','Mid'):(a<0?'◂ ':'')+Math.abs(a)+'°'+(a>0?' ▸':''))+'</button>').join('')}</div></div>
   </div>`);
  tr.onChange(()=>{el('Launch').textContent=tr('中央に自船を配置','Start here');});
  root.append(box);
  let run=null,chase=false;
  el('Launch').onclick=()=>{if(el('Hdg').reportValidity())place();};
  el('Power').onchange=()=>run?.speed(+el('Power').value);
  el('Helm').onclick=e=>{if(e.target.dataset.rudder!=null)run?.helm(+e.target.dataset.rudder);};
  function reset(){
    run=null;chase=false;el('Run').hidden=true;el('Setup').hidden=false;
    el('Power').value='10';el('Launch').textContent=tr('中央に自船を配置','Start here');
  }
  function start(point){
    const value=el('Hdg').value;
    if(!value||!el('Hdg').reportValidity())return;
    run=newVoyage(spec,point,+value);
    chase=true;el('Run').hidden=false;el('Setup').hidden=true;
    return run.own;
  }
  function update(dt){
    if(!run)return;
    run.update(dt);
    const s=run.own;
    const line=String(Math.round(s.heading)%360).padStart(3,'0')+'°　'+s.sog.toFixed(1)+' kt　'+(run.b.actualRudder>0?'+':'')+Math.round(run.b.actualRudder)+'°';
    if(el('Readout').textContent!==line){
      el('Readout').textContent=line;
      el('Readout').title=latitude(s.y).toFixed(5)+', '+longitude(s.x).toFixed(5);
    }
    for(const b of el('Helm').children){
      const next=String(+b.dataset.rudder===run.b.helm);
      if(b.getAttribute('aria-pressed')!==next)b.setAttribute('aria-pressed',next);
    }
  }
  function record(epoch){
    return run?{kind:'world',key:'container',id:'world',epoch,time:0,x:run.own.x,y:run.own.y,power:el('Power').value,own:boatFrame(run.b)}:null;
  }
  function resume(a){
    start({x:a.x,y:a.y});
    Object.assign(run.b,boatFrame(a.own),{x:0,z:0});
    el('Power').value=a.power;
    update(0);
  }
  return {start,reset,update,record,resume,get own(){return run?.own;},get chase(){return chase;},follow(on){chase=on;}};
}
