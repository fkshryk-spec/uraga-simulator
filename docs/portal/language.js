// Both pages work without JavaScript. Only follow the saved language when the
// visitor opens the original, unqualified portal URL.
(() => {
  const key='uraga.language',lang=document.documentElement.lang;
  const go=next=>{
    if((next==='en'||next==='ja')&&next!==lang)
      location.replace((next==='en'?'portal-en.html':'portal.html?lang=ja')+location.hash);
  };
  const restore=()=>{
    if(lang!=='ja'||new URLSearchParams(location.search).get('lang')==='ja')return;
    try{go(localStorage.getItem(key));}catch{}
  };
  restore();
  addEventListener('pageshow',event=>{if(event.persisted)restore();});
  addEventListener('storage',event=>{if(event.key===key)go(event.newValue);});
  document.addEventListener('click',event=>{
    const anchor=event.target.closest('a');
    if(!anchor||event.defaultPrevented||!['portalLanguage','start'].includes(anchor.id))return;
    try{localStorage.setItem(key,anchor.hreflang||lang);}catch{}
  });
})();
