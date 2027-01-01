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
`;
