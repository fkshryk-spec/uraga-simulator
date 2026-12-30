// Generic reconstruction. Sources, surveyed outlines and assumptions: docs/shibaura.md.
export async function shibauraModel(T,{scene,readPack,decode,loadSurface}){
  const mesh=await decode(SHIBAURA_GLB,readPack);
  return shibauraLayer(T,scene,mesh,loadSurface());
}

export function wharfMaterial(T,surface){
  const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,surface);
    s.vertexShader='varying vec3 lpos;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nlpos=position;');
    s.fragmentShader='uniform sampler2D marineAtlas;uniform float marineReady;varying vec3 lpos;\n'+
      s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      if(marineReady>.5){
        vec3 axes=abs(normalize(cross(dFdx(lpos),dFdy(lpos))));
        vec2 cell=axes.y>.6?vec2(.52,.02):vec2(.02);
        vec2 uv=axes.y>.6?lpos.xz:vec2(axes.x>axes.z?lpos.z:lpos.x,lpos.y);
        vec3 tint=texture2D(marineAtlas,cell+.46*abs(fract(uv/25.)*2.-1.)).rgb;
        diffuseColor.rgb*=1.+clamp((tint-.68)*.42,vec3(-.13),vec3(.10));
      }`);
  };
  return material;
}

export function shibauraLayer(T,scene,model,surface){
  const material=wharfMaterial(T,surface);
  const fixed=[],sources=new Set();
  model.traverse(node=>{
    if(!node.isMesh)return;
    if(!node.geometry.hasAttribute('normal'))node.geometry.computeVertexNormals();
    sources.add(node.material);node.material=material;
    node.layers.enable(12);
    if(['Loop','Office'].includes(node.name))fixed.push([node,node.position.y]);
  });
  for(const source of sources)source.dispose();
  model.name='芝浦ループ・浮桟橋（推定）';
  model.visible=false;
  scene.add(model);
  return {
    update(visible,centre,offset,day){
      model.visible=visible;
      if(!visible)return;
      model.position.set(centre.x,0,centre.z);
      // Keep the surveyed shore and rail aligned, the landing rides the tide.
      for(const [node,base] of fixed)node.position.y=base-offset;
      material.emissive.setScalar(.009*(1-day));
    },
    dispose(){
      scene.remove(model);
      model.traverse(node=>node.geometry?.dispose());
      material.dispose();
    }
  };
}
