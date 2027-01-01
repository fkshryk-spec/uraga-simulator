import {readingContext,drawReading} from './reading-deck.js';

const $=id=>document.getElementById(id);
const deck=FIRST_READINGS;
const dialog=$('readingDialog'),card=$('readingCard'),photo=$('readingPhoto');
const get=k=>{try{return localStorage.getItem('uraga.'+k);}catch{return null;}};
const put=(k,v)=>{try{localStorage.setItem('uraga.'+k,v);}catch{}};
let automatic=get('reading.auto')!=='off',last=get('reading.last'),en=get('language')==='en';
let tags=readingContext(),used=new Set(),pending=0,generation=0,manual=false;
const tr=(ja,english)=>en?english:ja;
const text=(id,ja,english)=>{$(id).textContent=tr(ja,english);};
const limit=()=>tr('実航海・法令判断には使えません。','Not for navigation or legal decisions.');
function labels(){
  text('readingClose','閉じる','Close');
  text('readingAutoText','ロード中に表示','Show while loading');
  $('readingAuto').checked=automatic;
  $('readingLimit').textContent=limit();
  text('readingSource','出典を開く ↗','Source ↗');
  text('readingNext','次のカード →','Next card →');
  card.lang=en?'en':'ja';
}
function next(){
  const {card:c,index}=drawReading(deck,tags,used,last);
  last=c.id;
  put('reading.last',last);
  const fact=c.id.startsWith('guide');
  $('readingKind').textContent=fact?tr('基礎知識','Guide'):tr('法令の要旨','Japan · Summary');
  $('readingLaw').textContent=en?c.lawEn+' · '+c.articleEn:c.law+'　'+c.article;
  text('readingTitle',c.title,c.titleEn);
  text('readingSummary',c.ja,c.en);
  $('readingSource').href=c.url;
  $('readingNumber').textContent='JP  /  '+String(index+1).padStart(2,'0');
  card.hidden=false;
}
function switchAuto(enabled){
  automatic=enabled;
  put('reading.auto',enabled?'on':'off');
  $('readingAuto').checked=enabled;
}
function cancelImage(){
  generation++;
  photo.hidden=true;
  photo.removeAttribute('src');
}
function thumbnail(){
  const request=++generation;
  if(get('graphics.quality')==='light'||$('graphicsQuality')?.value==='light'||location.protocol==='file:')return;
  // Two frames leave a first paint for text and controls, even with a warm cache.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(request!==generation||card.hidden||(!dialog.open&&$('loading').hidden))return;
    const image=tags.has('irago')?'iragoFerry':tags.has('keihin')?'chiba':'uraga';
    photo.onload=()=>{if(request===generation)photo.hidden=false;};
    photo.onerror=()=>{photo.hidden=true;};
    photo.src='atlas/'+image+'.webp';
  }));
}
function readMore(){
  if(!/^https?:$/.test(location.protocol))return;
  fetch(OPTIONAL_READINGS,{priority:'low',credentials:'omit',redirect:'error'})
    .then(res=>{if(!res.ok)throw Error();return res.json();})
    .then(rows=>{
      if(!Array.isArray(rows)||rows.length>50)return;
      for(const c of rows){
        if(!c||Object.keys(deck[0]).some(k=>k!=='extra'&&typeof c[k]!=='string'))continue;
        const url=new URL(c.url);
        if(url.protocol!=='https:'||!['laws.e-gov.go.jp','www.kaiho.mlit.go.jp','www1.kaiho.mlit.go.jp','www6.kaiho.mlit.go.jp'].includes(url.host))continue;
        if(!deck.some(x=>x.id===c.id))deck.push(c);
      }
    }).catch(()=>{}); // The first set is complete on its own.
}
let moreRequested=false;
function afterPaint(){
  if(moreRequested)return;
  moreRequested=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    if(window.requestIdleCallback)window.requestIdleCallback(readMore,{timeout:2400});
    else setTimeout(readMore,350);
  }));
}
function show(options,isManual){
  clearTimeout(pending);
  manual=isManual;
  en=options.en;
  tags=readingContext(options);
  used.clear();
  labels();
  dialog.classList.toggle('readingBusy',!manual);
  text('readingLabel',manual?'航法カード':'読み込み中',manual?'Navigation cards':'Loading');
  const stage=$('readingStage');
  stage.hidden=manual;
  if(!manual)stage.textContent=($('launchRoute')?.selectedOptions[0]?.textContent||tr('海域データ','Chart data'))+'　'+$('homePort').dataset.version.replace(' ','\u00a0');
  $('readingSlot').append(card);
  cancelImage();next();
  if(!dialog.open)dialog.showModal();
  thumbnail();afterPaint();
}
function finish(){
  clearTimeout(pending);
  if(dialog.open&&!manual)dialog.close();
}
dialog.addEventListener('close',()=>{if(!dialog.open)cancelImage();});
$('readingClose').onclick=()=>dialog.close();
$('readingAuto').onchange=event=>{
  switchAuto(event.target.checked);
  if(!automatic&&!manual)finish();
};
$('readingNext').onclick=next;
$('readingHide').onclick=()=>{
  switchAuto(false);
  card.hidden=$('readingHide').hidden=true;
  cancelImage();
};
window.uragaReading={
  open:options=>show(options,true),
  chart:(task,context)=>{
    finish();
    if(!task||!automatic)return;
    pending=setTimeout(()=>{
      const setup=$('launchDialog');
      if(setup?.open&&!setup.classList.contains('atlasOpen')&&!dialog.open)show(context(),false);
    },280);
    const ticket=pending;
    task.then(finishIfCurrent,finishIfCurrent);
    function finishIfCurrent(){if(ticket===pending)finish();}
  },
  finish
};
text('loadBrand','浦賀水道','Uraga Channel');
text('loadTitle','読み込み中','Loading');
text('loadText','海域と船のデータ','Charts and vessels');
$('readingNotice').textContent=limit();
if(automatic){
  labels();next();
  text('readingHide','次回から非表示','Hide on startup');
  $('readingHide').hidden=false;
  performance.mark('reading-text');
  const painted=()=>{
    if(card.hidden||dialog.open)return;
    thumbnail();afterPaint();
  };
  if(window.PerformanceObserver?.supportedEntryTypes?.includes('paint')){
    const observer=new PerformanceObserver(list=>{
      if(!list.getEntriesByName('first-contentful-paint').length)return;
      observer.disconnect();
      painted();
    });
    observer.observe({type:'paint',buffered:true});
  }else painted();
}
