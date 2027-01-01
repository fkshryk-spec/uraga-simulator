// Fragment colours only. Both the photographic and plain land materials
// use the same metre-space field. Do not move DEM vertices or quays.
// The oblique aerial views show vegetation and radial incisions east of
// Oyama. Individual gullies, plant cover and colours are estimates.
function islandSlope(position,colour,quality,linear){return `
  {
    vec3 fp=${position};
    vec2 volcano=fp.xz-vec2(-3787.83,7727.35); // 139.526 E, 34.087 N
    vec2 mikura=fp.xz-vec2(3292.52,31248.75);
    float miike=smoothstep(450.,1490.,volcano.x)*
      (1.-smoothstep(4900.,6000.,length(volcano)))*(1.-smoothstep(2400.,3950.,abs(volcano.y)));
    vec2 motomachi=fp.xz-vec2(-20167.,-66048.);
    float grove=max(1.-smoothstep(3550.,4350.,length(mikura)),
      1.-smoothstep(4500.,6500.,length(motomachi)));
    vec3 sx=dFdx(fp),sy=dFdy(fp);
    // Screen-space sampling in metres. At a grazing angle retain the
    // cross-slope detail, attenuating the fine grain before it shimmers.
    float detail=sqrt(length(sx)*length(sy));
    float cover=smoothstep(6.,25.,fp.y)*(1.-smoothstep(25.,80.,detail));
    if(cover*(miike+grove)>.001){
      vec2 land=fp.xz+fp.y*vec2(.24,-.37);
      vec2 canopy=mat2(.83,-.558,.558,.83)*land;
      float pocket=bankField(canopy*.016);
      float bush=bankField(land*.053+.89*pocket);
      float leaf=0.;
      if(${quality} && detail<10.){
        float clump=bankField(canopy*.148+1.27*bush);
        float twig=bankField(land*.376+clump);
        leaf=(clump+.67*twig*(1.-smoothstep(1.1,4.4,detail)))*
             (1.-smoothstep(3.3,10.,detail));
      }
      float green=smoothstep(-.38,.44,pocket+.67*bush+.52*leaf);
      vec3 colour=${colour};
      float foliage=clamp((colour.g-colour.r)*${linear?'23.':'12.'}+.18,0.,1.);
      vec3 wood=mix(vec3(.68,.81,.83),vec3(1.39,1.23,.97),green);
      wood*=max(.34,1.06+.54*leaf+.29*bush);
      // Mikura: deep forest broken by lighter shrubs and dark crevices.
      // Keep exposed cliffs visible through the colour mask.
      vec3 face=colour*mix(vec3(.90,.93,.98),wood,.18+.82*foliage);
      if(miike>.001){
        // Splayed bands follow the cone rather than the camera. Warp
        // their spacing with broad patches. No mapped stream is implied.
        float r=length(volcano);
        float crossSlope=volcano.y*3350./max(1100.,volcano.x+550.);
        float warp=bankField(volcano*.0041);
        vec2 axis=vec2(crossSlope+83.*warp+15.*pocket,r);
        float broad=bankField(axis*vec2(.0072,.0019));
        float narrow=bankField(axis*vec2(.023,.0058)+broad);
        float rib=broad+.42*narrow+.10*bush;
        float ravine=1.-smoothstep(.008,.114,abs(rib));
        float crease=smoothstep(46.,280.,fp.y);
        // Grey-brown upper slopes, pockets of ochre at the foot of
        // the eastern flank and greener margins around the port.
        float ash=smoothstep(150.,571.,fp.y+163.*warp+69.*pocket+36.*bush);
        float straw=(1.-smoothstep(36.,137.,fp.y))*
            smoothstep(.05,.45,warp+.64*pocket+.27*bush);
        float bare=clamp(.88*ash+.59*straw+.26*ravine*crease,0.,1.);
        vec3 soil=mix(vec3(.48,.425,.305),vec3(.375,.349,.332),ash);
        soil*=.95+.22*pocket+.38*bush+.32*leaf;
        vec3 flanks=mix(face,${linear?'soil*soil':'soil'},bare);
        flanks*=1.+(.42*abs(rib)+.33*narrow+.17*warp-.37*ravine)*crease;
        // Dark, thinly bedded coastal rock below the grassy lip.
        // Derivatives describe the surface as drawn, not another DEM.
        vec3 plane=cross(sx,sy);
        float up=abs(plane.y)/max(.00001,length(plane));
        float bluff=(1.-smoothstep(.46,.88,up))*(1.-smoothstep(36.,65.,fp.y));
        // The DEM rounds the seaside cliff immediately north of the
        // terminal into a grass slope. Limit the rock finish to the
        // lower flanks on land; the pier and the port stay unchanged.
        vec2 headland=vec2(-235.67,8530.41)-fp.xz;
        float edge=smoothstep(33.,55.,headland.x)*(1.-smoothstep(134.,171.,headland.x))*
          smoothstep(15.,39.,headland.y)*(1.-smoothstep(174.,265.,headland.y));
        float scar=edge*(1.-smoothstep(14.,23.,fp.y+4.*bush+6.*pocket));
        float bed=bankField(vec2(fp.z*.081,fp.y*.43+1.3*pocket));
        vec3 cliffTone=vec3(.224,.217,.219)*(.94+.51*bed+.35*bush+.36*leaf);
        flanks=mix(flanks,${linear?'cliffTone*cliffTone':'cliffTone'},max(.83*bluff,scar));
        cover=max(cover,scar*smoothstep(3.5,6.5,fp.y));
        face=mix(face,flanks,miike);
      }
      ${colour}=mix(colour,face,cover*max(grove,miike));
    }
  }
`;}
export const izuSlope=islandSlope('terrainLocal','diffuseColor.rgb','shoreQuality>.5',true);

// Render-only estimate. Use local, oblique coordinates for the rock faces.
// Horizontal imagery smears vertically on the steep coast. Limit the blend
// to the slope, so it cannot redraw piers or change the navigation surface.
export const islandFace=`
  if(wp.y>3.&&n.y<.91&&d<7500.){
    vec2 island=wp.xz-vec2(-40960.,1310720.);
    vec2 rel=vec2(dot(island,vec2(.768,-.64)),wp.y);
    float thicket=bankField((island+wp.y*vec2(.43,-.61))*.063);
    vec2 ledge=vec2(rel.x+wp.y*.29,wp.y+.095*rel.x);
    float fault=bankField(ledge*vec2(.064,.037)+thicket);
    vec2 strata=ledge+vec2(2.6*thicket,2.9*fault+thicket);
    float fracture=bankField(strata*vec2(.152,.52));
    float grain=bankField(mat2(.8,-.6,.6,.8)*strata*.76);
    float seam=smoothstep(.02,.28,fracture+.5*fault-.28*grain);
    float exposure=.92+.37*mix(sun,.41,overcast)+.105*(b.g-.5);
    float cliff=1.-smoothstep(.65,.91,n.y+thicket*.085);
    float green=smoothstep(.36,.69,n.y+.43*thicket+.22*fault+.15*grain);
    vec3 basalt=vec3(.369,.346,.304)*(1.08+.36*grain+.42*fault+.36*fracture-.44*seam);
    vec3 forestWall=mix(vec3(.113,.176,.134),vec3(.326,.4,.205),
      clamp(.42+.87*thicket+.68*grain+.46*fracture,0.,1.));
    vec3 face=mix(basalt,forestWall,green)*exposure;
    float amount=smoothstep(3.,11.,wp.y)*(1.-smoothstep(5000.,7500.,d));
    col=mix(col,face,amount*.96*cliff);
  }
${islandSlope('wp-vec3(-40960.,0.,1310720.)','col','d<4000.',false)}
`;
