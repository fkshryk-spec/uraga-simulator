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
