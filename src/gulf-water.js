// Reuse the same wave-distorted mirror sampler as the home waters.
// Only opt-in high quality pays for a second pass. No mirror of chart
// graphics or warnings. Clip the underside of a loaded or ballasted hull.
export function gulfMirror(T,scene,env,renderer){
  const u=env.uniforms,view=new T.PerspectiveCamera(),target=new T.WebGLRenderTarget(2,2);
  const plane=new T.Plane(),c=new T.Vector4(),q=new T.Vector4(),dir=new T.Vector3();
  const previous=new T.Color();
  let failed=false;
  return {
    draw(camera,high){
      u.mirrorOn.value=0;
      if(!high||failed||camera.position.y<1.1||camera.position.y>280||camera.fov<17)return;
      const vp=renderer.getDrawingBufferSize(u.viewport.value);
      const ratio=Math.min(.6,1280/vp.x,720/vp.y);
      target.setSize(Math.round(vp.x*ratio),Math.round(vp.y*ratio));
      view.copy(camera,false);
      view.position.y=-camera.position.y;
      camera.getWorldDirection(dir);
      dir.y*=-1;
      view.lookAt(dir.add(view.position));
      view.updateMatrixWorld();
      plane.normal.set(0,1,0);plane.constant=.24;
      plane.applyMatrix4(view.matrixWorldInverse);
      c.set(plane.normal.x,plane.normal.y,plane.normal.z,plane.constant);
      q.set(Math.sign(c.x),Math.sign(c.y),1,1).applyMatrix4(view.projectionMatrixInverse);
      const denom=c.dot(q);
      if(denom<1.e-4)return;
      c.multiplyScalar(2/denom);
      const v=view.projectionMatrix.elements;
      v[2]=c.x;v[6]=c.y;v[10]=c.z+1;v[14]=c.w;
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert();
      const hidden=scene.children.filter(o=>o.visible&&(o.userData.isWake||o.userData.isRain||
        o.userData.isTrack||o.userData.caution||o===env.water||o===env.skyBox));
      const old=renderer.getRenderTarget(),alpha=renderer.getClearAlpha();
      const shadow=renderer.shadowMap;
      const auto=shadow.autoUpdate;
      renderer.getClearColor(previous);
      try{
        for(const o of hidden)o.visible=false;
        shadow.autoUpdate=false;shadow.needsUpdate=true;
        renderer.setRenderTarget(target);renderer.setClearColor(0,0);
        renderer.render(scene,view);
        u.mirror.value=target.texture;
        u.mirrorOn.value=1;
      }catch(e){
        failed=true;console.warn('Gulf reflection disabled',e);
      }finally{
        for(const o of hidden)o.visible=true;
        renderer.setRenderTarget(old);renderer.setClearColor(previous,alpha);
        shadow.autoUpdate=auto;
        // The main pass is still responsible for the full shadow frustum.
      }
    },
    dispose(){u.mirror.value=null;u.mirrorOn.value=0;target.dispose();}
  };
}
