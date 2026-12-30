import {sailingQuality,sailingBuffers} from './webgl.js';

// Use the same hysteresis and frame-time units as the home-water view.
// Only the WebGL backing store and shadow textures are resized. The chart,
// glass, controls and the simulation keep their original coordinates.
export function oceanQuality(renderer,canvas,sun,camera,mode){
  const q=sailingQuality();
  q.set(mode);
  let w,h,dpr,last=-1;
  return {
    set:q.set,
    update(width,height,native,seconds){
      q.sample(seconds);
      const level=q.level;
      if(width!==w||height!==h||dpr!==native||level!==last){
        const base=Math.min(native||1,1.4);
        const ratio=sailingBuffers(width,height,base,level).ratio;
        renderer.setDrawingBufferSize(width,height,ratio);
        camera.aspect=width/height;
        camera.updateProjectionMatrix();
        w=width;h=height;dpr=native;
      }
      if(level!==last){
        const side=[1024,768,512,256][level];
        const shadow=sun.shadow;
        if(shadow.mapSize.x!==side){
          shadow.map?.dispose();
          shadow.map=null;
          shadow.mapSize.set(side,side);
          shadow.needsUpdate=true;
        }
        canvas.dataset.detail=String(level);
        last=level;
      }
      return level;
    }
  };
}
