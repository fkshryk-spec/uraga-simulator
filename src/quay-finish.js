export const finishKeys=['shade','sparkle','depthColor','paving','wet','plants'];
const key='uraga.quay.v1';
export function quayControls(doc,refresh){
  const inputs=[...doc.querySelectorAll('[data-quay]')],quality=doc.getElementById('graphicsQuality');
  if(!inputs.length||!quality)return;
  let config={};
  try{config=JSON.parse(localStorage.getItem(key))??{};}catch{}
  const sync=()=>{
    for(const i of inputs){
      i.disabled=quality.value==='light';
      i.checked=!i.disabled&&config[i.dataset.quay]!==false;
    }
  };
  for(const i of inputs)i.onchange=()=>{
    config[i.dataset.quay]=i.checked;
    try{localStorage.setItem(key,JSON.stringify(config));}catch{}
    refresh();
  };
  quality.addEventListener('change',sync);
  sync();
}
export function readFinish(doc,settings,low){
  for(const k of finishKeys)settings[k]=!low&&(doc.getElementById('quay_'+k)?.checked??true);
}
