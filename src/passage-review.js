import japan from '../data/fairway-jp.json' with {type:'json'};
import arctic from '../data/fairway-arctic.json' with {type:'json'};
import overseas from '../data/fairway-overseas.json' with {type:'json'};
import {planLegs,nearbySheets,trialCSV} from './passage-plan.js';
export const sheets=[...japan,...arctic,...overseas];
const labels={entrance:['入口','Entrance'],bearing:['方向・方位','Direction'],width:['幅','Width'],depth:['水深','Depth'],
  shoals:['浅礁・浅所','Shoals'],lights:['灯台・灯標','Lights'],buoys:['浮標','Buoys'],leading:['導灯','Leading lights'],
  control:['管制・通報','Traffic service'],signals:['進路信号','Signals']};
function tag(parent,name,text,cls){
  const el=document.createElement(name);
  if(text!=null)el.textContent=text;
  if(cls)el.className=cls;
  parent.append(el);
  return el;
}
function link(parent,label,url){
  const a=tag(parent,'a',label);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
}
export function openPassageReview({place={},name,points,kt,epoch=Date.now(),timing,en=false}){
  const t=(ja,eng)=>en?eng:ja,local=v=>Array.isArray(v)?v[+en]:v;
  const modal=tag(document.body,'dialog',null,'passageReview');
  modal.setAttribute('aria-labelledby','planHeading');
  const header=tag(modal,'header'),head=tag(header,'div');
  tag(head,'small',t('模擬航路　実航海には使えません','Simulated track · Not for navigation'));
  tag(head,'h2',name).id='planHeading';
  const close=tag(header,'button',t('閉じる','Close'));
  close.onclick=()=>modal.close();
  modal.addEventListener('close',()=>modal.remove(),{once:true});
  const body=tag(modal,'section');
  const near=nearbySheets(place,points);
  const sorted=[...sheets].sort((a,b)=>Number(near.includes(b.id))-Number(near.includes(a.id)));
  const legs=planLegs(points,kt,timing);
  if(legs.length>1){
    const last=legs.at(-1);
    const clock=h=>new Date(epoch+3600000*h).toISOString().slice(0,16).replace('T',' ');
    const stats=tag(body,'div',null,'prStats');
    for(const [title,val] of [[t('総距離','Distance'),last.total.toFixed(1)+' NM'],[t('計画速力','Plan'),kt+' kt'],['ETA · UTC',clock(last.hours)]]){
      const box=tag(stats,'div');tag(box,'small',title);tag(box,'strong',val);
    }
    tag(body,'p',t('起点時刻 ','Start ')+clock(0)+' UTC　'+(timing?
      t('港外候補点を結ぶ試算。一部の速力制限を反映。','Estimated offshore candidates with partial speed limits.'):
      t('地図上の参考線全体を一定速力で試算。実際の開始地点や自動操舵の航跡と異なる場合があります。','Full map track at constant speed. The start and actual track may differ.')));
    tag(body,'p',t('潮汐・潮流、氷況、気象・海況、AISによる遅れは含みません。現況の通航可否は未確認です。','No correction for tides, currents, ice, weather, seas or AIS traffic. Passage not verified.'));
    const box=tag(body,'details');
    tag(box,'summary',t('区間・通過時刻','Legs & times')+'　'+legs.length+t('地点',' points'));
    const scroller=tag(box,'div',null,'prScroll'),table=tag(scroller,'table');
    const top=tag(tag(table,'thead'),'tr');
    for(const title of ['№',t('緯度・経度','Lat · Lon'),t('初期方位','Initial'),t('区間 NM','Leg NM'),t('累計 NM','Total NM'),'ETA · UTC'])tag(top,'th',title);
    const rows=tag(table,'tbody');
    for(const [i,leg] of legs.entries()){
      const tr=tag(rows,'tr');
      for(const v of [i+1,leg.lat.toFixed(4)+'  '+leg.lon.toFixed(4),leg.bearing==null?'—':(Math.round(leg.bearing*10)%3600/10).toFixed(1)+'°',
        leg.length.toFixed(2),leg.total.toFixed(2),clock(leg.hours)])tag(tr,'td',v);
    }
    tag(box,'button',t('模擬航路をCSVで保存','Save simulated route CSV')).onclick=()=>{
      const file=new Blob([trialCSV(legs,epoch)],{type:'text/csv;charset=utf-8'});
      const a=document.createElement('a');
      a.href=URL.createObjectURL(file);a.download='simulation-route-'+clock(0).slice(0,10)+'.csv';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),3000);
    };
  }else tag(body,'p',t('この出航条件の経路計算は未対応です。','No planned track for this start.'));
  tag(body,'h3',t('航路別の根拠','Fairway references'));
  tag(body,'p',t('付近の資料を先に表示します。航路線と資料の一致、最新の通報・警報は未確認です。','Nearby references first. Track agreement and current warnings remain unverified.'));
  for(const ref of sorted){
    const nearby=near.includes(ref.id);
    const box=tag(body,'details');box.open=nearby&&ref===sorted[0];
    tag(box,'summary',(nearby?t('付近　','Nearby · '):'')+local(ref.name));
    tag(box,'p',local(ref.note));
    const dl=tag(box,'dl');
    for(const [key,label] of Object.entries(labels)){
      tag(dl,'dt',local(label));tag(dl,'dd',local(ref.facts[key])||t('未確認','Unverified'));
    }
    const list=tag(box,'ol');
    for(const source of ref.sources){
      const li=tag(list,'li');
      link(li,local(source.title),source.url);
      tag(li,'small',[local(source.edition),local(source.page),t('参照 ','Accessed ')+source.accessed].filter(Boolean).join(' · '));
    }
  }
  tag(body,'h3',t('通報・水路資料の参照先','Notices and publications'));
  const refs=tag(body,'div',null,'prLinks');
  for(const [title,url] of [[t('三管区水路通報','JCG · District 3'),'https://www1.kaiho.mlit.go.jp/KAN3/tuho/index.html'],
    ['UKHO · Notices to Mariners','https://msi.admiralty.co.uk/NoticesToMariners/About'],
    ['NOAA · Coast Pilot','https://www.nauticalcharts.noaa.gov/publications/coast-pilot/index.html'],
    ['USCG · Light Lists','https://www.navcen.uscg.gov/light-list-annual-publication']])link(refs,title,url);
  modal.showModal();
}
