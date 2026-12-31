// Use the real renderer canvas. Creating a second diagnostic context would
// consume a slot and could evict a different tab on a constrained device.
export function openRenderer(canvas,Renderer,reduced){
  const messages=[];
  const record=event=>{if(event.statusMessage)messages.push(event.statusMessage);};
  canvas.addEventListener('webglcontextcreationerror',record);
  try{
    // A replacement canvas may have inherited a full Retina backing store.
    // Allocate it only after we know that the browser accepts WebGL 2.
    canvas.width=canvas.height=1;
    return new Renderer({canvas,antialias:!reduced,powerPreference:reduced?'default':'high-performance'});
  }catch(cause){
    const disabled=messages.some(s=>/GL_(?:VENDOR|RENDERER)\s*=\s*Disabled\b/i.test(s));
    if(!disabled)throw cause;
    const error=new Error('WebGL 2 disabled by browser',{cause});
    error.code='WEBGL_DISABLED';
    throw error;
  }finally{
    canvas.removeEventListener('webglcontextcreationerror',record);
  }
}

export function releaseRenderer(renderer){
  // dispose removes Three's handlers, including those for context restoration.
  // Detach them before explicitly returning the context to the browser.
  const gl=renderer.getContext();
  try{renderer.dispose();}
  finally{
    if(!gl.isContextLost())gl.getExtension('WEBGL_lose_context')?.loseContext();
  }
}

// A low-memory recovery frame is temporary. Native and software views have
// their own allocation limits; don't reduce them again here.
export function renderRatio(w,h,dpr,reduced=false){
  const native=Math.min(2,dpr||1);
  return reduced?Math.min(native,1,Math.sqrt(1000000/(w*h))):native;
}

// Only the still launch view can afford supersampling. Keep the normal
// drawing buffer on constrained devices, slow frames and large Retina panels.
export function coverRatio(w,h,dpr,device,frameMs){
  const normal=renderRatio(w,h,dpr);
  const {deviceMemory:memory=8,hardwareConcurrency:cores=8}=device;
  if(!w||!h||memory<4||cores<=4||frameMs>65)return normal;
  const pixels=memory<=4||cores<=6||frameMs>36?3000000:6000000;
  const ratio=Math.min(2*normal,3,4096/Math.max(w,h),Math.sqrt(pixels/(w*h)));
  return ratio>normal*1.1?ratio:normal;
}

// Keep the simulation clock and input sensitivity independent of quality.
// Spend the first reduction on the reflection alone. The main image never
// drops below 75% per dimension except during graphics recovery.
export function sailingBuffers(w,h,native,level){
  const mirror=Math.min(.75*native,1920/w,1080/h);
  return {
    ratio:native*[1,1,.88,.75][level],
    mirror:mirror*[1,.56,.56,.44][level]
  };
}

export function sailingQuality(){
  let mode='auto',level=0,elapsed=0,frames=0,slow=0,fast=0;
  function reset(){
    elapsed=frames=slow=fast=0;
    level=mode==='light'?3:mode==='medium'?2:0;
  }
  return {
    get mode(){return mode;},
    get level(){return level;},
    reset,
    set(value){
      const next=value==='high'||value==='light'||value==='medium'?value:'auto';
      if(next!==mode){mode=next;reset();}
    },
    sample(seconds){
      if(mode!=='auto'||!(seconds>0)||seconds>1)return;
      // A single shader compilation or delayed tab must not drop the level.
      elapsed+=Math.min(.125,seconds);
      frames++;
      if(elapsed<1-1e-8)return;
      const fps=frames/elapsed;
      elapsed=frames=0;
      slow=fps<28&&level<3?slow+1:0;
      fast=fps>50&&level>0?fast+1:0;
      // Require a sustained change and use a much longer recovery window.
      if(slow>=2||fast>=8){
        level+=slow>=2?1:-1;
        slow=fast=0;
      }
    }
  };
}

// Multisampling cannot be enabled on an already created WebGL context.
// If the full context is still unavailable, keep sailing in the live view.
export function tryFullRenderer(canvas,Renderer){
  canvas.width=canvas.height=1;
  const context=canvas.getContext('webgl2',{
    alpha:true,depth:true,stencil:false,antialias:true,powerPreference:'high-performance'
  });
  if(!context)return null;
  try{return new Renderer({canvas,context,antialias:true,powerPreference:'high-performance'});}
  catch(error){
    if(!context.isContextLost())context.getExtension('WEBGL_lose_context')?.loseContext();
    throw error;
  }
}
