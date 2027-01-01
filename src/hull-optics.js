// Local metres and linear RGB from the baked Blender palettes. These masks
// describe the *model*, not measurements of the reflectance of a real ship.
// Single Uint8 stream per cached near mesh. No UVs, extra draw or textures.
export function markFinishes(T,geometry,key){
  if(geometry.attributes.finishId)return true;
  const {position:p,color:c,normal:n}=geometry.attributes;
  if(!p?.getX||!c?.getX||!n?.getX)return false;
  const small=key==='box499',ferry=key==='shirahama';
  const deck=ferry?7.2:small?2.35:9.3;
  const finish=new Uint8Array(p.count);
  for(let i=0;i<p.count;i++){
    const y=p.getY(i),z=p.getZ(i),x=Math.abs(p.getX(i));
    const r=c.getX(i),g=c.getY(i),b=c.getZ(i),peak=Math.max(r,g,b);
    const flat=Math.abs(n.getY(i))>.79;
    const house=ferry?y>7.7&&y<16.3:small?z>16&&y>5:z>53&&z<71&&y>11;
    const stack=ferry?z>15&&z<25&&x>3.7&&x<7&&y>10.8&&y<20.6:small?z>27.9&&z<32&&p.getX(i)>.4&&x<3&&y>12&&y<17.4:z>64.7&&z<71&&y>31.68&&x<4.5;
    // 0 plate, 1 deck, 2 tinted windows, 3 box, 4 fittings,
    // 5 rubber, 6 funnel. Preserve dark enamel on the black ferry.
    if(stack)finish[i]=6;
    else if(house&&!flat&&b>1.18*g&&g>1.35*r&&b<.23)finish[i]=2;
    else if(!ferry&&(small?y>deck+.52&&z> -25&&z<16:y>10.6&&((z> -79.2&&z<49)||(z>71.3&&z<96.5))))finish[i]=3;
    else if(peak<.038&&y>1&&y<deck&&x>(small?6:ferry?8.98:15.98))finish[i]=5;
    else if(flat&&y>deck-.2)finish[i]=1;
    else if(y>deck&&(y>(small?14:ferry?14:31.7)||(!house&&peak>.27)))finish[i]=4;
  }
  geometry.setAttribute('finishId',new T.Uint8BufferAttribute(finish,1));
  return true;
}

export function finishMaterial(base){
  const paint=base.clone();
  paint.defines={...base.defines,VESSEL_FINISH:1};
  paint.customProgramCacheKey=()=>base.customProgramCacheKey()+'|finish-v1';
  paint.onBeforeCompile=(s,r)=>{
    base.onBeforeCompile(s,r);
    s.vertexShader='attribute float finishId; flat varying float surfaceId;\n'+s.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nsurfaceId=finishId;');
    s.fragmentShader='#ifndef USE_NORMALMAP_OBJECTSPACE\nuniform mat3 normalMatrix;\n#endif\nflat varying float surfaceId;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        float fi=floor(surfaceId+.5);
        bool metal=fi==4., pane=fi==2., cargoBox=fi==3., rubber=fi==5.;
        float footprint=max(length(dFdx(plate)),length(dFdy(plate)));
        float grain=1.-smoothstep(.048,.32,footprint);
        float bump=0.;
        if(fi==0.||cargoBox){
          vec2 st=vec2(plate.z+plate.x*.471,plate.y);
          // Uneven wash strip, strongest just above the boot stripe.
          float tide=.9+.22*sin(st.x*.43)+.14*sin(st.x*1.38+.62);
          float stain=1.-smoothstep(.08,.78,abs(st.y-tide));
          diffuseColor.rgb*=1.-stain*vec3(.055,.041,.066);
          if(grain>0.){
            float a=sin(st.x*3.2+st.y*.87), b=sin(st.x*7.41-st.y*1.84+a);
            bump=(a*.009+b*.006)*grain;
            diffuseColor.rgb*=1.+bump;
          }
        }
        if(cargoBox)diffuseColor.rgb*=.955;
        if(rubber)diffuseColor.rgb*=.84;
        if(fi==6.)diffuseColor.rgb*=.90;
      `)
      .replace('#include <normal_fragment_maps>',`
        #include <normal_fragment_maps>
        normal=normalize(normal+normalMatrix*vec3(bump*.3,bump,-bump*.43));
      `)
      .replace('#include <lights_phong_fragment>',`
        #include <lights_phong_fragment>
        material.specularShininess=pane?86.:metal?44.:rubber?3.:fi==1.?7.:cargoBox?13.:fi==6.?9.:23.;
        material.specularColor=vec3(pane?.105:metal?.062:rubber?.001:fi==1.?.009:cargoBox?.016:fi==6.?.011:.027);
        #if NUM_HEMI_LIGHTS > 0
        if(pane){
          float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
          material.diffuseColor+=min(vec3(.085),hemisphereLights[0].skyColor*(.019+.057*grazing*grazing));
        }
        #endif
      `);
  };
  return paint;
}
