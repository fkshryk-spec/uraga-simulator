// A shore tile's centre identifies the corresponding surveyed footprint.
// Keep existing city roofs intact unless the complete Blender pack is available.
export async function shoreBuildings(T,root,scene){
  const city=scene.userData.uragaCity;
  if(!city||city.shoreOverrides||!scene.userData.decodeLandmark)return;
  try{
    const group=await scene.userData.decodeLandmark(WINTER_BUILDINGS_GLB);
    const mapped=new Set();
    const surfaces=[];
    group.traverse(m=>{
      if(!m.isMesh)return;
      const match=/^Coast_(\d+)_(\d+)$/.exec(m.name);
      if(!match||!m.geometry.attributes.color)throw Error('Invalid coastal mesh');
      mapped.add((-Number(match[1]))+','+(-Number(match[2])));
      surfaces.push(m);
    });
    if(mapped.size!==27)throw Error('Incomplete coastal model');
    if(city.shoreOverrides||scene.userData.uragaCity!==city)return;
    const paint=new T.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:T.DoubleSide});
    for(const m of surfaces){
      m.material=paint;
      m.receiveShadow=true;
      m.layers.enable(12);
    }
    group.name='Yokosuka coastal structures';
    group.position.set(-8900,0,-5400);
    city.group.add(group);
    city.shoreOverrides=mapped;
  }catch(error){
    console.warn('Using standard coastal buildings',error);
  }
}
