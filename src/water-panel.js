import {tideAt} from './tide.js';
import {estimateDepth} from './shore-depth.js';
import {depthAt,portEstimate} from './depth.js';
import {unproject,timeFmt,dateFmt} from './coordinates.js';

const signed=m=>(m>=0?'+':'')+m.toFixed(2)+' m';
const num=m=>Number.isFinite(m)?m.toFixed(1)+' m':'—';
const HOUR=3600000;
const now=sim=>sim.epoch+sim.time*1000;
export function soundings(pos,epoch,draft){
  const tide=tideAt(epoch,pos),bottom=depthAt(pos);
  // Use only the anomaly referenced to MSL. A station's published level
  // is measured from its own datum and cannot be added directly to GEBCO.
  const depth=tide&&Number.isFinite(bottom)?bottom+tide.offset:null;
  const ukc=Number.isFinite(depth)&&draft>0?depth-draft:null;
  return {tide,bottom,depth,ukc};
}
export function sampleLevel(sim,t,tr){
  const {tide,ukc,bottom,depth}=soundings(unproject(sim.own),now(sim),sim.draft??sim.own.spec.draft);
  sim.level=tide;
  const low=ukc!=null&&ukc<=Math.max(1,(sim.draft??sim.own.spec.draft)*.2);
  const label=tide?tr('潮位 ','Tide ')+tide.name+' '+tide.level.toFixed(2)+' m '+(tide.trend>0?'↑':tide.trend<0?'↓':'→'):tr('潮位データ範囲外','Tide unavailable');
  const alt=bottom==null?estimateDepth(unproject(sim.own),sim.coast):null;
  const reading=portEstimate(unproject(sim.own))?tr('港内推定 ','Port est. ')+num(depth??bottom):alt?tr('近傍推定 ','Nearby est. ')+num(alt.depth+(tide?.offset??0)):tr('水深 ','Depth ')+num(depth??bottom);
  t('tideStatus',reading+' · '+label+(low?tr(' · 浅水注意',' · Shallow'):''));
  const button=document.getElementById('waterDetails');
  button.classList.toggle('urgent',low);
  button.title=tr('天文潮位は代表地点の表基準。UKC概算 ','Station predictions use a local datum. Est. UKC ')+num(ukc);
}
function plot(svg,pos,at,tr){
  const stamp=dateFmt.format(at);
  const midnight=Date.parse(stamp+'T00:00:00+09:00');
  const data=Array.from({length:145},(_,i)=>tideAt(midnight+i*HOUR/6,pos)?.level);
  const present=data.filter(Number.isFinite);
  if(!present.length){svg.replaceChildren();return;}
  const high=Math.ceil(Math.max(...present)*2+.2)/2;
  const low=Math.floor(Math.min(...present)*2-.2)/2;
  const X=h=>43+20.5*h,Y=m=>115-100*(m-low)/(high-low);
  let html='';
  for(const h of [0,4,8,12,16,20,24]){
    const x=X(h);
    html+='<path d="M'+x+' 15 V115" stroke="#234755"/><text x="'+x+'" y="135" text-anchor="middle">'+String(h).padStart(2,'0')+'</text>';
  }
  for(const m of [low,(low+high)/2,high]){
    const y=Y(m);
    html+='<path d="M43 '+y+' H535" stroke="#325463"/><text x="35" y="'+(y+4)+'" text-anchor="end">'+m.toFixed(2)+'</text>';
  }
  let path='';
  data.forEach((v,i)=>{if(Number.isFinite(v))path+=(Number.isFinite(data[i-1])?'L':'M')+X(i/6).toFixed(2)+' '+Y(v).toFixed(2)+' ';});
  html+='<path stroke="#8cebd9" stroke-width="2.6" fill="none" d="'+path+'"/>';
  const hour=(at-midnight)/HOUR,x=X(hour),level=tideAt(at,pos)?.level;
  if(Number.isFinite(level))html+='<path d="M'+x+' 12 V115" stroke="#ffe09f" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="'+Y(level)+'" r="4.6" fill="#ffe09f"/>';
  svg.setAttribute('aria-label',stamp+' JST '+tr('代表地点の潮位曲線','station tide curve'));
  svg.innerHTML=html;
}
export function waterPanel(getSim,tr,refresh){
  const dialog=document.createElement('dialog');
  dialog.id='waterPanel';dialog.className='panel';
  dialog.innerHTML=`<div class="title"><h2></h2><button id="waterClose">×</button></div>
  <div id="tideName"></div><svg id="tidePlot" viewBox="0 0 555 145" role="img"></svg>
  <div id="waterReadings"></div>
  <label><span id="draftLabel"></span> <input type="number" id="draftValue" min="0.1" max="35" step="0.1"> m</label>
  <button id="draftReset"></button><p id="depthNote"></p>`;
  document.body.append(dialog);
  const $=name=>document.getElementById(name);
  function readings(){
    const sim=getSim(),pos=unproject(sim.own),at=now(sim);
    const {tide,bottom,depth,ukc}=soundings(pos,at,sim.draft??sim.own.spec.draft);
    const time=dateFmt.format(at)+' '+timeFmt.format(at)+' JST';
    $('tideName').textContent=time+'  ·  '+(tide?tide.name+tr(' 表基準 ',' local datum ')+tide.level.toFixed(2)+' m  ·  '+Math.round(tide.distance*1000/.9144).toLocaleString('en-US')+' yd':tr('潮位データ範囲外','Tide unavailable'));
    $('tidePlot').hidden=!tide;
    if(tide)plot($('tidePlot'),pos,at,tr);
    const cells=[
      ['近傍推定・参考のみ','Nearby estimate only',num(estimateDepth(pos,sim.coast)?.depth)],
      portEstimate(pos)?['浚渫モデル・推定','Modelled channel',num(bottom)]:['海底格子の水深','Grid depth',num(bottom)],
      ['平均海面との差','Sea level vs MSL',tide?signed(tide.offset):'—'],
      ['推算水深','Est. depth',num(depth)],
      ['船底余裕（概算）','Est. static UKC',num(ukc)]
    ];
    $('waterReadings').replaceChildren(...cells.map(([jp,en,value])=>{
      const cell=document.createElement('div'),b=document.createElement('b');
      b.textContent=value;cell.append(tr(jp,en),b);return cell;
    }));
    $('draftLabel').textContent=tr('喫水','Draft')+(sim.draft!=null?tr('（入力値）',' · custom'):sim.own.spec.draftEstimate?tr('（想定）',' · assumed'):tr('（公表要目）',' · nominal'));
  }
  $('waterDetails').onclick=()=>{
    const sim=getSim();
    dialog.querySelector('h2').textContent=tr('潮位と船底余裕','Tide and under-keel clearance');
    $('waterClose').ariaLabel=tr('閉じる','Close');
    $('draftValue').value=sim.draft??sim.own.spec.draft??'';
    $('draftReset').textContent=tr('初期値に戻す','Reset draft');
    $('depthNote').textContent=tr('気象庁の天文潮位（2026年12月〜2027年1月）。曲線は最寄り地点の表基準。自船の海面は近隣地点の平均海面からの変動を補間。GEBCO_2026の粗い海底地形（約400 m格子）による静的な概算です。波、船体沈下、浚渫等は未反映。薄青は平均海面基準の10 m線。欠測区間では進入判定できません。近傍推定は海岸線を挟まない1,200 m以内の格子から補間し、判定・投錨には使いません。欠測時は「—」。実航海・安全判断には使用不可。','JMA astronomical tide (Dec 2026–Jan 2027). The curve uses station datum. Local sea level interpolates nearby deviations from mean sea level. GEBCO_2026 (~400 m grid) gives a rough static estimate. No wave, squat or dredging corrections. Light blue shows the 10 m mean sea level contour. No depth barrier across gaps. Neighbour estimates within 1,200 m are for display only. Not for navigation.');
    readings();dialog.showModal();
  };
  $('draftValue').oninput=()=>{
    const box=$('draftValue');
    if(!box.value||!box.checkValidity())return;
    getSim().draft=box.valueAsNumber;readings();refresh();
  };
  $('draftReset').onclick=()=>{
    const s=getSim();delete s.draft;$('draftValue').value=s.own.spec.draft??'';readings();refresh();
  };
  $('waterClose').onclick=()=>dialog.close();
  return dialog;
}
