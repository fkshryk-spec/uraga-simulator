import {portForm} from './pier-parts.js';
// Yokosuka, Uraga district. Inlet landmarks, not berth or collision geometry.
// See URAGA-PORT.md for the chart references and the estimated details.
export function uragaDock(T,scene,batch,{readPack,decode}={}){
  let group,ground,parts,placeholder,ferry,pending,closed=false;
  function showFerry(){
    if(!group||!ferry)return;
    placeholder.visible=false;
    group.add(ferry);
  }
  function requestFerry(){
    if(!decode||pending)return;
    pending=decode(URAGA_GLB,readPack).then(model=>{
      const mesh=model.getObjectByName('UragaFerry');
      if(!mesh?.isMesh)throw Error('Missing UragaFerry');
      mesh.material.dispose();
      if(closed){mesh.geometry.dispose();return;}
      mesh.material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
      mesh.layers.enable(12);mesh.receiveShadow=true;
      mesh.position.set(-2792.15,0,912);
      ferry=mesh;showFerry();
    }).catch(error=>console.warn('Uraga ferry',error));
  }
  function build(){
    group=new T.Group();group.name='Uraga · ferry and brick dock';scene.add(group);
    const poses=[],colors=[],o=new T.Object3D();
    const yAt=(x,z)=>Math.max(1.1,ground?.(x,z)??2);
    const box=(x,y,z,w,h,d,col,a=0)=>{
      o.position.set(x,y,z);o.rotation.y=a;o.scale.set(w,h,d);
      o.updateMatrix();poses.push(o.matrix.clone());colors.push(col);
    };
    const white=0xe9e2cd,iron=0x354044,red=0xa43c2f,timber=0x7d5540;
    function line(x,z,u,v,w,y,h,c){
      box((x+u)/2,y,(z+v)/2,w,h,Math.hypot(u-x,v-z),c,Math.atan2(u-x,v-z));
    }
    // Old brick chamber. Keep the terrain intact, show its opening, steps
    // and gate above the original surface, without a navigable hole.
    const angle=Math.atan2(114,140),sn=Math.sin(angle),cs=Math.cos(angle);
    const dock=(x,y,l,w,h,d,c)=>box(-2960+cs*x-sn*l,y,358-sn*x-cs*l,w,h,d,c,angle);
    const base=yAt(-3018,289)+.3;
    dock(0,base,90,25.7,.25,180.3,0x394348);
    for(const sign of [-1,1]){
      for(let j=0;j<5;j++)dock(sign*(9.7+j*.72),base+j*.5+.32,90,.8,j*.44+.6,180.3,0x994d3b+j*0x080607);
      dock(sign*13.25,base+2.85,90,1.3,.32,182,0xb19a83);
      for(let j=0;j<15;j++)dock(sign*13,base+3.32,4+j*12,.48,.72,.52,iron);
    }
    dock(0,base+1.3,179,26,3,2,0x975344);
    dock(0,2,0,27,6,3,0x4c615c);
    dock(0,5.15,0,27.8,.38,3.3,white);
    // Hammerhead by the dock. Estimated side, rail spacing and elevation.
    const steel=0x526c65,crane=(x,y,z,w,h,d,c=steel)=>dock(20+x,base+y,47+z,w,h,d,c);
    for(const j of [-1,1]){
      crane(j*2,.55,0,.32,.22,48,iron);
      for(const k of [-1,1])crane(j*2,5.1,k*2,.49,9.2,.49);
      crane(j*1.25,15,0,.52,11,1.5);
      for(let i=0;i<9;i++)crane(0,10+i*1.25,j*.55,3.1,.2,.2);
    }
    crane(0,9.4,0,5.8,1.6,5.8);
    crane(0,20,0,5,1.4,4.5);
    crane(-7,21.1,0,32,.45,2.4);
    crane(-7,23.3,0,32,.32,2.4);
    for(let i=0;i<=16;i++)crane(9-i*2,22.2,0,.22,2.2,1.94);
    crane(6.7,22.8,0,4.6,3.9,4,0x637074);
    crane(-3.4,20.4,1.6,2.35,3,2.75,0xb5aca0);
    crane(-3.4,21,3,2,1.1,.1,iron);
    crane(-19,16.7,0,.12,8.7,.12,iron);
    crane(-19,12.3,0,1.1,.85,.7,0xcd8f38);
    for(let i=-12;i<=12;i+=3)dock(i,2,-1.55,.45,5.9,.43,iron);
    // On the former shipyard's long eastern quay, follow OSM's actual edge.
    line(-2949,305,-2621,713,2,1,4.4,0x878981);
    line(-2950,306,-2622,714,1,3.22,.22,0xd0c8a7);
    for(let j=0;j<38;j++){
      const q=(j+.5)/38,x=-2950+328*q,z=306+408*q;
      box(x-.61,1.15,z+.47,.9,3.3,1.4,iron,angle);
      if(j%2===0)box(x+1.25,3.45,z-1,.7,.68,.72,0xba8932);
    }
    // The two landings and a civilian ferry resting at the west landing.
    for(const [x,z,k] of [[-2811,912,1],[-2619,889,-1]]){
      box(x+7*k,.36,z,17,.96,3.4,0x878786);
      box(x+15*k,.55,z,4,1.1,11,0x71624e);
      for(const dz of [-4,4])box(x+16*k,1,z+dz,.48,4.5,.48,iron);
      for(const j of [-1,1])box(x+7*k,1.7,z+j*1.6,12,.11,.11,white);
      for(let j=1;j<=12;j+=2)for(const h of [-1,1])box(x+j*k,1.22,z+1.6*h,.11,1,.11,white);
      const y=yAt(x-5*k,z);
      box(x-5*k,y+1.35,z,6,2.7,4.8,0xd9cda7);
      box(x-5*k,y+2.85,z,7,.42,5.8,0x365a61);
      box(x-1.95*k,y+1.5,z,.17,1.9,3.45,iron);
      box(x-1*k,y+2,z+4,.14,5,.14,iron);
      box(x-1*k,y+3.66,z+4,.23,1.32,1,red);
    }
    // Keep a small local fallback for offline packs until the 9.5 m
    // Blender model is ready. Its fenders nearly meet the pontoon.
    const start=poses.length,x=-2792.15,z=912;
    box(x,.28,z,3.2,1.17,10.8,0x342c2c);
    box(x,1,z,3.42,.35,10.86,red);
    box(x,1.35,z,3,.56,8,0xe3c990);
    box(x,2.06,z,2.7,1.18,7.6,0x264550);
    for(let j=-3;j<=3;j++)for(const s of [-1,1])box(x+1.36*s,2.15,z+j*1.18,.12,1.42,.13,red);
    box(x,2.84,z,3.5,.22,8.5,0xb9914b);
    box(x,3.06,z,2.6,.32,8.3,0x334b48);
    box(x,3.32,z,1.5,.25,8.2,0x4c6561);
    const ferryPoses=poses.splice(start),ferryColors=colors.splice(start);
    // Eastern marina fingers and moored sailing craft.
    for(const [j,ax,az] of [[0,-2630,722],[1,-2635,755],[2,-2640,786]]){
      line(ax,az,ax-58,az-14,2.8,.45,1.1,0xede3c7);
      for(let i=0;i<5;i++){
        const u=ax-10-i*10,v=az-i*2.5-10;
        box(u,.45,v,3.42,1.26,11.5,i===j?0x365066:white,.24);
        box(u,1.5,v,2.72,1.12,4.8,0xf0e8d7,.24);
        box(u,2,v,2.73,.47,3.5,0x435b68,.24);
        box(u,7.24,v,.185,14+j-i*.36,.185,0xcfcac4);
        box(u,3.4,v+2,.15,.19,4.6,white,.24);
      }
    }
    // Reuse Blender's shared saw-tooth hall, gabled stores and office.
    for(const [id,rows] of [
      ['WarehouseGable',[[-3057,322,17,38,8,angle],[-2990,236,19,33,10,angle]]],
      ['WarehouseSaw',[[-2889,328,29,78,14,angle]]],
      ['PortOffice',[[-2816,404,14,26,10,angle],[-2848,874,13,18,7,.08]]]
    ]){
      group.add(batch(id,rows.map(([x,z,width,depth,height,angle])=>({x,z,width,depth,height,angle,base:yAt(x,z)-.5}))));
    }
    parts=new T.InstancedMesh(portForm(T,'PierCap'),new T.MeshLambertMaterial(),poses.length);
    for(let i=0;i<poses.length;i++){parts.setMatrixAt(i,poses[i]);parts.setColorAt(i,new T.Color(colors[i]));}
    parts.layers.enable(12);parts.receiveShadow=true;group.add(parts);
    placeholder=new T.InstancedMesh(parts.geometry,parts.material,ferryPoses.length);
    ferryPoses.forEach((p,i)=>{
      placeholder.setMatrixAt(i,p);
      placeholder.setColorAt(i,new T.Color(ferryColors[i]));
    });
    group.add(placeholder);showFerry();
  }
  function clear(){
    if(!group)return;
    scene.remove(group);
    ferry?.removeFromParent();
    for(const mesh of group.children)mesh.dispose();
    parts.geometry.dispose();parts.material.dispose();group=null;
  }
  function dispose(){
    closed=true;clear();
    ferry?.geometry.dispose();ferry?.material.dispose();
  }
  return {dispose,update(mode,camera){
    if(mode!=='tokyo'||Math.hypot(camera.position.x+2760,camera.position.z-790)>3600){if(group)group.visible=false;return;}
    const y=scene.userData.uragaCity?.terrainAt?.();
    if(y!==ground){clear();ground=y;}
    if(!group)build();
    if(Math.hypot(camera.position.x+2792,camera.position.z-912)<1200)requestFerry();
    group.visible=true;
  }};
}
