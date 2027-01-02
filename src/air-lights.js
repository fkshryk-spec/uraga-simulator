// Local aircraft coordinates: forward -Z, starboard +X. Dihedral sectors
// follow 14 CFR 25.1385/.1387 and 29.1385/.1387. Pixel sizes are scenic.
const smooth=(a,b,x)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const beam=110*Math.PI/180,epsilon=1e-8;
export function airSector(x,z){
  const a=Math.atan2(x,-z);
  if(Math.abs(a)>beam+epsilon)return 4;
  if(Math.abs(a)<epsilon)return 3;
  return x<0?1:2;
}
export function airLights(T,owner,[x,y,z],tail){
  const sight=new T.Vector3(),inverse=new T.Quaternion();
  const geometry=new T.BufferGeometry().setFromPoints([new T.Vector3()]);
  let deferred=false,light=1,range=30000;
  function evaluate(camera){
    sight.copy(camera.position).sub(owner.position);
    const distance=sight.length();
    sight.applyQuaternion(inverse.copy(owner.quaternion).invert());
    const sector=airSector(sight.x,sight.z);
    const trans=Math.exp(-1.55*distance/range)*(1-smooth(.72,1,distance/camera.far));
    const brightness=trans*(1-smooth(.06,.98,light))*Math.min(1.4,1.6/(1+distance/39000));
    const size=4.6*Math.min(1.4,.62+6000/(distance+1));
    for(let i=0;i<lamps.length;i++){
      const p=lamps[i],lit=!!(sector&(1<<i))&&brightness>.003;
      if(!deferred)p.visible=lit;
      p.material.opacity=lit?Math.min(1,brightness):0;
      p.material.size=size;
    }
    return sector;
  }
  const lamps=[[-x,y,z],[x,y,z],tail].map((xyz,i)=>{
    const p=new T.Points(geometry,new T.PointsMaterial({color:[0xff2824,0x30ff70,0xfffcea][i],
      sizeAttenuation:false,transparent:true,toneMapped:false,fog:false,depthTest:true,depthWrite:false}));
    p.material.onBeforeCompile=shader=>{
      shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>',
        '#include <color_fragment>\n diffuseColor.a *= 1.0 - smoothstep(0.23,0.5,length(gl_PointCoord-vec2(0.5)));');
    };
    p.name=['airLeftRed','airRightGreen','airAftWhite'][i];
    p.position.set(...xyz);p.visible=false;p.renderOrder=2;
    // A follow camera may move after the flight simulation has stepped.
    p.onBeforeRender=(_,scene,camera)=>{if(deferred)evaluate(camera);};
    owner.add(p);
    return p;
  });
  return {lamps,update(camera,day,visibility){
    light=day;range=Math.max(250,visibility||30000);
    deferred=!camera;
    if(camera)return evaluate(camera);
    for(const p of lamps)p.visible=day<.98;
  },dispose(){
    for(const p of lamps){p.removeFromParent();p.material.dispose();}
    geometry.dispose();
  }};
}
