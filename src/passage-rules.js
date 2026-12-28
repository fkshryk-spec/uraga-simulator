import {regions} from './world.js';
import {portNames} from './ports.js';
import ships from '../data/ships.json' with {type:'json'};

// Maximum envelope in this game. Air drafts are estimates for the simulated
// civilian models, not the particulars of individual ships.
const heights={container:48,container364:66,tanker:37,vlcc:57,ropax:22,ferry144:32,ferry224:41,pleasure:3.5,liner1912:52,bulk190:35};
export const estimatedAir=id=>heights[id];
export const envelopes={
  // Gameplay clearance class for the short, sampled inshore approaches.
  ...Object.fromEntries(portNames.filter(k=>!regions[k].domestic&&!['darwin','cairns'].includes(k)).map(k=>[k,{length:220,beam:33,draft:14,air:50}])),
  singaporeStrait:{length:220,beam:33,draft:14,air:50},
  suez:{length:400,beam:77.5,draft:20.1,air:68},
  panama:{length:294.13,beam:32.31,draft:12.04,air:57.91},
  bosporus:{air:58},blacksea:{air:58},dardanelles:{air:70},
  chaophraya:{length:25,beam:6,draft:1.5,air:7}
};
export const foreign=id=>!!regions[id]&&!regions[id].domestic;
export function operatingDraft(mode,id){
  return mode==='panama'&&id==='container'?12:ships[id]?.draft;
}
export function excluded(mode,id,en=false){
  if(id==='bulk190'&&mode!=='djibouti')return en?'Djibouti only':'ジブチ港限定';
  if(!foreign(mode))return '';
  if(regions[mode].commercial&&(!Object.hasOwn(heights,id)||id==='pleasure'))
    return en?'Merchant ships only':'商船のみ選択できます';
  if(!Object.hasOwn(heights,id))return en?'Civilian ships only':'海外は民間船のみ';
  const model=ships[id],caps=envelopes[mode]??{};
  const values={...model,air:heights[id],draft:operatingDraft(mode,id)};
  const names=en?{length:'Length',beam:'Beam',draft:'Draft',air:'Air draft'}:
    {length:'全長',beam:'幅',draft:'喫水',air:'水面上高'};
  const strict=['bosporus','blacksea','dardanelles'].includes(mode);
  return Object.entries(caps).filter(([k,max])=>strict?values[k]>=max:values[k]>max).map(([k,max])=>
    names[k]+' '+values[k]+(strict?' ≥ ':' > ')+max+' m').join(' / ');
}
export function limitNote(mode,en=false){
  if(!foreign(mode))return '';
  const cap=envelopes[mode];
  const head=regions[mode].commercial?(en?'Merchant ships only':'商船のみ'):(en?'Civilian ships only':'海外は民間船のみ');
  if(!cap)return head;
  const labels=en?{length:'Length',beam:'beam',draft:'draft',air:'air draft'}:
    {length:'全長',beam:'幅',draft:'喫水',air:'水面上高'};
  return head+' · '+Object.entries(cap).map(([k,m])=>labels[k]+' '+m+'m').join(' / ')+
    (['bosporus','blacksea','dardanelles'].includes(mode)?(en?' exclusive':' 未満'):(en?' max.':' 以下'))+(mode==='panama'?(en?' · 200 m ship at 12 m draft':' · 200m船は軽荷喫水12m'):'')+
    (regions[mode].port?(en?' · Game limits':' · ゲーム内の想定上限'):'');
}
export function restrictSelect(select,mode,en){
  const old=select.value;
  for(const o of select.options){
    const reason=excluded(mode,o.value,en);
    o.textContent=o.textContent.replace(/ 〔.*〕$/,'');
    o.dataset.reason=reason?' 〔'+reason+'〕':'';
    o.disabled=!!reason;o.title=reason;
    if(reason)o.textContent+=o.dataset.reason;
  }
  if(!old||excluded(mode,old))select.value=mode==='chaophraya'?'pleasure':'container';
}
export function limitText(mode,limit){
  return mode==='suez'?Math.round(limit*1.852)+' km/h':limit+' kt';
}
export function flowAlong(id,time,lon,lat){
  // Different regional amplitudes, common synthetic semi-diurnal phase.
  const tide=Math.sin(2*Math.PI*time/44700);
  switch(id){
    case 'gibraltar':return -(1.4+1.8*tide);
    case 'malacca':return lon<103.35?.75*tide:1.6*tide-.45;
    case 'dover':return 1.7*tide;
    case 'bosporus':return -1.65-.55*tide;
    case 'dardanelles':return -1.15-.45*tide;
    case 'magellan':return (lon> -69.8&&lon< -69.38?3.4:lon> -70?1.4:.4)*tide;
    case 'chaophraya':return -.8;
    case 'tsugaru':case 'irago':return 0;
    default:return 0;
  }
}
export function inBoundary(p,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [x,y]=ring[i],[u,v]=ring[j];
    if((y>p.lat)!==(v>p.lat)&&p.lon<(u-x)*(p.lat-y)/(v-y)+x)inside=!inside;
  }
  return inside;
}
