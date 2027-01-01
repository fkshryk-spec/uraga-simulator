import {rigVectors} from './rig-vectors.js';

// Direction is always downwind / direction of motion. Wind controls use 'from'.
const fields=[
 ['trueWind','真風','True','#7dd8ff'],
 ['apparentWind','見かけ','Apparent','#bfb6ff'],
 ['force','帆の力','Sail force','#ffce7b'],
 ['leeway','横流れ','Leeway','#f49bac'],
 ['current','潮流','Current','#82efb5'],
 ['ground','対地','Ground','#fcfcf3']
];
export function mountVectors(parent,en){
  const tr=(j,e)=>en?e:j;
  const root=document.createElement('div');root.id='rigVectorBox';root.hidden=true;
  const button=document.createElement('button');button.id='rigVectorSwitch';button.type='button';
  const view=document.createElement('div');view.id='rigVectors';
  const caption=tr('ベクトル · 北が上','Vectors · North up');
  button.setAttribute('aria-controls',view.id);
  view.innerHTML='<svg viewBox="-72 -72 144 144" aria-hidden="true">'+
    '<circle r="59" stroke="#4b7284" fill="#081e30"/><circle r="30" fill="none" stroke="#324e64"/>'+
    '<path d="M0 -59V59M-59 0H59" stroke="#436174"/><text x="0" y="-62" fill="white" text-anchor="middle" font-size="11">N</text>'+
    '<path class="rvShip" d="M0 -19L6 -9V13H-6V-9Z" stroke="#cce2ee" fill="#254253"/>'+
    fields.map(([, , ,c])=>'<path stroke="'+c+'" stroke-width="2" stroke-linecap="round" fill="none"/>').join('')+'</svg>'+
    '<div>'+fields.map(([,ja,eng,c])=>'<div style="color:'+c+'">'+tr(ja,eng)+' <b></b></div>').join('')+'</div>'+
    '<small></small>';
  root.append(button,view);parent.append(root);
  const rows=view.querySelectorAll('b'),arrows=Array.from(view.querySelectorAll('path')).slice(2);
  const ship=view.querySelector('.rvShip'),note=view.querySelector('small');
  let last=-Infinity,enabled=true;
  function display(value){
    enabled=value;view.hidden=!enabled;button.setAttribute('aria-pressed',String(value));
    button.textContent=caption+'　'+(value?tr('入','On'):tr('切','Off'));
  }
  display(true);
  button.onclick=()=>{display(!enabled);last=-Infinity;};
  return sim=>{
    const r=sim.bakumatsu?.rig??sim.own.rig,visible=!r.inPort&&!r.assist&&(r.mode==='sail'||r.mode==='mix');
    root.hidden=!visible;
    if(!enabled||!visible)return;
    const now=performance.now();
    if(now-last<120)return;
    last=now;
    const m=rigVectors(sim);if(!m)return;
    ship.setAttribute('transform','rotate('+m.heading+')');
    fields.forEach(([key],i)=>{
      const v=m[key],force=key==='force';
      const newtons=force&&v.mag<1000,amount=force&&!newtons?v.mag/1000:v.mag;
      rows[i].textContent=(v.deg==null?'—':String(Math.round(v.deg)%360).padStart(3,'0')+'°')+'  '+amount.toFixed(force?1:2)+(newtons?' N':force?' kN':' m/s');
      const length=14+44*Math.min(1,Math.sqrt(v.mag/(force?sim.own.spec.cutter?900:150000:18)));
      const a=arrows[i];
      a.setAttribute('d',v.deg==null||v.mag<.001?'':'M0 0V-'+length+'l-3.6 7m3.6 -7l3.6 7');
      a.setAttribute('transform','rotate('+(v.deg??0)+')');
    });
    note.textContent=tr('舵効き ','Rudder ')+Math.round(m.rudderFactor*100)+'% · '+(m.luffing?tr('はためき · ','Luffing · '):'')+(m.stalled?tr('失速 · ','Stall · '):'')+
      tr('推定 ','Est. ')+Math.round(m.area)+' m² · '+tr('揚力 ','Lift ')+(m.lift.mag<1000?Math.round(m.lift.mag)+' N':(m.lift.mag/1000).toFixed(1)+' kN')+' · '+tr('抗力 ','Drag ')+(m.drag.mag<1000?Math.round(m.drag.mag)+' N':(m.drag.mag/1000).toFixed(1)+' kN')+'　'+
      tr('矢印は進む向き。長さは目安。','Arrows point to, lengths illustrative.');
  };
}
