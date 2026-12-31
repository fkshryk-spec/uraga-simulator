// Texture-free dapple on existing visual vegetation. The local coordinate
// system keeps foliage stationary as the vessel moves. No RNG or map edits.
export function shadeCrown(mat) {
  const prior=mat.onBeforeCompile,key=mat.customProgramCacheKey();
  mat.customProgramCacheKey=()=>key+'-crown-v1';
  mat.onBeforeCompile=function(s,...args){
    prior.call(this,s,...args);
    s.vertexShader='varying vec4 crownPatch;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      vec3 branchP=position;
      #ifdef USE_INSTANCING
        branchP=(instanceMatrix*vec4(branchP,1.)).xyz;
      #endif
      // No changes to the local trunk anchor, projected footprint or bounds.
      crownPatch=vec4(branchP.x+.69*branchP.z,branchP.y-.52*branchP.z,
        .48+.52*normal.y,.5+.5*sin(dot(branchP.xz,vec2(.127,.174))));
    `);
    s.fragmentShader='varying vec4 crownPatch;\n'+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      // Use the existing paint to keep timber, rocks and railings untouched.
      float crownGreen=smoothstep(.005,.043,diffuseColor.g-max(diffuseColor.r,diffuseColor.b));
      vec2 branchUv=crownPatch.xy;
      vec2 texel=fwidth(branchUv);
      float fadeLeaves=1.-smoothstep(.12,.73,max(texel.x,texel.y));
      float crownTone=crownPatch.w;
      float dapple=sin(branchUv.x*1.79+branchUv.y*1.32)*cos(2.61*branchUv.y-.75*branchUv.x);
      float tips=sin(7.6*branchUv.y+2.8*branchUv.x)*cos(8.7*branchUv.x-5.11*branchUv.y);
      float grain=dapple*fadeLeaves+.68*tips*fadeLeaves*fadeLeaves;
      vec3 leafColor=mix(vec3(.74,.96,1.08),vec3(1.38,1.,.72),crownTone);
      diffuseColor.rgb*=mix(vec3(1.),leafColor*(.55+.72*crownPatch.z+.26*grain),crownGreen);
    `);
  };
  return mat;
}
