// Chart light cards use the same records and projected positions as the
// physical aids. Labels may be decluttered; every visible symbol is pickable.
import {project} from './coordinates.js';
import {aidSources} from './aid-sources.js';
const hits=new WeakMap();
const colours={red:'R',green:'G',yellow:'Y',white:'W',blue:'Bu',amber:'Y'};
const localNames={'NGA · M 5533':'鍋島灯台','NGA · M 5538':'男木島灯台','NGA · M 5740':'宇野港'};
import {watchPlace} from './watch-language.js';
const marksEN={
  '横須賀港東北防波堤東灯台':'Yokosuka NE Breakwater East Light','横須賀港西防波堤灯台':'Yokosuka West Breakwater Light',
  '横須賀港東防波堤北灯台':'Yokosuka East Breakwater North Light','東京沖灯浮標':'Tokyo Offshore Light Buoy',
  '明石海峡航路西方灯浮標':'Akashi West Light Buoy','明治百年記念展望塔':'Meiji Centennial Observation Tower',
  '久里浜フェリーターミナル':'Kurihama Ferry Terminal','金谷港フェリーターミナル':'Kanaya Ferry Terminal','晴海客船ターミナル':'Harumi Passenger Terminal'
};
const routesEN={'浦賀水道':'Uraga Channel','備讃瀬戸北':'Bisan Seto North','備讃瀬戸南':'Bisan Seto South','来島海峡':'Kurushima Strait',
  '関門':'Kanmon','明石海峡':'Akashi Strait','水島港港内':'Mizushima Inner'};
export function markName(m,en){
  if(!en)return localNames[m.source]??m.name??m.en??m.feature;
  const name=m.name??m.feature??'';
  const match=name.match(/^(.+)航路(中央)?第(\d+)号灯浮標$/);
  if(match&&routesEN[match[1]])return routesEN[match[1]]+(match[2]?' Centre':'')+' Light Buoy '+match[3];
  const virtual=name.match(/^東京湾口第(\d+)号バーチャルAIS$/);
  if(virtual)return 'Tokyo Bay Entrance Virtual AIS '+virtual[1];
  return watchPlace(m)||marksEN[name]||name;
}
const named=markName;
export const isAid=m=>m.type!=='virtual'&&
  (m.light||['buoy','lighthouse','beacon','leading','light'].includes(m.type));
// Chart captions, toast and details must not disagree on unverified signals.
const unconfirmed=m=>m.unverifiedLight||m.light?.estimated||
  (m.name&&m.type&&m.type!=='virtual'&&!aidSources(m).officialRecord);
export function chartLight(m,en=false){
  const l=m.light;
  if(unconfirmed(m)||!l&&!m.rhythm)return en?'Light unconfirmed':'灯質未確認';
  if(m.rhythm)return m.rhythm;
  if(l.character)return l.character;
  const flashes=l.flashes?.filter(Boolean)??[];
  const sequence=flashes.length?flashes:[l.tint,...(l.intervals??[]).map(i=>i[2])];
  const colors=[...new Set(sequence.map(t=>colours[t]).filter(Boolean))].join('');
  const pulses=l.intervals??[],count=flashes.length||pulses.length;
  const duration=pulses.reduce((sum,[start,end])=>sum+end-start,0);
  let type=m.character??(flashes.length?'Fl':!pulses.length?'':duration===l.period?'F':
    pulses.length===1&&duration*2===l.period?'Iso':duration*2>l.period?'Oc':'Fl');
  if(count>1&&['Fl','LFl','Oc','Q'].includes(type))type+='('+count+')';
  if(!type)return en?'Light unconfirmed':'灯質未確認';
  const period=l.period&&!['F','F(neon)','Q','VQ'].includes(type)&&!/\d\s*s\b/i.test(type)?l.period+'s':'';
  return [type,colors,period].filter(Boolean).join(' ');
}
const coloursJa={W:'白',R:'赤',G:'緑',Y:'黄',Bu:'青',Or:'橙'};
const rhythmsJa={F:'不動光','F(neon)':'不動光',FFl:'連成不動閃光',LFl:'長閃光',
  Iso:'等明暗光',Oc:'明暗光',Q:'急閃光',VQ:'超急閃光',Al:'互光','Al.Fl':'互閃光',
  'Q(6)+LFl':'急閃光6回と長閃光1回','Dir F':'指向不動光'};
function characteristic(m,en){
  const code=chartLight(m,en);
  if(en||code==='灯質未確認')return code;
  const parts=code.replace('Al Fl R W','Al.Fl RW').match(/^(.+?) ((?:[WRGY]|Bu|Or)+)(?: ([\d.]+)s)?$/);
  if(!parts)return code;
  const [,pattern,colour,period]=parts;
  const tint=colour.match(/[WRGY]|Bu|Or/g).map(c=>coloursJa[c]).join('・');
  const [,kind,count]=pattern.match(/^([\w.]+)\(([\d+]+)\)$/)??[null,pattern];
  const time=period?'毎'+period+'秒':'';
  let description;
  if(kind==='Fl')description=(count?'群閃':'単閃')+tint+'光'+(time?'　'+time+'に'+(count||1)+'閃光':'');
  else if(/^Mo\(/.test(kind))description=tint+'色 モールス符号 '+kind[3]+'　'+time;
  else if(rhythmsJa[kind])description=tint+'色 '+rhythmsJa[kind]+(count?'（'+count+'回）':'')+(time?'　'+time:'');
  return description?description+'　'+code:code;
}
function appearance(m,en){
  if(m.bayAid&&m.source?.startsWith('JCG Vol. 1 (2026) · 11/')){
    const green=m.color==='green';
    return en?(green?'Green pillar, cylindrical topmark':'Red pillar, conical topmark')+', radar reflector':
      (green?'緑色柱形・緑色円筒形頭標':'赤色柱形・赤色円すい形頭標')+'、レーダー反射器付';
  }
  if(m.ondoPoint)return en?'Safe-water model · red and white vertical stripes, red ball':'安全水域標識の模型・赤白縦縞、赤い球形頭標';
  // Hull/mesh colours can be copied from the light colour in the renderer.
  // Only the published structure text describes the paint on the actual aid.
  if(typeof m.tower!=='string')return '';
  const tower=m.tower.replace(/;\s*[\d.]+$/,'').replace(/,?\s*&ldquo$/,'').trim();
  if(!tower||/^[-. ]+$/.test(tower))return '';
  if(en)return tower;
  if(tower==='Red square concrete tower')return '赤色・四角形コンクリート造塔形';
  if(tower==='Column, white diamond daymark'||tower==='Post, white diamond daymark')return '白いひし形の頭標付き柱形';
  const simple=tower.match(/^(White|Red|Green|Yellow|Black) (round )?(stone |concrete |metal )?tower\.?$/i);
  if(!simple)return tower;
  return ({white:'白',red:'赤',green:'緑',yellow:'黄',black:'黒'})[simple[1].toLowerCase()]+'色'+
    (simple[2]?'・円形':'')+({'stone ':'石造','concrete ':'コンクリート造','metal ':'金属製'}[simple[3]]??'')+'塔形';
}
export function aidCard(m,en=false){
  const txt=(ja,eng)=>en?eng:ja,unknown=txt('未確認','Unconfirmed'),l=m.light;
  const ref=aidSources(m,en);
  const dimension=(v,k)=>Number.isFinite(v)&&v>0?v+' '+k:unknown;
  const statusLight=ref.officialRecord?characteristic(m,en):txt('灯質未確認','Light unconfirmed');
  const displayHeight=ref.focus?m.listedHeight??m.focal??m.focusHeight??m.height:null;
  const range=ref.range?l?.rangeNm??m.range:null;
  const tower=ref.officialRecord?m.towerHeight??m.structureHeight??(m.focal?m.height:null):null;
  const structure=ref.officialRecord?appearance(m,en):'';
  const position=Number.isFinite(m.lat)&&Number.isFinite(m.lon);
  const verified=ref.checked&&position&&!ref.positionEstimate&&structure&&
    statusLight!==txt('灯質未確認','Light unconfirmed')&&range>0&&displayHeight>0&&tower>0;
  const state=verified?'verified':ref.officialRecord?'partial':'unverified';
  const status=verified?txt('確認済み','Verified'):ref.officialRecord?txt('一部確認','Partial'):unknown;
  const note=txt('資料掲載時点。点灯時間幅・外観は一部推定。実航海不可。','As listed. Pulse widths and appearance partly estimated. Not for navigation.');
  const rows=[
    [txt('灯質','Characteristic'),statusLight],
    m.unlitSince&&[txt('消灯通報','Light outage'),
      m.unlitSince.slice(0,10)+txt(' 以降は消灯を再現。復旧未確認。',' · simulated unlit since notice. Restoration unconfirmed.')],
    m.derivedPosition&&m.number===2027&&[txt('導線','Leading line'),
      txt('前灯から291.5°・27 mで後灯位置を算出','Rear calculated 27 m at 291.5° from front')],
    [m.ondoPoint?txt('告示の基準点','Reference point'):txt('位置','Position'),position?
      Math.abs(m.lat).toFixed(5)+'°'+(m.lat>=0?'N':'S')+'  '+Math.abs(m.lon).toFixed(5)+'°'+(m.lon>=0?'E':'W')+
      (ref.positionEstimate?txt('（推定）',' (estimated)'):''):unknown],
    [txt('光達距離','Nominal range'),dimension(range,'NM')],
    [txt('灯高','Focal height'),dimension(displayHeight,'m')],
    [txt('塔高','Tower height'),dimension(tower,'m')],
    [txt('形状・塗色','Structure'),structure||unknown],
    ref.officialRecord&&l?.arc&&[txt('光弧','Visible arc'),l.arc.join('° – ')+'°'],
    ref.officialRecord&&(l?.redSector||l?.sectorRed)&&[txt('赤色分弧','Red sector'),(l.redSector??l.sectorRed).join('° – ')+'°'],
    m.fog&&[txt('霧信号','Fog signal'),m.fog+(m.fogOnRequest?txt('（要求時のみ・表示のみ）',' · on request, text only'):'')],
    [txt('出典','Source'),ref.label||unknown],
    [txt('注記','Notes'),m.ondoPoint?
      txt('告示の基準点を表示。実際の浮標位置・灯質は未確認。実航海不可。',
        'Statutory point shown. Actual buoy position and light unconfirmed. Not for navigation.'):note]
  ].filter(Boolean);
  return {rows,links:ref.links,state,status};
}
export function lightDetails(m,en=false){
  return aidCard(m,en).rows;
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
  return showAid(item,en);
}
export function showAid(item,en=false){
  if(!item||!isAid(item))return false;
  const get=id=>document.getElementById(id);
  const details=get('aidDetails'),dialog=get('aidPanel');
  const {rows,links,state,status}=aidCard(item,en);
  get('aidName').textContent=named(item,en);
  get('aidStatus').textContent=status;
  dialog.dataset.verification=state;
  details.replaceChildren();
  for(const [title,value] of rows){
    const key=document.createElement('dt'),val=document.createElement('dd');
    key.textContent=title;
    val.textContent=value;
    if(title===(en?'Source':'出典')){
      for(const [label,url] of links){
        const a=document.createElement('a');
        a.href=url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=label;
        if(label===value)val.replaceChildren(a);
        else val.append(' ',a);
      }
    }
    details.append(key,val);
  }
  if(!dialog.open)dialog.showModal();
  dialog.scrollTop=0;
  return true;
}
