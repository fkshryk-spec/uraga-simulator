// Repaint an instance of the existing Blender mesh, including both rows
// of window pillars. Keep the original colour buffer for traffic and ghosts.
export function redWhite(source){
  const geometry=source.clone(),p=geometry.getAttribute('position'),c=geometry.getAttribute('color');
  const high=geometry.hasAttribute('_hinge');
  for(let i=0;i<p.count;i++){
    const y=p.getY(i);
    const r=c.getX(i),g=c.getY(i),b=c.getZ(i);
    // The high-detail GLB paints exactly the window surrounds, raised
    // belt, mast and cowl bands in two saturated inks. Preserve baked AO.
    if(high){
      if(b>.09&&r<.055*b&&g>.15*b&&g<.45*b){
        const light=Math.min(1,Math.max(.48,b/.347));
        c.setXYZ(i,.81*light,.012*light,.018*light);
      }
      continue;
    }
    const blue=b>.03&&r<b*.15&&g<b*.8,cyan=g>.22&&r<g*.22&&b>g*.72;
    const mast=y>6.05&&Math.abs(p.getX(i))<.9&&p.getZ(i)< -2&&p.getZ(i)> -4&&r>.45;
    const boot=b>.11&&r>b*.5&&y< -1.15;
    if(boot||!(blue||cyan||mast))continue;
    const pale=p.getZ(i)>5.8&&y>=3.8&&y<5.5?cyan:(y<2&&!cyan);
    const light=Math.min(1,Math.max(.56,(mast?r/.92:cyan?g/.55:b/(b>.13?.292:.084))));
    if(pale)c.setXYZ(i,.96*light,.934*light,.876*light);
    else c.setXYZ(i,.81*light,.012*light,.018*light);
  }
  c.needsUpdate=true;
  return geometry;
}

export function jetfoilFinish(){
  let control,picker,label,lastEn,mesh,base,red=true;
  const variants=new Map(),storage='uraga.jetfoil.paint.v1';
  try{red=localStorage.getItem(storage)!=='blue';}catch{}
  function show(active,en){
    if(active&&!control){
      const location=document.getElementById('graphicsInfo');
      if(!location)return;
      control=document.createElement('div');control.className='instrument-choice';
      label=document.createElement('label');label.htmlFor='jetfoilPaint';
      picker=document.createElement('select');picker.id='jetfoilPaint';
      picker.append(new Option('','red'),new Option('','blue'));
      picker.value=red?'red':'blue';
      picker.onchange=()=>{
        red=picker.value==='red';
        try{localStorage.setItem(storage,picker.value);}catch{}
      };
      control.append(label,picker);location.before(control);
    }
    if(!control)return;
    if(control.hidden===active)control.hidden=!active;
    if(active&&lastEn!==!!en){
      lastEn=!!en;label.textContent=en?'Jetfoil livery':'ジェットフォイル塗装';
      picker.options[0].textContent=en?'Red / white':'赤・白';
      picker.options[1].textContent=en?'Blue / white':'青・白';
    }
  }
  function restore(){
    if(mesh&&mesh.geometry===variants.get(base))mesh.geometry=base;
    mesh=base=null;
  }
  function paint(body){
    const part=body.children[0];
    if(!red||!part?.isMesh||!part.geometry.hasAttribute('color'))return;
    mesh=part;base=mesh.geometry;
    if(!variants.has(base))variants.set(base,redWhite(base));
    mesh.geometry=variants.get(base);
  }
  return {show,restore,paint,dispose(){
    restore();control?.remove();
    for(const geo of variants.values())geo.dispose();
    variants.clear();
  }};
}
