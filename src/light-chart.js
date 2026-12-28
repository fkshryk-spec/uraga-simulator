// Chart light cards use the same records and projected positions as the
// physical aids. Labels may be decluttered; every visible symbol is pickable.
import {project} from './coordinates.js';
const hits=new WeakMap();
const colours={red:'R',green:'G',yellow:'Y',white:'W',blue:'Bu',amber:'Y'};
const localNames={'NGA · M 5533':'鍋島灯台','NGA · M 5538':'男木島灯台','NGA · M 5740':'宇野港'};
const named=(m,en)=>en?m.en??m.name:localNames[m.source]??m.name??m.en;
export const isAid=m=>m.type!=='virtual'&&
  (m.light||['buoy','lighthouse','beacon','leading','light'].includes(m.type));
export function chartLight(m,en=false){
  const l=m.light;
  if(m.unverifiedLight||!l)return en?'Light unconfirmed':'灯質未確認';
  if(m.rhythm)return m.rhythm;
  if(l.character)return l.character+(l.estimated?' ≈':'');
  const flashes=l.flashes?.filter(Boolean)??[];
  const sequence=flashes.length?flashes:[l.tint,...(l.intervals??[]).map(i=>i[2])];
  const colors=[...new Set(sequence.map(t=>colours[t]).filter(Boolean))].join('');
  const pulses=l.intervals??[],count=flashes.length||pulses.length;
  const duration=pulses.reduce((sum,[start,end])=>sum+end-start,0);
  let type=m.character??(flashes.length?'Fl':!pulses.length?'':duration===l.period?'F':
    pulses.length===1&&duration*2===l.period?'Iso':duration*2>l.period?'Oc':'Fl');
  if(count>1&&['Fl','LFl','Oc','Q'].includes(type))type+='('+count+')';
  if(!type)return en?'Light unconfirmed':'灯質未確認';
  const period=l.period&&type!=='F'&&!/\d\s*s\b/i.test(type)?l.period+'s':'';
  return [type,colors,period].filter(Boolean).join(' ');
}
export function lightDetails(m,en=false){
  const txt=(ja,eng)=>en?eng:ja,unknown=txt('未確認','Unconfirmed'),l=m.light;
  const source=m.source??(m.llno?'USCG Light List · LLNR '+m.llno:m.lon>139&&m.lon<141&&m.lat>34&&m.lat<36?
    txt('海上保安庁・水路通報等（MARKS.md）','JCG notices · MARKS.md'):txt('収録標識表','Simulator mark inventory'));
  const d=(v,k)=>Number.isFinite(v)?v+' '+k:unknown;
  const structure=typeof m.tower==='string'?m.tower.replace(/;\s*[\d.]+\.?$/,''):'';
  const description=txt('形状・寸法の一部と閃光幅、霧信号の音色・到達範囲は推定。実航海には使用不可。','Some geometry, pulse widths, sound and audibility are estimated. Not for navigation.');
  return [
    [txt('灯質','Characteristic'),chartLight(m,en)],
    [txt('位置','Position'),Number.isFinite(m.lat)&&Number.isFinite(m.lon)?
      Math.abs(m.lat).toFixed(5)+'°'+(m.lat>=0?'N':'S')+'  '+Math.abs(m.lon).toFixed(5)+'°'+(m.lon>=0?'E':'W'):unknown],
    [txt('光達距離','Nominal range'),l?.rangeNm&&!m.rangeEstimate?d(l.rangeNm,'NM')+(l.estimated?' ≈':''):unknown],
    [txt('灯高','Focal height'),d(m.focusHeight??m.height,'m')+(m.focusEstimated?' ≈':'')],
    [txt('塔高','Tower height'),d(m.towerHeight,'m')],
    [txt('構造','Structure'),!en&&/White round stone tower/i.test(structure)?'白色・円形石造塔':
      structure&&!/^-+$/.test(structure)?structure:txt('外観は推定','Estimated appearance')],
    l?.arc&&[txt('光弧','Visible arc'),l.arc.join('° – ')+'°'],
    [txt('霧信号','Fog signal'),m.fog?(m.fog+(m.fogOnRequest?txt('（要求時のみ・表示のみ）',' · on request, text only'):'')):unknown],
    [txt('出典','Source'),source],
    [txt('注記','Notes'),description]
  ].filter(Boolean);
}
export function lightLabels(ctx,marks,w,h,m,x,y,en,full=false,occupied=[]){
  const entries=[];
  if(ctx.canvas)hits.set(ctx.canvas,entries);
  const font=full?12:10;
  ctx.save();
  ctx.font='bold '+font+'px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  for(const item of marks){
    if(!isAid(item))continue;
    const p=Number.isFinite(item.x)&&Number.isFinite(item.z)?item:project(item.lon,item.lat);
    const a=x(p),b=y(p);
    if(!(a>=0&&b>=0&&a<=w&&b<=h))continue;
    entries.push({a,b,item});
  }
  entries.sort((a,b)=>Number(b.item.type==='lighthouse')-Number(a.item.type==='lighthouse'));
  for(const entry of entries){
    const {a,b,item}=entry;
    const tower=item.type==='lighthouse';
    if(m<(tower?.006:full?.03:.12))continue;
    const text=[named(item,en),chartLight(item,en)].filter(Boolean).join(' · ');
    const half=Math.min(w*.405,ctx.measureText(text).width/2+4);
    const tx=Math.max(half+3,Math.min(w-half-3,a));
    for(const dy of [-15,16,-30,31]){
      const ty=b+dy;
      if(ty<12||ty>h-11||Math.abs(tx-w/2)<half+12&&Math.abs(ty-h/2)<20)continue;
      if(occupied.some(r=>Math.abs(tx-r.tx)<half+r.half&&Math.abs(ty-r.ty)<17))continue;
      if(entries.some(p=>Math.abs(tx-p.a)<half+2&&Math.abs(ty-p.b)<11))continue;
      const rect={tx,ty,half};
      occupied.push(rect);entry.rect=rect;
      ctx.strokeStyle='#f7da8080';ctx.lineWidth=.8;
      ctx.beginPath();ctx.moveTo(a,b);ctx.lineTo(tx,ty);ctx.stroke();
      ctx.fillStyle='#041d2ee0';ctx.fillRect(tx-half,ty-font/2-2,half*2,font+4);
      ctx.fillStyle=tower?'#ffefa6':'#d8fffa';
      ctx.fillText(text,tx,ty,2*half-5);break;
    }
  }
  ctx.restore();
}
export function chartPick(canvas,x,y){
  let best,nearest=12;
  for(const {a,b,item,rect} of hits.get(canvas)??[]){
    if(rect&&Math.abs(x-rect.tx)<=rect.half&&Math.abs(y-rect.ty)<=8)return item;
    const distance=Math.hypot(x-a,y-b);
    if(distance<nearest){nearest=distance;best=item;}
  }
  return best;
}
export function openLight(event,en){
  const canvas=event.currentTarget,box=canvas.getBoundingClientRect();
  const item=chartPick(canvas,(event.clientX-box.left)*canvas.clientWidth/box.width,
    (event.clientY-box.top)*canvas.clientHeight/box.height);
  if(!item)return false;
  const get=id=>document.getElementById(id);
  const details=get('aidDetails');
  get('aidName').textContent=named(item,en);
  details.replaceChildren();
  for(const [title,value] of lightDetails(item,en)){
    const key=document.createElement('dt'),val=document.createElement('dd');
    key.textContent=title;
    val.textContent=value;
    details.append(key,val);
  }
  const dialog=get('aidPanel');
  dialog.showModal();dialog.scrollTop=0;
  return true;
}
