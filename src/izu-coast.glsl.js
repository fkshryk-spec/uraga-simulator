// Additional Izu lithology and scrub lighting in the optional coastal
// material. Keep photography intact on flat land. The surface is synthetic.
export const islandFace=`
  if(wp.y>3.&&n.y<.87&&d<7500.){
    vec2 island=wp.xz-vec2(-40960.,1310720.);
    vec2 reliefCoord=vec2(dot(island,vec2(.768,-.64)),wp.y);
    float thicket=bankField((island+wp.y*vec2(.43,-.61))*.063);
    float fracture=bankField(reliefCoord*vec2(.077,.225)+thicket);
    float leaf=bankField(reliefCoord*vec2(.41,.33)+thicket*.8);
    float seam=smoothstep(.07,.36,fracture-.6*leaf);
    float cliff=1.-smoothstep(.58,.85,n.y+thicket*.10);
    float exposure=.9+.38*mix(sun,.39,overcast)+.13*(b.g-.5);
    float green=smoothstep(.39,.73,n.y+.28*thicket+.092*leaf);
    vec3 basalt=vec3(.393,.371,.332)*(1.04+.41*leaf+.23*thicket+.67*fracture-.34*seam);
    vec3 forestWall=mix(vec3(.115,.197,.131),vec3(.265,.344,.174),.48+.88*thicket+leaf*.61);
    vec3 face=mix(basalt,forestWall,green)*exposure;
    float amount=smoothstep(3.,11.,wp.y)*(1.-smoothstep(5000.,7500.,d));
    col=mix(col,face,amount*.96*cliff);
  }
`;
