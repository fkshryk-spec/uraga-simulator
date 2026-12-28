import {world} from '#area-data';
import {auditLabels,fieldKeys,routeReviews,rulesFor,statusText} from './regulatory-audit.js';
import {boardingFlagSource} from './passage-audit.js';
import {courseText,nearestLeg,courseOf} from './passage.js';
import {waterDimensions} from './harbour-space.js';

const explanation='※本来はここで水先人が乗船するため減速します。本シミュレーターでは乗船済みとして開始します';
const fieldsEn=['Speed','Compulsory pilotage','Traffic / VTS','Dimensions, draft & UKC','Boarding position'];
function element(parent,tag,text,cls){
  const el=document.createElement(tag);
  if(cls)el.className=cls;
  if(text)el.textContent=text;
  parent.append(el);
  return el;
}
function source(parent,url,text){
  const a=element(parent,'a',text);
  a.href=url;a.target='_blank';a.rel='noopener noreferrer';
}
export function rulesButton(btn,mode,en,getEstimate){
  const r=rulesFor(mode);
  btn.textContent=statusText(r,en)+'  ›';
  btn.dataset.review=r.status;
  btn.onclick=()=>{
    const d=element(document.body,'dialog','','portReview'),t=(j,e)=>en?e:j;
    d.setAttribute('aria-labelledby','reviewName');
    const header=element(d,'header');
    element(header,'b',t('法規の確認状況','Regulatory review')).id='reviewName';
    element(header,'button',t('閉じる','Close')).onclick=()=>d.close();
    for(const a of routeReviews(mode)){
      element(d,'h2',a.name);
      element(d,'strong',statusText(a,en));
      if(a.extra)element(d,'p',a.extra);
      for(const [i,key] of [...fieldKeys,'signal','report'].entries()){
        const f=a.fields[key]??a[key];
        if(!f)continue;
        const row=element(d,'section');
        const title=element(row,'div');
        element(title,'b',en?(fieldsEn[i]??(key==='signal'?'Signals':'Reporting')):(auditLabels[key]??(key==='signal'?'行先信号':'事前通報')));
        if(!f.url){element(row,'small',t('未確認','Unverified'));continue;}
        element(title,'span',t('確認済み','Checked'));
        source(title,f.url,t('出典 ↗','Source ↗'));
        element(row,'p',f.note);
        for(const [j,url] of (f.sources??[]).entries())if(url!==f.url)source(row,url,t(' 関連資料 ',' Reference ')+(j+1)+' ↗ ');
        for(const alt of f.alternatives??[]){
          element(row,'p',alt.note);
          if(alt.url&&alt.url!==f.url)source(row,alt.url,t('出典 ↗','Source ↗'));
        }
      }
    }
    const physical=getEstimate?.(),dim=physical?.space??waterDimensions[mode];
    if(dim){
      element(d,'h3',t('入港の可否 · 物理的な推定','Physical fit · estimate'));
      if(physical?.message)element(d,'p',physical.message,physical.blocked?'difficult':'');
      const rows=[['depth','水深','Depth'],['width','水路幅','Width'],['basin','回頭径','Turning diameter']];
      for(const [k,j,e] of rows){
        const n=dim[k];
        element(d,'p',t(j,e)+'　'+(n==null?t('判定保留','Not assessed'):Number(n.toFixed(3))+' m'+(waterDimensions[mode]?.[k]!=null?'':t('（海岸線から推定）',' (model estimate)'))));
      }
      if(dim.url)source(d,dim.url,dim.note+' ↗');
      element(d,'p',t('収録した海岸線から参考線の横断幅と終点周辺の回頭余地を概算。潮位の個別補正はケアンズのみ。試算で問題がなくても安全な通航を保証しません。','Chart geometry is approximate. Only Cairns uses tide corrections here. Fit does not guarantee safe passage.'));
    }
    if(['sunda','malacca','suva','portmoresby','honiara'].includes(mode)){
      const c=world[mode]?.credits;
      if(c){
        element(d,'h3',t('海岸・景観・航路の出典','Coast, scenery and routes'));
        for(const key of ['coast','elevation','ortho','route','geometry','equipment','aids','shoals'])
          if(c[key])element(d,'p',c[key]);
        const links={license:'OSM',source:'Mapzen',channelSource:'航路',tssSource:'TSS',aidsSource:'灯標',ngaLightsSource:'NGA',portSource:'港湾',equipmentSource:'岸壁設備',volcano:'火山'};
        for(const [key,label] of Object.entries(links))if(/^https:\/\//.test(c[key]))source(d,c[key],label+' ↗ ');
        for(const [label,url] of Object.entries(c.sources??{}))if(/^https:\/\//.test(url))source(d,url,label+' ↗ ');
      }
    }
    if(r.fields.boarding.verified){
      element(d,'h3',t('水先人の乗船','Pilot boarding'));
      element(d,'p',t('収録範囲内の対象船・入航開始時のみ。区間練習・出港・適合する乗船点がない場合は通常の開始位置です。助言は演習用です。','Inbound exercises with a suitable in-chart station only. Advice is simulated.'));
      source(d,boardingFlagSource,t('国際信号旗 H · 水先人乗船中 ↗','International Code of Signals · H ↗'));
    }
    element(d,'p',t('各項目は記載範囲での確認です。未確認は制限なしを意味しません。実航海には使用不可。','Only the stated scopes were checked. Unverified does not imply unrestricted. Not for navigation.'));
    d.onclose=()=>d.remove();d.showModal();
  };
}

// A read-only caption. No course commands, engine orders or scoring.
export function pilotAdvice(sim,leg,en=false){
  if(!sim.pilotStation||sim.ended||sim.cover)return '';
  const t=(ja,eng)=>en?eng:ja;
  if(sim.time<12)return t(explanation,'Normally you slow here to embark a pilot. In this exercise the pilot is already on board.');
  if(sim.over)return t('制限速力を超えています。減速をお願いします。','Above the speed limit. Please slow down.');
  if(sim.shallowWarning)return t('船底余裕を確認し、速力を落としてください。','Check under-keel clearance and reduce speed.');
  const phase=Math.floor((sim.time-12)/10)%3;
  if(phase===2)return t('接岸前に横風と回頭余地を確認し、必要ならタグボートを要請してください。','Check crosswind and room to turn. Request tug assistance if needed before berthing.');
  if(phase===1)return sim.zone.limit&&sim.west?.speedLimit!==undefined&&sim.west.speedLimit?
    t('速力は','Keep speed within ')+sim.west.speedLimit+' kt'+t('以内に。引き波にも注意してください。','. Mind your wash.'):
    t('周囲の船を確認し、舵が効く範囲で安全な速力を保ってください。','Check traffic and keep a safe speed with steerageway.');
  let course=leg?.current;
  const path=sim.west?.path;
  if(course==null&&path?.length>1&&!sim.west.tide?.noGuide){
    const i=nearestLeg(sim.own,path);
    course=courseOf(path[i-1],path[i]);
  }
  return Number.isFinite(course)?t('参考針路 ','Reference course ')+courseText(course)+' T'+t('。潮流と他船を確認してください。','. Check current and traffic.'):
    t('前方の水路と他船を確認して針路を決めてください。','Check the channel and traffic before setting your course.');
}
export function pilotPanel(){
  const panel=element(document.body,'aside','','pilotCaption');
  panel.hidden=true;
  const head=element(panel,'b'),text=element(panel,'span');
  let last,language;
  return (sim,leg,en,estimate)=>{
    if(last!==sim||language!==en){
      last=sim;language=en;
      rulesButton(document.getElementById('portAudit'),sim.scenario??sim.mode,en,()=>estimate(sim));
    }
    const advice=pilotAdvice(sim,leg,en);
    panel.hidden=!advice;
    if(!advice)return;
    const label=(en?'H · Pilot aboard':'H旗　水先人乗船中')+(sim.pilotStation.estimated?(en?' · approx.':'（区域内・推定）'):'');
    if(head.textContent!==label)head.textContent=label;
    if(text.textContent!==advice)text.textContent=advice;
  };
}

