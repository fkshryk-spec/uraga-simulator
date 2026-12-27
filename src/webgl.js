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
